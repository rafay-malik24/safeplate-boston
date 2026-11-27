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
  perf: "DOM and CSS only, no WebGL. Pill states are CSS transitions on transform/opacity (circle scale, origin translate, background squash, label cross-fade). The photo frame is one element moved by a single gsap.ticker callback (quickSetter x/y, writes skipped under 0.02 px) that runs only while the section is on screen. Each swap mounts one <img> sized to the frame × DPR (≤ 2); the distinct photos are warmed in an idle callback once the section comes near, so hard cuts land on a decoded image. Swaps are capped at 3 per second.",
  mobile:
    "Phones get one column of full-width rows under a sticky 5:3 photo slot. Scrolling moves a reading line just under the slot and its 24 px fade: the slot swaps to the first row clear of it with the same drop-in (400 ms slide and untwist, 600 ms fade) and that row fills (the same circle, grown from the number badge), so the lit name and the photo always agree. The slot's two-line caption (number · neighbourhood / inspection date) keeps its height constant, so the list never jumps. Rows show only the pill below 480 px (like the reference's phone index); wider screens add a neighbourhood column. Touch tablets (768 px and up) put the slot beside the list. Tap opens the kitchen. Neither reference shows anything on touch (no follower, no pill hover state).",
  reducedMotion:
    "No follower and no drop-in. On desktop the list sits beside a sticky photo slot that swaps instantly on hover or focus; on phones the slot above the list swaps instantly as rows reach the reading line. The pill fill appears without growing, and the pill doesn't squash.",
  slots: ["section"],
  autoplay: false,
  webgl: false,
  hint: "Hover the names (or Tab through them): each kitchen's photo follows the cursor",
  traces: [
    { ref: "REF-K5/hover-desktop", ours: "E09/hover-desktop", compare: "E09-hover-desktop" },
    { ref: "REF-K5b/list-hover-desktop", ours: "E09/list-hover-desktop", compare: "E09-list-hover-frame" },
    { ref: "REF-K5b/list-scroll-mobile", ours: "E09/list-scroll-mobile" },
  ],
  match: {
    summary:
      "Pill and photo motion match the references: authored timing is identical (circle 1250 / 450 ms cubic-bezier(0.32,0.72,0,1), squash 400 ms cubic-bezier(0.34,2.27,0.64,1), origin 500 ms ease-out, label 400 ms ease-out, photo drop-in 400 ms, image fade 600 ms) and the follower's lag is 160 ms (ref 157 ms). Deliberate differences: frame held between the list's gutters, photo swaps capped at 3 per second, keyboard pin, phone sticky slot (neither reference shows anything on touch). Measured at 140 fps against the references' 55-60 fps, so single-frame onsets (the squash t50) read up to one reference frame earlier.",
    desktop:
      "Pill (REF-K5): circle grow t50 / t95 201 / 603 ms (ref 213 / 613), shrink 76 / 222 (ref 82 / 232), squash 1 to 1.065 x 1.095 with 35.4 / 35.8 % overshoot (ref the same), t95 73-89 ms (ref 77-82), pointer-origin leg t50 172-176 / t95 408-416 ms measured from the last write (ref 182 / 416), label cross-fade 383-399 ms (ref 400 authored), no stagger. Photo (REF-K5b): follow tau 159-160 ms in x and y (ref 157), half-life 110 ms (ref 109), frame 388.8 x 233.3 (ref 388.3 x 233.3), no rotation or scale; drop-in ty 21 px to 0, t50 39-63 / t95 152-177 ms (ref 31-50 / 156-234), image fade t50 55 / t95 250 ms (theory 59 / 263), hard cut within one frame (7 ms), photo hidden as the pointer crosses the list edge, swaps 329-341 ms apart (cap 334). A photo is never up without its pill filled (circle sx 0.96-1.00 from 650 ms on). First photo mount still shows one 46 ms frame gap (was 60 ms; the reference itself drops 37-144 ms frames on its mounts).",
    mobile:
      "No reference motion on touch (REF-K5b shows no photo at 390), so the slot reuses the desktop values: drop-in ty 18-19 px to 0 (first sample 7 ms in), t50 41-57 / t95 152-171 ms, rz 1.8 deg to 0; swaps every 330-341 ms while scrolling at 0.4 px/ms (cap 334); the filled row is the row that owns the photo (circle grow t50 / t95 201 / 603 ms, shrink 73 / 219 vs ref 213 / 613 and 82 / 232); rows between swaps never animate. The sticky slot stays 279 px tall for the whole scroll (it used to flip 259 and 279), 350 px wide, pinned at y = 0, and the list never moves (rows drift 1-3 px, the pill squash only). No frame gap over 25 ms at any of the 8 swaps (the first shows 18 and 23 ms, about one 60 fps frame).",
    passes: 2,
  },
};
