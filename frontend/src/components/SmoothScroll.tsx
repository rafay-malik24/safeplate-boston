import { ReactLenis } from "lenis/react";
import { useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { lenisOptions } from "../design/motion";

/**
 * Lenis smooth scroll for long pages only. Off for reduced motion; native touch scrolling is
 * kept on phones (syncTouch false). Inner scroll areas and the map use data-lenis-prevent.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  if (reduce) return <>{children}</>;
  return (
    <ReactLenis root options={lenisOptions}>
      {children}
    </ReactLenis>
  );
}
