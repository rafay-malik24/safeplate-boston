/**
 * Timing measured on REF-SF1 (Workcation App map animation, GIF 30 ms/frame; research/catalog/REF-SF1.json,
 * research/showcase/REF-SF1). Times are relative to the tap that leaves the list (GIF 390 ms).
 * - push: list slides out / blank page slides in over 210 ms, ease-in-out (closest easeInOutQuad).
 * - map fade: starts +90 ms, steep ease-out (closest easeOutExpo, 50 % at 60 ms, ~90 % at 120 ms).
 * - cards: first appears +270 ms, then every 150 ms; rise ~240 ms, easeOutQuart cubic-bezier(0.25, 1, 0.5, 1),
 *   travel ≈ 10 % of the screen height once opaque (~18 % counting the faint first frames).
 * - markers: first solid at +450 ms, then a constant 90 ms stagger, bottom (card strip) upward; each
 *   fades in over ~90–120 ms with a halo that shrinks and fades within ~210 ms.
 * - card → detail: 240 ms, free fit cubic-bezier(0.30, 0.80, 0.61, 1.00) (rmse 0.017; easeOutCubic 0.036);
 *   other markers fade +30–120 ms; dotted route draws +120–210 ms; collapse 330 ms.
 * - back to the list: 270 ms push.
 */
import { CustomEase } from "gsap/CustomEase";
import { gsap } from "../../kit/gsap";

gsap.registerPlugin(CustomEase);

CustomEase.create("F1b-rise", "M0,0 C0.25,1 0.5,1 1,1");
CustomEase.create("F1b-expand", "M0,0 C0.3,0.8 0.61,1 1,1");
CustomEase.create("F1b-push", "M0,0 C0.455,0.03 0.515,0.955 1,1");
/** Map fade fitted to the GIF (50 % at 60 ms, 88 % at 120 ms, settled by ~360 ms): rmse 0.009. */
CustomEase.create("F1b-fade", "M0,0 C0.35,1 0.25,0.95 1,1");

export const T = {
  push: 0.21,
  pushBack: 0.27,
  mapAt: 0.09,
  mapDur: 0.36,
  cardAt: 0.27,
  cardStagger: 0.15,
  cardDur: 0.24,
  cardFade: 0.09,
  /** Rise distance as a share of the stage height. */
  rise: 0.14,
  markerAt: 0.45,
  markerStagger: 0.09,
  markerIn: 0.12,
  halo: 0.21,
  expand: 0.24,
  collapse: 0.33,
  othersAt: 0.03,
  othersDur: 0.09,
  routeAt: 0.12,
  routeDur: 0.09,
} as const;
