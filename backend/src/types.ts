/** Fastify declaration merging for the app's decorators. */
import type { TtlCache } from "./cache.js";
import type { Db } from "./db/pool.js";
import type { Env } from "./env.js";
import type { SessionUser } from "./session.js";

declare module "fastify" {
  interface FastifyInstance {
    db: Db;
    env: Env;
    cache: TtlCache;
  }
  interface FastifyRequest {
    /** Set by the session hook from a valid session cookie. */
    user: SessionUser | null;
    /** SHA-256 of the session token (USER_SESSION.token_hash) when signed in. */
    sessionHash: Buffer | null;
  }
  interface FastifyContextConfig {
    /** Look up the session on this GET route (always done for state-changing methods). */
    session?: boolean;
  }
}

export {};
