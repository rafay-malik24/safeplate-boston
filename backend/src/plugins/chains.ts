/**
 * Chains (v_chain_locations, sp_chain_comparison) and the two lookups (NEIGHBORHOOD, VIOLATION_CATEGORY).
 * All public and data-wide, so cached.
 */
import type { FastifyInstance } from "fastify";
import { cardsFrom, set } from "../db/map.js";
import { SQL } from "../db/queries.js";
import { notFound } from "../errors.js";
import { addRoute } from "../route.js";

interface ChainRow {
  chain_id: number;
  chain_name: string;
  location_count: number;
}
const toChain = (r: ChainRow) => ({ chainId: r.chain_id, chainName: r.chain_name, locationCount: Number(r.location_count) });

export default async function chains(app: FastifyInstance) {
  addRoute(app, "chains", () =>
    app.cache.get("chains", async () => ({ items: (await app.db.query<ChainRow>(SQL.chains)).map(toChain) })),
  );

  addRoute(app, "chainCompare", async (req) => {
    const { id } = req.params;
    const out = await app.cache.get(`chain:${id}`, async () => {
      const sets = await app.db.callProc("chainComparison", [id]);
      const chain = set<ChainRow>(sets, 0)[0];
      return chain ? { chain: toChain(chain), locations: cardsFrom(sets, 1).list } : null;
    });
    if (!out) throw notFound("No chain with that id.");
    return out;
  });

  addRoute(app, "neighborhoods", () =>
    app.cache.get("neighborhoods", async () => ({ items: await app.db.query<{ id: number; name: string }>(SQL.neighborhoods) })),
  );

  addRoute(app, "violationCategories", () =>
    app.cache.get("violation-categories", async () => ({
      items: await app.db.query<{ slug: string; label: string }>(SQL.violationCategories),
    })),
  );
  addRoute(app, "violationTypes", () =>
    app.cache.get("violation-types", async () => ({
      items: await app.db.query<{ code: string; description: string; plain: string | null; severity: 1 | 2 | 3; category: string }>(
        SQL.violationTypes,
      ),
    })),
  );
}
