/**
 * Before the "db" test project: `npm run db:reset:test` (applies db/schema to DB_TEST_NAME as the migrator),
 * then loads test/fixture.sql as the app account, one statement at a time (multipleStatements stays off).
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createConnection } from "mysql2/promise";
import { loadEnv, ROOT } from "../src/env.js";

export function fixtureStatements(sql: string): string[] {
  return sql
    .split(/\r?\n/)
    .filter((line) => !/^\s*--/.test(line))
    .join("\n")
    .split(/;\s*$/m)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default async function setup() {
  const env = loadEnv();
  const reset = spawnSync(process.execPath, [ROOT + "scripts/db-reset.mjs", "--test"], { cwd: ROOT, encoding: "utf8" });
  if (reset.status !== 0) {
    const out = `${reset.stdout ?? ""}${reset.stderr ?? ""}`.trim();
    throw new Error(`npm run db:reset:test failed (are the MySQL accounts set up?):\n${out}`);
  }
  const conn = await createConnection({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_APP_USER,
    password: env.DB_APP_PASSWORD,
    database: env.DB_TEST_NAME,
    charset: "utf8mb4",
    multipleStatements: false,
  });
  try {
    await conn.query("SET time_zone = '+00:00'");
    for (const stmt of fixtureStatements(readFileSync(new URL("./fixture.sql", import.meta.url), "utf8"))) await conn.query(stmt);
  } finally {
    await conn.end();
  }
}
