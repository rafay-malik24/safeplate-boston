# SafePlate Boston: Architecture

Status: database, ETL, API and app built and wired (2026-12-03); PWA/Lighthouse polish next. Each phase fills in its part and
records decisions in docs/decisions/architecture/ (ADR-xxx).

Fixed by the course/team: MySQL 8, TypeScript on Node LTS for the API and frontend, React,
Python + pandas for the ETL only. **Course constraint:** the SQL is graded, so every piece of
database logic (tables, constraints, indexes, views, procedures, triggers) is handwritten SQL in
db/. No ORM, no query builder that hides SQL, no generated schema. TypeScript never recomputes
what a view or procedure computes.

## 4.1 Overview

```
Browser (React SPA, PWA) ──/api/v1 JSON──▶ Fastify API ──mysql2 pool (safeplate_app)──▶ MySQL 8
                                                            ▲
Analyze Boston CSVs ──▶ Python/pandas ETL (safeplate_migrator) ┘
```
- Dev: Vite (5173) proxies /api to Fastify (3000). Prod: Fastify also serves frontend/dist, so
  everything is same-origin and CORS stays off.

### Technology choices (one line each)
| Area | Choice | Why |
|---|---|---|
| Runtime | Node 24 LTS (`.nvmrc`) | Installed LTS line; native TS type-stripping, fetch, test-friendly. |
| API framework | Fastify 5 | Fast, first-class TypeScript, plugin encapsulation per area, built-in pino. ADR-001 |
| Validation | zod 4 + fastify-type-provider-zod | One schema validates the request and types the frontend. ADR-003 |
| DB driver | mysql2/promise | Pool + real prepared statements (`execute`), MySQL 8 auth, typed rows. |
| SQL | Handwritten files in db/ + one queries.ts | Graded SQL stays visible and reviewable. ADR-002 |
| Passwords | `bcrypt` (cost 12) | Proven adaptive hash; course-recognizable; 72-byte limit handled explicitly. |
| Sessions | Own USER_SESSION table + @fastify/cookie | Server-side revocation, hashed tokens, SQL we write ourselves. |
| CSRF | @fastify/csrf-protection + Origin check | Token per session plus Origin allowlist, on top of SameSite=Lax. |
| Headers / abuse | @fastify/helmet, @fastify/rate-limit | Maintained Fastify plugins for CSP/HSTS and per-IP limits. |
| Static (prod) | @fastify/static | Serves frontend/dist same-origin. |
| API tests | Vitest + fastify.inject | No network, fast, runs against a separate test DB. |
| Frontend build | Vite + React 19 + TypeScript | Fast HMR, code splitting, first-class TS. |
| Routing | React Router 7 | Standard, lazy routes, data-free SPA mode. |
| Server state | TanStack Query 5 | Caching, retries, loading/error states without hand-rolled stores. |
| Styling | Tailwind 4 + CSS-variable tokens | Tokens swap at runtime (palette/theme); utility classes keep CSS small. |
| Scroll choreography | GSAP 3.15 + ScrollTrigger (+ SplitText, Flip, Draggable, Inertia, CustomEase, …), `@gsap/react` useGSAP | Measured reference timelines reproduced exactly (CustomEase); Standard "No Charge" License, approved exception (ADR-012). |
| Motion | Motion (`motion/react`, MIT) | Component-level UI micro-interactions (springs, layout). Never on the same element as GSAP. |
| WebGL | Three.js (MIT), lazy-loaded per component; OGL/raw WebGL allowed | Shader/3D heroes and image effects; in-view only, DPR cap, poster fallback (ADR-012). |
| Smooth scroll | Lenis (`lenis/react`, MIT) | Driven from gsap.ticker (autoRaf off), ScrollTrigger.update on Lenis scroll, lagSmoothing(0); native touch scroll; off for reduced motion. |
| Map | Leaflet 1.9 (BSD-2) + own ~100-line React wrapper + OSM tiles | No API key; tile URL in config. react-leaflet rejected: Hippocratic-2.1 license is outside 4.10. ADR-011 |
| Icons | lucide-react (ISC) | Consistent open icon set; tree-shakeable. |
| Charts | Hand-built SVG (risk gauge, timeline) | Few charts; full control of a11y text alternatives; no chart dependency. |
| Fonts | Fontsource + self-hosted OFL files; Fontshare CSS API for ITF FFL fonts | Six pairings load on demand. Fontshare files may not be redistributed, so they load from api/cdn.fontshare.com (CSP + ADR-013). |
| PWA | vite-plugin-pwa (Workbox) | Manifest + offline shell; runtime caching denylist for /api and tiles. |
| a11y tests | Playwright + @axe-core/playwright | Real browser, desktop + mobile widths, zero-violation gate. |
| ETL | Python 3.13, pandas, mysql-connector-python, python-dotenv (venv, pinned) | Course-fixed pandas; parameterized `executemany`. |
| Database | MySQL 8.4 LTS (8.0+ works) | Window functions, CHECK constraints, ST_Distance_Sphere. |

## 4.2 Schema (from our ER diagram)
utf8mb4 / utf8mb4_0900_ai_ci throughout. InnoDB. Every FK has an explicit ON DELETE rule.
(If the ER file differs on a field name, the ER file wins; reconcile in Phase 3.)

| Table | Columns (key notes) | FK rules |
|---|---|---|
| NEIGHBORHOOD | neighborhood_id PK, name UNIQUE | — |
| CHAIN | chain_id PK, chain_name UNIQUE | — |
| ESTABLISHMENT | license_no PK, business_name, dba_name, address, zip, latitude, longitude, license_category, license_status, neighborhood_id FK, chain_id FK NULL | neighborhood RESTRICT; chain SET NULL |
| RESULT_TYPE | result_code PK, label, category ENUM('pass','conditional','fail','closed','other') | — |
| INSPECTION | inspection_id PK (surrogate), license_no FK, inspection_date, result_code FK; UNIQUE(license_no, inspection_date) | establishment CASCADE; result_type RESTRICT |
| VIOLATION_TYPE | violation_code PK, description, severity TINYINT CHECK 1–3, category | — |
| INSPECTION_VIOLATION | inspection_violation_id PK, inspection_id FK, violation_code FK, status, comments | inspection CASCADE; violation_type RESTRICT |
| APP_USER | user_id PK, name, email UNIQUE, password_hash CHAR(60), role ENUM('diner','owner','admin') | — |
| FOLLOW | user_id FK, license_no FK, followed_at; PK(user_id, license_no) | user CASCADE; establishment CASCADE |
| ALERT | alert_id PK, user_id FK, inspection_id FK, created_at, is_read | user CASCADE; inspection CASCADE |
| REVIEW | review_id PK, user_id FK, license_no FK, rating TINYINT CHECK 1–5, body VARCHAR(2000), created_at | user CASCADE; establishment CASCADE |
| USER_SESSION *(infrastructure, outside the ER)* | token_hash BINARY(32) PK (SHA-256 of the cookie token), user_id FK, created_at, last_seen_at, expires_at | user CASCADE |

USER_SESSION is infrastructure, not part of the domain model: it exists only to support
server-side sessions (4.8) and is excluded from the ER diagram and report queries.

CHECK constraints: latitude BETWEEN 42.0 AND 42.6 and longitude BETWEEN -71.4 AND -70.8 (or
NULL); severity 1–3; rating 1–5; CHAR_LENGTH(body) ≤ 2000; email contains '@'.

Indexes (each justified by a SQL comment in 03_indexes.sql):
- INSPECTION(license_no, inspection_date): history, latest-per-establishment window, trigger.
- ESTABLISHMENT(latitude, longitude): bounding-box prefilter for sp_nearby.
- FULLTEXT ESTABLISHMENT(business_name, dba_name): sp_search text matching.
- ESTABLISHMENT(neighborhood_id), ESTABLISHMENT(chain_id): filters and chain comparison.
- INSPECTION_VIOLATION(inspection_id), (violation_code): timeline join, category filter.
- VIOLATION_TYPE(category): violation-category filter.
- ALERT(user_id, is_read, created_at): inbox listing and unread badge.
- FOLLOW(license_no): trigger fan-out to followers.
- REVIEW(license_no, created_at): reviews per establishment.
- USER_SESSION(user_id), (expires_at): logout-all and expiry sweeps.

## 4.3 Data and ETL (Phase 3)
1. Profile CSVs first (usage rules: head/wc/pandas summaries only). Verify column names, severity
   format (`*`/`**`/`***` → 1–3), whether `city` holds neighborhood names (else derive from ZIP),
   share of rows missing lat/lng, and the distinct result codes (→ RESULT_TYPE.category map).
2. Inspections file = one row per violation, no inspection ID → INSPECTION rows by grouping on
   (license number, result date); surrogate inspection_id assigned by AUTO_INCREMENT.
3. Join to the licenses file on property ID + normalized business name (it has no license no.).
4. CHAIN: normalize names (case, punctuation, INC/LLC/CORP suffixes, store numbers); 3+ locations
   → chain; manual overrides in etl/chain_overrides.csv.
5. Rows without coordinates stay in the DB, excluded from nearby search. No paid geocoding.
6. Connect as safeplate_migrator via mysql-connector-python; parameterized `executemany` in
   ~5,000-row transactions; idempotent (upserts keyed on natural keys) so reruns are safe.
7. `SET @disable_alerts = 1` on the ETL connection so the alert trigger stays silent.
8. Print row counts per table and rejected rows with reasons. Pinned etl/requirements.txt + venv.
9. No personal names (owners, inspectors) are stored or displayed (4.10).

## 4.4 Views, procedures, triggers (Phase 3)
- **v_latest_inspection**: ROW_NUMBER() OVER (PARTITION BY license_no ORDER BY inspection_date
  DESC, inspection_id DESC) = 1.
- **v_risk_score** (0–100, SafePlate's own estimate, computed, never stored). Over inspections in
  the last 24 months, with recency r = 1 − months_ago/24 (linear decay to 0 at 24 months):
  ```
  V = Σ violations  w(severity) × r      w(1)=1, w(2)=3, w(3)=5
  F = Σ failed inspections  8 × r
  R = 12 if ≥ 2 failed inspections in the window (repeat failure), else 0
  risk = ROUND(100 × (1 − EXP(−(V + F + R) / K)))     K = 40 (saturating, never > 100; calibrated Phase 3)
  ```
  NULL when there are no inspections in the window ("not enough recent data"). Constants are
  calibrated against the real distribution in Phase 3 (ADR-006); the same formula is copied into
  a SQL comment and the "How we calculate this" page.
- **v_recovery**: for each failed inspection, LEAD() over the establishment's later inspections
  finds the next pass; days_to_recover = DATEDIFF; is_repeat_failure when the next result is a fail.
- **sp_nearby(lat, lng, radius_m, max_results)**: bounding box (Δlat = r/111320,
  Δlng = r/(111320·cos(lat))) on the lat/lng index, then ST_Distance_Sphere(POINT(lng, lat),
  POINT(e.longitude, e.latitude)) ≤ radius (axis order: POINT(lng, lat)). Joins latest result and
  risk score; ordered by distance; LIMIT from a validated parameter.
- **sp_search(q, neighborhood_id, violation_category, result_category, sort, lim, off)**:
  FULLTEXT in boolean mode when q present; sort via a CASE whitelist; pagination inside.
- **sp_establishment_history(license_no)**: inspections + violations in date order.
- **sp_chain_comparison(chain_id)**: every location with latest result and risk score.
- **sp_reviews_vs_inspections(min_reviews)**: AVG(rating) vs risk score and latest result.
- **trg_inspection_after_insert**: `IF COALESCE(@disable_alerts, 0) = 0 THEN` if the new
  inspection's result category is 'fail' or 'closed', INSERT an ALERT for every FOLLOW row of that license.
- db/queries/: showcase queries (joins, aggregation, subqueries, window functions, spatial), each
  with a comment on what it demonstrates.
- Files: db/setup/00_users.sql (Rafay runs as root); db/schema/01_tables.sql, 02_lookups.sql,
  03_indexes.sql, 04_views.sql, 05_procedures.sql, 06_triggers.sql (DELIMITER for procedures and
  triggers; runnable in Workbench). scripts/db-reset applies them in order with the mysql CLI as
  the migrator, via a gitignored option file generated from .env (never a password on argv).

## 4.5 MySQL connection layer (Phase 4, backend/src/db/)
- mysql2/promise pool: connectionLimit 10, waitForConnections true, multipleStatements false,
  charset utf8mb4, user = DB_APP_USER. Env validated by zod at startup; fail fast with a clear
  message when a variable is missing or the DB is unreachable (startup ping).
- Helpers: `query<T>(sql, params)`, `one<T>(sql, params)`, `exec(sql, params)` →
  {affectedRows, insertId}, `callProc<T>(name, params)` → result sets (name from a whitelist),
  `transaction(fn)` (getConnection → begin → commit / rollback → release in finally).
- Every value goes through `?` with `pool.execute`. No template-literal SQL. ORDER BY columns and
  procedure names come from hard-coded whitelists. SQL text lives only in db/ and
  backend/src/db/queries.ts.
- LIMIT gotcha: binding numbers to `LIMIT ?` with execute() can fail on MySQL 8, so pagination
  lives inside procedures (or validated integers passed as strings per mysql2 docs).
- Error mapping: ER_DUP_ENTRY → 409, ER_NO_REFERENCED_ROW_2 / ER_ROW_IS_REFERENCED_2 → 400,
  empty result → 404; never leak SQL, error codes, or stacks. GET /api/v1/health pings the pool.

## 4.6 Fastify API (Phase 4)
- One plugin per area: establishments, chains, insights, auth, me, admin; prefix /api/v1.
- zod schemas from shared/ validate params, query, body and serialize responses.
- Errors: `{"error": {"code", "message"}}`. limit/offset pagination with hard caps (limit ≤ 50).
- Endpoints: see shared/src/api.ts (route table) and 4.6 of the project brief:
  establishments (nearby, search, detail, inspections, reviews GET/POST), chains (list, compare),
  neighborhoods, violation-categories, insights (recovery, reviews-vs-inspections,
  neighborhoods), auth (register, login, logout, me, csrf), me (follows GET/POST/DELETE, alerts,
  alerts/:id/read, DELETE /me), admin (POST inspections for the live trigger demo, DELETE reviews).
- Tests: Vitest + fastify.inject against a separate test database, including every 4.8 test.

## 4.7 Frontend (frontend/)
- React + Vite + TS, React Router (lazy routes), TanStack Query, Tailwind with tokens as CSS
  variables (`--sp-*`), Motion, Lenis, Leaflet (own React wrapper, src/components/MapView.tsx) + OSM.
- Screens: Home, Nearby (map + list, "Check where I am" via geolocation on tap only), Search &
  filters, Restaurant detail, Chain comparison, Insights, Following & Alerts, Login/Register,
  Privacy, About/Terms, Admin demo panel. Phase 1 ships only /style-lab.
- Mobile-first layouts designed for phones. PWA via vite-plugin-pwa: manifest, icons, offline
  app shell; the service worker never caches /api responses with user data and never caches
  tiles. `npm run dev:https` (Phase 5) for geolocation testing over LAN.
- Code-split routes; lazy-load the map; skeletons; real empty/error states. Lighthouse mobile
  targets: performance ≥ 80 (Phase 1B trade-off for award-level effects, ADR-012), accessibility 100.
  Never dangerouslySetInnerHTML.
- Animation rules (Phase 1B): GSAP + ScrollTrigger for scroll choreography and timelines, Motion for
  component-level micro-interactions, never both on one element; `useGSAP` for setup/cleanup; Lenis
  driven by gsap.ticker; CustomEase reproduces measured curves. "Transform and opacity only" applies to
  DOM/CSS animation; canvas/WebGL may animate anything. WebGL starts only in view, pauses off-screen,
  caps DPR (1 phone, 1.5 desktop), disposes everything on unmount, and shows a static poster when WebGL
  is unavailable, Save-Data is on, the device is low-power, or motion is reduced.
- FX lab (Phase 1B): /fx gallery (Heroes, Navigation, Effects, Features, Color, Type), /fx/view/:id
  previews, /fx/composer landing builder (dev-only UI, ADR-012), /fx/compose assembled build,
  /fx/palette/:id, /fx/type/:id. Settings sync via localStorage + BroadcastChannel; URL params pin a
  combination. The "Reference vs ours" view reads research/ through a dev-server-only route and is
  never part of a production build. Contract: frontend/src/fx/README.md.

## 4.8 Security
See docs/SECURITY.md for every control, the threat it addresses, where it lives, and its test.

## 4.9 Accessibility
WCAG 2.2 AA. See docs/ACCESSIBILITY.md for success criteria, known gaps, and manual checklist.

## 4.10 Licenses, terms, legal
- City data: licence verified once per dataset page (logged in DECISIONS.md); footer + About
  credit "Data: City of Boston, Analyze Boston" with links; "student project, not affiliated with
  or endorsed by the City of Boston".
- Every result shows its inspection date; the app shows the last data load time; risk score is
  labeled as SafePlate's estimate with "How we calculate this".
- OSM tiles: `https://tile.openstreetmap.org/{z}/{x}/{y}.png` (in config), "© OpenStreetMap
  contributors" linked to openstreetmap.org/copyright, Referrer-Policy keeps a Referer, no
  prefetch/bulk/offline caching.
- Packages: MIT/ISC/BSD/Apache-2.0 (+ the GSAP exception); fonts: SIL OFL (+ the Fontshare exception). docs/THIRD_PARTY_LICENSES.md is generated by
  `npm run licenses` from package-lock.json. Research tools never become dependencies.
- Photography (Phase 1B, DDR-010): Unsplash License or Pexels License only, converted to AVIF/WebP at
  responsive sizes in frontend/public/media/, each logged in docs/IMAGE_CREDITS.md (source URL, author,
  license). No logos, brand names, trademarks, or identifiable real restaurants; no identifiable faces
  anywhere a food-safety judgment is shown. Original SVG/CSS illustrations + lucide icons otherwise.
- Approved license exceptions: GSAP Standard "No Charge" License (ADR-012); Fontshare ITF FFL 2.0
  fonts served from Fontshare, never committed (ADR-013). Both recorded in docs/THIRD_PARTY_LICENSES.md.
