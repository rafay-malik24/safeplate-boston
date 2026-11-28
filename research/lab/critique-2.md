# Critique 2: effects 01–03 and 10–15 (fresh-eyes Critic, 2026-11-28)

Scope: 01 noise-fluid, 02 sun-sphere, 03 glass-lens, 10 zoom-through, 11 scrub-footage, 12 curtain,
13 staircase, 14 scribble, 15 slit-reveal in `design-lab/index.html`. I changed no code.

**How I checked.** I ran `qa/shoot.mjs --ids=01,02,03,10,11,12,13,14,15` into my own scratchpad (shared
`qa/out` untouched) at 1440×900, 390×844 and the 320 pass, then compared every shot with the filmstrips
in research/traces/REF-H03, H03b, H04, E07, H07, E10, E15 (REF-H06b and REF-E15b have catalog records
only; I used the H07 intro frames, showcase/REF-H07 and showcase/REF-truus/load-frames.jpg). A second
script added:
- mouse strokes on 01–03 and touch drags at 390;
- 03 at p 0.08/0.15/0.3/0.5;
- 10, 11 and 13 at several mid-scroll points;
- timed frames of 12, 14 and 15 every ~150–300 ms through the transition, at both widths;
- Tab/Enter on 12's nav;
- type options T2–T5 at 1440 for all nine, and T3 and T4 at 390;
- icon sets I1–I5 on 12 and 14;
- a frame-time probe.

File names below refer to that scratchpad
(`…/scratchpad/qa/<w>/`, `…/extra/<w>/`, `…/sheets/`).

**Automated QA:** all nine pass with no problems and no warnings. Nothing overflows at 390/320, nothing
escapes its frame, no section overlaps another, there are at most 3 live WebGL contexts and no console
errors. Copy-my-picks, the type remount (T3), the icon repaint (I5) and the pause toggle all work.

**Performance:** on this machine's Intel UHD (ANGLE/D3D11), 01, 02 and 03 hold 60 fps (p95 16.7 ms)
with the pointer moving. That holds at DPR 1 and at DPR 2, where the canvases are capped at 2160×1254.
None of them showed jank. The one real cost is 11's frame cache (11-4).

Ranking: **must-fix** breaks Rafay's rules (overlap, clipping, unreadable signature) or the effect doesn't
read as its reference or reads as generic · **should-fix** a juror or Rafay would notice · **nit** polish.

---

## 01 Noise fluid (Amaterasu, REF-H03)
The intro works:
- A splash floods the frame and settles before the headline rises on the fitted curves.
- A shader scrim behind the type keeps it readable.
- The preview re-runs the splash.
- Reduced motion is a baked still.

The problem is what you see at a glance: a near-black frame crossed by one olive band. That is the
"stock shader gradient" the brief warns about, and the pointer barely changes it.

1. **must-fix: it reads as a stock aurora gradient, and the pointer barely registers.**
   - Evidence: in `extra/1440/01-pointer-0.jpg`, a fast 1,050 px stroke only bends the band near
     x≈800–1300. In the dark lower left, where the headline is and the cursor spends most of its time,
     nothing shows. Amaterasu's frame is a wide sheet of light with several tonal fields. Ours is two
     tones, black and olive.
   - Fix (a), the trail: in `GRAD_FRAG` raise `g += fl.b * 0.1` to ≈0.28 and `col += uC3 * fl.b * 0.09`
     to ≈0.2, and raise `M.falloff` from 0.15 to 0.2. The stroke then leaves a visible lime wake even off
     the band, and it still decays at 0.98 per frame.
   - Fix (b), structure: widen the sheet so about half the frame is lit at rest (`uVerticalY` 2.17 →
     ~1.5). Then let layer 2 (`hgt`) shift the colour stops (uC1/uC2 positions), so the frame has
     three tonal fields instead of a single band. Keep the scrim boxes behind the type.
   - Fix (c), the splash: the first frame is a flat olive flood (`qa/1440/01-start.jpg`,
     `qa/390/01-start.jpg`). It reads as a page flash, not as light pouring in. Modulate it by the noise
     (`flood *= 0.65 + 0.35 * smoothstep(-0.4, 0.6, hgt)`) and cap it near uC2, not near lime.
2. **should-fix: the hint stays on under reduced motion.** "Move/Drag to stir the light" still shows,
   but the loop is off and nothing reacts. Hide `.fx01-hint` when `ctx.reducedMotion`. The same applies
   to 02 and 03.
3. **nit:** the baked reduced-motion trail ends in a bulb at x≈1250, y≈440 (`qa/1440/01-reduced.jpg`).
   Run the baked path past the right edge (P.x to ~1.05).
4. **nit:** at 1440 the line wraps as "…publishes, in / plain language." Use `text-wrap: balance`, or
   `max-width: 30ch`.

## 02 Sun sphere (Casa di Solare, REF-H03b)
At a glance it reads as Casa di Solare:
- A giant dome rises on the traced curve.
- A real fluid sim smears the surface; the stir is clearly visible in `extra/1440/02-pointer-0.jpg`.
- The dark line sits on the light and reads well.
- On phones the dome spans the width and carries the line (`qa/390/02-end.jpg`).
- Reduced motion is a baked still.

1. **should-fix: the surface reads as mould, not light.**
   - The sunspots are darker olive blotches on lime, and a lime halo glows into the dark sky. There's
     also a crater-like ring at x≈1150, y≈600 in `qa/1440/02-end.jpg`. Together this reads as
     "radioactive" or "spoiled", which is the wrong note for a food-safety brand. Casa's spots are
     brighter patches on a smooth warm body.
   - Fix in `SUN`: make the spots lighten. Use `vec3 sun = mix(uLime, hi, patchy * 0.55)` as the base,
     and keep `lo` only for the fresnel limb.
   - Cut the halo terms (`*0.2`, `*0.22`) to about 0.06 and 0.12.
   - Cap the shear-darkening term `length(vel) * 0.35` at 0.15, so a stir leaves a light streak, not a
     dent.
2. **should-fix:** the hint shows under reduced motion (see 01-2).
3. **nit:** the dome line orphans "language." at 1440. Use `text-wrap: balance` on `.fx02-line`.
4. **nit:** the preview plays the rise once and then idles. Loop `sinkThenRise` every ~6 s in
   `play()`, as 01 does, so a long hover shows the signature more than once.

## 03 Glass lens (Lando Norris, REF-H04)
At a glance it reads as Lando:
- A wire-and-glass cloche sits over a contour ground.
- A soft lens, eased well behind the pointer, has a visible wake (`extra/1440/03-lens-wake.jpg`).
  Touch drag moves it on phones.
- A threshold fade, then the frame insets into a card over outline marquee type.
- The caption names the place and shows a dated Pass sticker.

1. **should-fix: the food turns green.**
   - After the fade, the `uFilter * 0.6` duotone (`--surface-2` → `--lime`) is applied to the whole
     card, dish included. The chowder ends up olive-green right next to "Pass" (`qa/1440/03-end.jpg`,
     crop `sheets/03-dish.jpg`). On a food-safety site the food has to look fresh.
   - Fix: keep the duotone off the dish. Write dish coverage into rtB's alpha (or a tiny mask pass) and
     mix the filter by `1 - dishMask`. Failing that, cap `uFilter` at 0.25.
2. **should-fix: the revealed plate is flat lime plastic.** `GLAZE_FRAG` uses `uGlaze = --lime`, so
   the "full version" looks cheaper than the glass version. Glaze the plate in dark stoneware
   (`--surface` → `--surface-2`, with `--line-strong` shade) and keep lime for the rim highlight and
   spec. The food then becomes the bright thing under the lid.
3. **should-fix: reduced motion never shows the result.**
   - `reducedProgress: 0` holds the hero frame. The card, the place name and the dated sticker exist
     only at p > 0.8, so reduced-motion users never see the one inspection result.
   - Fix: use the designed card state (`reducedProgress: 1`), or append the caption under the hero line
     in reduced mode. Hide the hint either way.
4. **should-fix: on phones the marquee is hidden behind the card.**
   - At 390 the card is 80 % wide, so each row shows only one or two clipped letters per side ("no",
     "fo", "w", "ef"; `qa/390/03-mid.jpg`, `extra/390/type-T3-03b.jpg`). It reads as debris, not type.
   - Fix: in portrait, make the card in `cardTarget()` about 64 % × 34 %. Then put one row above it and
     one below (`.fx03-marquee{align-content:space-between;padding-block:14cqh 30cqh}` in the phone
     query).
5. **nit:** the dish photo looks soft once the card frames it. Use the 960 texture on phones too, or
   tighten the crop (`uCrop` .34 → .28).
6. **nit (perf):** once faded (`G.opacity` and `G.lens` both 0), pass A still renders every frame,
   though `uReveal = 1` hides it. Skip the rtA render in that state.

## 10 Zoom-through (Telescope, REF-E07)
Side by side with `zoom-intro-desktop/sheet.jpg` it reads the same at a glance:
- The scattered photos drift out.
- A photo grows out of the word gap, and its edges push the two halves apart.
- The caption words fade in halfway through the zoom.
- It ends full bleed.

Reduced motion is a designed still. The section holds across T2–T5.

1. **should-fix: the result has no place.**
   - The end frame shows "Latest inspection · Pass · Nov 12, 2026" with no restaurant
     (`qa/1440/10-end.jpg`). It reads as a verdict on kitchens in general.
   - Fix: add a fictional name and neighbourhood above the sticker in the same mono label style, e.g.
     "Harbor Lane Kitchen · South End".
2. **nit: phones break from the reference.** Telescope keeps one row on phones and pushes the words
   sideways (`zoom-intro-mobile/sheet.jpg`). Ours stacks the halves and pushes them up and down
   (`extra/390/10-p0.5.jpg`). It reads well, so keep it, but record the deviation in
   `inspiredBy.effect` so the React trace compares the right thing.
3. **nit:** at full bleed, a large fingertip fills the top right. `object-position: 40% 70%` on the
   zoom image keeps the dial centred and crops the finger.

## 11 Scrub footage (Terminal Industries, REF-H07)
What reads as Terminal:
- The three sentences type in and type out from the start, with story bars and 01/03.
- The frames go dark.
- The rounded lime panel slides up while the canvas rises at 0.83, then 0.5.

The panel's dated visit axis is the best data moment in this batch, and its gaps (14 and 202 days) are
correct. Phones get a vertical axis. Reduced motion is the poster with all three sentences, then the
panel.

1. **should-fix: the footage doesn't read as footage.**
   - The steam-pot clip barely changes over its 8 s. Two screens of scroll show the same pot with a slow
     push-in (`extra/1440/11-p0.1.jpg` vs `11-p0.62.jpg`). Terminal's signature is the scene visibly
     changing under your scroll.
   - Fix: use `knife-dicing-onion` or `oil-pour-pan`, which change clearly frame to frame. Or chain two
     clips (pot, then knife) across the three sentences. Keep the push-in.
2. **should-fix: the entry frame is empty.**
   - At p = 0 the screen is the pot plus a lone lime block (`qa/1440/11-start.jpg`,
     `qa/390/11-start.jpg`), which reads as a glitch.
   - Fix: start sentence 1 before the pin, with `SAY[0].in = [-0.08, 0.1]` (the clamp already handles
     it), so a few words are on screen when the section arrives.
3. **should-fix: remove "Pause footage".**
   - The frames move only with the user's own scroll, so WCAG 2.2.2 doesn't call for a control.
   - Pausing freezes the frames while the words keep advancing, which is confusing.
   - It also puts a control on the effect that Rafay didn't ask for. The lab's global pause already
     covers the case.
4. **should-fix (perf): the frame cache is heavy.**
   - 32 decoded ImageBitmaps come to about 68 MB at 1440 (960×557) and about 53 MB on phones (460×908),
     filled by 32 seeks.
   - On phones, use N = 20 at 390 px wide. On desktop, 720 px is plenty under the scrim.
   - Bake the colour grade into the bitmaps once (`ctx.filter`) and drop the full-screen CSS `filter` on
     the canvas.
5. **nit:** the Mar 1 tick draws a ⌐ mark where the axis starts (`sheets/11-tick.jpg`). Skip the first
   tick's `::before`, or inset the axis by 1 %.
6. **nit:** Terminal's panel top carries the slit's notch shape; ours is a plain rounded top. Reusing
   15's flared path for the panel edge would tie the two Terminal effects together.

## 12 Curtain transition (Dennis Snellenberg, REF-E10)
It reads exactly like `barba-desktop/sheet.jpg`:
- A domed edge rises, then the "• Nearby" label appears.
- The curtain lifts away with a curved trailing edge.
- The new screen's blocks rise on expo.out.

The timing lands too: covered at ~0.5 s, lifting at ~1.2 s, settled by ~2.1 s (`extra/1440/12-t-*.jpg`).
On phones the dome is strong and there's a bottom tab bar with icon and label. Focus moves to the new
heading, a live region names the screen, and the focus ring is clear on lime. Reduced motion swaps
instantly.

1. **should-fix: clicks during a transition are dropped.**
   - `go()` returns while `busy`. A tap on another tab during the ~2.1 s transition does nothing, and
     that includes the auto demo that plays when the device enters view. In my test, Enter on
     "Insights" left the screen on Nearby (`extra/1440/12-after-enter.jpg`).
   - Fix: store `pending = k` while busy and call `go(pending, true)` in the timeline's `onComplete`
     (the last request wins). Set `aria-current` straight away so the tap gets feedback.
2. **should-fix: the numbers contradict the label.** The eyebrow says "Near Northeastern · 0.5 mi",
   but row 04 is 0.6 mi. For a trust product the figures must agree: make it "within 0.6 mi", or move
   Ferry Taqueria to 0.5 mi.
3. **should-fix: the list reads as a ranking and repeats a stereotype.**
   - The rows are numbered 01–04 next to their statuses. Rafay rejected numbered indexes, and critique 1
     flagged the same thing on 06.
   - The only non-pass is "Lantern Curry House". Together with 13's "Lantern Dumpling Room", that
     repeats critique 1's Chinatown-dumpling point.
   - Fix: drop `.fx12-n`, since distance already orders the list. Give the conditional to a neutral
     name, such as "Cobble Bakery" or "Harbor Grill".
4. **nit:** the heading orphans "you" ("What's safe to eat near / you") at 390 with T1 and at 1440 with
   T2–T5 (`qa/390/12-end.jpg`, `sheets/t-12.jpg`). Use `text-wrap: balance` on `.fx12-h`.

## 13 Staircase (S-2K, REF-E15)
It reads as S-2K's grid reveal:
- Four full-height columns rise left to right on the stagger over the street.
- The title leaves through its line masks.
- Scrolling back uncovers the street again.

In one way it beats the reference: each column carries its slice of the next screen, so "near you"
arrives nearest first, one step lower per column. On phones the columns open like windows onto a still
screen. It holds across T2–T5. Reduced motion stacks the two screens.

1. **should-fix: the photo is Beacon Hill, but the labels say Back Bay.**
   - The hero is Acorn Street (its media alt says "Acorn Street on Beacon Hill"). It's labelled
     "Back Bay · Boston" with Copley coordinates, and the places are on Boylston, Newbury, Dartmouth and
     Exeter. Bostonians will spot this immediately.
   - Option 1: swap the photo for `boston-mansard-rowhouse`.
   - Option 2: relabel to "Beacon Hill", 42.3577° N · 71.0700° W, with Charles St / Pinckney St /
     Mt Vernon St / Cambridge St.
2. **should-fix: the line straddles two columns.**
   - `.fx13-line` is 50 % wide, so "…every kitchen around you." crosses the first column rule at rest.
   - Mid-rise it gets sliced: "around yo" stays in column 1 and "u." sits a step lower in column 2
     (`qa/1440/13-mid.jpg`, `13-end.jpg`).
   - Fix: `width: calc(25% - 2 * pad); max-width: 22ch`. T2–T5 already wrap inside that width.
3. **should-fix:** "Lantern Dumpling Room" is the only conditional result (see 12-3). Give it to a
   neutral name.
4. **nit:** "Map + list" with a map icon looks like a link but isn't one. Use plain text, or make it a
   real button in the React build.
5. **nit:** on phones mid-rise, the sheet's "NEAR YOU · BACK BAY" and the hero's "SAFE NEAR YOU" share a
   baseline and read as "NEAR YOU · YOU" (`extra/390/13-p0.3.jpg`). Drop the sheet's top label 28 px on
   phones.
6. **nit:** the sheet's labels sit 24 px from the edge while the hero's sit at the 48 px gutter, so the
   labels jump sideways at the hand-off. Use `--gutter` for `.fx13-sheet .fx13-top`.
7. **nit:** the card subtitle wraps ("S-2K (Honda S2000 tribute) · scroll"). Set `inspiredBy.site` to
   "S-2K", which also keeps a car brand out of the index.

## 14 Scribble wipe (Truus, REF-E15b)
Next to the Truus load frames it reads the same:
- A lime screen with a wiggling mark.
- A very thick zig-zag erases itself from its start while thinning, and its tail leaves off the bottom
  right.
- The words pop in with elastic, the bell sticker spins in, the underline draws and the alert card pops
  (`extra/1440/14-t-*.jpg`, and the 390 frames).

The alert card is dated and the copy is calm. Reduced motion is the finished screen. It holds across
T2–T5 and the icon sets I1–I5.

1. **should-fix: corner gaps pop in when the erase starts.**
   - At `HOLD` the tint drops from 1 to 0.2 in one frame. The zig-zag doesn't quite cover the corners,
     so small photo-coloured notches appear at the top right and the left edge
     (`extra/1440/14-t-1352.jpg`, `qa/390/14-mid.jpg`).
   - Fix: overshoot the hatches more (`pad = sw * (0.3 + rnd() * 0.16)`) and start at `u = -sw * 0.6`.
     Or tween the tint from 1 to 0.2 over 0.12 s.
2. **nit:** "NEW RESULT · FOLLOWING" is 11 px mono. Raise it to at least 12 px.
3. **nit:** "Saltbox Diner" here and "Saltbox Chowder Hall" in 11 are near-duplicates. Make them
   distinct if both are picked.

## 15 Slit reveal (Terminal Industries, REF-H06b)
This is the closest match in the batch:
- A hairline opens into a rounded slit whose ends flare into a band, then goes to full width, then full
  bleed, on the fitted curve with the band trailing (`extra/1440/15-t-1468…1958`).
- The corner labels flip from dark-on-lime to lime as the slit passes over them.
- The characters type on.

The phone version is clean. Reduced motion is the open photo with its headline. It holds across T2–T5.

1. **nit:** on the lime ground, the credit sits alone at the bottom right but ends ~37 px short of the
   gutter (x≈1355 vs 1392), because the hidden line above it reserves the aside's width. Right-align
   `.fx15-aside` (`justify-items:end; text-align:right`), or leave the credit out of the ground copy.
2. **nit:** with T2 at 1440 and T4 at 390 the credit wraps ("…ANALYZE / BOSTON"). Add `white-space:
   nowrap` to the credit label, or shorten it to "Data: City of Boston".

---

## Cross-cutting (lab chrome and shared data)
- **Idle index cards still show no effect.** `posters/index.js` is still `LAB_POSTERS = []`, so all nine
  idle cards show a generic number and grid until hovered. Run `node design-lab/qa/shoot.mjs --posters`
  once the builders are done; that run wipes the shared `qa/out`, so coordinate it. Hover previews at
  1440 and tap previews at 390 all show the effect, including 14's scribble and 15's slit mid-move.
- **One idea, five times.** 01, 02, 03, 10 and 15 all use idea 1's headline and line, and 01–03 share
  one layout (headline, mono labels top right, hint). That's fine in the lab, but if Rafay picks more
  than one, move the others to other ideas.
- **The same mock place with different facts.** "Juniper Noodle House" is in Fenway at 0.2 mi in 12 and
  on Boylston St at 0.1 mi in 13. Use `LAB.mock.places(n, seed)` for list data so chosen effects agree
  when they're combined.
- **Hints under reduced motion:** 01–03 all keep the "move/drag" hint (see 01-2).
- **Status, dates and tone are clean:** every result is an icon + label + date sticker, there are no
  exclamation marks, and the copy is within the deck limits.
