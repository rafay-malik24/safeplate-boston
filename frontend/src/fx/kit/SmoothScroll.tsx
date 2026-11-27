/**
 * Lenis smooth scroll wired to GSAP (Phase 1B rule): Lenis is driven from gsap.ticker (autoRaf off),
 * ScrollTrigger.update runs on every Lenis scroll, and lagSmoothing is off (kit/gsap.ts). Lenis's CSS
 * is imported globally (styles/index.css). Off entirely for reduced motion: native scroll, nothing
 * mounted. Native touch scrolling is kept on phones (syncTouch false). Inner scroll areas and maps use
 * data-lenis-prevent.
 */
import { ReactLenis, useLenis, type LenisRef } from "lenis/react";
import { useEffect, useRef, type ReactNode } from "react";
import { useFx } from "./env";
import { gsap, ScrollTrigger } from "./gsap";

/** Measured baseline from DESIGN_RESEARCH.md T01 (lerp 0.1, wheelMultiplier 1). */
export const LENIS_OPTIONS = { lerp: 0.1, wheelMultiplier: 1, smoothWheel: true, syncTouch: false, autoRaf: false, anchors: true } as const;

function TickerBridge({ lenisRef }: { lenisRef: React.RefObject<LenisRef | null> }) {
  useLenis(() => ScrollTrigger.update());
  useEffect(() => {
    const update = (time: number) => lenisRef.current?.lenis?.raf(time * 1000);
    gsap.ticker.add(update);
    return () => gsap.ticker.remove(update);
  }, [lenisRef]);
  return null;
}

export function SmoothScroll({ children }: { children: ReactNode }) {
  const { reducedMotion } = useFx();
  const ref = useRef<LenisRef>(null);
  if (reducedMotion) return <>{children}</>;
  return (
    <ReactLenis root ref={ref} options={LENIS_OPTIONS}>
      <TickerBridge lenisRef={ref} />
      {children}
    </ReactLenis>
  );
}
