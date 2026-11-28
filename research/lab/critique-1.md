# Critique 1: effects 04–09 (fresh-eyes Critic, 2026-11-27)

Scope: 04 letter-roll, 05 video-type, 06 lens-grid, 07 letter-drop, 08 panel-track, 09 card-stack in
`design-lab/index.html`. I changed no code.

**How I checked.** I ran a copy of `qa/shoot.mjs` (output in my own scratchpad, so the shared `qa/out`
was untouched) at 1440×900, 390×844 and the 320 pass. Every screenshot was compared side by side with the
filmstrips in research/traces/REF-H05, H06, H08, E02, E05, E06 and research/showcase/. Extra shots
covered hover mid-roll, drag, Tab focus, arrow keys, touch tap, mid-transition scroll positions
(0.12–0.9), type options T2–T5 for all six, icon sets I2–I5, and 390 previews. I also took one
measurement in the DOM (09's text box on phones).

**Automated QA:** all six pass. No overflow at 390/320, nothing escapes its frame, no section overlap, at
most 1 WebGL context, no console errors. Copy-my-picks, type remount and icon repaint all work. 07's six
"text cut by frame edge" warnings are expected on a horizontal track.

Ranking: **must-fix** breaks Rafay's rules (overlap, clipping, unreadable signature) or the effect doesn't
read as its reference · **should-fix** a juror or Rafay would notice · **nit** polish.

---

## 04 Letter roll (Opositive Films, REF-H05)
At a glance it matches the reference: the roll (squash up, stretch in), the condensed caps, the round
button, the drifting and tilting photo rows. The 390 auto-roll mid-frame is almost the reference frame.
Tab focus on the button shows a clear ring and rolls the line. Reduced motion is a finished still.

1. **should-fix: the resting headline reads as disabled.** The rest copy is `--muted` olive (#7F963C).
   In the reference the rest state is the strongest colour (white) and the roll goes to the accent. Ours
   only looks finished on hover, and every index preview opens on the olive state. Fix: set the rest copy
   (`.lr-a`) to `--lime`. Give the rolled copy (`.lr-b`) a visibly different, still-strong treatment
   within D1: `color: transparent; -webkit-text-stroke: max(2px, .012em) var(--lime)` (outline), so the
   roll still swaps two distinct states. If Rafay prefers the calm olive rest, at least raise the photo
   shade so the olive doesn't fight the photos.
2. **should-fix: a 1 px seam of bright photo pixels.** It runs along the bottom edge of the photo rows,
   just above the caps (y≈476 at 1440; visible in start/mid/end/hover and in reduced motion, so it isn't
   caused by the tilt). It looks like a sub-pixel gap where `.lr-shade` stops at the rows' bottom. Fix:
   `.lr-shade{bottom:-2px}` and round the rows' height to whole px (or `overflow:clip` on `.lr-rows`).
3. **should-fix: phones roll forever.** On touch, the `startLoop` cycle rolls every 1.6–1.9 s with no end.
   That is restless for a "calm" section, and the reference doesn't loop on touch. Fix: on touch, roll once
   about 1 s after the intro and back, then rest. Tap on the headline or button still toggles. Keep the
   loop only in `mode: "preview"`.
4. **nit:** at 1440, line 1 ("EVERY KITCHEN") stops at x≈1175 and leaves the right fifth empty. The
   reference word spans edge to edge with the button. Either put the button at the end of line 1 or fit
   each line to the full width.
5. **nit:** 08 uses the same headline ("Every kitchen has a story.", idea 3). That's fine in the lab, but
   pick one if both are chosen.

## 05 Video through type (David Alaba, REF-H06)
The layout is faithful: centred rows, drawn rules, the split "before you … order." row, the 1:1 panel
exit, and the 1.25 → 1 settle to a full-bleed clip. Holds up across T2–T5.

1. **must-fix: the footage is unreadable inside the letters, so it reads as gradient text.**
   - Cause: `mix-blend-mode: darken` with lime type caps every pixel at lime (B ≤ 0.36, so the blue pot
     disappears), and the 0.34 lime `screen` lift floods the shadows.
   - Result: the letters show a flat yellow-to-orange wash (zoomed crop: `05-letters-zoom.jpg`). The
     reference shows recognisable footage in the type, and "gradient-filled headline" is exactly the
     generic trope a juror flags.
   - Fix, preferred: make the panel's text/rule colour `#fff` (it's only a mask; with darken the letters
     show the clip in true colour) and drop `.vt-lift` to ≈0.12.
   - Fix, if lime-only must hold: keep lime but grade the clip (`.vt-media video{filter:grayscale(1)
     contrast(1.4) brightness(1.05)}`) and drop the lift to ≈0.15, so light and shadow structure reads
     inside the strokes.
   - Either way, re-check the reduced-motion poster, which has the same olive look.
2. **must-fix: the meta block lags the panel and sits on the headline.** `[panel, lift, meta]` all tween
   `yPercent: -100`, but meta's own height is about 110 px. So "Every inspection the City of Boston
   publishes…" moves only about 110 px while the type passes under it. At 390 mid-scroll it is printed
   over "before you" (text on text, `out/390/05-mid.jpg`); at 1440 it collides with the rows at the top.
   Fix: move meta by the screen height, not its own: `.fromTo(meta,{y:0},{y:()=>-screen.clientHeight,
   duration:EXIT})` (function value, invalidate on resize), or nest meta in a non-blended wrapper that
   travels with the panel.
3. **should-fix: the "Pause video" pill is crossed by the type during the exit.** On desktop the rule and
   "order." slide under it at p≈0.3; on phones, "you" does. In the 390 card preview it also stacks with
   the lab's own round pause button. Fix: make it a 44×44 round icon-only button
   (`aria-label="Pause video"`, `aria-pressed`) so the type passes a small chip, not a 140 px pill.
4. **nit:** at 390 the clip is a landscape source cropped to portrait and then scaled 1.25, so it looks
   soft in the exit frames. Use a larger or portrait source for phones, or start the scale at about 1.12
   below 720 px.

## 06 Lens grid (Phantom, REF-H08)
This reads as Phantom: barrel lens, drift against the cursor, a lit cell, a drag that pans with the
~14 % zoom-out. The focused kitchen's status sticker has icon, label and date. Arrow keys and buttons
work, and the live region speaks the result. Touch tap focuses the tile. Reduced motion is a designed
flat grid.

1. **should-fix: the whole grid is murky.** `uDim 0.34` plus a 0.72 vignette leaves resting tiles at about
   a third of their brightness. In the Phantom filmstrip the resting tiles stay vivid and only the hovered
   cell lifts, so ours reads as "dark grid, one lit tile" rather than "vivid grid under a lens". Fix:
   `uDim` 0.6–0.65 with a fine pointer, vignette 0.5, and keep the lit cell's `--surface-2` plate.
2. **should-fix: the heading plate slices the grid.**
   - The square `--bg` plate cuts tiles mid-photo: an ~80 px photo sliver at x≈496–575 at 1440. At 390,
     a clipped label ("…ITE SLI") peeks beside it, and during a drag it cuts through tile labels. It
     looks unfinished.
   - Fix: either (a) align a column edge with the plate's right edge at rest (offset `uOffset.x`) and
     feather the plate's right and bottom edges with a 24–32 px `--bg` gradient, or (b) make it a floating
     card (all corners rounded, 1 px `--line-strong` border, inset by the gutter) so the cut reads as
     layering, the way Phantom's chrome floats.
3. **should-fix: the sticker hides the tile you just picked.** `.lg-tag` covers about 45 % of the focused
   photo (`06-keys.jpg`, `06-hover.jpg`). Fix: anchor it to the cell's bottom label strip so it overlaps
   only the photo's last 8–12 px, or place it in the cell gutter beside the photo.
4. **should-fix: tile numbers 01–20.** The right-aligned index numbers in the atlas labels sit next to
   restaurant names and a status, so they read as a ranking. Rafay also rejected the numbered index.
   Fix: drop the `String(i + 1).padStart(2, "0")` label from the atlas.
5. **should-fix: the keyboard focus ring is mostly hidden.** Tab to the grid draws the inset ring only on
   its top and right edges: the heading plate covers the top-left, the picks bar covers the bottom, and
   the lime tile ring appears only after the first arrow key. Fix: on `focus` (when `:focus-visible`), set
   `S.ringT = 1` so the focused tile shows its lime ring immediately. Optionally move the stage ring to a
   `::after` overlay above the canvas but below the plate.

## 07 Letter drop (Truus, REF-E02 + E05b)
The strongest of the six. Side by side with the Truus filmstrip it reads the same at a glance: letters
waiting raised and rotated, dropping with elastic as they cross, status stickers popping, the drawn loop
arrow. Every sticker is dated, the score has "as of Nov 2026", the copy is calm. Reduced motion is a
designed static line with the disc inline. Holds at 390, 320 and T2–T5.

1. **should-fix: the end frame slices a word.** At p=1 (1440) the left edge cuts "One" to
   "ne number, (23) read plainly.", which reads like a typo on the frame people stop on. Fix: when
   computing `x1`, clamp so the stage's left edge falls in the word gap after "One"
   (`x1 = Math.max(x1, gutter − leftIn(word2, track) + 0.2em)`), or end on the full line by easing the
   font to about 8cqw in the settle phase.
2. **nit: weight.** Truus' drop relies on heavy letters reading as objects. At T1 (regular) the strokes
   read thin, while T2/T3/T5 look much closer to the reference. Fix:
   `.fx07-head{font-weight:max(600,var(--display-weight))}`, as 04 does.
3. **nit:** the disc's "OF 100" is about 15 px mono rotated −8°. Fine at 1440, close to the floor at 390
   (`max(10px,.085em)`). Consider 11–12 px minimum.

## 08 Panel track (S-2K, REF-E05)
The horizontal slide, the date line reveals and the gauge HUD (day counter, visit 01/03) are right. The
phone version stacks like the reference, with a sticky HUD. Statuses are dated stickers; the copy is
factual and calm.

1. **must-fix: the headline runs into the info text with wider fonts.** Under T3, T4 and T5, "Every
   kitchen has a story." (fixed `clamp(48px,9.2cqw,168px)`, `nowrap`) overlaps "Walk-in cooler held food
   at 46°F…" in the right column (`extra/g-type-08.jpg`). That is text on text. Fix: fit the headline in
   JS to the left 7 columns, measured after fonts load like 04 and 05 do (`fs = min(clamp, 0.56·W /
   measuredWidth·100)`), or allow it to wrap to 3 lines with `max-width: 58%`.
2. **should-fix: on phones the sticky HUD rides over content.** The 104 px HUD in the right gutter covers
   every photo as it passes. As panels scroll it also covers the right end of the Conditional sticker
   (the "2026" of the date), since the sticker spans to x≈310 and the HUD starts at x≈270. Fix on phones:
   either shrink the HUD to about 72 px and give `.fx08-info` and the photo a right lane, or turn it into
   a slim tick strip pinned to the stage bottom, with 40 px bottom padding on panels.
3. **should-fix: the phone top labels crowd the headline.** Three stacked mono lines end about 8 px above
   the "Every kitchen" caps. Fix: in stacked mode, 20–24 px under `.fx08-top`, or merge to two lines
   ("Copper Dumpling Room · Chinatown · 3 visits").
4. **should-fix: the example leans on a stereotype.** The only failing example is "Copper Dumpling Room ·
   Chinatown", which reads as the dumpling place in Chinatown being the one that fails. For a calm,
   trustworthy site, use a neutral fictional name and neighbourhood (e.g. "Granite Street Kitchen ·
   South End").
5. **should-fix: the panels are generic.** Each panel is a plain 12-column "date + photo + sticker +
   line"; only the slide and the HUD say S-2K. S-2K's panel 1 has the H-pattern gear diagram with a dot
   that moves. Fix: replace panel 1's empty middle with a 3-node visit line (Feb 11 → Feb 25 → Sep 8)
   whose lime dot travels with the scroll. Optionally give the big dates the extra parallax (xPercent −30)
   that S-2K gives "PURE ANALOG THRILL".
6. **nit:** between visits the HUD reads "Day 092", which looks like a data point. Label it "Days since
   visit 1", or snap the number between real visit days.
7. **nit:** the card subtitle wraps ("S-2K (Honda S2000 tribute) · scroll"). Set `inspiredBy.site` to
   "S-2K".

## 09 Card stack (Get Hyped, REF-E06)
The tip-back reads like the reference: the previous card narrows into perspective and peeks above the
arriving card (`extra/09-p0.35.jpg` vs the REF-E06 5324 ms frame). Per-card stickers are dated, the copy
explains each result calmly, and reduced motion is a plain list.

1. **should-fix: the cards are indistinguishable.**
   - All three cards share one ground (`--surface-2`) and border, so the receding and arriving cards merge
     into one olive slab (`extra/09-p0.18.jpg`). Get Hyped's read depends on each new card being a new
     colour.
   - Fix within D1: add a lime lead card (`--on-lime` text) carrying the section line, e.g. tag "Idea 4",
     headline "One number, read plainly." or "What a result means". The first stack step becomes a real
     colour change without mapping lime to a status. This also anchors the section to its idea: the cards
     explain results, not the score.
   - Then alternate `--surface-2` and `--surface` for the result cards and raise the receding card's
     shade from 0.45 to about 0.7.
2. **should-fix: phone text box overflow.** The status sticker is shrunk with `scale:.82`, which keeps its
   full layout width, and that width sets the `.fx09-foot` grid column. The Conditional card's line box
   measures 41→376 px on a card ending at 370 px, so it is clipped by `overflow:hidden` on wider fonts;
   at 320 the Fail line touches the border. Fix: `.fx09-foot{grid-template-columns:minmax(0,1fr)}`, and
   use `LAB.status(…, {size:"sm"})` on phones instead of `scale`.
3. **should-fix: phone composition.** The photo floats left at about 55 % width, with an empty right half
   and a tall gap under the title. Fix: `width:78%; justify-self:end` (mirroring desktop), or centre it
   and let the title sit lower.
4. **nit:** the giant result word is brand lime for all three, so "Fail" in the brand highlight colour
   sits beside its own red sticker. Consider `--muted` or an outline for the word and keep the lime for
   the photo border and number, so the sticker alone carries the status.

---

## Cross-cutting (lab chrome, not the effect files)
- **Idle index cards show no effect.** `posters/index.js` has `LAB_POSTERS = []`, so all six idle cards
  show a generic "0N" plus grid, and at 390 the Preview pill sits on the digits. Run
  `node design-lab/qa/shoot.mjs --posters` once the builders are done. That run wipes the shared
  `qa/out`, so coordinate.
- **390 previews: the lab's round pause button covers effect content.** In 05 it stacks on the effect's
  "Pause video"; in 06 it cuts the heading to "…near yo". Move the card's pause into the card footer or
  inset the preview viewport below it.
- Hover previews at 1440 and tap previews at 390 all show the effect (04 rolls, 05 exits, 06 tours and
  drags, 07 drops, 08 slides, 09 stacks).
