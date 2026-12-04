// Startup configuration: env validation (SECURITY.md S2) and the pool settings (D3, 4.5). No database needed.
import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createDb } from "../../src/db/pool.js";
import { CALL, SQL } from "../../src/db/queries.js";
import { EnvError, loadEnv } from "../../src/env.js";
import { env } from "../helpers.js";

describe("env validation", () => {
  it("fails fast, naming each bad setting but never its value", () => {
    const secretish = randomBytes(12).toString("hex");
    const source = { DB_NAME: "safeplate", DB_APP_USER: "safeplate_app", DB_APP_PASSWORD: secretish, COOKIE_SECRET: "too-short", APP_ORIGIN: "not a url" };
    let err: unknown;
    try {
      loadEnv(source);
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(EnvError);
    const msg = (err as Error).message;
    expect(msg).toContain("COOKIE_SECRET");
    expect(msg).toContain("APP_ORIGIN");
    expect(msg).not.toContain(secretish);
    expect(msg).not.toContain("too-short");
  });

  it("rejects the .env.example placeholders", () => {
    expect(() =>
      loadEnv({ DB_NAME: "x", DB_APP_USER: "u", DB_APP_PASSWORD: "change-me", COOKIE_SECRET: "change-me-32-bytes-base64-padding-x", APP_ORIGIN: "http://localhost:5173" }),
    ).toThrow(/DB_APP_PASSWORD[\s\S]*COOKIE_SECRET/);
  });

  it("normalizes APP_ORIGIN to a bare origin", () => {
    expect(loadEnv({ ...process.env, APP_ORIGIN: "http://localhost:5173/some/path" }).APP_ORIGIN).toBe("http://localhost:5173");
  });
});

describe("pool configuration", () => {
  it("connects as the app account with multipleStatements off, utf8mb4, string dates", async () => {
    const db = createDb(env);
    try {
      expect(db.config.multipleStatements).toBe(false);
      expect(db.config.user).toBe(env.DB_APP_USER);
      expect(db.config.charset).toBe("utf8mb4");
      expect(db.config.dateStrings).toBe(true);
      expect(db.config.decimalNumbers).toBe(true);
      expect(db.config.supportBigNumbers).toBe(true);
      expect("password" in db.config).toBe(false);
    } finally {
      await db.close();
    }
  });

  it("keeps SQL in fixed statements: every procedure call is a whitelisted CALL with only ? placeholders", () => {
    for (const sql of Object.values(CALL)) expect(sql).toMatch(/^CALL sp_[a-z_]+\((\?(, \?)*)?\)$/);
    for (const sql of Object.values(SQL)) expect(sql).not.toMatch(/\$\{|'\s*\+/);
  });
});
