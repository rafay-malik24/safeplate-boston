// Admin routes: role checks (A6) and the live demo of trg_inspection_after_insert (alerts for followers only,
// only on fail / closed). Dates stay before 2024-11-01 so the public tests' windows are unaffected.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { Client, errorOf, makeAdmin, makeApp, ok, testDb } from "../helpers.js";

let app: FastifyInstance;
const db = testDb();
let admin: Client;
beforeAll(async () => {
  app = await makeApp();
  admin = (await makeAdmin(app, db)).client;
});
afterAll(async () => {
  await app.close();
  await db.close();
});

const alertsOf = async (c: Client) => ok("alerts", await c.get("/me/alerts"));
const followers = async (licenseNo: string) => Number((await db.one<{ n: number }>("SELECT COUNT(*) AS n FROM FOLLOW WHERE license_no = ?", [licenseNo]))!.n);
const inspectionCount = async (licenseNo: string) => (await db.query("SELECT 1 FROM INSPECTION WHERE license_no = ?", [licenseNo])).length;

describe("role checks (A6)", () => {
  it("403 for a signed-in diner on every admin route; 401 signed out", async () => {
    const diner = new Client(app);
    await diner.register();
    const add = await diner.post("/admin/inspections", { licenseNo: "FS-1005", date: "2020-01-01", resultCode: "HE_Fail" });
    expect(add.statusCode).toBe(403);
    expect(errorOf(add).code).toBe("forbidden");
    expect((await diner.del("/admin/reviews/1")).statusCode).toBe(403);
    expect((await new Client(app).post("/admin/inspections", { licenseNo: "FS-1005", date: "2020-01-01", resultCode: "HE_Fail" })).statusCode).toBe(401);
  });
});

describe("POST /admin/inspections → alert trigger", () => {
  it("a fail alerts every follower of that place and nobody else", async () => {
    const f1 = new Client(app);
    const f2 = new Client(app);
    const other = new Client(app);
    await f1.register("Follower One");
    await f2.register("Follower Two");
    await other.register("Not Following");
    await f1.post("/me/follows", { licenseNo: "FS-1001" });
    await f2.post("/me/follows", { licenseNo: "FS-1001" });
    await other.post("/me/follows", { licenseNo: "FS-1006" });

    const res = ok(
      "adminInspection",
      await admin.post("/admin/inspections", {
        licenseNo: "FS-1001",
        date: "2020-02-03",
        resultCode: "HE_Fail",
        violations: [
          { code: "6-501.111", status: "Fail", comments: "Mouse droppings." },
          { code: "2-301.14", status: "pass" },
        ],
      }),
    );
    expect(res.alertsCreated).toBe(await followers("FS-1001")); // every follower (other test files may follow it too)
    expect(res.alertsCreated).toBeGreaterThanOrEqual(2);
    for (const c of [f1, f2]) {
      const a = await alertsOf(c);
      expect(a.unread).toBe(1);
      expect(a.items[0]).toMatchObject({ inspectionId: res.inspectionId, licenseNo: "FS-1001", inspectionDate: "2020-02-03", violationCount: 1, criticalCount: 1 });
    }
    expect((await alertsOf(other)).items).toEqual([]);

    const history = ok("inspections", await new Client(app).get("/establishments/FS-1001/inspections")).items;
    const added = history.find((i: { inspectionId: number }) => i.inspectionId === res.inspectionId);
    expect(added.violations.map((v: { code: string; status: string }) => `${v.code}:${v.status}`).sort()).toEqual(["2-301.14:Pass", "6-501.111:Fail"]);
  });

  it("a closure alerts too; a pass or an 'other' result alerts nobody", async () => {
    const f = new Client(app);
    await f.register();
    await f.post("/me/follows", { licenseNo: "FS-1009" });
    expect(ok("adminInspection", await admin.post("/admin/inspections", { licenseNo: "FS-1009", date: "2020-03-01", resultCode: "HE_Pass" })).alertsCreated).toBe(0);
    expect(ok("adminInspection", await admin.post("/admin/inspections", { licenseNo: "FS-1009", date: "2020-03-02", resultCode: "HE_Filed" })).alertsCreated).toBe(0);
    expect((await alertsOf(f)).items).toEqual([]);
    const closed = ok("adminInspection", await admin.post("/admin/inspections", { licenseNo: "FS-1009", date: "2020-03-03", resultCode: "HE_Closure" }));
    expect(closed.alertsCreated).toBe(await followers("FS-1009"));
    expect((await alertsOf(f)).items[0].result).toEqual({ code: "HE_Closure", label: "Closed by the City", category: "closed" });
  });

  it("maps the procedure's SIGNALs: unknown license 404, unknown result code 400", async () => {
    const unknownLicense = await admin.post("/admin/inspections", { licenseNo: "NOPE-0", date: "2020-04-01", resultCode: "HE_Fail" });
    expect(unknownLicense.statusCode).toBe(404);
    expect(errorOf(unknownLicense).code).toBe("not_found");
    const unknownCode = await admin.post("/admin/inspections", { licenseNo: "FS-1005", date: "2020-04-01", resultCode: "HE_Nope" });
    expect(unknownCode.statusCode).toBe(400);
    expect(errorOf(unknownCode).message).toMatch(/result code/i);
  });

  it("an unknown violation code rolls back the inspection and its alerts (400)", async () => {
    const f = new Client(app);
    await f.register();
    await f.post("/me/follows", { licenseNo: "FS-1007" });
    const before = await inspectionCount("FS-1007");
    const res = await admin.post("/admin/inspections", {
      licenseNo: "FS-1007",
      date: "2020-05-01",
      resultCode: "HE_Fail",
      violations: [{ code: "3-501.16" }, { code: "99-NOT-A-CODE" }],
    });
    expect(res.statusCode).toBe(400);
    expect(errorOf(res).message).toContain("99-NOT-A-CODE");
    expect(await inspectionCount("FS-1007")).toBe(before);
    expect((await alertsOf(f)).items).toEqual([]);
  });

  it("validates the body: real dates, Pass/Fail statuses, at most 50 violations", async () => {
    for (const body of [
      { licenseNo: "FS-1005", date: "2020-02-30", resultCode: "HE_Fail" },
      { licenseNo: "FS-1005", date: "03/01/2020", resultCode: "HE_Fail" },
      { licenseNo: "FS-1005", date: "2020-06-01", resultCode: "HE_Fail", violations: [{ code: "3-501.16", status: "Maybe" }] },
      { licenseNo: "FS-1005", date: "2020-06-01", resultCode: "HE_Fail", violations: Array.from({ length: 51 }, () => ({ code: "3-501.16" })) },
    ])
      expect((await admin.post("/admin/inspections", body)).statusCode).toBe(400);
  });

  it("clears the data cache so the new visit shows up", async () => {
    const pub = new Client(app);
    const before = ok("establishment", await pub.get("/establishments/FS-1003")).inspectionCount;
    const hoodBefore = ok("neighborhoodInsights", await pub.get("/insights/neighborhoods"));
    await admin.post("/admin/inspections", { licenseNo: "FS-1003", date: "2019-07-07", resultCode: "HE_Pass" });
    expect(ok("establishment", await pub.get("/establishments/FS-1003")).inspectionCount).toBe(before + 1);
    expect(ok("neighborhoodInsights", await pub.get("/insights/neighborhoods"))).toEqual(hoodBefore); // recomputed, same window
  });
});

describe("DELETE /admin/reviews/:id", () => {
  it("removes any review; 404 when it doesn't exist", async () => {
    const author = new Client(app);
    await author.register("Review Author");
    const review = ok("addReview", await author.post("/establishments/FS-1006/reviews", { rating: 1, body: "Spam spam spam." }));
    expect(ok("adminDeleteReview", await admin.del(`/admin/reviews/${review.reviewId}`))).toEqual({ ok: true });
    expect(ok("reviews", await author.get("/establishments/FS-1006/reviews")).items.some((r: { reviewId: number }) => r.reviewId === review.reviewId)).toBe(false);
    expect((await admin.del(`/admin/reviews/${review.reviewId}`)).statusCode).toBe(404);
  });
});
