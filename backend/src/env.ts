/**
 * Settings from the repo's .env (or the real environment), validated with zod at startup (SECURITY.md S2).
 * Errors name the setting and the problem, never the value. The API reads only the app account's
 * credentials (DB_APP_*); the migrator account is for scripts/db-reset and the ETL.
 */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";

export const ROOT = fileURLToPath(new URL("../../", import.meta.url));

const notPlaceholder = (s: string) => !/^change-me/.test(s);
const dbName = z.string().regex(/^[A-Za-z0-9_]+$/, "letters, digits and _ only");

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  DB_HOST: z.string().min(1).default("127.0.0.1"),
  DB_PORT: z.coerce.number().int().min(1).max(65535).default(3306),
  DB_NAME: dbName,
  DB_TEST_NAME: dbName.default("safeplate_test"),
  DB_APP_USER: z.string().min(1),
  DB_APP_PASSWORD: z.string().min(1).refine(notPlaceholder, "still the placeholder from .env.example"),
  COOKIE_SECRET: z
    .string()
    .min(32, "use at least 32 characters (npm run setup:env generates one)")
    .refine(notPlaceholder, "still the placeholder from .env.example"),
  /** The one origin allowed to make state-changing requests (CSRF Origin check). */
  APP_ORIGIN: z
    .string()
    .url()
    .transform((u) => new URL(u).origin),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  HOST: z.string().min(1).default("127.0.0.1"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
});

export type Env = z.infer<typeof EnvSchema>;

export class EnvError extends Error {
  override name = "EnvError";
}

let loaded = false;

/** Reads ROOT/.env into process.env once (existing variables win), then validates. */
export function loadEnv(source?: Record<string, string | undefined>): Env {
  if (!source) {
    const file = ROOT + ".env";
    if (!loaded && existsSync(file)) process.loadEnvFile(file);
    loaded = true;
  }
  const r = EnvSchema.safeParse(source ?? process.env);
  if (!r.success) {
    const lines = r.error.issues.map((i) => `  ${i.path.join(".") || "(env)"}: ${i.message}`);
    throw new EnvError(`SafePlate API settings are missing or invalid:\n${lines.join("\n")}\nSee .env.example, or run \`npm run setup:env\`.`);
  }
  return r.data;
}
