/**
 * Test helpers: an app on the test database, a cookie-keeping client that behaves like frontend/src/data/http.ts
 * (same-origin cookies, GET /auth/csrf → X-CSRF-Token on every non-GET, Origin = APP_ORIGIN), random credentials
 * (no hardcoded secrets), and direct DB access for assertions.
 */
import { randomBytes, randomUUID } from "node:crypto";
import type { FastifyInstance, LightMyRequestResponse } from "fastify";
import { API_PREFIX, routes, type RouteName } from "@safeplate/shared";
import { expect } from "vitest";
import { buildApp, type BuildOptions } from "../src/app.js";
import { createDb, type Db } from "../src/db/pool.js";
import { loadEnv } from "../src/env.js";

export const env = loadEnv();

/** Generous limits so suites can register many users from one IP; the rate-limit tests use the defaults. */
export const RELAXED = { perIpPerMinute: 10_000, failedLoginsPerAccount: 10_000, globalPerMinute: 100_000 };

export async function makeApp(opts: BuildOptions = {}): Promise<FastifyInstance> {
  const app = await buildApp({ env, database: "test", logger: false, limits: RELAXED, ...opts });
  await app.ready();
  return app;
}

export const testDb = (): Db => createDb(env, { database: env.DB_TEST_NAME });

export const newPassword = () => randomBytes(15).toString("base64url"); // 20 characters
export const newEmail = (tag = "user") => `${tag}-${randomUUID().slice(0, 8)}@example.test`;

type Method = "GET" | "POST" | "DELETE";

export interface Cookie {
  name: string;
  value: string;
  [k: string]: unknown;
}

export class Client {
  readonly jar = new Map<string, string>();
  csrf: string | null = null;
  origin: string | null = env.APP_ORIGIN;
  remoteAddress = "127.0.0.1";

  constructor(readonly app: FastifyInstance) {}

  get cookieHeader() {
    return [...this.jar].map(([k, v]) => `${k}=${v}`).join("; ");
  }

  private keep(res: LightMyRequestResponse) {
    for (const c of res.cookies as Cookie[]) {
      const expired = c.maxAge === 0 || (c.expires instanceof Date && c.expires.getTime() < Date.now()) || c.value === "";
      if (expired) this.jar.delete(c.name);
      else this.jar.set(c.name, c.value);
    }
  }

  async raw(method: Method, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const h: Record<string, string> = { accept: "application/json", ...headers };
    if (this.jar.size) h.cookie = this.cookieHeader;
    if (method !== "GET" && this.origin && !("origin" in headers)) h.origin = this.origin;
    if (body !== undefined) h["content-type"] = "application/json";
    const res = await this.app.inject({
      method,
      url: API_PREFIX + path,
      headers: h,
      remoteAddress: this.remoteAddress,
      ...(body !== undefined ? { payload: typeof body === "string" ? body : JSON.stringify(body) } : {}),
    });
    this.keep(res);
    return res;
  }

  async token() {
    if (!this.csrf) this.csrf = (await this.raw("GET", "/auth/csrf")).json<{ token: string }>().token;
    return this.csrf;
  }

  get(path: string) {
    return this.raw("GET", path);
  }

  async post(path: string, body?: unknown, headers: Record<string, string> = {}) {
    const res = await this.raw("POST", path, body, { "x-csrf-token": await this.token(), ...headers });
    if (res.statusCode < 300 && /\/auth\/(login|register|logout)$/.test(path)) this.csrf = null; // session rotated
    return res;
  }

  async del(path: string) {
    const res = await this.raw("DELETE", path, undefined, { "x-csrf-token": await this.token() });
    if (res.statusCode < 300 && path === "/me") this.csrf = null;
    return res;
  }

  async register(name = "Test User", email = newEmail(), password = newPassword()) {
    const res = await this.post("/auth/register", { name, email, password });
    expect(res.statusCode, res.body).toBe(200);
    return { ...res.json<{ userId: number; name: string; email: string; role: string }>(), password };
  }
}

/** Asserts the response is 200 and passes its route's response schema; returns the parsed body. */
export function ok<R extends RouteName>(route: R, res: LightMyRequestResponse) {
  expect(res.statusCode, res.body).toBe(200);
  const parsed = routes[route].response.safeParse(res.json());
  expect(parsed.success, parsed.success ? "" : JSON.stringify(parsed.error.issues.slice(0, 5))).toBe(true);
  return res.json();
}

export function errorOf(res: LightMyRequestResponse) {
  return res.json<{ error: { code: string; message: string } }>().error;
}

/** A user promoted to admin directly in the test DB (there is no API for that, by design). */
export async function makeAdmin(app: FastifyInstance, db: Db) {
  const c = new Client(app);
  const u = await c.register("Admin Tester", newEmail("admin"));
  await db.exec("UPDATE APP_USER SET role = 'admin' WHERE user_id = ?", [u.userId]);
  return { client: c, user: u };
}
