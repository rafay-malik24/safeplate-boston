# SafePlate FX: builder contract (Phase 1B)

Every component reproduces **one specific effect from one specific reference** (Effects catalog in
docs/DESIGN_RESEARCH.md; raw measurements in research/catalog + research/traces). Our layout, copy,
imagery and brand stay original; all code is written from scratch (never copy a reference's bundle,
assets, or copy). The bar: one signature move someone would screen-record and share. Choreography,
not fade-ups. If it could be dropped onto any SaaS site unchanged, it isn't done.

## Files
`src/fx/<heroes|nav|effects|features>/<ID>/`
- `meta.ts` → `export const meta: FxMeta` (types.ts). Fill every field: inspiredBy (ref id, site,
  url, designer, award + year, effect, measured values), libs, perf, mobile, reducedMotion, slots,
  autoplay, webgl, hint, traces (`[{ ref: "REF-K3/wheel-desktop", ours: "E14/wheel-desktop", compare: "E14-desktop" }, …mobile]`),
  match (summary of how closely it matched, filled in after the loop).
- `index.tsx` → `export default function`. Heavy code (Three.js, big GSAP plugins) only here or
  below; the registry lazy-loads it. Extra files in the folder are fine.
- Feature IDs are `F1a`, `F1b`, … with `feature: "F1"`, `variant: "a"`, `slots: ["feature"]`.

## What each slot renders (the host renders `<main>`, the skip link, Lenis)
| Slot | Renders | Notes |
|---|---|---|
| hero | `<section>` with the page heading `const { H } = useSlot()` (h1 as hero, h2 as section) | Can also list `"section"` in slots. If the reference's hero entrance waits for a preloader, start it on `sp:preloader-exit` when a preloader is present (`document.documentElement.dataset.preloader === "on"`), else on mount. |
| section | `<section aria-labelledby>` with an `H` (h2) heading | Full-bleed. |
| nav | Only navigation chrome (`<header>`/`<nav>`), fixed/sticky | Never `<main>`. Set `--sp-sticky-top` on `<html>` while visible so focus isn't hidden (2.4.11). Use `useFx().go(page)` for links (Nearby F1, Search F2, Insights F6, Following F5, Sign in F8). |
| preloader | A fixed overlay that plays once (≤ 2.5 s), then unmounts; dispatch `window` events `sp:preloader-exit` (hand-off starts) and `sp:preloader-done` | Content stays in the DOM underneath; overlay `aria-hidden`; skip entirely under reduced motion. |
| transition | `({ pageKey, children, onSwapped }: TransitionProps)`; animates when `pageKey` changes, swaps children at the midpoint, calls `onSwapped()` | Reduced motion: instant swap. |
| footer | `<footer>` | Credit "Data: City of Boston, Analyze Boston" (`DATA_CREDIT`). |
| feature | A full app screen; heading via `useSlot().H` (h1) | Use mocks (`src/mocks`, `kit/mock.ts`), SafePlate copy, `StatusBadge`. |

## Kit (`src/fx/kit/`)
- `useFx()` → `{ reducedMotion, isMobile, canHover, tokens, type, palette, go, page, host }`.
  `reducedMotion` = OS setting OR lab override. Always branch on this, never on matchMedia alone.
- `gsap.ts` → `gsap`, `ScrollTrigger`, `useGSAP` (registered; lagSmoothing 0). Register other
  plugins in your component: `import { SplitText } from "gsap/SplitText"; gsap.registerPlugin(SplitText)`.
  Free plugins in gsap 3.15: SplitText, Flip, Draggable, InertiaPlugin, CustomEase, MorphSVGPlugin,
  Observer, ScrollToPlugin, DrawSVGPlugin, etc.
- `SmoothScroll.tsx`: the host already mounts Lenis (driven by gsap.ticker, ScrollTrigger.update on
  scroll). Never create another Lenis. Use `data-lenis-prevent` on inner scrollers / maps.
- `gate.ts` → `useRenderMode()` ("webgl" | "poster"), `useInView(ref)`, `dprCap(isMobile)`,
  `useTokenColor("accent")` (live CSS-variable colors for canvas/WebGL).
- `PauseButton.tsx` → `usePausable()` + `<PauseButton>` for anything moving on its own > 5 s.
- `copy.ts` (headlines, CTAs, stats, neighborhoods, steps, DATA_CREDIT) · `mock.ts` (seeded places).
- `Photo.tsx` → `<Photo id="…" sizes="…" />` responsive AVIF/WebP with LQIP; `photoUrl(id, minWidth)` for
  WebGL textures; `<InlineVideo id="steam-stew-pot" paused={paused} />` (in-view autoplay, poster under reduced
  motion; any section using it needs a `<PauseButton>`). Media: `src/fx/media/manifest.ts` (`MEDIA`,
  `mediaById`, ids, alt, tags, group, orientation, dominant color). No faces anywhere.
- `slot.tsx` → `useSlot()` → `{ role, H, H2 }`.

## Libraries (Phase 1B rules, ADR-012)
- GSAP + ScrollTrigger for scroll choreography and timelines; Motion (`motion/react`) for
  component-level UI micro-interactions; **never both on the same element**.
- GSAP in React: `useGSAP(() => {...}, { scope: ref, dependencies: [reducedMotion, isMobile], revertOnUpdate: true })`.
  Wrap event-handler animations in `contextSafe`. Follow the gsap-* skills.
- Reproduce measured curves exactly: `CustomEase.create("E14-snap", "<path from analysis.json customEase>")`
  or the fitted `cubic-bezier`. Use the reference's authored durations/eases when the trace recorded
  them (CSS/WAAPI/GSAP tween vars are exact).
- Motion: follow the motion skill; search its docs (MCP) instead of guessing APIs.
- Three.js / OGL / raw WebGL: follow the threejs-* and web-shaders skills. Canvas/WebGL may animate
  anything; DOM/CSS animation stays transform/opacity only (plus clip-path/filter only where the
  reference effect depends on it and it's measured to stay smooth).

## Hard requirements (WCAG 2.2 AA, docs/ACCESSIBILITY.md 4.9)
- Content readable without animation: real text in the DOM (SplitText: `aria-label` on the parent
  or `SplitText` with `aria: "auto"`), never text only in canvas.
- Full reduced-motion version (`useFx().reducedMotion`): static composition or opacity-only; no
  parallax, no scrub, no autoplay; still looks designed.
- Keyboard: everything operable; wheels/galleries/carousels move with arrow keys (and buttons);
  visible focus (3 px `--sp-focus` ring), never hidden by sticky UI; 44×44 px targets.
- Drag always has a button alternative (2.5.7).
- WebGL canvases `aria-hidden="true"` with a text equivalent nearby; start only in view; pause
  off-screen; dispose geometries, materials, textures, render targets, renderer and listeners on unmount.
- DPR cap via `dprCap(isMobile)` (1 on phones, 1.5 desktop); static poster when WebGL is unavailable,
  Save-Data is on, the device is low-power, or motion is reduced (`useRenderMode()`; `?poster=1` forces it).
- Pause control on anything that moves on its own for > 5 s. Nothing flashes (≤ 3/s, no strobing).
- Native cursor always visible: never `cursor: none` (the test fails on it). Cursor followers are
  decorations next to the native cursor, `(hover: hover) and (pointer: fine)` only.
- Mobile: a designed phone version (hover → tap or scroll-driven), no sideways scroll at 390 and 320 px.
- Colors only from tokens: Tailwind `bg-bg text-ink text-muted bg-surface bg-surface-2 border-line
  border-line-strong bg-accent text-on-accent text-accent-text bg-primary text-on-primary`; for canvas
  `useTokenColor()`. Status colors only through `<StatusBadge>` (light "sticker" with icon + label).
- Type: `.fx-display` for display text (pairing's family, weight, tracking, leading, case); body is the
  default; `font-mono` for IDs, dates, counters.
- Never `dangerouslySetInnerHTML`. No logos, brand names, real restaurants, or faces near a
  food-safety judgment.

## Anti-generic check (Impeccable-style; run it on every component)
Fail it if any are true: fade-up-only reveals; uniform card grid with icon + title + text; everything
centered; purple/blue gradient blobs; glassmorphism as decoration; drop shadows on everything; cards
inside cards; gray text on colored grounds; bounce/elastic easing not in the reference; generic
stock-style layouts; emoji; lorem ipsum; heading → paragraph → button stacks repeated; timing that
doesn't come from the measurement; the effect reads differently at a glance from the reference;
the composition could be dropped onto any SaaS site unchanged. Ask: what would an Awwwards juror
call generic here? Is the composition distinctive? Does it hold up at 390 px?

## The accuracy loop (every component)
1. Read `research/catalog/<REF>.json` + `research/traces/<REF>/*/analysis.json` (+ `sheet.jpg`,
   showcase frames). Note authored durations/eases, fitted curves, stagger, scroll mapping, physics.
2. Build it. Run `npm run typecheck -w @safeplate/frontend`.
3. Trace ours exactly like the reference (same label, same steps adapted to our layout):
   `cd research && npx tsx trace.ts --id <ID> --url "http://localhost:5173/fx/view/<ID>?palette=D1&type=1&theme=dark" --label <label> --viewport both --steps <steps.json> --no-robots`
4. Compare: `npx tsx compare.ts --list traces/<ID>/<label>-desktop`, then
   `npx tsx compare.ts --ref traces/<REF>/<label>-desktop --ours traces/<ID>/<label>-desktop --pairs "<refEl>:<ourEl>,…" --out compare/<ID>-desktop`
   (and mobile). Look at `side-by-side.jpg` and `overlay.svg`. Revise until timing, easing, stagger
   and paths are within ~10 % and it reads the same at a glance. For Behance/Dribbble references,
   compare our frames against `research/showcase/<REF>/` frames at matched timestamps.
5. Critique (anti-generic check) and revise; at least two revision passes in total.
6. `cd frontend && FX_IDS=<ID> npx playwright test fx --reporter=line` (axe + reduced motion +
   overflow + cursor) must pass. Write `meta.match` and `meta.traces`.

## Shared layout conventions (so sections from different builders compose into one page)
- Gutters: `px-5 md:px-12` (20 / 48 px). Wide content max `max-w-[1600px] mx-auto`; reading text ≤ 62ch.
- Vertical rhythm: section padding `py-24 md:py-40` unless the effect is full-viewport/pinned.
- Display sizes (with `.fx-display`): hero `text-[clamp(3.25rem,11vw,11rem)]`; section h2
  `text-[clamp(2.5rem,6.5vw,6.5rem)]`; sub-display `text-[clamp(1.75rem,3.5vw,3rem)]`. Let the pairing's
  leading/tracking apply (don't hard-code leading on display text unless the effect requires it).
- Labels: `font-mono text-xs uppercase tracking-[0.08em] text-muted` (IDs, dates, counters, section
  numbers like "03 / Nearby").
- Grounds: alternate `bg-bg` and `bg-surface-2` only when the reference does; full-bleed photos are
  fine. Rounded corners: photos `rounded-[clamp(12px,1.4vw,22px)]` unless the reference is square.
- Copy: from `kit/copy.ts` or written in the same voice (calm, factual, confident; no hype, no
  exclamation marks, never alarmist about a fail). Every result shows its inspection date.
