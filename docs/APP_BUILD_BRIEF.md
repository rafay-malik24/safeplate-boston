# Phase 2 + 5a brief: build the app frontend (mock data, API-ready)

## Rafay's request (2026-12-02, verbatim)
> ok so my picks
> SafePlate app UI picks (2026-12-02) · Palette viewed: A1 Stainless · light · Type T5 Open Gauge · Icons I2 Tabler Icons · Picked (0): none
> . I also like 2 features from the effects lab that I want in here. I want F1a Nearby map and photo + photo list from there
> and I also want the rerank feature in there. Get to building the entire app with these choices and start implementing the
> frontend as part of our plan and then let me know.

## Picks and calls
- Palette **A1 Stainless, light** default (frontend/src/design/palettes.ts; dark mode kept as a setting). Type **T5 Open Gauge**:
  Geologica (display + body; display weight 500, tracking -0.035em, `"SHRP" 100`) + SUSE Mono, self-hosted via
  @fontsource-variable/geologica + @fontsource-variable/suse-mono (OFL-1.1). Icons **I2 Tabler** via @tabler/icons-react
  (MIT), stroke 2 (1.75 at ≤ 20 px), filled variant for the active tab; name map = design-lab/type-icons.js I2 `map`.
- No Home/Restaurant option was ticked, so (logged in DECISIONS.md, cheap to swap):
  - **Home = option A Feed** (design-lab/ui/home-a.js) + option D's last-three-inspection slots on every card
    (home-d.js) + a "Help me choose" card that opens the **re-rank finder**.
  - **Restaurant = option A Store page** (restaurant-a.js, restaurant-parts.js) with option D's inspection timeline
    (restaurant-d.js) as the Inspections section.
  - **Nearby = F1a** map + photo list (frontend/src/fx/features/F1a, already React) re-skinned to A1 tokens, real data hooks.
  - **Re-rank finder** = design-lab/fx/21-re-rank.js (Vitra-style question card, GSAP Flip re-layout 1000 ms
    cubic-bezier(0.42,0,0.21,1) after 290 ms, scale 600 ms cubic-bezier(0.19,1,0.22,1)) ported to React, A1 tokens.
  - Search, Following + alerts, Insights, Account/Sign in: the single designs in design-lab/ui/*.js.
- Motion (Rafay, Phase 1D): Instagram-like slide push/pop, card-photo zoom into Restaurant, tab cross-fade, persistent
  chrome, first-visit shimmer skeletons, desktop top progress bar, collapsible desktop rail (smooth slide left).
  Exact timings/eases: design-lab/app-ui.js (`MS`, EASE_IOS cubic-bezier(0.32,0.72,0,1), EASE_OUT cubic-bezier(0.22,1,0.36,1)).
- Photos: the City data has none (see chat 2026-12-02). Every photo slot takes an optional URL and falls back to a
  designed tile (initials + result mark + neighborhood tint). Mock photos = licensed Unsplash/Pexels dish shots already in
  frontend/public/media (docs/IMAGE_CREDITS.md); never an identifiable restaurant.
- Data: mock adapter behind an interface that mirrors shared/src/api.ts 1:1, so Phase 4/5 swaps in fetch. Mock "now" =
  Nov 1, 2026; data as of Nov 1, 2026; canonical numbers: 9,412 inspections in the 12 months ending Oct 31, 2026, 71 %
  passed, 3,184 active licensed establishments, 23 neighborhoods. Roster = the lab's canonical roster (a name always has
  the same facts; neighborhood matches coordinates): design-lab/lab.js `canon()` / `LAB.mock.places`, design-lab/ui/places.js.

## Code layout (frontend/src)
- `app/` providers, router, Shell (rail, top bar, tab bar), navigation motion, progress bar, route titles + focus.
- `ui/` core components (Icon, Button, Chip, ResultMark, RiskMeter, PlaceCard, PlaceRow, InspectionSlots, PlacePhoto,
  Skeleton, Sheet, Tabs, Segmented, TextField, SearchField, Toast, EmptyState, ErrorState, SectionHeader, Carousel).
- `data/` `api.ts` (SafePlateApi interface), `mock/` (roster + adapter, simulated 350–700 ms latency), `hooks.ts`
  (TanStack Query), `session.tsx` (mock sign-in state; follows/alerts need a signed-in user).
- `screens/<name>/` one folder per screen; a screen owns its private parts.
- `/fx/*` lab routes stay as they are (dev tooling); E01, E14, F1b are reserved for the landing page later.

## Routes
`/` Home · `/nearby` · `/search` · `/choose` (re-rank finder) · `/r/:licenseNo` Restaurant · `/chains/:id` Chain comparison ·
`/following` (Following + Alerts) · `/insights` · `/account` · `/login` · `/register` · `/privacy` · `/about` · `/terms` ·
`/admin` (demo of the alert trigger) · `*` not found. Phone tab bar: Home, Nearby, Search, Following, Account.
Desktop rail: same five + Insights.

## Rules every builder follows
CLAUDE.md non-negotiables (WCAG 2.2 AA, status = icon + label + date, 44 px targets, 320 px reflow, list equivalent
for the map, reduced motion, no dangerouslySetInnerHTML, plain-text data). GSAP only for Flip re-rank and F1a's existing
timelines; Motion (motion/react) for route and micro-interaction motion; never both on one element. Colours only from
tokens. No DoorDash name, logo, assets or copy. Copy: calm, factual, never alarmist; never stars, prices or rankings of
"best"; risk score = "SafePlate's estimate, 0–100, lower is better". Footer credit "Data: City of Boston, Analyze Boston".
Verify with `npm run typecheck -w @safeplate/frontend`, `npm run build -w @safeplate/frontend`, Playwright axe at
1440×900 and 390×844. Don't commit (the main session commits code files only, as Rafay).
