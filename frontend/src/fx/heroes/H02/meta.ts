import type { FxMeta } from "../../types";

export const meta: FxMeta = {
  id: "H02",
  family: "hero",
  name: "Set in Type",
  signature:
    "Kitchen photos are set inline in a giant headline like words: each one rises, grows and untwists into its own resting tilt as it comes into view, then tips in 3D toward the cursor while the letters stay perfectly still.",
  inspiredBy: {
    ref: "REF-K2",
    site: "GoFundMe: The Kind 50",
    url: "https://www.gofundme.com/kind-50",
    designer: "Study Hall with GoFundMe (credited on The FWA live judging)",
    award: "Awwwards Nominee 2026; The FWA live judging 2026",
    effect: "Display headline with photos set inline between the words: in-view pop (rise + scale + untwist to a resting tilt) and per-photo 3D pointer lean",
    measured:
      "Trace REF-K2 reveal-lean-desktop (59 fps) + WAAPI log: reveal 800 ms cubic-bezier(0.22, 1, 0.36, 1) (t50 ≈ 116 ms, t95 ≈ 383–400 ms), opacity 0→1, translateY 40→0 px, scale 0.8→1, rotate ∓3° → resting tilt (+6.42°, +2.11°), " +
      "delays 0/100 ms by slot; exit 250 ms same curve when the slot leaves (t95 ≈ 133 ms); trigger at ≈15 % of the slot's transformed box visible (both directions). " +
      "Lean: rotateX(−ny·12°) rotateY(nx·12°) inside perspective 847 px, exponential follow ≈ 0.1/frame (τ ≈ 160 ms). Photos 0.85 em tall (square, and 1.5:1 wide), 8 px gap; headline fitted to ≈ 87 % of the width.",
  },
  libs: ["GSAP", "CustomEase"],
  perf: "DOM + transforms only. Two photos (480–960 w AVIF/WebP); one IntersectionObserver; the lean runs on gsap.ticker only while a photo is settling and sleeps otherwise.",
  mobile: "Same four rows fitted to 90 % of the phone width (as the reference at 390 px), same in-view reveal timing; no lean (touch). No sideways scroll at 320 px: the headline is fitted to the container.",
  reducedMotion: "Photos sit in their final place and tilt from the first frame: no rise, scale, untwist, exit or lean.",
  slots: ["hero", "section"],
  hint: "Scroll it into view, then move the cursor over a photo",
};
