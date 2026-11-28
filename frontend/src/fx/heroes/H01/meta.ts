import type { FxMeta } from "../../types";

export const meta: FxMeta = {
  id: "H01",
  family: "hero",
  name: "Lazy Susan",
  signature:
    "A lazy susan of 16 keystone kitchen photos turns through the giant SafePlate wordmark (left half in front of the letters, right half behind), leans toward the cursor, lifts the card under it, then lets go of the page and sinks into a dock at the bottom of the screen as the hero lifts off the inverted ground.",
  inspiredBy: {
    ref: "REF-K1",
    site: "GoFundMe: The Kind 50",
    url: "https://www.gofundme.com/kind-50",
    designer: "Study Hall with GoFundMe (credited on The FWA live judging)",
    award: "Awwwards Nominee 2026; The FWA live judging 2026",
    effect: "Rotating ring of 16 photo cards woven through the giant wordmark, cursor lean, hover lift, scroll-shrink into a bottom dock",
    measured:
      "Traces REF-K1 hero-load + scroll (desktop 1440×900, phone 390×844). Idle spin 2.0°/s clockwise, ramps in τ≈1.5 s; hovered card slows the ring to 0.36×. " +
      "Scroll adds 0.102°/px @900 (≈92°/vh). Lean: rotateY = nx·3°, rotateX = −ny·2° toward a smoothed pointer that chases the real one at ≤ 340 px/s, then an exponential follow τ = 160 ms (fit RMSE 0.076° over the whole load trace); hover is hit-tested on that smoothed pointer (lift windows within ~0.1 s of the trace). " +
      "Lift: 24 px outward + scale 1.1, exponential τ≈85 ms. Ring R = 0.419 vh (desktop) / 0.5 vw (phone), cards 0.414R × 0.29R, 22.5° apart. " +
      "Scroll: one progress m (smoothstep) blends centre (follow page → 89 px below the fold) and radius (377 → 178 px desktop, 195 → 150 px phone); m over scrollY 150→715 px desktop, 35→605 px phone (least-squares fit to the phone trace); fade band linear 0.19→0.80 vh.",
  },
  libs: ["GSAP (ticker)", "ScrollTrigger"],
  perf:
    "DOM + transforms/opacity only (no WebGL). One gsap.ticker callback writes 34 ring/card transforms per frame plus 6 tile-glyph counter-rotations (two copies of the ring for the weave; each card is visible in one copy only, flipped with `visibility` at 12 and 6 o'clock, so it paints once). Card shadows are static blurred keystones whose opacity (quantised to 0.02) fades near the 12/6 axis, so the copy switch never changes a pixel. Skipped while the section is off-screen. 13 photos at the 480 w AVIF/WebP rendition (shared by both copies), 3 icon tiles.",
  mobile:
    "Phone layout from the reference's 390 px trace: the ring (R = half the width) frames a two-line wordmark, copy and CTA sit below it; no lean or hover (no fine pointer); the scroll dock uses the phone mapping (shrinks to 150 px, docks 89 px below the fold). The pause control is icon-only (44 × 44) in the top corner on phones, clear of the wordmark and the docked arc.",
  reducedMotion:
    "Static woven composition: ring at rest around the wordmark (tile icons upright, the left crossing straddles a letter seam), no spin, lean, lift, dock or fade band; the ring scrolls away with the hero onto the inverted bridge ground.",
  slots: ["hero"],
  autoplay: true,
  hint: "Move the cursor over the ring, then scroll",
};
