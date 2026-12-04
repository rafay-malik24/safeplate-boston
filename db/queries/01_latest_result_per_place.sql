-- =====================================================================================================
-- 01 · What is the latest inspection result of every active place in Fenway?
-- Demonstrates: a view built on a WINDOW FUNCTION (ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ...)),
--               joins across 3 tables + 1 view, filtering, ordering.
-- How it works: v_latest_inspection ranks each place's pass/fail/closed inspections newest first and keeps
--               rank 1 ("top 1 per group"). We join it to the place and its neighborhood.
-- =====================================================================================================
SELECT e.business_name,
       e.address,
       li.result_label        AS latest_result,
       DATE(li.inspected_at)  AS inspected_on
FROM ESTABLISHMENT e
JOIN NEIGHBORHOOD n         ON n.neighborhood_id = e.neighborhood_id
JOIN v_latest_inspection li ON li.license_no = e.license_no
WHERE n.name = 'Fenway'
  AND e.license_status = 'Active'
ORDER BY li.inspected_at DESC
LIMIT 20;
