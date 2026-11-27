/**
 * Curves measured on REF-BF3a (Getty "Tracing Art", research/traces/REF-BF3a/scroll-story-*):
 * - year swap: outgoing label translateY -50 → -68 px + opacity 1 → 0, incoming -32 → -50 px +
 *   opacity 0 → 1, both 500 ms, t50 152 ms / t95 394 ms, fitted cubic-bezier(0.098, 0.184, 0.485, 1)
 *   (rmse 0.0013): an 18 px vertical cross.
 * - timeline bar fade-in: opacity 0 → 1, ~490 ms (t50 151 ms, t95 389 ms), fitted
 *   cubic-bezier(0.14, 0.291, 0.529, 1).
 * - chapter text blocks: scale 0.85 → 1 with a 46 px x drift, t50 ~611 ms / t95 ~1.9 s
 *   (scrub-smoothed). A 3 s power2.out (1 − (1 − t)³) has t50 0.62 s and t95 1.90 s.
 * - progress fill and label position: ScrollTrigger scrub (direct, lag 0 ms).
 */
import { CustomEase } from "gsap/CustomEase";
import { gsap } from "../../kit/gsap";

gsap.registerPlugin(CustomEase);

export const CROSS = { duration: 0.5, travel: 18, ease: CustomEase.create("F3a-cross", "M0,0 C0.098,0.184 0.485,1 1,1") };
export const BAR = { duration: 0.49, ease: CustomEase.create("F3a-bar", "M0,0 C0.14,0.291 0.529,1 1,1") };
export const GROW = { duration: 3, ease: "power2.out", scale: 0.85, x: 46 };
