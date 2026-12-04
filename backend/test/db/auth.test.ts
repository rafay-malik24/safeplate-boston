// Auth flows and session controls (SECURITY.md P1, P3, A1–A4, I1 per-account backoff).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { hashToken } from "../../src/session.js";
import { Client, errorOf, makeApp, newEmail, newPassword, ok, testDb } from "../helpers.js";

let app: FastifyInstance;
const db = testDb();
beforeAll(async () => {
  app = await makeApp();
});
afterAll(async () => {
  await app.close();
  await db.close();
});

const sessionCookie = (res: { headers: Record<string, unknown> }) =>
  ([] as string[]).concat((res.headers["set-cookie"] as string | string[] | undefined) ?? []).find((c) => c.startsWith("sp_session="));

describe("register", () => {
  it("creates a diner, stores a cost-12 bcrypt hash, and signs in with a hardened cookie", async () => {
    const c = new Client(app);
    const email = newEmail("Reg");
    const password = newPassword();
    const res = await c.post("/auth/register", { name: "  Reg User ", email: `  ${email.toUpperCase()} `, password });
    const user = ok("register", res);
    expect(user).toMatchObject({ name: "Reg User", email: email.toLowerCase(), role: "diner" });

    const cookie = sessionCookie(res)!;
    expect(cookie).toMatch(/^sp_session=[A-Za-z0-9_-]{43};/);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("Max-Age=2592000");
    expect(cookie).not.toContain("Domain");
    expect(cookie).not.toContain("Secure"); // Secure (and __Host-) in production only

    const row = await db.one<{ password_hash: string }>("SELECT password_hash FROM APP_USER WHERE user_id = ?", [user.userId]);
    expect(row!.password_hash).toMatch(/^\$2b\$12\$/);
    expect(row!.password_hash).not.toContain(password);

    // only the SHA-256 of the token is stored
    const token = c.jar.get("sp_session")!;
    const sessions = await db.query<{ token_hash: Buffer }>("SELECT token_hash FROM USER_SESSION WHERE user_id = ?", [user.userId]);
    expect(sessions).toHaveLength(1);
    expect(Buffer.compare(sessions[0]!.token_hash, hashToken(token))).toBe(0);

    expect(ok("me", await c.get("/auth/me"))).toEqual(user);
  });

  it("409 for an email that already has an account (case-insensitive)", async () => {
    const email = newEmail();
    await new Client(app).register("First", email);
    const res = await new Client(app).post("/auth/register", { name: "Second", email: email.toUpperCase(), password: newPassword() });
    expect(res.statusCode).toBe(409);
    expect(errorOf(res).code).toBe("conflict");
  });

  it("rejects bad names and emails", async () => {
    const c = new Client(app);
    expect((await c.post("/auth/register", { name: "   ", email: newEmail(), password: newPassword() })).statusCode).toBe(400);
    expect((await c.post("/auth/register", { name: "N", email: "no-at-sign", password: newPassword() })).statusCode).toBe(400);
    expect((await c.post("/auth/register", { name: "N".repeat(81), email: newEmail(), password: newPassword() })).statusCode).toBe(400);
  });
});

describe("login", () => {
  it("rotates the session: a new token, and the old one stops working", async () => {
    const a = new Client(app);
    const { email, password } = await a.register();
    const before = a.jar.get("sp_session")!;
    const res = await a.post("/auth/login", { email, password });
    ok("login", res);
    const after = a.jar.get("sp_session")!;
    expect(after).not.toBe(before);

    const old = new Client(app);
    old.jar.set("sp_session", before);
    expect((await old.get("/auth/me")).statusCode).toBe(401);
    expect((await a.get("/auth/me")).statusCode).toBe(200);
  });

  it("answers a wrong password and an unknown email with the same generic 401", async () => {
    const a = new Client(app);
    const { email } = await a.register();
    const wrong = await new Client(app).post("/auth/login", { email, password: newPassword() });
    const unknown = await new Client(app).post("/auth/login", { email: newEmail("ghost"), password: newPassword() });
    expect(wrong.statusCode).toBe(401);
    expect(unknown.statusCode).toBe(401);
    expect(errorOf(wrong)).toEqual(errorOf(unknown));
    expect(errorOf(wrong).code).toBe("unauthorized");
    expect(sessionCookie(wrong)).toBeUndefined();
  });

  it("never matches a password longer than 72 bytes (bcrypt would truncate it)", async () => {
    const a = new Client(app);
    const password = "p".repeat(72);
    const { email } = await a.register("Long Pass", newEmail(), password);
    expect((await new Client(app).post("/auth/login", { email, password })).statusCode).toBe(200);
    expect((await new Client(app).post("/auth/login", { email, password: password + "extra" })).statusCode).toBe(401);
  });

  it("pauses an account after repeated failures, even from different IPs", async () => {
    const strict = await makeApp({ limits: { perIpPerMinute: 1000, failedLoginsPerAccount: 3 } });
    try {
      const owner = new Client(strict);
      const { email, password } = await owner.register();
      for (let i = 0; i < 3; i++) {
        const c = new Client(strict);
        c.remoteAddress = `10.1.1.${i + 1}`;
        expect((await c.post("/auth/login", { email, password: newPassword() })).statusCode).toBe(401);
      }
      const c = new Client(strict);
      c.remoteAddress = "10.1.1.99";
      const paused = await c.post("/auth/login", { email, password });
      expect(paused.statusCode).toBe(429);
      expect(errorOf(paused).code).toBe("rate_limited");
      // other accounts are unaffected
      const other = new Client(strict);
      const o = await other.register();
      expect((await new Client(strict).post("/auth/login", { email: o.email, password: o.password })).statusCode).toBe(200);
    } finally {
      await strict.close();
    }
  });
});

describe("logout and expiry", () => {
  it("logout deletes the session row and clears the cookie", async () => {
    const a = new Client(app);
    const u = await a.register();
    const token = a.jar.get("sp_session")!;
    const res = await a.post("/auth/logout");
    expect(ok("logout", res)).toEqual({ ok: true });
    expect(String(res.headers["set-cookie"])).toMatch(/sp_session=;/);
    expect(await db.query("SELECT 1 FROM USER_SESSION WHERE user_id = ?", [u.userId])).toHaveLength(0);
    const replay = new Client(app);
    replay.jar.set("sp_session", token);
    expect((await replay.get("/auth/me")).statusCode).toBe(401);
  });

  it("expires after 7 idle days", async () => {
    const a = new Client(app);
    const u = await a.register();
    await db.exec("UPDATE USER_SESSION SET last_seen_at = NOW() - INTERVAL 8 DAY WHERE user_id = ?", [u.userId]);
    expect((await a.get("/auth/me")).statusCode).toBe(401);
  });

  it("expires at the 30-day absolute limit even when active", async () => {
    const a = new Client(app);
    const u = await a.register();
    await db.exec("UPDATE USER_SESSION SET created_at = NOW() - INTERVAL 31 DAY, expires_at = NOW() - INTERVAL 1 DAY WHERE user_id = ?", [u.userId]);
    expect((await a.get("/auth/me")).statusCode).toBe(401);
  });

  it("refreshes last_seen_at on use (idle clock restarts)", async () => {
    const a = new Client(app);
    const u = await a.register();
    await db.exec("UPDATE USER_SESSION SET last_seen_at = NOW() - INTERVAL 6 DAY WHERE user_id = ?", [u.userId]);
    expect((await a.get("/auth/me")).statusCode).toBe(200);
    const row = await db.one<{ idle: number }>("SELECT TIMESTAMPDIFF(MINUTE, last_seen_at, NOW()) AS idle FROM USER_SESSION WHERE user_id = ?", [u.userId]);
    expect(Number(row!.idle)).toBeLessThan(2);
  });

  it("a CSRF token from before sign-in stops working after it (bound to the session)", async () => {
    const a = new Client(app);
    const anonToken = await a.token();
    const { email, password } = await a.register();
    await a.post("/auth/logout");
    const res = await a.raw("POST", "/auth/login", { email, password }, { "x-csrf-token": anonToken });
    expect(res.statusCode).toBe(200); // signed out again, so the anonymous token is valid again
    const stale = await a.raw("POST", "/me/follows", { licenseNo: "FS-1001" }, { "x-csrf-token": anonToken });
    expect(stale.statusCode).toBe(403);
  });
});
