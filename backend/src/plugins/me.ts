/**
 * The signed-in user's own data: follows (sp_follows), alerts (sp_alerts), DELETE /me. Every statement is
 * scoped to the session's user_id (SECURITY.md A7); ids from the URL are only ever matched together with it.
 */
import type { FastifyInstance } from "fastify";
import { cardsFrom, set, toAlert, toFollow, type AlertRow } from "../db/map.js";
import { isMissingParent } from "../db/pool.js";
import { SQL } from "../db/queries.js";
import { notFound } from "../errors.js";
import { addRoute } from "../route.js";
import { endSession, userOf } from "../session.js";

export default async function me(app: FastifyInstance) {
  const { db } = app;

  addRoute(app, "follows", async (req) => {
    const sets = await db.callProc("follows", [userOf(req).userId]);
    const { byLicense } = cardsFrom(sets, 1);
    const items = set<{ license_no: string; followed_at: string }>(sets, 0).flatMap((f) => {
      const s = byLicense.get(f.license_no);
      return s ? [toFollow(f, s)] : [];
    });
    return { items };
  });

  addRoute(app, "follow", async (req) => {
    const { userId } = userOf(req);
    const { licenseNo } = req.body;
    try {
      await db.exec(SQL.follow, [userId, licenseNo]);
    } catch (err) {
      if (isMissingParent(err)) throw notFound("No place with that license number.");
      throw err;
    }
    const row = await db.one<{ followed_at: string }>(SQL.followedAt, [userId, licenseNo]);
    const s = cardsFrom(await db.callProc("establishmentDetail", [licenseNo]), 0).list[0];
    if (!row || !s) throw notFound("No place with that license number.");
    return toFollow({ license_no: licenseNo, followed_at: row.followed_at }, s);
  });

  addRoute(app, "unfollow", async (req) => {
    await db.exec(SQL.unfollow, [userOf(req).userId, req.params.licenseNo]);
    return { ok: true as const };
  });

  addRoute(app, "alerts", async (req) => {
    const sets = await db.callProc("alerts", [userOf(req).userId]);
    const { byLicense } = cardsFrom(sets, 2);
    return {
      items: set<AlertRow>(sets, 0).map((a) => toAlert(a, byLicense.get(a.license_no))),
      unread: Number(set<{ unread: number }>(sets, 1)[0]?.unread ?? 0),
    };
  });

  addRoute(app, "readAlert", async (req) => {
    const { affectedRows } = await db.exec(SQL.markAlertRead, [req.params.id, userOf(req).userId]);
    if (affectedRows === 0) throw notFound("No alert with that id.");
    return { ok: true as const };
  });

  addRoute(app, "deleteMe", async (req, reply) => {
    const { userId } = userOf(req);
    await db.exec(SQL.deleteUser, [userId]); // cascades: sessions, follows, alerts, reviews
    await endSession(req, reply, db, app.env);
    app.cache.clear("rvi:");
    return { ok: true as const };
  });
}
