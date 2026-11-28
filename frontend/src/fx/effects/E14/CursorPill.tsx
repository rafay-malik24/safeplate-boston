/**
 * Kind 50's wheel cursor, kept as a decoration beside the native cursor (which always stays visible):
 * a 44 px ink circle with a hand and two chevrons that trails the pointer; over the active card it
 * springs open into a "Read the story →" pill. Motion owns these elements (UI micro-interaction);
 * GSAP never touches them.
 *
 * Measured (REF-K3): width spring 44 → 183.4 → 180 px (peak ≈280 ms, settles ≈525 ms, 2.5 % overshoot)
 * → stiffness 299, damping 26.3; label/icon cross-fade 600 ms spring with peak 1.0252 at 315 ms →
 * stiffness 236, damping 23.4. As the pill opens the chevrons slide in from ±38.7 px to ±9.3 px while
 * shrinking to 0.28 and fading, the hand lifts 24.6 px and fades, the label grows 0.8 → 1. The inner
 * pill lags 16 px against the motion and shrinks to 0.85 while pressed, both through one CSS
 * transition (transform 120 ms ease-out, the reference's). Fine pointers with hover only; never under
 * reduced motion.
 */
import { ArrowRight, ChevronLeft, ChevronRight, Hand } from "lucide-react";
import { motion, useSpring, useTransform } from "motion/react";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

export type PillMode = "off" | "drag" | "open";
export interface PillHandle {
  move: (x: number, y: number) => void;
  press: (down: boolean) => void;
}

const WIDTH = { stiffness: 299, damping: 26.3, mass: 1 };
const FADE = { stiffness: 236, damping: 23.4, mass: 1 };
/** Circle centre relative to the pointer tip: beside the native arrow, never under it. */
const OFFSET = { x: 50, y: 34 };
const OPEN_W = 180;
/** Chevron centres sit ±38.7 px from the circle centre and travel 29.4 px inward as the pill opens. */
const CHEV = 38.7;
const CHEV_IN = 29.4;

export const CursorPill = forwardRef<PillHandle, { mode: PillMode }>(function CursorPill({ mode }, ref) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const lag = useRef({ x: 0, y: 0 });
  const pressed = useRef(false);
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
  const iconY = useTransform(label, (v) => -24.6 * v);
  const labelScale = useTransform(label, (v) => 0.8 + 0.2 * v);
  const chevScale = useTransform(label, (v) => 1 - 0.72 * v);
  const chevInL = useTransform(label, (v) => CHEV_IN * v);
  const chevInR = useTransform(label, (v) => -CHEV_IN * v);
  const groupScale = useTransform(shown, (v) => 0.6 + 0.4 * v);
  const maskX = useTransform(w, (v) => v - OPEN_W);
  const unmaskX = useTransform(w, (v) => OPEN_W - v);

  const paintInner = () => {
    const i = inner.current;
    if (i) i.style.transform = `translate3d(${lag.current.x.toFixed(2)}px, ${lag.current.y.toFixed(2)}px, 0) scale(${pressed.current ? 0.85 : 1})`;
  };

  useImperativeHandle(ref, () => ({
    move(x, y) {
      const o = outer.current;
      if (!o) return;
      o.style.transform = `translate3d(${x + OFFSET.x - 22}px, ${y + OFFSET.y - 22}px, 0)`;
      const p = last.current;
      last.current = { x, y };
      if (!p) return;
      const dx = x - p.x, dy = y - p.y, len = Math.hypot(dx, dy);
      if (len < 0.5) return;
      lag.current = { x: (-16 * dx) / len, y: (-16 * dy) / len };
      paintInner();
      window.clearTimeout(idle.current);
      idle.current = window.setTimeout(() => {
        lag.current = { x: 0, y: 0 };
        paintInner();
      }, 90);
    },
    press(down) {
      if (pressed.current === down) return;
      pressed.current = down;
      paintInner();
    },
  }));
  useEffect(() => () => window.clearTimeout(idle.current), []);

  return (
    <div ref={outer} aria-hidden="true" data-e14-pill className="pointer-events-none absolute left-0 top-0 z-20" style={{ willChange: "transform" }}>
      <motion.div style={{ opacity: shown, scale: groupScale, transformOrigin: "22px 22px" }}>
        <div ref={inner} data-e14-pill-lag style={{ transition: "transform 120ms ease-out", transformOrigin: "22px 22px" }}>
          <div className="relative h-11 text-on-primary">
            <motion.span data-e14-pill-chev="before" style={{ x: chevInL, scale: chevScale, opacity: iconOpacity, left: 22 - CHEV - 11 }} className="absolute top-[11px] text-ink">
              <ChevronLeft size={22} strokeWidth={2.5} />
            </motion.span>
            <motion.span data-e14-pill-chev="after" style={{ x: chevInR, scale: chevScale, opacity: iconOpacity, left: 22 + CHEV - 11 }} className="absolute top-[11px] text-ink">
              <ChevronRight size={22} strokeWidth={2.5} />
            </motion.span>
            <span className="absolute left-0 top-0 h-11 w-11 rounded-full bg-primary" />
            <motion.span className="absolute left-[22px] top-0 h-11 bg-primary" style={{ width: OPEN_W - 44, scaleX: midScale, transformOrigin: "0 50%" }} />
            <motion.span data-e14-pill-end className="absolute left-0 top-0 h-11 w-11 rounded-full bg-primary" style={{ x: rightX }} />
            <span className="absolute left-0 top-0 h-11 w-11 overflow-hidden rounded-full">
              <motion.span data-e14-pill-icon className="grid h-11 w-11 place-items-center" style={{ opacity: iconOpacity, scale: iconScale, y: iconY }}>
                <Hand size={18} strokeWidth={2.25} />
              </motion.span>
            </span>
            {/* The label is masked to the pill's current width (a sliding overflow window, transforms only),
                so it never spills past the pill's edge while it opens or closes. */}
            <motion.span className="absolute left-0 top-0 h-11 overflow-hidden" style={{ width: OPEN_W, x: maskX }}>
              <motion.span
                data-e14-pill-label
                className="absolute left-0 top-0 flex h-11 items-center justify-center gap-1.5 whitespace-nowrap text-[0.9375rem] font-semibold"
                style={{ width: OPEN_W, x: unmaskX, opacity: label, scale: labelScale }}
              >
                Read the story <ArrowRight size={16} strokeWidth={2.5} />
              </motion.span>
            </motion.span>
          </div>
        </div>
      </motion.div>
    </div>
  );
});
