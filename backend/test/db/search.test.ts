// Smarter search (sp_search tiers) and suggestions (sp_suggest), against the fixture in test/fixture.sql.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import type { SuggestResponse } from "@safeplate/shared";
import { Client, makeApp, ok } from "../helpers.js";

let app: FastifyInstance;
let c: Client;
beforeAll(async () => {
  app = await makeApp();
  c = new Client(app);
});
afterAll(async () => {
  await app.close();
});

const enc = encodeURIComponent;
const ids = (body: { items: { licenseNo: string }[] }) => body.items.map((i) => i.licenseNo).sort();
const search = async (q: string) => ok("search", await c.get(`/establishments/search?q=${enc(q)}`));

describe("search text", () => {
  it("filler words and symbols don't block a match: 'harbor and bagel', 'harbor & bagel' find Harbor Bagel Co", async () => {
    for (const q of ["harbor and bagel", "harbor & bagel", "the harbor bagel"]) {
      const body = await search(q);
      expect(ids(body)).toEqual(["FS-1001", "FS-1002", "FS-1003"]);
      expect(body.similar).toBe(false);
    }
  });

  it("apostrophes are ignored: 'sals' finds Sal's Pizzeria", async () => {
    expect(ids(await search("sals"))).toEqual(["FS-1006"]);
  });

  it("words can match the cuisine and the neighborhood: 'pizza south end'", async () => {
    expect(ids(await search("pizza south end"))).toEqual(["FS-1006"]);
  });

  it("close spellings come back flagged similar: 'harbr bagle' finds the Harbor Bagel places", async () => {
    const body = await search("harbr bagle");
    expect(body.similar).toBe(true);
    expect(ids(body)).toEqual(["FS-1001", "FS-1002", "FS-1003"]);
  });

  it("a query that only partly matches shows similar names, best first", async () => {
    const body = await search("lucky dragon garden");
    expect(body.similar).toBe(true);
    expect(body.items[0]?.licenseNo).toBe("FS-1005");
  });

  it("nonsense finds nothing", async () => {
    const body = await search("zzzz qqqq");
    expect(body.total).toBe(0);
  });
});

describe("suggestions", () => {
  it("places whose name starts with the typed words, names starting with q first", async () => {
    const body: SuggestResponse = ok("suggest", await c.get(`/establishments/suggest?q=${enc("harb")}`));
    expect(body.places.map((p) => p.businessName)).toEqual(["Harbor Bagel Co", "Harbor Bagel Co", "Harbor Bagel Co"]);
    expect(body.places.every((p) => p.latestResult === null || typeof p.latestResult.date === "string")).toBe(true);
  });

  it("cuisines and neighborhoods by word start: 'piz' -> Pizza, 'end' -> North End / South End", async () => {
    const piz: SuggestResponse = ok("suggest", await c.get(`/establishments/suggest?q=piz`));
    expect(piz.cuisines.map((x) => x.label)).toContain("Pizza");
    const end: SuggestResponse = ok("suggest", await c.get(`/establishments/suggest?q=end`));
    expect(end.neighborhoods.map((n) => n.name).sort()).toEqual(["North End", "South End"]);
  });

  it("with a point, places carry a distance; without one, distance is null", async () => {
    const near: SuggestResponse = ok("suggest", await c.get(`/establishments/suggest?q=harb&lat=42.35&lng=-71.08`));
    expect(near.places[0]?.distanceM).not.toBeNull();
    const far: SuggestResponse = ok("suggest", await c.get(`/establishments/suggest?q=harb`));
    expect(far.places[0]?.distanceM).toBeNull();
  });

  it("an empty q is a 400, and injection text is just text", async () => {
    expect((await c.get(`/establishments/suggest?q=`)).statusCode).toBe(400);
    const body: SuggestResponse = ok("suggest", await c.get(`/establishments/suggest?q=${enc("' OR 1=1 --")}`));
    expect(body.places).toEqual([]);
  });
});
