/**
 * Every error leaves as `{"error": {"code", "message"}}` (ARCHITECTURE 4.6). SQL text, driver codes and
 * stacks never reach the client; 5xx errors are logged (without request bodies or query strings).
 */
import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { isMissingParent, isMysqlError, isStillReferenced } from "./db/pool.js";

export class AppError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const notFound = (message = "We couldn't find that.") => new AppError(404, "not_found", message);
export const badRequest = (message: string) => new AppError(400, "validation_error", message);

const GENERIC: Record<number, [string, string]> = {
  400: ["bad_request", "The request couldn't be read."],
  401: ["unauthorized", "Sign in to continue."],
  403: ["forbidden", "You don't have access to that."],
  404: ["not_found", "We couldn't find that."],
  405: ["method_not_allowed", "That method isn't supported here."],
  409: ["conflict", "That already exists."],
  413: ["payload_too_large", "That request is too large."],
  415: ["unsupported_media_type", "Send JSON (Content-Type: application/json)."],
  429: ["rate_limited", "Too many requests. Wait a minute and try again."],
};

/** SIGNAL messages raised by the procedures (db/schema/05_procedures.sql). */
const SIGNALS: Record<string, [number, string, string]> = {
  unknown_license: [404, "not_found", "No place with that license number."],
  unknown_result_code: [400, "validation_error", "Unknown result code."],
  point_outside_boston: [400, "validation_error", "That point is outside Boston."],
};

export function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  if (isMysqlError(err)) {
    if (err.sqlState === "45000" && err.sqlMessage && SIGNALS[err.sqlMessage]) {
      const [status, code, message] = SIGNALS[err.sqlMessage]!;
      return new AppError(status, code, message);
    }
    if (err.code === "ER_DUP_ENTRY") return new AppError(409, "conflict", "That already exists.");
    if (isMissingParent(err) || isStillReferenced(err))
      return new AppError(400, "validation_error", "That refers to something that doesn't exist.");
    if (err.code === "ER_TRUNCATED_WRONG_VALUE" || err.code === "ER_DATA_TOO_LONG" || err.code === "WARN_DATA_TRUNCATED")
      return new AppError(400, "validation_error", "A value is out of range.");
    return new AppError(500, "server_error", "Something went wrong on our side. Try again.");
  }
  const e = err as Partial<FastifyError> & { statusCode?: number };
  if (e?.code === "FST_ERR_VALIDATION") return new AppError(400, "validation_error", e.message || "Check the request and try again.");
  if (e?.code === "FST_CSRF_MISSING_SECRET" || e?.code === "FST_CSRF_INVALID_TOKEN")
    return new AppError(403, "forbidden", "Your security token is missing or expired. Reload the page and try again.");
  const status = typeof e?.statusCode === "number" ? e.statusCode : 500;
  if (status >= 400 && status < 500) {
    const [code, message] = GENERIC[status] ?? ["bad_request", "The request couldn't be processed."];
    return new AppError(status, code, message);
  }
  return new AppError(500, "server_error", "Something went wrong on our side. Try again.");
}

export function errorHandler(err: unknown, req: FastifyRequest, reply: FastifyReply) {
  const e = toAppError(err);
  if (e.statusCode >= 500) {
    const m = err as { code?: unknown; message?: unknown; stack?: unknown };
    req.log.error({ err: { code: m?.code, message: m?.message, stack: m?.stack } }, "request failed");
  }
  return reply.status(e.statusCode).send({ error: { code: e.code, message: e.message } });
}
