# SafePlate Boston

CS 3200 (Database Design) group project, Northeastern (Rafay Malik + Yaser Yusuf). Restaurant
inspection tracker on the City of Boston's Food Establishment Inspections and Active Food
Establishment Licenses datasets (Analyze Boston). Responsive web app (installable PWA planned, Phase 6).

**Read docs/PLAN.md first.** It holds the current phase, open TODOs, and resume notes.
Decisions: docs/DECISIONS.md (log + index of docs/decisions/{design,architecture}/).

## Stack
MySQL 8 (all logic in plain SQL files, no ORM) · Node 24 LTS + TypeScript · Fastify API (/api/v1) ·
zod schemas in shared/ · React + Vite + React Router + TanStack Query + Tailwind (CSS-variable
tokens) + GSAP (`@gsap/react` useGSAP: Flip re-rank, preloader, name pop) + Motion (`motion/react`) +
Leaflet/OSM (own thin wrapper) · Python + pandas + PyMySQL ETL.
Division of labor: GSAP for scroll choreography and timelines, Motion for UI micro-interactions,
never both on one element (ADR-012).

## Folder map
- shared/ zod schemas + types for every API request/response (used by backend and frontend)
- frontend/ React app (screens in src/screens, UI kit in src/ui, API client + sample data in src/data, photos in src/media)
- backend/ Fastify API · etl/ Python loader (PyMySQL) + mapping CSVs
- db/setup (00_users.sql, run as root by Rafay) · db/schema (01–06) · db/queries (showcase)
- docs/ ARCHITECTURE, QUERIES, SECURITY, ACCESSIBILITY, DESIGN_SYSTEM, DECISIONS (+ decisions/ ADRs, DDRs), PLAN,
  IMAGE_CREDITS, THIRD_PARTY_LICENSES, images/ (logo, C4 diagrams, screenshots)
- The effects lab (design-lab/, frontend/src/fx, /fx routes), design research (research/, DESIGN_RESEARCH.md) and
  the phase briefs are archived on branch `archive/effects-lab` (2026-12-04), not on main.

## Usage rules
- Never cat or open files in data/raw/. Inspect with `head -n 5`, `wc -l`, or a short pandas
  script printing only shape, columns, dtypes, null counts, top-15 value counts.
- Every exploratory SQL query uses LIMIT 20 or less.
- Web research goes through a subagent that follows robots.txt, keeps >= 2 s between page loads and never
  evades bot protection (the old rules: research/BRIEF-1B.md on branch archive/effects-lab).
- Don't re-read files you just wrote or print whole files back. Summarize changes in ≤10 lines.
- Install dependencies in one batch per phase. Verify with typecheck, build, and tests instead of
  repeatedly launching servers. Run only the tests for what changed, in quiet mode.
- No agent teams. Subagents only for verbose work (design research, profiling raw data), on
  Sonnet, returning short summaries.
- Update docs/PLAN.md checkboxes after each major step. If a hook blocks with a usage-cap
  message, stop immediately and give a 5-line summary of where things stand.
- Don't ask questions unless truly blocked; make reasonable calls and log them (DECISIONS.md).
- Never run commands that prompt for a password or need sudo; give Rafay the exact command.
  Never print secrets or .env contents.
- Never commit .env, data/raw/, data/clean/, node_modules, or screenshots/frames (except the README images in
  docs/images/, which Rafay asked for).

## Non-negotiables (security, accessibility, licenses)
- SQL is graded: tables, constraints, indexes, views, procedures, triggers are plain SQL files in db/ (no ORM, query builder or generated schema).
  No ORM/query builder. Don't recompute in TS what a view/procedure computes.
- Parameterized queries only (`?` + pool.execute; executemany in ETL); identifier whitelists;
  multipleStatements off. API connects only as safeplate_app; never widen its grants.
- No hardcoded secrets anywhere (tests and seeds included); env validated with zod at startup.
- bcrypt cost 12; passwords 12 chars min, 72 UTF-8 bytes max; generic login errors + dummy compare.
- Server-side sessions (SHA-256 of a 32-byte token stored), HttpOnly + SameSite=Lax + Secure in
  prod; rotate on login; CSRF token + Origin check on every state change; object-level checks
  (`WHERE id = ? AND user_id = ?`) on user-owned rows. Rate-limit auth. Helmet + strict CSP.
- Location is used per request only: never stored or logged. pino redacts secrets.
- WCAG 2.2 AA everywhere: semantic landmarks, one h1, keyboard + visible 3:1 focus never hidden
  by sticky UI, 4.5:1 text, status = icon + label (never color alone), list equivalent for the
  map, buttons for every drag, aria-live for updates, prefers-reduced-motion,
  DOM/CSS animation transform/opacity only (canvas/WebGL may animate anything; canvases aria-hidden
  with a text equivalent, poster fallback, DPR cap 1 phone / 1.5 desktop), pause control for > 5 s
  motion, nothing flashes, native cursor always visible, 44px targets, 320px reflow. axe = 0 violations per phase.
- Licenses: MIT/ISC/BSD/Apache-2.0/Unlicense packages; ask before GPL/AGPL/unclear. Approved exception:
  GSAP + all plugins under GSAP's Standard "No Charge" License (ADR-012; the composer builder UI stays
  dev-only). No Motion+. Fonts: SIL OFL, plus Fontshare fonts under the ITF FFL loaded from Fontshare's
  servers, never committed (ADR-013). OSM tiles: attribution visible, no tile caching/prefetch.
  Photos: Unsplash/Pexels License only, AVIF/WebP in frontend/public/media, every image logged in
  docs/IMAGE_CREDITS.md; no logos, brand names, identifiable restaurants, or identifiable faces near a
  food-safety judgment. Restaurant names only as factual data. Credit "Data: City of Boston, Analyze Boston".
- Performance: Lighthouse mobile ≥ 80 performance (effects trade-off, ADR-012), accessibility 100.
- Never use dangerouslySetInnerHTML; CSV and user data render as plain text.

## Commands
`npm install` · `npm run dev` (API :3000 + app http://localhost:5173 on the real DB) · `npm run dev:mock` (app on sample
data) · `npm run db:reset` / `db:code` · `etl/.venv/Scripts/python -I etl/load.py` · `npm run seed:admin` ·
`npm run typecheck` · `npm run build` · `npm run test:api` · `npm run test:a11y` · `npm run test:e2e` (real stack) ·
`npm run licenses`. Query guide: docs/QUERIES.md.

## Compact instructions
When compacting, keep: the current phase, open TODOs from docs/PLAN.md, decisions made (and
their IDs), and user picks. Drop file contents and command output.
