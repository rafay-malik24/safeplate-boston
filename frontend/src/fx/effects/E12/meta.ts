import type { FxMeta } from "../../types";

export const meta: FxMeta = {
  id: "E12",
  family: "effect",
  name: "Ribbon",
  signature:
    "A giant 'Every kitchen in Boston, inspected —' line runs along the bottom of the section and turns around with your scroll, inverting its color where it crosses an ink-dipped kitchen photo.",
  inspiredBy: {
    ref: "REF-E12",
    site: "Dennis Snellenberg portfolio (2022)",
    url: "https://dennissnellenberg.com/",
    designer: "Dennis Snellenberg (Code by Dennis)",
    award: "Awwwards Site of the Day, Apr 4 2022 + Developer Award",
    effect: "Giant hero name marquee that runs continuously and flips direction with scroll direction (timeScale tween ±1)",
    measured:
      "Loop xPercent -100 per copy, ease none, 18 s per copy = 116 px/s at 1440 and 75 px/s at 390; on a scroll-direction change timeScale → ±1 over 0.5 s with GSAP's default ease (velocity fit = power1.out: -116 → +116 px/s, 50 % at ≈ 150 ms, 95 % at ≈ 390 ms, no overshoot). Speed independent of scroll velocity; no skew.",
  },
  libs: ["GSAP", "ScrollTrigger"],
  perf: "One gsap.ticker callback writing translateX to two tracks (quickSetter), idle while the section is off-screen; one ScrollTrigger for direction; one photo (AVIF/WebP, lazy). No WebGL, no layout reads per frame.",
  mobile: "Same behavior with native touch scroll at 75 px/s; the line (30vw type) crosses a near-full-width photo; the statement and 'Check where I am' sit under it.",
  reducedMotion: "No loop and no pause button: the line becomes a static, wrapped display heading over the same photo (still inverting where it overlaps), all text visible.",
  slots: ["section"],
  autoplay: true,
  webgl: false,
  hint: "Scroll down, then up: the line turns around. Hover it or press Pause to stop it",
  traces: [
    { ref: "REF-E12/marquee-desktop", ours: "E12/marquee-desktop", compare: "E12-desktop" },
    { ref: "REF-E12/marquee-mobile", ours: "E12/marquee-mobile", compare: "E12-mobile" },
  ],
  match: {
    summary:
      "Same steps as the reference (idle 2 s, wheel +900 in 600 ms, wait 2 s, wheel -900, wait 2.5 s), pre-scrolled 200 px so the section is on screen and the wheel point kept off the line (hover pauses it). Base speed and the flip curve match; the only gap is input latency before the flip starts (reference Locomotive stack +73 ms desktop / +166 ms mobile, ours ≈ +40 / +15 ms with Lenis/native scroll). compare.ts reports DIFF on tx because it fits one segment across an endless linear loop that wraps at different copy widths, so per-frame velocity tables are the measure.",
    desktop:
      "Base 116 px/s vs 116 px/s; unchanged during the 900 px down-scroll (both). Flip -116 → +116 px/s with power1.out over 0.5 s: zero crossing 139 ms after onset (ref 140 ms), +110 px/s at 407 ms (ref 417 ms); v at onset +100/+200/+300/+400 ms: -27/+36/+81/+109 vs -28/+36/+81/+107 px/s.",
    mobile:
      "Base 75 px/s vs 75 px/s, unchanged while scrolling down. Flip -75 → +75 px/s, monotonic, no overshoot: zero crossing ≈ 146 ms after onset (ref ≈ 146 ms), +71 px/s at 422 ms (ref 420 ms).",
    passes: 2,
  },
};
