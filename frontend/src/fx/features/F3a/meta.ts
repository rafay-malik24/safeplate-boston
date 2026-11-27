import type { FxMeta } from "../../types";

export const meta: FxMeta = {
  id: "F3a",
  family: "feature",
  feature: "F3",
  variant: "a",
  name: "Paper Trail",
  signature:
    "Scroll the restaurant's record and a hairline time rule fills while the inspection date rides its end; at each visit the dates cross (old one up 18 px and out, new one up into place on Getty's 500 ms curve), SafePlate's estimate crosses with them, and a cursor rides the risk curve above.",
  inspiredBy: {
    ref: "REF-BF3a",
    site: "Getty: Tracing Art (Getty Provenance Index story)",
    url: "https://www.getty.edu/tracingart/",
    designer: "Resn",
    award: "Awwwards Site of the Month (Jul 2025; SOTD Jul 22, 2025) + Developer Award",
    effect: "Scroll-scrubbed provenance timeline: a progress bar fills per chapter while the year label rides along it and swaps (old year slides up and fades, new year rises in).",
    measured: "",
  },
  libs: ["GSAP (timeline, CustomEase)", "ScrollTrigger (scrub)", "Motion (Follow button)"],
  perf: "",
  mobile: "",
  reducedMotion: "",
  slots: ["feature"],
  autoplay: false,
  webgl: false,
  hint: "scroll through the visits, or use the visit buttons under the rule (← → keys)",
};
