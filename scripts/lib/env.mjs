/** Tiny .env reader for the repo scripts (no dependency). Never logs values. */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("../..", import.meta.url));

export function readEnv() {
  const file = ROOT + ".env";
  if (!existsSync(file)) throw new Error("No .env yet: run `npm run setup:env` first.");
  const env = {};
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
  return env;
}

export function need(env, ...keys) {
  const missing = keys.filter((k) => !env[k] || /^change-me/.test(env[k]));
  if (missing.length) throw new Error(`Set these in .env first: ${missing.join(", ")}`);
}
