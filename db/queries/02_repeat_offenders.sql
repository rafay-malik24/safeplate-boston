-- =====================================================================================================
-- 02 · Which active places failed 3 or more inspections in the last 24 months? ("chronic repeat offenders")
-- Demonstrates: GROUP BY + HAVING, conditional filtering on a lookup, a date window anchored to the data
--               (v_as_of = the date the loaded City data runs to).
-- How it works: count each place's failed or closed inspections inside the window, keep those with 3+.
-- =====================================================================================================
SELECT e.business_name,
       n.name                       AS neighborhood,
       COUNT(*)                     AS failed_inspections,
       DATE(MAX(i.inspected_at))    AS most_recent_failure
FROM INSPECTION i
JOIN RESULT_TYPE rt      ON rt.result_code = i.result_code
JOIN ESTABLISHMENT e     ON e.license_no = i.license_no
LEFT JOIN NEIGHBORHOOD n ON n.neighborhood_id = e.neighborhood_id
CROSS JOIN v_as_of a
WHERE rt.category IN ('fail', 'closed')
  AND i.inspected_at > a.as_of - INTERVAL 24 MONTH
  AND e.license_status = 'Active'
GROUP BY e.license_no, e.business_name, n.name
HAVING COUNT(*) >= 3
ORDER BY failed_inspections DESC, most_recent_failure DESC
LIMIT 20;
