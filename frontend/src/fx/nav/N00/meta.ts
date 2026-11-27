import type { FxMeta } from "../../types";

export const meta: FxMeta = {
  id: "N00",
  family: "nav",
  name: "Harbor Pill (Phase 1)",
  signature: "The Phase 1 T05 nav kept as the baseline: a floating pill that slips away on scroll down and a docking 'Check where I am' CTA.",
  inspiredBy: {
    ref: "T05 (Phase 1 technique library)",
    site: "Grail, Butter, Polpharma Biologics, Delta Cafés",
    url: "https://grail-app.com/",
    designer: "denormalized (Grail), ToyFight (Butter), widelab (Polpharma), Burocratik (Delta)",
    award: "Awwwards SOTD 2026",
    effect: "Floating pill nav + docking CTA",
    measured: "300 ms, cubic-bezier(0.22, 1, 0.36, 1) (Grail's dominant UI curve; pairing inferred in Phase 1)",
  },
  libs: ["Motion"],
  perf: "No WebGL; one scroll listener (passive); transform-only slide.",
  mobile: "Logo + Menu pill opens a native modal dialog with staggered links and a full-width 'Check where I am'.",
  reducedMotion: "No slide: the bar stays visible; menu links appear without stagger.",
  slots: ["nav"],
  hint: "scroll down, then up",
};
