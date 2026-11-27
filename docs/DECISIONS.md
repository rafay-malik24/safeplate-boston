# SafePlate Boston: Decisions

One-line log for small calls, plus the index of decision records. Significant decisions get a
record in docs/decisions/ (MADR-style, ≤ 40 lines). Records are written once; later only their
status or changed lines are edited. Reversals mark the old record "Superseded by …".

## Index
### Design (docs/decisions/design/)
| ID | Title | Status |
|---|---|---|
| [DDR-001](decisions/design/DDR-001-color-palette.md) | Color palette and status colors | Proposed |
| [DDR-002](decisions/design/DDR-002-typography.md) | Typography | Proposed |
| [DDR-003](decisions/design/DDR-003-navigation.md) | Navigation (desktop + mobile) | Proposed |
| [DDR-004](decisions/design/DDR-004-motion.md) | Motion system | Proposed |
| [DDR-005](decisions/design/DDR-005-home-layout.md) | Home / landing layout | Proposed |
| [DDR-006](decisions/design/DDR-006-nearby-map-sheet.md) | Nearby map + list, bottom sheet | Proposed |
| [DDR-007](decisions/design/DDR-007-detail-risk-score.md) | Restaurant detail + risk-score visualization | Proposed |
| [DDR-008](decisions/design/DDR-008-alerts-following.md) | Alerts and following | Proposed |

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
