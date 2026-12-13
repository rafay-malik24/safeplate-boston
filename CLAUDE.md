# SafePlate Boston

Restaurant inspection tracker on the City of Boston's Food Establishment Inspections and Active Food Establishment
Licenses datasets (Analyze Boston). Began as a CS 3200 group project (Rafay Malik + Yaser Yusuf); the course is done
and the graded MySQL version is frozen at tag `course-final`. Since 2026-12-13 it is being launched for real users on
Cloudflare (docs/DEPLOY.md). Responsive web app (installable PWA planned).

**Read docs/PLAN.md first.** It holds the current phase, open TODOs, and resume notes.
Decisions: docs/DECISIONS.md (log + index of docs/decisions/{design,architecture}/).

## Stack
Cloudflare Workers Paid: one Worker (Hono, TypeScript) serves the React build as static assets + /api/v1 ·
D1 (SQLite, plain SQL in d1/, no ORM; derived values stored per data load, data-wide answers as SNAPSHOT JSON) ·
Google OpenID Connect sign-in only · Google Maps on Nearby (Leaflet/OSM fallback) · zod schemas in shared/ ·
React + Vite + React Router + TanStack Query + Tailwind (CSS-variable
tokens) + GSAP (`@gsap/react` useGSAP: Flip re-rank, preloader, name pop) + Motion (`motion/react`) +
Leaflet/OSM (own thin wrapper) · Python + pandas ETL → SQLite build (worker/scripts/d1-build.ts) → D1.
Division of labor: GSAP for scroll choreography and timelines, Motion for UI micro-interactions,
never both on one element (ADR-012).

## Folder map
- shared/ zod schemas + types for every API request/response (used by the worker and frontend)
- frontend/ React app (screens in src/screens, UI kit in src/ui, API client + sample data in src/data, photos in src/media)
- worker/ Cloudflare Worker: src/ (app, routes, session, Google sign-in, guard.ts spend guard, data/ derive + catalog +
  snapshots), scripts/ (d1-build, d1-refresh + refresh-core: new CSVs → live D1 keeping users' rows), test/ (Vitest on
  a local D1), wrangler.jsonc · d1/ schema.sql + lookups.sql · .github/workflows/ (monthly data-refresh reminder issue)
- etl/ Python loader (`--sqlite PATH` for the D1 build) + mapping CSVs
- docs/ DEPLOY, ARCHITECTURE, QUERIES (course version), SECURITY, ACCESSIBILITY, DESIGN_SYSTEM, DECISIONS (+ decisions/ ADRs, DDRs), PLAN,
  IMAGE_CREDITS, THIRD_PARTY_LICENSES, images/ (logo, C4 diagrams, screenshots)
- The effects lab (design-lab/, frontend/src/fx, /fx routes), design research (research/, DESIGN_RESEARCH.md) and
  the phase briefs are archived on branch `archive/effects-lab` (2026-12-04), not on main.

## Usage rules
- Never cat or open files in data/raw/. Inspect with `head -n 5`, `wc -l`, or a short pandas
  script printing only shape, columns, dtypes, null counts, top-15 value counts.
- Every exploratory SQL query uses LIMIT 20 or less.
- Creating Cloudflare resources and deploying are allowed for this project (Rafay, 2026-12-13). Never delete a D1
  database or production data without asking. Rafay adds payment methods and creates Google Cloud keys himself.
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
- Schema is plain SQL in d1/ (no ORM, query builder or generated schema). Derived values live in
  worker/src/data/derive.ts + snapshots.ts and are written per data load; keep them in parity with the course SQL.
- Bound parameters only (`?`; a list is one JSON parameter via json_each; executemany in ETL); enums for sort/filter.
- Cost safety: every new route must be cheap in D1 rows read (use the catalog, snapshots or indexed lookups), stay
  under the 200 ms CPU cap, and sit behind the rate limits. Don't remove the spend guard or the Maps key limits.
- No hardcoded secrets anywhere (tests and seeds included); env validated with zod at startup.
- Google sign-in only (code + PKCE, signed state/nonce, ID-token claims checked; accounts keyed by `sub`); the admin
  role only from ADMIN_EMAILS. No passwords anywhere.
- Server-side sessions (SHA-256 of a 32-byte token stored), HttpOnly + SameSite=Lax + __Host-/Secure in
  prod; rotate on login; CSRF token + Origin check on every state change; object-level checks
  (`WHERE id = ? AND user_id = ?`) on user-owned rows. Rate-limit auth and writes. Strict CSP (API in
  worker/src/app.ts, pages in frontend/public/_headers).
- Location is used per request only: never stored or logged. Logs never hold cookies, tokens, bodies or query strings.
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
  Google Maps: keep Google's logo and terms visible; the browser key stays referrer- and API-restricted with a quota.
- Performance: Lighthouse mobile ≥ 80 performance (effects trade-off, ADR-012), accessibility 100.
- Never use dangerouslySetInnerHTML; CSV and user data render as plain text.

## Commands
`npm install` · `npm run dev` (wrangler dev :8787 on the local D1 + app http://localhost:5173) · `npm run dev:mock` (app on
sample data) · `npm run d1:build` (ETL → derive → snapshots → data/build/) · `npm run d1:local` ·
`npm run d1:refresh` (after downloading new CSVs: diff + apply to the live D1; `-- --dry-run` first) · `npm run typecheck` ·
`npm run build` · `npm run test:api` (Worker, Vitest + local D1) · `npm run test:a11y` · `npm run test:e2e` (real stack) ·
`npm run licenses` · `npm run deploy`. Deploy guide: docs/DEPLOY.md.

## Compact instructions
When compacting, keep: the current phase, open TODOs from docs/PLAN.md, decisions made (and
their IDs), and user picks. Drop file contents and command output.
