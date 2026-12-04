-- =====================================================================================================
-- SafePlate Boston · 04_views.sql · derived values: computed on read, never stored.
--
--   v_as_of               the date the loaded City data runs to (every time window counts back from it)
--   v_risk_score          SafePlate's risk estimate for every place with recent inspections (the formula)
--   fn_risk_score()       one place's estimate, read from v_risk_score
--   v_inspection_summary  one row per inspection with its result and how many violations were cited
--   v_latest_inspection   each place's latest pass / fail / closed result (window function)
--   v_establishment_card  what every list card shows: place + neighborhood + latest result + risk
--   v_recovery            for each failed inspection: the next pass, days to recover, repeat failure (LATERAL)
--   v_chain_locations     chains with their active location counts
--
-- "Cited" violations: status 'Fail' (or no status recorded). A follow-up visit lists earlier violations
-- again with status 'Pass' when they were fixed; those are not counted against the place.
-- =====================================================================================================

SET NAMES utf8mb4;

-- ------------------------------------------------------------------ as-of date

-- The latest ETL run's as-of date (the newest inspection in the City file), or today before any load.
-- Anchoring windows to the data, not the clock, keeps scores stable between data refreshes.
CREATE OR REPLACE VIEW v_as_of AS
SELECT COALESCE((SELECT d.as_of_date FROM DATA_LOAD d ORDER BY d.load_id DESC LIMIT 1), CURRENT_DATE()) AS as_of;

-- ------------------------------------------------------------------ risk score

-- SafePlate's own estimate, 0-100, lower is better. NULL = no inspections in the last 24 months.
-- Over inspections in the 24 months before the as-of date, with recency r = 1 - months_ago / 24 (linear, 0 at
-- 24 months; visits after the as-of date, e.g. the admin demo, count as fully recent):
--   V = sum over cited violations of w(severity) * r      w(1) = 1, w(2) = 3, w(3) = 5
--   F = sum over failed or closed inspections of 8 * r
--   R = 12 when there are 2+ failed or closed inspections in the window (repeat failure), else 0
--   risk = ROUND(100 * (1 - EXP(-(V + F + R) / 40)))      saturating: approaches 100, never exceeds it
-- K = 40 is calibrated on the real data (Nov 2026 load): the worst ~10% of active places score High (80+) and
-- the median is ~50. (K = 30 put 22% in High: Boston fails about half its inspections, often for minor items.)
-- This view is the only place the formula lives. It is set-based (one pass over the window for all places);
-- a filter on license_no is pushed down into the grouped derived table, so one place is cheap too.
CREATE OR REPLACE VIEW v_risk_score AS
SELECT w.license_no,
       CAST(LEAST(100, ROUND(100 * (1 - EXP(-(w.points + IF(w.failures >= 2, 12, 0)) / 40)))) AS UNSIGNED) AS risk_score,
       w.inspections,
       w.failures
FROM (
  SELECT i.license_no,
         COUNT(*) AS inspections,
         SUM(rt.category IN ('fail', 'closed')) AS failures,
         SUM(LEAST(1, GREATEST(0, 1 - TIMESTAMPDIFF(DAY, i.inspected_at, a.as_of) / 730.5))
             * (IF(rt.category IN ('fail', 'closed'), 8, 0) + vp.points)) AS points
  FROM INSPECTION i
  JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
  CROSS JOIN v_as_of a
  JOIN LATERAL (
    SELECT COALESCE(SUM(CASE vt.severity WHEN 1 THEN 1 WHEN 2 THEN 3 ELSE 5 END), 0) AS points
    FROM INSPECTION_VIOLATION iv
    JOIN VIOLATION_TYPE vt ON vt.violation_code = iv.violation_code
    WHERE iv.inspection_id = i.inspection_id
      AND (iv.status = 'Fail' OR iv.status IS NULL)
  ) AS vp ON TRUE
  WHERE i.inspected_at > a.as_of - INTERVAL 24 MONTH
  GROUP BY i.license_no
) AS w;

DROP FUNCTION IF EXISTS fn_risk_score;
DELIMITER $$
-- One place's estimate (NULL = not enough recent data), read from v_risk_score so the formula exists once.
-- Used per row where a set-based join can't be (list cards); bulk work joins v_risk_score directly.
CREATE FUNCTION fn_risk_score(p_license_no VARCHAR(32))
RETURNS TINYINT UNSIGNED
READS SQL DATA
BEGIN
  DECLARE v_risk TINYINT UNSIGNED DEFAULT NULL;
  SELECT r.risk_score INTO v_risk FROM v_risk_score r WHERE r.license_no = p_license_no;
  RETURN v_risk;
END $$
DELIMITER ;

-- ------------------------------------------------------------------ inspections

-- One row per inspection with its result and violation counts. The counts come from a LATERAL derived table
-- (per inspection, through ix_iv_inspection_code_status), so filtering this view by license or inspection
-- only counts violations for the rows it returns.
CREATE OR REPLACE VIEW v_inspection_summary AS
SELECT i.inspection_id,
       i.license_no,
       i.inspected_at,
       i.result_code,
       rt.description AS result_label,
       rt.category,
       vc.violation_count,
       vc.critical_count
FROM INSPECTION i
JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
JOIN LATERAL (
  SELECT COUNT(*) AS violation_count,
         COALESCE(SUM(vt.severity = 3), 0) AS critical_count
  FROM INSPECTION_VIOLATION iv
  JOIN VIOLATION_TYPE vt ON vt.violation_code = iv.violation_code
  WHERE iv.inspection_id = i.inspection_id
    AND (iv.status = 'Fail' OR iv.status IS NULL)
) AS vc ON TRUE;

-- Each place's latest decisive result (pass / fail / closed; 'other' visits such as "Filed" are skipped).
-- ROW_NUMBER() ranks a place's inspections newest first; ties on the same timestamp break by inspection_id.
-- A WHERE on license_no is pushed into the derived table (it's the PARTITION BY column), so one place is cheap.
CREATE OR REPLACE VIEW v_latest_inspection AS
SELECT ranked.license_no, ranked.inspection_id, ranked.inspected_at, ranked.result_code,
       ranked.result_label, ranked.category
FROM (
  SELECT i.license_no, i.inspection_id, i.inspected_at, i.result_code,
         rt.description AS result_label, rt.category,
         ROW_NUMBER() OVER (PARTITION BY i.license_no ORDER BY i.inspected_at DESC, i.inspection_id DESC) AS rn
  FROM INSPECTION i
  JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
  WHERE rt.category <> 'other'
) AS ranked
WHERE ranked.rn = 1;

-- ------------------------------------------------------------------ cards

-- What a list card shows. The latest result is a LATERAL "top 1 per place" (same rule as v_latest_inspection,
-- written per row so a page of 20 cards reads 20 index ranges instead of ranking every inspection in Boston).
CREATE OR REPLACE VIEW v_establishment_card AS
SELECT e.license_no,
       e.business_name,
       e.dba_name,
       e.address,
       e.zip,
       e.neighborhood_id,
       n.name AS neighborhood,
       e.latitude,
       e.longitude,
       e.chain_id,
       e.license_status,
       e.cuisine,
       e.cuisine_group,
       latest.inspection_id AS latest_inspection_id,
       latest.inspected_at AS latest_at,
       latest.result_code AS latest_code,
       latest.result_label AS latest_label,
       latest.category AS latest_category,
       fn_risk_score(e.license_no) AS risk_score
FROM ESTABLISHMENT e
LEFT JOIN NEIGHBORHOOD n ON n.neighborhood_id = e.neighborhood_id
LEFT JOIN LATERAL (
  SELECT i.inspection_id, i.inspected_at, i.result_code, rt.description AS result_label, rt.category
  FROM INSPECTION i
  JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
  WHERE i.license_no = e.license_no
    AND rt.category <> 'other'
  ORDER BY i.inspected_at DESC        -- unique per place: the index is read backwards and stops at the first match
  LIMIT 1
) AS latest ON TRUE;

-- ------------------------------------------------------------------ recovery

-- For every failed or closed inspection: the place's next decisive result, the first pass after it, days to
-- recover, and whether the very next result was another failure. Each "next" is a LATERAL top-1 lookup on
-- (license_no, inspected_at), so a filter on fail_at or license_no only touches the matching fails.
-- (A LEAD() / MIN() OVER window version over all 220,000 inspections took ~20 s; db/queries/03 shows LEAD on a
-- 15-month window instead.)
CREATE OR REPLACE VIEW v_recovery AS
SELECT f.license_no,
       f.inspection_id,
       f.inspected_at AS fail_at,
       f.result_code,
       nxt.result_code AS next_result_code,
       np.inspected_at AS next_pass_at,
       DATEDIFF(np.inspected_at, f.inspected_at) AS days_to_recover,
       COALESCE(nxt.category IN ('fail', 'closed'), FALSE) AS is_repeat_failure
FROM INSPECTION f
JOIN RESULT_TYPE rf ON rf.result_code = f.result_code AND rf.category IN ('fail', 'closed')
LEFT JOIN LATERAL (
  SELECT i.result_code, rt.category
  FROM INSPECTION i
  JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
  WHERE i.license_no = f.license_no AND i.inspected_at > f.inspected_at AND rt.category <> 'other'
  ORDER BY i.inspected_at
  LIMIT 1
) AS nxt ON TRUE
LEFT JOIN LATERAL (
  SELECT i.inspected_at
  FROM INSPECTION i
  JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
  WHERE i.license_no = f.license_no AND i.inspected_at > f.inspected_at AND rt.category = 'pass'
  ORDER BY i.inspected_at
  LIMIT 1
) AS np ON TRUE;

-- ------------------------------------------------------------------ chains

CREATE OR REPLACE VIEW v_chain_locations AS
SELECT c.chain_id, c.chain_name, COUNT(e.license_no) AS location_count
FROM CHAIN c
LEFT JOIN ESTABLISHMENT e ON e.chain_id = c.chain_id AND e.license_status = 'Active'
GROUP BY c.chain_id, c.chain_name;

-- ------------------------------------------------------------------ violation types in use

-- Each violation type with how often it was cited in the 12 months before the as-of date (the admin demo's
-- picker lists the most-cited ones).
CREATE OR REPLACE VIEW v_violation_type_usage AS
SELECT vt.violation_code AS code, vt.description, vt.plain_description AS plain, vt.severity, vt.category,
       COUNT(*) AS citations
FROM VIOLATION_TYPE vt
JOIN INSPECTION_VIOLATION iv ON iv.violation_code = vt.violation_code AND (iv.status = 'Fail' OR iv.status IS NULL)
JOIN INSPECTION i ON i.inspection_id = iv.inspection_id
CROSS JOIN v_as_of a
WHERE i.inspected_at > a.as_of - INTERVAL 12 MONTH
GROUP BY vt.violation_code, vt.description, vt.plain_description, vt.severity, vt.category;


-- ------------------------------------------------------------------ search text

DROP FUNCTION IF EXISTS fn_search_key;
DELIMITER $$
-- The search normal form: lower case, apostrophes dropped ("Joe's" -> "joes"), every other run of non-letters
-- or digits (including "&") turned into one space. Accents are handled by the utf8mb4_0900_ai_ci collation.
-- Used for the user's query; v_search_text applies the same rule inline to every place.
CREATE FUNCTION fn_search_key(p_text VARCHAR(1000))
RETURNS VARCHAR(1000)
DETERMINISTIC NO SQL
RETURN TRIM(REGEXP_REPLACE(REGEXP_REPLACE(LOWER(COALESCE(p_text, '')), '[\'’`]', ''), '[^[:alnum:]]+', ' ')) $$
DELIMITER ;

-- Each place's searchable text in that normal form: its names, and everything about it (names + cuisine +
-- neighborhood + street) so "pizza fenway" can match a pizza place in Fenway. Computed on read (about 3 ms for
-- every active place).
CREATE OR REPLACE VIEW v_search_text AS
SELECT e.license_no,
       TRIM(REGEXP_REPLACE(REGEXP_REPLACE(LOWER(CONCAT_WS(' ', e.business_name, e.dba_name)), '[\'’`]', ''),
                           '[^[:alnum:]]+', ' ')) AS name_key,
       TRIM(REGEXP_REPLACE(REGEXP_REPLACE(LOWER(CONCAT_WS(' ', e.business_name, e.dba_name, e.cuisine, n.name, e.address)),
                                          '[\'’`]', ''), '[^[:alnum:]]+', ' ')) AS all_key
FROM ESTABLISHMENT e
LEFT JOIN NEIGHBORHOOD n ON n.neighborhood_id = e.neighborhood_id;


-- ------------------------------------------------------------------ neighborhoods for the area picker

-- Each neighborhood with its active places, their centre (average position, so "near Fenway" measures from
-- Fenway), and its most recent pass / fail / closed inspection (a LATERAL top 1 that walks ix_inspection_time
-- newest first and stops at the first match).
CREATE OR REPLACE VIEW v_neighborhood_summary AS
SELECT n.neighborhood_id, n.name,
       (SELECT COUNT(*) FROM ESTABLISHMENT e WHERE e.neighborhood_id = n.neighborhood_id AND e.license_status = 'Active') AS places,
       c.latitude, c.longitude,
       latest.license_no AS latest_license_no, latest.business_name AS latest_business_name,
       latest.result_code AS latest_code, latest.result_label AS latest_label, latest.category AS latest_category,
       latest.inspected_at AS latest_at
FROM NEIGHBORHOOD n
LEFT JOIN LATERAL (
  SELECT ROUND(AVG(e.latitude), 6) AS latitude, ROUND(AVG(e.longitude), 6) AS longitude
  FROM ESTABLISHMENT e
  WHERE e.neighborhood_id = n.neighborhood_id AND e.license_status = 'Active' AND e.latitude IS NOT NULL
) AS c ON TRUE
LEFT JOIN LATERAL (
  SELECT e.license_no, e.business_name, i.result_code, rt.description AS result_label, rt.category, i.inspected_at
  FROM INSPECTION i
  JOIN ESTABLISHMENT e ON e.license_no = i.license_no
  JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
  WHERE e.neighborhood_id = n.neighborhood_id AND e.license_status = 'Active' AND rt.category <> 'other'
  ORDER BY i.inspected_at DESC
  LIMIT 1
) AS latest ON TRUE;
