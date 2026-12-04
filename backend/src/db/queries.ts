/**
 * Every SQL statement the API sends (ARCHITECTURE 4.5, SECURITY.md D1/D2). Values are always `?` placeholders
 * bound by pool.execute; no statement is ever built from user text. Procedure names are this fixed whitelist.
 * Data logic lives in db/schema (views, procedures, triggers); these are the plain statements for user data
 * (auth, sessions, follows, alerts, reviews, admin) and small lookups. User-owned rows are always filtered by
 * the session's user_id (object-level checks, SECURITY.md A7).
 */

/** Stored procedures (db/schema/05_procedures.sql). The header comment of each lists its result sets. */
export const CALL = {
  /** [cards] [recent] */
  nearby: "CALL sp_nearby(?, ?, ?, ?)",
  /** [total] [cards] [recent] [facet: result] [facet: neighborhood] [facet: cuisine] [facet: within days] */
  search: "CALL sp_search(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  suggest: "CALL sp_suggest(?, ?, ?, ?)",
  /** [cards] [recent] [detail] */
  establishmentDetail: "CALL sp_establishment_detail(?)",
  /** [inspections] [violations] */
  establishmentHistory: "CALL sp_establishment_history(?)",
  /** [scope: median, count] [points] */
  riskDistribution: "CALL sp_risk_distribution(?)",
  /** [chain] [cards] [recent] */
  chainComparison: "CALL sp_chain_comparison(?)",
  /** [follows] [cards] [recent] */
  follows: "CALL sp_follows(?)",
  /** [alerts] [unread] [cards] [recent] */
  alerts: "CALL sp_alerts(?)",
  /** [rows] */
  reviewsVsInspections: "CALL sp_reviews_vs_inspections(?)",
  /** [summary] [rows] [cards] [recent] */
  recovery: "CALL sp_recovery(?, ?, ?)",
  /** [headline] [months] [top violations] */
  cityInsights: "CALL sp_city_insights(?)",
  /** [neighborhoods] [months per neighborhood] [top 5 violations per neighborhood] */
  neighborhoodInsights: "CALL sp_neighborhood_insights()",
  /** [inspection_id, alerts_created] */
  adminAddInspection: "CALL sp_admin_add_inspection(?, ?, ?)",
} as const;

export type ProcName = keyof typeof CALL;

export const SQL = {
  ping: "SELECT 1 AS ok",

  // ---------- lookups (public, cached)
  neighborhoods:
    "SELECT neighborhood_id AS id, name, places, latitude, longitude, latest_license_no, latest_business_name, latest_code, " +
    "latest_label, latest_category, latest_at FROM v_neighborhood_summary ORDER BY name",
  violationCategories: "SELECT category_slug AS slug, label FROM VIOLATION_CATEGORY ORDER BY category_slug = 'other', label",
  violationTypes:
    "SELECT code, description, plain, severity, category FROM v_violation_type_usage ORDER BY citations DESC, code LIMIT 40",
  chains: "SELECT chain_id, chain_name, location_count FROM v_chain_locations WHERE location_count > 0 ORDER BY chain_name",
  latestLoad: "SELECT loaded_at, as_of_date FROM DATA_LOAD ORDER BY load_id DESC LIMIT 1",
  establishmentExists: "SELECT 1 AS found FROM ESTABLISHMENT WHERE license_no = ?",

  // ---------- users
  userByEmail: "SELECT user_id, name, email, role, password_hash FROM APP_USER WHERE email = ?",
  insertUser: "INSERT INTO APP_USER (name, email, password_hash) VALUES (?, ?, ?)",
  /** scripts/seed-admin: create the admin, or reset its name, password and role */
  upsertAdmin:
    "INSERT INTO APP_USER (name, email, password_hash, role) VALUES (?, ?, ?, 'admin') AS new " +
    "ON DUPLICATE KEY UPDATE name = new.name, password_hash = new.password_hash, role = 'admin'",
  /** DELETE /me: cascades to sessions, follows, alerts and reviews (ON DELETE CASCADE) */
  deleteUser: "DELETE FROM APP_USER WHERE user_id = ?",

  // ---------- sessions (UTC: the pool sets time_zone = '+00:00'). 30-day absolute, 7-day idle expiry.
  insertSession: "INSERT INTO USER_SESSION (token_hash, user_id, expires_at) VALUES (?, ?, NOW() + INTERVAL 30 DAY)",
  sessionUser:
    "SELECT s.user_id, u.name, u.email, u.role, s.last_seen_at < NOW() - INTERVAL 5 MINUTE AS stale " +
    "FROM USER_SESSION s JOIN APP_USER u ON u.user_id = s.user_id " +
    "WHERE s.token_hash = ? AND s.expires_at > NOW() AND s.last_seen_at > NOW() - INTERVAL 7 DAY",
  touchSession: "UPDATE USER_SESSION SET last_seen_at = NOW() WHERE token_hash = ?",
  deleteSession: "DELETE FROM USER_SESSION WHERE token_hash = ?",
  deleteUserSessions: "DELETE FROM USER_SESSION WHERE user_id = ?",
  sweepSessions: "DELETE FROM USER_SESSION WHERE expires_at <= NOW() OR last_seen_at <= NOW() - INTERVAL 7 DAY",

  // ---------- follows (sp_follows lists them)
  follow: "INSERT INTO FOLLOW (user_id, license_no) VALUES (?, ?) ON DUPLICATE KEY UPDATE user_id = user_id",
  followedAt: "SELECT followed_at FROM FOLLOW WHERE user_id = ? AND license_no = ?",
  unfollow: "DELETE FROM FOLLOW WHERE user_id = ? AND license_no = ?",

  // ---------- alerts (created by trg_inspection_after_insert; sp_alerts lists them)
  markAlertRead: "UPDATE ALERT SET is_read = TRUE WHERE alert_id = ? AND user_id = ?",

  // ---------- reviews (one per user per place: uq_review_user_establishment)
  reviewsFor:
    "SELECT r.review_id, r.user_id, u.name AS user_name, r.rating, r.body, r.created_at " +
    "FROM REVIEW r JOIN APP_USER u ON u.user_id = r.user_id " +
    "WHERE r.license_no = ? ORDER BY r.created_at DESC, r.review_id DESC LIMIT 200",
  upsertReview:
    "INSERT INTO REVIEW (user_id, license_no, rating, body) VALUES (?, ?, ?, ?) AS new " +
    "ON DUPLICATE KEY UPDATE rating = new.rating, body = new.body, created_at = CURRENT_TIMESTAMP",
  myReview:
    "SELECT r.review_id, r.user_id, u.name AS user_name, r.rating, r.body, r.created_at " +
    "FROM REVIEW r JOIN APP_USER u ON u.user_id = r.user_id WHERE r.user_id = ? AND r.license_no = ?",
  deleteReview: "DELETE FROM REVIEW WHERE review_id = ?",

  // ---------- admin (inside the sp_admin_add_inspection transaction)
  insertViolation: "INSERT INTO INSPECTION_VIOLATION (inspection_id, violation_code, status, comments) VALUES (?, ?, ?, ?)",
} as const;
