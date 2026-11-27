import type { FxMeta } from "../../types";

export const meta: FxMeta = {
  id: "E09",
  family: "effect",
  name: "Index",
  signature:
    "A numbered A–Z index of fifty Boston kitchens as pills that fill with a circle grown from the pointer (The Kind 50), while that kitchen's photo floats under the cursor on a 160 ms lag and drops in with a 2° untwist on every row (The Line Studio); the hovered pill rides on top of its own photo.",
  inspiredBy: {
    ref: "REF-K5 + REF-K5b",
    site: "The Kind 50 (index) + The Line Studio (hover photo)",
    url: "https://www.gofundme.com/kind-50 ; https://thelinestudio.com/work",
    designer: "Study Hall for GoFundMe (index); The Line Studio, Isaac Powell, Thomas Aufresne (hover photo)",
    award: "The Kind 50: Awwwards Nominee 2026. The Line Studio: Awwwards Site of the Day Nov 5 2024 + Developer Award",
    effect:
      "Index structure + pill interaction from REF-K5 (numbered column-flow pill grid, pointer-origin circle fill, squash, :active press). Photo reveal from REF-K5b (5:3 frame centred on the cursor with exponential follow, per-row drop-in, hard cut between rows, instant hide on leaving the list).",
    measured:
      "REF-K5: circle 2× pill width, grow 1250 ms / shrink 450 ms cubic-bezier(0.32,0.72,0,1) (t50 213–260 ms, t95 612 ms; shrink t50 81 ms, t95 231 ms); origin to pointer 500 ms ease-out; pill bg scale(1.065,1.095) 400 ms cubic-bezier(0.34,2.27,0.64,1) (≈35 % overshoot, t50 ≈ 46 ms, t95 ≈ 80 ms); :active scale(0.955,0.925) 150 ms cubic-bezier(0.4,0,0.2,1); label colour 400 ms ease-out. REF-K5b: frame 388×233 (≈27vw, 5:3) centred on the pointer; follow τ ≈ 160 ms (≈60–66 px lag at 0.41 px/ms), no rotation/skew; entrance translateY(10 %) rotate(2°) → none 400 ms cubic-bezier(0.19,1,0.22,1) (t50 31–50 ms, t95 156–234 ms), image opacity 600 ms cubic-bezier(0.14,1,0.34,1); hard cut between rows; hidden instantly when the pointer leaves the list.",
  },
  libs: ["GSAP", "CustomEase", "ScrollTrigger", "CSS transitions (pill states, as on the reference)"],
  perf: "",
  mobile: "",
  reducedMotion: "",
  slots: ["section"],
  autoplay: false,
  webgl: false,
  hint: "Hover the names (or Tab through them): each kitchen's photo follows the cursor",
};
