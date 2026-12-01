# DoorDash UI patterns for SafePlate (Phase 1D) - R-UI, 2026-12-01

**Status: live measurement was blocked.** doordash.com refused the default headless Chromium on both pages
tried, so there are no computed styles for grid, cards, chips, carousels, tab bar, radii or motion. Rules
(BRIEF-1B): no evasion, no retries. Everything below is tagged **[M]** measured by me, **[S]** secondary
source (not measured, may be wrong), **[I]** inferred, or **[P]** a SafePlate proposal (our value, not
DoorDash's). Builders must treat [P] values as our design, not as a DoorDash spec.

## 1. Access log (sequential, >= 2 s apart; claims.txt entries added)
| # | URL (path) | robots.txt for `*` | Result |
|---|---|---|---|
| 0 | /robots.txt | n/a | 200. Disallows /consumer/ (login allowed), /orders/, /cart/, /dd/, /s/, /product/, /gifts/, /dasher, one named store path; does NOT disallow `/`, `/food-delivery/...`, `/store/...` generally. ia_archiver is disallowed site-wide, so no Wayback copies were used. |
| 1 | `/` desktop 1440x900 | allowed | HTTP 403, Cloudflare managed challenge ("Just a moment"), no app content. Stopped; mobile 390 not loaded. |
| 2 | `/food-delivery/boston-ma-restaurants/` 1440x900 | allowed | HTTP 403, generic DoorDash error page (illustration + client IP + Ray ID). No listing rendered. |
| - | store page | allowed | Not attempted (same protection, would be a retry). |
| 3 | careersatdoordash.com design-system blog (WebFetch) | no robots file (SPA fallback HTML) | HTTP 403. Not retried. |
Nothing else on doordash.com was fetched. Screenshots (local only, gitignored): `research/app-ui/shots/home-d-top.png`
(challenge page), `city-d-top.png` (error page).

## 2. What I did measure [M] (from the 403 error page, a DoorDash-served page, not the product UI)
| Item | Value | Note |
|---|---|---|
| Header | 63 px tall + 1 px bottom rule `#e7e7e7` (64 px total) at 1440; wordmark centred | error-page chrome only, not the app header |
| Wordmark red | `#ff2f06` (dominant sampled pixel; matches brand `#ff3008` within compression) | white on it = 3.71:1 (computed) |
| Alert-icon red | `#eb1700` | a second, deeper red in the same page; also named as "primary" by one scraped third-party list [S] |
| Text / ground | `#191919` on `#ffffff` | near-black, not pure black |
| Font family name | TT Norms (a `TTNorms-Medium.woff2` preload on typography.doordash.com appears in the careers site's HTML) | family name only; weights/sizes not measured |

## 3. Secondary facts [S] (no measured values; conflicts flagged)
- Brand red `#FF3008` / RGB 255,48,8 is stated by several colour-reference sites ([uicolours](https://uicolours.com/brands/doordash), [brandpalettes](https://brandpalettes.com/doordash-logo-colors/)); consistent with [M] above. White is the second brand colour.
- Scraped "DESIGN.md" sites disagree: radius 8 px vs 16 px base, buttons pill vs <= 4 px, primary `#eb1700` vs `#0000ee` (an artifact). Do **not** use their numbers ([oh-my-design](https://oh-my-design.kr/design-systems/doordash), [layout.design](https://layout.design/gallery/doordash), [shadcn.io](https://www.shadcn.io/design/doordash)).
- DoorDash engineering describes tokens with semantic colour and border-radius layers and a theming provider ([careers blog](https://careersatdoordash.com/blog/design-language-system-theming/), seen only via search summary).
- iOS app critique ([Pratt IxD, 2023](https://ixd.prattsi.org/2023/09/design-critique-doordash-app-ios/)): fixed top bar with location, profile, cart, search and map; fixed bottom bar with icon + text tabs; several horizontal icon-and-label filter sliders under the top bar; a deals slider; many merchant carousels; icon animates on tap.
- DoorDash newsroom/press ([DoorDash](https://about.doordash.com/en-us/news/introducing-doordashs-biggest-app-updates-in-a-decade), [Restaurant Dive](https://www.restaurantdive.com/news/doordash-biggest-app-update-in-its-10-year-history/654064/)): update added a universal search bar, multiple carts and bottom tabs including Browse, Grocery and Retail.
- Home carousels are personalised (engineering blog on GenAI homepage, summary only).
- No source gave card sizes, arrow sizes, gutters, type scale, shadows, durations or the web store-page layout.

## 4. Pattern inventory [I] (general familiarity with the product, unverified here) -> SafePlate [P]
| Pattern | DoorDash (inferred shape) | SafePlate proposal [P] (values are ours) |
|---|---|---|
| Shell | desktop: top bar + left category rail on browse pages; mobile: top bar + bottom tabs | desktop 1440: 240 px left rail (icon + label) + main; main content max 1200 px centred; mobile 390: top bar + bottom tabs |
| Gutters | n/a | 16 px mobile, 24 px 768-1023, 32 px desktop; section gap 32 mobile / 40 desktop |
| Top bar | location control + large pill search | 64 px desktop / 56 px mobile; location chip left (pin + neighbourhood + chevron); search pill 48 px tall, radius 999, 1 px hairline, no shadow at rest |
| Cuisine/neighbourhood chips | horizontal row of icon-over-label shortcuts, scrolls sideways | 64 px circular or 16-radius icon tile + 12/16 label, 12 px gap, scroll-snap, hidden scrollbar; desktop adds 40 px round arrow buttons; keep `<ul>` + buttons (no drag-only) |
| Carousels | heading + "see all" link; cards in a row; arrows on desktop; next card peeks on phone | header 22/28 bold + "See all" text link (ink, underline on hover); card 280 px desktop / 256 px mobile, gap 16, scroll-snap start; mobile peek 24-40 px of next card; arrows 40 px, only (hover:hover), also keyboard focusable |
| Listing card | image on top, bold name, one meta line, small badge overlay | image 3:2 radius 12; name 16/22 weight 700 (one line, ellipsis); meta 14/20 weight 400, muted ink; result sticker (icon + label + date) overlays image bottom-left; follow bookmark button top-right 44 px target |
| Filter / sort pills | row of rounded pills, active = filled/dark | 40 px tall, radius 999, 1 px border; active = ink fill + white text (not orange: orange on `#E8EAE6` is 2.51:1); "Sort" opens a sheet |
| Store page | hero photo, info header, sticky category tabs, item list/grid, cart panel on desktop | see section 6 |
| Bottom tab bar | 4-5 icon + label tabs, persistent | 56 px + safe-area inset; 5 tabs; active = filled icon + 600 weight label in ink + 3 px orange top indicator; never orange-only |
| Desktop rail | none on home (inferred) | rail replaces tabs: same 5 + Insights; active row = 12-radius ink-tint pill |
| Radii scale | pills, soft cards (exact values unknown) | 8 (inputs, small chips) / 12 (images, cards) / 16 (panels) / 24 top (sheets) / 999 (pills, buttons) |
| Shadows | flat cards, light hover lift (inferred) | rest: none (hairline); hover: `0 4px 16px rgb(25 25 25 / .10)` + translateY(-2px); sheet: `0 -8px 32px rgb(25 25 25 / .16)` |
| Buttons | solid brand-colour pill, white text | primary: orange fill, **graphite text** (`#191919` on `#FF5F1F` = 5.78:1; white = 3.04:1 fails AA body text), 48 px, radius 999; secondary: white + 1 px ink border; tertiary text link |
| Type | TT Norms, 400/500/700 (family [M], rest [I]) | 12/16, 14/20, 16/24, 18/26, 22/28, 28/34, 36/42; weights 400/500/700; tabular numerals for scores/dates |
| Motion | quick hover/press, sheet slide-up (inferred) | hover/press 150 ms ease-out; chip/tab 200 ms; sheet 280 ms `cubic-bezier(.22,1,.36,1)`; transform/opacity only; none under reduced-motion |
| Free font stand-ins | TT Norms is commercial | closest OFL geometric-humanist sans [I]: Figtree, DM Sans, Plus Jakarta Sans (all already listed as OFL grotesks in Type options, Phase 1C) |

## 5. Colour roles [I]/[P]
- DoorDash: brand red appears on the wordmark [M]; in-app it is understood to fill primary actions and badges while surfaces/text stay white and near-black [I].
- SafePlate A1 (orange `#FF5F1F` on steel-white `#E8EAE6`, graphite ink): orange = fills only (primary button, tab indicator, selected-chip dot, map pin, focus accent); ink for text, icons, active pills. Orange as text/icon on `#E8EAE6` is 2.51:1 and on white 3.04:1, so it never carries meaning alone.
- Status stickers use their own pass/conditional/fail hues with icon + label + date; never orange, so brand colour is not confused with "conditional" or "fail".

## 6. Mapping to SafePlate screens
| Screen | Layout [P] | DoorDash parts reused | Replace / drop |
|---|---|---|---|
| Home (feed) | top bar, chip row (cuisines then neighbourhoods), carousels: Recently inspected near you, Places you follow, Most improved, Newly licensed; "See all" opens Search with filter preset | carousels, chips, cards, location pill | price tier, delivery fee/time, star rating -> result sticker, inspection date, risk score 0-100 (lower better), distance; no promos, no sponsored slots |
| Nearby | desktop: 480 px list + sticky map; mobile: full map + 3-snap bottom sheet (peek/half/full) with explicit buttons | map/list toggle from top bar | delivery-zone shading; keep list equivalent, OSM attribution |
| Search + filters | 48 px search pill, pill row: Result, Cuisine, Neighbourhood, Distance, Risk score, Recently inspected; sort sheet (Nearest / Most recent / Lowest risk) | pill filters, sort sheet | offers/dietary filters; result count live region |
| Restaurant detail | hero (our own neutral image or map tile; no photos of real places), name 28/34, address, sticker + date + risk score row, Follow + Alerts buttons; sticky tabs Inspections / Violations / Compare; desktop right panel 360 px sticky "Latest result" with map thumb and data credit | store-page skeleton, sticky tabs, desktop side panel (replaces the cart) | menu items -> inspection rows and violation list; add-to-cart -> Follow; ratings/reviews not shown |
| Following + alerts | list of followed cards with change badge ("Result changed"), bell settings sheet | cart-like persistent entry (bell/bookmark badge) | order tracking |
| Insights | card grid: neighbourhood trend, most improved, violation categories; same card radius/shadow tokens | card + chip language | no DoorDash analogue; keep charts calm |
| Account / Sign in | desktop modal 440 px, mobile full sheet; email + password (12+ chars), generic errors | modal/sheet flow | social buttons, phone login, DashPass-style upsell |

## 7. Where the DoorDash pattern does not fit
- Commerce cues (price, fees, ETA, promos, ads) have no meaning; sponsored placement would break data honesty.
- Red-heavy brand UI vs a product where red means "fail": keep orange brand, status hues separate, never alarmist copy.
- Food photography sells meals; here photos near a verdict are risky (no identifiable places or faces): use own illustrations, cuisine glyphs, map tiles.
- DoorDash assumes sign-in for personalisation; SafePlate Home works signed-out, location per request only.

## 8. To finish with real numbers (needs a decision)
1. You supply 1440 and 390 screenshots or a DevTools computed-style dump from a normal browser, or
2. approve measuring a comparable public food-listing site (not attempted; same politeness rules), or
3. accept [P] values as our spec and tune in the design lab. Recommended: 3 now, 1 if exact DoorDash parity matters.
