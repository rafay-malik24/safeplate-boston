/**
 * Kind 50's wheel cursor, kept as a decoration beside the native cursor (which always stays visible):
 * a 44 px ink circle with a hand and two chevrons that trails the pointer; over the active card it
 * springs open into a "Read the story →" pill. Motion owns these elements (UI micro-interaction);
 * GSAP never touches them.
 *
 * Measured (REF-K3): width spring 44 → 183.4 → 180 px (peak ≈280 ms, settles ≈525 ms, 2.5 % overshoot)
 * → stiffness 299, damping 26.3; label/icon cross-fade 600 ms spring with peak 1.0252 at 315 ms →
 * stiffness 236, damping 23.4. Inner pill lags 16 px against the motion with a 120 ms ease-out
 * transition (the reference's CSS). Fine pointers with hover only; never under reduced motion.
 */
import { ArrowRight, ChevronLeft, ChevronRight, Hand } from "lucide-react";
import { motion, useSpring, useTransform } from "motion/react";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

export type PillMode = "off" | "drag" | "open";
export interface PillHandle {
  move: (x: number, y: number) => void;
}

const WIDTH = { stiffness: 299, damping: 26.3, mass: 1 };
const FADE = { stiffness: 236, damping: 23.4, mass: 1 };
/** Circle centre relative to the pointer tip: beside the native arrow, never under it. */
const OFFSET = { x: 50, y: 34 };
const OPEN_W = 180;

export const CursorPill = forwardRef<PillHandle, { mode: PillMode }>(function CursorPill({ mode }, ref) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const idle = useRef<number>(0);

  const w = useSpring(44, WIDTH);
  const label = useSpring(0, FADE);
  const shown = useSpring(0, FADE);
  useEffect(() => {
    w.set(mode === "open" ? OPEN_W : 44);
    label.set(mode === "open" ? 1 : 0);
    shown.set(mode === "off" ? 0 : 1);
  }, [mode, w, label, shown]);

  const rightX = useTransform(w, (v) => v - 44);
  const midScale = useTransform(w, (v) => Math.max(0, (v - 44) / (OPEN_W - 44)));
  const iconOpacity = useTransform(label, (v) => 1 - v);
  const iconScale = useTransform(label, (v) => 1 - 0.2 * v);
  const labelScale = useTransform(label, (v) => 0.8 + 0.2 * v);
  const chevScale = useTransform(label, (v) => 1 - 0.7 * v);
  const groupScale = useTransform(shown, (v) => 0.6 + 0.4 * v);

  useImperativeHandle(ref, () => ({
    move(x, y) {
      const o = outer.current, i = inner.current;
      if (!o || !i) return;
      o.style.transform = `translate3d(${x + OFFSET.x - 22}px, ${y + OFFSET.y - 22}px, 0)`;
      const p = last.current;
      last.current = { x, y };
      if (!p) return;
      const dx = x - p.x, dy = y - p.y, len = Math.hypot(dx, dy);
      if (len < 0.5) return;
      i.style.transform = `translate3d(${(-16 * dx) / len}px, ${(-16 * dy) / len}px, 0)`;
      window.clearTimeout(idle.current);
      idle.current = window.setTimeout(() => {
        if (inner.current) inner.current.style.transform = "translate3d(0,0,0)";
      }, 90);
    },
  }));
  useEffect(() => () => window.clearTimeout(idle.current), []);

  return (
    <div ref={outer} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-20" style={{ willChange: "transform" }}>
      <motion.div style={{ opacity: shown, scale: groupScale, transformOrigin: "22px 22px" }}>
        <div ref={inner} style={{ transition: "transform 120ms ease-out" }}>
          <div className="relative h-11 text-on-primary">
            <motion.span style={{ scale: chevScale, opacity: iconOpacity }} className="absolute left-[-32px] top-[11px] text-ink">
              <ChevronLeft size={22} strokeWidth={2.5} />
            </motion.span>
            <motion.span style={{ scale: chevScale, opacity: iconOpacity }} className="absolute left-[54px] top-[11px] text-ink">
              <ChevronRight size={22} strokeWidth={2.5} />
            </motion.span>
            <span className="absolute left-0 top-0 h-11 w-11 rounded-full bg-primary" />
            <motion.span className="absolute left-[22px] top-0 h-11 bg-primary" style={{ width: OPEN_W - 44, scaleX: midScale, transformOrigin: "0 50%" }} />
            <motion.span className="absolute left-0 top-0 h-11 w-11 rounded-full bg-primary" style={{ x: rightX }} />
            <motion.span className="absolute left-0 top-0 grid h-11 w-11 place-items-center" style={{ opacity: iconOpacity, scale: iconScale }}>
              <Hand size={18} strokeWidth={2.25} />
            </motion.span>
            <motion.span
              className="absolute left-0 top-0 flex h-11 items-center justify-center gap-1.5 whitespace-nowrap text-[0.9375rem] font-semibold"
              style={{ width: OPEN_W, opacity: label, scale: labelScale }}
            >
              Read the story <ArrowRight size={16} strokeWidth={2.5} />
            </motion.span>
          </div>
        </div>
      </motion.div>
    </div>
  );
});
