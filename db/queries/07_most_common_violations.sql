-- =====================================================================================================
-- 07 · The most-cited violations in Boston over the last 12 months, with their share of all citations.
-- Demonstrates: aggregation, a window function over an aggregate (SUM(COUNT(*)) OVER ()), joins to two
--               lookup tables.
-- =====================================================================================================
SELECT vt.description,
       vc.label                                            AS category,
       vt.severity,                                        -- 1 minor, 2 moderate, 3 critical
       COUNT(*)                                            AS citations,
       ROUND(100 * COUNT(*) / SUM(COUNT(*)) OVER (), 1)    AS pct_of_all_citations
FROM INSPECTION i
JOIN INSPECTION_VIOLATION iv ON iv.inspection_id = i.inspection_id
JOIN VIOLATION_TYPE vt       ON vt.violation_code = iv.violation_code
JOIN VIOLATION_CATEGORY vc   ON vc.category_slug = vt.category
CROSS JOIN v_as_of a
WHERE i.inspected_at > a.as_of - INTERVAL 12 MONTH
  AND (iv.status = 'Fail' OR iv.status IS NULL)
GROUP BY vt.violation_code, vt.description, vc.label, vt.severity
ORDER BY citations DESC
LIMIT 20;
