// SECURITY.md controls that don't need data: headers (H1/H2), CSRF + Origin (A5), auth required (A6),
// password rules (P2), body limit (I3), rate limits (I1). Requests here are rejected before any query runs,
// except the rate-limit test, which only counts requests.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { Client, env, errorOf, makeApp, newEmail, newPassword } from "../helpers.js";

let app: FastifyInstance;
beforeAll(async () => {
  app = await makeApp();
});
afterAll(() => app.close());

describe("security headers (H1, H2)", () => {
  it("sends the SECURITY.md CSP without Fontshare hosts, nosniff and the referrer policy", async () => {
    const res = await new Client(app).get("/auth/csrf");
    const csp = String(res.headers["content-security-policy"]);
    for (const d of [
      "default-src 'self'",
      "img-src 'self' data: https://tile.openstreetmap.org",
      "media-src 'self'",
      "style-src 'self'",
      "font-src 'self'",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'self'",
    ])
      expect(csp).toContain(d);
    expect(csp).not.toContain("fontshare");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(res.headers["strict-transport-security"]).toBeUndefined(); // HSTS in production only
    expect(res.headers["cache-control"]).toBe("no-store");
  });
});

describe("CSRF and Origin (A5)", () => {
  const body = { email: "nobody@example.test", password: "x" };

  it("issues a token and an HttpOnly, SameSite=Strict, signed secret cookie", async () => {
    const res = await new Client(app).get("/auth/csrf");
    expect(res.statusCode).toBe(200);
    expect(res.json().token).toMatch(/\S{20,}/);
    const cookie = String(res.headers["set-cookie"]);
    expect(cookie).toMatch(/sp_csrf=[^;]+\.[^;]+;/); // signed value
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Strict");
    expect(cookie).toContain("Path=/");
  });

  it("rejects a state change without a token (403)", async () => {
    const c = new Client(app);
    await c.token();
    const res = await c.raw("POST", "/auth/login", body);
    expect(res.statusCode).toBe(403);
    expect(errorOf(res).code).toBe("forbidden");
  });

  it("rejects a forged token (403)", async () => {
    const c = new Client(app);
    await c.token();
    const res = await c.raw("POST", "/auth/login", body, { "x-csrf-token": "forged-token-value" });
    expect(res.statusCode).toBe(403);
  });

  it("rejects a token without its secret cookie (403)", async () => {
    const c = new Client(app);
    const token = await c.token();
    c.jar.clear();
    const res = await c.raw("POST", "/auth/login", body, { "x-csrf-token": token });
    expect(res.statusCode).toBe(403);
  });

  it("rejects a foreign Origin even with a valid token (403)", async () => {
    const c = new Client(app);
    const res = await c.post("/auth/login", body, { origin: "https://evil.example" });
    expect(res.statusCode).toBe(403);
    expect(errorOf(res).message).toMatch(/didn't come from SafePlate/);
  });

  it("rejects a request with neither Origin nor Referer (403), and accepts a same-origin Referer", async () => {
    const c = new Client(app);
    c.origin = null;
    expect((await c.post("/auth/login", body)).statusCode).toBe(403);
    expect((await c.post("/auth/login", body, { referer: "https://evil.example/" + env.APP_ORIGIN })).statusCode).toBe(403);
    // Same-origin Referer passes CSRF; the body then fails validation (password too short is fine for login, so 400 on the email)
    const res = await c.post("/auth/login", { email: "not-an-email", password: "x" }, { referer: env.APP_ORIGIN + "/login" });
    expect(res.statusCode).toBe(400);
  });

  it("guards DELETE too", async () => {
    const c = new Client(app);
    expect((await c.raw("DELETE", "/me")).statusCode).toBe(403);
  });
});

describe("authorization (A6)", () => {
  it("401 on user routes without a session, after CSRF passes", async () => {
    const c = new Client(app);
    expect((await c.get("/auth/me")).statusCode).toBe(401);
    expect((await c.get("/me/follows")).statusCode).toBe(401);
    expect((await c.get("/me/alerts")).statusCode).toBe(401);
    const follow = await c.post("/me/follows", { licenseNo: "FS-1001" });
    expect(follow.statusCode).toBe(401);
    expect(errorOf(follow).code).toBe("unauthorized");
    expect((await c.post("/admin/inspections", { licenseNo: "FS-1001", date: "2026-11-01", resultCode: "HE_Fail" })).statusCode).toBe(401);
    expect((await c.del("/admin/reviews/1")).statusCode).toBe(401);
  });

  it("ignores a malformed or unknown session cookie", async () => {
    const c = new Client(app);
    c.jar.set("sp_session", "not-a-real-token");
    expect((await c.get("/auth/me")).statusCode).toBe(401);
  });
});

describe("password rules (P2)", () => {
  it("rejects < 12 characters and > 72 UTF-8 bytes at registration", async () => {
    const c = new Client(app);
    const short = await c.post("/auth/register", { name: "Short", email: newEmail(), password: "elevenchars" });
    expect(short.statusCode).toBe(400);
    expect(errorOf(short).code).toBe("validation_error");
    expect(errorOf(short).message).toMatch(/12 characters/);
    const long = await c.post("/auth/register", { name: "Long", email: newEmail(), password: "é".repeat(37) }); // 37 chars, 74 bytes
    expect(long.statusCode).toBe(400);
    expect(errorOf(long).message).toMatch(/72 bytes/);
  });
});

describe("body limit (I3)", () => {
  it("rejects a body over 32 KB with 413", async () => {
    const c = new Client(app);
    const res = await c.post("/auth/register", { name: "Big", email: newEmail(), password: newPassword(), pad: "x".repeat(40_000) });
    expect(res.statusCode).toBe(413);
    expect(errorOf(res).code).toBe("payload_too_large");
  });
});

describe("rate limits (I1)", () => {
  it("limits login and register to 5 per minute per IP", async () => {
    const strict = await makeApp({ limits: {} });
    try {
      const c = new Client(strict);
      c.remoteAddress = "10.9.8.7";
      const statuses: number[] = [];
      for (let i = 0; i < 6; i++) statuses.push((await c.post("/auth/login", { email: "nobody@example.test", password: "whatever-password" })).statusCode);
      expect(statuses.slice(0, 5)).not.toContain(429);
      expect(statuses[5]).toBe(429);
      const limited = await c.post("/auth/login", { email: "nobody@example.test", password: "whatever-password" });
      expect(errorOf(limited).code).toBe("rate_limited");
      expect(limited.headers["retry-after"]).toBeDefined();

      const r = new Client(strict);
      r.remoteAddress = "10.9.8.6";
      const reg: number[] = [];
      for (let i = 0; i < 6; i++) reg.push((await r.post("/auth/register", { name: "R", email: "bad", password: "short" })).statusCode);
      expect(reg.slice(0, 5)).toEqual([400, 400, 400, 400, 400]);
      expect(reg[5]).toBe(429);

      // another IP is unaffected
      const other = new Client(strict);
      other.remoteAddress = "10.9.8.5";
      expect((await other.post("/auth/login", { email: "bad", password: "x" })).statusCode).toBe(400);
    } finally {
      await strict.close();
    }
  });
});
