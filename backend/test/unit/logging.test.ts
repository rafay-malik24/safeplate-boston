// SECURITY.md L1/L2: location is never logged, and secrets are redacted. Works with or without a database.
import { Writable } from "node:stream";
import { describe, expect, it } from "vitest";
import { safeUrl } from "../../src/logging.js";
import { Client, makeApp } from "../helpers.js";

describe("safeUrl", () => {
  it("drops the whole query string on nearby and search", () => {
    expect(safeUrl("/api/v1/establishments/nearby?lat=42.35&lng=-71.08&radius=800")).toBe("/api/v1/establishments/nearby?[redacted]");
    expect(safeUrl("/api/v1/establishments/search?q=pho&lat=42.35&lng=-71.08")).toBe("/api/v1/establishments/search?[redacted]");
    expect(safeUrl("/api/v1/establishments/%6Eearby?lat=42.35")).toBe("/api/v1/establishments/%6Eearby?[redacted]");
  });

  it("strips location keys anywhere else and keeps the rest", () => {
    expect(safeUrl("/api/v1/insights/recovery?kind=all&LAT=42.3&longitude=-71.1")).toBe("/api/v1/insights/recovery?kind=all");
    expect(safeUrl("/x?lat=42.3")).toBe("/x");
    expect(safeUrl("/api/v1/chains")).toBe("/api/v1/chains");
  });
});

describe("request logs", () => {
  it("contain no coordinates, cookies or CSRF tokens", async () => {
    const lines: string[] = [];
    const stream = new Writable({
      write(chunk, _enc, cb) {
        lines.push(String(chunk));
        cb();
      },
    });
    const app = await makeApp({ logger: true, logStream: stream });
    const c = new Client(app);
    try {
      await c.get("/establishments/nearby?lat=42.350123&lng=-71.080456&radius=900");
      await c.get("/establishments/search?q=bagel&lat=42.350123&lng=-71.080456");
      await c.get("/establishments/nearby?lat=48.350123&lng=-71.080456"); // validation error path
      await c.get("/nope?lat=42.350123&lng=-71.080456"); // 404 path
      await c.post("/auth/login", { email: "someone@example.test", password: "a-password-that-is-long" });
    } finally {
      await app.close();
    }
    const log = lines.join("");
    expect(log).toContain("incoming request");
    expect(log).toContain("/establishments/nearby?[redacted]");
    for (const leak of ["42.350123", "71.080456", "48.350123", "lat=", "lng=", "a-password-that-is-long", "x-csrf-token", "sp_csrf=", c.csrf ?? "no-token"])
      expect(log).not.toContain(leak);
  });
});
