import type { FxMeta } from "../../types";

export const meta: FxMeta = {
  id: "E03",
  family: "effect",
  name: "Kitchen Reel Headline",
  signature:
    "Live kitchen footage set into the words of a giant statement: as each window scrolls in it rises, grows and untwists into its tilt, and in that same frame its still swaps for a muted loop of steam, oil or a knife at work.",
  inspiredBy: {
    ref: "REF-K4",
    site: "GoFundMe: The Kind 50",
    url: "https://www.gofundme.com/kind-50",
    designer: "Study Hall with GoFundMe (credited on The FWA live judging)",
    award: "Awwwards Nominee 2026 (Nov 25); The FWA live judging 2026",
    effect: "Muted looping video set inline in a display headline: still poster underneath, plays in view, pauses out of view",
    measured:
      "Trace REF-K1 scroll-desktop/mobile (el13 video slot, el15 its <video>) + WAAPI log: slot entrance 800 ms cubic-bezier(0.22, 1, 0.36, 1) (t50 ≈ 113–118 ms, t95 ≈ 378–406 ms), " +
      "opacity 0→1, translateY 40→0 px, scale 0.8→1, rotate ±3° → resting tilt (−3.08°, +2.10°), delay +100 ms per slot index; exit 250 ms same curve (t50 ≈ 50 ms, t95 ≈ 130–185 ms). " +
      "Video: muted, loop, playsinline, preload=metadata, opacity 0 over the still, flipped to 1 in one frame (0 s transition) in the frame its slot's entrance starts; " +
      "paused when the slot leaves (currentTime kept), never hidden again. Shown at ≈ 15 % of the hidden slot box in view. Slot = 0.85 em line box (206 px on 242 px type), 1.5× wide slot, 12 px radius, 8 px gaps; " +
      "64 px slots on 68 px type at 390 px.",
  },
  libs: ["GSAP", "ScrollTrigger", "CustomEase"],
  perf:
    "DOM + transforms only. Three 8 s 720p H.264 clips (preload=metadata, poster frame) over AVIF/WebP stills; a clip plays only while its window is shown and in view (kit InlineVideo), pauses off-screen. Six ScrollTriggers, no scroll listeners or rAF loops of its own.",
  mobile:
    "A designed four-row break (Every / kitchen / on / record.) fitted to 90 % of the phone width: ≈ 77–80 px type with 65–68 px windows (reference: 68 px type, 64 px windows). Same entrance, exit and play/pause timing; nothing on hover.",
  reducedMotion:
    "No <video> is rendered: each window shows its still frame, already in its final place and tilt. No entrance, exit or playback; the Pause control is hidden. Layout identical.",
  slots: ["section"],
  autoplay: true,
  webgl: false,
  hint: "Scroll the headline in and out; the clips pause when their window leaves",
};
