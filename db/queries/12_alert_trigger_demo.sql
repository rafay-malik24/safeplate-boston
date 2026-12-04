-- =====================================================================================================
-- 12 · Live demo of the alert trigger, inside a transaction that is rolled back at the end.
-- Demonstrates: the AFTER INSERT trigger (trg_inspection_after_insert), transactions (START TRANSACTION /
--               ROLLBACK), and that alerts go only to followers, only for a fail or a closure.
-- Run it in MySQL Workbench as safeplate_migrator. (In the app: sign in as admin, Admin page.)
-- =====================================================================================================
START TRANSACTION;

-- A demo user who follows one active place. The password hash is a placeholder: this user can't sign in.
INSERT INTO APP_USER (name, email, password_hash) VALUES ('Demo Follower', 'demo-follower@example.com', REPEAT('x', 60));
SET @uid = LAST_INSERT_ID();
SET @lic = (SELECT license_no FROM ESTABLISHMENT WHERE license_status = 'Active' ORDER BY license_no LIMIT 1);
INSERT INTO FOLLOW (user_id, license_no) VALUES (@uid, @lic);

-- A PASS creates no alert ...
INSERT INTO INSPECTION (license_no, result_code, inspected_at) VALUES (@lic, 'HE_Pass', NOW());
SELECT COUNT(*) AS alerts_after_a_pass FROM ALERT WHERE user_id = @uid;          -- 0

-- ... a FAIL alerts every follower of that place.
INSERT INTO INSPECTION (license_no, result_code, inspected_at) VALUES (@lic, 'HE_Fail', NOW() + INTERVAL 1 SECOND);
SELECT a.alert_id, a.user_id, i.license_no, i.result_code, a.is_read
FROM ALERT a
JOIN INSPECTION i ON i.inspection_id = a.inspection_id
WHERE a.user_id = @uid;                                                            -- 1 row

ROLLBACK;   -- leaves the database exactly as it was
