// Follows, alerts, reviews, DELETE /me, and object-level access (SECURITY.md A7: user A vs user B).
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

/**
 * A failed inspection at `licenseNo` via the admin route (fires the alert trigger). Dates stay before 2024-11-01, outside
 * every window the public tests check (24-month risk, 12-month insights/recovery), so the order of test files doesn't matter.
 */
const failAt = async (licenseNo: string, date: string) =>
  ok("adminInspection", await admin.post("/admin/inspections", { licenseNo, date, resultCode: "HE_Fail", violations: [{ code: "3-501.16", status: "Fail" }] }));

describe("follows", () => {
  it("follow is idempotent and lists the place with its card", async () => {
    const c = new Client(app);
    await c.register();
    const first = ok("follow", await c.post("/me/follows", { licenseNo: "FS-1005" }));
    const again = ok("follow", await c.post("/me/follows", { licenseNo: "FS-1005" }));
    expect(again.followedAt).toBe(first.followedAt);
    expect(first.followedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    expect(first).toMatchObject({ licenseNo: "FS-1005", businessName: "Lucky Garden", neighborhood: "North End", establishment: { licenseNo: "FS-1005" } });
    await c.post("/me/follows", { licenseNo: "FS-1006" });
    const list = ok("follows", await c.get("/me/follows"));
    expect(list.items.map((f: { licenseNo: string }) => f.licenseNo).sort()).toEqual(["FS-1005", "FS-1006"]);
    expect(ok("establishment", await c.get("/establishments/FS-1005")).followerCount).toBeGreaterThanOrEqual(1);
  });

  it("404 for an unknown place; unfollow removes only the caller's follow", async () => {
    const c = new Client(app);
    await c.register();
    expect((await c.post("/me/follows", { licenseNo: "NOPE-0" })).statusCode).toBe(404);
    await c.post("/me/follows", { licenseNo: "FS-1003" });
    expect(ok("unfollow", await c.del("/me/follows/FS-1003"))).toEqual({ ok: true });
    expect(ok("follows", await c.get("/me/follows")).items).toEqual([]);
    expect(ok("unfollow", await c.del("/me/follows/FS-1003"))).toEqual({ ok: true }); // idempotent
  });
});

describe("alerts", () => {
  it("lists trigger-created alerts with the previous visit, and marks them read", async () => {
    const c = new Client(app);
    await c.register();
    await c.post("/me/follows", { licenseNo: "FS-1003" });
    const { inspectionId } = await failAt("FS-1003", "2024-01-10");
    const body = ok("alerts", await c.get("/me/alerts"));
    expect(body.unread).toBe(1);
    const [alert] = body.items;
    expect(alert).toMatchObject({
      inspectionId,
      licenseNo: "FS-1003",
      inspectionDate: "2024-01-10",
      result: { code: "HE_Fail", category: "fail" },
      isRead: false,
      violationCount: 1,
      criticalCount: 1,
      previousResult: { code: "HE_Fail", category: "fail", date: "2023-06-01" },
      establishment: { licenseNo: "FS-1003" },
    });
    expect(ok("readAlert", await c.post(`/me/alerts/${alert.alertId}/read`))).toEqual({ ok: true });
    expect(ok("readAlert", await c.post(`/me/alerts/${alert.alertId}/read`))).toEqual({ ok: true }); // already read
    const after = ok("alerts", await c.get("/me/alerts"));
    expect(after.unread).toBe(0);
    expect(after.items[0].isRead).toBe(true);
  });
});

describe("reviews", () => {
  it("one review per user per place: posting again replaces it; `mine` only for the signed-in author", async () => {
    const a = new Client(app);
    await a.register("Rita Reviewer");
    const first = ok("addReview", await a.post("/establishments/FS-1009/reviews", { rating: 4, body: "  Good soup.  " }));
    expect(first).toMatchObject({ userName: "Rita Reviewer", rating: 4, body: "Good soup.", mine: true });
    const second = ok("addReview", await a.post("/establishments/FS-1009/reviews", { rating: 2, body: "Went downhill." }));
    expect(second.reviewId).toBe(first.reviewId);

    const b = new Client(app);
    await b.register("Bo Other");
    await b.post("/establishments/FS-1009/reviews", { rating: 5, body: "<b>Great</b> place" });

    const asA = ok("reviews", await a.get("/establishments/FS-1009/reviews")).items;
    expect(asA).toHaveLength(2);
    expect(asA.find((r: { userName: string }) => r.userName === "Rita Reviewer")).toMatchObject({ rating: 2, body: "Went downhill.", mine: true });
    expect(asA.find((r: { userName: string }) => r.userName === "Bo Other")).toMatchObject({ mine: false, body: "<b>Great</b> place" });
    const anon = ok("reviews", await new Client(app).get("/establishments/FS-1009/reviews")).items;
    expect(anon.every((r: object) => !("mine" in r))).toBe(true);

    const detail = ok("establishment", await a.get("/establishments/FS-1009"));
    expect(detail.reviewSummary).toEqual({ count: 2, average: 3.5 });
    const rvi = ok("reviewsVsInspections", await a.get("/insights/reviews-vs-inspections?minReviews=2"));
    expect(rvi.items).toEqual([expect.objectContaining({ licenseNo: "FS-1009", reviewCount: 2, averageRating: 3.5 })]);
  });

  it("validates rating and body, requires a session, and 404s unknown places", async () => {
    const c = new Client(app);
    expect((await c.post("/establishments/FS-1009/reviews", { rating: 5, body: "x" })).statusCode).toBe(401);
    await c.register();
    for (const body of [{ rating: 0, body: "x" }, { rating: 6, body: "x" }, { rating: 3.5, body: "x" }, { rating: 3, body: "   " }, { rating: 3, body: "x".repeat(2001) }])
      expect((await c.post("/establishments/FS-1009/reviews", body)).statusCode).toBe(400);
    expect((await c.post("/establishments/NOPE-0/reviews", { rating: 3, body: "ok" })).statusCode).toBe(404);
  });
});

describe("object-level access: user A vs user B (A7)", () => {
  it("A can't read, mark or delete B's alerts, follows or reviews", async () => {
    const a = new Client(app);
    const b = new Client(app);
    const ua = await a.register("User A");
    await b.register("User B");

    await b.post("/me/follows", { licenseNo: "FS-1007" });
    await failAt("FS-1007", "2024-02-11");
    const bAlerts = ok("alerts", await b.get("/me/alerts"));
    const bAlert = bAlerts.items[0];
    expect(bAlert.licenseNo).toBe("FS-1007");
    await b.post("/establishments/FS-1007/reviews", { rating: 5, body: "B's review" });

    // reads: A sees none of B's data
    expect(ok("alerts", await a.get("/me/alerts")).items).toEqual([]);
    expect(ok("follows", await a.get("/me/follows")).items).toEqual([]);

    // mark: B's alert id through A's session is not found, and stays unread
    const mark = await a.post(`/me/alerts/${bAlert.alertId}/read`);
    expect(mark.statusCode).toBe(404);
    expect(errorOf(mark).code).toBe("not_found");
    expect(ok("alerts", await b.get("/me/alerts")).items[0].isRead).toBe(false);

    // delete: A's unfollow can only touch A's own row
    await a.del("/me/follows/FS-1007");
    expect(ok("follows", await b.get("/me/follows")).items.map((f: { licenseNo: string }) => f.licenseNo)).toEqual(["FS-1007"]);

    // reviews: A posting on the same place creates A's own review; B's is untouched; A can't use the admin delete
    await a.post("/establishments/FS-1007/reviews", { rating: 1, body: "A's review" });
    const reviews = ok("reviews", await b.get("/establishments/FS-1007/reviews")).items;
    const bReview = reviews.find((r: { mine: boolean }) => r.mine);
    expect(bReview).toMatchObject({ body: "B's review", rating: 5 });
    expect((await a.del(`/admin/reviews/${bReview.reviewId}`)).statusCode).toBe(403);
    expect(ok("reviews", await b.get("/establishments/FS-1007/reviews")).items).toHaveLength(2);

    // ids are only ever matched together with the session's user_id
    const aRows = await db.query("SELECT 1 FROM ALERT WHERE user_id = ?", [ua.userId]);
    expect(aRows).toEqual([]);
  });
});

describe("DELETE /me", () => {
  it("cascades to sessions, follows, alerts and reviews, and signs out", async () => {
    const c = new Client(app);
    const u = await c.register();
    await c.post("/me/follows", { licenseNo: "FS-1004" });
    await c.post("/establishments/FS-1004/reviews", { rating: 3, body: "Fine." });
    await failAt("FS-1004", "2024-03-12");
    for (const t of ["USER_SESSION", "FOLLOW", "ALERT", "REVIEW"])
      expect((await db.query(`SELECT 1 FROM ${t} WHERE user_id = ?`, [u.userId])).length, t).toBeGreaterThan(0);

    const res = await c.del("/me");
    expect(ok("deleteMe", res)).toEqual({ ok: true });
    expect(String(res.headers["set-cookie"])).toMatch(/sp_session=;/);
    for (const t of ["APP_USER", "USER_SESSION", "FOLLOW", "ALERT", "REVIEW"])
      expect(await db.query(`SELECT 1 FROM ${t} WHERE user_id = ?`, [u.userId]), t).toEqual([]);
    expect((await c.get("/auth/me")).statusCode).toBe(401);
  });
});
