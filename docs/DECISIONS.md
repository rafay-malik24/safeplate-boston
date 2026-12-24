# SafePlate Boston: Decisions

One-line log for small calls, plus the index of decision records. Significant decisions get a
record in docs/decisions/ (MADR-style, ≤ 40 lines). Records are written once; later only their
status or changed lines are edited. Reversals mark the old record "Superseded by …".

## Index
### Design (docs/decisions/design/)
| ID | Title | Status |
|---|---|---|
| [DDR-001](decisions/design/DDR-001-color-palette.md) | Color palette and status colors | Superseded by DDR-011 |
| [DDR-002](decisions/design/DDR-002-typography.md) | Typography | Superseded by DDR-012 |
| [DDR-003](decisions/design/DDR-003-navigation.md) | Navigation (desktop + mobile) | Superseded by DDR-009 (except T05, kept as N00) |
| [DDR-004](decisions/design/DDR-004-motion.md) | Motion system | Superseded by DDR-009, ADR-012 |
| [DDR-005](decisions/design/DDR-005-home-layout.md) | Home / landing layout | Superseded by DDR-009 |
| [DDR-006](decisions/design/DDR-006-nearby-map-sheet.md) | Nearby map + list, bottom sheet | Proposed |
| [DDR-007](decisions/design/DDR-007-detail-risk-score.md) | Restaurant detail + risk-score visualization | Proposed |
| [DDR-008](decisions/design/DDR-008-alerts-following.md) | Alerts and following | Proposed |
| [DDR-009](decisions/design/DDR-009-effects-library-composer.md) | Effects library and landing composer | Proposed |
| [DDR-010](decisions/design/DDR-010-photography.md) | Photography | Proposed |
| [DDR-011](decisions/design/DDR-011-color-duotones-status.md) | Color system: duotones and status colors | Proposed |
| [DDR-012](decisions/design/DDR-012-typography.md) | Typography sources and pairings | Proposed |

### Architecture (docs/decisions/architecture/)
| ID | Title | Status |
|---|---|---|
| [ADR-001](decisions/architecture/ADR-001-typescript-fastify.md) | TypeScript + Fastify instead of Flask | Superseded by ADR-014 (TypeScript kept) |
| [ADR-002](decisions/architecture/ADR-002-handwritten-sql.md) | Handwritten SQL, no ORM | Accepted |
| [ADR-003](decisions/architecture/ADR-003-workspaces-shared-zod.md) | npm workspaces + shared zod schemas | Accepted |
| [ADR-004](decisions/architecture/ADR-004-responsive-web-pwa.md) | Responsive web app + PWA | Accepted |
| ADR-005 | Keys and joins (license_no, surrogate inspection IDs, property ID + name join) | Phase 3 |
| ADR-006 | Risk score and recovery as views | Phase 3 |
| ADR-007 | Trigger-based alerts with bulk-load guard | Phase 3 |
| ADR-008 | Nearby search: bounding box + ST_Distance_Sphere | Phase 3 |
| ADR-009 | mysql2 pool and prepared statements | Superseded by ADR-014 |
| ADR-010 | Server-side sessions, bcrypt 12, CSRF | Passwords superseded by ADR-014 (sessions, CSRF kept) |
| ADR-011 | OpenStreetMap tiles, no tile caching (+ Leaflet wrapper, see log) | Phase 5 |
| [ADR-012](decisions/architecture/ADR-012-gsap-three-webgl.md) | GSAP + Three.js and the WebGL performance strategy | Accepted |
| [ADR-013](decisions/architecture/ADR-013-font-licensing-hosting.md) | Font licensing and hosting | Accepted |
| [ADR-014](decisions/architecture/ADR-014-cloudflare-d1-google.md) | Cloudflare Workers + D1, Google sign-in, guards against a surprise bill | Accepted |

## Log
- 2026-11-26 · Project root is C:\Users\rafay\safeplate-boston, not the OneDrive "SafePlate"
  folder: OneDrive sync fights node_modules and .git (locks, conflicts). Move/clone freely.
- 2026-11-26 · Node 24 LTS (installed locally) pinned via .nvmrc and engines ">=24".
- 2026-11-26 · Tooling versions resolved at install: TypeScript 7, Vite 8, React 19, React Router 8,
  Motion 14, Tailwind 4, zod 4. Lockfile committed.
- 2026-11-26 · **react-leaflet not used**: its Hippocratic-2.1 license is outside 4.10's approved
  list. The map uses Leaflet (BSD-2-Clause) through our own thin React wrapper
  (frontend/src/components/MapView.tsx). Reversible if the team accepts Hippocratic-2.1.
- 2026-11-26 · MPL-2.0 accepted only for build/test tools that never ship: axe-core and
  @axe-core/playwright (user-specified a11y testing), lightningcss (Tailwind 4's CSS engine).
- 2026-11-26 · shared/ is consumed as TypeScript source (exports → src/index.ts); backend runtime
  consumption decided in Phase 4 (ADR-003).
- 2026-11-26 · Solid status colors are shared across all palettes (tuned once for CVD separation,
  OKLab ΔE ≥ 12 under protan/deutan/tritan); tints and neutrals vary per palette (DDR-001).
- 2026-11-26 · Status shapes: pass = circle-check, conditional = triangle, fail = octagon-x
  (icons and map markers), always with a text label.
- 2026-11-26 · Mock result codes (PASS/COND/FAIL) are placeholders; the real RESULT_TYPE map comes
  from profiling in Phase 3. Severity labels: 1 Minor, 2 Major, 3 Critical (verify in Phase 3).
- 2026-11-26 · Analyze Boston license check deferred to Phase 3: Phase 1 usage rules allow only
  the design-researcher to browse. Proposal recorded PDDL (public domain); verify once per page.
- 2026-11-26 · Style Lab settings sync: localStorage + BroadcastChannel (storage event fallback);
  URL params pin a combination for Expand links and axe tests.
- 2026-11-26 · Style Lab viewer chrome uses a fixed neutral palette so variants are compared on
  equal footing; previews use the selected palette/type/theme.
- 2026-11-26 · Charts (risk gauge, timeline) are hand-built SVG; no chart dependency for now.
- 2026-11-26 · Icons: lucide-react (ISC).
- 2026-11-27 · **Phase 1B rule changes** (Rafay's Phase 1B prompt): GSAP + all plugins allowed under
  GSAP's Standard "No Charge" License (approved exception, ADR-012); Three.js (MIT), OGL/raw WebGL,
  Lenis and Motion allowed. Division of labor: GSAP + ScrollTrigger for scroll choreography/timelines,
  Motion for UI micro-interactions, never both on one element; useGSAP for setup/cleanup; Lenis driven
  from gsap.ticker with ScrollTrigger.update on scroll and lagSmoothing(0). "Transform/opacity only"
  now applies to DOM/CSS only; canvas/WebGL allowed. Photography allowed (Unsplash/Pexels License,
  AVIF/WebP, docs/IMAGE_CREDITS.md; DDR-010). Fontshare fonts allowed under ITF FFL if loaded from
  Fontshare (ADR-013). Lighthouse mobile performance target 80 (was 90); accessibility stays 100.
  The cost-saving usage rules were suspended for Phase 1B only and stay in the project rules.
- 2026-11-27 · The `reanimate` and `Impeccable` skills named in the Phase 1B prompt are not installed in
  this environment. Fallbacks: our own motion tracer (research/trace.ts: per-frame computed styles via
  rAF, CDP Animation domain, GSAP tween vars, WebGL uniforms, filmstrips, cubic-bezier/CustomEase fits,
  validated on known ground truth) + compare.ts for Steps 1 and 6; the anti-generic checklist in
  frontend/src/fx/README.md stands in for Impeccable's critique.
- 2026-11-27 · Research agents for Phase 1B are general-purpose subagents on the current model briefed by
  research/BRIEF-1B.md (politeness: sequential, 2 s apart, homepage + ≤ 3 subpages, one Behance/Dribbble
  page per reference, robots.txt, no bulk downloads). The Phase 1 design-researcher agent is unchanged.
- 2026-11-27 · GSAP license and the composer: the Standard License forbids use "in tools that allow users
  to build visual animations without code" that compete with Webflow. The /fx/composer builder UI only
  picks pre-coded components, but to stay clearly outside that clause it is dev-only (not in production
  builds); /fx/compose (an assembled page) ships like any website. No timeline/keyframe/easing editor
  will be added. (ADR-012)
- 2026-11-27 · Result badges are self-contained light "stickers" (tint + icon in the solid status color +
  label) in both themes; status colors appear nowhere else. One status set per palette, chosen by
  scripts/status-colors.ts so statuses are ≥ 12 OKLab ΔE apart under normal vision and protan/deutan/
  tritan simulation and ≥ 15 ΔE from both theme accents (DDR-011). Pass is blue-teal, never lime/green.
- 2026-11-27 · Old Style Lab removed (git history keeps it); Phase 1 nav A (T05) kept as fx N00. The
  previous dev server process left running from Phase 1 is reused (Vite hot-reloads).
- 2026-11-27 · **Phase 1B scope cut** (Rafay): 46 components → a 23-component final set, same quality loop
  each (docs/PHASE_1B_BRIEF.md "Scope cut"). All partial work snapshotted on branch `parked-phase1b`
  (fcd3902; full 71-reference Effects catalog in that branch's DESIGN_RESEARCH.md, 2baa528); main carries
  the final set only. Picks: hero alt H06 (David Alaba), navs N01 (Dapper) + N02 (Duten, with its N04
  burger), sections E06 (Get Hyped) + E07 (Telescope), transition E10, footer E16 (Truus), F4b/F5b/F6b/F7b
  (Dribbble refs with measured motion) + F8a (Vitra). F1b kept (built, traced, compared). Run rules: ≤ 3
  agents at once; Sonnet for research/measurement agents, Opus for building and critique.
- 2026-11-27 · docs/PHASE_1B_BRIEF.md recovered verbatim from the Phase 1B session log (it had only lived in
  the chat). The critique step keeps the anti-generic checklist (Impeccable still not installed) and adds
  the installed ui-ux-pro-max review rules.
- 2026-11-27 · F1a map pins are pointer shortcuts (aria-hidden, keyboard off): close pins overlapped (axe
  target-size, WCAG 2.5.8) once they were named; the card list is the map's keyboard/screen-reader
  equivalent with the same onPick. Also fixed: pins were never labeled because Leaflet defers onAdd until
  the map has a view. Lab tabs got an sr-only h2 (heading-order); F3a's table scroller has its own name.
- 2026-11-27 · **Lab redirect (Phase 1C)** (Rafay): keep E01 gauge preloader, F1a + F1b nearby map screens
  and the E14 wheel in D1 Night Market; type and icons to be redone; all other /fx components rejected.
  New flow: deeper research (15–20 sites, how each is built) → one HTML page `design-lab/index.html`
  (~30 numbered effects, preview index, 5 type + 5 icon options, pick + notes + "Copy my picks") → picks →
  final site in the React app. Lab effects use measured timings + visual QA; the trace/compare loop runs
  on picks only. Scope-cut WIP parked on branch `parked-scope-cut` (c1273cc). Brief: docs/LAB_BRIEF.md.
- 2026-11-27 · The lab is plain HTML + classic scripts (one file per effect registering into `window.LAB`)
  so it opens from file:// in Chrome (Chrome blocks ES-module imports from file://); three.js loads as a
  module from a pinned CDN URL via an importmap. Libraries pinned from CDN; never shipped by Vite.
- 2026-12-01 · **App UI options (Phase 1D)** (Rafay): landing/main page later; now the functional app UI in a
  second HTML tab, `design-lab/app-ui.html`, DoorDash-like in UI and colour, mobile + desktop, palette
  switcher with A1 Stainless light preferred. DoorDash is inspiration for patterns only: no logo, name,
  assets or copy. 3 options for Home and Restaurant detail (Feed / Map + list / Compact), one design for
  the other screens until a direction is picked. Lab screens S4–S6 superseded. Brief: docs/APP_UI_BRIEF.md.
- 2026-12-01 · App UI: the phone tab bar has 5 tabs (Home, Nearby, Search, Following, Account): Nearby is the
  product's core task, so it gets its own tab, not a Home sub-view. The app-ui page uses a drawn SVG map of
  Boston (abstract streets/river/parks, pins from roster lat/lng) because OSM tiles refuse file:// requests; the
  real app uses Leaflet + OpenStreetMap (ADR-011) with the same pin design and list equivalent.
- 2026-12-01 · Repo pushed to a private GitHub repo (rafay-malik24/safeplate-boston) after a scan of every branch:
  no secrets, .env, raw data or research captures tracked; the only font file is Sprat (OFL-1.1, OFL.txt alongside).
- 2026-12-02 · App UI options D/E/F from other restaurant apps (research/app-ui/restaurant-apps.md): D Timeline
  rows (Resy/OpenTable), E Guide (Michelin), F My Places (Beli); Home + Restaurant each, mobile + desktop. Research
  note: the agent loaded Resy's homepage 10 times (budget 2) while dismissing a privacy modal, ≥ 3 s apart; logged
  as a politeness overrun. Yelp, The Infatuation, HappyCow (robots) and OpenTable, Michelin, Uber Eats (blocked)
  were skipped, never evaded.
- 2026-12-02 · **App picks → build (Phase 2 + 5a)** (Rafay): A1 Stainless light, type T5 Open Gauge (Geologica +
  SUSE Mono, Fontsource, OFL), icons I2 Tabler (@tabler/icons-react, MIT), plus lab F1a (Nearby map + photo list) and
  fx 21 re-rank. No Home/Restaurant option was ticked, so the main session chose Home = A Feed + D's last-three-inspection
  slots + a "Help me choose" re-rank entry, Restaurant = A Store page + D's timeline as its Inspections section (DoorDash
  structure, differentiated by inspection-first details; cheap to swap). Frontend built on a mock adapter that mirrors
  shared/api.ts so Phase 4/5 swaps in fetch. Photo slots fall back to a designed tile (the City data has no photos).
  Brief: docs/APP_BUILD_BRIEF.md.
- 2026-12-02 · **Data layer** (frontend/src/data): optional UI fields added to shared/ (no existing field changed or removed): EstablishmentSummary photoUrl (null until a photo source exists; UI shows a tile), cuisine + cuisineGroup (source TBD, e.g. OpenStreetMap), recentResults (last 5) + inspectionCount; LatestResult violationCount/criticalCount; EstablishmentDetail chainLocationCount, riskChange, riskCompare; Violation plain; Follow/Alert/RecoveryInsight establishment; Alert previousResult + violation counts; DataFreshness asOf + stats; NeighborhoodInsight counts, months, topViolations and a `city` breakdown on the insights response; SearchQuery results/neighborhoods/cuisines (comma lists), riskMin/Max, withinDays, lat/lng (relevance = nearest first with a point) and search `facets`. Mock = the lab roster (360, verified fact-for-fact against the lab code) + 7 chain locations + 24 places in the six neighborhoods the lab never reaches.
- 2026-12-02 · **Alerts = fail or closed only** (coordinator): the alert trigger (ARCHITECTURE 4.4, mock/db.ts ALERT_ON) fires for followers when a new inspection's result is 'fail' or 'closed' (closed is worse than a fail); alerts only ever come from a new inspection (ALERT: alert_id, user_id, inspection_id, created_at, is_read), so the risk-score alert kind (kind/scoreFrom/scoreTo) is removed from shared/ and the mock; the Following screen shows what changed from inspection history instead. Demo inbox: 7 fail/closed alerts (3 unread) from places Sam follows (the lab's six + five), incl. a City closure (result code CLOSED) on the Downtown Copper Café chain location, not a lab place.
- 2026-12-02 · App build calls: demo "you are here" = near Northeastern (Fenway, 42.3398, -71.0892) for every screen (the
  lab's fx 21 used Copley); the location chip asks the device once via useGeolocation, never stored. Search on desktop
  has its own field in the page heading (the top-bar search is shared chrome). Email-alert preference lives in memory
  until a settings API exists (Phase 4); forgot/change password and data download wait for the API. Home caps lists at
  50 (API page size).
- 2026-12-03 · **Phase 3 data calls** (main session; Rafay asked to build the backend, both CSVs supplied):
  - **Schema.** Field names follow the proposal's ER (ER wins over ARCHITECTURE: `inspected_at`, RESULT_TYPE
    `description` + `is_failure`, ESTABLISHMENT `legal_owner`, `property_id`, `issued_at`, `expires_at`,
    `category_description`). Additions:
    - RESULT_TYPE.category, with `is_failure` as a STORED generated column from it;
    - VIOLATION_CATEGORY lookup + VIOLATION_TYPE.category/plain_description;
    - ESTABLISHMENT.cuisine/cuisine_group (name keywords; the City has no cuisine);
    - infrastructure tables USER_SESSION and DATA_LOAD.
  - **Owners.** `legal_owner` keeps business entities only (LLC/Inc./…); personal names are never loaded
    (namelast/namefirst are never read).
  - **Result codes.** The City's 20 codes map to pass/fail/closed/other (02_lookups.sql). There is no
    conditional pass in Boston's data: HE_FailExt ("more time given") and HE_Hearing count as fail;
    HE_TSOP/HE_VolClos/HE_Closure count as closed. "Latest result" = latest pass/fail/closed; "other" visits
    (HE_Filed, HE_NotReq, HE_OutBus) show in the timeline only.
  - **Cited violations.** Only violations with status Fail/NULL count. Re-inspections re-list earlier
    violations marked Pass (fixed).
  - **Time windows.** Every window is anchored to the data's as-of date (DATA_LOAD), not the clock.
  - **Neighborhoods.** ZIP first (etl/zip_neighborhoods.csv): the City's city field is a mailing city (most
    South End places say "Roxbury"). The city field wins only for a neighborhood that ZIP touches. That gives
    22 neighborhoods.
  - **Licenses join.** On property_id + normalized name, falling back to name + address + ZIP. 3,034 of 3,360
    rows match. A match marks the license Active.
  - **Chains.** 3+ active locations with the same normalized name; merges and venue-stand exclusions in
    etl/chain_overrides.csv.
  - **ETL driver.** PyMySQL (MIT) instead of mysql-connector-python (GPL-2.0 with the FOSS exception), to stay
    inside the license policy. The proposal said "SQLAlchemy or mysql-connector".
  - **Timestamps.** App timestamps are UTC (session time_zone +00:00); inspection times are Boston local and
    shown as dates only.
  - **Root setup.** 00_users.sql runs `SET PERSIST log_bin_trust_function_creators = 1` (local dev server),
    because MySQL 8 with binary logging won't let a non-SUPER user create triggers/functions otherwise.
    Passwords never sit in the committed file: `npm run db:users` generates a gitignored .local.sql from
    .env, which `npm run setup:env` fills with random secrets.
- 2026-12-03 · Proposal features restored in the app (Rafay: "build the frontend and the backend"):
  - Reviews on the Restaurant page (rating as "4 out of 5" text, no star glyphs);
  - the violation-type filter (include/exclude a category, last 12 months);
  - Insights recovery tracking (median days to pass again, places that failed again).
  The landing page stays deferred (Rafay).
- 2026-12-03 · **Phase 4 API** (backend agent; main session reviewed):
  - **Stack:** Fastify 5 routes registered straight from shared/api.ts, with our own zod hookup.
    fastify-type-provider-zod would have pulled in swagger/openapi-types.
  - **Passwords:** native bcrypt 6 (it builds on Node 24).
  - **Sessions:** server-side, SHA-256 of the token stored; 7-day idle / 30-day absolute expiry.
  - **CSRF:** @fastify/csrf-protection, with the token tied to the session (or "anon" before sign-in), plus an
    Origin/Referer check against APP_ORIGIN.
  - **Rate limits:** 5/min/IP on login + register, a 15-minute account pause after 10 failed logins, and a
    global 600/min/IP (dev traffic all arrives through the Vite proxy).
  - **Logs:** the nearby/search URL is logged as `?[redacted]`.
  - **Caching:** public data-wide responses are cached for about 10 minutes and cleared when the admin route
    adds an inspection.
  - **Errors:** the app account's MySQL error 1216 (ER_NO_REFERENCED_ROW) is mapped like 1452.
  - **Tests:** 100 Vitest tests against safeplate_test (fixture in backend/test/fixture.sql).
- 2026-12-03 · **Query tuning on the real data** (EXPLAIN ANALYZE):
  - **Recovery view.** v_recovery used LEAD + MIN() OVER (ROWS BETWEEN 1 FOLLOWING AND UNBOUNDED FOLLOWING), which
    MySQL ran as a multi-pass window over all 220,100 inspections (~20 s). It's now two LATERAL top-1 lookups on
    (license_no, inspected_at) (~1 s); showcase query 03 keeps LEAD on a 15-month window.
  - **Risk score.** The formula moved from a per-row function into one set-based view (v_risk_score, ~1 s for
    every place). fn_risk_score(license) now reads one place from it via derived-condition pushdown (~1 ms).
    Bulk work (sort/filter by risk, medians, neighborhood averages) joins the view: the risk-filtered search
    went from 5.3 s to 2.5 s.
  - **Calibration.** Risk constant **K = 40** (was 30): the worst ~10% of active places score High (80+) and
    the median is ~50 (re-measured 2026-12-04: 11% High). With K = 30, 22% were High, because Boston fails about half its inspections.
  - **Search** stays ~0.9 s: the latest-result lookup sorts ~28 rows per place. A descending index and
    FORCE INDEX didn't help.
- 2026-12-03 · **Wiring:**
  - **Data source.** Production builds default to the real API; the dev server defaults to the mock
    (`VITE_API=http|mock` overrides). `npm run dev` = API + app on the real DB; `npm run dev:mock` = app on
    sample data.
  - **Tests.** The Playwright app tests run on their own mock server (port 5199, `--bypass-lock`), so they
    don't collide with `npm run dev`. `npm run test:e2e` checks every route on the real data (axe, console,
    overflow) plus the sign-up → follow → review → delete-account flow, and cleans up after itself; it never
    records an inspection on a real restaurant.
  - **Admin picker.** New GET /violation-types (view v_violation_type_usage: the 40 most-cited types in 12
    months) replaces the mock list.
  - **Card names.** The link is a 24 px block, so the visible link box meets WCAG 2.5.8 even next to the
    Follow button.
- 2026-12-03 · **Pictures** (Rafay: no letter tiles; "placeholder Unsplash images related to the type of cuisine").
  - **No logos:** they're trademarks, there's no legal source for ~4,000 local places, and a brand next to a
    fail result reads as the brand's statement.
  - **Cuisine detection widened** (etl/cuisine_keywords.csv): 8 new groups (asian, italian, mediterranean,
    latin, sandwiches, salads, dessert, bar), named chains, and a "-" row for known false matches
    (Northeastern's Curry Student Center). Active places with a cuisine went from 42% to 60%.
  - **13 new Unsplash photos** via research/media.ts (credits in docs/IMAGE_CREDITS.md).
  - **Photo choice** (frontend/src/data/photos.ts):
    - fail/closed → neutral room;
    - otherwise the cuisine label's photo (Café → latte), else the group's;
    - else a general restaurant-meal photo rotated per place.
    The initials tile shows only if an image fails to load. The large-photo tiles no longer draw their own
    result tick (it collided with the Nearby distance badge, the phone hero button and the round plates;
    each of those already shows the result with its label).
- 2026-12-03 · **Smarter search** (Rafay: "Burg and Shaw" didn't find "Burg & Shaw"; wants suggestions).
  - **How it works:** sp_search splits the normalized query into words (fn_search_key + JSON_TABLE) and drops
    filler words. It then tries three tiers:
    1. every word starts a word in the name, cuisine, neighborhood or street;
    2. only if none, SOUNDEX sound-alikes for 4+ letter words;
    3. only if none, names with at least half the 3+ letter words.
    Tiers 2 and 3 set `similar: true`. Symbol-only queries match literally (LIKE escaped).
  - **Suggestions:** new sp_suggest + GET /establishments/suggest (places, cuisines, neighborhoods; about
    0.2 s). The cuisine test sits in HAVING because a pushed-down WHERE ran fn_search_key per place (2.3 s).
    Suggest URLs are redacted from logs like nearby/search.
  - **Tests:** the SQLi test for "100%" now expects the word 100 to match a street (100 Boylston St), still
    never everything.
- 2026-12-03 · **ETL:** a chunk is retried (up to 3 times) on MySQL deadlock or lock-wait errors, because the app
  may be writing the same rows during a reload.
- 2026-12-04 · **Rafay's review, round 2:**
  - **Restaurant page:**
    - Compare now includes "Compare with other <chain> locations": this location's estimate and rank, the
      chain median, and every location lowest-first. It replaces the small chain card; the full /chains/:id
      page stays linked.
    - Inspections shows the last 8 visits or 2 years, then "Show older visits (N more)". The Violations section
      does the same.
  - **Brand:** just the "SafePlate" wordmark top-left; the plate-ring mark and the "Boston" suffix are removed.
  - **Preloader:** the lab's fx 14 scribble, as the first-load preloader (not a route transition). About 2.1 s,
    once per session, skippable, never delays data. Skipped under reduced motion and under webdriver unless
    `?preload=1`.
  - **Location picker:** the chip opens /area, the lab's fx 28 name pop: "Your location" + every neighborhood.
    Each neighborhood is measured from its centre (new view v_neighborhood_summary: places, centre, latest
    inspection; GET /neighborhoods returns them).
  - **University logos: declined.** They're trademarks used without permission, and a school's logo next to a
    fail would read as the school's statement (project rule: no logos near a food-safety judgment).
    - **Instead:** a "Campus dining" cuisine label (etl/cuisine_keywords.csv, after the chain rows so a campus
      Starbucks stays a café). It covers 64 active places and shows a generic dining-hall photo
      (campus-dining-hall, Unsplash).
    - The Curry Student Center exclusion row is no longer needed.
  - **zod jitless** (shared/src/index.ts): zod 4's `new Function("")` probe was reported as a CSP violation in
    production. Jitless parsing avoids it.
- 2026-12-04 · **Lottie trial declined** (Rafay): the LottieFiles animations stay on branch `lottie-trial`, unmerged.
- 2026-12-04 · **Codebase cleanup** (Rafay: "save the effects lab on a different branch… clean the main code base… don't
  mess with the actual app"). The whole tree is saved on branch `archive/effects-lab`. Removed from main:
  - **Lab code and pages:** design-lab/, frontend/src/fx (except the photo manifest, moved to frontend/src/media), the /fx
    routes, 12 old lab components, frontend/src/mocks, the lab-only design helpers (applyTokens, typePairings, motion) and
    the fx Playwright projects.
  - **Research:** research/ (tooling, traces, frames, screenshots).
  - **Redundant docs:** the agent briefs (APP_BUILD/APP_UI/LAB/PHASE_1B) and DESIGN_RESEARCH.md.
  - **Lab-only packages:** three, lenis, lucide-react and 14 lab fonts.
  - **Method:** only files unreachable from frontend/src/main.tsx (and unused by the build config, tests and scripts)
    went, and every app test still passes.
  - **Kept:** ADRs, DDRs, DECISIONS, PLAN and the app docs.
  - New docs/images/ holds the README logo, the C4 diagrams and the app screenshots, committed at Rafay's request.
- 2026-12-13 · **Nearby radius ring** (Rafay: "add like a ring for the radius"): a dashed ring in the primary colour
  around the search point with its distance on the top edge; the map fits the ring. Decorative (the header already
  says "Within ½ mile of …").
- 2026-12-13 · **Course done; launch on Cloudflare** (Rafay). The MySQL/Fastify version is tagged `course-final` and
  removed from main. Picks: Workers Paid, Google sign-in only, Google Maps replacing Leaflet (OSM kept as the
  fallback), strong cost guards. Record: ADR-014. Smaller calls:
  - **Search ranking:** "McDonald's" now counts as an exact word match for "mcdonalds" (apostrophes dropped from
    the search keys), so those places rank first; MySQL's FULLTEXT ranked them lower. Kept as an improvement.
  - **Ties** (identical names in suggestions, equal scores in the risk comparison) now have a fixed order;
    MySQL's was arbitrary.
  - **/register** stays as a route but opens /login: the first Google sign-in creates the account.
  - **Sample data** (dev:mock) has no Google, so the sign-in screen shows two labelled demo buttons there.
  - **Local dev origin** is http://localhost:5173 (Vite proxies /api to wrangler dev on :8787), so the Origin
    check and the Google redirect URI match the page.
  - **Public GETs** carry `Cache-Control: public, max-age=60`; session-aware routes stay `no-store`.
  - **Google map**: one Map object kept per visit (each new Map is a billed load), recreated only when the theme
    changes (the dark scheme is fixed at creation); pins stay pointer-only, the list is the accessible way to pick.
  - **Licenses:** Wrangler's local simulator depends on sharp's LGPL libvips binaries; dev-only, never shipped.
- 2026-12-13 · **City data refresh** (Rafay: "set that up then and make sure it isn't something that I could get
  charged a lot for"). Analyze Boston can't be polled: robots.txt disallows `/api/` and `/datastore/` (Crawl-delay 10),
  and the dataset pages answer scripts with a Turnstile challenge (`x-opengov-turnstile: required`). We don't get around
  either. So the download stays manual and `npm run d1:refresh` does everything after it. It diffs a fresh build against
  the live D1 on natural keys and writes only what changed. Live ids are kept; new inspections fire the alerts trigger;
  City rows are never deleted (missing places → Inactive). It stops on older data, a cut-short file (under 98% of the
  last load's rows, under 90% of active places) or an unexpectedly large change. A monthly GitHub issue is the
  reminder. If the City grants automated access, the same command can run in CI. Smaller calls:
  - Inspections are re-checked over a 120-day window, which is where the City adds and corrects. Older corrections
    need `--window-days`.
  - The recovery snapshot's internal inspection ids come from the build, so they don't match the live database's ids.
    The API drops them before responding, so this is harmless. `latest_inspection_id` is re-pointed by
    (license, time).
  - The Free plan was ruled out by measurement. Building the catalog takes 25–115 ms of CPU against Free's 10 ms limit,
    and the first import is millions of rows written against Free's 100,000 a day.
  - The root `d1:build` script now passes its flags through (`npm run d1:build -- --skip-etl`), which it silently
    didn't before.

