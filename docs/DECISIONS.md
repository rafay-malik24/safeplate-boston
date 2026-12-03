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
| [ADR-001](decisions/architecture/ADR-001-typescript-fastify.md) | TypeScript + Fastify instead of Flask | Accepted |
| [ADR-002](decisions/architecture/ADR-002-handwritten-sql.md) | Handwritten SQL, no ORM | Accepted |
| [ADR-003](decisions/architecture/ADR-003-workspaces-shared-zod.md) | npm workspaces + shared zod schemas | Accepted |
| [ADR-004](decisions/architecture/ADR-004-responsive-web-pwa.md) | Responsive web app + PWA | Accepted |
| ADR-005 | Keys and joins (license_no, surrogate inspection IDs, property ID + name join) | Phase 3 |
| ADR-006 | Risk score and recovery as views | Phase 3 |
| ADR-007 | Trigger-based alerts with bulk-load guard | Phase 3 |
| ADR-008 | Nearby search: bounding box + ST_Distance_Sphere | Phase 3 |
| ADR-009 | mysql2 pool and prepared statements | Phase 4 |
| ADR-010 | Server-side sessions, bcrypt 12, CSRF | Phase 4 |
| ADR-011 | OpenStreetMap tiles, no tile caching (+ Leaflet wrapper, see log) | Phase 5 |
| [ADR-012](decisions/architecture/ADR-012-gsap-three-webgl.md) | GSAP + Three.js and the WebGL performance strategy | Accepted |
| [ADR-013](decisions/architecture/ADR-013-font-licensing-hosting.md) | Font licensing and hosting | Accepted |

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
  CLAUDE.md cost-saving usage rules were suspended for Phase 1B only and stay in the file.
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
