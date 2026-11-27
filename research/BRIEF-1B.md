# Phase 1B research brief (shared by every research subagent)

Project: SafePlate Boston, a student restaurant-inspection tracker (CS 3200, Northeastern) built on
City of Boston open data. React + Vite app. Root: `C:/Users/rafay/safeplate-boston` (Git Bash on
Windows, forward slashes). Phase 1B replaces a generic first design pass with an award-level effects
library: heroes (H01–H08), navigation (N01–N06), effects (E01–E16) and feature components (F1–F8,
two variants each). **Every component must be based on one specific effect from one specific
reference** (award-winning live site, or a Behance/Dribbble project that shows the motion), and must
match that effect's behavior as closely as it can be measured. Your job is to find and measure those
references. The builders will only read what you write, so precision matters more than prose.

## Accuracy and originality
- Report only what you measured or directly observed. Label anything else "(inferred)". Never invent a
  library, a value, an award, a designer or a year. If you can't confirm an award/feature, say so.
- Inspiration only: our layout, copy, imagery and brand stay original. Never copy code from a site's
  bundles into the project, never save their assets for reuse, never quote their copy. Reading a
  site's runtime behavior (computed styles, animation timing, GSAP tween vars, uniform values) to
  measure it is fine. Do not save shader source or JS source files; summarize techniques instead.
- If you can't find a real reference for a slot, say so; don't stretch a weak match.

## Politeness (the sites' terms)
- Live sites: one site at a time, ≥ 2 s between page loads, the homepage plus at most 3 subpages,
  no login walls, no bulk downloading, no crawling. Check robots.txt before visiting (skip a site that
  disallows the path for `*`). Use Playwright's default Chromium; if a site blocks headless browsers or
  shows a bot wall, replace it. Never try to evade bot protection.
- Behance / Dribbble: one project/shot page per reference, sequential, 2 s apart, no login. Step
  through motion videos in-page (seek the `<video>` element and screenshot) rather than downloading
  them. For GIFs, take the GIF the page already loaded (Playwright response body) and extract frames
  with sharp (`sharp(buf, { pages: -1 })` + `metadata().delay` gives per-frame timing).
- Discovery: WebSearch and award listing pages (Awwwards Site of the Day / Site of the Year /
  Developer Award, FWA, CSS Design Awards). Keep listing-page fetches few and spaced.
- Before visiting any live domain, append `<domain> <your-agent-tag>` to `research/catalog/claims.txt`
  and check that another agent hasn't claimed it (avoids two agents hitting one site). Reading
  claims.txt is cheap; do it each time.

## Tools in research/ (research tooling only; never a project dependency)
- `npx tsx study.ts --sites=<file> --only=<slug>`: existing stack detector (webappalyzer-js rules +
  in-page checks for GSAP/ScrollTrigger/SplitText/Lenis/Three/OGL/Barba/Swup/Lottie/Rive/etc.). It
  reads `sites.json` by default; add a `--sites=<file>` flag if you need it (keep the old behavior).
- `npx tsx trace.ts ...`: the motion tracer (records per-frame computed transform/opacity/clip-path/
  rect of animating elements, CDP Animation-domain timing, GSAP tween vars, WebGL uniforms, filmstrips
  at 1440 and 390, and fits cubic-bezier / CustomEase curves). **It is being built in parallel.** Use
  it only when `research/trace.READY` exists; read `research/TRACE.md` for usage. If it isn't ready
  when you get to measurement, finish everything else and return your report; you'll be resumed.
- playwright, tsx, sharp are installed in research/. ffmpeg is not installed.
- Outputs (all gitignored): `research/catalog/`, `research/traces/<REF-ID>/`, `research/showcase/<REF-ID>/`.

## What to measure per effect
What moves, what triggers it (load / scroll position / scroll scrub / hover / drag / click / key),
frame-by-frame description, duration, easing (cubic-bezier or CustomEase path), stagger, delays,
motion path (px or % of viewport), physics (inertia/friction, spring stiffness/damping or overshoot %),
scroll mapping (start/end positions, scrub smoothing, pin length in viewports), input response
(drag ratio, velocity carry-over, snap), mobile behavior at 390 px, reduced-motion behavior, and the
libraries detected. Also record the fonts (computed family names) and the main colors (hex) the
reference uses: they inform our palettes and type.

## Output per reference: `research/catalog/<REF-ID>.json`
```json
{
  "id": "REF-H01", "agent": "R-H",
  "name": "site or project name", "url": "https://…", "kind": "live|behance|dribbble",
  "designer": "studio / designer (as credited)", "award": "e.g. Awwwards SOTD + Developer", "year": 2025,
  "awardSource": "URL where the award/feature is shown",
  "effect": "short name of the specific effect",
  "mapsTo": ["H01"], "category": "hero|nav|preloader|text|scroll|cursor|hover|transition|image|marquee|footer|gallery|F1…F8",
  "trigger": "load|scroll|scrub|hover|drag|click|key|mixed",
  "frames": "frame-by-frame description with timestamps (ms)",
  "measured": { "durationMs": 0, "easing": "cubic-bezier(…) or CustomEase path", "staggerMs": 0, "delayMs": 0,
                "path": "…", "physics": "…", "scroll": "…", "input": "…", "method": "trace.ts | CDP | video frames | GIF frames | observed" },
  "libs": ["gsap 3.x (confirmed)", "…"], "fonts": ["…"], "colors": ["#…"],
  "mobile": "what happens at 390 px", "reducedMotion": "what the reference does, if anything",
  "adaptNotes": "what must change to work on a responsive, accessible SafePlate page",
  "evidence": ["research/traces/REF-H01/…", "research/showcase/REF-H01/…"],
  "confidence": "high|medium|low", "notes": "…"
}
```
Plus a ~10-line markdown block per reference appended to `research/catalog/<agent-tag>.md` (the main
session turns these into the Effects catalog in docs/DESIGN_RESEARCH.md).

## Return (to the main session)
A compact table: REF-ID · name · effect · maps to · award+year · measured duration/easing/stagger ·
confidence; then anything that failed or that you couldn't find. No file dumps.
