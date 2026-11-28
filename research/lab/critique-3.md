# Critique 3: effects 16–25 (fresh-eyes Critic, 2026-11-28)

Scope: 16 score-reveal, 17 particle-number, 18 alert-toast, 19 donut-line, 20 beeswarm, 21 re-rank,
22 float-card-nav, 23 overlay-menu, 24 dock-pill, 25 half-header in `design-lab/index.html`. I changed no
code.

**How I checked.** I ran `qa/shoot.mjs --ids=16,…,25` into my own scratchpad (shared `qa/out` untouched)
at 1440×900, 390×844 and the 320 pass. I compared every shot with the reference evidence:
showcase/REF-SF4, SF5, SF6 (GIF/video filmstrips), REF-BF3b (the ProPublica plant page), REF-BF8a, and the
traces REF-BF4a, BF8a, N01 (+ the Dapper phone menu probe), N02/N04 (Duten desktop + phone) and N03 (Exat).
Three extra scripts added:
- timed frames every 100–600 ms through each effect's signature, at both widths (16's band crossfades,
  17's assembly, 18's spring in/expand/close, 19's sweep and draw, 20's intro and focus glide, 21's
  re-ranks, 22's panel morph and burger, 23's wipe, 24's dock and indicator, 25's half-slide);
- keyboard runs on every nav: Tab, Enter, Escape, focus return, `aria-expanded` read back, 23's focus trap,
  25's "never hides while focused";
- palettes A2 light, D2 dark and A1 light at 1440 (A2 light + D2 dark at 390), and type options T2–T5 at
  1440 (T3, T4 at 390) for all ten;
- state probes: 20's lit-dot count before and after a remount or resize, and every hard-coded restaurant
  name looked up in `LAB.mock.places(360)`.

File names below refer to that scratchpad (`…/scratchpad/qa/<w>/`, `…/extra/<w>/`, `…/verify/<w>/`,
`…/sheets/`).

**Automated QA:** all ten pass with no problems and no warnings: no overflow at 390/320, nothing escapes
its frame, no section overlap, at most 1 live WebGL context, no console errors. Copy-my-picks works. The
nav semantics are good across the board: every disclosure has `aria-expanded` + `aria-controls`, Escape
closes and returns focus (verified on 18, 22, 23, 25), 23 traps focus while open, and 25 never hides
while it holds focus.

**The headline problem is data, not motion.** 16, 18, 20 and 21 hard-code their kitchens instead of
using the canonical roster. In each of them, the only places singled out as non-pass are cuisine-coded:
a taqueria in East Boston, a pho shop in Chinatown, a dumpling room. The roster says all of those places
**pass** (see Cross-cutting A). This is the third critique in a row with this issue.

Ranking: **must-fix** breaks Rafay's rules (overlap, clipping, unreadable signature), misstates data, or
the effect doesn't read as its reference · **should-fix** a juror or Rafay would notice · **nit** polish.

---

## 16 Score reveal (MoneyLion, REF-SF4)
At a glance it reads as the MoneyLion shot:
- One tween drives the count, the bar fill and the pointer.
- The wavy badge crossfades through a blur exactly at the band edges (`extra/1440/16-to74-0209.jpg`:
  "Low" → "Moderate" in mid-blur at 49).
- The scallops deepen as risk rises, which is a nice semantic touch.

The phone version is designed: the picks become three cards, and the number and badge sit side by side.
Reduced motion is the finished state.

1. **must-fix: the example kitchens contradict the roster, and the non-passes are cuisine-coded.**
   - `KITCHENS` makes "Saltbox Taqueria · East Boston" the conditional (57) and "Wharf Oyster Bar ·
     Seaport" the fail (74).
   - The roster has them as Chinatown/pass/risk 9 and South Boston/pass/risk 20. "Bramble Bakery" is
     Charlestown, not Back Bay.
   - Fix: build the three from `LAB.mock.places(360)` and use each place's `risk`, `neighborhood`,
     `result`, `inspected`, `violations` and `critical`. Pick neutral names for the non-passes. Roster
     examples: Harbor Grill (Downtown, pass, 11), Clover Diner (Back Bay, conditional, 49), Juniper
     Market (Back Bay, fail, 83). The 83 also lets the demo reach the "High" band.
2. **should-fix: the brightest lime marks the worst score.**
   - The fill runs `--line-strong → --lime`, so a 74 ends in full brand lime. On a "lower is better"
     scale, that makes more risk look like more reward.
   - Fix: a flat fill, `.fx16-fill i{background:var(--lime)}`. The position already carries the value,
     and the badge carries the band.
3. **nit:** with T2–T4 the headline breaks one word per line ("One / number, / read / plainly.",
   `sheets/type-T3-1440.jpg`). Use `max-width:11ch; text-wrap:balance` on `.fx16-head`.
4. **nit:** at rest the score is only in `aria-hidden` elements; readers get it from the live region
   once a tween ends. Add a static sr-only "Risk score 32 of 100, low", updated in `render()` when the
   band changes.

## 17 Particle number (mesh3d, REF-BF4a)
This is the strongest of the batch, and it reads as the mesh3d filmstrip:
- A drifting point terrain.
- The figure rises out of it, lower parts first, while the label letters rise in their masks.
- The exact count sits as a superscript, and the figure disperses on the next chapter
  (`extra/1440/17-ch2-*.jpg`).

The text over the figure stays readable thanks to the hole dimming. The phone version puts the label
above the figure. Reduced motion is a designed halftone poster. The keyboard works (arrows, Home/End,
visible ring).

1. **should-fix: "9,412" means two different periods.**
   - 17 calls 9,412 "Inspections this year · January to November". 19 and 22 call the same number "last
     12 months · Dec 2025 – Nov 2026".
   - `stats.asOfIso` is 2026-11-01, so November can't be counted in either.
   - Fix: label it "Inspections, last 12 months" with the line "November 2025 to October 2026, visits
     and re-checks." Then align 19 (see 19-3).
2. **nit: phone label.**
   - At 390, the chapter-1 superscript drops to its own line under the label (`qa/390/17-mid.jpg`).
   - With T3/T4 the label breaks onto two lines, and "year" sits on the figure (`sheets/type-390.jpg`).
   - Fix: `@container (max-width:699px){.fx17-stat{font-size:clamp(30px,9.2cqw,44px);white-space:nowrap}}`.

## 18 Alert toast (Virgil Pana, REF-SF5)
The choreography is faithful:
- Spring scale-in (`extra/1440/18-in-0462.jpg`), then the expand spring with the body fading in late
  (`18-expand-0081` → `0207`).
- The timer line, the timer row folding on "Stop", and a right slide-out on close.

The accessibility is right: polite live region, no focus steal, the timer pauses on hover/focus,
Escape closes, and focus returns to "Send a test alert".

1. **must-fix: the only two non-passes are a pho shop in Chinatown and a taqueria in East Boston.**
   - The alerted place is "Harbor Pho · Chinatown · Conditional". The only other non-pass in the
     followed list is "Saltbox Taqueria · East Boston".
   - The roster has both as passes (Fenway, and Chinatown).
   - Fix: take `FOLLOWED` from `LAB.mock.places(7, seed)`. For the alert, use the roster non-pass with
     the most recent `inspected` and a neutral name, e.g. "Kettle Tea Room · Allston · Conditional ·
     Oct 16, 2026", with its earlier pass as "Before".
2. **must-fix (phone + reduced motion): the resting toast slices a line of copy.**
   - Reduced motion rests expanded. At 390 the toast's top edge cuts through "new result comes in."
     (`sheets/crop-18r.jpg`). The full-motion expand does the same at `extra/390/18-expand-0205.jpg`.
   - Fix: in reduced motion, rest collapsed (`expanded = false` in `show()`; the body stays one tap
     away). On phones, also cap the expanded body at `max-height: 48cqh` with internal scroll, or dim
     the page behind it (`.fx18-page{opacity:.35}` while expanded) so it reads as a layer, not a
     collision.
3. **should-fix: "Follow-up · Dec 4" invents a fact.** The City's open data publishes results, not
   scheduled re-inspection dates. Replace it with "Re-inspection · not yet published", or drop the fact
   and keep Violations / Critical.
4. **should-fix: the toast barely lifts off the page.**
   - It's `--surface` on `--bg` with a 1 px line. The reference is a raised card.
   - Fix: give `.fx18-fill` `--surface-2` and add a soft shadow from the darker of `--bg` and `--ink`
     (copy `darkToken()` from 22/24).
5. **nit:** on phones, tapping the toggle paints Chrome's default teal tap highlight
   (`extra/390/18-expand-0081.jpg`). Add `.fx18 button{-webkit-tap-highlight-color:transparent}`, as
   22–25 do.
6. **nit:** at 390 the title breaks "…a place you / follow". Use `text-wrap:balance` on `.fx18-title`.

## 19 Donut + line (Spectra, REF-SF6)
The three measured moves are all there:
- The ring sweeps from 12 o'clock on the fitted curve while the % counts linearly behind it.
- The line draws ease-out past a peak marker that's already in place.
- The KPI counts up, and each block plays once on scroll-in (`extra/1440/19-in-*.jpg`).

The numbers are honest and consistent: 6,683 + 1,882 + 847 = 9,412, the months sum to 9,412, and 71%
matches `passRate`. There's a hover crosshair, an sr-only table, and the legend uses icon + label
stickers. The phone stack is designed.

1. **should-fix: a juror would call this a stock analytics dashboard.**
   - A KPI top right, a rounded card and a gridded area chart could be dropped onto any SaaS admin
     unchanged, which fails the anti-generic check. Keep the three moves and make the layout editorial:
   - Fold the KPI into the line block: "9,412 inspections" counts up at the line's right end as it
     draws, and the separate `.fx19-kpi` goes.
   - Strip the line chart to a baseline. Direct-label three points (Jan low 470, Jun peak 1,104, last
     month) and drop the y-axis ticks and grid.
   - Let "71% passed" be the headline number the ring wraps around, at hero size.
2. **should-fix: in other palettes the status segments vanish into the accent plate.**
   - The plate is `--lime`, so in A2 light the 71% pass arc is #0B517F on #2A43FF (1.34:1). In A1 light
     the fail arc is #90101A on #FF5F1F (`sheets/donut-pal.jpg`).
   - Fix: draw the ring on a neutral disc (`<circle r="92" fill="var(--surface)">` behind the track),
     or make the plate `--surface-2` and keep lime for the % only.
3. **should-fix: November is plotted as a full month (678) when the data is "as of Nov 1".**
   - Fix: run the series Nov 2025 → Oct 2026 and the label "Nov 2025 – Oct 2026", which also matches
     17-1.
   - If November stays, draw its segment dashed and label it "Nov, to date".
4. **nit:** the contract says status colours appear only in `LAB.status`. They're the right encoding
   here, so record the exception in design-lab/README.md ("charts of results may use --pass/--cond/
   --fail when each is legend-paired with a LAB.status sticker").
5. **nit:** the line orphans "release." at 390 and with T2. Use `text-wrap:pretty` on `.fx19-copy`.

## 20 Beeswarm (ProPublica, REF-BF3b/BF7a)
At a glance this is the Chicken Checker:
- A sentence with a verdict chip.
- A swarm on a 0–100 axis with a labelled median.
- An outlined focus marker with its value hanging below.

The added motion is good: dots spread out of the axis line, the "more" side lights outward from the
marker, and the marker glides on ProPublica's measured tab curve while the split redraws with it
(`extra/1440/20-glide-*.jpg`). It's the right idea for SafePlate.

1. **must-fix: the comparison highlight disappears after a remount or resize.**
   - `DOTS[i].on`, `cx` and `cy` live at module scope, so they're shared by every mount.
   - `layout()` builds fresh circles, but `setSplit()` only toggles a class when `d.on` changes, so the
     new circles never get `is-more`.
   - Verified (`verify.mjs`): 396 lit dots → 0 after resizing 1440 → 1300. Reduced motion after a
     normal mount shows 0 lit while the key still says "95% had more violations"
     (`qa/1440/20-reduced.jpg`, `qa/390/20-reduced.jpg`).
   - The section and the index preview also overwrite each other's `cx/cy`.
   - Fix: keep per-mount arrays (`const pos = DOTS.map(() => ({cx:0, cy:0, on:false}))`) and reset `on`
     whenever `dotEls` is rebuilt, or toggle the class unconditionally in `setSplit()`.
2. **must-fix: the words say "violations", but the chart plots risk score.**
   - The sentence, the chip, the key ("95% had more violations") and the axis captions ("← fewer
     violations") describe a count. The axis, the header and the marker are the 0–100 risk score.
   - Fix: "Marigold Bakery has a lower risk score than most Boston kitchens." Chips: "a lower / about
     the same / a higher risk score than". Key: "95% score higher · 2% lower". Captions: "← lower risk ·
     higher risk →". Alternatively, plot violations in 24 months and keep the wording.
3. **must-fix: "Lantern Dumpling Room" carries the non-pass again** (13, 21 and now here, as "had more
   violations than most" in a lime chip).
   - The roster has it as Mission Hill/pass/risk 20, and "Copper Oyster Bar" as Downtown/pass.
   - Fix: build `FOCUS` from the roster: a low pass, the place nearest the median, a conditional and a
     fail, with neutral names (e.g. Granite Bakery 8, Clover Diner 49, Juniper Market 83).
4. **should-fix: the pressed button turns into a blank black pill in A1 light**
   (`sheets/pal-A1l-1440.jpg`). `background:var(--ink); color:var(--on-lime)` is #141618 on #141618 there.
   Use `background:var(--lime); color:var(--on-lime)`, which is the pair the palettes guarantee.
5. **nit:** on phones the dots shrink to r ≈ 2.2 px and the swarm fills a third of the chart. Use
   `r = narrow ? W/150 : W/190` and `.fx20-chart{height:360px}`.
6. **nit:** the dataviz default is a nearest-dot hover ("risk score 31", no names). It's optional
   because the text summary covers the values.

## 21 Re-rank (Vitra, REF-BF8a)
It reads as the Vitra finder:
- A uniform grid becomes a ranked cloud.
- Every plate glides at once, about 290 ms after the answer.
- Matches grow toward the centre, with dated names on the top few. The floating lime card has prev/next
  and "Step n of 4".

The phone version is designed, the reduced state is a real ranking, "1 match" / "No full match" are
honest, and the DOM order follows the rank.

1. **must-fix: the 28 places are hard-coded and contradict the roster and the other effects.**
   - "Harbor Pho" is Back Bay/pass here, Chinatown/conditional in 18, Chinatown/pass in 20 and
     Fenway/pass in the roster.
   - "Saltbox Taqueria" is Chinatown here and East Boston in 16/18. "Copper Oyster Bar" is Back Bay here
     and Seaport in 20.
   - Fix: filter `LAB.mock.places(360)` to the four neighborhoods. Derive the food group from the name's
     second word (Noodle House / Pho / Dumpling Room → noodles, …) and `walk` from distance to a fixed
     point.
2. **should-fix: names ride across other plates mid-glide.** At `extra/1440/21-hood-0508.jpg`, "Tidewater
   Sushi Counter" sits over the "Copper Bagel Co." label and plate. Hide every caption at the start of
   each re-rank (`autoAlpha:0`, 0.15 s) and fade the new set in at `DELAY + MOVE*0.62`, as you already do
   for captions that are new.
3. **should-fix: the same photo sits on neighbouring plates.** In the first grid row the same pho bowl
   appears three times, and the tacos and curry photos three times each across the field. Give each plate its own
   `LAB.media.ids("dish")` image, or order the grid so no photo repeats within a row.
4. **nit:** at plate size, `cannoli-orange` reads as a flat orange disc, like a missing image. Swap it,
   or crop to the pastry (`object-position`).

## 22 Floating card nav (Dapper, REF-N01 / N04b)
It reads as Dapper:
- The highlight slides and resizes.
- The card's own surface morphs down into a panel of tiles while the page dims.
- Nearby → Insights resizes the panel (`extra/1440/22-ins-0162.jpg`), and the shadow appears on scroll.
- The phone card expands into rounded rows with a CTA row, like the probe.

The keyboard verifies end to end: Enter opens, Tab enters the tiles, Escape closes, focus returns to
"Nearby", and `aria-expanded` is correct. The hero photo really is Beacon Hill.

1. **should-fix: "71% passed their latest inspection" is a share of kitchens.** 17 and 19 define 71% as
   a share of inspections. Change the tile to "of inspections passed · last 12 months".
2. **nit:** `.fx22-h` and `.fx22-near-h h4` use `--lime` as a text colour (see Cross-cutting C).
3. **nit (React build):** the card will hide focused content when someone tabs through the page (WCAG
   2.4.11). Set `scroll-padding-top: calc(var(--bar) + 26px)` on the scroller.

## 23 Overlay menu (Duten, REF-N02 / N04)
It reads as Duten on both widths:
- The three-phase burger → X.
- A clip-path wipe with the page shifting down and dimming.
- Two columns rising in their masks, the clip wiping up, and the wordmark rising letter by letter
  (`extra/1440/23-open-*.jpg`).
- The phone version is the inset rounded card.

The focus trap, Escape and focus return all verify.

1. **should-fix: at 1440 the open menu has an empty band through its middle.**
   - Between the credit row and the clip/wordmark there are about 120 px of bare lime
     (`extra/1440/23-open-1811.jpg`). Duten fills it with search and a language row.
   - Fix: make the links `clamp(40px,5.6cqw,84px)` so the two columns carry the upper half. Or move
     `.fx23-sub` down to sit on the foot (`margin-top:auto` with `.fx23-foot` in the same row).
2. **nit:** the header comes after `<main>` in the DOM, so screen readers reach the nav last. Put
   `.fx23-head` first (z-index already stacks it). The same applies to 24 and 25.
3. **nit:** `.fx23-h` and the header colour use `--lime` as text (see Cross-cutting C).

## 24 Dock pill (Phantom, REF-N01b)
It reads as Phantom:
- A hairline grid with corner labels.
- The top bar fades in at 400 ms, then the frosted pill rises 96 px on the measured ease-out, with its
  items following 90 ms apart.
- The lime indicator carries its own dark copy of the labels, so the text flips colour exactly under it
  (`extra/1440/24-move-0344.jpg`).

The indicator move is excellent.

1. **must-fix: the top bar has no ground, so scrolled content runs under its text.** "SafePlate", "Boston
   · inspections as of Nov 2026" and "Sign in" sit on photos and on the cells' corner labels
   (`verify/1440/24v-scroll330.jpg`, `verify/390/24v-scroll330.jpg`, `qa/1440/24-end.jpg`). Fix: make
   the top 76 px solid, `.fx24-scrim{height:110px;background:linear-gradient(var(--bg) 76px,
   transparent)}`, and fade `.fx24-info` once `scrollTop > 0`.
2. **must-fix: at rest the dock covers dated stickers.**
   - At 1440 the pill and the Search button sit on the Larkspur Taqueria / Granite Bakery / Wharf Slice
     stickers (`qa/1440/24-mid.jpg`, and in reduced motion).
   - At 390 the pill hides "Pass · Mar 10, 2026" under Kettle Bagel Co. (`extra/390/24-in-1900.jpg`).
   - Fix: add a bottom scrim under the dock (`.fx24-dock::before{content:"";position:absolute;inset:
     auto 0 -24px;height:130px;background:linear-gradient(transparent,var(--bg) 65%)}`).
   - Also size the first screen so no sticker sits in the dock zone: on phones, `.fx24-lead
     {min-height:calc(var(--stage-h) - 140px)}`.
3. **should-fix: the feed hides fails.** `kitchens()` filters `x.result !== "fail"`, so a "Nearby" feed
   never shows a fail. Drop the filter and take the first roster place per type, whatever its result.
4. **nit:** switching Insights/Following swaps only the headline, and both Search buttons do nothing.
   That's fine for the lab, but note it for the React build.

## 25 Half header (Exat, REF-N03)
The measured behaviour is exact (`verify.mjs`):
- Hiding moves the header −33 px (−50 %) and fades it to 0 together in 200 ms, after the 160 px
  threshold.
- The first upward move brings it back, and a 6 px move down hides it again.
- Tab into the header shows it, and on phones it stays while the menu is open.

The solid accent band over a full-bleed accent hero is Exat's look.

1. **should-fix: when the header returns over the hero, it slices the headline with no visible edge.**
   - It's lime on lime, so "Public data," just looks cut off (`verify/1440/25v-show-mid.jpg`,
     `25v-shown.jpg`). On phones, "Public" disappears entirely (`sheets/type-390.jpg`, T3/T4).
   - Fix: add an `is-scrolled` class when `scrollTop > 0` and give it `box-shadow:0 1.5px 0
     var(--on-lime)`, the same rule weight the hero already uses.
2. **should-fix: the index preview doesn't make the effect legible.**
   - In the 1440 card the header is about 22 px tall, and the 1.7 s frame catches it hidden
     (`qa/1440/25-card-preview.jpg`).
   - Fix: in preview mode, set `--hh: 96px` and scale the header text up 1.4×. Also hold each state for
     at least 1.2 s in `demo(true)`.
3. **nit:** the scroll end leaves an empty band of about 170 px under the footer row (`qa/1440/
   25-end.jpg`). Use `.fx25-end{min-height:calc(var(--stage-h)*.9);align-content:end}`.
4. **nit:** this is the wordiest page in the batch (four step bodies plus a note). Show the step titles
   only, to stay light on text.
5. **nit:** header after `<main>` (see 23-2); `--lime` text in `.fx25-say`, `.fx25-steps b` and
   `.fx25-word` (see C).

---

## Cross-cutting

**A. must-fix: the roster contract is broken in 16, 18, 20 and 21, and that's where the stereotypes come
from.**

The README says to use `LAB.mock.places` for every name ("a name always has the same facts in every
effect"). 22, 23 and 24 do; these four hard-code their places instead:

| Name | Roster | 16 | 18 | 20 | 21 |
|---|---|---|---|---|---|
| Harbor Pho | Fenway · pass | | Chinatown · **conditional** | Chinatown · pass | Back Bay · pass |
| Saltbox Taqueria | Chinatown · pass | East Boston · **conditional** | East Boston · **conditional** | | Chinatown · pass |
| Lantern Dumpling Room | Mission Hill · pass | | | Back Bay · **conditional** | Back Bay · **conditional** |
| Copper Oyster Bar | Downtown · pass | | | Seaport · **fail** | Back Bay · **fail** |
| Wharf Oyster Bar | South Boston · pass | Seaport · **fail** | | | |

The roster spreads its 80 conditionals and 34 fails across every cuisine. The hand-picked examples are
what turn a pho shop, a taqueria and a dumpling room into the faces of failure. Fix all four together:
- Take every place from the roster.
- When one non-pass place is singled out (16's examples, 18's alert, 20's focus), pick a neutral name
  (Diner, Grill, Market, Café, Tea Room).

**B. should-fix: one number, several definitions.**

| Figure | 17 | 19 | 22 |
|---|---|---|---|
| 9,412 | Jan–Nov, "this year" | last 12 months, Dec 2025–Nov 2026 | last 12 months |
| 71% | share of inspections | share of inspections | share of kitchens ("passed their latest") |

`asOfIso` is Nov 1, so use "last 12 months = Nov 2025–Oct 2026" and "share of inspections" everywhere
(17-1, 19-3, 22-1).

**C. should-fix: `--lime` is used as a text colour.**
- Where: 19's KPI, 20's value, 22's headings, 23's headline and header, 24's brand and headline, and
  25's say/steps/word.
- The problem: in A1 light, lime is #FF5F1F on #E8EAE6, 2.51:1, which fails even the 3:1 large-text
  bar. A4 light is 3.76:1.
- The palettes ship `--accent-text` for exactly this, and none of 16–25 uses it. Swap it in for text
  (in D1 the two are identical, so the default look doesn't change).

**D. should-fix: the idle index cards show no effect.** `posters/index.js` is still `LAB_POSTERS = []`,
so all ten idle cards are just a number on a grid until hovered (`sheets/cards-1440.jpg`). Hover and tap
previews do show the effect, except 25 (see 25-2). Run `node design-lab/qa/shoot.mjs --posters` once the
builders are done. It wipes the shared `qa/out`, so coordinate it.

**E. nit: navigation order.** 23, 24 and 25 render their header after `<main>`. Move it first so Tab and
screen-reader order match what people see.

**What's clean across the batch:**
- No numbered rows that read as rankings.
- Every result is an icon + label + date sticker.
- No exclamation marks, and the copy stays within the deck limits.
- All ten hold up under T2–T5 and D2 dark.
- Every phone layout is designed, not shrunk.
