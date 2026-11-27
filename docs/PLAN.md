# SafePlate Boston: Plan

Read this first in every session. Each phase ends with a ≤10-line summary, updated checkboxes,
its decision records (docs/decisions/), and a git commit. Rafay runs /clear between phases.

## Resume notes (update as you go)
- Current phase: **1B (effects library + composer) in progress**. Do NOT start Phase 2 until Rafay
  pastes a build line from /fx/composer.
- FX lab: `npm run dev` then http://localhost:5173/fx (library) and http://localhost:5173/fx/composer.
  Tests: `npm run test:a11y` (axe + reduced motion + overflow per component; `FX_IDS=H01` filters),
  `npm run test:contrast -w @safeplate/frontend`.
- Research tooling: research/BRIEF-1B.md (rules for research agents), research/TRACE.md (motion
  tracer `trace.ts` + `compare.ts`). Raw output in research/{catalog,traces,showcase,compare} (gitignored).
- Builder contract: frontend/src/fx/README.md (slots, kit, a11y, anti-generic check, accuracy loop).
- Phase 1B usage rule overrides (no batching/caps/Sonnet-only) applied to Phase 1B only.
- Phase 2 must also: keep the contrast gate green; drop @fontsource-variable/geist if the lab chrome goes.
- Project root: C:\Users\rafay\safeplate-boston (outside OneDrive on purpose; see DECISIONS.md).
- Proposal + ER PDFs: C:\Users\rafay\Downloads\SafePlate_Boston_Proposal_with_ER.pdf (reconcile
  schema field names in Phase 3; the ER file wins).
- Picks format: `palette=2 type=B theme=light nav=A home=C nearby=B detail=A alerts=C`

## Phase 1: repo, docs, design research, Style Lab
- [x] git init, npm workspaces (shared, backend, frontend), .gitignore, .env.example, .nvmrc
- [x] CLAUDE.md, docs/ARCHITECTURE.md, docs/SECURITY.md, docs/ACCESSIBILITY.md, docs/PLAN.md
- [x] .claude/agents/design-researcher.md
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

## Phase 1B: effects library + landing composer  ← current
Rule changes logged in DECISIONS.md (GSAP/Three/Lenis/photography/Fontshare/perf 80). Each component:
built from its Effects catalog entry, traced and compared with the reference (≤ ~10 %), ≥ 2 revision
passes incl. the anti-generic critique, axe + reduced-motion checks, committed.
### Setup
- [x] Rule changes: CLAUDE.md, ARCHITECTURE 4.7 + 4.10, DECISIONS log
- [x] Deps: gsap 3.15.1 + @gsap/react, three 0.187; research: sharp, lighthouse
- [x] Motion tracer + compare tool (research/trace.ts, compare.ts; validated on known ground truth)
- [x] /fx lab, /fx/view/:id, /fx/composer, /fx/compose, /fx/palette/:id, /fx/type/:id; dev-only Reference vs ours
- [x] fx kit (env, GSAP+Lenis bridge, gates, pause, copy, mocks), builder contract, fx tests
- [x] Old Style Lab removed (T05 kept as N00)
- [ ] Research: Track A + Kind 50 + Track B + Behance/Dribbble catalog; Effects catalog in DESIGN_RESEARCH.md
- [x] Photography (docs/IMAGE_CREDITS.md, public/media, fx/media/manifest.ts) + <Photo>/<InlineVideo>
### Color (7 palettes)
- [x] D1 Night Market · [x] D2 Cobalt Press · [x] D3 Oxblood (duotones)
- [x] A1 Stainless · [x] A2 Back Bay · [x] A3 Harbor Night · [x] A4 Pistachio (two + accent)
- [x] Status sticker system (scripts/status-colors.ts; contrast gate 28/28)
### Type (6 pairings)
- [x] 1 Public Record · [x] 2 City Signal · [x] 3 Kinetic Gothic · [x] 4 Swiss Grail · [x] 5 Sharp Plate · [x] 6 Long Read (fonts load; specimens at /fx/type/:id)
### Heroes
- [ ] H01 collage around giant wordmark (Kind 50) · [ ] H02 inline photo pills (Kind 50)
- [ ] H03 · [ ] H04 · [ ] H05 · [ ] H06 · [ ] H07 · [ ] H08
### Navigation
- [x] N00 (Phase 1 T05 baseline)
- [ ] N01 · [ ] N02 · [ ] N03 · [ ] N04 · [ ] N05 · [ ] N06
### Effects
- [x] E01 · [ ] E02 · [ ] E03 (Kind 50 video stills) · [ ] E04 · [ ] E05 · [ ] E06 · [ ] E07 · [ ] E08
- [ ] E09 (Kind 50 index) · [ ] E10 · [ ] E11 · [x] E12 · [ ] E13 · [ ] E14 (Kind 50 wheel) · [ ] E15 · [ ] E16
### Features
- [ ] F1a · [ ] F1b · [ ] F2a · [ ] F2b · [ ] F3a · [ ] F3b · [ ] F4a · [ ] F4b
- [ ] F5a · [ ] F5b · [ ] F6a · [ ] F6b · [ ] F7a · [ ] F7b · [ ] F8a · [ ] F8b
### Wrap-up
- [ ] 3 example builds in the composer, whole-page critique, fixes
- [ ] Lighthouse mobile ≥ 80 perf / 100 a11y on the assembled page
- [ ] DDR-001..005 Superseded (DDR-003 except T05); DDR-009..012, ADR-012, ADR-013
- [ ] THIRD_PARTY_LICENSES (GSAP exception, fonts table), licenses script; typecheck, build, tests; commit
- [ ] Reply: URLs, per-component lines, palettes, pairings, 3 build lines, calls, "Waiting for your build."

## Phase 2: apply picks
- [ ] Record the build line in DECISIONS.md; DDR-006..012 → Accepted (reasons, tweaks)
- [ ] Design tokens (color, type, spacing, radius, shadow, motion) in frontend/src/styles
- [ ] docs/DESIGN_SYSTEM.md: tokens, type scale, core components × states (default, hover, focus, active, disabled, loading, error)
- [ ] Core components + nav + chosen fx components promoted from src/fx into src/components
- [ ] Delete unchosen fx components (keep /fx only if still useful; otherwise remove routes)
- [ ] typecheck, build, axe; commit

## Phase 3: database + ETL (prereqs: MySQL running, 00_users.sql applied by Rafay, .env filled, CSVs in data/raw/)
- [ ] Check the license line on both Analyze Boston dataset pages once; log in DECISIONS.md (proposal says PDDL)
- [ ] db/setup/00_users.sql (safeplate_app, safeplate_migrator; Rafay runs as root)
- [ ] Profile CSVs via Sonnet subagent (usage rules): columns, severity format, city vs ZIP, missing lat/lng, result codes
- [ ] Reconcile field names with the ER PDF
- [ ] db/schema 01_tables, 02_lookups, 03_indexes, 04_views, 05_procedures, 06_triggers
- [ ] scripts/db-reset (option file from .env, gitignored)
- [ ] etl/ (venv, pinned requirements, chunked executemany, idempotent, @disable_alerts, chain_overrides.csv, load summary)
- [ ] db/queries/ showcase queries
- [ ] ADR-005..008; pip-audit clean; commit

## Phase 4: API + security
- [ ] backend/src/db (pool, helpers, queries.ts, error mapping), env.ts (zod)
- [ ] Fastify plugins: establishments, chains, insights, auth, me, admin; health
- [ ] Security controls in docs/SECURITY.md (sessions, CSRF, rate limits, helmet/CSP, redaction)
- [ ] Vitest + inject tests incl. all security tests; separate test DB
- [ ] scripts/seed-admin; ADR-009, ADR-010; npm audit clean; commit

## Phase 5: frontend screens wired to the API
- [ ] Home, Nearby, Search & filters, Restaurant detail, Chain comparison, Insights, Following & Alerts, Login/Register, Privacy, About/Terms, Admin demo
- [ ] TanStack Query hooks on shared/ types; skeleton/empty/error states; route titles + focus
- [ ] dev:https for LAN geolocation testing; ADR-011; axe; commit

## Phase 6: polish
- [ ] PWA (vite-plugin-pwa, no API/tile caching), Lighthouse mobile ≥ 80 perf / 100 a11y (ADR-012)
- [ ] Admin demo of the alert trigger; README setup pass for Yaser
- [ ] Final pass vs docs/SECURITY.md, docs/ACCESSIBILITY.md, and 4.10 licenses/legal; commit
