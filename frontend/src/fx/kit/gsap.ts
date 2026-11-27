/**
 * GSAP setup shared by every fx component (GSAP Standard "No Charge" License; ADR-012).
 * Division of labor: GSAP + ScrollTrigger for scroll choreography and timelines; Motion for
 * component-level UI micro-interactions; never both on the same element.
 * Components register any extra plugin they use (SplitText, Flip, Draggable, InertiaPlugin,
 * CustomEase, MorphSVGPlugin, Observer) next to their own import so it stays code-split.
 */
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);
// Lenis drives scrolling from gsap.ticker (SmoothScroll.tsx), so GSAP must never "catch up" after a
// long frame: that would desync scrubbed animations from the scroll position.
gsap.ticker.lagSmoothing(0);

export { gsap, ScrollTrigger, useGSAP };
