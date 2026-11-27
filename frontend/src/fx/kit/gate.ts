/**
 * Capability + visibility gates for heavy effects (ADR-012):
 * - WebGL only when available, Save-Data is off, the device isn't low-power, and motion is allowed;
 *   otherwise the component shows its static poster.
 * - DPR cap: 1 on phones, 1.5 on desktop.
 * - Start rendering only in view; pause off-screen (IntersectionObserver) and when the tab is hidden.
 */
import { useEffect, useState, type RefObject } from "react";
import { TOKENS_EVENT } from "../../design/applyTokens";
import { useFx } from "./env";

let glSupport: boolean | null = null;
export function webglAvailable(): boolean {
  if (glSupport !== null) return glSupport;
  try {
    const c = document.createElement("canvas");
    glSupport = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    glSupport = false;
  }
  return glSupport;
}

export function saveDataOn(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !!c?.saveData;
}

/** Heuristic for low-power devices: ≤ 4 logical cores or ≤ 2 GB device memory (when exposed). */
export function lowPowerDevice(): boolean {
  const n = navigator as Navigator & { deviceMemory?: number };
  return (n.hardwareConcurrency ?? 8) <= 4 || (n.deviceMemory ?? 8) <= 2;
}

/** URL escape hatch for testing posters: ?poster=1 forces the static fallback. */
const forcePoster = () => new URLSearchParams(window.location.search).get("poster") === "1";

export function dprCap(isMobile: boolean): number {
  return Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.5);
}

export type RenderMode = "webgl" | "poster";

/** Decides WebGL vs poster once per mount (re-evaluated when reduced motion changes). */
export function useRenderMode(opts: { allowLowPower?: boolean } = {}): RenderMode {
  const { reducedMotion } = useFx();
  const [mode, setMode] = useState<RenderMode>("poster");
  useEffect(() => {
    const ok = webglAvailable() && !saveDataOn() && (opts.allowLowPower || !lowPowerDevice()) && !reducedMotion && !forcePoster();
    setMode(ok ? "webgl" : "poster");
  }, [reducedMotion, opts.allowLowPower]);
  return mode;
}

/** True while the element is within `margin` of the viewport and the tab is visible. */
export function useInView(ref: RefObject<Element | null>, margin = "100px"): boolean {
  const [inView, setInView] = useState(false);
  const [visible, setVisible] = useState(() => typeof document === "undefined" || document.visibilityState === "visible");
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(!!e?.isIntersecting), { rootMargin: margin });
    io.observe(el);
    const onVis = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [ref, margin]);
  return inView && visible;
}

/** Reads a token color (e.g. "accent") from the live CSS variables; updates when tokens change. */
export function useTokenColor(name: string): string {
  const read = () => getComputedStyle(document.documentElement).getPropertyValue(`--sp-${name}`).trim() || "#000000";
  const [c, setC] = useState(read);
  useEffect(() => {
    const on = () => setC(read());
    document.documentElement.addEventListener(TOKENS_EVENT, on);
    on();
    return () => document.documentElement.removeEventListener(TOKENS_EVENT, on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);
  return c;
}
