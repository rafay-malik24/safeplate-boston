# Lab effects plan (Phase 1C)

Numbers are fixed: file `design-lab/fx/NN-slug.js`, section `#eNN`. Research for each: the REF record in
research/catalog/REF-*.json (+ traces in research/traces/REF-*/ and frames in research/showcase/REF-*/),
the site study in docs/DESIGN_RESEARCH.md "Site studies (Phase 1C)", copy from docs/LAB_BRIEF.md.
Ideas: 1 behind the kitchen door · 2 safe near you (map) · 3 inspection story · 4 risk score ·
5 follow + alerts · 6 Boston-wide insights · 7 data from the City of Boston.
Rejected by Rafay (never rebuild or re-imagine): Kind 50 photo ring, inline photo pills, inline video in
type, numbered 1–50 index, Snellenberg name marquee, pill nav T05. Kept as-is (not in the lab): E01 gauge
preloader, F1a/F1b nearby map screens, E14 story wheel.

| NN | slug | Effect | Ref | Frame | Idea |
|---|---|---|---|---|---|
| 01 | noise-fluid | Full-bleed noise-gradient shader with a pointer fluid trail behind the headline | REF-H03 Amaterasu (Exo Ape) | page | 1 |
| 02 | sun-sphere | Giant shader sphere (noise surface, fresnel rim) stirred by a pointer fluid sim | REF-H03b Casa di Solare (Unseen) | page | 1 |
| 03 | glass-lens | Procedural glass/wireframe object; a soft circular cursor lens reveals the "full" version beneath | REF-H04 Lando Norris (OFF+BRAND) | page | 1 |
| 04 | letter-roll | Giant condensed headline rolls letter by letter on hover (squash up / stretch in), rise on load | REF-H05 Opositive Films (Buzzworthy) | page | 3 |
| 05 | video-type | Kitchen video seen through giant type (blend), type scrolls away, video settles 1.25 → 1 | REF-H06 David Alaba (HOLOGRAPHIK) | page | 1 |
| 06 | lens-grid | WebGL grid of photo tiles under a barrel-distortion lens; hovered tile brightens, drag pans + zoom-out | REF-H08 Phantom | page | 2 |
| 07 | letter-drop | Pinned horizontal track; giant letters fall in from random raised/rotated starts with elastic overshoot | REF-E02 + REF-E05b Truus | page (scroll) | 4 |
| 08 | panel-track | Pinned vertical→horizontal panels with parallax headline and a scroll-progress gauge HUD | REF-E05 S-2K (zuji) | page (scroll) | 3 |
| 09 | card-stack | Full-width cards pin and tip back in 3D (rotateX 40°, scale 0.7, small random tilt) as the next arrives | REF-E06 Get Hyped | page (scroll) | 4 |
| 10 | zoom-through | A photo grows out of the gap between two words until it fills the screen | REF-E07 Telescope | page (scroll) | 1 |
| 11 | scrub-footage | Pinned canvas footage scrubbed by scroll, sentences revealed character by character, panel slides up | REF-H07 Terminal Industries | page (scroll) | 3 |
| 12 | curtain | Page transition: domed curtain rises, shows the destination name, lifts away with a curved edge | REF-E10 Dennis Snellenberg | device | 7 |
| 13 | staircase | Four full-height columns rise one after another (power-out, stagger amount 0.5) over the previous screen | REF-E15 S-2K | page (scroll) | 2 |
| 14 | scribble | A hand-drawn scribble stroke wipes the screen away, then words pop in with elastic | REF-E15b Truus | device | 5 |
| 15 | slit-reveal | Image opens from a thin centred line → rounded slit → full width → full bleed | REF-H06b Terminal Industries | page | 1 |
| 16 | score-reveal | Risk score: % counter, bar and pointer share one tween; grade badge crossfades at boundaries | REF-SF4 MoneyLion (Clay) | page | 4 |
| 17 | particle-number | Big number assembled from a particle field; label rises letter by letter (35 ms stagger) | REF-BF4a mesh3d | page | 6 |
| 18 | alert-toast | Notification toast: spring scale-in, expands (spring ζ≈0.59), timer line, slide-out close | REF-SF5 (Virgil Pana) | device | 5 |
| 19 | donut-line | Dashboard: segmented donut sweeps clockwise, line chart draws, KPI counts up | REF-SF6 Spectra (Emote) | page | 6 |
| 20 | beeswarm | One restaurant against all others on a shared axis, median line, verdict chip, focus transition | REF-BF7a ProPublica | page | 3 |
| 21 | re-rank | Floating question card; each answer re-ranks the field live (every item glides, 1000 ms) | REF-BF8a Vitra (Build in Amsterdam) | page | 2 |
| 22 | float-card-nav | Floating nav card: hover highlight slides/resizes between items; morphs open into a panel | REF-N01 Dapper | device | 2 |
| 23 | overlay-menu | Burger morphs to X in three phases; full-screen menu wipes down, links rise with 30 ms stagger | REF-N02 + REF-N04 Duten | device | 2 |
| 24 | dock-pill | Frosted pill nav docks bottom-centre after the intro, rising 96 px on a strong ease-out | REF-N01b Phantom | device | 2 |
| 25 | half-header | Header hides on scroll down by sliding half its height while fading (200 ms); returns on scroll up | REF-N03 Exat (Studio Size) | device | 7 |
| 26 | magnetic | Magnetic round button: two-layer pull, fill rises from below, elastic snap-back | REF-E13 Dennis Snellenberg | page | 5 |
| 27 | photo-pile | Pointer-following photo pile: photos follow the cursor with lag (τ ≈ 220 ms, no overshoot), stacking as you move | REF-E08 Telescope | page | 1 |
| 28 | name-pop | Hovering a neighborhood name pops two tilted photos beside it | REF-SA6 Places & Spaces (Love Henry) | page | 2 |
| 29 | sticker-footer | Footer with a giant wordmark; stickers pop on in random order with elastic each time it enters | REF-E16b Truus | page | 7 |
| 30 | cursor-dent | WebGL card sheets dented by a fast cursor (trail decay 0.972, radius 0.04, amp by pointer speed); click expands a card to a sheet | REF-G1 Jesper Landberg | page | 3 |
| 31 | scramble | Text scramble on hover (new glyph every 26 ms, 690 ms total, 3 centred glyphs, lock left→right) + an ASCII field that scatters and reforms into a word on click | REF-G2 Aino | page | 7 |
| 32 | camera-scroll | three.js camera flies through scroll-mapped stations with linear colour wipes; phones get a light gradient canvas | REF-G3 La boîte à slides (Sparkk) | page (scroll) | 6 |

## App screens (after the effects; Rafay 2026-11-28)
Full functional screens in an "App screens" band after Icons, each at 1440 and 390 (device frame), using the
palette/type/icon switchers, LAB.mock.places and LAB.status, with pick + notes (ids S1–S6; Nearby = kept F1a/F1b):
S1 Search + filters · S2 Restaurant detail (inspection story + risk score) · S3 Following + alerts ·
S4 Insights · S5 Chain comparison · S6 Sign in / create account. They may reuse lab effects (e.g. 16, 18, 19,
20, 21) as building blocks, but each screen is a complete, honest UI (empty/loading states noted).
