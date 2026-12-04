/** GET /health (pings the pool) and GET /meta (latest DATA_LOAD row + sp_city_insights(NULL) headline). */
import type { FastifyInstance } from "fastify";
import { isoDate, utc } from "../db/map.js";
import { SQL } from "../db/queries.js";
import { AppError } from "../errors.js";
import { addRoute } from "../route.js";
import { cityInsight } from "./insights.js";

export default async function health(app: FastifyInstance) {
  addRoute(app, "health", async () => ({ status: "ok", db: (await app.db.ping()) ? "up" : "down" }));

  addRoute(app, "meta", () =>
    app.cache.get("meta", async () => {
      const load = await app.db.one<{ loaded_at: string; as_of_date: string }>(SQL.latestLoad);
      if (!load) throw new AppError(503, "no_data", "No City data has been loaded yet.");
      const c = await cityInsight(app);
      return {
        lastLoadedAt: utc(load.loaded_at),
        asOf: isoDate(load.as_of_date),
        stats: {
          periodStart: c.periodStart,
          periodEnd: c.periodEnd,
          inspections: c.inspections,
          passRate: c.passRate,
          establishments: c.establishments,
          neighborhoods: c.neighborhoods,
        },
      };
    }),
  );
}
