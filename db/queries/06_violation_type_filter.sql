-- =====================================================================================================
-- 06 · Violation-type filter: active places cited for PESTS in the last 12 months that were NOT cited for
--      TEMPERATURE problems in the same period.
-- Demonstrates: correlated EXISTS / NOT EXISTS subqueries, a 3-table join inside each subquery.
-- =====================================================================================================
SELECT e.business_name, e.address, n.name AS neighborhood
FROM ESTABLISHMENT e
LEFT JOIN NEIGHBORHOOD n ON n.neighborhood_id = e.neighborhood_id
CROSS JOIN v_as_of a
WHERE e.license_status = 'Active'
  AND EXISTS (
    SELECT 1
    FROM INSPECTION i
    JOIN INSPECTION_VIOLATION iv ON iv.inspection_id = i.inspection_id
    JOIN VIOLATION_TYPE vt       ON vt.violation_code = iv.violation_code
    WHERE i.license_no = e.license_no
      AND i.inspected_at > a.as_of - INTERVAL 12 MONTH
      AND vt.category = 'pests'
      AND (iv.status = 'Fail' OR iv.status IS NULL))
  AND NOT EXISTS (
    SELECT 1
    FROM INSPECTION i
    JOIN INSPECTION_VIOLATION iv ON iv.inspection_id = i.inspection_id
    JOIN VIOLATION_TYPE vt       ON vt.violation_code = iv.violation_code
    WHERE i.license_no = e.license_no
      AND i.inspected_at > a.as_of - INTERVAL 12 MONTH
      AND vt.category = 'temperature'
      AND (iv.status = 'Fail' OR iv.status IS NULL))
ORDER BY e.business_name
LIMIT 20;
