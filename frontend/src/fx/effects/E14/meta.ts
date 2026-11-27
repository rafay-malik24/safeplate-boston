import type { FxMeta } from "../../types";

export const meta: FxMeta = {
  id: "E14",
  family: "effect",
  name: "Inspection Wheel",
  signature: "A huge ring of arched dish cards turns under your finger; let go and it clicks one inspection story to the top, swells it ×1.32, and a curved curtain carries you into the full report.",
  inspiredBy: {
    ref: "REF-K3",
    site: "GoFundMe: The Kind 50",
    url: "https://www.gofundme.com/kind-50",
    designer: "Study Hall; GoFundMe",
    award: "Awwwards Nominee 2026 (Nov 25); The FWA live judging",
    effect: "Draggable story wheel: crown of a 16-slot ring of arched cards, drag/swipe/keys with slot snap, enlarged top card, 'See their story' cursor, curtain transition into the story",
    measured: "pending",
  },
  libs: ["GSAP", "Draggable", "CustomEase", "Motion"],
  perf: "pending",
  mobile: "pending",
  reducedMotion: "pending",
  slots: ["section"],
  autoplay: false,
  webgl: false,
  hint: "Drag, swipe, or use ← → (Enter opens the story)",
};
