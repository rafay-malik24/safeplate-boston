/**
 * Creates .env from .env.example with random secrets (DB passwords, cookie secret, admin password).
 * Never prints a secret. Refuses to overwrite an existing .env.
 *   npm run setup:env
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const target = root + ".env";
if (existsSync(target)) {
  console.log(".env already exists; leaving it alone.");
  process.exit(0);
}
const SECRET_KEYS = new Set(["DB_APP_PASSWORD", "DB_MIGRATOR_PASSWORD", "COOKIE_SECRET", "SEED_ADMIN_PASSWORD"]);
const out = readFileSync(root + ".env.example", "utf8")
  .split(/\r?\n/)
  .map((line) => {
    const m = /^([A-Z_]+)=/.exec(line);
    return m && SECRET_KEYS.has(m[1]) ? `${m[1]}=${randomBytes(24).toString("base64url")}` : line;
  })
  .join("\n");
writeFileSync(target, out, { mode: 0o600 });
console.log(`Wrote .env with new random values for: ${[...SECRET_KEYS].join(", ")} (not shown).`);
