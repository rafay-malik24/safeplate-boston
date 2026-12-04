-- =====================================================================================================
-- 09 · Pass rate by neighborhood: the last 12 months vs the 12 months before, and the change.
-- Demonstrates: a CTE (WITH), conditional aggregation (SUM(condition)), NULLIF to avoid dividing by zero.
-- =====================================================================================================
WITH decisive AS (
  SELECT e.neighborhood_id,
         rt.category,
         CASE WHEN i.inspected_at > a.as_of - INTERVAL 12 MONTH THEN 'this_year' ELSE 'last_year' END AS period
  FROM INSPECTION i
  JOIN RESULT_TYPE rt  ON rt.result_code = i.result_code
  JOIN ESTABLISHMENT e ON e.license_no = i.license_no
  CROSS JOIN v_as_of a
  WHERE i.inspected_at > a.as_of - INTERVAL 24 MONTH
    AND rt.category <> 'other'
),
rates AS (
  SELECT neighborhood_id,
         SUM(period = 'this_year') AS inspections,
         100 * SUM(period = 'this_year' AND category = 'pass') / NULLIF(SUM(period = 'this_year'), 0) AS pass_rate,
         100 * SUM(period = 'last_year' AND category = 'pass') / NULLIF(SUM(period = 'last_year'), 0) AS prev_pass_rate
  FROM decisive
  GROUP BY neighborhood_id
)
SELECT n.name                                     AS neighborhood,
       r.inspections,
       ROUND(r.pass_rate, 1)                      AS pass_rate_pct,
       ROUND(r.prev_pass_rate, 1)                 AS prev_pass_rate_pct,
       ROUND(r.pass_rate - r.prev_pass_rate, 1)   AS change_pts
FROM rates r
JOIN NEIGHBORHOOD n ON n.neighborhood_id = r.neighborhood_id
ORDER BY pass_rate_pct
LIMIT 20;
