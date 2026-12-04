/**
 * Server-side sessions (SECURITY.md A1–A4, A6). The cookie holds a random 32-byte token; USER_SESSION stores only
 * its SHA-256. HttpOnly, SameSite=Lax, Path=/, no Domain, Secure (and the __Host- prefix) in production.
 * 30-day absolute expiry (expires_at) and 7-day idle expiry (last_seen_at), both checked in SQL.
 * A new session is issued on login and register (the old one is deleted); logout deletes it.
 */
import { createHash, randomBytes } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { Role } from "@safeplate/shared";
import type { Db } from "./db/pool.js";
import { SQL } from "./db/queries.js";
import type { Env } from "./env.js";
import { AppError } from "./errors.js";

export interface SessionUser {
  userId: number;
  name: string;
  email: string;
  role: Role;
}

export const SESSION_MAX_AGE_S = 30 * 24 * 60 * 60;
/** 32 random bytes, base64url (43 characters, no padding). */
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export const sessionCookieName = (env: Env) => (env.NODE_ENV === "production" ? "__Host-sp_session" : "sp_session");

export const cookieOptions = (env: Env) =>
  ({ path: "/", httpOnly: true, sameSite: "lax", secure: env.NODE_ENV === "production" }) as const;

export const hashToken = (token: string) => createHash("sha256").update(token, "utf8").digest();

function cookieToken(req: FastifyRequest, env: Env): string | null {
  const raw = req.cookies[sessionCookieName(env)];
  return raw && TOKEN_RE.test(raw) ? raw : null;
}

/** onRequest: sets req.user / req.sessionHash from a valid session cookie (one indexed lookup). */
export async function loadSession(req: FastifyRequest, db: Db, env: Env) {
  const token = cookieToken(req, env);
  if (!token) return;
  const hash = hashToken(token);
  const row = await db.one<{ user_id: number; name: string; email: string; role: Role; stale: number }>(SQL.sessionUser, [hash]);
  if (!row) return;
  req.user = { userId: row.user_id, name: row.name, email: row.email, role: row.role };
  req.sessionHash = hash;
  if (Number(row.stale) === 1) await db.exec(SQL.touchSession, [hash]);
}

/** Deletes the request's current session (if any) and issues a new one for userId (fixation-safe). */
export async function startSession(req: FastifyRequest, reply: FastifyReply, db: Db, env: Env, userId: number) {
  const old = cookieToken(req, env);
  if (old) await db.exec(SQL.deleteSession, [hashToken(old)]);
  await db.exec(SQL.sweepSessions);
  const token = randomBytes(32).toString("base64url");
  await db.exec(SQL.insertSession, [hashToken(token), userId]);
  reply.setCookie(sessionCookieName(env), token, { ...cookieOptions(env), maxAge: SESSION_MAX_AGE_S });
}

export async function endSession(req: FastifyRequest, reply: FastifyReply, db: Db, env: Env) {
  const token = cookieToken(req, env);
  if (token) await db.exec(SQL.deleteSession, [hashToken(token)]);
  reply.clearCookie(sessionCookieName(env), cookieOptions(env));
}

/** Binds CSRF tokens to the session (or to "anon" before sign-in). */
export const csrfUserInfo = (req: FastifyRequest) => (req.sessionHash ? req.sessionHash.toString("hex") : "anon");

export async function requireUser(req: FastifyRequest) {
  if (!req.user) throw new AppError(401, "unauthorized", "Sign in to continue.");
}

export async function requireAdmin(req: FastifyRequest) {
  if (!req.user) throw new AppError(401, "unauthorized", "Sign in to continue.");
  if (req.user.role !== "admin") throw new AppError(403, "forbidden", "You don't have access to that.");
}

/** The signed-in user (routes behind requireUser / requireAdmin). */
export function userOf(req: FastifyRequest): SessionUser {
  if (!req.user) throw new AppError(401, "unauthorized", "Sign in to continue.");
  return req.user;
}
