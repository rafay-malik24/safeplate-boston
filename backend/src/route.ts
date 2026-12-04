/**
 * Registers a route straight from the shared route table (shared/src/api.ts): method, path, auth, and the zod
 * schemas that validate params / query / body and serialize the 200 response. The handler's request and return
 * types are inferred from those schemas, so a response that drifts from the contract fails typecheck, and one
 * that slips through at runtime fails serialization (500) instead of reaching the client.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest, RouteOptions } from "fastify";
import { routes, type ResponseOf, type RouteName } from "@safeplate/shared";
import type { z } from "zod";
import { requireAdmin, requireUser } from "./session.js";

type Defs = typeof routes;
type Part<R extends RouteName, K extends "params" | "query" | "body"> = Defs[R] extends { [P in K]: infer S extends z.ZodType }
  ? z.output<S>
  : undefined;

export type Req<R extends RouteName> = FastifyRequest<{
  Params: Part<R, "params">;
  Querystring: Part<R, "query">;
  Body: Part<R, "body">;
}>;

export type Handler<R extends RouteName> = (req: Req<R>, reply: FastifyReply) => Promise<ResponseOf<R>>;

interface LooseDef {
  method: "GET" | "POST" | "DELETE";
  path: string;
  auth: "public" | "user" | "admin";
  params?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
  response: z.ZodType;
}

export interface RouteExtras {
  /** route config (e.g. rateLimit overrides, session lookup on a public GET) */
  config?: Record<string, unknown>;
  bodyLimit?: number;
}

export function addRoute<R extends RouteName>(app: FastifyInstance, name: R, handler: Handler<R>, extras: RouteExtras = {}) {
  const def = routes[name] as LooseDef;
  const schema: Record<string, unknown> = { response: { 200: def.response } };
  if (def.params) schema.params = def.params;
  if (def.query) schema.querystring = def.query;
  if (def.body) schema.body = def.body;
  const options: RouteOptions = {
    method: def.method,
    url: def.path,
    schema,
    config: { ...extras.config, session: def.auth !== "public" || extras.config?.session === true },
    handler: handler as unknown as RouteOptions["handler"],
  };
  if (def.auth === "user") options.onRequest = [requireUser];
  if (def.auth === "admin") options.onRequest = [requireAdmin];
  if (extras.bodyLimit) options.bodyLimit = extras.bodyLimit;
  app.route(options);
}
