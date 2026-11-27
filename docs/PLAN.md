# SafePlate Boston: Plan

Read this first in every session. Each phase ends with a ≤10-line summary, updated checkboxes,
its decision records (docs/decisions/), and a git commit. Rafay runs /clear between phases.

## Resume notes (update as you go)
- Current phase: **1 done; waiting for Rafay's picks** (pasting the picks line starts Phase 2).
- Style Lab: `npm run dev` then http://localhost:5173/style-lab. Tests: `npm run test:a11y` (axe + smoke), `npm run test:contrast -w @safeplate/frontend`.
- Phase 2 must also: uninstall unused Fontsource packages, decide Geist Mono for T14, keep the contrast gate green.
- Project root: C:\Users\rafay\safeplate-boston (outside OneDrive on purpose; see DECISIONS.md).
- Proposal + ER PDFs: C:\Users\rafay\Downloads\SafePlate_Boston_Proposal_with_ER.pdf (reconcile
  schema field names in Phase 3; the ER file wins).
- Picks format: `palette=2 type=B theme=light nav=A home=C nearby=B detail=A alerts=C`

## Phase 1: repo, docs, design research, Style Lab  ← current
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

## Phase 2: apply picks
- [ ] Record picks in DECISIONS.md; DDR-001..008 → Accepted (reasons, tweaks)
- [ ] Design tokens (color, type, spacing, radius, shadow, motion) in frontend/src/styles
- [ ] docs/DESIGN_SYSTEM.md: tokens, type scale, core components × states (default, hover, focus, active, disabled, loading, error)
- [ ] Core components + nav + chosen techniques promoted from Style Lab into src/components
- [ ] Delete unchosen variants (keep Style Lab only if still useful; otherwise remove route)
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
- [ ] PWA (vite-plugin-pwa, no API/tile caching), Lighthouse mobile ≥ 90 perf / 100 a11y
- [ ] Admin demo of the alert trigger; README setup pass for Yaser
- [ ] Final pass vs docs/SECURITY.md, docs/ACCESSIBILITY.md, and 4.10 licenses/legal; commit
