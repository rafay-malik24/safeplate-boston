# App UI options: critique 1 (Phase 1D), 2026-12-01

Critic pass on `design-lab/app-ui.html`. Screens: home-a/b/c, nearby, search, restaurant-a/b/c, following, plus the
shell motion layer and icon sets. Insights and Account were skipped because they are still being built. No code was changed.

**What I ran.** `ui-shoot.mjs` (my own `--out`) in A1 light (with axe), A1 dark and L1 light: 9 screens × desktop
top/mid/end, phone top/mid/end and 320. I ran a copy of `ui-motion.mjs` with its own output folder. I also wrote three
click-through scripts: Home → card → Back; Nearby pin → card → Back; Search → type → Result: Fail → result → Back → empty
state; Following → Mark read → Unfollow → Undo; desktop rail collapse. Each froze transitions at 15–80 % for screenshots.
Other probes: axe with `label-content-name-mismatch`, `color-contrast` and `target-size` in three themes; a Tab/Shift+Tab
sweep for focus hidden by sticky UI; a tap-target measurement.
**Evidence:** `research/app-ui/shots/critique-1/01…21` (local only). The file names below refer to those shots.

**QA baseline (what is already right).** The team QA reports no console errors, no overflow at 390 or 320, nothing cut by
a frame edge and axe = 0 in the default states. In my checks, focus returns to the origin card after Back. Scroll position
is restored (666 px before and after). The left-edge drag-back works, and a visible Back button is the alternative to the
drag. With reduced motion on, no animation runs and the skeleton is static. The Tab sweep found no focus hidden under the
sticky search bar or the tab bar. Status always shows as icon + label + date. No prices, delivery fees or star ratings
appear anywhere.

Legend: **[must]** blocks picking or fails a non-negotiable · **[should]** fix before Rafay compares options ·
**[nit]** polish.

---

## Verdict in one paragraph
It already reads as a DoorDash-family app. It has a location pill, a pill search field, round cuisine tiles, filter
chips, photo carousels with "See all", a store page with a floating info card, sticky section tabs and a side panel where
the cart would be. Card rhythm (photo, name, one meta line, a dated sticker and a risk chip) is consistent and calm. The
SafePlate content is the strongest part: plain-language violations with the City code and the inspector's note, "Corrected
during the visit", a dated sticker everywhere, and "SafePlate's estimate, lower is better" next to every score. The
weak part is the motion layer, the feature Rafay asked for most directly. The tab bar, rail and top bar are skeletonized
and animated along with each page. The card zoom grows a grey box instead of the photo. The zoom-out ghosts the
full-height page over the feed and the tab bar. Those three issues make it look like a prototype; fix them first.

---

## Shell: motion, loading, rail, icons

1. **[must] Persistent chrome is part of the page, so it skeletonizes and animates on every navigation.** On the phone,
   the tab bar turns into grey blocks with no active tab for 350–700 ms (`06`). During the tab cross-fade two tab bars
   double-expose (`05`), and the zooming page carries its own mini tab bar into the middle of the screen (`01`, `02`). On
   desktop, the whole app (rail, top bar, content) washes out into a skeleton on every click (`07`). Instagram and iOS
   never move the tab bar.
   *Fix:* mount the tab bar, rail and top bar once per frame, outside `.ui-page`. `skeleton.page` then draws only the main
   region, and the `counterTabs` counter-translate can be deleted. Set the tapped tab's `aria-current` and filled icon at
   tap time, not after the load.
2. **[must] Zoom-out (Back from a card) ghosts and overflows** (`02`, `03`, `04`). The page is scaled by width only, so
   the 844 px page lands about 560 px tall on a roughly 280 px card. It spills over the next section and, from Nearby,
   over the tab bar. Opacity drops from 55 % progress, so both layers show as double text.
   *Fix:* use a clip box that scales to the card's width *and* height (`overflow:hidden` wrapper scaled to
   `r.w/W, r.h/H` with an inner counter-scale; transform-only, so the transform/opacity rule holds). Keep opacity 1 until
   about 85 %. Order it below the sticky search bar and the tab bar. Optionally round the corners to the card radius.
3. **[must] Zoom-in loses the thing you tapped** (`01`). You tap a sushi photo and a grey skeleton grows out of it. The
   iOS curve puts the page at about 80 % size by t = 0.15, so the skeleton is all you see.
   *Fix:* seed the detail skeleton's hero with the tapped card's photo (already decoded) and its name. The image then
   grows into the hero as a shared element, and only the rest of the page shimmers.
4. **[must] A pushed page changes which tab is active.** The Restaurant page hard-codes its tab per option: A = Home,
   B = Nearby, C = Search. So Nearby → place lights up **Home**, and Search → place under option B lights up **Nearby**.
   "See all" on Home *pushes* Search with the **Search** tab active (`20`), and Back slides you home while the bar still
   says Search until the transition ends. The breadcrumbs are hard-coded the same way ("Home ›" on A, "Search ›" on C).
   *Fix:* a pushed page inherits the tab of the stack it was pushed onto, and breadcrumbs come from the origin. "See all"
   either pushes a Home-owned list page (with Back) or switches tabs with the tab motion (no Back), not both.
5. **[should] The skeleton runs on every navigation, even back to a tab you just saw.** A tab switch becomes a 180 ms
   fade into grey, then a second reveal. Instagram shows cached tabs instantly.
   *Fix:* skip the skeleton for pages already visited in this session (cache the instance or its data). Keep the
   skeleton for first visits and filter loads.
6. **[should] Search loads twice.** The shell skeleton runs, then Search mounts with `loading = true` ("Searching…" plus
   skeleton rows) and runs its own first-paint delay (`search.js` `load()` on first render).
   *Fix:* when the shell skeleton ran, render results on mount; keep the in-page skeleton for submitted queries and
   filter changes.
7. **[should] Rail collapse is out of sync.** The rail is gone by t = 0.3 while the content is still sliding (`08`). At
   t = 0.16 the Following badge and fragments of the footer credit hang in the empty strip (`09`). The location control
   also switches to a grey pill style instantly.
   *Fix:* move the rail and the content with one curve and duration (the rail's right edge stays glued to the content's
   left edge), fade the rail's contents as one layer, and cross-fade the top-bar restyle.
8. **[should] There are two sidebar toggles while the rail is open** (`10`): one in the rail header and one in the top
   bar labelled "Open sidebar" with `aria-expanded="true"`. When collapsed, the SafePlate brand disappears entirely.
   *Fix:* show the top-bar toggle only when the rail is collapsed, and put the brand mark next to it then.
9. **[should] The progress bar is almost invisible on lime palettes.** In L1 light it is lime on near-white (about
   1.3:1). *Fix:* use a `--ui-progress` token that falls back to ink when the accent is under 3:1 against the top bar.
10. **[nit] The progress bar also pulses on purely local UI** (opening All filters, Mark read). Rafay asked for it on
    "the action you took", so keep it for follow/unfollow and loads (real API calls later), not for opening panels.
11. **[nit] Desktop Back is a 220 ms cross-fade where both pages show as readable double text mid-way** (d4).
    *Fix:* exit faster than enter (outgoing about 120 ms, incoming 220 ms + rise).
12. **[nit] Status bar over the hero.** The white "9:41" over a light hero photo measures 1.55–1.71:1 (axe, Restaurant A,
    A1/L1 light). It is frame chrome, but the real app will have the same problem. *Fix:* a top scrim gradient on the
    hero (about 120 px, 0 → 35 % black), or dark status text over light images.
13. **Icons.** Phosphor regular with a filled active tab is the right default: rounded line glyphs close to DoorDash's.
    **[nit]** Fluent (I6) works, but its "risk estimate updated" glyph reads as a battery or level meter (Following). Check
    that every app glyph has an I6 mapping so the two families never mix on one screen. **[nit]** Try Phosphor at a
    heavier weight in the tab bar only; DoorDash's tab glyphs are bolder than 1.5 px.
14. **What already feels right:** the iOS push and back with a −30 % parallax and dim, 380 ms on
    `cubic-bezier(.32,.72,0,1)`; the edge drag, which continues the pop from where you let go; and the shimmer itself,
    which is subtle and calm.

## Across screens (kit and data)

1. **[must] The mock clock contradicts the as-of stamp.** Every footer says "results as of Nov 1, 2026", yet the risk
   panel says "Up from 52 on **Nov 27, 2026**". The alerts read "Today / Yesterday" (late November), and relative times
   ("Inspected 3 months ago" for Sep 11) are computed from Dec 1. In a product whose promise is dates, a date after the
   as-of stamp reads as an error. *Fix:* one mock "now" in `K.data`, and compute every relative time, alert day and risk
   change from it; or move the as-of label to match.
2. **[must] Map pins: the accessible name doesn't contain the visible tag (WCAG 2.5.3, label in name).** The selected pin
   shows "Saltbox Market · Risk 34" while its name is "Saltbox Market, Pass, inspected Aug 22, 2026, risk 34 of 100, 0.2 mi
   away". axe `label-content-name-mismatch` fails on Nearby (phone and desktop) and Home B. Cluster tags ("+2 more here")
   have the same problem. *Fix:* start the name with the visible text verbatim ("Saltbox Market Risk 34, Pass, inspected
   Aug 22, 2026, 0.2 mi away"), or keep the visible text as the name and move the rest to `aria-describedby`.
3. **[must] Kitchens drawn in the river.** Juniper Grill (Charlestown) sits on the water's edge with a conditional pin
   mid-river (`11`), and its North End neighbours plot in the water too (`12`). Restaurant B centres the map on one of
   these places. *Fix:* correct the roster lat/lng for Charlestown and North End (or the drawn river path), then
   re-check every neighbourhood centroid against the drawing.
4. **[should] List rows grow a second line for the risk chip.** In Search, Home A "All places" (phone), Home B and Nearby
   (desktop, Conditional rows), the risk chip wraps under the sticker. Rows are about 124 px, so only 4 results fit on a
   screen, and rows have uneven heights. *Fix:* keep the sticker and risk on one line (compact risk "Risk 34" fits at 390
   next to a full-date sticker), or move risk to the trailing column above the bookmark.
5. **[should] The meta line order changes per screen.** Card: "Mission Hill · Indian · 1.2 mi". Detail: "Indian · Mission
   Hill · 1.2 mi away". Search: "0.1 mi · Fenway · Seafood". Nearby: "0.1 mi from you · Fenway · Seafood". At 320 the
   distance is what gets truncated ("Fenway · Seafood · 0.…", `17`). *Fix:* one order everywhere (distance first in
   proximity lists, then neighbourhood · cuisine) and truncate the cuisine, never the distance.
6. **[should] Row separators curl up at both ends** in Nearby and Home B lists (rounded corners on a top-border-only
   row, `19`). Search uses straight hairlines. *Fix:* straight inset dividers, one row component.
7. **[should] Hero and card photos are stock dishes presented as the kitchen's food**, including next to Conditional and
   Fail results. The pattern study (§6) planned "our own neutral image or map tile" for the store hero. Cards are fine as
   cuisine imagery. *Fix (Rafay's call):* on the Restaurant hero, use a duotone or blurred cuisine image or the map tile,
   or add a small "Cuisine photo" caption.
8. **[should] Map pins (32 px) and clusters (38 px) are under the project's 44 px rule.** So are Restaurant C's sort
   header (32 px), "See all 3 locations" (32 px) and B's sheet grabber (24 px tall). Chips, pills, the follow button and
   card links already extend their hit areas with `::after`; do the same here (pins where spacing allows; every pin has a
   list row).
9. **[nit] Five different search placeholders** ("Restaurants or cuisines", "Search kitchens", "Search restaurants,
   cuisines, neighborhoods", "Name, cuisine or neighborhood", "Filter kitchens"). Pick two: one for search, one for
   filtering a list.
10. **[nit] Follower counts** ("39 followers", "39 people following", "62 people following this kitchen") are popularity
    proof sitting next to a safety result, and the wording varies. Use one phrasing, or show the count only on Following.
11. **[nit] Dark mode.** The status stickers stay pale pills, which works as a sticker metaphor but they become the
    loudest thing in dark lists. The conditional pin and legend triangle (brown) look under 3:1 against the dark map;
    the white "!" carries them. Measure, and lighten the conditional fill in dark.
12. **[nit] Photo reuse:** the same curry photo appears on adjacent cards in "Most improved", the spice tins stand in
    for "Grill", and eggs for "Grill & diner".

---

## Home A · Feed
1. **[should] On the phone, no store card is above the fold** (`14`): none at 320, and only a grey photo top at 390. The
   alert banner is about 160 px tall and repeats two other signals on the same screen: the bell badge "2" and the
   Following tab badge "2". *Fix:* a one-line alert row (bell · "Wharf Oyster Bar: new result" · sticker · chevron), or
   rely on the badges on the phone.
2. **[should] The banner's salmon ground** sits in the conditional sticker's hue family, so a *Pass* alert reads like a
   warning. *Fix:* surface ground with an orange icon and dot only (the brand stays a fill, never a warning).
3. **[should] The "Most improved" line contradicts its card:** "Pass 21 days after a Jan 25 fail" sits next to a sticker
   that says "Pass Oct 27, 2026", and the year is missing. *Fix:* "Failed Jan 25, 2026 · passed again Feb 15, 2026 (21
   days)". The trend-down icon is ambiguous (down usually means worse); use a check-after-fail or arrow-up glyph.
4. **[should] The "Filters" pill navigates away to Search,** where DoorDash opens a filter sheet in place. "See all" lands
   on generic Search sorted Nearest, without the row's context. *Fix:* the Filters pill opens the shared filter sheet
   (`places.js`). "See all" opens Search with the row as a removable preset (Most recent / Following / Most improved)
   and a title.
5. **[nit] The desktop carousel shows about 3.85 cards,** so the 4th card is cut through its risk chip. *Fix:* 4 cards
   at about 269 px with the 5th peeking, or 3.5 cards.
6. **[nit] Layout shifts on filter.** The "73 places match · Clear filters" line is inserted on filter and pushes
   everything down. Reserve the line, or put the count at the end of the chip row.
- Works: cuisine tiles + chip row + "Pass only", carousels with prev/next and a disabled first arrow, a good no-match
  empty state, "Show more places" with focus moved to the first new card, and the city card "71 % passed".

## Home B · Map + list
1. **[should] Three layers of floating pills over the phone map** (search, status pills, legend). The legend sits on pins
   and clusters. *Fix:* move the legend to bottom-left above the sheet, or behind a "Pin key" button.
2. **[should] Clusters overlap each other and cover the you-are-here dot** at 390 and 320 (`17`). *Fix:* raise the
   cluster radius at the opening zoom; keep the location dot on top.
3. **[should] Desktop: the filter row's next arrow sits on top of the 4th pill** (shield icon cut, `16`). *Fix:* a fade
   mask with reserved space for the arrow, or wrap the pills.
4. **[should] On desktop, Home B is essentially Nearby** (list + map, same filters). If B wins, Nearby needs a different
   job (radius and "your location" search), or one of the two goes.
5. **[nit]** The banner wraps to 3 lines in the 420 px column and says "See alert" while Home A says "See 2 alerts".
   **[nit]** The cluster donuts encode the status mix with colour only; a neutral ring with the worst-status shape as a
   badge would keep shape-first coding.
- Works: Map / Both / List as explicit buttons (the drag has a button alternative), the list as the map's text
  equivalent, "Showing 20 of 100 · Nearest first", status shapes on pins.

## Home C · Compact
1. **[should] The same top-bar field changes job.** Only on Home C it becomes "Filter by name, cuisine, street or
   neighborhood". Users learn the top-bar field once. *Fix:* keep global search in the top bar and put a filter field
   in the list header.
2. **[nit]** The neighbourhood column truncates ("South Boston · Se…"), and the selected row loses the risk chip's
   ground.
3. **[nit]** It is the least DoorDash-like option (no photos, no carousels). That is fine for a dense option, but on its
   own it would not satisfy "look similar to DoorDash".
- Works: status count chips ("73 pass · 20 conditional · 7 fail") with icons, collapsible groups ("Inspected this week",
  "Near you", "Places you follow") and the desktop master-detail preview with mini map, last four results and "Full
  inspection history". It is the best desktop productivity layout of the three.

## Nearby
1. **[should] The legend covers the "½ mi" radius label** on the phone (`13`), and Restaurant B's scale label ("0.1",
   unit hidden) runs under the attribution. *Fix:* one bottom-left overlay stack: scale, then legend, then attribution
   on the right; nothing at the top edge where the ring label sits.
2. **[should] On desktop the filter pills wrap to three rows** inside the 440 px panel, so the list starts at y = 430.
   *Fix:* one row (status pills + "More filters" sheet).
3. **[should] Two location ideas.** The top bar says "Fenway near Northeastern" while Nearby says "your location". Say
   which origin the radius uses, and make the location chip and the locate button agree.
4. **[nit]** Tapping a place lights up the Home tab (see Shell 4).
- Works: the radius segmented control with the ring, the privacy line ("used for this search only, never stored"), the
  phone preview carousel, the outlined selected row that survives Map → List, and pin selection kept after Back.

## Search
1. **[should]** It loads twice on first visit (Shell 6) and lands without context from "See all" (Home A 4).
2. **[should] Results don't say why they matched.** "grill" + Fail returns Harbor Kitchen (American) and Juniper Diner
   (`21`), neither of which says "grill". *Fix:* a match reason ("Cuisine: Grill & diner"), or rank name matches first.
3. **[should]** On the phone only about 4 results fit on a screen (risk wrap, Across 4).
4. **[nit]** The phone filter sheet's scrim doesn't cover the status-bar strip.
- Works: recent searches, the cuisine grid and nearby neighbourhoods on focus; a typeahead with dated stickers; the Result
  sheet with per-status counts and "Show N kitchens"; the "Filters 1" badge; a strong empty state ("No kitchens match
  'zzqx' · Filters on: Fail", Clear filters / Clear search / Try chips); the count announced politely; desktop All
  filters with a risk histogram and quick ranges.

## Restaurant A · Store page
1. **[must]** "Up from 52 on Nov 27, 2026" appears under "results as of Nov 1, 2026" (Across 1).
2. **[should] The result is repeated three times above the fold.** On the phone: the info-card sticker, then the
   Overview "Latest City result" card right under it. On desktop: the info card, the side panel and the Overview card.
   *Fix:* the phone info card keeps identity + Follow + one sticker, and Overview opens with "What the inspector found".
   On desktop, the side panel owns result and risk, and the info card drops them.
3. **[should] The Compare chart labels collide on the phone.** "Boston median 25" is centred between the two lines and
   runs into the place's line (`15`). The headline starts with "Its…", and the axis has no title. *Fix:* end-anchor the
   median label at its line (or put both labels under the axis), write "Juniper Grill's estimate is higher than 88 % of
   Boston kitchens" and add the axis title "Risk estimate · lower is better". The table twin and the single orange mark
   with an ink ring are good. Per the dataviz rules, add a hover/focus tooltip on dots, or say that only this kitchen is
   labelled.
4. **[should]** The hero photo honesty point (Across 7) and the status-bar scrim (Shell 12) both apply here.
5. **[nit]** On desktop the name wraps to two lines because "View on map" shares its row; move that button to the facts
   row. The phone has no map entry at all.
- Works: the most DoorDash-like store page (hero, avatar disc, floating info card, sticky Overview · Inspections ·
  Violations · Compare with scroll-spy, a compact header with a bookmark on scroll, and a side panel replacing the
  cart). It also has the best SafePlate copy in the app: plain-language violations, the City code, the inspector's note,
  "Corrected during the visit", severity tiles, and a 0–100 meter whose five segments match the five bands.

## Restaurant B · Map + sheet
1. **[must]** The place it centres on is in the river (Across 3).
2. **[should] The opening zoom is too tight** (264 ft scale, no street or neighbourhood labels), so the map adds no
   context. *Fix:* open at a zoom that shows the neighbourhood label and 2–3 street names.
3. **[should] Two distances without saying from where.** The header says "2.7 mi from you"; the neighbours say "0.2 mi
   away" (from this kitchen). *Fix:* "0.2 mi from Juniper Grill".
4. **[nit]** The tab bar switches to Nearby from any origin (Shell 4).
- Works: the peek sheet with Following + Details and an explicit expand button, inspection history in the full sheet,
  "Part of a chain · See all 3 locations", and nearby alternatives with their results. The phone sheet pattern is a good
  candidate for opening a place *from Nearby* rather than a whole Restaurant option.

## Restaurant C · Record
1. **[should] The phone shows eight key-value rows before the inspection log.** *Fix:* keep Latest result, Risk, Latest
   visit and Inspections on file; fold License / Category / Address / Chain into a "Details" disclosure.
2. **[should] Two names for one result.** The summary says "conditional pass", the sticker says "Conditional". Use one
   term everywhere (the City's wording, once checked against the data).
3. **[nit]** On desktop, "Risk estimate 61 · Elevated" appears in the fact grid and again in the Risk card beside the log.
   On the phone, the header has no title once you scroll.
- Works: the one-sentence history ("6 City inspections since Oct 13, 2023. Last failed on Jul 15, 2024, and passed a
  follow-up visit 21 days later…"), the Year and Severity filters, and the log table with critical/major/minor counts and
  expandable details. This is the best "record" view; reuse it as Restaurant A's Inspections tab on desktop.

## Following
1. **[should] At 320 the segmented control is cramped** ("Alerts ② Following ⑥ Settings" with the badges touching the
   next label, `18`). The "· 2 h ago" wraps onto its own line, starting with the dot. *Fix:* rename the segment "Places"
   (it also stops repeating the page title), reduce padding at 320 and drop the separator when the time wraps.
2. **[should] Three different follow controls.** "Unfollow" is a full secondary button on every place card, while
   everywhere else following is a bookmark toggle or a "Following ✓" button. *Fix:* use the same "Following ✓" toggle
   (tap = unfollow + the existing Undo snackbar), or put Unfollow in a ⋯ menu.
3. **[nit]** The unread tint is the same salmon as the Home banner; a neutral surface with the orange dot is calmer.
   The "Today / Yesterday" headings depend on Across 1.
- Works: Mark read moves focus to the next unread item, Undo lasts 8 s, focus goes back to the restored card's Unfollow,
  "Before: ✓ Pass, Oct 26, 2025" gives context, the last-results strip has a text alternative, and "Risk 52 → 61 · no new
  inspection: an older visit left the 24-month window" is calm and clear.

---

## Recommended options
**Home: A (Feed)**, with two borrowings. It is the only option that delivers what Rafay asked for, a DoorDash look:
location pill, search, cuisine tiles, chips and photo carousels, at the density and rhythm of that family. It still leads
with the dated result and the risk estimate. B duplicates Nearby on desktop, and C has no photos. From **C**, take the
status count chips ("73 pass · 20 conditional · 7 fail") for the top of the feed, and its compact grouped rows for the
phone "All places near you" list (much denser than the current wrapped rows). On desktop, C's master-detail is worth
keeping as a list view in Search.
**Restaurant: A (Store page)**, with C's summary sentence as the opening line of Overview and C's filterable log as the
Inspections tab. B's map-and-peek-sheet becomes how Nearby opens a place on the phone, and B's "Part of a chain" and
"nearby alternatives" become sections of A.
Before Rafay compares: fix the motion layer's three must-fixes (persistent chrome, zoom-out clip, photo-carrying
zoom-in), tab identity on push, the pin label, the river pins and the mock clock. Without those, every option looks
rougher than its layout deserves.
