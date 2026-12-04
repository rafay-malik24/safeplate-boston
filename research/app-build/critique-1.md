# App build: QA + fix pass 1 (2026-12-03)

Scope: every app route at 1440×900 and 390×844 (+ 320 reflow), light and dark, signed out / diner / admin, reduced
motion, `?mockError=<route>` and `?latency=0`, after the data contract change (Boston's result codes, `excludeViolation`,
`RecoveryQuery`, `Review.mine`) and the three proposal features (reviews, violation filter, recovery tracking).
Checked with the Playwright app projects (axe WCAG 2.2 A/AA + best practices, console errors, overflow, focus under sticky
UI) plus targeted screenshots. Format: route · issue · fix · status.

## Known issues from the interrupted pass

| Route | Issue | Fix | Status |
|---|---|---|---|
| app-mobile `/insights` | axe `color-contrast` failed only under load | Axe sampled text mid-fade: a WAAPI opacity reveal, or a CSS transition that starts a frame after a scroll (the same race made the phone's compact restaurant bar read 1.18:1 mid fade-in). Every app spec's `settled()` / `audit()` now waits two frames, then for every finite running animation (`document.getAnimations()`), up to three rounds, before axe runs. No colours or rules changed. 4× repeat with 8 workers: 24/24 pass | fixed |
| all (cards, rows) | InspectionSlots dates that include a year ("Aug 31, 2025") overflowed narrow slots | Fixed in `src/ui`: the date is two no-wrap parts ("Aug 31," + "2025") in a wrapping row, so the year drops under in a narrow slot. Slots align to the top. The `home.css` workaround was removed | fixed |
| `tests/screens2.app.spec.ts` | console errors from other screens' folders were ignored (`OTHER` regex) | Filter removed. Every console or page error fails, with the source URL in the message | fixed |
| phone, pushed pages | the edge-swipe Back from `design-lab/app-ui.js` was not ported | Ported to `NavStage`: a 16 px `aria-hidden` strip (`touch-action: pan-y`). The page follows the finger and the page under it slides back in. Release past 35 % or with a flick to pop from that point; otherwise it settles back. A tap passes through to what's underneath. Reduced motion: no animation on release. A Back button is always the alternative, including on tab roots opened deeper (`PushedBack`) | fixed |

## Found in this pass

| Route | Issue | Fix | Status |
|---|---|---|---|
| `/insights` at 320 | 53 px sideways scroll. The neighborhood table's sr-only text escaped its scroller because the wrapper wasn't positioned. The longer "South Boston Waterfront" surfaced it | `.in-tablewrap`, `.ch-tablewrap`, `.rd-table__wrap`, `.ra-tabs__list` and `.uk-ptabs__list` are now `position: relative`. Row headers wrap on the phone | fixed |
| `/r/:id` desktop | Shift+Tab onto the tall timeline panel left its top under the sticky section nav (2.4.11). The browser doesn't scroll an element that is already partly visible | Every page scroller now brings a partly covered focus target's top just below the sticky bars (`keepFocusClear`) | fixed |
| `/r/:id` phone | The rating control's five options were squeezed below 44 px | Each option is at least 44 px on the phone and 56 px on desktop | fixed |
| `/search` | The violation chips' accessible name didn't contain their visible text (2.5.3) | The visible "Cited: Pests" comes first, followed by an sr-only "in the last 12 months. Remove this filter" | fixed |
| shell, Home, Search, Chain, Restaurant, Account, Admin | as-of date "Nov 1, 2026" and city numbers were hard-coded | An `AsOf` context fed by `/meta` (`useAsOf`). The Home card, Insights KPIs and "All N neighborhoods" read `/meta` stats. Date maths count from the as-of date, or from today until `/meta` answers. A grep for 9,412 / 71 % / 3,184 / 23 / Nov 1 finds only comments | fixed |
| Search, Home, Nearby, Insights, Account, Admin | "Conditional" appeared in filters, breakdowns and copy | Removed and Closed added. Insights now reads Pass / Fail / "Closed or other". ResultMark still renders conditional | fixed |
| Restaurant timeline | "other" rows (Filed, Not required) could count as the latest result | `latestDecided()` skips them. Those rows show as "Other" with the City's wording. "Passed again N days later (date)" appears after a fail, or "Failed again at the next inspection" | fixed |
| cards, hero | the API sends `photoUrl: null` | Places with a cuisine group show that group's illustrative dish photo, or a neutral room shot after a fail or closure. Places without a group show the designed tile. The hero caption reads "Illustrative photo, not this kitchen" | fixed |
| `/following` | closed alerts said only "Closed" | Alerts now add the City's wording ("Permit suspended", "Closed by the City") | fixed |
| `/search` | The Violations panel stayed on "loading" if `/violation-categories` failed | It now shows a calm message with Try again (`?mockError=violationCategories`) | fixed |
| `/search?preset=improved` | A `viol=` in the URL still counted as an active filter | It's ignored under that preset (count, empty state, pill) | fixed |
| `/r/:id` | Posting a review announced twice (toast + announcer) | Only the toast's polite region now | fixed |
| data layer | `/auth/me` 401 on the http adapter | Already read as "no user" (`useMe`). Any signed-in-only 401 (expired session) now signs the app out (QueryCache / MutationCache), and follows / alerts / unread stay idle while signed out | fixed |

## Open

| Route | Issue | Note |
|---|---|---|
| `/admin` | The violation picker uses the mock's codes (V-301…) | No route lists the real VIOLATION_TYPE codes. With the real API the picker needs `GET /violation-types` or must be hidden |
| `/search?preset=improved` | The Violations facet is hidden | That list comes from `/insights/recovery`, which can't filter by violation. Documented in `screens/search/params.ts` |
| mock only | Recovered share is about 20 % | The generator's latest fails have no re-inspection yet. The real data will differ |
