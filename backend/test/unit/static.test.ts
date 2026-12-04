// Production mode: Fastify serves frontend/dist same-origin, with the SPA fallback for client routes only.
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { ROOT } from "../../src/env.js";
import { makeApp } from "../helpers.js";

const built = existsSync(ROOT + "frontend/dist/index.html");

describe.skipIf(!built)("serving frontend/dist", () => {
  let app: FastifyInstance;
  beforeAll(async () => {
    app = await makeApp({ serveFrontend: true });
  });
  afterAll(() => app.close());

  it("serves index.html with the CSP at / and for client routes", async () => {
    for (const url of ["/", "/place/FS-1001", "/search?q=pho"]) {
      const res = await app.inject({ method: "GET", url });
      expect(res.statusCode, url).toBe(200);
      expect(res.headers["content-type"]).toContain("text/html");
      expect(String(res.headers["content-security-policy"])).toContain("default-src 'self'");
    }
  });

  it("404s missing files and unknown API paths as JSON, never index.html", async () => {
    for (const url of ["/assets/missing-file.js", "/api/v1/nope"]) {
      const res = await app.inject({ method: "GET", url });
      expect(res.statusCode, url).toBe(404);
      expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found." } });
    }
    expect((await app.inject({ method: "POST", url: "/place/FS-1001" })).statusCode).toBe(404);
  });
});
