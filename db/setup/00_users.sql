-- =====================================================================================================
-- SafePlate Boston · 00_users.sql · databases + least-privilege accounts. Run ONCE as MySQL root.
--
-- Passwords never live in this file. `npm run db:users` writes db/setup/00_users.local.sql (gitignored):
-- two SET lines with the passwords from .env, followed by this file. Run THAT file as root:
--
--   mysql -u root -p -e "source db/setup/00_users.local.sql"
--
-- (Or open 00_users.local.sql in MySQL Workbench as root and run it.) Re-running is safe: CREATE ... IF NOT
-- EXISTS, and ALTER USER resets each password to the value in .env.
--
-- Accounts (CLAUDE.md, docs/SECURITY.md):
--   safeplate_migrator  schema changes (db/schema) and the ETL. ALL on the two SafePlate databases only.
--   safeplate_app       the API. SELECT/INSERT/UPDATE/DELETE/EXECUTE on the two SafePlate databases only:
--                       no CREATE/DROP/ALTER, no GRANT, nothing outside SafePlate.
-- =====================================================================================================

-- Stop early with a clear message if this file was run directly instead of the generated .local.sql.
SELECT IF(@app_pw IS NULL OR @mig_pw IS NULL,
          'Passwords are missing: run `npm run db:users` and then source db/setup/00_users.local.sql',
          'Passwords loaded from .env') AS setup_check;

CREATE DATABASE IF NOT EXISTS safeplate      CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS safeplate_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- One account per host a local client can arrive from: 'localhost' (named pipe / socket) and '127.0.0.1'
-- (TCP, what the API and ETL use). CREATE USER / ALTER USER only take a literal password, so each statement
-- is built with QUOTE() and run as a prepared statement.

SET @s = CONCAT('CREATE USER IF NOT EXISTS ''safeplate_migrator''@''localhost'' IDENTIFIED BY ', QUOTE(@mig_pw));
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = CONCAT('ALTER USER ''safeplate_migrator''@''localhost'' IDENTIFIED BY ', QUOTE(@mig_pw));
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = CONCAT('CREATE USER IF NOT EXISTS ''safeplate_migrator''@''127.0.0.1'' IDENTIFIED BY ', QUOTE(@mig_pw));
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = CONCAT('ALTER USER ''safeplate_migrator''@''127.0.0.1'' IDENTIFIED BY ', QUOTE(@mig_pw));
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @s = CONCAT('CREATE USER IF NOT EXISTS ''safeplate_app''@''localhost'' IDENTIFIED BY ', QUOTE(@app_pw));
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = CONCAT('ALTER USER ''safeplate_app''@''localhost'' IDENTIFIED BY ', QUOTE(@app_pw));
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = CONCAT('CREATE USER IF NOT EXISTS ''safeplate_app''@''127.0.0.1'' IDENTIFIED BY ', QUOTE(@app_pw));
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;
SET @s = CONCAT('ALTER USER ''safeplate_app''@''127.0.0.1'' IDENTIFIED BY ', QUOTE(@app_pw));
PREPARE st FROM @s; EXECUTE st; DEALLOCATE PREPARE st;

SET @s = NULL; SET @app_pw = NULL; SET @mig_pw = NULL;

-- Migrator: everything inside the two SafePlate databases (tables, views, procedures, triggers), nothing else.
GRANT ALL PRIVILEGES ON safeplate.*      TO 'safeplate_migrator'@'localhost', 'safeplate_migrator'@'127.0.0.1';
GRANT ALL PRIVILEGES ON safeplate_test.* TO 'safeplate_migrator'@'localhost', 'safeplate_migrator'@'127.0.0.1';

-- App: read and write rows and call procedures. Procedures run with their definer's rights (the migrator),
-- so the app never needs CREATE TEMPORARY TABLES or any DDL itself.
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON safeplate.*      TO 'safeplate_app'@'localhost', 'safeplate_app'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON safeplate_test.* TO 'safeplate_app'@'localhost', 'safeplate_app'@'127.0.0.1';

-- With binary logging on (MySQL 8 default), a user without SUPER can't create triggers unless this is on.
-- It only relaxes a binary-log safety check for stored programs; it grants no privileges. Local dev server.
SET PERSIST log_bin_trust_function_creators = 1;

SELECT 'SafePlate databases and accounts are ready' AS done;
