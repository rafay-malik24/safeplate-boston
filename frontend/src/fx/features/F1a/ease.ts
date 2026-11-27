/**
 * Curves measured on REF-BF1a (Grab&Go store locator, research/traces/REF-BF1a):
 * - card hover: authored CSS transition 1000 ms cubic-bezier(0.075, 0.82, 0.165, 1) on the photo
 *   scale (1 → 1.1) and the title translateY (0 → -23.4 px); sub-line opacity 200 ms linear.
 * - mobile store sheet: rises from below ~216 ms after the tap, fitted cubic-bezier(0.382, 0.275, 0,
 *   0.835) over ~318 ms (t95 250 ms); the dim layer finishes 0.5 → 1 on cubic-bezier(0.335, 0.961,
 *   0.663, 0.998) over ~383 ms.
 */
import { CustomEase } from "gsap/CustomEase";
import { gsap } from "../../kit/gsap";

gsap.registerPlugin(CustomEase);

export const HOVER_CSS = "cubic-bezier(0.075, 0.82, 0.165, 1)";
export const HOVER_MS = 1000;
export const LIFT_PX = 23.4;

CustomEase.create("F1a-circ", "M0,0 C0.075,0.82 0.165,1 1,1");
CustomEase.create("F1a-sheet", "M0,0 C0.382,0.275 0,0.835 1,1");
CustomEase.create("F1a-dim", "M0,0 C0.335,0.961 0.663,0.998 1,1");

export const SHEET = { delay: 0.216, duration: 0.318, dimLag: 0.016, dimRest: 0.383 };

/** Mirror of a named ease (for closing along the same path the sheet opened on). */
export function mirrored(name: string) {
  const e = gsap.parseEase(name);
  return (t: number) => 1 - e(1 - t);
}
