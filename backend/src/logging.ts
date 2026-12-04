/**
 * pino settings (SECURITY.md L1, L2). Secrets are redacted wherever they could appear, and location never
 * reaches the log: lat/lng are stripped from every logged URL, and the whole query string is dropped for
 * /establishments/nearby and /establishments/search (which take a point). Request bodies are never logged.
 */
import type { FastifyRequest, FastifyServerOptions } from "fastify";

const LOCATION_ROUTES = /\/establishments\/(nearby|search|suggest)\/?$/i;
const LOCATION_KEYS = /^(lat|lng|lon|long|latitude|longitude)(\[\])?$/i;

/** The request URL as it may be logged. */
export function safeUrl(url: string): string {
  const q = url.indexOf("?");
  if (q < 0) return url;
  const path = url.slice(0, q);
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    /* keep the raw path */
  }
  if (LOCATION_ROUTES.test(path) || LOCATION_ROUTES.test(decoded)) return `${path}?[redacted]`;
  const params = new URLSearchParams(url.slice(q + 1));
  for (const key of [...params.keys()]) if (LOCATION_KEYS.test(key)) params.delete(key);
  const rest = params.toString();
  return rest ? `${path}?${rest}` : path;
}

export const REDACT_PATHS = [
  "req.headers.cookie",
  "req.headers.authorization",
  'req.headers["x-csrf-token"]',
  'res.headers["set-cookie"]',
  "headers.cookie",
  "headers.authorization",
  'headers["set-cookie"]',
  'headers["x-csrf-token"]',
  "password",
  "*.password",
  "token",
  "*.token",
  "csrf",
  "*.csrf",
  "_csrf",
  "*._csrf",
  "cookie",
  "*.cookie",
  "body",
  "*.body",
];

export function loggerOptions(level: string, stream?: NodeJS.WritableStream): FastifyServerOptions["logger"] {
  return {
    level,
    ...(stream ? { stream } : {}),
    redact: { paths: REDACT_PATHS, censor: "[redacted]" },
    serializers: {
      req: (req: FastifyRequest) => ({ method: req.method, url: safeUrl(req.url), remoteAddress: req.ip }),
    },
  };
}
