# Critique 4: effects 26–32 (fresh-eyes Critic, 2026-11-28)

Scope: 26 magnetic, 27 photo-pile, 28 name-pop, 29 sticker-footer, 30 cursor-dent, 31 scramble, 32 camera-scroll
in `design-lab/index.html`. I changed no code.

**How I checked.** I ran `qa/shoot.mjs --ids=26,…,32` into my own scratchpad (shared `qa/out` untouched) at
1440×900, 390×844 and the 320 pass, and compared every shot with the reference evidence: traces REF-E13
(magnetic-desktop), REF-E08 (trail desktop + mobile), REF-G1 (home-desktop + showcase hover/click frames),
REF-G2 (click-desktop + g2-m), REF-G3 (desktop + mobile sheets), showcase REF-SA6 and catalog REF-E16b. Extra
scripts added:
- pointer paths: 26 enter / pull / release / sweep, 27 sweeps through and onto the headline and caption, 28 hover
  over five names at 90 / 230 / 630 ms, 30 slow glide, fast sweep (synthetic 120 Hz events too), hover, drag;
- clicks: 30 open (77 / 153 / 307 / 700 / 1250 / 1800 ms) and Escape close (112 / 261 / 407 / 1100 ms), 31 reform
  (300 → 3000 ms), dissolve, second word, each field key; phone taps on 26, 27, 30, 31;
- scroll stations on 32: 18 progress points at both widths, plus each caption fully settled;
- palettes A1 light, A2 light, D2 dark at 1440 (A1 light + D2 dark at 390), type T2–T5 at 1440 (T3, T4 at 390),
  and a 1024×768 / 768×1024 pass;
- keyboard runs on 26, 28, 29, 30, 31, reduced-motion interactions on 26, 28, 30, 31, 32, the pause button on
  30/31/32, and fps on 30/31/32 (headless Chromium on the Intel UHD GPU via ANGLE/D3D11);
- data probes: every restaurant name looked up in `LAB.mock.places(360)`, neighborhood counts, the roster's
  latest inspection date, sticker font sizes, and the left/right photo edges of 28 at 1440 / 1280 / 1024 / 768.

File names below refer to that scratchpad (`…/scratchpad/c4/qa/<w>/`, `interact/<w>/`, `pal/<w>/`, `type/<w>/`,
`probe/<w>/`, `tab/`, `sheets/`); it may be cleared, so the findings carry their own numbers.

**Automated QA:** all seven pass with no problems and no warnings: no overflow at 390/320, nothing escapes its
frame, no section overlap, at most 2 live WebGL contexts, no console errors. Copy-my-picks works.

**Performance:** 60 fps on 30 (fast sweeps and the open), 31 (idle field and reform; one 33 ms frame) and 32
(wheel scroll). 32 draws 3 calls on desktop and 1 on phones. Pause freezes 30, 31 and 32 (identical frames 0.8 s
apart). No element in the seven sets `cursor: none`.

**The headline: the data contract finally holds.** All seven take every name from the canonical roster, and every
non-pass they single out has a neutral name (Kettle Tea Room, Ferry Grill, Marigold Kitchen, Juniper Market).
This is the first batch with no cuisine-coded non-pass. What's left is smaller: 32 still uses the old number
definitions, 29 shows a result dated after the data cut, and two bugs break text or controls (32's headline,
30's reduced-motion button).

Ranking: **must-fix** breaks Rafay's rules (overlap, clipping, unreadable signature), misstates data, or the effect
doesn't read as its reference · **should-fix** a juror or Rafay would notice · **nit** polish.

---

## 26 Magnetic follow (Dennis Snellenberg, REF-E13)
At a glance it reads as Snellenberg's "About me" button:
- A round button on a hairline over a place name.
- The fill rises from below on enter and leaves through the top (`interact/1440/26-1-enter-150.jpg`). The button
  and label pull toward the pointer on two layers, then snap back elastically.
- A full sweep across the button keeps the fill up the whole way (no leave/enter flicker).

The phone version is designed: tapping fills the button from below, and tapping again drains it out through the
top (`interact/390/26-1-tap-100…26-3-untap-300`). Keyboard focus raises the fill with a 3 px ring, and Enter
toggles. Ferry Café · Beacon Hill · Pass · Oct 27, 2026 matches the roster. It's a faithful micro-interaction,
but it isn't award-level on its own; it works as a component.

1. **should-fix: hovering "Following" makes it look unfollowed.**
   - The fill is always the other colour, so on a followed button the dark surface rises under "✓ Following"
     (`interact/1440/26-7-pill-hover.jpg` shows the same on the "Every new result" pill).
   - Fix: while `m.on` and hover/focus, roll the round button's label to "Unfollow". The dark fill then reads as
     a preview of the action, like the familiar Following → Unfollow pattern.
2. **should-fix: the visible label isn't in the accessible name (WCAG 2.5.3).**
   - `aria-label="Follow Ferry Café"` stays fixed while the visible label says "Following".
   - Fix: drop the `aria-label` and put an sr-only " Ferry Café" inside the label, or set `aria-label` to
     "Following Ferry Café" in `setOn`.
3. **nit: the alert options are two independent toggles.**
   - Both can be on or off, and "Every new result" is on before anything is followed.
   - Fix: make them one `role="radiogroup"` with `aria-checked`, and mark the group `aria-disabled` until a place
     is followed.
4. **nit: about 150 px of empty band at 1440 between the headline and the rule** (`qa/1440/26-start.jpg`).
   Shrink `.mg-air`, or set the place name at Snellenberg's work-list scale (`clamp(48px,6cqw,96px)`) so the
   button sits on a real row.

## 27 Photo pile (Telescope, REF-E08)
It reads as Telescope's closing scene:
- A tight pile with dust squares trails the pointer on a smooth lag and settles without overshoot.
- New photos land on top as it travels (`interact/1440/27-1-move-*.jpg`).
- The pile is pushed out of the headline and caption boxes, so it never covers text (`27-4-on-headline.jpg`,
  `27-5-on-caption.jpg`).

The caption naming what an inspector checks (correct Food Code facts: 135 °F / 41 °F / 165 °F, 90-day shellfish
tags) is a good SafePlate twist. Reduced motion is a designed still pile. On phones, a sideways drag and a tap
both work, and a vertical swipe still scrolls the page (299 px).

1. **should-fix: on phones the pile only moves when dragged.**
   - The reference's mobile pile drifts on its own (`traces/REF-E08/trail-mobile/sheet.jpg`). Ours sits still in
     a large empty field (`interact/390/27-0-rest.jpg`).
   - Fix: on narrow full mode, run the preview's idle path at about half speed while the section is in view. Stop
     it on touch, resume 3 s after the last touch, and honour `ctx.paused`.
2. **should-fix: the 14 checks are reachable only by moving a pointer.**
   - The pile is `aria-hidden`, and the caption isn't live, so keyboard and screen-reader users get one check.
   - Fix: add a 44 px "Next check" button beside the caption. It spawns two photos and advances the caption, and
     it doubles as the touch alternative. Also add an sr-only `<ul>` of all 14 checks.

## 28 Name pop (Places & Spaces, REF-SA6)
The signature matches the Dribbble shot:
- Hovering or focusing a name pops two tilted photos out of the dashes on the measured spring (the overshoot is
  visible at 230 ms, `interact/1440/28-1-5-230.jpg`).
- The readout rolls to the neighborhood's count and its latest dated result.

The phone version is well designed: a reading line holds at mid-screen, and the name crossing it slides aside for
its photos (`interact/390/28-1-scroll-*.jpg`). The data is roster-true: Beacon Hill → Ferry Café, Oct 27, and
Allston → Kettle Tea Room, Conditional, Oct 16. The keyboard pops photos with a visible ring.

1. **should-fix: a name at the start of a line pushes its left photo against the stage edge.**
   - Measured left photo edges: 9 px from the edge at 1440, 1 px at 1280, −3 px (clipped) at 1024 and −2 px at 768.
   - T3/T4 move Beacon Hill (the start state) to a line start, so the default view shows it
     (`sheets/type-1440a.jpg`).
   - Fix: `.np-flow{padding-left:.45em}` (em of the flow size), and subtract it from `availW` in the fit loop.
2. **should-fix: the list leaves out five of the roster's 17 neighborhoods: Chinatown, Roxbury, South End,
   Mission Hill and Brighton.**
   - Under "What's safe to eat near you", leaving out Chinatown and Roxbury reads as a judgment. The shown
     counts also sum to 2,273, not 3,184.
   - Fix: build `HOODS` from the roster's neighborhoods (17, alphabetical) with photo pairs for the five. The fit
     loop already shrinks the type (about 66 px at 1440), and the counts then sum to 3,184.
3. **nit: on phones, North End, Seaport and South Boston reach the reading line only after the docked readout has
   scrolled away** (`interact/390/28-1-scroll-100.jpg`). Fix: `.np.is-narrow .np-list{padding-bottom:calc(var(--stage-h)
   * .5 - 1.2em)}`.
4. **nit:** `aria-pressed` on 12 mutually exclusive buttons announces each as a toggle. Use `aria-current="true"`
   on the active name instead.

## 29 Sticker footer (Truus, REF-E16b)
At a glance this is the Truus footer:
- An accent panel with link columns.
- A giant wordmark cropped by the bottom edge.
- Seven stickers pop on in a new random order with the measured elastic each time it enters
  (`interact/1440/29-1-pop-*.jpg`), and touching a sticker pops it again.

The phone version splits the wordmark into "Safe / Plate", each line spanning the width. Reduced motion has every
sticker in place. Link focus is visible. It holds under T2–T5.

1. **must-fix: "Pass · Nov 12, 2026" is dated after the data's as-of date.**
   - `stats.asOfIso` is 2026-11-01, and the roster's latest inspection is Oct 27, 2026. The date is copied from
     the README's `LAB.status(…, "2026-11-12")` example.
   - Fix: use dates on or before Oct 31, 2026, ideally from the roster. Update the README example too (see F).
2. **should-fix: the three result stickers belong to no kitchen.**
   - A bouncing "Fail · Sep 18" on the brand wordmark makes a failure into decoration, and a result with no place
     isn't data.
   - Fix: keep one Pass sticker, dated and named from the roster (e.g. "Ferry Café · Pass · Oct 27"). Replace
     Conditional and Fail with data stickers that suit idea 7: "3,184 kitchens" and "9,412 inspections · 12 months".
3. **should-fix: in A1 light the wordmark has 2.5:1 contrast** (#E8EAE6 on #FF5F1F, `sheets/pal-A1l.jpg`).
   That fails 3:1 even for large text. Fix: `.fx29-wm{color:var(--on-lime)}`. In D1 and A2, `--on-lime` equals
   `--bg`, so nothing else changes.
4. **should-fix: phone sticker text is 12 px for labels and 10.3 px for dates at 390** (measured). Fix: a phone
   floor of 15 px, `const s = Math.max(narrow ? 15 : 12, Math.min(24, F * 0.075))`, then re-check the `TALL` anchors.
5. **nit: the credit appears twice (Source column + credit sticker) and "As of Nov 2026" twice (column + seal).**
   Drop the column's "As of" line; the seal carries it.
6. **nit: at 768×1024 the one-line wordmark leaves about half the panel empty** (`tab/29-768.jpg`). Use the
   two-line layout when the panel is portrait (`narrow = W < 600 || stageH > W * 1.15`).

## 30 Cursor dent (Jesper Landberg, REF-G1)
It reads as Landberg:
- A curved ribbon of photo sheets over a fading grid floor.
- A click presses the card, washes it to the ink colour with a crater at the click point
  (`interact/1440/30-4-open-153.jpg`), and grows it into a full sheet that settles by 1.25 s.
- The close runs the traced curve back to the card.
- Drag, horizontal wheel, the arrow keys, the HUD and Escape all work, and focus returns to the stage.

The phone version is the reference's flat stack with a tap-to-sheet. The non-passes are neutral names (Marigold
Kitchen conditional, Juniper Market fail), and the sheet carries a dated status sticker.

1. **must-fix: in reduced motion (and in the no-WebGL fallback) the HUD's "current kitchen" button doesn't open
   the sheet.**
   - Verified: a click and Enter both leave the sheet closed, while clicking the centre card works.
   - Cause: `domTransition.open` reaches state "open" synchronously in reduced motion. The `wrap` click listener in
     `buildRow` then sees state "open" with a target that isn't `.fx30-sheet` or `.fx30-card`, and closes it.
   - Fix: `if (T.state === "open" && !e.target.closest(".fx30-sheet, .fx30-card, .fx30-hud")) T.close()`.
2. **should-fix: the sheet promises a timeline it doesn't show.**
   - It repeats "Each visit, each violation, each fix, in order, with its date." over one result and a bare band
     of about 180 px (`probe/1440/30-reduced-card-open.jpg`, same on phones).
   - Fix: fill the band with the last three visits as dated rows (date · `LAB.status` sm · violations). Make the
     newest the roster's `inspected`/`result`, seed the earlier ones from the place id, and drop the repeated line.
3. **should-fix: the dent is faint next to the reference.**
   - A fast sweep mostly bends card edges (`sheets/dent.jpg`). REF-G1's 4306–4702 ms frames show the Solare
     sheet visibly buckling across its face.
   - Fix: try `GAIN` 0.09 → about 0.13 and desktop `uPull` 16 → about 26, then compare a matched sweep with the
     REF-G1 home-desktop frames.
4. **nit: the sheet is `aria-modal="false"` but acts modal.** The HUD is inert and the ribbon covered, yet Tab from
   the close button leaves the sheet while it stays open. Trap focus as 23 does and set `aria-modal="true"`.

## 31 Scramble field (Aino, REF-G2)
At 1440 it reads as Aino:
- A field of pinched ASCII lenses breathing, with "CLICK" riding the edge.
- A click scatters it to noise and reforms "SAFEPLATE" / "PUBLIC DATA" (`interact/1440/31-2-reform-*.jpg`),
  and a second click dissolves it.
- The field-name buttons scramble exactly as measured: only the centred 3 glyphs, 26 ms ticks, locked by 690 ms
  (`sheets/i31h.jpg`).
- Each key forms its value (`31-5-key-*.jpg`), and the live region announces it.

The record is roster-true (Copper Café · North End · Pass · Oct 15, 2026). Reduced motion freezes the field and
swaps words instantly. Field focus shows an inset ring.

1. **should-fix: on phones the formed words can't be read** (`interact/390/31-5-key-business.jpg`,
   `31-5-key-date.jpg`, `31-2-reform-2200.jpg`).
   - COPPER CAFÉ, OCT 15 2026 and SAFE PLATE come out about 6 cells per letter, which reads as noise. The
     reference doesn't form words on phones, so this payoff is ours to make legible.
   - Fix: on narrow screens, form only short tokens (SAFE / PLATE, DATA) using the full height between the top
     labels and the copy block. For the record keys, scramble the DOM value itself (same 26 / 690 ms) instead of
     forming it in the field.
2. **nit:** the top label "Idea 7 · City data" shows the lab's internal numbering. Use the kicker pattern
   (`LAB.icon` + `idea.short`) as 26–30 do (see E).

## 32 Camera scroll (La boîte à slides, REF-G3)
At a glance it reads as La boîte à slides:
- The camera flies a scroll-mapped path from straight down to a late street-level dive, through a city of
  roster-binned tiles.
- Three full-screen wipes with the curved front run linear in scroll and re-ink the city as they pass
  (`sheets/i32-1440.jpg`, p003 / p042 / p069).
- Captions arrive at stations over a dimmed patch.

The phone version is the reference's single quad with the same wipes over a plan view. The reduced still is
designed (three numbers over the city).

1. **must-fix: the first wipe swallows the headline.**
   - The headline is drawn in the start ground's ink, and the incoming ground is that same colour. From p ≈ 0.02
     to 0.10, "kitchens are doing" disappears into the front (`interact/1440/32-p003.jpg`, `32-p008.jpg`).
   - It happens at both widths, in D1, A1, A2 and D2, and with every type option (`sheets/pal-A2l.jpg`,
     `sheets/type-1440b.jpg`).
   - Fix (the reference's move): render a second copy of each caption in the next ground's ink and clip it with
     the same front, using `clip-path: path()` updated in `paintLabels`, so the letters flip colour exactly at the
     curve.
   - Cheaper alternative: fade `capA` out by p 0.012 instead of 0.055.
2. **must-fix: the numbers use the old definitions.**
   - The captions say "9,412 · inspections this year" and "71% · passed on the day · Routine inspections with a
     pass result, January to November". The sr-only text says "inspections this year".
   - Canonical: 9,412 = inspections in the 12 months ending Oct 31, 2026, and 71 % = the share of those
     inspections that passed.
   - Fix: "9,412 · inspections in the last 12 months" (note "Nov 2025 – Oct 2026"). "71% · of those inspections
     passed" (note "A pass on the day, all inspection types"). Apply the same text to the reduced still and the
     sr-only line.
3. **should-fix: the sr-only line calls it "a 3D map of Boston's blocks".** The grid is turned a quarter and binned
   from cluster centres. Call it "a stylized grid of city blocks; taller tiles had more inspections".
4. **nit:** "Idea 6 · Boston-wide insights" shows the lab's numbering (see E).
5. **nit:** at the 71 % station the phone plan view pans off the grid, leaving tiles only on the right edge
   (`probe/390/32-cap-535.jpg`). Clamp `uCenter.x` so the tiles fill at least 60 % of the frame.

---

## Cross-cutting

**A. Fixed: the roster.** All seven use `LAB.mock.places`, and every name I looked up has the same facts
everywhere. The only remaining exception is 29's three results with no place (29-2).

**B. must-fix (32): one number, one definition.** 9,412 = inspections in the 12 months ending Oct 31, 2026; 71 % =
share of those inspections that passed; 3,184 establishments; 23 neighborhoods. 32 is the only one of the seven
still saying "this year" and "January to November" (32-2). 28's counts will sum to 3,184 once the missing
neighborhoods are in (28-2).

**C. Fixed: accent as text.** None of the seven uses `--lime` as a text colour; 31 draws its word in
`--accent-text`. The one accent-ground contrast problem is 29's wordmark in A1 light (29-3).

**D. should-fix: the idle index cards still show only a number** (`sheets/cards.jpg`). `posters/index.js` is
still `LAB_POSTERS = []`; this is the third critique to ask. The hover and tap previews show every effect at both
widths. Run `node design-lab/qa/shoot.mjs --posters` once the builders finish (it wipes the shared `qa/out`, so
coordinate).

**E. nit: "Idea N ·" labels.** 31 and 32 show "Idea 7 ·" / "Idea 6 ·" in the effect itself. 26–30 use icon +
short name; match them so nothing internal reaches the React build.

**F. should-fix: the README's example date.** `design-lab/README.md` shows `LAB.status("pass", "2026-11-12")`,
which is after the as-of date; 29 copied it. Change the example to `"2026-10-27"`.

**What's clean across the batch:**
- No numbered rows; 28's names run alphabetically.
- Every status is an icon + label + date sticker.
- No exclamation marks, and the copy stays within the deck.
- Every phone version is designed, not shrunk.
- Every reduced-motion state is a finished composition.
- All seven previews play their signature move at both widths.
- The native cursor is always visible.
