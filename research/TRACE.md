# Motion tracer: `trace.ts` + `compare.ts` (research tooling only)

Measures how things move, the same way on a live reference site and on our own components
(http://localhost:5173/fx/view/<ID>), so the two can be compared. Validated on `trace/test*.html`
(known CSS/WAAPI/rAF/scroll/WebGL ground truth): stagger within 2 %, WAAPI duration within 5 %,
easing RMSE ≈ 0.001, scroll scrub r² = 1, WebGL uniforms on the real GPU (ANGLE D3D11).

## Run
```
cd research
npx tsx trace.ts --id REF-E05 --url https://example.com/ --label gallery --viewport both \
  --pre pre.json --steps steps.json --track ".gallery-track;;.gallery-item"
```
- `--viewport desktop|mobile|both` (1440×900 DSF 1; 390×844 DSF 2, touch, Pixel-7 UA). `both` waits 2 s between loads.
- `--from-load`: record from document start (preloaders, hero entrances). Otherwise the page loads,
  settles (`--settle 1500` ms), runs `--pre` steps unrecorded, then records `--steps`.
- `--track "sel1;;sel2"`: always-sampled selectors (`;;`-separated). Auto-tracking is on by default:
  elements whose inline style/class mutates (GSAP, Motion, custom JS) and every CSS transition / CSS
  animation / WAAPI target (`document.getAnimations()`), capped by `--max-elements 120`.
  `--no-auto` samples only `--track`.
- `--reduced-motion` emulates prefers-reduced-motion. `--no-frames` skips the filmstrip.
  `--no-gpu` uses software GL (default launches Chromium with the GPU on; renderer is recorded).
- robots.txt is checked first (exit 3 if disallowed); `--no-robots` only for localhost/file URLs.

### Steps (JSON array, file path or inline)
`wait {ms}` · `waitFor {selector}` · `mark {name}` · `wheel {dy, steps=12, ms=600, at?}` ·
`scrollTo {y}` · `scrollToSelector {selector, block}` · `move {to, from?, ms, steps}` ·
`hover {selector, ms, offset?}` · `path {points, ms}` · `drag {from, to, ms, steps, holdMs?}` (mouse) ·
`swipe {from, to, ms, steps}` (CDP touch) · `tap {at|selector}` · `key {key, repeat?, gapMs?}` ·
`click {selector|at}` · `focus {selector}` · `track {selector}` · `eval {js}` (setup only, e.g. dismiss a
cookie banner; never to change the effect). Every interaction step writes a timestamped mark.
Wheel tip: a Lenis site smooths wheel input; record the scroll you produce (`scrollY` is sampled every
frame) rather than assuming it.

## Output: `traces/<ID>/<label>-<viewport>/` (gitignored)
- `trace.json`: every frame (`samples.t`, `scrollY`, per element `x y w h opacity tx ty tz sx sy rz rx ry clip0.. blur axis_wght ls`),
  marks, elements (id, CSS path, why tracked), in-page animation log, CDP Animation events (type, name,
  duration, delay, easing, keyframes; node resolved after recording), GSAP tweens (duration, delay, ease
  name, stagger, props, targets, scrollTrigger) and `ScrollTrigger.getAll()`, Lenis options, WebGL
  contexts (renderer, CSS size, DPR), shader summaries (uniform names, technique keywords; never source),
  uniform series, draw calls per frame, filmstrip index.
- `analysis.json`: `segments` (per element+channel motion: t0, fitted duration, runMs, t50/t95/t99,
  from→to, cubic-bezier fit + RMSE, overshoot %, CustomEase path, progress curve, scroll mapping r² /
  value-per-px / lag), `staggerGroups`, CSS/WAAPI timing summaries (exact authored values),
  GSAP/Lenis/WebGL summaries, fps and long frames.
- `frames/*.jpg` (CDP screencast) and `sheet.jpg` (12-frame contact sheet with ms labels).

Reading fits: authored timing from CSS/WAAPI/GSAP (exact) beats fitted timing. For long ease-out tails
the fitted duration can be shorter than the authored one while the curve is visually identical
(RMSE ≈ 0.001); compare `t50`/`t95` and the curve, which are robust. A `scrollLinked` block with
`lagMs` > 0 means scrubbed with smoothing (e.g. ScrollTrigger `scrub: 1` ≈ 1000 ms lag).

## Compare
```
npx tsx compare.ts --list traces/REF-E05/gallery-desktop          # pick element ids
npx tsx compare.ts --ref traces/REF-E05/gallery-desktop --ours traces/E05/gallery-desktop \
  --pairs "12:3,13:4" --channels tx,opacity --align first|mark:<name> --out compare/E05-desktop
```
Writes `compare.json` (per pair: duration/t50/t95/amplitude/scroll-rate ratios, start offset, max curve
deviation; stagger ratio; PASS when t50, t95, stagger and scroll rate are within 10 % and curve
deviation ≤ 0.10), `overlay.svg` (progress curves: solid = reference, dashed = ours) and
`side-by-side.jpg` (frames at matched timestamps from the alignment point).
