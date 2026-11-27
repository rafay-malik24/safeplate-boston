/**
 * Values measured on REF-BF2a (BEINGS talent directory, research/traces/REF-BF2a):
 * - card hover: authored CSS transitions, photo transform + filter 300 ms ease-out (scale 1 → 1.09,
 *   grayscale → colour); shortlist button transform 200 ms ease-out (scale 0 → 1); filter pills
 *   background-color + color 100 ms ease.
 * - cursor drift: the grid cell under the pointer translates toward it by exactly 0.25 × (pointer −
 *   cell centre) (40.0 px for a 160 px offset). The response to a step is critically damped: enter
 *   t50 118 ms / t95 345 ms (ω ≈ 14 rad/s), return to rest t50 ≈ 220 ms / t95 ≈ 550 ms (ω ≈ 8 rad/s).
 * - filtering re-renders instantly on the reference; the catalog's adapt note asks us to animate it,
 *   so stayers FLIP on the same authored 300 ms ease-out, newcomers fade in over 300 ms, leavers fade
 *   out in 150 ms. The density slider stays instant, as measured.
 */
import { CustomEase } from "gsap/CustomEase";
import { Flip } from "gsap/Flip";
import { gsap } from "../../kit/gsap";

gsap.registerPlugin(CustomEase, Flip);

/** CSS `ease-out` = cubic-bezier(0, 0, 0.58, 1). */
export const EASE_OUT_CSS = "ease-out";
CustomEase.create("F2a-out", "M0,0 C0,0 0.58,1 1,1");

export const HOVER = { photoMs: 300, buttonMs: 200, pillMs: 100, scale: 1.09 } as const;
export const DRIFT = { k: 0.25, omegaEnter: 14, omegaLeave: 8 } as const;
export const FLIP = { move: 0.3, enter: 0.3, leave: 0.15 } as const;

export { Flip };
