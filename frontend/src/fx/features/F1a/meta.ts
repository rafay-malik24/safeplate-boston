import type { FxMeta } from "../../types";

export const meta: FxMeta = {
  id: "F1a",
  family: "feature",
  feature: "F1",
  variant: "a",
  name: "Shopfront Grid",
  signature:
    "Hover a dish-photo card and the photo pushes in 10 % while the name lifts 23.4 px to uncover the last visit's violations, on Grab&Go's authored 1000 ms circ-out; its pin rises on the same curve, and a click glides the map to it and lands an info card that settles like the card it came from.",
  inspiredBy: {
    ref: "REF-BF1a",
    site: "Grab&Go: store locator (Lojas)",
    url: "https://grabandgo.pt/lojas",
    designer: "Bürocratik",
    award: "Awwwards Site of the Day (Mar 5, 2024) + Developer Award 2024",
    effect: "Photo-card list beside a sticky pin map: card hover zoom + title lift; card/pin click recentres the map and opens an info card; on phones the map drops away and a tap opens a dimmed bottom sheet.",
    measured:
      "Hover: CSS transition 1000 ms cubic-bezier(0.075, 0.82, 0.165, 1) on img scale 1 → 1.1 and h3 translateY 0 → -23.4 px (t50 74 ms, t95 466–476 ms; leave = exact reverse), sub-line opacity 200 ms linear, no stagger. Click: map recentre in one frame + info card with no transition. Phone sheet: starts ~216 ms after tap, rises ~420 px, fitted cubic-bezier(0.382, 0.275, 0, 0.835), t95 250 ms; dim 0.5 → 1 cubic-bezier(0.335, 0.961, 0.663, 0.998), ~383 ms.",
  },
  libs: ["Leaflet (OSM tiles)", "GSAP (CustomEase)", "Motion (view switch pill)", "CSS transitions (card hover, authored timing)"],
  perf:
    "No WebGL. Hover is two compositor transforms + one opacity per card (CSS). Map pans are one 0.6 s GSAP tween calling setView; tiles are standard Leaflet (no prefetch, no caching). Phones mount the map only when Map is chosen. Photos are responsive AVIF/WebP with LQIP.",
  mobile:
    "List first, like the reference: full-width photo cards, a List / Map switch (Motion layout pill) and a modal bottom sheet per place (dim leads, sheet rises on the measured curve; Expand/Collapse buttons, handle drag, Escape, focus trap and return).",
  reducedMotion:
    "No zoom or lift (the violations line still appears on hover/focus), pins don't rise, map jumps instead of gliding, info card and sheet fade in over 120 ms.",
  slots: ["feature"],
  autoplay: false,
  webgl: false,
  hint: "hover a card, then click it or a pin; on a phone tap a card",
};
