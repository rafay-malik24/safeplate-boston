/**
 * Auth: register, login, logout, me, csrf (SECURITY.md P1–P3, A1–A5, I1).
 * Login and register are limited per IP (route rateLimit); failed logins are also limited per account.
 * Wrong email and wrong password give the same 401 after the same bcrypt work.
 */
import type { FastifyInstance } from "fastify";
import type { Role } from "@safeplate/shared";
import { isMysqlError } from "../db/pool.js";
import { SQL } from "../db/queries.js";
import { AppError } from "../errors.js";
import { hashPassword, verifyPassword, warmPasswords } from "../passwords.js";
import { addRoute } from "../route.js";
import { csrfUserInfo, endSession, startSession, userOf } from "../session.js";

export interface AuthLimits {
  /** register / login requests per IP per minute */
  perIpPerMinute: number;
  /** failed logins per account per 15 minutes before that account is paused */
  failedLoginsPerAccount: number;
}

const WRONG = "That email and password don't match an account.";

export default async function auth(app: FastifyInstance, opts: { limits: AuthLimits }) {
  const { env, db } = app;
  const perIp = { rateLimit: { max: opts.limits.perIpPerMinute, timeWindow: 60_000 } };
  const accountLimit = app.createRateLimit({
    max: opts.limits.failedLoginsPerAccount,
    timeWindow: 15 * 60_000,
    keyGenerator: (req) => `login:${(req.body as { email?: string } | undefined)?.email ?? ""}`,
  });
  warmPasswords();

  addRoute(
    app,
    "register",
    async (req, reply) => {
      const { name, email, password } = req.body;
      const hash = await hashPassword(password);
      let userId: number;
      try {
        userId = (await db.exec(SQL.insertUser, [name, email, hash])).insertId;
      } catch (err) {
        if (isMysqlError(err, "ER_DUP_ENTRY")) throw new AppError(409, "conflict", "An account with that email already exists. Sign in instead.");
        throw err;
      }
      await startSession(req, reply, db, env, userId);
      return { userId, name, email, role: "diner" as const };
    },
    { config: perIp },
  );

  addRoute(
    app,
    "login",
    async (req, reply) => {
      const { email, password } = req.body;
      const state = await accountLimit(req, { increment: false });
      if (!state.isAllowed && state.remaining === 0)
        throw new AppError(429, "rate_limited", "Too many sign-in attempts for this account. Try again in 15 minutes.");
      const user = await db.one<{ user_id: number; name: string; email: string; role: Role; password_hash: string }>(SQL.userByEmail, [email]);
      const ok = await verifyPassword(password, user?.password_hash ?? null);
      if (!ok || !user) {
        await accountLimit(req);
        throw new AppError(401, "unauthorized", WRONG);
      }
      await startSession(req, reply, db, env, user.user_id);
      return { userId: user.user_id, name: user.name, email: user.email, role: user.role };
    },
    { config: perIp },
  );

  addRoute(app, "logout", async (req, reply) => {
    await endSession(req, reply, db, env);
    return { ok: true as const };
  });

  addRoute(app, "me", async (req) => userOf(req));

  addRoute(
    app,
    "csrf",
    async (req, reply) => {
      reply.header("Cache-Control", "no-store");
      return { token: reply.generateCsrf({ userInfo: csrfUserInfo(req) }) };
    },
    { config: { session: true } },
  );
}
