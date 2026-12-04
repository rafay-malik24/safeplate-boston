-- =====================================================================================================
-- SafePlate Boston · 01_tables.sql · every table, key and constraint (run as safeplate_migrator).
--
-- Follows the ER diagram in the proposal (field names match it). Additions, each noted where it appears:
--   RESULT_TYPE.category, VIOLATION_TYPE.category + plain_description, VIOLATION_CATEGORY,
--   ESTABLISHMENT.cuisine / cuisine_group, and two infrastructure tables outside the ER (USER_SESSION,
--   DATA_LOAD). Derived values (latest result, risk score, recovery) are computed in 04_views.sql and
--   05_procedures.sql, never stored.
--
-- utf8mb4 / utf8mb4_0900_ai_ci throughout (accent- and case-insensitive comparisons), InnoDB, and every
-- foreign key states its ON DELETE rule. Running this file drops and recreates everything (scripts/db-reset).
-- =====================================================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS USER_SESSION, ALERT, FOLLOW, REVIEW, APP_USER, INSPECTION_VIOLATION, INSPECTION,
  VIOLATION_TYPE, VIOLATION_CATEGORY, RESULT_TYPE, ESTABLISHMENT, CHAIN, NEIGHBORHOOD, DATA_LOAD;
SET FOREIGN_KEY_CHECKS = 1;

-- ------------------------------------------------------------------ City data: lookups

-- Boston neighborhoods. Filled by 02_lookups.sql; the ETL takes the name from the City's `city` field, or
-- from the ZIP code when that field only says "Boston" (etl/zip_neighborhoods.csv).
CREATE TABLE NEIGHBORHOOD (
  neighborhood_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name            VARCHAR(80)  NOT NULL,
  PRIMARY KEY (neighborhood_id),
  UNIQUE KEY uq_neighborhood_name (name)
) ENGINE = InnoDB;

-- Restaurant chains: name variants grouped by the ETL (3+ active locations with the same normalized name).
CREATE TABLE CHAIN (
  chain_id   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  chain_name VARCHAR(200) NOT NULL,
  PRIMARY KEY (chain_id),
  UNIQUE KEY uq_chain_name (chain_name)
) ENGINE = InnoDB;

-- The City's result codes (HE_Pass, HE_Fail, HE_FailExt, ...). `category` is SafePlate's grouping of the
-- codes (addition to the ER); `is_failure` (ER field) is derived from it so the two can never disagree.
CREATE TABLE RESULT_TYPE (
  result_code VARCHAR(32)  NOT NULL,
  description VARCHAR(80)  NOT NULL,
  category    ENUM('pass', 'conditional', 'fail', 'closed', 'other') NOT NULL,
  is_failure  BOOLEAN AS (category IN ('fail', 'closed')) STORED,
  PRIMARY KEY (result_code)
) ENGINE = InnoDB;

-- Violation categories for the "find or exclude by violation type" filter (addition to the ER: a lookup so
-- each category's label is stored once).
CREATE TABLE VIOLATION_CATEGORY (
  category_slug VARCHAR(40) NOT NULL,
  label         VARCHAR(60) NOT NULL,
  PRIMARY KEY (category_slug),
  CONSTRAINT chk_violation_category_slug CHECK (REGEXP_LIKE(category_slug, '^[a-z-]+$', 'c'))
) ENGINE = InnoDB;

-- One row per City violation code. Every code has exactly one description and one severity in the data
-- (profiled), so this is a clean lookup. severity: `*` = 1 (minor), `**` = 2, `***` = 3 (critical).
CREATE TABLE VIOLATION_TYPE (
  violation_code    VARCHAR(32)  NOT NULL,
  description       VARCHAR(200) NOT NULL,
  severity          TINYINT UNSIGNED NOT NULL,
  category          VARCHAR(40)  NOT NULL DEFAULT 'other',
  plain_description VARCHAR(300) NULL,          -- SafePlate's plain-language line (etl/violation_plain.csv)
  PRIMARY KEY (violation_code),
  CONSTRAINT chk_violation_severity CHECK (severity BETWEEN 1 AND 3),
  CONSTRAINT fk_violation_type_category FOREIGN KEY (category)
    REFERENCES VIOLATION_CATEGORY (category_slug) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB;

-- ------------------------------------------------------------------ City data: establishments and inspections

-- One row per food license (license_no from the inspections file). The licenses file has no license number,
-- so the ETL joins it on property_id + normalized business name to confirm active status and fill coordinates.
-- legal_owner keeps business entities only (LLC, Inc., ...); personal names are never stored (docs/SECURITY.md).
CREATE TABLE ESTABLISHMENT (
  license_no           VARCHAR(32)  NOT NULL,
  business_name        VARCHAR(200) NOT NULL,
  dba_name             VARCHAR(200) NULL,
  legal_owner          VARCHAR(200) NULL,
  address              VARCHAR(200) NULL,
  zip                  VARCHAR(10)  NULL,
  property_id          INT UNSIGNED NULL,
  latitude             DECIMAL(9, 6) NULL,
  longitude            DECIMAL(9, 6) NULL,
  license_category     VARCHAR(8)   NOT NULL,     -- FS, FT, RF, MFW
  category_description VARCHAR(80)  NULL,         -- "Eating & Drinking w/ Take Out", ...
  license_status       VARCHAR(20)  NOT NULL,     -- Active / Inactive / Deleted
  issued_at            DATETIME     NULL,
  expires_at           DATETIME     NULL,
  neighborhood_id      INT UNSIGNED NULL,
  chain_id             INT UNSIGNED NULL,
  cuisine              VARCHAR(60)  NULL,         -- addition: from name keywords (etl/cuisine_keywords.csv)
  cuisine_group        VARCHAR(40)  NULL,         -- addition: the Cuisine filter's group id
  PRIMARY KEY (license_no),
  -- Boston's bounding box; a point outside it is a data error, so it is rejected, not stored.
  CONSTRAINT chk_establishment_lat CHECK (latitude IS NULL OR latitude BETWEEN 42.0 AND 42.6),
  CONSTRAINT chk_establishment_lng CHECK (longitude IS NULL OR longitude BETWEEN -71.4 AND -70.8),
  -- Both coordinates or neither, so "has a location" means one thing.
  CONSTRAINT chk_establishment_point CHECK ((latitude IS NULL) = (longitude IS NULL)),
  CONSTRAINT chk_establishment_status CHECK (license_status IN ('Active', 'Inactive', 'Deleted')),
  CONSTRAINT fk_establishment_neighborhood FOREIGN KEY (neighborhood_id)
    REFERENCES NEIGHBORHOOD (neighborhood_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_establishment_chain FOREIGN KEY (chain_id)
    REFERENCES CHAIN (chain_id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE = InnoDB;

-- The source file has one row per violation and no inspection ID, so the ETL rebuilds inspections by
-- grouping on (license number, result timestamp); inspection_id is a surrogate key.
CREATE TABLE INSPECTION (
  inspection_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  license_no    VARCHAR(32)  NOT NULL,
  result_code   VARCHAR(32)  NOT NULL,
  inspected_at  DATETIME     NOT NULL,
  PRIMARY KEY (inspection_id),
  UNIQUE KEY uq_inspection_license_time (license_no, inspected_at),
  CONSTRAINT fk_inspection_establishment FOREIGN KEY (license_no)
    REFERENCES ESTABLISHMENT (license_no) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_inspection_result FOREIGN KEY (result_code)
    REFERENCES RESULT_TYPE (result_code) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB;

-- Surrogate key because the same violation code can appear more than once in one inspection.
-- status: 'Fail' = cited at this visit; 'Pass' = a previously cited violation found corrected.
CREATE TABLE INSPECTION_VIOLATION (
  inspection_violation_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  inspection_id           INT UNSIGNED NOT NULL,
  violation_code          VARCHAR(32)  NOT NULL,
  status                  ENUM('Pass', 'Fail') NULL,
  status_date             DATETIME     NULL,
  comments                TEXT         NULL,
  PRIMARY KEY (inspection_violation_id),
  CONSTRAINT fk_iv_inspection FOREIGN KEY (inspection_id)
    REFERENCES INSPECTION (inspection_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_iv_violation_type FOREIGN KEY (violation_code)
    REFERENCES VIOLATION_TYPE (violation_code) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB;

-- ------------------------------------------------------------------ App data: users, follows, alerts, reviews

CREATE TABLE APP_USER (
  user_id       INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(80)  NOT NULL,
  email         VARCHAR(254) NOT NULL,           -- stored lower-case by the API
  password_hash CHAR(60)     NOT NULL,           -- bcrypt, cost 12 (never the password)
  role          ENUM('diner', 'owner', 'admin') NOT NULL DEFAULT 'diner',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_app_user_email (email),
  CONSTRAINT chk_app_user_email CHECK (email LIKE '_%@_%'),
  CONSTRAINT chk_app_user_name CHECK (CHAR_LENGTH(TRIM(name)) > 0)
) ENGINE = InnoDB;

-- A user following a restaurant. The composite key makes "follow twice" impossible.
CREATE TABLE FOLLOW (
  user_id     INT UNSIGNED NOT NULL,
  license_no  VARCHAR(32)  NOT NULL,
  followed_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, license_no),
  CONSTRAINT fk_follow_user FOREIGN KEY (user_id)
    REFERENCES APP_USER (user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_follow_establishment FOREIGN KEY (license_no)
    REFERENCES ESTABLISHMENT (license_no) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB;

-- Created only by trg_inspection_after_insert (06_triggers.sql) when a followed place fails or is closed.
CREATE TABLE ALERT (
  alert_id      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id       INT UNSIGNED NOT NULL,
  inspection_id INT UNSIGNED NOT NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_read       BOOLEAN      NOT NULL DEFAULT FALSE,
  PRIMARY KEY (alert_id),
  UNIQUE KEY uq_alert_user_inspection (user_id, inspection_id),
  CONSTRAINT fk_alert_user FOREIGN KEY (user_id)
    REFERENCES APP_USER (user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_alert_inspection FOREIGN KEY (inspection_id)
    REFERENCES INSPECTION (inspection_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB;

-- One review per user per place (posting again replaces it).
CREATE TABLE REVIEW (
  review_id  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  license_no VARCHAR(32)  NOT NULL,
  rating     TINYINT UNSIGNED NOT NULL,
  body       TEXT         NOT NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (review_id),
  UNIQUE KEY uq_review_user_establishment (user_id, license_no),
  CONSTRAINT chk_review_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT chk_review_body CHECK (CHAR_LENGTH(body) BETWEEN 1 AND 2000),
  CONSTRAINT fk_review_user FOREIGN KEY (user_id)
    REFERENCES APP_USER (user_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_review_establishment FOREIGN KEY (license_no)
    REFERENCES ESTABLISHMENT (license_no) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB;

-- ------------------------------------------------------------------ Infrastructure (outside the ER diagram)

-- Server-side sessions: only the SHA-256 of the cookie token is stored, so a database leak can't be replayed.
CREATE TABLE USER_SESSION (
  token_hash   BINARY(32)   NOT NULL,
  user_id      INT UNSIGNED NOT NULL,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at   DATETIME     NOT NULL,
  PRIMARY KEY (token_hash),
  CONSTRAINT chk_session_expiry CHECK (expires_at > created_at),
  CONSTRAINT fk_session_user FOREIGN KEY (user_id)
    REFERENCES APP_USER (user_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE = InnoDB;

-- One row per ETL run: when it ran and the date the City data runs to (the "as of" date every view uses,
-- so scores don't drift between data refreshes).
CREATE TABLE DATA_LOAD (
  load_id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  loaded_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  as_of_date      DATE         NOT NULL,
  source_rows     INT UNSIGNED NOT NULL,
  rejected_rows   INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (load_id)
) ENGINE = InnoDB;
