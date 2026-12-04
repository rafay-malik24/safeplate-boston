/**
 * Creates the admin account, or resets its name, password and role, from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD
 * (optional SEED_ADMIN_NAME) in .env (SECURITY.md S4: no default credentials). The password must pass the same
 * rules as registration. Existing sessions of that account are signed out.
 *   npm run seed:admin            → DB_NAME
 *   npm run seed:admin -w @safeplate/backend -- --test  → DB_TEST_NAME
 */
import { Password } from "@safeplate/shared";
import { z } from "zod";
import { createDb } from "../src/db/pool.js";
import { SQL } from "../src/db/queries.js";
import { EnvError, loadEnv } from "../src/env.js";
import { hashPassword } from "../src/passwords.js";

const Seed = z.object({
  SEED_ADMIN_EMAIL: z.string().trim().toLowerCase().email().max(254),
  SEED_ADMIN_PASSWORD: Password.refine((s) => !/^change-me/.test(s), "still the placeholder from .env.example"),
  SEED_ADMIN_NAME: z.string().trim().min(1).max(80).default("Admin"),
});

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

let env;
try {
  env = loadEnv();
} catch (err) {
  fail(err instanceof EnvError ? err.message : String(err));
}
const parsed = Seed.safeParse(process.env);
if (!parsed.success) fail(`Check these in .env:\n${parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n")}`);
const { SEED_ADMIN_EMAIL: email, SEED_ADMIN_PASSWORD: password, SEED_ADMIN_NAME: name } = parsed.data;

const database = process.argv.includes("--test") ? env.DB_TEST_NAME : env.DB_NAME;
const db = createDb(env, { database });
try {
  await db.exec(SQL.upsertAdmin, [name, email, await hashPassword(password)]);
  const user = await db.one<{ user_id: number; role: string }>(SQL.userByEmail, [email]);
  if (!user || user.role !== "admin") fail("The admin account could not be created.");
  await db.exec(SQL.deleteUserSessions, [user.user_id]);
  console.log(`✓ Admin account ready in ${database}: ${email}`);
} catch (err) {
  const e = err as { code?: string };
  fail(`Couldn't write the admin account to ${database} (${e.code ?? String(err)}). Is MySQL running and the schema applied?`);
} finally {
  await db.close();
}
