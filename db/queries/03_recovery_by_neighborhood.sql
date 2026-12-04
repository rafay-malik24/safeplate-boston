-- =====================================================================================================
-- 03 · After a failed inspection, what happened at the place's NEXT inspection? By neighborhood, for fails in
--      the last 12 months: how many passed next time, how many failed again, and the average days between.
-- Demonstrates: the LEAD() window function over a named WINDOW, a CTE, conditional AVG / SUM.
-- How it works: inside each place's inspections (PARTITION BY license_no, oldest first), LEAD() looks one row
--               ahead. The window starts 15 months back so a fail from 12 months ago still sees its next visit.
--               (The app's v_recovery answers "first pass after a fail" with LATERAL lookups instead; a
--               whole-history window took ~20 s, see docs/QUERIES.md.)
-- =====================================================================================================
WITH seq AS (
  SELECT i.license_no,
         i.inspected_at,
         rt.category,
         LEAD(rt.category)    OVER w AS next_category,
         LEAD(i.inspected_at) OVER w AS next_inspected_at
  FROM INSPECTION i
  JOIN RESULT_TYPE rt ON rt.result_code = i.result_code
  CROSS JOIN v_as_of a
  WHERE rt.category <> 'other'
    AND i.inspected_at > a.as_of - INTERVAL 15 MONTH
  WINDOW w AS (PARTITION BY i.license_no ORDER BY i.inspected_at)
)
SELECT n.name                                                         AS neighborhood,
       COUNT(*)                                                       AS failed_inspections,
       ROUND(100 * AVG(s.next_category = 'pass'), 1)                  AS pct_passed_next_time,
       ROUND(100 * AVG(s.next_category IN ('fail', 'closed')), 1)     AS pct_failed_again,
       ROUND(AVG(DATEDIFF(s.next_inspected_at, s.inspected_at)), 1)   AS avg_days_to_next_visit
FROM seq s
JOIN ESTABLISHMENT e ON e.license_no = s.license_no
JOIN NEIGHBORHOOD n  ON n.neighborhood_id = e.neighborhood_id
CROSS JOIN v_as_of a
WHERE s.category IN ('fail', 'closed')
  AND s.inspected_at > a.as_of - INTERVAL 12 MONTH
GROUP BY n.name
ORDER BY pct_failed_again DESC
LIMIT 20;
