-- =====================================================================================================
-- SafePlate Boston · 05_procedures.sql · stored procedures the API calls (run as safeplate_migrator).
--
-- Procedures run with their definer's rights (SQL SECURITY DEFINER, the default), so the API user needs only
-- EXECUTE to use them. Inputs are validated and clamped here too, not only in the API. No dynamic SQL:
-- every procedure is a fixed statement, and user text is only ever a bound value.
--
-- Lists share one shape. A procedure fills the temporary table tmp_page (ord, license_no, distance_m) with the
-- places it wants, in order, then CALLs sp_emit_cards(), which returns two result sets:
--   cards   one row per place: v_establishment_card + the latest visit's violation counts + distance
--   recent  each place's latest decisive results, newest first (up to 5), with its inspection count
-- =====================================================================================================

SET NAMES utf8mb4;

DROP PROCEDURE IF EXISTS sp_page_reset;
DROP PROCEDURE IF EXISTS sp_emit_cards;
DROP PROCEDURE IF EXISTS sp_nearby;
DROP PROCEDURE IF EXISTS sp_search;
DROP PROCEDURE IF EXISTS sp_suggest;
DROP PROCEDURE IF EXISTS sp_establishment_detail;
DROP PROCEDURE IF EXISTS sp_establishment_history;
DROP PROCEDURE IF EXISTS sp_risk_distribution;
DROP PROCEDURE IF EXISTS sp_chain_comparison;
DROP PROCEDURE IF EXISTS sp_follows;
DROP PROCEDURE IF EXISTS sp_alerts;
DROP PROCEDURE IF EXISTS sp_reviews_vs_inspections;
DROP PROCEDURE IF EXISTS sp_recovery;
DROP PROCEDURE IF EXISTS sp_city_insights;
DROP PROCEDURE IF EXISTS sp_neighborhood_insights;
DROP PROCEDURE IF EXISTS sp_admin_add_inspection;

DELIMITER $$

-- ------------------------------------------------------------------ shared list output

-- (Re)creates the session's tmp_page. ord follows insertion order (INSERT ... SELECT ... ORDER BY).
CREATE PROCEDURE sp_page_reset()
BEGIN
  DROP TEMPORARY TABLE IF EXISTS tmp_page;
  CREATE TEMPORARY TABLE tmp_page (
    ord        INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    license_no VARCHAR(32)  NOT NULL UNIQUE,
    distance_m DOUBLE       NULL
  );
END $$

-- Result sets: [cards] [recent]. Reads tmp_page; the caller drops it.
CREATE PROCEDURE sp_emit_cards()
BEGIN
  SELECT p.ord, p.distance_m,
         c.license_no, c.business_name, c.dba_name, c.address, c.zip, c.neighborhood_id, c.neighborhood,
         c.latitude, c.longitude, c.chain_id, c.license_status, c.cuisine, c.cuisine_group,
         c.latest_inspection_id, c.latest_at, c.latest_code, c.latest_label, c.latest_category,
         s.violation_count AS latest_violation_count, s.critical_count AS latest_critical_count,
         c.risk_score
  FROM tmp_page p
  JOIN v_establishment_card c ON c.license_no = p.license_no
  LEFT JOIN v_inspection_summary s ON s.inspection_id = c.latest_inspection_id
  ORDER BY p.ord;

  -- Up to five latest decisive results per place (ROW_NUMBER per place), plus its decisive-visit count.
  SELECT r.license_no, r.inspection_id, r.inspected_at, r.result_code, r.result_label, r.category,
         r.violation_count, r.critical_count, r.inspection_count
  FROM (
    SELECT s.license_no, s.inspection_id, s.inspected_at, s.result_code, s.result_label, s.category,
           s.violation_count, s.critical_count,
           ROW_NUMBER() OVER (PARTITION BY s.license_no ORDER BY s.inspected_at DESC, s.inspection_id DESC) AS rn,
           COUNT(*) OVER (PARTITION BY s.license_no) AS inspection_count
    FROM tmp_page p
    JOIN v_inspection_summary s ON s.license_no = p.license_no
    WHERE s.category <> 'other'
  ) AS r
  WHERE r.rn <= 5
  ORDER BY r.license_no, r.rn;
END $$

-- ------------------------------------------------------------------ "check where I am"

-- Active places within p_radius_m meters of a point, nearest first. The point is used for this call only:
-- it is never written anywhere (tmp_page holds distances, and is dropped before returning).
-- Bounding box first (ix_establishment_lat_lng), then the exact great-circle distance. POINT() is (x, y) =
-- (longitude, latitude). Result sets: [cards] [recent].
CREATE PROCEDURE sp_nearby(IN p_lat DOUBLE, IN p_lng DOUBLE, IN p_radius_m INT, IN p_limit INT)
BEGIN
  DECLARE v_dlat DOUBLE;
  DECLARE v_dlng DOUBLE;
  IF p_lat IS NULL OR p_lng IS NULL OR p_lat NOT BETWEEN 42.0 AND 42.6 OR p_lng NOT BETWEEN -71.4 AND -70.8 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'point_outside_boston';
  END IF;
  SET p_radius_m = LEAST(GREATEST(COALESCE(p_radius_m, 800), 50), 5000);
  SET p_limit = LEAST(GREATEST(COALESCE(p_limit, 25), 1), 50);
  SET v_dlat = p_radius_m / 111320;                              -- meters per degree of latitude
  SET v_dlng = p_radius_m / (111320 * COS(RADIANS(p_lat)));     -- shrinks with latitude

  CALL sp_page_reset();
  INSERT INTO tmp_page (license_no, distance_m)
  SELECT near.license_no, near.d
  FROM (
    SELECT e.license_no,
           ST_Distance_Sphere(POINT(p_lng, p_lat), POINT(e.longitude, e.latitude)) AS d
    FROM ESTABLISHMENT e
    WHERE e.latitude BETWEEN p_lat - v_dlat AND p_lat + v_dlat
      AND e.longitude BETWEEN p_lng - v_dlng AND p_lng + v_dlng
      AND e.license_status = 'Active'
  ) AS near
  WHERE near.d <= p_radius_m
  ORDER BY near.d, near.license_no
  LIMIT p_limit;

  CALL sp_emit_cards();
  DROP TEMPORARY TABLE IF EXISTS tmp_page;
END $$

-- ------------------------------------------------------------------ search + filters

-- Search active places. Every filter is optional (NULL = off). CSV lists: p_results ('pass,fail'),
-- p_neighborhoods ('2,11'), p_cuisines ('pizza,bakery'). p_violation / p_exclude_violation: a violation
-- category slug cited (or never cited) in the 12 months before the as-of date. With a point, distances are
-- computed for this call only and "relevance" puts the nearest first after the best name matches.
-- Sort whitelist: relevance | name | risk | recent. limit 1-50, offset 0-10000.
--
-- How text matching works (q):
--   1. The query is put in search normal form (fn_search_key) and split into words with JSON_TABLE; filler words
--      (and, the, of, at, n) are dropped, so "Burg and Shaw" finds "Burg & Shaw".
--   2. A word matches a place when it starts a word anywhere in the place's text (names, cuisine, neighborhood,
--      street: "piz" -> "Pizzatalia", "fenway" -> Fenway), or when it SOUNDS like a word in the name (SOUNDEX,
--      length within 2: "pizatalia" -> "Pizzatalia", "starbuks" -> "Starbucks").
--   3. Places matching every word are the results. If none do (with the other filters): close spellings, then
--      places whose name has at least half of the real words (3+ letters); [total] then says similar = 1.
--      A query of only symbols ("%") is matched literally against the name instead.
--   4. Relevance: whole query starts the name (10) or starts a word in it (6), +3 per word found in the name,
--      +1 per word found anywhere, +1 per sound-alike, + the FULLTEXT score of the words.
-- Facet counts apply every filter except their own, so each option shows what picking it would give.
-- Result sets: [total, similar] [cards] [recent] [facet: result] [facet: neighborhood] [facet: cuisine] [facet: within days]
CREATE PROCEDURE sp_search(
  IN p_q VARCHAR(100), IN p_results VARCHAR(100), IN p_neighborhoods VARCHAR(400), IN p_cuisines VARCHAR(400),
  IN p_risk_min INT, IN p_risk_max INT, IN p_within_days INT,
  IN p_violation VARCHAR(40), IN p_exclude_violation VARCHAR(40),
  IN p_lat DOUBLE, IN p_lng DOUBLE, IN p_sort VARCHAR(16), IN p_limit INT, IN p_offset INT)
BEGIN
  DECLARE v_as_of DATE;
  DECLARE v_key VARCHAR(1000) DEFAULT '';
  DECLARE v_ft VARCHAR(1000) DEFAULT '';
  DECLARE v_nwords INT DEFAULT 0;
  DECLARE v_strict INT DEFAULT 0;
  DECLARE v_similar BOOLEAN DEFAULT FALSE;
  DECLARE v_literal BOOLEAN DEFAULT FALSE;
  DECLARE v_like VARCHAR(320) DEFAULT '';
  DECLARE v_nlong INT DEFAULT 0;
  DECLARE v_need_risk BOOLEAN;

  SELECT as_of INTO v_as_of FROM v_as_of;
  SET p_q = NULLIF(TRIM(p_q), '');
  SET p_results = NULLIF(TRIM(p_results), '');
  SET p_neighborhoods = NULLIF(TRIM(p_neighborhoods), '');
  SET p_cuisines = NULLIF(TRIM(p_cuisines), '');
  SET p_violation = NULLIF(TRIM(p_violation), '');
  SET p_exclude_violation = NULLIF(TRIM(p_exclude_violation), '');
  IF p_sort IS NULL OR p_sort NOT IN ('relevance', 'name', 'risk', 'recent') THEN SET p_sort = 'relevance'; END IF;
  SET p_limit = LEAST(GREATEST(COALESCE(p_limit, 20), 1), 50);
  SET p_offset = LEAST(GREATEST(COALESCE(p_offset, 0), 0), 10000);
  IF p_risk_min IS NOT NULL THEN SET p_risk_min = LEAST(GREATEST(p_risk_min, 0), 100); END IF;
  IF p_risk_max IS NOT NULL THEN SET p_risk_max = LEAST(GREATEST(p_risk_max, 0), 100); END IF;
  IF p_within_days IS NOT NULL THEN SET p_within_days = LEAST(GREATEST(p_within_days, 1), 3650); END IF;
  IF p_lat IS NULL OR p_lng IS NULL OR p_lat NOT BETWEEN 42.0 AND 42.6 OR p_lng NOT BETWEEN -71.4 AND -70.8 THEN
    SET p_lat = NULL; SET p_lng = NULL;
  END IF;
  SET v_need_risk = (p_risk_min IS NOT NULL OR p_risk_max IS NOT NULL OR p_sort = 'risk');

  -- the query's words (search normal form, filler words dropped), each with its SOUNDEX code
  DROP TEMPORARY TABLE IF EXISTS tmp_words;
  CREATE TEMPORARY TABLE tmp_words (w VARCHAR(100) NOT NULL, sx VARCHAR(40) NOT NULL);
  IF p_q IS NOT NULL THEN
    SET v_key = fn_search_key(p_q);
    INSERT INTO tmp_words (w, sx)
    SELECT DISTINCT j.w, SOUNDEX(j.w)
    FROM JSON_TABLE(CONCAT('["', REPLACE(v_key, ' ', '","'), '"]'), '$[*]' COLUMNS (w VARCHAR(100) PATH '$')) AS j
    WHERE j.w <> '' AND j.w NOT IN ('and', 'the', 'of', 'at', 'n');
    SELECT COUNT(*) INTO v_nwords FROM tmp_words;
    IF v_nwords = 0 THEN
      -- the query was only filler words ("the"): search for them as written
      INSERT INTO tmp_words (w, sx)
      SELECT DISTINCT j.w, SOUNDEX(j.w)
      FROM JSON_TABLE(CONCAT('["', REPLACE(v_key, ' ', '","'), '"]'), '$[*]' COLUMNS (w VARCHAR(100) PATH '$')) AS j
      WHERE j.w <> '';
    ELSE
      SET v_key = TRIM(REGEXP_REPLACE(CONCAT(' ', v_key, ' '), ' (and|the|of|at|n)(?= )', ''));
    END IF;
    SELECT COUNT(*), COALESCE(GROUP_CONCAT(IF(CHAR_LENGTH(w) >= 3, CONCAT(w, '*'), NULL) SEPARATOR ' '), '')
      INTO v_nwords, v_ft FROM tmp_words;
    SELECT COUNT(*) INTO v_nlong FROM tmp_words WHERE CHAR_LENGTH(w) >= 3;
    IF v_nwords = 0 THEN
      -- only symbols ("%", "_"): match them literally in the name, with LIKE's own wildcards escaped
      SET v_literal = TRUE;
      SET v_like = CONCAT('%', REPLACE(REPLACE(REPLACE(p_q, '\\', '\\\\'), '%', '\\%'), '_', '\\_'), '%');
    END IF;
  END IF;

  DROP TEMPORARY TABLE IF EXISTS tmp_candidates;
  CREATE TEMPORARY TABLE tmp_candidates (
    license_no      VARCHAR(32) NOT NULL PRIMARY KEY,
    business_name   VARCHAR(200) NOT NULL,
    name_key        VARCHAR(1000) NOT NULL,
    all_key         VARCHAR(1000) NOT NULL,
    neighborhood_id INT UNSIGNED NULL,
    cuisine_group   VARCHAR(40) NULL,
    latest_category VARCHAR(12) NULL,
    latest_at       DATETIME NULL,
    risk_score      TINYINT UNSIGNED NULL,
    distance_m      DOUBLE NULL,
    relevance       DOUBLE NOT NULL DEFAULT 0,
    ok_q            BOOLEAN NOT NULL,
    ok_result       BOOLEAN NOT NULL,
    ok_hood         BOOLEAN NOT NULL,
    ok_cuisine      BOOLEAN NOT NULL,
    ok_risk         BOOLEAN NOT NULL DEFAULT TRUE,
    ok_within       BOOLEAN NOT NULL,
    ok_violation    BOOLEAN NOT NULL
  );

  INSERT INTO tmp_candidates (license_no, business_name, name_key, all_key, neighborhood_id, cuisine_group,
                              latest_category, latest_at, risk_score, distance_m, relevance,
                              ok_q, ok_result, ok_hood, ok_cuisine, ok_within, ok_violation)
  SELECT e.license_no, e.business_name, st.name_key, st.all_key, e.neighborhood_id, e.cuisine_group,
         latest.category, latest.inspected_at,
         NULL,
         IF(p_lat IS NULL OR e.latitude IS NULL, NULL,
            ST_Distance_Sphere(POINT(p_lng, p_lat), POINT(e.longitude, e.latitude))),
         IF(v_ft = '', 0, MATCH (e.business_name, e.dba_name) AGAINST (v_ft IN BOOLEAN MODE)),
         p_q IS NULL OR (v_literal AND (e.business_name LIKE v_like OR COALESCE(e.dba_name, '') LIKE v_like)),
         COALESCE(p_results IS NULL OR FIND_IN_SET(latest.category, p_results) > 0, FALSE),
         COALESCE(p_neighborhoods IS NULL OR FIND_IN_SET(e.neighborhood_id, p_neighborhoods) > 0, FALSE),
         COALESCE(p_cuisines IS NULL OR FIND_IN_SET(e.cuisine_group, p_cuisines) > 0, FALSE),
         COALESCE(p_within_days IS NULL OR latest.inspected_at >= v_as_of - INTERVAL p_within_days DAY, FALSE),
         COALESCE(
           (p_violation IS NULL OR EXISTS (
              SELECT 1 FROM INSPECTION i
              JOIN INSPECTION_VIOLATION iv ON iv.inspection_id = i.inspection_id
              JOIN VIOLATION_TYPE vt ON vt.violation_code = iv.violation_code
              WHERE i.license_no = e.license_no AND i.inspected_at > v_as_of - INTERVAL 12 MONTH
                AND vt.category = p_violation AND (iv.status = 'Fail' OR iv.status IS NULL)))
           AND (p_exclude_violation IS NULL OR NOT EXISTS (
              SELECT 1 FROM INSPECTION i
              JOIN INSPECTION_VIOLATION iv ON iv.inspection_id = i.inspection_id
              JOIN VIOLATION_TYPE vt ON vt.violation_code = iv.violation_code
              WHERE i.license_no = e.license_no AND i.inspected_at > v_as_of - INTERVAL 12 MONTH
                AND vt.category = p_exclude_violation AND (iv.status = 'Fail' OR iv.status IS NULL))), FALSE)
  FROM ESTABLISHMENT e
  JOIN v_search_text st ON st.license_no = e.license_no
  LEFT JOIN LATERAL (
    SELECT i.inspected_at, rt.category
    FROM INSPECTION i
    JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
    WHERE i.license_no = e.license_no AND rt.category <> 'other'
    ORDER BY i.inspected_at DESC
    LIMIT 1
  ) AS latest ON TRUE
  WHERE e.license_status = 'Active';

  IF v_nwords > 0 THEN
    -- Tier 1: every word starts a word somewhere in the place's text (one pass over place x query word).
    DROP TEMPORARY TABLE IF EXISTS tmp_match;
    CREATE TEMPORARY TABLE tmp_match (
      license_no VARCHAR(32) NOT NULL PRIMARY KEY,
      hits       INT NOT NULL,
      name_hits  INT NOT NULL,
      long_hits  INT NOT NULL,
      sound_hits INT NOT NULL DEFAULT 0
    );
    INSERT INTO tmp_match (license_no, hits, name_hits, long_hits)
    SELECT c.license_no,
           SUM(CONCAT(' ', c.all_key) LIKE CONCAT('% ', t.w, '%')),
           SUM(CONCAT(' ', c.name_key) LIKE CONCAT('% ', t.w, '%')),
           SUM(CHAR_LENGTH(t.w) >= 3 AND CONCAT(' ', c.name_key) LIKE CONCAT('% ', t.w, '%'))
    FROM tmp_candidates c
    CROSS JOIN tmp_words t
    GROUP BY c.license_no;

    UPDATE tmp_candidates c JOIN tmp_match m ON m.license_no = c.license_no SET c.ok_q = (m.hits = v_nwords);
    SELECT COUNT(*) INTO v_strict FROM tmp_candidates
    WHERE ok_q AND ok_result AND ok_hood AND ok_cuisine AND ok_within AND ok_violation;

    IF v_strict = 0 THEN
      -- Tier 2 (only when tier 1 found nothing): a word that didn't match may instead SOUND like a word in the
      -- name (SOUNDEX, 4+ letters, length within 2): "pizatalia" -> "Pizzatalia", "starbuks" -> "Starbucks".
      SET v_similar = TRUE;
      UPDATE tmp_match m
      JOIN (
        SELECT c.license_no,
               SUM(EXISTS (
                 SELECT 1
                 FROM JSON_TABLE(CONCAT('["', REPLACE(c.name_key, ' ', '","'), '"]'), '$[*]'
                                 COLUMNS (nw VARCHAR(100) PATH '$')) AS nwj
                 WHERE CHAR_LENGTH(nwj.nw) >= 3 AND SOUNDEX(nwj.nw) = t.sx
                   AND ABS(CHAR_LENGTH(nwj.nw) - CHAR_LENGTH(t.w)) <= 2)) AS s
        FROM tmp_candidates c
        CROSS JOIN tmp_words t
        WHERE CHAR_LENGTH(t.w) >= 4 AND NOT (CONCAT(' ', c.all_key) LIKE CONCAT('% ', t.w, '%'))
        GROUP BY c.license_no
      ) AS x ON x.license_no = m.license_no
      SET m.sound_hits = x.s;
      UPDATE tmp_candidates c JOIN tmp_match m ON m.license_no = c.license_no
      SET c.ok_q = (m.hits + m.sound_hits = v_nwords);
      SELECT COUNT(*) INTO v_strict FROM tmp_candidates
      WHERE ok_q AND ok_result AND ok_hood AND ok_cuisine AND ok_within AND ok_violation;
      IF v_strict = 0 THEN
        -- Tier 3: places matching at least one name word or sound-alike ("showing similar names")
        UPDATE tmp_candidates c JOIN tmp_match m ON m.license_no = c.license_no
        -- (real words only: 3+ letters, and at least half of them, so "' OR 1=1" or a sentence matches nothing)
        SET c.ok_q = (v_nlong > 0 AND 2 * (m.long_hits + m.sound_hits) >= v_nlong);
      END IF;
    END IF;

    UPDATE tmp_candidates c
    JOIN tmp_match m ON m.license_no = c.license_no
    SET c.relevance = c.relevance
                      + 10 * (c.name_key LIKE CONCAT(v_key, '%'))
                      + 6 * (CONCAT(' ', c.name_key) LIKE CONCAT('% ', v_key, '%'))
                      + 3 * m.name_hits + m.hits + m.sound_hits;
    DROP TEMPORARY TABLE IF EXISTS tmp_match;
  END IF;

  IF v_need_risk THEN
    -- one set-based pass over the risk window for every candidate (not one function call per place)
    UPDATE tmp_candidates c JOIN v_risk_score r ON r.license_no = c.license_no SET c.risk_score = r.risk_score;
  END IF;
  IF p_risk_min IS NOT NULL OR p_risk_max IS NOT NULL THEN
    UPDATE tmp_candidates
       SET ok_risk = COALESCE(risk_score BETWEEN COALESCE(p_risk_min, 0) AND COALESCE(p_risk_max, 100), FALSE);
  END IF;

  -- [total, similar]
  SELECT COUNT(*) AS total, v_similar AS similar FROM tmp_candidates
  WHERE ok_q AND ok_result AND ok_hood AND ok_cuisine AND ok_risk AND ok_within AND ok_violation;

  -- [cards] [recent]: the requested page in the requested order. Each CASE is NULL for the other sorts.
  CALL sp_page_reset();
  INSERT INTO tmp_page (license_no, distance_m)
  SELECT license_no, distance_m FROM tmp_candidates
  WHERE ok_q AND ok_result AND ok_hood AND ok_cuisine AND ok_risk AND ok_within AND ok_violation
  ORDER BY CASE WHEN p_sort = 'risk' THEN COALESCE(risk_score, 101) END ASC,
           CASE WHEN p_sort = 'recent' THEN latest_at END DESC,
           CASE WHEN p_sort = 'relevance' THEN relevance END DESC,
           CASE WHEN p_sort <> 'name' THEN COALESCE(distance_m, 1e9) END ASC,
           business_name ASC, license_no ASC
  LIMIT p_limit OFFSET p_offset;
  CALL sp_emit_cards();

  -- [facet: result]
  SELECT latest_category AS value, COUNT(*) AS count FROM tmp_candidates
  WHERE latest_category IS NOT NULL AND ok_q AND ok_hood AND ok_cuisine AND ok_risk AND ok_within AND ok_violation
  GROUP BY latest_category ORDER BY FIELD(latest_category, 'pass', 'conditional', 'fail', 'closed');

  -- [facet: neighborhood] every neighborhood, zero counts included
  SELECT n.neighborhood_id AS id, n.name, COUNT(c.license_no) AS count
  FROM NEIGHBORHOOD n
  LEFT JOIN tmp_candidates c ON c.neighborhood_id = n.neighborhood_id
       AND c.ok_q AND c.ok_result AND c.ok_cuisine AND c.ok_risk AND c.ok_within AND c.ok_violation
  GROUP BY n.neighborhood_id, n.name ORDER BY n.name;

  -- [facet: cuisine]
  SELECT cuisine_group AS value, COUNT(*) AS count FROM tmp_candidates
  WHERE cuisine_group IS NOT NULL AND ok_q AND ok_result AND ok_hood AND ok_risk AND ok_within AND ok_violation
  GROUP BY cuisine_group ORDER BY count DESC, cuisine_group;

  -- [facet: within days] one row: how many would remain for each time option
  SELECT SUM(latest_at >= v_as_of - INTERVAL 30 DAY)  AS d30,
         SUM(latest_at >= v_as_of - INTERVAL 90 DAY)  AS d90,
         SUM(latest_at >= v_as_of - INTERVAL 180 DAY) AS d180,
         SUM(latest_at >= v_as_of - INTERVAL 365 DAY) AS d365
  FROM tmp_candidates
  WHERE ok_q AND ok_result AND ok_hood AND ok_cuisine AND ok_risk AND ok_violation;

  DROP TEMPORARY TABLE IF EXISTS tmp_page;
  DROP TEMPORARY TABLE IF EXISTS tmp_candidates;
  DROP TEMPORARY TABLE IF EXISTS tmp_words;
END $$

-- Suggestions while typing (the search field's dropdown). Same normal form and filler-word rule as sp_search.
--   places         up to p_limit active places whose NAME has every word at a word start (sound-alikes too
--                  when nothing matches that way), names starting with the query first, then nearest (with a
--                  point, used for this call only) or A to Z
--   cuisines       cuisine labels starting with the query ("th" -> Thai), most places first, up to 3
--   neighborhoods  neighborhoods with a word starting with the query ("end" -> South End), up to 3
-- Result sets: [places] [cuisines] [neighborhoods]
CREATE PROCEDURE sp_suggest(IN p_q VARCHAR(100), IN p_lat DOUBLE, IN p_lng DOUBLE, IN p_limit INT)
BEGIN
  DECLARE v_key VARCHAR(1000);
  DECLARE v_nwords INT DEFAULT 0;
  DECLARE v_found INT DEFAULT 0;
  SET p_limit = LEAST(GREATEST(COALESCE(p_limit, 6), 1), 10);
  IF p_lat IS NULL OR p_lng IS NULL OR p_lat NOT BETWEEN 42.0 AND 42.6 OR p_lng NOT BETWEEN -71.4 AND -70.8 THEN
    SET p_lat = NULL; SET p_lng = NULL;
  END IF;
  SET v_key = fn_search_key(p_q);

  DROP TEMPORARY TABLE IF EXISTS tmp_words;
  CREATE TEMPORARY TABLE tmp_words (w VARCHAR(100) NOT NULL, sx VARCHAR(40) NOT NULL);
  INSERT INTO tmp_words (w, sx)
  SELECT DISTINCT j.w, SOUNDEX(j.w)
  FROM JSON_TABLE(CONCAT('["', REPLACE(v_key, ' ', '","'), '"]'), '$[*]' COLUMNS (w VARCHAR(100) PATH '$')) AS j
  WHERE j.w <> '' AND j.w NOT IN ('and', 'the', 'of', 'at', 'n');
  SELECT COUNT(*) INTO v_nwords FROM tmp_words;
  IF v_nwords = 0 THEN
    INSERT INTO tmp_words (w, sx)
    SELECT DISTINCT j.w, SOUNDEX(j.w)
    FROM JSON_TABLE(CONCAT('["', REPLACE(v_key, ' ', '","'), '"]'), '$[*]' COLUMNS (w VARCHAR(100) PATH '$')) AS j
    WHERE j.w <> '';
    SELECT COUNT(*) INTO v_nwords FROM tmp_words;
  ELSE
    SET v_key = TRIM(REGEXP_REPLACE(CONCAT(' ', v_key, ' '), ' (and|the|of|at|n)(?= )', ''));
  END IF;

  DROP TEMPORARY TABLE IF EXISTS tmp_hits;
  CREATE TEMPORARY TABLE tmp_hits (
    license_no VARCHAR(32) NOT NULL PRIMARY KEY,
    prefix_hits INT NOT NULL,
    sound_hits INT NOT NULL DEFAULT 0,
    starts BOOLEAN NOT NULL
  );
  IF v_nwords > 0 THEN
    -- names with at least one word starting with a query word (cheap LIKE; keeps tmp_hits small)
    INSERT INTO tmp_hits (license_no, prefix_hits, starts)
    SELECT st.license_no,
           SUM(CONCAT(' ', st.name_key) LIKE CONCAT('% ', t.w, '%')),
           MAX(st.name_key LIKE CONCAT(v_key, '%'))
    FROM v_search_text st
    JOIN ESTABLISHMENT e ON e.license_no = st.license_no AND e.license_status = 'Active'
    CROSS JOIN tmp_words t
    GROUP BY st.license_no
    HAVING SUM(CONCAT(' ', st.name_key) LIKE CONCAT('% ', t.w, '%')) > 0;
    SELECT COUNT(*) INTO v_found FROM tmp_hits WHERE prefix_hits = v_nwords;

    IF v_found = 0 THEN
      -- close spellings, only when nothing matched as typed (SOUNDEX, 4+ letters, length within 2)
      INSERT INTO tmp_hits (license_no, prefix_hits, sound_hits, starts)
      SELECT x.license_no, 0, x.s, FALSE
      FROM (
        SELECT st.license_no,
               SUM(CHAR_LENGTH(t.w) >= 4 AND EXISTS (
                 SELECT 1
                 FROM JSON_TABLE(CONCAT('["', REPLACE(st.name_key, ' ', '","'), '"]'), '$[*]'
                                 COLUMNS (nw VARCHAR(100) PATH '$')) AS nwj
                 WHERE CHAR_LENGTH(nwj.nw) >= 3 AND SOUNDEX(nwj.nw) = t.sx
                   AND ABS(CHAR_LENGTH(nwj.nw) - CHAR_LENGTH(t.w)) <= 2)) AS s
        FROM v_search_text st
        JOIN ESTABLISHMENT e ON e.license_no = st.license_no AND e.license_status = 'Active'
        CROSS JOIN tmp_words t
        GROUP BY st.license_no
      ) AS x
      WHERE x.s > 0
      ON DUPLICATE KEY UPDATE sound_hits = VALUES(sound_hits);
    END IF;
  END IF;

  CALL sp_page_reset();
  INSERT INTO tmp_page (license_no, distance_m)
  SELECT h.license_no,
         IF(p_lat IS NULL OR e.latitude IS NULL, NULL,
            ST_Distance_Sphere(POINT(p_lng, p_lat), POINT(e.longitude, e.latitude))) AS d
  FROM tmp_hits h
  JOIN ESTABLISHMENT e ON e.license_no = h.license_no
  WHERE IF(v_found > 0, h.prefix_hits = v_nwords, h.prefix_hits + h.sound_hits >= v_nwords)
  ORDER BY h.starts DESC, h.prefix_hits DESC, COALESCE(d, 1e9), e.business_name
  LIMIT p_limit;

  -- [places]: just what a suggestion row shows (name, neighborhood, latest result, distance)
  SELECT c.license_no, c.business_name, c.neighborhood, p.distance_m,
         c.latest_code, c.latest_label, c.latest_category, c.latest_at
  FROM tmp_page p
  JOIN v_establishment_card c ON c.license_no = p.license_no
  ORDER BY p.ord;

  -- [cuisines] The test sits in HAVING so it runs once per cuisine label (~40), not once per place: a WHERE on
  -- a derived table would be pushed down to every row, and fn_search_key costs ~0.5 ms a call (regex compile).
  SELECT e.cuisine AS label, e.cuisine_group, COUNT(*) AS count
  FROM ESTABLISHMENT e
  WHERE e.license_status = 'Active' AND e.cuisine_group IS NOT NULL AND v_key <> ''
  GROUP BY e.cuisine, e.cuisine_group
  HAVING CONCAT(' ', fn_search_key(e.cuisine)) LIKE CONCAT('% ', v_key, '%')
  ORDER BY count DESC, label
  LIMIT 3;

  -- [neighborhoods]
  SELECT n.neighborhood_id AS id, n.name, COUNT(e.license_no) AS count
  FROM NEIGHBORHOOD n
  LEFT JOIN ESTABLISHMENT e ON e.neighborhood_id = n.neighborhood_id AND e.license_status = 'Active'
  WHERE v_key <> '' AND CONCAT(' ', fn_search_key(n.name)) LIKE CONCAT('% ', v_key, '%')
  GROUP BY n.neighborhood_id, n.name
  HAVING COUNT(e.license_no) > 0
  ORDER BY count DESC, n.name
  LIMIT 3;

  DROP TEMPORARY TABLE IF EXISTS tmp_page;
  DROP TEMPORARY TABLE IF EXISTS tmp_hits;
  DROP TEMPORARY TABLE IF EXISTS tmp_words;
END $$

-- ------------------------------------------------------------------ one restaurant

-- Result sets: [cards] [recent] [detail]. All empty for an unknown license (the API answers 404).
CREATE PROCEDURE sp_establishment_detail(IN p_license_no VARCHAR(32))
BEGIN
  CALL sp_page_reset();
  INSERT INTO tmp_page (license_no) SELECT license_no FROM ESTABLISHMENT WHERE license_no = p_license_no;
  CALL sp_emit_cards();

  SELECT e.license_category, e.category_description, e.license_status, e.issued_at, e.expires_at,
         ch.chain_id, ch.chain_name,
         (SELECT COUNT(*) FROM ESTABLISHMENT x
           WHERE x.chain_id = e.chain_id AND x.license_status = 'Active') AS chain_location_count,
         (SELECT COUNT(*) FROM FOLLOW f WHERE f.license_no = e.license_no) AS follower_count,
         (SELECT COUNT(*) FROM REVIEW r WHERE r.license_no = e.license_no) AS review_count,
         (SELECT ROUND(AVG(r.rating), 2) FROM REVIEW r WHERE r.license_no = e.license_no) AS review_average
  FROM ESTABLISHMENT e
  LEFT JOIN CHAIN ch ON ch.chain_id = e.chain_id
  WHERE e.license_no = p_license_no;

  DROP TEMPORARY TABLE IF EXISTS tmp_page;
END $$

-- The full inspection and violation timeline, newest first ('other' visits included, labelled as such).
-- Result sets: [inspections] [violations]
CREATE PROCEDURE sp_establishment_history(IN p_license_no VARCHAR(32))
BEGIN
  SELECT s.inspection_id, s.inspected_at, s.result_code, s.result_label, s.category,
         s.violation_count, s.critical_count
  FROM v_inspection_summary s
  WHERE s.license_no = p_license_no
  ORDER BY s.inspected_at DESC, s.inspection_id DESC;

  SELECT iv.inspection_violation_id, iv.inspection_id, iv.violation_code, vt.description, vt.severity,
         vt.category, vt.plain_description, iv.status, iv.status_date, iv.comments
  FROM INSPECTION i
  JOIN INSPECTION_VIOLATION iv ON iv.inspection_id = i.inspection_id
  JOIN VIOLATION_TYPE vt ON vt.violation_code = iv.violation_code
  WHERE i.license_no = p_license_no
  ORDER BY i.inspected_at DESC, vt.severity DESC, iv.inspection_violation_id;
END $$

-- "How it compares": the median risk estimate of active places in Boston (p_neighborhood_id NULL) or in one
-- neighborhood, and (neighborhood only) every place's estimate for the dot plot.
-- Result sets: [scope: median, count] [points] (points empty for Boston-wide).
CREATE PROCEDURE sp_risk_distribution(IN p_neighborhood_id INT UNSIGNED)
BEGIN
  DROP TEMPORARY TABLE IF EXISTS tmp_risk;
  CREATE TEMPORARY TABLE tmp_risk (
    license_no    VARCHAR(32) NOT NULL PRIMARY KEY,
    business_name VARCHAR(200) NOT NULL,
    risk          TINYINT UNSIGNED NOT NULL
  );
  INSERT INTO tmp_risk (license_no, business_name, risk)
  SELECT e.license_no, e.business_name, r.risk_score
  FROM ESTABLISHMENT e
  JOIN v_risk_score r ON r.license_no = e.license_no
  WHERE e.license_status = 'Active'
    AND (p_neighborhood_id IS NULL OR e.neighborhood_id = p_neighborhood_id);

  -- Median = mean of the middle one or two values, found by ranking (ROW_NUMBER) against the count.
  SELECT IF(p_neighborhood_id IS NULL, 'city', 'neighborhood') AS scope,
         COALESCE((SELECT n.name FROM NEIGHBORHOOD n WHERE n.neighborhood_id = p_neighborhood_id), 'Boston') AS label,
         ROUND(AVG(m.risk)) AS median,
         COALESCE(MAX(m.cnt), 0) AS count
  FROM (
    SELECT t.risk, ROW_NUMBER() OVER (ORDER BY t.risk) AS rn, COUNT(*) OVER () AS cnt
    FROM tmp_risk t
  ) AS m
  WHERE m.rn IN (FLOOR((m.cnt + 1) / 2), CEIL((m.cnt + 1) / 2));

  SELECT t.license_no, t.business_name AS name, t.risk
  FROM tmp_risk t
  WHERE p_neighborhood_id IS NOT NULL
  ORDER BY t.risk, t.business_name;

  DROP TEMPORARY TABLE IF EXISTS tmp_risk;
END $$

-- ------------------------------------------------------------------ chains

-- Every active location of one chain. Result sets: [chain] [cards] [recent]
CREATE PROCEDURE sp_chain_comparison(IN p_chain_id INT UNSIGNED)
BEGIN
  SELECT chain_id, chain_name, location_count FROM v_chain_locations WHERE chain_id = p_chain_id;

  CALL sp_page_reset();
  INSERT INTO tmp_page (license_no)
  SELECT e.license_no FROM ESTABLISHMENT e
  WHERE e.chain_id = p_chain_id AND e.license_status = 'Active'
  ORDER BY e.business_name, e.address, e.license_no;
  CALL sp_emit_cards();
  DROP TEMPORARY TABLE IF EXISTS tmp_page;
END $$

-- ------------------------------------------------------------------ a user's follows and alerts

-- Result sets: [follows] [cards] [recent]. Only the given user's rows (the API passes the session's user).
CREATE PROCEDURE sp_follows(IN p_user_id INT UNSIGNED)
BEGIN
  SELECT f.license_no, f.followed_at FROM FOLLOW f WHERE f.user_id = p_user_id ORDER BY f.followed_at DESC, f.license_no;

  CALL sp_page_reset();
  INSERT INTO tmp_page (license_no)
  SELECT f.license_no FROM FOLLOW f WHERE f.user_id = p_user_id ORDER BY f.followed_at DESC, f.license_no;
  CALL sp_emit_cards();
  DROP TEMPORARY TABLE IF EXISTS tmp_page;
END $$

-- The newest 100 alerts for one user, each with the visit before it ("Before: Pass, Mar 4").
-- Result sets: [alerts] [unread] [cards] [recent]
CREATE PROCEDURE sp_alerts(IN p_user_id INT UNSIGNED)
BEGIN
  DROP TEMPORARY TABLE IF EXISTS tmp_alerts;
  CREATE TEMPORARY TABLE tmp_alerts AS
  SELECT a.alert_id, a.inspection_id, a.created_at, a.is_read,
         s.license_no, e.business_name, s.inspected_at, s.result_code, s.result_label, s.category,
         s.violation_count, s.critical_count,
         prev.inspected_at AS prev_at, prev.result_code AS prev_code, prev.result_label AS prev_label,
         prev.category AS prev_category
  FROM ALERT a
  JOIN v_inspection_summary s ON s.inspection_id = a.inspection_id
  JOIN ESTABLISHMENT e ON e.license_no = s.license_no
  LEFT JOIN LATERAL (
    SELECT i2.inspected_at, i2.result_code, rt2.description AS result_label, rt2.category
    FROM INSPECTION i2
    JOIN RESULT_TYPE rt2 ON rt2.result_code = i2.result_code
    WHERE i2.license_no = s.license_no AND i2.inspected_at < s.inspected_at AND rt2.category <> 'other'
    ORDER BY i2.inspected_at DESC
    LIMIT 1
  ) AS prev ON TRUE
  WHERE a.user_id = p_user_id
  ORDER BY a.created_at DESC, a.alert_id DESC
  LIMIT 100;

  SELECT * FROM tmp_alerts ORDER BY created_at DESC, alert_id DESC;
  SELECT COUNT(*) AS unread FROM ALERT WHERE user_id = p_user_id AND is_read = FALSE;

  CALL sp_page_reset();
  INSERT INTO tmp_page (license_no)
  SELECT license_no FROM tmp_alerts GROUP BY license_no ORDER BY MAX(created_at) DESC, license_no;
  CALL sp_emit_cards();
  DROP TEMPORARY TABLE IF EXISTS tmp_page;
  DROP TEMPORARY TABLE IF EXISTS tmp_alerts;
END $$

-- ------------------------------------------------------------------ insights

-- Do well-reviewed places also do well at inspections? Places with p_min_reviews+ reviews: average rating
-- next to the risk estimate and the latest City result. Result set: [rows]
CREATE PROCEDURE sp_reviews_vs_inspections(IN p_min_reviews INT)
BEGIN
  SET p_min_reviews = LEAST(GREATEST(COALESCE(p_min_reviews, 3), 1), 100);
  SELECT c.license_no, c.business_name, rv.review_count, rv.average_rating, c.risk_score,
         c.latest_inspection_id, c.latest_at, c.latest_code, c.latest_label, c.latest_category,
         s.violation_count AS latest_violation_count, s.critical_count AS latest_critical_count
  FROM (
    SELECT r.license_no, COUNT(*) AS review_count, ROUND(AVG(r.rating), 2) AS average_rating
    FROM REVIEW r
    GROUP BY r.license_no
    HAVING COUNT(*) >= p_min_reviews
  ) AS rv
  JOIN v_establishment_card c ON c.license_no = rv.license_no
  LEFT JOIN v_inspection_summary s ON s.inspection_id = c.latest_inspection_id
  ORDER BY rv.review_count DESC, rv.average_rating DESC, c.business_name;
END $$

-- Recovery tracking over failed inspections in the 12 months before the as-of date.
--   p_kind 'improved': one row per active place, its latest fail, when a pass followed it (= passing now)
--   p_kind 'repeat':   one row per active place, its latest fail whose very next result was another fail
--   p_kind 'all':      every fail at an active place, newest first
-- Result sets: [summary] [rows] [cards] [recent]
CREATE PROCEDURE sp_recovery(IN p_kind VARCHAR(10), IN p_neighborhood_id INT UNSIGNED, IN p_limit INT)
BEGIN
  DECLARE v_as_of DATE;
  DECLARE v_median INT;
  SELECT as_of INTO v_as_of FROM v_as_of;
  IF p_kind IS NULL OR p_kind NOT IN ('improved', 'repeat', 'all') THEN SET p_kind = 'all'; END IF;
  SET p_limit = LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);

  DROP TEMPORARY TABLE IF EXISTS tmp_fails;
  CREATE TEMPORARY TABLE tmp_fails AS
  SELECT v.license_no, e.business_name, e.license_status, v.inspection_id, v.fail_at, v.next_pass_at,
         v.days_to_recover, v.is_repeat_failure,
         ROW_NUMBER() OVER (PARTITION BY v.license_no ORDER BY v.fail_at DESC, v.inspection_id DESC) AS place_rank,
         ROW_NUMBER() OVER (PARTITION BY v.license_no, v.is_repeat_failure
                            ORDER BY v.fail_at DESC, v.inspection_id DESC) AS kind_rank
  FROM v_recovery v
  JOIN ESTABLISHMENT e ON e.license_no = v.license_no
  WHERE v.fail_at > v_as_of - INTERVAL 12 MONTH
    AND (p_neighborhood_id IS NULL OR e.neighborhood_id = p_neighborhood_id);

  -- [summary] median days to pass again = the middle value(s) of the ranked recoveries (ROW_NUMBER vs COUNT)
  SELECT ROUND(AVG(m.days_to_recover)) INTO v_median
  FROM (
    SELECT f.days_to_recover, ROW_NUMBER() OVER (ORDER BY f.days_to_recover) AS rn, COUNT(*) OVER () AS cnt
    FROM tmp_fails f
    WHERE f.days_to_recover IS NOT NULL
  ) AS m
  WHERE m.rn IN (FLOOR((m.cnt + 1) / 2), CEIL((m.cnt + 1) / 2));

  SELECT COUNT(*) AS failed_inspections,
         AVG(f.next_pass_at IS NOT NULL) AS recovered_share,
         v_median AS median_days_to_recover,
         COUNT(DISTINCT IF(f.is_repeat_failure, f.license_no, NULL)) AS repeat_places
  FROM tmp_fails f;

  DROP TEMPORARY TABLE IF EXISTS tmp_rows;
  CREATE TEMPORARY TABLE tmp_rows AS
  SELECT f.license_no, f.business_name, f.inspection_id, f.fail_at, f.next_pass_at, f.days_to_recover, f.is_repeat_failure
  FROM tmp_fails f
  WHERE f.license_status = 'Active'
    AND (p_kind = 'all'
         OR (p_kind = 'improved' AND f.place_rank = 1 AND f.next_pass_at IS NOT NULL)
         OR (p_kind = 'repeat' AND f.is_repeat_failure AND f.kind_rank = 1))
  ORDER BY f.fail_at DESC, f.inspection_id DESC
  LIMIT p_limit;

  -- [rows]
  SELECT * FROM tmp_rows ORDER BY fail_at DESC, inspection_id DESC;

  -- [cards] [recent] for the places in those rows
  CALL sp_page_reset();
  INSERT INTO tmp_page (license_no)
  SELECT license_no FROM tmp_rows GROUP BY license_no ORDER BY MAX(fail_at) DESC, license_no;
  CALL sp_emit_cards();

  DROP TEMPORARY TABLE IF EXISTS tmp_page;
  DROP TEMPORARY TABLE IF EXISTS tmp_rows;
  DROP TEMPORARY TABLE IF EXISTS tmp_fails;
END $$

-- Boston-wide (p_neighborhood_id NULL) or one neighborhood's numbers for the 12 months before the as-of date.
-- "Inspections" are decisive visits (pass / fail / closed); failed includes closures.
-- Result sets: [headline] [months] [top violations]
CREATE PROCEDURE sp_city_insights(IN p_neighborhood_id INT UNSIGNED)
BEGIN
  DECLARE v_as_of DATE;
  DECLARE v_end DATETIME;
  SELECT as_of INTO v_as_of FROM v_as_of;
  SET v_end = v_as_of + INTERVAL 1 DAY;                       -- the whole as-of day

  SELECT v_as_of - INTERVAL 12 MONTH + INTERVAL 1 DAY AS period_start,
         v_as_of AS period_end,
         COUNT(*) AS inspections,
         COALESCE(SUM(rt.category = 'pass'), 0) AS passed,
         COALESCE(SUM(rt.category = 'conditional'), 0) AS conditional,
         COALESCE(SUM(rt.category IN ('fail', 'closed')), 0) AS failed,
         SUM(rt.category = 'pass') / NULLIF(COUNT(*), 0) AS pass_rate,
         (SELECT SUM(rt2.category = 'pass') / NULLIF(COUNT(*), 0)
            FROM INSPECTION i2
            JOIN RESULT_TYPE rt2 ON rt2.result_code = i2.result_code
            JOIN ESTABLISHMENT e2 ON e2.license_no = i2.license_no
           WHERE i2.inspected_at > v_as_of - INTERVAL 24 MONTH AND i2.inspected_at <= v_as_of - INTERVAL 12 MONTH
             AND rt2.category <> 'other'
             AND (p_neighborhood_id IS NULL OR e2.neighborhood_id = p_neighborhood_id)) AS pass_rate_prev_year,
         (SELECT COUNT(*)
            FROM INSPECTION i3
            JOIN INSPECTION_VIOLATION iv ON iv.inspection_id = i3.inspection_id
            JOIN VIOLATION_TYPE vt ON vt.violation_code = iv.violation_code
            JOIN ESTABLISHMENT e3 ON e3.license_no = i3.license_no
           WHERE i3.inspected_at > v_as_of - INTERVAL 12 MONTH AND i3.inspected_at < v_end
             AND vt.severity = 3 AND (iv.status = 'Fail' OR iv.status IS NULL)
             AND (p_neighborhood_id IS NULL OR e3.neighborhood_id = p_neighborhood_id)) AS critical_citations,
         (SELECT COUNT(*) FROM ESTABLISHMENT e4
           WHERE e4.license_status = 'Active'
             AND (p_neighborhood_id IS NULL OR e4.neighborhood_id = p_neighborhood_id)) AS establishments,
         (SELECT COUNT(DISTINCT e5.neighborhood_id) FROM ESTABLISHMENT e5
           WHERE e5.license_status = 'Active' AND e5.neighborhood_id IS NOT NULL
             AND (p_neighborhood_id IS NULL OR e5.neighborhood_id = p_neighborhood_id)) AS neighborhoods
  FROM INSPECTION i
  JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
  JOIN ESTABLISHMENT e ON e.license_no = i.license_no
  WHERE i.inspected_at > v_as_of - INTERVAL 12 MONTH AND i.inspected_at < v_end
    AND rt.category <> 'other'
    AND (p_neighborhood_id IS NULL OR e.neighborhood_id = p_neighborhood_id);

  -- [months] the last 12 calendar months, oldest first
  SELECT DATE_FORMAT(i.inspected_at, '%Y-%m') AS month,
         COUNT(*) AS inspections,
         SUM(rt.category = 'pass') AS passed,
         SUM(rt.category IN ('fail', 'closed')) AS failed
  FROM INSPECTION i
  JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
  JOIN ESTABLISHMENT e ON e.license_no = i.license_no
  WHERE i.inspected_at >= DATE_FORMAT(v_as_of - INTERVAL 11 MONTH, '%Y-%m-01') AND i.inspected_at < v_end
    AND rt.category <> 'other'
    AND (p_neighborhood_id IS NULL OR e.neighborhood_id = p_neighborhood_id)
  GROUP BY month
  ORDER BY month;

  -- [top violations] the 8 most-cited violation types in the period
  SELECT vt.violation_code AS code, vt.description, vt.plain_description AS plain, vt.severity, vt.category,
         COUNT(*) AS citations
  FROM INSPECTION i
  JOIN INSPECTION_VIOLATION iv ON iv.inspection_id = i.inspection_id
  JOIN VIOLATION_TYPE vt ON vt.violation_code = iv.violation_code
  JOIN ESTABLISHMENT e ON e.license_no = i.license_no
  WHERE i.inspected_at > v_as_of - INTERVAL 12 MONTH AND i.inspected_at < v_end
    AND (iv.status = 'Fail' OR iv.status IS NULL)
    AND (p_neighborhood_id IS NULL OR e.neighborhood_id = p_neighborhood_id)
  GROUP BY vt.violation_code, vt.description, vt.plain_description, vt.severity, vt.category
  ORDER BY citations DESC, vt.violation_code
  LIMIT 8;
END $$

-- Every neighborhood side by side for the 12 months before the as-of date.
-- Result sets: [neighborhoods] [months per neighborhood] [top 5 violations per neighborhood]
CREATE PROCEDURE sp_neighborhood_insights()
BEGIN
  DECLARE v_as_of DATE;
  DECLARE v_end DATETIME;
  SELECT as_of INTO v_as_of FROM v_as_of;
  SET v_end = v_as_of + INTERVAL 1 DAY;

  -- Each active place's estimate once, then averaged per neighborhood.
  DROP TEMPORARY TABLE IF EXISTS tmp_hood_risk;
  CREATE TEMPORARY TABLE tmp_hood_risk AS
  SELECT e.neighborhood_id, AVG(r.risk_score) AS average_risk
  FROM ESTABLISHMENT e
  JOIN v_risk_score r ON r.license_no = e.license_no
  WHERE e.license_status = 'Active' AND e.neighborhood_id IS NOT NULL
  GROUP BY e.neighborhood_id;

  SELECT n.neighborhood_id AS id, n.name,
         (SELECT COUNT(*) FROM ESTABLISHMENT x
           WHERE x.neighborhood_id = n.neighborhood_id AND x.license_status = 'Active') AS establishments,
         COALESCE(cur.inspections, 0) AS inspections,
         COALESCE(cur.passed, 0) AS passed,
         0 AS conditional,
         COALESCE(cur.failed, 0) AS failed,
         COALESCE(cur.failed / NULLIF(cur.inspections, 0), 0) AS fail_rate,
         prev.pass_rate AS pass_rate_prev_year,
         ROUND(hr.average_risk, 1) AS average_risk
  FROM NEIGHBORHOOD n
  LEFT JOIN (
    SELECT e.neighborhood_id, COUNT(*) AS inspections,
           SUM(rt.category = 'pass') AS passed, SUM(rt.category IN ('fail', 'closed')) AS failed
    FROM INSPECTION i
    JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
    JOIN ESTABLISHMENT e ON e.license_no = i.license_no
    WHERE i.inspected_at > v_as_of - INTERVAL 12 MONTH AND i.inspected_at < v_end AND rt.category <> 'other'
    GROUP BY e.neighborhood_id
  ) AS cur ON cur.neighborhood_id = n.neighborhood_id
  LEFT JOIN (
    SELECT e.neighborhood_id, SUM(rt.category = 'pass') / NULLIF(COUNT(*), 0) AS pass_rate
    FROM INSPECTION i
    JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
    JOIN ESTABLISHMENT e ON e.license_no = i.license_no
    WHERE i.inspected_at > v_as_of - INTERVAL 24 MONTH AND i.inspected_at <= v_as_of - INTERVAL 12 MONTH
      AND rt.category <> 'other'
    GROUP BY e.neighborhood_id
  ) AS prev ON prev.neighborhood_id = n.neighborhood_id
  LEFT JOIN tmp_hood_risk hr ON hr.neighborhood_id = n.neighborhood_id
  ORDER BY n.name;

  SELECT e.neighborhood_id AS id, DATE_FORMAT(i.inspected_at, '%Y-%m') AS month, COUNT(*) AS inspections,
         SUM(rt.category = 'pass') AS passed, SUM(rt.category IN ('fail', 'closed')) AS failed
  FROM INSPECTION i
  JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
  JOIN ESTABLISHMENT e ON e.license_no = i.license_no
  WHERE i.inspected_at >= DATE_FORMAT(v_as_of - INTERVAL 11 MONTH, '%Y-%m-01') AND i.inspected_at < v_end
    AND rt.category <> 'other' AND e.neighborhood_id IS NOT NULL
  GROUP BY e.neighborhood_id, month
  ORDER BY e.neighborhood_id, month;

  -- Top 5 per neighborhood: rank each neighborhood's violation counts with ROW_NUMBER, keep ranks 1-5.
  SELECT t.id, t.code, t.description, t.plain, t.severity, t.category, t.citations
  FROM (
    SELECT e.neighborhood_id AS id, vt.violation_code AS code, vt.description, vt.plain_description AS plain,
           vt.severity, vt.category, COUNT(*) AS citations,
           ROW_NUMBER() OVER (PARTITION BY e.neighborhood_id ORDER BY COUNT(*) DESC, vt.violation_code) AS rn
    FROM INSPECTION i
    JOIN INSPECTION_VIOLATION iv ON iv.inspection_id = i.inspection_id
    JOIN VIOLATION_TYPE vt ON vt.violation_code = iv.violation_code
    JOIN ESTABLISHMENT e ON e.license_no = i.license_no
    WHERE i.inspected_at > v_as_of - INTERVAL 12 MONTH AND i.inspected_at < v_end
      AND (iv.status = 'Fail' OR iv.status IS NULL) AND e.neighborhood_id IS NOT NULL
    GROUP BY e.neighborhood_id, vt.violation_code, vt.description, vt.plain_description, vt.severity, vt.category
  ) AS t
  WHERE t.rn <= 5
  ORDER BY t.id, t.rn;

  DROP TEMPORARY TABLE IF EXISTS tmp_hood_risk;
END $$

-- ------------------------------------------------------------------ admin: live demo of the alert trigger

-- Records a new inspection (date = p_date at the current time). trg_inspection_after_insert then alerts every
-- follower when the result is a fail or a closure. Result set: [inspection_id, alerts_created]
CREATE PROCEDURE sp_admin_add_inspection(IN p_license_no VARCHAR(32), IN p_date DATE, IN p_result_code VARCHAR(32))
BEGIN
  DECLARE v_id INT UNSIGNED;
  IF NOT EXISTS (SELECT 1 FROM ESTABLISHMENT WHERE license_no = p_license_no) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'unknown_license';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM RESULT_TYPE WHERE result_code = p_result_code) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'unknown_result_code';
  END IF;
  INSERT INTO INSPECTION (license_no, result_code, inspected_at)
  VALUES (p_license_no, p_result_code, TIMESTAMP(p_date, CURRENT_TIME()));
  SET v_id = LAST_INSERT_ID();
  SELECT v_id AS inspection_id, (SELECT COUNT(*) FROM ALERT WHERE inspection_id = v_id) AS alerts_created;
END $$

DELIMITER ;
