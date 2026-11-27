import type { FxMeta } from "../../types";

export const meta: FxMeta = {
  id: "E01",
  family: "effect",
  name: "Probe Check",
  signature:
    "A probe-thermometer dial revs to 165 °F, settles to 41 °F, then lifts away as four full-height columns peel up in random order to hand the page over.",
  inspiredBy: {
    ref: "REF-E01",
    site: "S-2K (Honda S2000 tribute)",
    url: "https://s-2k.webflow.io/",
    designer: "zuji studio (as credited on Awwwards)",
    award: "Awwwards Site of the Day, Sep 6 2025 + Developer Award",
    effect: "Gauge-cluster counter preloader (46-bar arc + digital readout that climbs and drops) handing off through 4 full-height columns sliding up in random order",
    measured:
      "Exit: authored CustomEase M0,0 C0.7,0.024 0.199,0.976 1,1 (fit cubic-bezier(0.704,0.017,0.202,0.974)), 1.19 s, t50 ≈ 560 ms, t95 ≈ 910 ms; columns translateY -100vh, random order, stagger 69.5 ± 11 ms (desktop) / 68 ± 4 ms (mobile); gauge -70vh (-630 px / -591 px) with the same ease. Pre-roll: gauge fade 0.5 s power3.inOut, counter climb ≈ 1.6 s power4.inOut, hold ≈ 0.2 s, drop ≈ 0.45 s, exit at 3.1–3.6 s after navigation.",
  },
  libs: ["GSAP", "CustomEase"],
  perf: "One SVG (46 bars + scale) and 4 divs; transform/opacity only (bar opacity, gauge y, column yPercent). One 2.48 s timeline, then the overlay unmounts. No images, no WebGL.",
  mobile: "Same choreography and timing at 390 px: four 25vw columns, a 216 px dial; the gauge travels -70vh and the columns -100vh of the phone viewport.",
  reducedMotion: "Not rendered at all: the page shows immediately, with nothing covering it.",
  slots: ["preloader"],
  autoplay: false,
  webgl: false,
  hint: "Reload or replay to watch the dial; any key, click or wheel skips to the hand-off",
  traces: [
    { ref: "REF-E01/preloader-desktop", ours: "E01/preloader-desktop", compare: "E01-desktop" },
    { ref: "REF-E01/preloader-mobile", ours: "E01/preloader-mobile", compare: "E01-mobile" },
  ],
  match: {
    summary:
      "Hand-off matches the reference: same CustomEase, 1.19 s, random-order columns, 67 ms stagger, gauge -70vh / columns -100vh. Pre-roll compressed ×0.45 to meet the 2.5 s cap (reference exits 3.1–3.6 s after navigation; ours at 1.08 s after mount, overlay gone at 2.48 s): fade 0.3 s (ref 0.5), climb 0.68 s power4.inOut (ref ≈ 1.6), hold 80 ms (ref ≈ 200), drop 0.26 s (ref ≈ 0.45).",
    desktop:
      "compare.ts PASS on gauge + 3 of 4 columns (t50 ×0.975–1.025, t95 ×0.98–1.01, curve dev 0.02–0.08); the last column's curve dev 0.11 comes from onset detection on the flat-start ease (its t50/t95 are within 2.5 %). Robust t50 crossings: stagger 67.1 ms vs 66.3 ms; t05→t50 296 vs 281–305 ms; t50→t95 346 vs 347–350 ms; gauge -630 px exact.",
    mobile:
      "compare.ts PASS on gauge + 3 of 4 columns (t50 ×0.99–1.006, curve dev 0.01–0.04); last column 0.12 (same onset artifact, t50 ×1.006). t50 stagger 67.1 vs 66.5 ms; t05→t50 296 vs 298–300 ms; gauge -591 px, columns -844 px exact.",
    passes: 2,
  },
};
