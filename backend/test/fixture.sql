-- =====================================================================================================
-- API test fixture (loaded into DB_TEST_NAME after `npm run db:reset:test`; lookups come from 02_lookups.sql).
-- 9 establishments in 3 neighborhoods (Back Bay, South End, North End), one 3-location chain, inspections with
-- violations over the two years before the as-of date (2026-11-01), and one DATA_LOAD row. No users: the
-- tests register their own through the API. Statements end with ";" at the end of a line.
-- =====================================================================================================

INSERT INTO CHAIN (chain_name) VALUES ('Harbor Bagel Co');

INSERT INTO VIOLATION_TYPE (violation_code, description, severity, category, plain_description) VALUES
  ('3-501.16', 'Cold Holding', 3, 'temperature', 'Cold food was not kept cold enough.'),
  ('6-501.111', 'Insects, Rodents, Animals', 3, 'pests', 'Signs of pests were found.'),
  ('2-301.14', 'Hand Washing', 2, 'hygiene', 'Staff did not wash hands when needed.'),
  ('3-305.11', 'Food Storage', 2, 'storage', 'Food was not stored safely.'),
  ('4-602.13', 'Nonfood Contact Surfaces Clean', 1, 'equipment', 'Equipment surfaces were not clean.'),
  ('6-501.12', 'Cleaning Frequency', 1, 'facility', 'Floors, walls or ceilings needed cleaning.'),
  ('2-103.11', 'Person in Charge Duties', 1, 'documentation', NULL);

INSERT INTO ESTABLISHMENT (license_no, business_name, dba_name, address, zip, latitude, longitude, license_category,
                           category_description, license_status, neighborhood_id, chain_id, cuisine, cuisine_group) VALUES
  ('FS-1001', 'Harbor Bagel Co', NULL, '100 Boylston St', '02116', 42.350000, -71.080000, 'FS', 'Eating & Drinking w/ Take Out', 'Active',
     (SELECT neighborhood_id FROM NEIGHBORHOOD WHERE name = 'Back Bay'), (SELECT chain_id FROM CHAIN WHERE chain_name = 'Harbor Bagel Co'), 'Bagels', 'bakery'),
  ('FS-1002', 'Harbor Bagel Co', NULL, '200 Tremont St', '02118', 42.342000, -71.070000, 'FS', 'Eating & Drinking w/ Take Out', 'Active',
     (SELECT neighborhood_id FROM NEIGHBORHOOD WHERE name = 'South End'), (SELECT chain_id FROM CHAIN WHERE chain_name = 'Harbor Bagel Co'), 'Bagels', 'bakery'),
  ('FS-1003', 'Harbor Bagel Co', 'Harbor Bagel North', '300 Hanover St', '02113', 42.365000, -71.055000, 'FS', 'Eating & Drinking w/ Take Out', 'Active',
     (SELECT neighborhood_id FROM NEIGHBORHOOD WHERE name = 'North End'), (SELECT chain_id FROM CHAIN WHERE chain_name = 'Harbor Bagel Co'), 'Bagels', 'bakery'),
  ('FS-1004', 'Pho Saigon Kitchen', NULL, '110 Boylston St', '02116', 42.350500, -71.081000, 'FS', 'Eating & Drinking', 'Active',
     (SELECT neighborhood_id FROM NEIGHBORHOOD WHERE name = 'Back Bay'), NULL, 'Vietnamese', 'noodles'),
  ('FS-1005', 'Lucky Garden', NULL, '12 Salem St', '02113', 42.364000, -71.054000, 'FS', 'Eating & Drinking', 'Active',
     (SELECT neighborhood_id FROM NEIGHBORHOOD WHERE name = 'North End'), NULL, 'Chinese', 'asian'),
  ('FS-1006', 'Sal''s Pizzeria', NULL, '220 Tremont St', '02118', 42.343000, -71.072000, 'FS', 'Eating & Drinking w/ Take Out', 'Active',
     (SELECT neighborhood_id FROM NEIGHBORHOOD WHERE name = 'South End'), NULL, 'Pizza', 'pizza'),
  ('FS-1007', 'Corner Cafe 100%', NULL, '240 Tremont St', '02118', 42.344000, -71.073000, 'RF', 'Retail Food', 'Active',
     (SELECT neighborhood_id FROM NEIGHBORHOOD WHERE name = 'South End'), NULL, 'Cafe', 'cafe'),
  ('FS-1008', 'Old Mill Diner', NULL, '120 Boylston St', '02116', 42.351000, -71.079000, 'FS', 'Eating & Drinking', 'Inactive',
     (SELECT neighborhood_id FROM NEIGHBORHOOD WHERE name = 'Back Bay'), NULL, 'Diner', 'american'),
  ('FS-1009', 'Demo Kitchen', NULL, '50 Prince St', '02113', 42.366000, -71.056000, 'FS', 'Eating & Drinking', 'Active',
     (SELECT neighborhood_id FROM NEIGHBORHOOD WHERE name = 'North End'), NULL, 'American', 'american');

INSERT INTO INSPECTION (license_no, result_code, inspected_at) VALUES
  ('FS-1001', 'HE_Fail',    '2025-03-10 10:00:00'),
  ('FS-1001', 'HE_Pass',    '2025-03-24 10:00:00'),
  ('FS-1001', 'HE_Pass',    '2026-06-15 10:00:00'),
  ('FS-1001', 'HE_Filed',   '2026-10-20 10:00:00'),
  ('FS-1002', 'HE_Pass',    '2025-01-15 11:00:00'),
  ('FS-1002', 'HE_Fail',    '2026-02-10 11:00:00'),
  ('FS-1002', 'HE_FailExt', '2026-02-25 11:00:00'),
  ('FS-1002', 'HE_Pass',    '2026-03-20 11:00:00'),
  ('FS-1003', 'HE_Fail',    '2023-06-01 09:00:00'),
  ('FS-1003', 'HE_Pass',    '2025-08-01 09:00:00'),
  ('FS-1003', 'HE_Pass',    '2026-09-05 09:00:00'),
  ('FS-1004', 'HE_Pass',    '2025-05-05 14:00:00'),
  ('FS-1004', 'HE_Fail',    '2026-07-07 14:00:00'),
  ('FS-1005', 'HE_Fail',    '2025-11-20 13:00:00'),
  ('FS-1005', 'HE_Pass',    '2025-12-05 13:00:00'),
  ('FS-1005', 'HE_Pass',    '2026-10-01 13:00:00'),
  ('FS-1006', 'HE_Pass',    '2026-04-04 12:00:00'),
  ('FS-1007', 'HE_Pass',    '2025-02-02 15:00:00'),
  ('FS-1008', 'HE_Fail',    '2024-12-01 10:00:00'),
  ('FS-1009', 'HE_Pass',    '2026-05-05 16:00:00');

INSERT INTO INSPECTION_VIOLATION (inspection_id, violation_code, status, status_date, comments)
SELECT i.inspection_id, v.code, v.status, NULL, v.comments
FROM (
  SELECT 'FS-1001' AS license_no, '2025-03-10 10:00:00' AS at, '3-501.16' AS code, 'Fail' AS status, 'Walk-in cooler at 48F.' AS comments
  UNION ALL SELECT 'FS-1001', '2025-03-10 10:00:00', '2-301.14', 'Fail', NULL
  UNION ALL SELECT 'FS-1001', '2026-06-15 10:00:00', '4-602.13', 'Fail', 'Shelving dusty.'
  UNION ALL SELECT 'FS-1002', '2026-02-10 11:00:00', '6-501.111', 'Fail', 'Droppings near dry storage.'
  UNION ALL SELECT 'FS-1002', '2026-02-10 11:00:00', '3-305.11', 'Fail', NULL
  UNION ALL SELECT 'FS-1002', '2026-02-25 11:00:00', '6-501.111', 'Fail', 'Still present.'
  UNION ALL SELECT 'FS-1002', '2026-03-20 11:00:00', '6-501.111', 'Pass', 'Corrected.'
  UNION ALL SELECT 'FS-1004', '2026-07-07 14:00:00', '3-501.16', 'Fail', NULL
  UNION ALL SELECT 'FS-1004', '2026-07-07 14:00:00', '6-501.12', 'Fail', NULL
  UNION ALL SELECT 'FS-1005', '2025-11-20 13:00:00', '2-103.11', 'Fail', NULL
  UNION ALL SELECT 'FS-1006', '2026-04-04 12:00:00', '2-103.11', 'Fail', 'Certificate not posted.'
  UNION ALL SELECT 'FS-1008', '2024-12-01 10:00:00', '6-501.111', 'Fail', NULL
) AS v
JOIN INSPECTION i ON i.license_no = v.license_no AND i.inspected_at = v.at;

INSERT INTO DATA_LOAD (loaded_at, as_of_date, source_rows, rejected_rows) VALUES ('2026-11-02 06:00:00', '2026-11-01', 32, 0);
