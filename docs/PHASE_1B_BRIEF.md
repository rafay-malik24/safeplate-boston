# Phase 1B brief

Rafay's Phase 1B prompt (2026-11-27), kept verbatim so later sessions can check work against it. The Scope cut at the end (added later the same day) overrides the component counts in Step 2 and the composer example line; every quality rule still applies to every component in the final set.

---

Phase 1 redo: the Style Lab variants came out generic. Replace them with an award-level effects library, feature components, better typography and color, and a landing-page composer. Read CLAUDE.md, docs/PLAN.md, docs/DECISIONS.md, and docs/DESIGN_RESEARCH.md first. Everything in docs/ARCHITECTURE.md (security, accessibility, licenses, backend plan) still applies except the rule changes below. Do NOT start Phase 2.

## Usage for this run
The cost-saving rules in CLAUDE.md do not apply to this run: no batching, no frame or screenshot caps, no Sonnet-only subagents, no one-pass limits, no 10-line summaries. Prioritize quality and accuracy. Use subagents freely on the current model. Don't edit those rules in CLAUDE.md; they come back for Phase 2 onward. Still in force: never print secrets, never commit gitignored files, never run password or sudo commands, and update docs/PLAN.md checkboxes as each item is finished so a fresh session can resume if the run gets cut off. If time runs short, finish fewer components at full quality rather than more at low quality.

## Why the first pass was generic (don't repeat it)
- Breadth over depth: 15 variants in one run meant every variant got a fade-up and a card grid.
- Static research: screenshots can't show motion, so the motion came out generic.
- Tool limits (no GSAP, transform/opacity only, WebGL discouraged, no photography). Those are lifted below.
- Default typography and palettes. Replaced below.
New bar: every component needs one signature move someone would screen-record and share. Choreography, not fade-ups: overlapping timelines, staggered reveals with real easing curves, scroll-scrubbed sequences, physics (inertia, springs), depth (parallax layers, 3D), and texture (photography, grain, shaders). If a component could be dropped onto any SaaS site unchanged, it isn't done.

## Accuracy rule (applies to every component)
Every component is based on a specific effect from a specific reference: an award-winning site, or a Behance or Dribbble project that shows the motion. Match that effect's behavior as closely as you can measure it: motion paths, timing, easing, stagger, physics, scroll mapping, and how it responds to input. Our layout, copy, imagery, and brand stay original, and you write all code from scratch. Never lift code from their bundles, and never reuse their assets or copy. If you can't find a real reference for a component, don't build it.

## Installed skills (use them)
- reanimate: use it to measure each reference effect (live sites, Behance/Dribbble videos, GIFs) and to verify that our version moves the same. It replaces the hand-built motion tracing in Step 1 and the comparison in Step 6 wherever it works; fall back to the manual method where it can't record.
- GSAP skills: follow them for all GSAP, ScrollTrigger, plugin, and React work.
- Motion skill: follow it for all Motion (motion/react) work, and use its docs search instead of guessing APIs.
- Impeccable: run its critique as part of Step 6's generic check on every component, and follow its anti-pattern rules. Keep its telemetry, hooks, sign-in, and image generation off.
- Three.js and web-shaders skills: follow them for all WebGL work.
Where a skill conflicts with this prompt (inspiration-only, accessibility, security, licenses), this prompt wins.

## Rule changes (update CLAUDE.md, ARCHITECTURE.md 4.7 and 4.10, THIRD_PARTY_LICENSES.md, and log in DECISIONS.md)
- Now allowed: GSAP with all its plugins (ScrollTrigger, SplitText, Flip, Draggable, Inertia, MorphSVG, CustomEase, etc.), free under GSAP's Standard "No Charge" license, which covers commercial use; Three.js (MIT); OGL or raw WebGL shaders; Lenis; Motion. Record GSAP's license in THIRD_PARTY_LICENSES.md as an approved exception to the open-license list.
- Division of labor: GSAP + ScrollTrigger for scroll choreography and timelines; Motion for component-level UI micro-interactions; never both on the same element. Use @gsap/react's useGSAP for setup and cleanup. Wire Lenis to GSAP: drive Lenis from gsap.ticker, call ScrollTrigger.update on Lenis scroll, turn off lagSmoothing, and include Lenis's CSS. Use CustomEase to reproduce measured easing curves exactly.
- "Transform and opacity only" now applies to DOM/CSS animation only. Canvas and WebGL are allowed.
- Photography allowed: download free-licensed photos (Unsplash License or Pexels License) into frontend/public/media/, converted to AVIF/WebP at responsive sizes. Log every image's source URL, author, and license in docs/IMAGE_CREDITS.md. No logos, brand names, or identifiable real restaurants, and no identifiable faces anywhere a food-safety judgment is shown.
- Fonts: see Step 4. Fontshare fonts (ITF Free Font License) are an approved exception if you follow its terms.
- Performance target for the assembled landing page: Lighthouse mobile performance 80+ (was 90; the effects are worth the trade). Accessibility stays at 100.
- Site research and asset downloads happen in research subagents so the main session stays focused on building.

## Step 1: research (subagents)
Keep the existing research and research/study.ts (stack detection). Then run two tracks.

Sources for both tracks:
- Live award-winning sites: Awwwards (Site of the Day, Site of the Year, Developer Award), FWA, CSS Design Awards. https://gofundme.com/kind-50 is one of these; include it.
- Design showcases: Behance (curated/featured projects in UI/UX, web design, and motion design) and Dribbble (popular shots with motion). These show concepts and case studies rather than live sites, so their motion usually lives in videos or GIFs.

Track A, showcase effects (any industry; they do NOT need to relate to food or inspections). Find standout:
- hero sections and hero effects
- navigation bar and menu animations
- preloaders, text effects, scroll effects, cursor and hover effects, page transitions, image and gallery effects, footers, buttons and micro-interactions
From Kind 50, study the photo collage around the giant title, the headline with photos set inline in the sentence, the draggable portrait wheel (drag, swipe, arrow keys, center item opens the story), the video stills inline in text, and the numbered 1–50 index.

Track B, feature references: for each SafePlate feature, find award-winning sites or strong Behance/Dribbble case studies with a similar feature, from travel, real estate, mobility, weather, fintech, data journalism, maps, or anywhere else it shows up:
- map exploration + results list ("near me")
- search with filters and results
- detail page with a timeline and data visualization (our restaurant detail + risk score)
- a big status/result reveal
- notifications inbox and following/saved items
- stats/insights dashboards
- side-by-side comparison (our chain comparison)
- sign-in / onboarding

Measure every reference effect accurately, using reanimate wherever it works:
- Live sites:
  - Stack detection with study.ts.
  - Motion tracing: record the computed transform, opacity, clip-path, and position of the animating elements on every animation frame during the effect, and save the curves as JSON. Capture CSS and Web Animations timing directly through the Chrome DevTools Protocol Animation domain. For canvas/WebGL, trace the shaders, uniforms, and scene. From the traces, derive duration, easing curve (as cubic-bezier or CustomEase path data), stagger, and delays.
  - Filmstrips: capture frames through every key section and through each interaction (simulate drag, hover, click, scroll, arrow keys), as many frames as it takes to understand the choreography, at desktop (1440px) and mobile (390px).
- Behance and Dribbble: step through each motion video frame by frame to measure timing, easing, and stagger. For GIFs, extract the frames. Note when a concept would need adapting to work on a real responsive page.
- Politeness (the sites' terms, not usage): sequential visits, 2 seconds apart, the homepage plus up to 3 subpages for live sites, one project page per Behance/Dribbble reference, no login walls, no bulk downloading, respect robots.txt. Raw output and screenshots stay in research/ (gitignored).

Write an "Effects catalog" in docs/DESIGN_RESEARCH.md: one entry per reference effect with the site or project, URL, designer or studio, award or feature status and year, what it does frame by frame, measured timing/easing/stagger, detected libraries (live sites), and which component it maps to.

## Step 2: the library (frontend/src/fx/)
Build about this many, each from a specific reference in the Effects catalog:
- Heroes H01–H08: 8 hero sections, each from a different reference's signature hero effect, using SafePlate's headline and photos. Include a floating photo collage around a giant wordmark and a headline with inline photo pills (both seen on Kind 50). Other directions to look for: WebGL/shader heroes, 3D object or scene heroes, kinetic type heroes, video/mask reveals, scroll-scrubbed hero sequences, and cursor-reactive grids.
- Navigation N01–N06: 6 nav bar / menu animations, e.g. a floating pill that morphs and docks, a full-screen overlay menu with staggered link reveals and image previews, a hide-on-scroll-down/reveal-on-scroll-up bar, a menu icon morph, magnetic nav items, a mega-menu. Each needs a designed mobile version. Keep the existing T05 nav as N00 for comparison.
- Effects E01–E16: 16 across preloaders, text effects, scroll effects (pinned scrubs, horizontal galleries, stacking cards, zoom-through), cursor and hover effects, page transitions, image distortion, marquees, and footers. Include a draggable 3D wheel with inertia (drag, swipe, arrow keys) and a numbered index with hover-reveal photos (both seen on Kind 50).
- Feature components F-series: 2 variants for each Track B feature (F1 map + list, F2 search & filters, F3 restaurant detail with timeline and risk score, F4 result reveal, F5 alerts & following, F6 insights, F7 chain comparison, F8 sign-in), each based on a similar feature from a Track B reference.
- Use mock data (procedurally generated points for any map, mock counts until Phase 3) and SafePlate copy everywhere.

Every component:
- Shows an "Inspired by" note: the reference site or project, its designer or studio, the specific effect, and its measured values.
- Has a designed mobile version: hover effects become tap- or scroll-driven, WebGL caps devicePixelRatio (1 on mobile, 1.5 on desktop), and there's a static poster fallback when WebGL is unavailable, Save-Data is on, or the device is low-power.
- Meets 4.9: content readable without animation, a full prefers-reduced-motion version, keyboard operable (wheels and galleries with arrow keys), WebGL canvases aria-hidden with a text equivalent, a pause control on anything that moves on its own for more than 5 seconds, nothing that flashes, and the native cursor always visible.
- Lazy-loads heavy code, starts WebGL only when in view, pauses it off-screen, and disposes geometries, textures, and listeners on unmount.

## Step 3: color (replaces the old 5 palettes)
Make 7 simple palettes, informed by the colors on the references:
- 3 duotones: 2 colors only, high-contrast and confident. Direction: near-black + lime green is the kind of thing I want; find two more in that spirit.
- 4 two-plus-accent palettes: 2 base colors + 1 accent, still simple and bold.
For each: a name, hex codes, light and dark versions (for duotones, the inverted version), and WCAG AA contrast results for every text/background pair actually used. Status colors (pass, conditional, fail) are a separate small system that only appears on result badges, always with icon + label, and must be clearly distinguishable from the brand accent (e.g. if the accent is lime, "pass" must not read as just another accent). Show every palette applied to a full hero + nav in the lab, not just as swatches.

## Step 4: typography (replaces the old 3 pairings)
Find better type than the usual Google Fonts defaults. Avoid Inter, Roboto, Poppins, Montserrat, and Open Sans unless there's a strong reason.
- Sources: Fontshare (ITF), Velvetyne, Collletttivo, Uncut.wtf, Use & Modify, The League of Moveable Type, and the less-common corners of Google Fonts.
- See type in use before picking: Fonts In Use and Typewolf, plus the fonts on the references (live sites and Behance/Dribbble projects). When a reference uses a commercial font, find the closest free alternative.
- Licenses: read each font's actual license file. OFL fonts are fine. Fontshare fonts are free for commercial use under ITF's own license; read it, and if it restricts redistributing font files, don't commit those files to our public repo. Load them from Fontshare's servers instead, add those domains to the CSP, and record the choice in an ADR. Skip any font whose free version is personal-use only, a trial, or has an unclear license (check foundries like Pangram Pangram carefully).
- Make 6 pairings (display + body, plus a mono for data if it helps). Build a type specimen page for each: SafePlate headlines at real hero sizes, body text, data and numbers, variable-axis demos, and mobile sizes.
- Log every font, its source, and its license in THIRD_PARTY_LICENSES.md.

## Step 5: the lab (replaces the old Style Lab)
- /fx: a gallery with tabs Heroes, Navigation, Effects, Features, Color, Type. Each component shows full-bleed in Desktop / Mobile / Both iframes, with a replay button, a reduced-motion toggle, the "Inspired by" note, the libraries used, and performance notes. Palette, type, and light/dark pickers apply everywhere.
- Reference vs ours: a dev-only toggle on each component that shows the reference frames side by side with ours at matched timestamps, plus both motion curves overlaid. It reads from research/ locally and is never included in a production build.
- /fx/composer: a landing-page builder with slots Nav, Preloader, Hero, Sections 1–6, Transition, Footer, plus one pick per feature (F1–F8). Each slot has a dropdown of compatible components (or "None"); sections reorder with up/down buttons. The assembled page renders live in Desktop / Mobile / Both iframes and is fully scrollable and interactive. A "Copy my build" button copies one line like:
  palette=D2 type=4 theme=dark nav=N03 preloader=E01 hero=H02 s1=H07 s2=E05 s3=E09 s4=E12 s5=E03 s6=E14 transition=E10 footer=E16 F1=a F2=b F3=a F4=b F5=a F6=a F7=b F8=a
- Delete the old Style Lab variants except T05 (now N00); git history keeps them.

## Step 6: accuracy and quality loop (every component, this run)
For each component:
1. Build it from its Effects catalog entry.
2. Measure our version the same way you measured the reference (reanimate where it works), and capture matching desktop and mobile filmstrips.
3. Compare against the reference: overlay the motion curves, and put the frames side by side at matched timestamps. Revise until timing, easing, stagger, and motion paths match within about 10% and the effect reads the same at a glance.
4. Critique against the bar above, including Impeccable's critique: what would an Awwwards juror call generic? Is the composition distinctive? Does it hold up on mobile? Revise. Do at least two revision passes in total.
5. Run the axe and reduced-motion checks, check its performance notes, then commit and check it off in docs/PLAN.md.
After everything is built, assemble 3 example landing builds in the composer, critique each as a whole page (pacing, rhythm between loud and quiet sections, mobile flow, palette and type fit), and fix what doesn't flow.

## Docs
- Mark DDR-001 (palette), DDR-002 (typography), DDR-003 (except T05), DDR-004, and DDR-005 Superseded. Add DDR-009 "Effects library and landing composer", DDR-010 "Photography", DDR-011 "Color system: duotones and status colors", DDR-012 "Typography sources and pairings", ADR-012 "GSAP + Three.js and the WebGL performance strategy", and ADR-013 "Font licensing and hosting".
- Add Phase 1B to docs/PLAN.md, before Phase 2, with one checkbox per component, palette, and pairing.

## When everything is done: STOP
Reply with: the /fx and /fx/composer URLs; one line per component (its signature move, the reference and its designer, and how closely it matched); the 7 palettes (name + hex codes); the 6 type pairings (fonts + license); the 3 example builds as copyable lines; any calls I should know about; and "Waiting for your build."

---

## Scope cut (2026-11-27)
Phase 1B was too big for the usage budget, so the component count is cut; the quality bar is not.
Every component below still gets the full Step 6 loop: reference comparison within ~10 %, at least two
revision passes, the critique (anti-generic checklist in frontend/src/fx/README.md standing in for
Impeccable, which is not installed, plus the ui-ux-pro-max review rules), and the axe + reduced-motion
checks. Picked on three criteria: relevance to SafePlate Boston, visual strength, functionality. The set
makes one complete landing page (nav, preloader, hero, six sections, transition, footer) plus every app
screen F1–F8. Run rules: at most 3 agents at once; Sonnet only for research/measurement agents, Opus for
building and critique; docs/PLAN.md updated after each finished component.

### Final set (23)
**Landing page**
- E01 Probe Check preloader (REF-E01 S-2K gauge counter), done: a probe-thermometer count reads as "checking" before any result is shown.
- N01 floating nav card (REF-N01 Dapper): the sliding hover highlight and card-to-panel morph are the strongest persistent nav, and the stacked-row phone version is designed in the reference.
- N02 full-screen overlay menu (REF-N02 Duten, opened by Duten's own three-phase burger morph REF-N04): the loudest menu move, and an overlay is the natural phone menu.
- H01 photo ring around a giant wordmark (REF-K1 Kind 50), finishing: the brief's named hero; kitchens circle the SafePlate wordmark.
- H02 headline with inline photo pills (REF-K2 Kind 50), finishing: the brief's named hero; the sentence itself shows what gets inspected.
- H06 video through giant type (REF-H06 David Alaba, Awwwards SOTD + Developer 2025): the best of H03–H08. A real kitchen clip seen through "SafePlate" type that settles to full-bleed is food-relevant and high-confidence, needs no 3D model or image sequence (H04, H07), and is not a gradient blob (H03).
- E03 video stills inline in text (REF-K4 Kind 50), finishing: kitchen footage inside the statement copy.
- E09 numbered index with hover photos (REF-K5 Kind 50 + REF-K5b The Line), finishing: a numbered list of neighborhoods is real navigation into the data.
- E12 ribbon marquee (REF-E12 Dennis Snellenberg), done: the loud scroll-reactive band between quiet sections.
- E14 draggable 3D story wheel (REF-K3 Kind 50), finishing: the brief's named effect; drag, swipe and arrow keys through recent inspections.
- E06 stacking cards (REF-E06 Get Hyped, SOTD + Developer 2025): explains Pass, Conditional and Fail one card at a time, the most useful section a first-time visitor sees.
- E07 zoom-through (REF-E07 Telescope, SOTD + Developer 2025): a kitchen photo grows out of the gap in a headline until it fills the screen, the page's single biggest scroll moment.
- E10 curtain page transition (REF-E10 Dennis Snellenberg): domed curtain with the destination name, measured exactly from GSAP vars, used between the landing page and app screens.
- E16 sticker footer (REF-E16b Truus, SOTD + Developer 2025): the only footer reference, and its elastic stickers echo SafePlate's result "stickers" (DDR-011).

**App screens (one variant each; a = live award site, b = Dribbble motion study)**
- F1a Nearby: map + photo-card list (REF-BF1a Grab&Go store locator), finishing.
- F1b Nearby: full-bleed map with a sliding card (REF-SF1 Workcation), finishing: already built, traced and compared on desktop and mobile, so well past halfway.
- F2a Search + filters (REF-BF2a BEINGS directory), finishing.
- F3a Restaurant detail: scroll-scrubbed inspection timeline + risk curve (REF-BF3a Getty provenance), finishing.
- F4b Result reveal (REF-SF4 MoneyLion score, high confidence): counter, bar and pointer share one measured tween and the grade badge flips at boundaries. The closest match to a risk-score reveal; REF-BF4a's particle numeral was never measured at 390 and ran at 22 fps.
- F5b Alerts + following (REF-SF5 expandable notification toast, high confidence): measured spring physics (9.8 % overshoot, ζ ≈ 0.59) carry the screen. REF-BF5a's only motion is a 200 ms scale pop.
- F6b Insights (REF-SF6 Spectra dashboard): measured donut sweep, line draw and count-up map straight onto inspection stats. REF-BF6a's motion is a tile fade-up, which fails the anti-generic check.
- F7b Chain comparison (REF-SF7 apartments comparison, high confidence): the only side-by-side reference with measured motion (chip-driven row collapse, column slide-in). REF-BF7a's chart does not move.
- F8a Sign-in / onboarding (REF-BF8a Vitra chair finder, SOTD + Developer 2022, high confidence): a docked question card re-ranks the restaurants live behind it, with authored 1000 ms re-layout timing.

### Parked (branch parked-phase1b; research in its docs/DESIGN_RESEARCH.md and local research/)
- Heroes H03, H04, H05, H07, H08: research done, not started. H06 is the one alternative hero.
- Navs N03, N04 (its burger morph lives inside N02), N05 (traced, not written up), N06: not started.
- Effects E02, E05, E13, E15: research done, not started. E04, E08 (traced, not written up), E11: research unfinished, and that research is stopped.
- Feature variants F2b, F3b (builders had only started), F4a, F5a, F6a, F7a, F8b: not started.
- Research that only served parked items is stopped: E04/E08/E11 references and the N05 write-up.
- Resume a parked item: `git checkout parked-phase1b -- <its folder>`, read its entry in that branch's
  docs/DESIGN_RESEARCH.md (or research/catalog/<REF>.json locally), then run the same Step 6 loop.
