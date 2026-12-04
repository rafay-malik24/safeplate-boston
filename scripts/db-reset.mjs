/**
 * Applies the handwritten SQL in db/schema with the mysql CLI, as safeplate_migrator.
 *   npm run db:reset            01-06 into DB_NAME (drops and recreates every table: wipes data)
 *   npm run db:code             02, 04, 05, 06 only (lookups, views, procedures, triggers; keeps data)
 *   add --test to target DB_TEST_NAME instead (the API tests' database)
 * Credentials go in a temporary option file (scripts/.mysql-*.cnf, gitignored, deleted after), never argv.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { ROOT, need, readEnv } from "./lib/env.mjs";

const args = new Set(process.argv.slice(2));
const env = readEnv();
need(env, "DB_MIGRATOR_USER", "DB_MIGRATOR_PASSWORD", "DB_NAME");
const db = args.has("--test") ? env.DB_TEST_NAME || "safeplate_test" : env.DB_NAME;
const files = args.has("--code-only")
  ? ["02_lookups.sql", "04_views.sql", "05_procedures.sql", "06_triggers.sql"]
  : ["01_tables.sql", "02_lookups.sql", "03_indexes.sql", "04_views.sql", "05_procedures.sql", "06_triggers.sql"];

export function mysqlBin(e = env) {
  const candidates = [
    e.MYSQL_BIN,
    "C:/Program Files/MySQL/MySQL Server 8.4/bin/mysql.exe",
    "C:/Program Files/MySQL/MySQL Server 8.0/bin/mysql.exe",
    "/usr/local/mysql/bin/mysql",
    "/opt/homebrew/bin/mysql",
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p)) ?? "mysql";
}

const cnf = ROOT + `scripts/.mysql-migrator-${process.pid}.cnf`;
writeFileSync(
  cnf,
  `[client]\nuser=${env.DB_MIGRATOR_USER}\npassword="${env.DB_MIGRATOR_PASSWORD}"\nhost=${env.DB_HOST || "127.0.0.1"}\nport=${env.DB_PORT || 3306}\ndefault-character-set=utf8mb4\n`,
  { mode: 0o600 },
);
let failed = false;
try {
  for (const f of files) {
    const r = spawnSync(mysqlBin(), [`--defaults-extra-file=${cnf}`, "--batch", db], {
      input: readFileSync(ROOT + "db/schema/" + f),
      encoding: "utf8",
    });
    if (r.status !== 0) {
      console.error(`✗ ${f}\n${(r.stderr || r.error?.message || "").trim()}`);
      failed = true;
      break;
    }
    console.log(`✓ ${f} → ${db}`);
  }
} finally {
  rmSync(cnf, { force: true });
}
process.exit(failed ? 1 : 0);
