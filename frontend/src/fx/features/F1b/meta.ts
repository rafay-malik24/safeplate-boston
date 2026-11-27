import type { FxMeta } from "../../types";

export const meta: FxMeta = {
  id: "F1b",
  family: "feature",
  feature: "F1",
  variant: "b",
  name: "Card Cascade",
  signature:
    "Switch to the map and the list pushes out, the map fades up, photo cards rise from the bottom 150 ms apart and the numbered status markers cascade in 90 ms apart from the strip upward; tap a card and it grows into the detail sheet while the other markers fade, the map zooms in and a dotted line draws to you.",
  inspiredBy: {
    ref: "REF-SF1",
    site: "Workcation App – Map Animation (Dribbble shot 2881299)",
    url: "https://dribbble.com/shots/2881299-Workcation-App-Map-Animation",
    designer: "Paweł Szymankiewicz for Droids On Roids",
    award: "Dribbble shot (about 2016); no award or feature badge confirmed",
    effect: "List pushes out, map fades in, photo cards rise with a stagger while markers cascade in at 90 ms; tapping a card expands it (shared element) into a detail sheet while the map zooms and a dotted route draws.",
    measured:
      "GIF 30 ms/frame, from the tab tap: push 210 ms ease-in-out; map fade +90 ms, expo-out (50 % at 60 ms); cards +270 ms then every 150 ms, 240 ms easeOutQuart cubic-bezier(0.25, 1, 0.5, 1), rise ≈ 10–18 % of screen height; markers +450 ms then a constant 90 ms stagger, each in over 90–120 ms with a ~210 ms shrinking halo; card → detail 240 ms cubic-bezier(0.30, 0.80, 0.61, 1.00) (easeOutCubic family), top edge +37 % of screen, others fade +30–120 ms, route +120–210 ms; collapse 330 ms; back push 270 ms.",
  },
  libs: ["Leaflet (OSM tiles, canvas renderer for the route)", "GSAP (timeline, CustomEase)", "Motion (view switch pill)"],
  perf:
    "No WebGL. Entrance is one GSAP timeline of transforms/opacity on 10 cards and 10 marker nodes (Leaflet positions the outer icon; we animate an inner node). The shared-element expansion animates one element's transform + clip-path inset and one photo's scale for 240 ms. Route is a Leaflet canvas polyline redrawn for 90 ms. Tiles: standard Leaflet loading, no prefetch or caching.",
  mobile:
    "The reference's own form: full-bleed map under a compact header, a swipeable card strip (snap, Previous/Next buttons, arrow keys), and the card growing into a bottom sheet that peeks at 70 % and has Expand/Collapse buttons, Escape, focus trap and focus return. Attribution moves top-left so the sheet never covers it.",
  reducedMotion:
    "No push, rise, cascade, pulse or zoom: map, cards and markers are simply there; switching views and opening the sheet fade over 120 ms; the map jumps to the place and the dotted line appears whole.",
  slots: ["feature"],
  autoplay: false,
  webgl: false,
  hint: "watch the cascade, switch List ↔ Map, then click a card or marker",
};
