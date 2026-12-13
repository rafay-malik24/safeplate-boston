# SafePlate Boston: Architecture

> **Since 2026-12-13 the app runs on Cloudflare** (ADR-014): one Worker (Hono) serves the static React build and
> `/api/v1` from a D1 (SQLite) database; Google OpenID Connect is the only sign-in; Google Maps draws Nearby (Leaflet/OSM
> as the fallback). Derived values are written per data load (`worker/src/data/derive.ts`) and data-wide answers are
> JSON snapshots, because D1 bills by rows read. Deploy, costs and the spend guard: [DEPLOY.md](DEPLOY.md). Controls:
> [SECURITY.md](SECURITY.md).
>
> The sections below describe the **course version** (MySQL views, procedures, Fastify), frozen at tag `course-final`.
> The schema (4.2), the ETL (4.3), the trigger and the risk and recovery definitions (4.4) still describe the same data
> and formulas; the MySQL connection layer (4.5), the Fastify API (4.6) and the password sign-in in 4.8 are history.

Status: database, ETL, API and app built and wired (2026-12-03); PWA/Lighthouse polish next. Each phase fills in its part and
records decisions in docs/decisions/architecture/ (ADR-xxx).

Fixed by the course/team: MySQL 8, TypeScript on Node LTS for the API and frontend, React,
Python + pandas for the ETL only. **Course constraint:** the SQL is graded, so every piece of
database logic (tables, constraints, indexes, views, procedures, triggers) is plain SQL in
db/. No ORM, no query builder that hides SQL, no generated schema. TypeScript never recomputes
what a view or procedure computes.

### Diagrams

Each diagram covers one idea. The Mermaid ones are text in the Markdown and render on GitHub; the C4 images are
rendered from `docs/images/src/` by `scripts/docs-images/render-diagrams.mjs`.

| Diagram | What it shows | Where |
|---|---|---|
| Data pipeline | CSV → ETL → MySQL → API → app, in one line | [README: How it works](../README.md#how-it-works) |
| C4 context, containers, API components | the system, its parts, the API's request pipeline | [README: How it works](../README.md#how-it-works) (PNG) |
| A search, end to end (sequence) | browser → API → `sp_search` → result sets → JSON | [README: How it works](../README.md#how-it-works) |
| ER diagram | all 14 tables, keys and cardinalities | [README: Database](../README.md#tables-and-keys) |
| C4 database components | tables, views, procedures, triggers, indexes and who calls them | [README: Database](../README.md#views-procedures-and-triggers) (PNG) |
| Deployment | `npm run dev` and production mode | [4.1](#41-overview) below |
| ETL steps | what `etl/load.py` builds and loads, in order | [4.3](#43-data-and-etl-phase-3) |
| Failed inspection → alerts (sequence) | the admin demo, the trigger, the follower's inbox | [4.4](#44-views-procedures-triggers-phase-3) |
| Sign-in, session and CSRF (sequence) | the token, the session row and the cookie | [4.8](#48-security) |

### Invariants

These hold everywhere in the code; a change that breaks one is a design change.
- Every derived value is computed in `db/schema/` (views, functions, procedures) when it is read, and never stored. This
  covers the latest result, the risk score and recovery.
- The API's SQL text lives in one file, `backend/src/db/queries.ts`. Every value is a `?` placeholder, and procedures
  are called by name from its whitelist.
- The API connects only as `safeplate_app` (SELECT, INSERT, UPDATE, DELETE, EXECUTE). Only `safeplate_migrator`, used by
  the ETL and `npm run db:reset`, can change the schema.
- City data is written by the ETL. The only other writer is the admin demo (`sp_admin_add_inspection` and its
  violations).
- ALERT rows are created only by `trg_inspection_after_insert`.
- Every route's request and response is a zod schema in `shared/src/api.ts`. The API registers its routes from that
  table and the app builds its fetchers from it.
- A user's location is used for one request: never stored, cached or logged.

## 4.1 Overview

SafePlate runs on one machine today. There is no hosted deployment, and HTTPS in production is planned
(docs/SECURITY.md H4). The server has two modes:

```mermaid
flowchart LR
    subgraph dev ["npm run dev"]
        direction LR
        br1["Browser"] -->|"localhost:5173"| vite["Vite dev server<br/>React app,<br/>proxies /api"]
        vite -->|"/api/v1"| api1["Fastify API<br/>127.0.0.1:3000"]
        api1 -->|"safeplate_app"| db1[("MySQL 8<br/>safeplate")]
        etl1["ETL, db:reset"] -->|"safeplate_migrator"| db1
    end
    subgraph prod ["Production mode"]
        direction LR
        br2["Browser"] -->|"one origin"| api2["Fastify API<br/>/api/v1 and<br/>frontend/dist"]
        api2 -->|"safeplate_app"| db2[("MySQL 8<br/>safeplate")]
    end
    osm["OpenStreetMap<br/>tiles"]
    br1 -.-> osm
    br2 -.-> osm
```

| Part | `npm run dev` | Production mode (`npm run build`, then `npm start` with `NODE_ENV=production`) |
|---|---|---|
| Web app | Vite dev server on :5173, proxies `/api` to the API | built to `frontend/dist` and served by Fastify, so everything is same-origin and CORS stays off |
| API | Fastify on 127.0.0.1:3000 | the same process; cookies get `Secure` and the `__Host-` prefix, and HSTS is on |
| Database | MySQL 8 on :3306, database `safeplate` (`npm run test:api` uses `safeplate_test`) | the same |
| ETL and schema | `etl/load.py` and `npm run db:reset`, run by hand as `safeplate_migrator` | the same |
| Map tiles | the browser loads them from tile.openstreetmap.org | the same |

### Technology choices (one line each)
| Area | Choice | Why |
|---|---|---|
| Runtime | Node 24 LTS (`.nvmrc`) | Installed LTS line; native TS type-stripping, fetch, test-friendly. |
| API framework | Fastify 5 | Fast, first-class TypeScript, plugin encapsulation per area, built-in pino. ADR-001 |
| Validation | zod 4 + fastify-type-provider-zod | One schema validates the request and types the frontend. ADR-003 |
| DB driver | mysql2/promise | Pool + real prepared statements (`execute`), MySQL 8 auth, typed rows. |
| SQL | Plain SQL files in db/ + one queries.ts | Graded SQL stays visible and reviewable. ADR-002 |
| Passwords | `bcrypt` (cost 12) | Proven adaptive hash; course-recognizable; 72-byte limit handled explicitly. |
| Sessions | Own USER_SESSION table + @fastify/cookie | Server-side revocation, hashed tokens, SQL we write ourselves. |
| CSRF | @fastify/csrf-protection + Origin check | Token per session plus Origin allowlist, on top of SameSite=Lax. |
| Headers / abuse | @fastify/helmet, @fastify/rate-limit | Maintained Fastify plugins for CSP/HSTS and per-IP limits. |
| Static (prod) | @fastify/static | Serves frontend/dist same-origin. |
| API tests | Vitest + fastify.inject | No network, fast, runs against a separate test DB. |
| Frontend build | Vite + React 19 + TypeScript | Fast HMR, code splitting, first-class TS. |
| Routing | React Router 8 | Standard, lazy routes, data-free SPA mode. |
| Server state | TanStack Query 5 | Caching, retries, loading/error states without hand-rolled stores. |
| Styling | Tailwind 4 + CSS-variable tokens | Tokens swap at runtime (palette/theme); utility classes keep CSS small. |
| Scroll choreography | GSAP 3.15 + ScrollTrigger (+ SplitText, Flip, Draggable, Inertia, CustomEase, …), `@gsap/react` useGSAP | Measured reference timelines reproduced exactly (CustomEase); Standard "No Charge" License, approved exception (ADR-012). |
| Motion | Motion (`motion/react`, MIT) | Component-level UI micro-interactions (springs, layout). Never on the same element as GSAP. |
| WebGL | (Effects lab only; archived on branch archive/effects-lab with Three.js) | Shader/3D heroes and image effects; in-view only, DPR cap, poster fallback (ADR-012). |
| Smooth scroll | (Effects lab only, Lenis; archived) | Driven from gsap.ticker (autoRaf off), ScrollTrigger.update on Lenis scroll, lagSmoothing(0); native touch scroll; off for reduced motion. |
| Map | Leaflet 1.9 (BSD-2) + own ~100-line React wrapper + OSM tiles | No API key; tile URL in config. react-leaflet rejected: Hippocratic-2.1 license is outside 4.10. ADR-011 |
| Icons | @tabler/icons-react (MIT) | Rafay's pick (I2 Tabler); stroke 2, filled variant for the active tab. |
| Charts | Hand-built SVG (risk gauge, timeline) | Few charts; full control of a11y text alternatives; no chart dependency. |
| Fonts | Fontsource + self-hosted OFL files; Fontshare CSS API for ITF FFL fonts | Six pairings load on demand. Fontshare files may not be redistributed, so they load from api/cdn.fontshare.com (CSP + ADR-013). |
| PWA | vite-plugin-pwa (Workbox), planned (Phase 6, not built yet) | Manifest + offline shell; runtime caching denylist for /api and tiles. |
| a11y tests | Playwright + @axe-core/playwright | Real browser, desktop + mobile widths, zero-violation gate. |
| ETL | Python 3.13, pandas, PyMySQL (MIT), python-dotenv (venv, pinned) | Course-fixed pandas; parameterized `executemany`. |
| Database | MySQL 8.4 LTS (8.0+ works) | Window functions, CHECK constraints, ST_Distance_Sphere. |

## 4.2 Schema (from our ER diagram)
The ER diagram (all 14 tables, keys and cardinalities) is in the
[README's Database section](../README.md#tables-and-keys). This table is its text version, with every column, taken
from db/schema/01_tables.sql. The tables use utf8mb4 / utf8mb4_0900_ai_ci throughout, on InnoDB. Field names match the
ER diagram in the proposal, and the header of 01_tables.sql lists what was added to it.

| Table | Columns (key notes) | Foreign keys: ON DELETE |
|---|---|---|
| NEIGHBORHOOD | neighborhood_id PK, name UNIQUE | — |
| CHAIN | chain_id PK, chain_name UNIQUE | — |
| RESULT_TYPE | result_code PK, description, category ENUM('pass','conditional','fail','closed','other'), is_failure (generated from category) | — |
| VIOLATION_CATEGORY | category_slug PK (CHECK: lower-case letters and hyphens), label | — |
| VIOLATION_TYPE | violation_code PK, description, severity TINYINT (CHECK 1–3), category FK (default 'other'), plain_description NULL | category → VIOLATION_CATEGORY: RESTRICT |
| ESTABLISHMENT | license_no PK, business_name, dba_name, legal_owner (business entities only), address, zip, property_id, latitude, longitude, license_category, category_description, license_status (CHECK 'Active' / 'Inactive' / 'Deleted'), issued_at, expires_at, neighborhood_id FK NULL, chain_id FK NULL, cuisine, cuisine_group | neighborhood_id → NEIGHBORHOOD: RESTRICT; chain_id → CHAIN: SET NULL |
| INSPECTION | inspection_id PK (surrogate), license_no FK, result_code FK, inspected_at; UNIQUE (license_no, inspected_at) | license_no → ESTABLISHMENT: CASCADE; result_code → RESULT_TYPE: RESTRICT |
| INSPECTION_VIOLATION | inspection_violation_id PK (surrogate: a code can repeat in one visit), inspection_id FK, violation_code FK, status ENUM('Pass','Fail') NULL, status_date, comments | inspection_id → INSPECTION: CASCADE; violation_code → VIOLATION_TYPE: RESTRICT |
| APP_USER | user_id PK, name, email UNIQUE, password_hash CHAR(60) (bcrypt), role ENUM('diner','owner','admin') default 'diner', created_at | — |
| FOLLOW | PK (user_id, license_no), followed_at | user_id → APP_USER: CASCADE; license_no → ESTABLISHMENT: CASCADE |
| ALERT | alert_id PK, user_id FK, inspection_id FK, created_at, is_read; UNIQUE (user_id, inspection_id) | user_id → APP_USER: CASCADE; inspection_id → INSPECTION: CASCADE |
| REVIEW | review_id PK, user_id FK, license_no FK, rating TINYINT (CHECK 1–5), body TEXT, created_at; UNIQUE (user_id, license_no) | user_id → APP_USER: CASCADE; license_no → ESTABLISHMENT: CASCADE |
| USER_SESSION *(infrastructure)* | token_hash BINARY(32) PK (SHA-256 of the cookie token), user_id FK, created_at, last_seen_at, expires_at | user_id → APP_USER: CASCADE |
| DATA_LOAD *(infrastructure)* | load_id PK, loaded_at, as_of_date, source_rows, rejected_rows | — |

Every foreign key is also ON UPDATE CASCADE. USER_SESSION (server-side sessions, 4.8) and DATA_LOAD (one row per ETL
run, whose as_of_date anchors every time window) are infrastructure. They are outside the proposal's ER diagram, but the
README's diagram includes them so all 14 tables are in one place.

CHECK constraints beyond the ones in the table:
- latitude BETWEEN 42.0 AND 42.6 and longitude BETWEEN -71.4 AND -70.8, each or NULL, and both or neither;
- review body 1–2000 characters;
- email LIKE '_%@_%', and a user's name not blank;
- a session's expires_at after its created_at.

Indexes (each justified by a SQL comment in 03_indexes.sql):
- UNIQUE INSPECTION(license_no, inspected_at), from 01_tables.sql: history, latest result per place, the trigger.
- INSPECTION(inspected_at): data-wide time windows (last 12 months, monthly charts, the 24-month risk window).
- ESTABLISHMENT(latitude, longitude): bounding-box prefilter for sp_nearby.
- FULLTEXT ESTABLISHMENT(business_name, dba_name): sp_search ranking.
- ESTABLISHMENT(license_status, neighborhood_id), (cuisine_group), (chain_id, license_status): filters and chain comparison.
- INSPECTION_VIOLATION(inspection_id, violation_code, status), covering: violation counts per inspection;
  (violation_code): most common violations and the violation-type filter.
- VIOLATION_TYPE(category, severity): codes in one category.
- ALERT(user_id, is_read, created_at): inbox listing and unread badge.
- FOLLOW(license_no): trigger fan-out to followers.
- REVIEW(license_no, created_at): reviews per establishment.
- USER_SESSION(user_id), (expires_at): sign out everywhere and expiry sweeps.

## 4.3 Data and ETL (Phase 3)

What `etl/load.py` does, in order. build() works in memory with pandas. load() writes with PyMySQL in transactions of
about 5,000 rows, upserting on natural keys so a re-run is safe. The lookup rows come from 02_lookups.sql, which
`npm run db:reset` applies first.

```mermaid
flowchart LR
    subgraph inputs ["Inputs"]
        direction LR
        f1[/"food_inspections.csv<br/>907,582 rows,<br/>one per violation"/]
        f2[/"active_licenses.csv<br/>no license number"/]
        maps[/"etl/*.csv<br/>mapping files"/]
    end
    subgraph build ["build(), pandas"]
        direction TB
        b1["1. clean rows: license,<br/>date, result code"] --> b2["2. one establishment per<br/>license: neighborhood, cuisine"] --> b3["3. join the licenses file:<br/>status, coordinates"] --> b4["4. chains: 3+ active<br/>locations, one name"] --> b5["5. violation types:<br/>severity 1-3, category"] --> b6["6. inspections: rows grouped<br/>on license + result time"]
    end
    subgraph load ["load(), PyMySQL"]
        direction TB
        l0["SET @disable_alerts = 1"] --> l1["upsert CHAIN,<br/>VIOLATION_TYPE,<br/>ESTABLISHMENT,<br/>INSPECTION"] --> l2["replace their<br/>INSPECTION_VIOLATION<br/>rows"] --> l3["insert a DATA_LOAD row<br/>with the as-of date"]
    end
    lookups["02_lookups.sql<br/>RESULT_TYPE,<br/>VIOLATION_CATEGORY,<br/>NEIGHBORHOOD"]
    inputs --> build -->|"as safeplate_migrator,<br/>5,000 rows per transaction"| load
    lookups --> load
```

The plan the loader was built from:

1. Profile CSVs first (usage rules: head/wc/pandas summaries only). Verify column names, severity
   format (`*`/`**`/`***` → 1–3), whether `city` holds neighborhood names (else derive from ZIP),
   share of rows missing lat/lng, and the distinct result codes (→ RESULT_TYPE.category map).
2. Inspections file = one row per violation, no inspection ID → INSPECTION rows by grouping on
   (license number, result date); surrogate inspection_id assigned by AUTO_INCREMENT.
3. Join to the licenses file on property ID + normalized business name (it has no license no.).
4. CHAIN: normalize names (case, punctuation, INC/LLC/CORP suffixes, store numbers); 3+ locations
   → chain; manual overrides in etl/chain_overrides.csv.
5. Rows without coordinates stay in the DB, excluded from nearby search. No paid geocoding.
6. Connect as safeplate_migrator via PyMySQL; parameterized `executemany` in
   ~5,000-row transactions; idempotent (upserts keyed on natural keys) so reruns are safe.
7. `SET @disable_alerts = 1` on the ETL connection so the alert trigger stays silent.
8. Print row counts per table and rejected rows with reasons. Pinned etl/requirements.txt + venv.
9. No personal names (owners, inspectors) are stored or displayed (4.10).

## 4.4 Views, procedures, triggers (Phase 3)
- **v_latest_inspection**: ROW_NUMBER() OVER (PARTITION BY license_no ORDER BY inspected_at
  DESC, inspection_id DESC) = 1, over pass / fail / closed results only.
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
- **v_recovery**: for each failed or closed inspection, two LATERAL top-1 lookups on (license_no,
  inspected_at) find the next decisive result and the first pass after it; days_to_recover = DATEDIFF;
  is_repeat_failure when the next result is a fail or closure. (A LEAD() / MIN() OVER version took ~20 s;
  docs/QUERIES.md tells that story.)
- **sp_nearby(lat, lng, radius_m, max_results)**: bounding box (Δlat = r/111320,
  Δlng = r/(111320·cos(lat))) on the lat/lng index, then ST_Distance_Sphere(POINT(lng, lat),
  POINT(e.longitude, e.latitude)) ≤ radius (axis order: POINT(lng, lat)). Joins latest result and
  risk score; ordered by distance; LIMIT from a validated parameter.
- **sp_search(q, results, neighborhoods, cuisines, risk_min, risk_max, within_days, violation,
  exclude_violation, lat, lng, sort, limit, offset)**: word-start, SOUNDEX and FULLTEXT matching (docs/QUERIES.md),
  facet counts; sort via a CASE whitelist; limit and offset clamped inside.
- **sp_establishment_history(license_no)**: inspections + violations in date order.
- **sp_chain_comparison(chain_id)**: every location with latest result and risk score.
- **sp_reviews_vs_inspections(min_reviews)**: AVG(rating) vs risk score and latest result.
- **trg_inspection_after_insert**: `IF COALESCE(@disable_alerts, 0) = 0 THEN` if the new
  inspection's result category is 'fail' or 'closed', INSERT an ALERT for every FOLLOW row of that license.
  The admin demo, from the form to the follower's bell:

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    actor Follower
    participant API as API
    participant DB as MySQL
    participant TRG as Trigger
    Admin->>API: POST /api/v1/admin/inspections<br/>result HE_Fail + violations
    Note over API: session, Origin + CSRF,<br/>admin role, zod body
    API->>DB: BEGIN, CALL<br/>sp_admin_add_inspection(...)
    DB->>DB: INSERT INTO INSPECTION
    DB->>TRG: trg_inspection_after_insert<br/>AFTER INSERT, same transaction
    alt fail or closed, and @disable_alerts not set
        TRG->>DB: INSERT INTO ALERT (user_id, inspection_id)<br/>SELECT user_id FROM FOLLOW<br/>WHERE license_no = NEW.license_no
    else pass or other, or the ETL's connection
        Note over TRG: no rows
    end
    DB-->>API: inspection_id, alerts_created
    API->>DB: INSERT INTO INSPECTION_VIOLATION<br/>per violation, then COMMIT
    Note over API,DB: an unknown violation code rolls<br/>everything back, alerts included
    API-->>Admin: 200: inspectionId, alertsCreated
    Follower->>API: GET /api/v1/me/alerts<br/>(next time the app loads them)
    API->>DB: CALL sp_alerts(user_id)<br/>with the session's user
    DB-->>API: alerts with the visit before each,<br/>unread count, cards
    API-->>Follower: 200: items, unread<br/>(the bell shows the count)
```

The unique key (user_id, inspection_id) makes the trigger's insert idempotent. After the commit the API clears its
10-minute cache of data-wide answers, so the insights and comparisons include the new inspection straight away.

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
  variables (`--ui-*`, generated from src/design/appTokens.ts), Motion, GSAP, Leaflet (own wrapper in the Nearby screen) + OSM.
- Screens: Home, Nearby (map + list, "Check where I am" via geolocation on tap only), Search &
  filters, Restaurant detail, Chain comparison, Insights, Following & Alerts, Login/Register,
  Privacy, About/Terms, Admin demo panel, Choose an area (/area).
- Mobile-first layouts designed for phones. PWA (planned, Phase 6) via vite-plugin-pwa: manifest, icons, offline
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
- The Phase 1B/1C effects lab (/fx gallery, composer, design-lab/ page) and its research tooling are archived on
  branch `archive/effects-lab` (2026-12-04); main carries only the app.

## 4.8 Security
See docs/SECURITY.md for every control, the threat it addresses, where it lives, and its test.

Sign-in and the first state change after it. The browser only ever holds the random token, in an HttpOnly cookie,
while USER_SESSION stores its SHA-256. The CSRF token is bound to the session (or to "anon" before sign-in), so the
app fetches a new one after login. In production both cookies are `Secure` and their names get the `__Host-` prefix.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant App as Web app
    participant API as API
    participant DB as MySQL
    User->>App: email + password
    App->>API: GET /api/v1/auth/csrf
    API-->>App: token bound to "anon",<br/>signed sp_csrf secret cookie
    App->>API: POST /api/v1/auth/login<br/>with X-CSRF-Token
    Note over API: Origin must be APP_ORIGIN,<br/>token must match the cookie,<br/>5 a minute per IP, zod body
    API->>DB: SELECT ... FROM APP_USER<br/>WHERE email = ?
    DB-->>API: the user, or no row
    Note over API: one bcrypt compare (cost 12),<br/>a dummy hash when no user
    alt no match
        API-->>App: 401, one message for both cases<br/>(10 failures in 15 min pause the account)
    else match
        API->>DB: DELETE the old session, sweep expired,<br/>INSERT INTO USER_SESSION<br/>(SHA-256 of a new token, 30 days)
        API-->>App: 200 user, Set-Cookie sp_session<br/>(HttpOnly, SameSite=Lax)
        Note over App: drops its CSRF token: the<br/>next one is bound to the session
    end
    User->>App: follows a place
    App->>API: GET /api/v1/auth/csrf, then<br/>POST /api/v1/me/follows
    API->>DB: USER_SESSION JOIN APP_USER<br/>WHERE token_hash = SHA-256(cookie)
    Note over API: not expired, used in the last 7 days,<br/>Origin + CSRF check passed
    API->>DB: INSERT INTO FOLLOW<br/>(session's user_id, license_no)
    API-->>App: 200 with the follow
```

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
  anywhere a food-safety judgment is shown. Original SVG/CSS illustrations + Tabler icons otherwise.
- Approved license exceptions: GSAP Standard "No Charge" License (ADR-012); Fontshare ITF FFL 2.0
  fonts served from Fontshare, never committed (ADR-013). Both recorded in docs/THIRD_PARTY_LICENSES.md.
