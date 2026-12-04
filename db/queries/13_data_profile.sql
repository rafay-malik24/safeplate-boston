-- =====================================================================================================
-- 13 · Data profile: what the ETL loaded, and how complete it is.
-- Demonstrates: UNION ALL of aggregates, conditional counts, NOT EXISTS, the DATA_LOAD audit table.
-- =====================================================================================================
SELECT 'establishments' AS measure, COUNT(*) AS value FROM ESTABLISHMENT
UNION ALL SELECT 'active establishments', COUNT(*) FROM ESTABLISHMENT WHERE license_status = 'Active'
UNION ALL SELECT 'active, no coordinates', COUNT(*) FROM ESTABLISHMENT WHERE license_status = 'Active' AND latitude IS NULL
UNION ALL SELECT 'active, no neighborhood', COUNT(*) FROM ESTABLISHMENT WHERE license_status = 'Active' AND neighborhood_id IS NULL
UNION ALL SELECT 'places in a chain', COUNT(*) FROM ESTABLISHMENT WHERE chain_id IS NOT NULL
UNION ALL SELECT 'inspections', COUNT(*) FROM INSPECTION
UNION ALL SELECT 'inspections with no violations', COUNT(*) FROM INSPECTION i
          WHERE NOT EXISTS (SELECT 1 FROM INSPECTION_VIOLATION iv WHERE iv.inspection_id = i.inspection_id)
UNION ALL SELECT 'violation records', COUNT(*) FROM INSPECTION_VIOLATION
UNION ALL SELECT 'violation types', COUNT(*) FROM VIOLATION_TYPE
UNION ALL SELECT 'rows rejected by the last ETL run', (SELECT rejected_rows FROM DATA_LOAD ORDER BY load_id DESC LIMIT 1);
