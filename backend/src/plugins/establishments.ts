/**
 * Establishments: nearby (sp_nearby), search (sp_search), detail (sp_establishment_detail + sp_risk_distribution),
 * inspections (sp_establishment_history), reviews (plain statements in queries.ts).
 * Nearby and search take a point for that request only: never cached, stored or logged.
 */
import type { FastifyInstance } from "fastify";
import type { ResultCategory, RiskScope } from "@safeplate/shared";
import { bool, cardsFrom, isoDate, set, toInspections, toReview, toRiskScope, type HistoryRow, type ReviewRow, type ViolationRow } from "../db/map.js";
import { isMissingParent } from "../db/pool.js";
import { SQL } from "../db/queries.js";
import { badRequest, notFound } from "../errors.js";
import { addRoute } from "../route.js";
import { userOf } from "../session.js";

const NO_PLACE = "No place with that license number.";
const uniq = <T>(xs: T[]) => [...new Set(xs)];
/** CSV for a procedure's list parameter ("pass,fail"), or NULL; sp_search's VARCHAR sizes are the limit. */
function csv(values: (string | number)[], max: number): string | null {
  if (values.length === 0) return null;
  const s = values.join(",");
  if (s.length > max) throw badRequest("Too many filter values.");
  return s;
}

export async function establishmentExists(app: FastifyInstance, licenseNo: string) {
  return (await app.db.one(SQL.establishmentExists, [licenseNo])) !== null;
}

/** "How it compares": Boston and the place's neighborhood (slow procedures, cached). */
async function riskCompare(app: FastifyInstance, neighborhoodId: number | null): Promise<RiskScope[]> {
  const scopes = [app.cache.get("risk:city", async () => toRiskScope(await app.db.callProc("riskDistribution", [null])))];
  if (neighborhoodId != null)
    scopes.push(app.cache.get(`risk:hood:${neighborhoodId}`, async () => toRiskScope(await app.db.callProc("riskDistribution", [neighborhoodId]))));
  return Promise.all(scopes);
}

export default async function establishments(app: FastifyInstance) {
  addRoute(app, "nearby", async (req) => {
    const { lat, lng, radius, limit } = req.query;
    const sets = await app.db.callProc("nearby", [lat, lng, radius, limit]);
    const { list, rows } = cardsFrom(sets, 0);
    return { items: list.map((s, i) => ({ ...s, distanceM: Math.round(Number(rows[i]?.distance_m ?? 0)) })) };
  });

  addRoute(app, "search", async (req) => {
    const q = req.query;
    const results = uniq([...(q.results ?? []), ...(q.result ? [q.result] : [])]);
    const hoods = uniq([...(q.neighborhoods ?? []), ...(q.neighborhood ? [q.neighborhood] : [])]);
    const sets = await app.db.callProc("search", [
      q.q || null,
      csv(results, 100),
      csv(hoods, 400),
      csv(uniq(q.cuisines ?? []), 400),
      q.riskMin ?? null,
      q.riskMax ?? null,
      q.withinDays ?? null,
      q.violation ?? null,
      q.excludeViolation ?? null,
      q.lat ?? null,
      q.lng ?? null,
      q.sort,
      q.limit,
      q.offset,
    ]);
    const head = set<{ total: number; similar: number | boolean | null }>(sets, 0)[0];
    const total = Number(head?.total ?? 0);
    const { list } = cardsFrom(sets, 1);
    const within = set<Record<string, number | null>>(sets, 6)[0] ?? {};
    return {
      items: list,
      total,
      limit: q.limit,
      offset: q.offset,
      facets: {
        result: set<{ value: "pass" | "conditional" | "fail" | "closed" | "other"; count: number }>(sets, 3).map((r) => ({ value: r.value, count: Number(r.count) })),
        neighborhood: set<{ id: number; name: string; count: number }>(sets, 4).map((r) => ({ id: r.id, name: r.name, count: Number(r.count) })),
        cuisine: set<{ value: string; count: number }>(sets, 5).map((r) => ({ value: r.value, count: Number(r.count) })),
        withinDays: ([30, 90, 180, 365] as const).map((days) => ({ days, count: Number(within[`d${days}`] ?? 0) })),
      },
      similar: bool(head?.similar),
    };
  });

  // Suggestions while typing (sp_suggest). Like search, the point is used for this request only.
  addRoute(app, "suggest", async (req) => {
    const q = req.query;
    const sets = await app.db.callProc("suggest", [q.q, q.lat ?? null, q.lng ?? null, q.limit]);
    type PlaceRow = {
      license_no: string; business_name: string; neighborhood: string | null; distance_m: number | null;
      latest_code: string | null; latest_label: string | null; latest_category: ResultCategory | null; latest_at: string | null;
    };
    return {
      places: set<PlaceRow>(sets, 0).map((r) => ({
        licenseNo: r.license_no,
        businessName: r.business_name,
        neighborhood: r.neighborhood,
        latestResult: r.latest_code && r.latest_at
          ? { code: r.latest_code, label: r.latest_label ?? r.latest_code, category: r.latest_category ?? "other", date: isoDate(r.latest_at) }
          : null,
        distanceM: r.distance_m == null ? null : Math.round(Number(r.distance_m)),
      })),
      cuisines: set<{ label: string; cuisine_group: string; count: number }>(sets, 1).map((r) => ({ label: r.label, group: r.cuisine_group, count: Number(r.count) })),
      neighborhoods: set<{ id: number; name: string; count: number }>(sets, 2).map((r) => ({ id: r.id, name: r.name, count: Number(r.count) })),
    };
  });

  addRoute(app, "establishment", async (req) => {
    const sets = await app.db.callProc("establishmentDetail", [req.params.licenseNo]);
    const { list, rows } = cardsFrom(sets, 0);
    const summary = list[0];
    const card = rows[0];
    if (!summary || !card) throw notFound(NO_PLACE);
    const d = set<{
      license_category: string;
      category_description: string | null;
      license_status: string;
      chain_id: number | null;
      chain_name: string | null;
      chain_location_count: number;
      follower_count: number;
      review_count: number;
      review_average: number | null;
    }>(sets, 2)[0];
    const reviewCount = Number(d?.review_count ?? 0);
    const chainCount = Number(d?.chain_location_count ?? 0);
    return {
      ...summary,
      licenseCategory: d?.category_description ?? d?.license_category ?? null,
      licenseStatus: d?.license_status ?? null,
      chain: d?.chain_id != null && d.chain_name != null ? { id: d.chain_id, name: d.chain_name } : null,
      followerCount: Number(d?.follower_count ?? 0),
      reviewSummary: { count: reviewCount, average: reviewCount > 0 && d?.review_average != null ? Number(d.review_average) : null },
      chainLocationCount: d?.chain_id != null && chainCount > 0 ? chainCount : null,
      riskChange: null,
      riskCompare: await riskCompare(app, card.neighborhood_id),
    };
  });

  addRoute(app, "inspections", async (req) => {
    const { licenseNo } = req.params;
    const sets = await app.db.callProc("establishmentHistory", [licenseNo]);
    const inspections = set<HistoryRow>(sets, 0);
    if (inspections.length === 0 && !(await establishmentExists(app, licenseNo))) throw notFound(NO_PLACE);
    return { items: toInspections(inspections, set<ViolationRow>(sets, 1)) };
  });

  addRoute(
    app,
    "reviews",
    async (req) => {
      const { licenseNo } = req.params;
      const rows = await app.db.query<ReviewRow>(SQL.reviewsFor, [licenseNo]);
      if (rows.length === 0 && !(await establishmentExists(app, licenseNo))) throw notFound(NO_PLACE);
      const viewer = req.user?.userId ?? null;
      return { items: rows.map((r) => toReview(r, viewer)) };
    },
    { config: { session: true } },
  );

  addRoute(app, "addReview", async (req) => {
    const user = userOf(req);
    const { licenseNo } = req.params;
    try {
      await app.db.exec(SQL.upsertReview, [user.userId, licenseNo, req.body.rating, req.body.body]);
    } catch (err) {
      if (isMissingParent(err)) throw notFound(NO_PLACE);
      throw err;
    }
    const row = await app.db.one<ReviewRow>(SQL.myReview, [user.userId, licenseNo]);
    if (!row) throw notFound(NO_PLACE);
    app.cache.clear("rvi:");
    return toReview(row, user.userId);
  });
}
