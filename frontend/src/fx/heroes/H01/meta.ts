import type { FxMeta } from "../../types";

export const meta: FxMeta = {
  id: "H01",
  family: "hero",
  name: "Lazy Susan",
  signature:
    "A lazy susan of 16 keystone kitchen photos turns through the giant SafePlate wordmark (left half in front of the letters, right half behind), leans toward the cursor, lifts the card under it, then lets go of the page and sinks into a dock at the bottom of the screen.",
  inspiredBy: {
    ref: "REF-K1",
    site: "GoFundMe: The Kind 50",
    url: "https://www.gofundme.com/kind-50",
    designer: "Study Hall with GoFundMe (credited on The FWA live judging)",
    award: "Awwwards Nominee 2026; The FWA live judging 2026",
    effect: "Rotating ring of 16 photo cards woven through the giant wordmark, cursor lean, hover lift, scroll-shrink into a bottom dock",
    measured:
      "Traces REF-K1 hero-load + scroll (desktop 1440×900, phone 390×844). Idle spin 2.0°/s clockwise, ramps in τ≈1.5 s; hovered card slows the ring to 0.36×. " +
      "Scroll adds 0.102°/px @900 (≈92°/vh). Lean: rotateY = nx·3°, rotateX = −ny·2° toward a smoothed pointer capped at ~370 px/s (k≈7/s); hover is hit-tested on that smoothed pointer. " +
      "Lift: 24 px outward + scale 1.1, exponential τ≈85 ms. Ring R = 0.419 vh (desktop) / 0.5 vw (phone), cards 0.414R × 0.29R, 22.5° apart. " +
      "Scroll: one progress m blends centre (follow page → 89 px below the fold) and radius (377 → 178 px desktop, 195 → 150 px phone); m tabulated 0.217→0.80 vh desktop, 0.047→0.74 vh phone; fade band linear 0.19→0.80 vh.",
  },
  libs: ["GSAP (ticker)", "ScrollTrigger"],
  perf:
    "DOM + transforms only (no WebGL). One gsap.ticker callback writes 34 transforms per frame (two copies of the ring for the weave), skipped while the section is off-screen. 13 photos at the 480 w AVIF/WebP rendition (shared by both copies), 3 icon tiles.",
  mobile:
    "Phone layout from the reference's 390 px trace: the ring (R = half the width) frames a two-line wordmark, copy and CTA sit below it; no lean or hover (no fine pointer); the scroll dock uses the phone mapping (shrinks to 150 px, docks 89 px below the fold).",
  reducedMotion: "Static woven composition: ring at rest around the wordmark, no spin, lean, lift, dock or fade band; the ring scrolls away with the hero.",
  slots: ["hero"],
  autoplay: true,
  hint: "Move the cursor over the ring, then scroll",
};
