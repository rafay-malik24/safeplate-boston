# SafePlate effects lab: contract for effect builders

Open `design-lab/index.html` by double-clicking (file://; nothing goes through Vite). `?only=07,08`
loads just those effects, `?fixture=1` adds the QA fixture (`fx/_fixture.js`, ids 00/99: read it first).

## One file per effect: `fx/NN-slug.js` (classic script, no import/export)
The name must match its entry in `window.LAB_FX` in index.html (pre-filled from
research/lab/effects-plan.md; edit that one line only if your slug differs, or you are 30/31).
```js
LAB.register({
  id: "07", slug: "letter-drop", name: "Letter drop", category: "scroll", // hero|scroll|transition|cursor|nav|data|footer|text
  idea: 4,             // 1–7; copy deck in LAB.copy.ideas[n] = { name, short, headline, line }
  inspiredBy: { site, designer, award, year, url, effect, measured },  // measured = numbers from the catalog
  scroll: true,        // driven by page scroll; previews tween progress 0→1→0
  frame: "page",       // "device" = mock screen with its own scroller (fixed navs, toasts, transitions, cursors)
  height: 3,           // number = screens (calc(var(--stage-h) * 3)) or a CSS length; default 2 if scroll, else 1 (min)
  webgl: false,        // true if you make a WebGL context (the lab keeps ≤ 3 alive)
  mount(root, ctx) { return { progress(p) {}, play() {}, replay() {}, destroy() {} }; },  // may be async
});
```
`ctx`: `mode` ("full" | "preview"), `reducedMotion`, `scroller`, `frame`, `scale`, `paused`, `onPause(fn)`, `signal`
(aborted on unmount; check after every `await`), `add(fn)`, `screenHeight()`, `scrub(tl, vars?)`.

## Lifecycle (the lab owns it)
- Sections mount within one screen of the viewport and are destroyed ~2.5 screens away; the index
  mounts one `mode: "preview"` copy on hover/tap (inside a scaled 1280 or 390 px viewport, inert).
- GSAP made synchronously in `mount` (tweens, timelines, ScrollTriggers, SplitText, Draggable) is
  reverted for you. Anything made later (after `await`, in handlers/timers) goes through
  `ctx.add(() => …)` or dies in `destroy()`, along with listeners, observers, rAF loops, videos, and
  WebGL (dispose geometry/material/texture, `renderer.dispose()`, `renderer.forceContextLoss()`).
- `replay()` optional (else Replay remounts). `play()`: what a non-scroll preview runs (loop it in
  preview). `progress(p)`: scroll previews; optional when you used `ctx.scrub(tl)`.

## Scroll effects (`scroll: true`)
The lab sizes `root` to `height` before mounting, so the page never shifts. Make one sticky screen:
```js
const screen = LAB.h("div", { style: { position: "sticky", top: "0", height: "var(--stage-h)" } });
const tl = gsap.timeline({ paused: true }).to(/* … */);
ctx.scrub(tl);         // full mode: ScrollTrigger over root's sticky range, scrub: true; null in preview
return { progress: (p) => tl.progress(p), destroy() {} };
```
No pin-spacing growth: if you must pin, pin inside root with `pinSpacing: false`. Your own
ScrollTriggers take `scroller: ctx.scroller`. Reduced motion: no ScrollTrigger; the lab calls
`progress(1)` (`reducedProgress: 0.5` or `false` to change) and the root is `reducedHeight` (1) screens.

## Isolation (QA fails you on these)
- Build only inside `root`: never append to `<body>`, never style `html`/`body`, never scroll the page.
- Page frame: no `position: fixed` (sticky/absolute in root). Device frame: `position: fixed` is
  contained by the screen and stays put while its scroller moves: navs, toasts, curtains, cursors.
- One screen = `var(--stage-h)` (viewport above the picks bar; the screen in device/preview), never
  100vh. Widths in %; `cqw/cqh` work in device/preview. Size from root (ResizeObserver), not window.
- No horizontal overflow at 390 or 320; visible text/buttons stay inside the stage or device screen.
- No new Lenis (`LAB.lenis`, null under reduced motion); inner scrollers get `data-lenis-prevent`.
- Pause: honor `ctx.paused`/`ctx.onPause` in rAF/WebGL loops and videos (the lab pauses gsap's global
  timeline and CSS animations). Reduced motion: static designed state, no autoplay/scrub/parallax.
- Type and motion switches remount every effect (read fonts at mount); icon switches repaint in place.

## Look: D1 Night Market only; calm copy, no exclamation marks, every result dated
CSS variables only: `--bg --surface --surface-2 --ink --lime --on-lime --muted --line --line-strong
--focus --gutter --radius`; type `--font-display --font-body --font-mono --font-accent` or `lab-display`
(applies the switcher's weight/tracking/leading/case/stretch), `lab-label`, `lab-mono`.
Icons: only `LAB.icon("bell", { size, label })` (concepts: `LAB.iconConcepts`). Status: only `LAB.status("pass"
| "conditional" | "fail", "2026-11-12", { size: "sm" | "lg" })`: icon + label + date; status colours nowhere else.
Accent areas (Rafay, 2026-11-28): bright `--lime` only for small fills (buttons, chips, indicators, type, strokes). Any accent fill covering a large part of the stage or screen (menus, headers, full-bleed panels, columns, cards wider than ~half the stage) uses `--lime-ground` with `--on-lime-ground` text, so no screen is ever a wall of bright lime. Check: `node design-lab/qa/limeshare.mjs <qa out dir>` (run from research/) flags > 40 %.
Palette: the header has Palette (7, from the app's palettes.ts via `qa/palettes.ts` → `palettes.js`) + Mode (light/dark); switching remounts every effect, so read colours from CSS variables at mount, never hard-code hex. `--lime` = the palette's accent fill, `--accent-text` = accent safe as text.
Copy: `LAB.copy` (ideas, stats, asOf, neighborhoods, steps, credit), `LAB.mock.places(n, seed)` (one canonical roster: a name always has the same facts in every effect; use it for every restaurant name), `LAB.formatDate`.

## Media and libraries
`LAB.media[id]` = `{ kind, src, srcset, alt, w, h, group, tags, dominant, lqip }` (video: mp4 `src`,
`poster`). Helpers: `LAB.media.img(id, { sizes, alt })`, `.video(id)`, `.ids("dish")`, `.url(id, w)`.
WebGL: Chrome blocks file:// images in WebGL, so `const img = await LAB.media.texture(id, 480 | 960)`
(data URI; `node design-lab/qa/media.mjs` regenerates `textures/`). Videos can't be WebGL textures here.
Globals: `gsap` + ScrollTrigger, SplitText, Flip, Draggable, InertiaPlugin, CustomEase, DrawSVGPlugin,
MorphSVGPlugin (registered), `Lenis`, `LAB.h(tag, props, ...kids)`. three 0.187: `const THREE = await
LAB.three`; addons: `await import("three/addons/…")`. DPR ≤ 1 phone / 1.5 desktop; canvases `aria-hidden`.

## App screens: `fx/S1-search.js` … `S6` (band "App screens" after Icons; never in the index)
`LAB.register({ id: "S1", category: "screen", name, idea, url: "/search", summary, states: [{ id, label }], mount })`:
always a device frame (a browser at desktop, the full-width phone screen below 700 px), own scroller, pick +
notes (`screen:S1` in Copy my picks). `ctx.state` = the state picked in the section head (first = default;
implement `state(id)` to switch in place, else the lab remounts); `ctx.setUrl("/r/L-1")` writes the browser bar.
Build on `LAB.app` (app.js): `shell(root, ctx, { active })` = top bar / phone tab bar (nav jumps to `#eS1`…),
`detail(place)` = the API fields for a roster place (inspections, violations by severity, address, license),
`followButton`, `open(place)` (+ `href="#eS2"`), shared follows/alerts, `band(score)`. Real labels, LAB.status for
every result, empty + loading states, 44 px targets, reduced motion instant. QA: `shoot.mjs --ids=S1,S2` (adds a shot per state).

## QA: `node design-lab/qa/shoot.mjs --ids=07` (`--fixture`, `--posters`, `--widths=1440`)
Per effect at 1440×900 and 390×844: card idle + preview, section head/start/mid/end, reduced motion
(`qa/out/<ids|all>/<width>/*.jpg` + `report.json`, or `--out=<dir>`; parallel runs never clash) + a 320 overflow pass. Fails on console errors,
overflow, section overlap, text/buttons outside the stage or device screen, > 3 live WebGL contexts.
Look at your own screenshots at both widths before handing off. `--posters` writes the index posters;
`qa/type-icons.mjs` rebuilds `type-icons.js` (Type + Icons options) from R3's research/lab/type-icons.json.

## App UI options: `app-ui.html` (Phase 1D; brief docs/APP_UI_BRIEF.md)
A second tab (link in the lab header). Screen + Option tabs, deep links (`#home-a`, `#nearby`), View Both /
Desktop / Mobile. Each frame mounts its own instance at real size (desktop 1440 × 900 scaled to fit, phone
390 × 844 at 1:1 when it fits) inside its own scroller; fixed chrome is contained by the frame. lab.js runs
there in core mode (`window.LAB_CORE_ONLY`: h, copy, roster, media, icons, status, `LAB.core`); app.js as is.
- One file per screen/option: `ui/<id>.js`, listed in `UI_FILES` (app-ui.html); tabs come from `UI_SCREENS`.
  `UI.register({ id: "home-a", screen: "home", option: "a", name, note, mount(root, ctx) → { destroy() } })`.
- `ctx`: `viewport` ("desktop" | "mobile"), `isMobile`, `width/height`, `reducedMotion`, `scroller`, `frame`,
  `signal` (aborted on unmount), `add(fn)` (gsap context), `uid(name)`, `label` ("desktop" | "phone"),
  `href(screen)` / `go(screen, { place })`, `setUrl(path)`, `statusBar("solid" | "overlay" | "overlay-light")`.
- Kit `UI.kit` (ui/kit.js + ui/kit.css, tokens `--ui-*` on `.ui-screen`): `app(root, ctx, { active })`, `topBar`,
  `rail`, `tabBar`, `mobileHeader`, `location`, `searchField`, `storeCard(ctx, place, { layout, sticker })`,
  `carousel`, `grid`, `chips`/`chip`/`pill`/`chipRow`, `categories`, `sectionHead`, `textLink`, `risk`, `status`,
  `followButton`, `button`/`iconButton`, `empty`, `skeleton.{card,lines,carousel}`, `credit`, `photo`, `css(id, text)`,
  `data.{nearby, recent, following, improved, neighborhoods, distanceLabel, detail, alerts, unread}`.
- Motion (shell, every screen): each frame keeps a page stack; in-frame `<a href="#slot">` links are intercepted.
  Phone: push = iOS slide (380 ms, cubic-bezier(0.32, 0.72, 0, 1)), Back reverses, left-edge drag-back; a link inside a
  `[data-ui-origin]` element (store cards, place previews; else the closest article/li/tr) zooms the Restaurant page out
  of it and back into it on Back; tab bar / rail links = 180 ms cross-fade + tiny scale; desktop = cross-fade + 10 px rise.
  Back intent: `data-ui-back` (kit back button), a class with "back", or aria-label "Back…". Pages under the top stay
  mounted (hidden, inert) and stop hearing LAB.app "open" until shown again. Every navigation shows the screen's
  skeleton for 350–700 ms (`UI.register({ skeleton: "feed" | "list" | "map" | "detail" | "grid" | "form" })` or
  `skeleton(root, ctx)`); desktop shows the progress bar. Reduced motion: instant, static skeletons, static bar.
- Chrome stays put: screens mount at once; the skeleton covers only the content (first visit per frame; revisits are
  instant); during a transition one static copy of the tab bar / rail / top bar sits above the pages. `ctx.tab` = the tab
  the page lives in (a pushed page keeps its stack's tab; K.app uses it over `active`), `ctx.params` (e.g. "See all" →
  `{ preset }`, links set `data-ui-params`), `ctx.from` ({ slot, screen, label, tab }), `ctx.loading`. Mock now = Nov 1, 2026.
- New ctx (backward-compatible): `go(target, { origin, replace, place, option, params })`, `back()`, `canGoBack`,
  `progress.start(trigger) → done` / `progress.pulse(trigger)` (desktop only), `page` (= `frame`, now the page box).
  Kit: `K.load(ctx, el, { skeleton, render, trigger })` (filter/sort loads), `K.skeleton.page/rows/tiles/sync`,
  `K.icon(c, { filled: true })` (Phosphor regular + fill default; I6 Fluent added), `K.setRail` / rail toggle (remembered).
- Both frames live in one document: ids via `ctx.uid`, landmark names via `K.label(ctx, name)`, never name a
  `<section>` (it becomes a duplicate region), screen title is an `<h2>` (the page owns the h1, sections h3, cards h4).
  Nothing on `<body>`; popovers stay inside `root`. Extra app glyphs: `node design-lab/qa/ui-icons.mjs` → ui/icons.js.
- Shared overlays `ui/overlays.js` (first in `UI_FILES`): `UI.overlays.sheet` (phone bottom sheet / desktop side panel; focus
  trap, Escape, inert, focus returns), `.popover` (under a button), `.snackbar` (+ `.snackHost()`, Undo, pauses on hover/focus), `.flip`.
- Map `ui/map.js` + `ui/map.css` (drawn Boston placeholder for OSM; pins from roster lat/lng, status shape + colour):
  `UI.map(ctx, { places, label, here, radius, fit, insets, interactive, onSelect, onHover, onMove, onLocate })` →
  `{ el, overlay, setPlaces, highlight, select, setRadius, fit, zoomBy, panTo, center, setInsets, focusPin }`; pins are a
  one-tab-stop button list (arrows), surface pans with arrows / + −, zoom + locate buttons, legend, scale, attribution;
  `interactive: false` = static thumbnail. `UI.map.sheet(ctx, { title, body, state, fullTop, onChange })` = peek / half /
  full bottom sheet (Map · Both · List buttons + drag). `ui/places.js`: `UI.places.{filters, matches, bar, menu, preview,
  sort, scrollIntoFrame, nearestArea}` (filter pills + Cuisine / Sort menus over one model; Home B/C and Nearby use them).
- QA: `node design-lab/qa/ui-shoot.mjs [--ids=home-a] [--palette=A1 --theme=dark]` → qa/out/ui-…/ (page, desktop
  1:1 and phone 1:1 top/mid/end, phone 320) + report.json; fails on console errors, overflow at 390/320 in the
  phone frame, anything cut by a frame edge, `<body>` additions, axe violations. `node design-lab/qa/ui-motion.mjs
  [--theme=dark]` freezes transitions mid-flight (push, back, zoom, zoom-out, tab, drag, progress, rail) → qa/out/ui-motion…/.
