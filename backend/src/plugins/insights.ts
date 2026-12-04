/**
 * Insights: recovery (sp_recovery), reviews vs inspections (sp_reviews_vs_inspections), neighborhoods
 * (sp_neighborhood_insights + sp_city_insights(NULL)). Public and data-wide, so cached; review writes clear
 * the "rvi:" entries.
 */
import type { FastifyInstance } from "fastify";
import type { CityInsight } from "@safeplate/shared";
import { cardsFrom, set, toCityInsight, toNeighborhoodInsights, toRecovery, toRecoverySummary, toReviewsVsInspections, type RecoveryRow } from "../db/map.js";
import type { Row } from "../db/pool.js";
import { addRoute } from "../route.js";

/** Boston-wide numbers for the 12 months before the as-of date (also feeds /meta). */
export const cityInsight = (app: FastifyInstance): Promise<CityInsight> =>
  app.cache.get("city", async () => toCityInsight(await app.db.callProc("cityInsights", [null])));

export default async function insights(app: FastifyInstance) {
  addRoute(app, "recovery", (req) => {
    const { kind, neighborhood, limit } = req.query;
    return app.cache.get(`recovery:${kind}:${neighborhood ?? "all"}:${limit}`, async () => {
      const sets = await app.db.callProc("recovery", [kind, neighborhood ?? null, limit]);
      const { byLicense } = cardsFrom(sets, 2);
      return {
        items: set<RecoveryRow>(sets, 1).map((r) => toRecovery(r, byLicense.get(r.license_no))),
        summary: toRecoverySummary(set<Row>(sets, 0)[0]),
      };
    });
  });

  addRoute(app, "reviewsVsInspections", (req) => {
    const { minReviews } = req.query;
    return app.cache.get(`rvi:${minReviews}`, async () => {
      const sets = await app.db.callProc("reviewsVsInspections", [minReviews]);
      return { items: set<Parameters<typeof toReviewsVsInspections>[0]>(sets, 0).map(toReviewsVsInspections) };
    });
  });

  addRoute(app, "neighborhoodInsights", () =>
    app.cache.get("insights:neighborhoods", async () => {
      const [hoods, city] = await Promise.all([app.db.callProc("neighborhoodInsights"), cityInsight(app)]);
      return { items: toNeighborhoodInsights(hoods), city };
    }),
  );
}
