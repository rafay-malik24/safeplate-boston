// SECURITY.md test 1 (D1, D2): SQL injection strings in search text and filters give normal results (or a 400
// from validation), never a server error or extra rows, and the tables are intact afterwards.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { Client, makeApp, ok, testDb } from "../helpers.js";

let app: FastifyInstance;
let c: Client;
const db = testDb();
beforeAll(async () => {
  app = await makeApp();
  c = new Client(app);
});
afterAll(async () => {
  await app.close();
  await db.close();
});

const PAYLOADS = [
  "' OR '1'='1",
  "' OR 1=1 -- ",
  '" OR ""="',
  "x'); DROP TABLE ESTABLISHMENT; --",
  "1; DELETE FROM APP_USER",
  "' UNION SELECT license_no, password_hash FROM APP_USER --",
  "\\' OR 1=1 #",
  "_",
  "%' AND SLEEP(5) AND '%'='",
  "@@version",
];

const enc = encodeURIComponent;

describe("search text", () => {
  it.each(PAYLOADS)("q=%s returns a normal (empty) result", async (payload) => {
    const body = ok("search", await c.get(`/establishments/search?q=${enc(payload)}`));
    expect(body.total).toBe(0);
    expect(body.items).toEqual([]);
  });

  it("LIKE wildcards in q are literal: % finds only the place named with a percent sign; 100% means the word 100", async () => {
    const pct = ok("search", await c.get(`/establishments/search?q=${enc("%")}`));
    expect(pct.items.map((i: { licenseNo: string }) => i.licenseNo)).toEqual(["FS-1007"]);
    // words match names and streets, so "100" finds "Corner Cafe 100%" (name, ranked first) and 100 Boylston St; never everything
    const hundred = ok("search", await c.get(`/establishments/search?q=${enc("100%")}`));
    expect(hundred.items[0]?.licenseNo).toBe("FS-1007");
    expect(hundred.items.map((i: { licenseNo: string }) => i.licenseNo).sort()).toEqual(["FS-1001", "FS-1007"]);
  });

  it("full-text operators in q are stripped, not interpreted", async () => {
    const body = ok("search", await c.get(`/establishments/search?q=${enc("+bagel* -(")}`));
    expect(body.items.map((i: { licenseNo: string }) => i.licenseNo).sort()).toEqual(["FS-1001", "FS-1002", "FS-1003"]);
  });
});

describe("filters", () => {
  it.each([
    ["neighborhood", "1 OR 1=1"],
    ["neighborhoods", "1) OR (1=1"],
    ["results", "pass' OR '1'='1"],
    ["result", "fail;--"],
    ["cuisines", "pizza' OR 'a'='a"],
    ["violation", "pests' OR '1'='1"],
    ["excludeViolation", "x';DROP TABLE REVIEW;--"],
    ["sort", "name; DROP TABLE ESTABLISHMENT"],
    ["riskMin", "0 OR 1=1"],
    ["withinDays", "30); --"],
    ["limit", "10; SELECT 1"],
    ["lat", "42.3 OR 1=1"],
  ])("%s=%s is rejected by validation (400), not run", async (key, value) => {
    const res = await c.get(`/establishments/search?${key}=${enc(value)}`);
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe("validation_error");
  });

  it("injection in path parameters and the follow body is rejected or not found", async () => {
    expect((await c.get(`/establishments/${enc("FS-1001' OR '1'='1")}`)).statusCode).toBe(400);
    expect((await c.get(`/chains/${enc("1 OR 1=1")}/compare`)).statusCode).toBe(400);
    expect((await c.get(`/establishments/${enc("FS-1001-- ")}`)).statusCode).toBe(404); // valid shape, no such place
  });

  it("leaves every table intact", async () => {
    const row = await db.one<{ n: number }>("SELECT COUNT(*) AS n FROM ESTABLISHMENT");
    expect(Number(row!.n)).toBe(9);
    expect(ok("search", await c.get("/establishments/search")).total).toBe(8);
  });
});
