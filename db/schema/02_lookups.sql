-- =====================================================================================================
-- SafePlate Boston · 02_lookups.sql · fixed lookup rows (run as safeplate_migrator, after 01_tables.sql).
-- The ETL fills the City data; these rows are SafePlate's own reading of it and live in SQL so they can be
-- reviewed. Re-runnable: INSERT ... ON DUPLICATE KEY UPDATE.
-- =====================================================================================================

SET NAMES utf8mb4;

-- Every result code in the inspections file (profiled: 20 codes), grouped into SafePlate's categories.
-- Boston has no "conditional pass", so no code maps to 'conditional'. Codes that are not a pass/fail
-- decision ('other') appear in a place's history but never as its latest result (v_latest_inspection).
-- Alerts fire on 'fail' and 'closed' (06_triggers.sql).
INSERT INTO RESULT_TYPE (result_code, description, category) VALUES
  ('HE_Pass',    'Passed',                             'pass'),
  ('Pass',       'Passed',                             'pass'),     -- older code (2006-2018)
  ('PassViol',   'Passed with violations noted',       'pass'),
  ('NoViol',     'Passed, no violations',              'pass'),
  ('HE_Fail',    'Failed',                             'fail'),
  ('Fail',       'Failed',                             'fail'),     -- older code (2006-2007)
  ('Failed',     'Failed',                             'fail'),
  ('HE_FAILNOR', 'Failed',                             'fail'),
  ('HE_FailExt', 'Failed, more time given to fix',     'fail'),
  ('HE_Hearing', 'Failed, sent to a hearing',          'fail'),
  ('HE_TSOP',    'Permit suspended',                   'closed'),
  ('HE_Closure', 'Closed by the City',                 'closed'),
  ('HE_VolClos', 'Closed voluntarily',                 'closed'),
  ('Closed',     'Closed',                             'closed'),
  ('HE_Filed',   'Filed, no pass or fail given',       'other'),
  ('HE_NotReq',  'Re-inspection not required',        'other'),
  ('HE_OutBus',  'Out of business',                    'other'),
  ('HE_Hold',    'On hold',                            'other'),
  ('HE_Misc',    'Other visit',                        'other'),
  ('DATAERR',    'Data error in the City record',      'other')
AS new ON DUPLICATE KEY UPDATE description = new.description, category = new.category;

-- Violation categories for the "find or exclude by violation type" filter. The ETL assigns each of the
-- 462 violation codes to one of these by keywords in its description (etl/violation_categories.csv).
INSERT INTO VIOLATION_CATEGORY (category_slug, label) VALUES
  ('temperature',   'Temperature'),
  ('pests',         'Pests'),
  ('hygiene',       'Hygiene'),
  ('storage',       'Food storage'),
  ('equipment',     'Equipment'),
  ('facility',      'Facility'),
  ('documentation', 'Paperwork & training'),
  ('other',         'Other')
AS new ON DUPLICATE KEY UPDATE label = new.label;

-- Boston neighborhoods the ETL can assign (from the City's `city` field, or the ZIP code when it says Boston).
INSERT INTO NEIGHBORHOOD (name) VALUES
  ('Allston'), ('Back Bay'), ('Beacon Hill'), ('Brighton'), ('Charlestown'), ('Chinatown'), ('Dorchester'),
  ('Downtown'), ('East Boston'), ('Fenway'), ('Hyde Park'), ('Jamaica Plain'), ('Mattapan'), ('Mission Hill'),
  ('North End'), ('Roslindale'), ('Roxbury'), ('South Boston'), ('South Boston Waterfront'), ('South End'),
  ('West End'), ('West Roxbury')
AS new ON DUPLICATE KEY UPDATE name = new.name;
