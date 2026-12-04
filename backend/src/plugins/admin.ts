/**
 * Admin (role 'admin' only). POST /admin/inspections is the live demo of trg_inspection_after_insert: one
 * transaction calls sp_admin_add_inspection (the trigger alerts followers on a fail or closure), then inserts
 * the violations; an unknown violation code rolls everything back (alerts included). Clears the data cache.
 */
import type { FastifyInstance } from "fastify";
import { set } from "../db/map.js";
import { isMissingParent } from "../db/pool.js";
import { SQL } from "../db/queries.js";
import { badRequest, notFound } from "../errors.js";
import { addRoute } from "../route.js";

const STATUS: Record<string, "Pass" | "Fail"> = { pass: "Pass", fail: "Fail" };

function realDate(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
}

export default async function admin(app: FastifyInstance) {
  addRoute(
    app,
    "adminInspection",
    async (req) => {
      const { licenseNo, date, resultCode, violations } = req.body;
      if (!realDate(date)) throw badRequest("date: not a real calendar date.");
      const rows = violations.map((v) => {
        const status = v.status === undefined ? null : STATUS[v.status.trim().toLowerCase()];
        if (status === undefined) throw badRequest(`Violation status must be Pass or Fail.`);
        return { code: v.code, status, comments: v.comments ?? null };
      });
      const out = await app.db.transaction(async (tx) => {
        const sets = await tx.callProc("adminAddInspection", [licenseNo, date, resultCode]);
        const head = set<{ inspection_id: number; alerts_created: number }>(sets, 0)[0];
        if (!head) throw new Error("sp_admin_add_inspection returned no row");
        for (const v of rows) {
          try {
            await tx.exec(SQL.insertViolation, [head.inspection_id, v.code, v.status, v.comments]);
          } catch (err) {
            if (isMissingParent(err)) throw badRequest(`Unknown violation code: ${v.code}`);
            throw err;
          }
        }
        return { inspectionId: Number(head.inspection_id), alertsCreated: Number(head.alerts_created) };
      });
      app.cache.clear();
      return out;
    },
    { bodyLimit: 256 * 1024 },
  );

  addRoute(app, "adminDeleteReview", async (req) => {
    const { affectedRows } = await app.db.exec(SQL.deleteReview, [req.params.id]);
    if (affectedRows === 0) throw notFound("No review with that id.");
    app.cache.clear("rvi:");
    return { ok: true as const };
  });
}
