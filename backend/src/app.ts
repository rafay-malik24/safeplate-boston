/**
 * buildApp(): the Fastify instance, without listening (server.ts listens; tests use app.inject).
 *
 * Request pipeline for /api/v1:
 *   onRequest  cookies → helmet headers → session lookup (USER_SESSION) → CSRF (Origin + token, state changes)
 *              → route: auth (401/403) → rate limit
 *   validation zod schema from shared/ (params, query, body)  → handler → zod response serialization
 * Errors: {"error": {"code", "message"}} from errors.ts. In production it also serves frontend/dist.
 */
import "./types.js";
import { existsSync } from "node:fs";
import { hkdfSync } from "node:crypto";
import cookie from "@fastify/cookie";
import csrf from "@fastify/csrf-protection";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import Fastify, { type FastifyInstance } from "fastify";
import type { ZodType } from "zod";
import { API_PREFIX } from "@safeplate/shared";
import { TtlCache } from "./cache.js";
import { createDb, type Db } from "./db/pool.js";
import { loadEnv, ROOT, type Env } from "./env.js";
import { AppError, errorHandler } from "./errors.js";
import { loggerOptions } from "./logging.js";
import admin from "./plugins/admin.js";
import auth, { type AuthLimits } from "./plugins/auth.js";
import chains from "./plugins/chains.js";
import establishments from "./plugins/establishments.js";
import health from "./plugins/health.js";
import insights from "./plugins/insights.js";
import me from "./plugins/me.js";
import { csrfUserInfo, loadSession } from "./session.js";

export interface BuildOptions {
  env?: Env;
  /** "test" connects to DB_TEST_NAME (the API tests' database) instead of DB_NAME */
  database?: "main" | "test";
  /** use this pool instead of creating one */
  db?: Db;
  /** false = silent; otherwise pino at LOG_LEVEL, optionally into `logStream` (tests) */
  logger?: boolean;
  logStream?: NodeJS.WritableStream;
  limits?: Partial<AuthLimits & { globalPerMinute: number }>;
  /** serve frontend/dist with an index.html fallback (default: in production, when the build exists) */
  serveFrontend?: boolean;
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const DIST = ROOT + "frontend/dist";

/** CSP from docs/SECURITY.md H1 (the Fontshare hosts dropped: the app doesn't load Fontshare fonts). */
export const CSP_DIRECTIVES = {
  defaultSrc: ["'self'"],
  scriptSrc: ["'self'"],
  styleSrc: ["'self'"],
  imgSrc: ["'self'", "data:", "https://tile.openstreetmap.org"],
  mediaSrc: ["'self'"],
  fontSrc: ["'self'"],
  connectSrc: ["'self'"],
  objectSrc: ["'none'"],
  baseUri: ["'self'"],
  frameAncestors: ["'self'"],
  formAction: ["'self'"],
};

/** Origin (or, without one, Referer) must be exactly APP_ORIGIN on every state-changing request. */
export function originAllowed(headers: Record<string, string | string[] | undefined>, allowed: string): boolean {
  const origin = headers.origin;
  if (typeof origin === "string") return origin === allowed;
  const referer = headers.referer;
  if (typeof referer !== "string") return false;
  try {
    return new URL(referer).origin === allowed;
  } catch {
    return false;
  }
}

const subkey = (secret: string, label: string) => Buffer.from(hkdfSync("sha256", secret, "safeplate", label, 32));

export async function buildApp(opts: BuildOptions = {}): Promise<FastifyInstance> {
  const env = opts.env ?? loadEnv();
  const prod = env.NODE_ENV === "production";
  const db = opts.db ?? createDb(env, { database: opts.database === "test" ? env.DB_TEST_NAME : env.DB_NAME });
  const limits = {
    perIpPerMinute: opts.limits?.perIpPerMinute ?? 5,
    failedLoginsPerAccount: opts.limits?.failedLoginsPerAccount ?? 10,
    globalPerMinute: opts.limits?.globalPerMinute ?? 600,
  };

  const app = Fastify({
    logger: opts.logger === false ? false : loggerOptions(env.LOG_LEVEL, opts.logStream),
    bodyLimit: 32 * 1024,
    trustProxy: false,
  });

  app.decorate("env", env);
  app.decorate("db", db);
  app.decorate("cache", new TtlCache());
  app.decorateRequest("user", null);
  app.decorateRequest("sessionHash", null);
  if (!opts.db) app.addHook("onClose", () => db.close());

  // zod schemas (shared/) validate requests and serialize responses.
  app.setValidatorCompiler<ZodType>(({ schema }) => (data) => {
    const r = schema.safeParse(data);
    if (r.success) return { value: r.data };
    const message = r.error.issues.map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message)).join("; ");
    return { error: Object.assign(new Error(message.slice(0, 300)), { statusCode: 400, code: "FST_ERR_VALIDATION" }) };
  });
  app.setSerializerCompiler<ZodType>(({ schema }) => (data) => JSON.stringify(schema.parse(data)));
  app.setErrorHandler(errorHandler);

  await app.register(cookie, { secret: subkey(env.COOKIE_SECRET, "cookie-signing").toString("base64url") });
  await app.register(helmet, {
    contentSecurityPolicy: { useDefaults: false, directives: { ...CSP_DIRECTIVES, ...(prod ? { upgradeInsecureRequests: [] } : {}) } },
    hsts: prod ? { maxAge: 31_536_000, includeSubDomains: true } : false,
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    crossOriginEmbedderPolicy: false,
  });
  await app.register(rateLimit, {
    global: true,
    max: limits.globalPerMinute,
    timeWindow: 60_000,
    errorResponseBuilder: (_req, ctx) => new AppError(429, "rate_limited", `Too many requests. Try again in ${ctx.after}.`),
  });
  await app.register(csrf, {
    cookieKey: prod ? "__Host-sp_csrf" : "sp_csrf",
    cookieOpts: { path: "/", httpOnly: true, sameSite: "strict", secure: prod, signed: true },
    getToken: (req) => {
      const t = req.headers["x-csrf-token"];
      return typeof t === "string" ? t : undefined;
    },
    getUserInfo: csrfUserInfo,
    csrfOpts: { hmacKey: subkey(env.COOKIE_SECRET, "csrf-hmac") },
  });

  await app.register(
    async (api) => {
      api.addHook("onRequest", async (req, reply) => {
        reply.header("Cache-Control", "no-store");
        if (!SAFE_METHODS.has(req.method) || req.routeOptions.config?.session) await loadSession(req, db, env);
      });
      api.addHook("onRequest", (req, reply, done) => {
        if (SAFE_METHODS.has(req.method)) return done();
        if (!originAllowed(req.headers, env.APP_ORIGIN)) return done(new AppError(403, "forbidden", "This request didn't come from SafePlate."));
        app.csrfProtection(req, reply, () => done());
      });
      await api.register(health);
      await api.register(establishments);
      await api.register(chains);
      await api.register(insights);
      await api.register(auth, { limits });
      await api.register(me);
      await api.register(admin);
    },
    { prefix: API_PREFIX },
  );

  const serveFrontend = opts.serveFrontend ?? (prod && existsSync(DIST + "/index.html"));
  if (serveFrontend) {
    await app.register(fastifyStatic, {
      root: DIST,
      wildcard: true,
      setHeaders: (reply, path) => {
        reply.header("Cache-Control", /[\\/]assets[\\/]/.test(path) ? "public, max-age=31536000, immutable" : "no-cache");
      },
    });
  }

  app.setNotFoundHandler((req, reply) => {
    const path = req.url.split("?")[0] ?? "/";
    const clientRoute = !path.startsWith(API_PREFIX + "/") && path !== API_PREFIX && !/\.[A-Za-z0-9]+$/.test(path);
    if (serveFrontend && SAFE_METHODS.has(req.method) && clientRoute) {
      return reply.header("Cache-Control", "no-cache").type("text/html").sendFile("index.html");
    }
    return reply.status(404).send({ error: { code: "not_found", message: "Not found." } });
  });

  return app;
}
