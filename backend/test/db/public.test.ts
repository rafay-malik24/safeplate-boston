// Every public route against the fixture, each response checked against its shared/ schema.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { Client, errorOf, makeApp, ok } from "../helpers.js";

let app: FastifyInstance;
let c: Client;
let hood: Record<string, number>;
beforeAll(async () => {
  app = await makeApp();
  c = new Client(app);
  hood = Object.fromEntries(ok("neighborhoods", await c.get("/neighborhoods")).items.map((n: { id: number; name: string }) => [n.name, n.id]));
});
afterAll(() => app.close());

const licenses = (body: { items: { licenseNo: string }[] }) => body.items.map((i) => i.licenseNo);

describe("health and meta", () => {
  it("GET /health reports the database up", async () => {
    expect(ok("health", await c.get("/health"))).toEqual({ status: "ok", db: "up" });
  });

  it("GET /meta: latest DATA_LOAD (UTC) + Boston headline for the 12 months before the as-of date", async () => {
    const m = ok("meta", await c.get("/meta"));
    expect(m.lastLoadedAt).toBe("2026-11-02T06:00:00Z");
    expect(m.asOf).toBe("2026-11-01");
    expect(m.stats).toMatchObject({ periodStart: "2025-11-02", periodEnd: "2026-11-01", establishments: 8, neighborhoods: 3 });
    expect(m.stats.inspections).toBe(11); // decisive visits 2025-11-02 .. 2026-11-01: 7 passes, 4 fails
    expect(m.stats.passRate).toBeCloseTo(7 / 11, 3);
  });
});

describe("GET /establishments/nearby", () => {
  it("returns active places within the radius, nearest first, with distances", async () => {
    const body = ok("nearby", await c.get("/establishments/nearby?lat=42.3502&lng=-71.0804&radius=500"));
    expect(licenses(body)).toEqual(["FS-1001", "FS-1004"]); // FS-1008 is inactive
    expect(body.items[0].distanceM).toBeLessThan(body.items[1].distanceM);
    expect(body.items[0].distanceM).toBeGreaterThan(0);
    const first = body.items[0];
    expect(first.photoUrl).toBeNull();
    expect(first.cuisine).toBe("Bagels");
    expect(first.recentResults.length).toBeLessThanOrEqual(5);
  });

  it("applies limit and validates the point", async () => {
    expect(ok("nearby", await c.get("/establishments/nearby?lat=42.35&lng=-71.07&radius=5000&limit=3")).items).toHaveLength(3);
    const outside = await c.get("/establishments/nearby?lat=40.7&lng=-74.0");
    expect(outside.statusCode).toBe(400);
    expect(errorOf(outside).code).toBe("validation_error");
    expect((await c.get("/establishments/nearby?lat=42.35")).statusCode).toBe(400);
  });
});

describe("GET /establishments/search", () => {
  it("lists active places with total, paging and facets", async () => {
    const body = ok("search", await c.get("/establishments/search?sort=name&limit=3"));
    expect(body.total).toBe(8);
    expect(body.items).toHaveLength(3);
    expect(body.limit).toBe(3);
    expect(body.offset).toBe(0);
    expect(licenses(body)).not.toContain("FS-1008");
    const page2 = ok("search", await c.get("/establishments/search?sort=name&limit=3&offset=3"));
    expect(licenses(page2).some((l) => licenses(body).includes(l))).toBe(false);
    expect(body.facets.withinDays.map((w: { days: number }) => w.days)).toEqual([30, 90, 180, 365]);
    expect(body.facets.neighborhood.find((n: { name: string }) => n.name === "South End").count).toBe(3);
  });

  it("matches names by text", async () => {
    expect(licenses(ok("search", await c.get("/establishments/search?q=bagel"))).sort()).toEqual(["FS-1001", "FS-1002", "FS-1003"]);
    expect(licenses(ok("search", await c.get("/establishments/search?q=pho")))).toEqual(["FS-1004"]);
    expect(licenses(ok("search", await c.get("/establishments/search?q=Sal's")))).toEqual(["FS-1006"]);
  });

  it("merges result + results and neighborhood + neighborhoods", async () => {
    const fails = ok("search", await c.get("/establishments/search?result=fail"));
    expect(licenses(fails)).toEqual(["FS-1004"]);
    const both = ok("search", await c.get("/establishments/search?result=fail&results=pass&sort=name"));
    expect(both.total).toBe(8);
    const hoods = ok("search", await c.get(`/establishments/search?neighborhood=${hood["Back Bay"]}&neighborhoods=${hood["North End"]}`));
    expect(licenses(hoods).sort()).toEqual(["FS-1001", "FS-1003", "FS-1004", "FS-1005", "FS-1009"]);
  });

  it("filters by cuisine, risk range, recency and violation category", async () => {
    expect(licenses(ok("search", await c.get("/establishments/search?cuisines=pizza,cafe"))).sort()).toEqual(["FS-1006", "FS-1007"]);
    const risky = ok("search", await c.get("/establishments/search?riskMin=50&sort=risk"));
    for (const i of risky.items) expect(i.riskScore).toBeGreaterThanOrEqual(50);
    expect(risky.total).toBeGreaterThan(0);
    const recent = ok("search", await c.get("/establishments/search?withinDays=60"));
    expect(licenses(recent).sort()).toEqual(["FS-1003", "FS-1005"]);
    expect(licenses(ok("search", await c.get("/establishments/search?violation=pests")))).toEqual(["FS-1002"]);
    const noPests = ok("search", await c.get("/establishments/search?excludeViolation=pests"));
    expect(noPests.total).toBe(7);
    expect(licenses(noPests)).not.toContain("FS-1002");
  });

  it("sorts nearest first with a point, without returning distances", async () => {
    const body = ok("search", await c.get("/establishments/search?lat=42.3651&lng=-71.0551"));
    expect(body.items[0].licenseNo).toBe("FS-1003");
    expect(body.items[0]).not.toHaveProperty("distanceM");
  });

  it("rejects bad filter values", async () => {
    for (const q of ["sort=price", "results=pass,maybe", "limit=51", "offset=-1", "riskMin=101", "violation=Pests!"]) {
      const res = await c.get(`/establishments/search?${q}`);
      expect(res.statusCode, q).toBe(400);
    }
  });
});

describe("GET /establishments/:licenseNo", () => {
  it("returns the card, detail and both risk comparisons", async () => {
    const d = ok("establishment", await c.get("/establishments/FS-1002"));
    expect(d).toMatchObject({
      licenseNo: "FS-1002",
      neighborhood: "South End",
      licenseCategory: "Eating & Drinking w/ Take Out",
      licenseStatus: "Active",
      chain: { name: "Harbor Bagel Co" },
      chainLocationCount: 3,
      riskChange: null,
      reviewSummary: { count: 0, average: null },
      latestResult: { code: "HE_Pass", category: "pass", date: "2026-03-20", violationCount: 0 },
      inspectionCount: 4,
    });
    expect(d.recentResults.map((r: { date: string }) => r.date)).toEqual(["2026-03-20", "2026-02-25", "2026-02-10", "2025-01-15"]);
    const [city, local] = d.riskCompare;
    expect(city).toMatchObject({ scope: "city", label: "Boston" });
    expect(city.points).toBeUndefined();
    expect(local).toMatchObject({ scope: "neighborhood", label: "South End", count: 3 });
    expect(local.points.map((p: { licenseNo: string }) => p.licenseNo).sort()).toEqual(["FS-1002", "FS-1006", "FS-1007"]);
  });

  it("has no chain count without a chain, and no latest result before a decisive visit", async () => {
    const d = ok("establishment", await c.get("/establishments/FS-1006"));
    expect(d.chain).toBeNull();
    expect(d.chainLocationCount).toBeNull();
    expect(d.latestResult).toMatchObject({ violationCount: 1, criticalCount: 0 });
  });

  it("404 for an unknown license, 400 for a malformed one", async () => {
    const res = await c.get("/establishments/NOPE-0");
    expect(res.statusCode).toBe(404);
    expect(errorOf(res).code).toBe("not_found");
    expect((await c.get("/establishments/bad%20license")).statusCode).toBe(400);
  });
});

describe("GET /establishments/:licenseNo/inspections", () => {
  it("groups violations under their inspection with the plain-language line, newest first", async () => {
    const body = ok("inspections", await c.get("/establishments/FS-1002/inspections"));
    expect(body.items.map((i: { date: string }) => i.date)).toEqual(["2026-03-20", "2026-02-25", "2026-02-10", "2025-01-15"]);
    const fail = body.items[2];
    expect(fail.result).toEqual({ code: "HE_Fail", label: "Failed", category: "fail" });
    expect(fail.violations.map((v: { code: string }) => v.code).sort()).toEqual(["3-305.11", "6-501.111"]);
    const pests = fail.violations.find((v: { code: string }) => v.code === "6-501.111");
    expect(pests).toMatchObject({ severity: 3, category: "pests", status: "Fail", plain: "Signs of pests were found.", comments: "Droppings near dry storage." });
    expect(body.items[3].violations).toEqual([]);
  });

  it("includes 'other' visits and 404s for unknown places", async () => {
    const body = ok("inspections", await c.get("/establishments/FS-1001/inspections"));
    expect(body.items[0].result.category).toBe("other");
    expect((await c.get("/establishments/NOPE-0/inspections")).statusCode).toBe(404);
  });
});

describe("GET /establishments/:licenseNo/reviews", () => {
  it("is public and empty for a place without reviews; 404 for unknown places", async () => {
    expect(ok("reviews", await c.get("/establishments/FS-1003/reviews")).items).toEqual([]);
    expect((await c.get("/establishments/NOPE-0/reviews")).statusCode).toBe(404);
  });
});

describe("chains and lookups", () => {
  it("GET /chains lists chains with active locations", async () => {
    const body = ok("chains", await c.get("/chains"));
    expect(body.items).toEqual([{ chainId: expect.any(Number), chainName: "Harbor Bagel Co", locationCount: 3 }]);
  });

  it("GET /chains/:id/compare lists every active location as a card", async () => {
    const [chain] = ok("chains", await c.get("/chains")).items;
    const body = ok("chainCompare", await c.get(`/chains/${chain.chainId}/compare`));
    expect(body.chain.chainName).toBe("Harbor Bagel Co");
    expect(licenses({ items: body.locations }).sort()).toEqual(["FS-1001", "FS-1002", "FS-1003"]);
    expect((await c.get("/chains/9999/compare")).statusCode).toBe(404);
    expect((await c.get("/chains/abc/compare")).statusCode).toBe(400);
  });

  it("GET /neighborhoods and /violation-categories", async () => {
    expect(ok("neighborhoods", await c.get("/neighborhoods")).items).toHaveLength(22);
    const cats = ok("violationCategories", await c.get("/violation-categories")).items;
    expect(cats.map((x: { slug: string }) => x.slug)).toContain("pests");
    expect(cats.at(-1).slug).toBe("other");
  });
});

describe("insights", () => {
  it("recovery 'all': every fail in the 12 months, with the place's card and a summary", async () => {
    const body = ok("recovery", await c.get("/insights/recovery"));
    expect(body.items.map((r: { licenseNo: string; failDate: string }) => `${r.licenseNo}@${r.failDate}`)).toEqual([
      "FS-1004@2026-07-07",
      "FS-1002@2026-02-25",
      "FS-1002@2026-02-10",
      "FS-1005@2025-11-20",
    ]);
    const repeat = body.items[2];
    expect(repeat).toMatchObject({ isRepeatFailure: true, nextPassDate: "2026-03-20", daysToRecover: 38 });
    expect(repeat.establishment.licenseNo).toBe("FS-1002");
    expect(body.summary).toMatchObject({ failedInspections: 4, repeatPlaces: 1 });
    expect(body.summary.recoveredShare).toBeCloseTo(0.75, 5);
    expect(body.summary.medianDaysToRecover).toBe(23);
  });

  it("recovery 'improved' and 'repeat', and by neighborhood", async () => {
    const improved = ok("recovery", await c.get("/insights/recovery?kind=improved"));
    expect(improved.items.map((r: { licenseNo: string }) => r.licenseNo)).toEqual(["FS-1002", "FS-1005"]);
    const repeat = ok("recovery", await c.get("/insights/recovery?kind=repeat"));
    expect(repeat.items.map((r: { licenseNo: string }) => r.licenseNo)).toEqual(["FS-1002"]);
    const backBay = ok("recovery", await c.get(`/insights/recovery?neighborhood=${hood["Back Bay"]}`));
    expect(backBay.items.map((r: { licenseNo: string }) => r.licenseNo)).toEqual(["FS-1004"]);
    expect((await c.get("/insights/recovery?kind=worst")).statusCode).toBe(400);
  });

  it("reviews vs inspections (empty without reviews)", async () => {
    expect(ok("reviewsVsInspections", await c.get("/insights/reviews-vs-inspections?minReviews=50")).items).toEqual([]);
  });

  it("neighborhood insights: every neighborhood with months and top violations, plus Boston", async () => {
    const body = ok("neighborhoodInsights", await c.get("/insights/neighborhoods"));
    expect(body.items).toHaveLength(22);
    const south = body.items.find((n: { neighborhood: { name: string } }) => n.neighborhood.name === "South End");
    expect(south).toMatchObject({ establishments: 3, inspections: 4, passed: 2, failed: 2, failRate: 0.5 });
    expect(south.months.length).toBeGreaterThan(0);
    expect(south.topViolations[0]).toMatchObject({ code: "6-501.111", citations: 2, plain: "Signs of pests were found." });
    expect(body.city).toMatchObject({ establishments: 8, neighborhoods: 3, inspections: 11, passed: 7, failed: 4, conditional: 0 });
    expect(body.city.months.every((m: { month: string }) => /^\d{4}-\d{2}$/.test(m.month))).toBe(true);
  });
});

describe("unknown API paths", () => {
  it("answer 404 in the error envelope", async () => {
    const res = await c.get("/does-not-exist");
    expect(res.statusCode).toBe(404);
    expect(errorOf(res)).toEqual({ code: "not_found", message: "Not found." });
  });
});
