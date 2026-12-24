# SafePlate Boston: Plan

Read this first in every session. Each phase ends with a ≤10-line summary, updated checkboxes,
its decision records (docs/decisions/), and a git commit. Rafay runs /clear between phases.

## Resume notes (update as you go)
- 2026-12-13: **Course done; launching on Cloudflare** (ADR-014, docs/DEPLOY.md). Current phase: **7 (launch)**. The MySQL
  version is frozen at tag `course-final`. Next: Rafay's one-time setup (Workers Paid, workers.dev subdomain, Google
  OAuth client + Maps key + quota, spend-guard API token), then import, set secrets, deploy. D1 `safeplate` exists
  (ENAM, schema + lookups applied); the data import waits for Workers Paid (over the Free plan's daily writes).
  City data refresh: `npm run d1:refresh` after a browser download (Analyze Boston blocks scripts).
- 2026-12-04: main carries only the app. The effects lab, design research, research tooling and phase briefs
  are archived on branch `archive/effects-lab`; the Lottie trial was declined (branch `lottie-trial` kept, unmerged).
  Notes below that mention design-lab/, research/ or /fx refer to that archive.
- Current phase: **6 (polish)**. Phases 3, 4, 5 done 2026-12-03: MySQL loaded (11,325 places, 220,100 inspections,
  834,474 violations), API on the real DB, app wired (`npm run dev`). Query guide: docs/QUERIES.md. Landing page later (Rafay).
- Previous: 2 + 5a (app frontend on mock data); brief docs/APP_BUILD_BRIEF.md. 1D (design-lab/app-ui.html) done; brief docs/APP_UI_BRIEF.md. The effects
  lab (1C, docs/LAB_BRIEF.md) is done apart from noted follow-ups. Landing page comes later.
- FX lab: `npm run dev` then http://localhost:5173/fx (library) and http://localhost:5173/fx/composer.
  Tests: `npm run test:a11y` (axe + reduced motion + overflow per component; `FX_IDS=H01` filters),
  `npm run test:contrast -w @safeplate/frontend`.
- Research tooling: research/BRIEF-1B.md (rules for research agents), research/TRACE.md (motion
  tracer `trace.ts` + `compare.ts`). Raw output in research/{catalog,traces,showcase,compare} (gitignored).
- Builder contract: frontend/src/fx/README.md (slots, kit, a11y, anti-generic check, accuracy loop).
- Phase 1B usage rule overrides (no batching/caps/Sonnet-only) applied to Phase 1B only.
- Phase 1B scope cut (2026-11-27): 23-component final set in docs/PHASE_1B_BRIEF.md; the rest parked on
  branch `parked-phase1b`. Run rules: ≤ 3 agents at once; Sonnet for research/measurement agents, Opus for
  building + critique; update this file after each finished component. Loop notes per component:
  research/loop/<ID>.md (local).
- Phase 2 must also: keep the contrast gate green; drop @fontsource-variable/geist if the lab chrome goes.
- Project root: C:\Users\rafay\safeplate-boston (outside OneDrive on purpose; see DECISIONS.md).
- Proposal + ER PDFs: C:\Users\rafay\Downloads\SafePlate_Boston_Proposal_with_ER.pdf (reconcile
  schema field names in Phase 3; the ER file wins).
- Picks format: `palette=2 type=B theme=light nav=A home=C nearby=B detail=A alerts=C`

## Phase 1: repo, docs, design research, Style Lab
- [x] git init, npm workspaces (shared, backend, frontend), .gitignore, .env.example, .nvmrc
- [x] Project rules, docs/ARCHITECTURE.md, docs/SECURITY.md, docs/ACCESSIBILITY.md, docs/PLAN.md
- [x] Design-research brief
- [x] Design research via subagent → docs/DESIGN_RESEARCH.md (research/study.ts)
- [x] docs/DECISIONS.md + ADR-001..004 (Accepted)
- [x] README.md (teammate setup)
- [x] shared/: zod schemas + types for every API request/response
- [x] frontend/ scaffold (Vite, React, Router, Query, Tailwind tokens, Motion, Lenis, Leaflet)
- [x] Mocks: 12 fictional restaurants, typed by shared/
- [x] 5 palettes (light + dark, contrast ratios computed) + 3 type pairings (Fontsource)
- [x] Style Lab viewer (pickers, tabs, Both/Desktop/Mobile iframes, Expand, Choose, picks drawer)
- [x] 15 variants: nav A–C, home A–C, nearby A–C, detail A–C, alerts A–C
- [x] DDR-001..008 (Proposed)
- [x] typecheck + build pass (shared, frontend); axe = 0 violations (viewer + every preview, desktop + mobile)
- [x] docs/THIRD_PARTY_LICENSES.md generated; npm audit --omit=dev clean
- [x] Commit; dev server running; reply with URL, palettes, top-3 techniques, "Waiting for your picks."

## Phase 1B: effects library + landing composer (superseded 2026-11-27 by Phase 1C, except E01, F1a, F1b, E14)
Rule changes logged in DECISIONS.md (GSAP/Three/Lenis/photography/Fontshare/perf 80). Each component:
built from its Effects catalog entry, traced and compared with the reference (≤ ~10 %), ≥ 2 revision
passes incl. the anti-generic critique, axe + reduced-motion checks, committed.
### Setup
- [x] Rule changes: project rules, ARCHITECTURE 4.7 + 4.10, DECISIONS log
- [x] Deps: gsap 3.15.1 + @gsap/react, three 0.187; research: sharp, lighthouse
- [x] Motion tracer + compare tool (research/trace.ts, compare.ts; validated on known ground truth)
- [x] /fx lab, /fx/view/:id, /fx/composer, /fx/compose, /fx/palette/:id, /fx/type/:id; dev-only Reference vs ours
- [x] fx kit (env, GSAP+Lenis bridge, gates, pause, copy, mocks), builder contract, fx tests
- [x] Old Style Lab removed (T05 kept as N00)
- [x] Research: Track A + Kind 50 + Track B + Dribbble catalog (Behance robots-blocked); Effects catalog in DESIGN_RESEARCH.md (final set on main; all 71 references on parked-phase1b; generator research/catalog-md.cjs)
- [x] Photography (docs/IMAGE_CREDITS.md, public/media, fx/media/manifest.ts) + <Photo>/<InlineVideo>
### Color (7 palettes)
- [x] D1 Night Market · [x] D2 Cobalt Press · [x] D3 Oxblood (duotones)
- [x] A1 Stainless · [x] A2 Back Bay · [x] A3 Harbor Night · [x] A4 Pistachio (two + accent)
- [x] Status sticker system (scripts/status-colors.ts; contrast gate 28/28)
### Type (6 pairings)
- [x] 1 Public Record · [x] 2 City Signal · [x] 3 Kinetic Gothic · [x] 4 Swiss Grail · [x] 5 Sharp Plate · [x] 6 Long Read (fonts load; specimens at /fx/type/:id)
**Lab redirect 2026-11-27:** Rafay keeps E01, F1a, F1b, E14 (D1 palette); every other unchecked item below is
superseded by the Phase 1C lab (WIP parked on branch `parked-scope-cut`; earlier work on `parked-phase1b`).
**Scope cut 2026-11-27** (docs/PHASE_1B_BRIEF.md "Scope cut"): 23 components, full quality loop each.
Parked items keep their partial work + research on branch `parked-phase1b`; they are not done.
### Heroes
- [ ] H01 collage around giant wordmark (Kind 50) · [ ] H02 inline photo pills (Kind 50) · [ ] H06 video through type (David Alaba)
- H03, H04, H05, H07, H08: parked (branch parked-phase1b)
### Navigation
- [x] N00 (Phase 1 T05 baseline)
- [ ] N01 floating nav card (Dapper) · [ ] N02 overlay menu + burger morph (Duten)
- N03, N04, N05, N06: parked (branch parked-phase1b)
### Effects
- [x] E01 preloader · [ ] E03 (Kind 50 video stills) · [ ] E06 stacking cards (Get Hyped) · [ ] E07 zoom-through (Telescope)
- [x] E09 (Kind 50 index) · [ ] E10 curtain transition (Snellenberg) · [x] E12 marquee · [ ] E14 (Kind 50 wheel) · [ ] E16 sticker footer (Truus)
- E02, E04, E05, E08, E11, E13, E15: parked (branch parked-phase1b)
### Features
- [ ] F1a · [ ] F1b · [ ] F2a · [ ] F3a · [ ] F4b · [ ] F5b · [ ] F6b · [ ] F7b · [ ] F8a
- F2b, F3b, F4a, F5a, F6a, F7a, F8b: parked (branch parked-phase1b)
### Wrap-up
- [ ] 3 example builds in the composer, whole-page critique, fixes
- [ ] Lighthouse mobile ≥ 80 perf / 100 a11y on the assembled page
- [ ] DDR-001..005 Superseded (DDR-003 except T05); DDR-009..012, ADR-012, ADR-013
- [ ] THIRD_PARTY_LICENSES (GSAP exception, fonts table), licenses script; typecheck, build, tests; commit
- [ ] Reply (scope-cut format): composer URL, one line per component (signature move, reference, match), 3 build lines; then STOP

## Phase 1C: one-page effects lab → picks → final site  ← current
Brief: docs/LAB_BRIEF.md. Plan: research → design-lab/index.html (~30 numbered effects, preview index, type +
icon options, pick + notes + "Copy my picks") → Rafay picks → React build. Run rules: ≤ 3 agents at once;
Sonnet for research/measurement, Opus for building + critique; commit after each batch.
### Step 0
- [x] WIP parked on branch parked-scope-cut; docs/LAB_BRIEF.md (verbatim prompt + project brief + copy deck)
### Research
- [x] R1 site studies: 15 measured sites in depth (effects, transitions, how built) in DESIGN_RESEARCH.md; new records REF-E08, REF-E16, REF-N05
- [x] R2 gap fill: 3 new sites (Jesper Landberg, Aino, La boîte à slides) → 18 sites studied in depth
- [x] R3 type (5 options) + icons (5 sets), licenses checked (research/lab/type-icons.json; Remix rejected, MDI flagged)
### Lab (design-lab/)
- [x] Shell: index.html, lab.css, lab.js (registry, index previews, picks bar, toggles), qa/shoot.mjs
- [x] Typography section · [x] Icons section (from R3)
- [ ] Heroes (6) · [ ] Scroll sections (5) · [ ] Transitions (4) · [ ] Data/app (6)
- [ ] Navigation (4) · [ ] Cursor/hover (3) · [ ] Footer (1) · [ ] Gap-fill (2–3)
- [x] Palette (7 app palettes) + light/dark Mode switchers (Rafay asked to test colours)
- [ ] App screens (Rafay, 2026-11-28: after the effects): Search + filters, Restaurant detail (inspection story + risk score), Following + alerts, Insights, Chain comparison, Sign in, at 1440 + 390, following the palette/type/icon switchers, pick + notes
- [ ] Full-page QA (desktop + mobile, overlap/overflow, previews, copy-picks); open in Chrome; report and wait
### After picks (when Rafay says)
- [ ] Final site in the React app with the picks + E01/F1a/F1b/E14, chosen type + icons; trace loop on picks; WCAG; commit

## Phase 1D: app UI options (functional screens)
Brief: docs/APP_UI_BRIEF.md. DoorDash-like patterns, A1 Stainless light default, mobile + desktop.
- [x] Research: DoorDash blocked headless access (403, not evaded); SafePlate spec from known patterns (research/app-ui/doordash-patterns.md)
- [x] Shell: design-lab/app-ui.html (option/screen/viewport tabs, palette/mode/type/icon switchers, pick + notes, Copy my picks)
- [x] Home ×3 options (A Feed, B Map + list, C Compact) · [x] Restaurant detail ×3 options
- [x] Nearby map · [x] Search + filters · [x] Following + alerts · [x] Insights · [x] Account / Sign in
- [x] Motion layer (Rafay): slide push/pop, card zoom in/out, tab cross-fade, shimmer skeletons, desktop progress bar, collapsible rail, Phosphor fill-active icons (+ Fluent option)
- [x] Critique 1 + fix pass (motion, map/home-b/c/nearby, restaurant a/b/c)
- [x] Options D Timeline rows, E Guide, F My Places (other restaurant apps; Rafay 2026-12-02)
- [x] Rafay picks (2026-12-02): A1 light, T5 Open Gauge, I2 Tabler, + lab F1a and fx 21 re-rank; Home A+D slots, Restaurant A+D timeline (main-session call, DECISIONS)
- [ ] Full QA of the lab page: superseded by QA of the React build (Phase 2 + 5a)
- Lab follow-ups: [x] accent-ground pass (09, 11–15, 23, 25, 29, 32: ≤ 6 % bright lime); critique-4 (26–32) fixes deferred; lab S4–S6 superseded by this page

## Phase 2 + 5a: app frontend on mock data  ← current (brief docs/APP_BUILD_BRIEF.md)
- [x] Deps: @tabler/icons-react 3.55.0, @fontsource-variable/geologica, @fontsource-variable/suse-mono
- [x] Foundation A: tokens (A1 light/dark), T5 fonts, Tabler Icon, app shell (rail, top bar, tab bar), nav motion, progress bar, skeletons, core ui/ components, routes
- [x] Foundation B: data/ (SafePlateApi mirroring shared/api.ts, canonical mock roster, latency, TanStack hooks, mock session)
- [x] Screens 1: Home (A + D slots), Nearby (F1a), Re-rank finder (/choose)
- [x] Screens 2: Restaurant (A + D timeline), Chain comparison, Search
- [x] Screens 3: Following + Alerts, Insights, Account / Login / Register, Privacy / About / Terms, Admin demo, 404
- [x] QA (1440 + 390: axe, overflow, motion, reduced motion) + critique (research/app-build/critique-1.md) + fix pass
- [x] Proposal features restored: reviews on Restaurant, violation-type filter (cited / not cited), Insights recovery card
- Later (needs Phase 4): settings API for email-alert preference (in memory now), forgot/change password, download my data
- [x] docs/DESIGN_SYSTEM.md; typecheck, build, tests; commit + push

## Phase 2: apply picks
- [ ] Record the build line in DECISIONS.md; DDR-006..012 → Accepted (reasons, tweaks)
- [ ] Design tokens (color, type, spacing, radius, shadow, motion) in frontend/src/styles
- [ ] docs/DESIGN_SYSTEM.md: tokens, type scale, core components × states (default, hover, focus, active, disabled, loading, error)
- [ ] Core components + nav + chosen fx components promoted from src/fx into src/components
- [ ] Delete unchosen fx components (keep /fx only if still useful; otherwise remove routes)
- [ ] typecheck, build, axe; commit

## Phase 3: database + ETL (prereqs: MySQL running, 00_users.sql applied by Rafay, .env filled, CSVs in data/raw/)
- [ ] Check the license line on both Analyze Boston dataset pages once; log in DECISIONS.md (proposal says PDDL)
- [x] db/setup/00_users.sql + `npm run setup:env` (random secrets) + `npm run db:users` (gitignored .local.sql) · [x] Rafay ran it as root (2026-12-03)
- [x] Profile CSVs (pandas summaries): 907,582 rows, 20 result codes, city field = mailing city (ZIP-first neighborhoods)
- [x] Reconcile field names with the ER PDF (DECISIONS 2026-12-03)
- [x] db/schema 01_tables, 02_lookups, 03_indexes, 04_views, 05_procedures, 06_triggers · [x] applied + every procedure smoke-tested and timed
- [x] scripts/db-reset.mjs (`db:reset`, `db:code`, `db:reset:test`; option file from .env, deleted after)
- [x] etl/load.py (venv, pinned requirements, PyMySQL executemany, idempotent, @disable_alerts, mapping CSVs, summary; dry run OK) · [x] real load (77 s) · [x] re-run is idempotent
- [x] db/queries/ 13 showcase queries · [x] docs/QUERIES.md (plain-English guide) · [x] all 13 run against the loaded DB
- [x] Risk-score constant calibrated (K = 40); recovery + risk queries tuned with EXPLAIN ANALYZE; pip-audit clean; commit

## Phase 4: API + security (done 2026-12-03)
- [x] backend/src/db (pool, helpers, queries.ts, error mapping), env.ts (zod)
- [x] Fastify plugins: establishments, chains, insights, auth, me, admin; health (+ GET /violation-types)
- [x] Security controls in docs/SECURITY.md (sessions, CSRF, rate limits, helmet/CSP, redaction)
- [x] Vitest + inject tests incl. all security tests; separate test DB (100 pass)
- [x] seed-admin; decisions logged in DECISIONS.md (no separate ADR files); npm audit clean; commit

## Phase 5: frontend screens wired to the API
- [x] Home, Nearby, Search & filters, Restaurant detail, Chain comparison, Insights, Following & Alerts, Login/Register, Privacy, About/Terms, Admin demo
- [x] TanStack Query hooks on shared/ types; skeleton/empty/error states; route titles + focus; production build defaults to the real API
- [x] axe on every route against the real data (`npm run test:e2e`), prod build + CSP checked; commit
- [ ] dev:https for LAN geolocation testing on a phone

## Phase 6: polish
Rafay's review, 2026-12-03:
- [x] Nearby: the tile's tick sat under the distance badge (also on the phone Restaurant hero and the round plates in Help me choose)
- [x] Pictures: no logos; cuisine photos for ~60% (8 new cuisine groups, 13 new Unsplash photos), a general meal photo for the rest
- [x] Smarter search (filler words, &, apostrophes, words match cuisine/neighborhood/street, SOUNDEX close spellings, similar names) + suggestions while typing (sp_suggest)
- [x] Wide desktop: layout fills screens up to 2400 px, grids gain columns, nothing clipped from 768 to 2560 px
- [x] Lottie research (research/app-ui/lottie-usage.md) · [ ] Rafay: approve the Lottie Simple License + lottie-web, pick animations
- [ ] Home phone search field: suggestions too
- [ ] PWA (vite-plugin-pwa, no API/tile caching), Lighthouse mobile ≥ 80 perf / 100 a11y (ADR-012)
- [x] Admin demo of the alert trigger · [x] README for first-time readers (2026-12-03)
- [ ] Later: settings API for the email-alert preference, forgot/change password, download my data
- [ ] Landing page (E01 preloader, E14 wheel, F1b) when Rafay says
- [ ] Final pass vs docs/SECURITY.md, docs/ACCESSIBILITY.md, and 4.10 licenses/legal; commit

## Phase 7: launch on Cloudflare (2026-12-13, ADR-014)
- [x] Nearby radius ring (dashed, distance on the top edge, map fits it)
- [x] D1 schema + lookups (d1/), ETL `--sqlite`, d1-build (derive + snapshots + export); parity with MySQL measured
- [x] Worker API on Hono (all routes), sessions, CSRF, Google OIDC (PKCE), admin role from ADMIN_EMAILS
- [x] Cost guards: rate limits, CPU cap, sampled logs, spend guard (cron) + kill flag
- [x] Frontend: Continue with Google, demo sign-in on sample data, copy (account, privacy, terms)
- [x] Worker tests (Vitest + local D1, 30 pass); Playwright suites updated; MySQL code removed from main
- [x] Google Maps on Nearby (lazy, one map per visit, OSM fallback) + page CSP (_headers)
- [x] Docs: DEPLOY, SECURITY, README, project rules, ADR-014
- [ ] Rafay: Workers Paid + subdomain; Google OAuth client; Maps key (referrer + API restriction, daily quota), Map ID; CF API token
- [x] D1 `safeplate` created (ENAM) with schema + lookups
- [ ] Import the data, set secrets, APP_ORIGIN + BILLING_DAY, deploy; check sign-in, the map and the guard's log line
- [x] City data refresh that keeps users' rows: `npm run d1:refresh` (diff on natural keys, alerts fire, guards; 6 tests +
      a stale-copy run on the full data); monthly reminder issue. Download stays manual (robots.txt + Turnstile)
- [ ] Retake README screenshots (sign-in screen changed); re-render or retire the course C4 diagrams
- [ ] Custom domain (Cache API + WAF rules), then edge caching for public GETs
