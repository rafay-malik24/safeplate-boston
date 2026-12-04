-- =====================================================================================================
-- SafePlate Boston · 06_triggers.sql (run as safeplate_migrator; needs log_bin_trust_function_creators = 1,
-- set by db/setup/00_users.sql).
-- =====================================================================================================

SET NAMES utf8mb4;

DROP TRIGGER IF EXISTS trg_inspection_after_insert;
DROP TRIGGER IF EXISTS trg_app_user_before_insert;
DROP TRIGGER IF EXISTS trg_app_user_before_update;

DELIMITER $$

-- Automatic alerts: when a new inspection is a fail or a closure, every follower of that place gets an
-- ALERT row. The ETL sets @disable_alerts = 1 on its own connection, so loading years of history never
-- floods inboxes; the API never sets it, so a new inspection (the admin demo) alerts immediately.
-- uq_alert_user_inspection makes the insert idempotent.
CREATE TRIGGER trg_inspection_after_insert
AFTER INSERT ON INSPECTION
FOR EACH ROW
BEGIN
  IF COALESCE(@disable_alerts, 0) = 0
     AND (SELECT rt.category FROM RESULT_TYPE rt WHERE rt.result_code = NEW.result_code) IN ('fail', 'closed') THEN
    INSERT INTO ALERT (user_id, inspection_id)
    SELECT f.user_id, NEW.inspection_id
    FROM FOLLOW f
    WHERE f.license_no = NEW.license_no
    ON DUPLICATE KEY UPDATE alert_id = alert_id;
  END IF;
END $$

-- Emails are compared case-insensitively by the collation, but stored trimmed and lower-case whatever the
-- caller sends, so "Sam@Example.com " and "sam@example.com" can never be two accounts.
CREATE TRIGGER trg_app_user_before_insert
BEFORE INSERT ON APP_USER
FOR EACH ROW
BEGIN
  SET NEW.email = LOWER(TRIM(NEW.email));
  SET NEW.name = TRIM(NEW.name);
END $$

CREATE TRIGGER trg_app_user_before_update
BEFORE UPDATE ON APP_USER
FOR EACH ROW
BEGIN
  SET NEW.email = LOWER(TRIM(NEW.email));
  SET NEW.name = TRIM(NEW.name);
END $$

DELIMITER ;
