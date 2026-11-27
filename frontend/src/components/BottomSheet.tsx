/**
 * Non-modal bottom sheet for phones (DDR-006). Three snap points (peek / half / full).
 * Drag the handle OR use the Expand / Collapse buttons (WCAG 2.5.7 single-pointer alternative).
 * The sheet body scrolls natively (data-lenis-prevent). Sets --sp-sticky-bottom so focused
 * elements behind it scroll clear (WCAG 2.4.11).
 */
import { animate, motion, useDragControls, useMotionValue, useReducedMotion, type PanInfo } from "motion/react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { spring } from "../design/motion";

export type Snap = "peek" | "half" | "full";
const ORDER: Snap[] = ["peek", "half", "full"];

export function BottomSheet({
  title,
  summary,
  children,
  initial = "half",
  peekHeight = 132,
  className = "",
}: {
  title: string;
  summary?: ReactNode;
  children: ReactNode;
  initial?: Snap;
  peekHeight?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [snap, setSnap] = useState<Snap>(initial);
  const [h, setH] = useState(800);
  const ref = useRef<HTMLDivElement>(null);
  const y = useMotionValue(0);
  const titleId = useId();
  const controls = useDragControls();

  useLayoutEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    const ro = new ResizeObserver(() => setH(parent.clientHeight));
    ro.observe(parent);
    return () => ro.disconnect();
  }, []);

  const offsets: Record<Snap, number> = { full: Math.round(h * 0.08), half: Math.round(h * 0.5), peek: h - peekHeight };

  useEffect(() => {
    const target = offsets[snap];
    if (reduce) y.set(target);
    else {
      const c = animate(y, target, spring.sheet);
      return () => c.stop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap, h, reduce]);

  useEffect(() => {
    document.documentElement.style.setProperty("--sp-sticky-bottom", `${h - offsets[snap]}px`);
    return () => document.documentElement.style.setProperty("--sp-sticky-bottom", "0px");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap, h]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const projected = y.get() + info.velocity.y * 0.2;
    const nearest = ORDER.reduce((best, s) => (Math.abs(offsets[s] - projected) < Math.abs(offsets[best] - projected) ? s : best), snap);
    setSnap(nearest);
    if (nearest === snap) animate(y, offsets[snap], spring.sheet);
  };

  const idx = ORDER.indexOf(snap);
  return (
    <motion.section
      ref={ref}
      aria-labelledby={titleId}
      className={`absolute inset-x-0 top-0 z-[500] flex flex-col rounded-t-3xl bg-surface shadow-[0_-12px_40px_rgb(0_0_0/0.18)] ${className}`}
      style={{ y, height: h }}
      drag="y"
      dragListener={false}
      dragControls={controls}
      dragConstraints={{ top: offsets.full, bottom: offsets.peek }}
      dragElastic={0.08}
      dragMomentum={false}
      onDragEnd={onDragEnd}
    >
      <div
        className="flex shrink-0 cursor-grab touch-none flex-col items-center px-4 pt-2 active:cursor-grabbing"
        onPointerDown={(e) => {
          if (!(e.target as HTMLElement).closest("button")) controls.start(e);
        }}
      >
        <span aria-hidden="true" className="mb-1 h-1.5 w-12 rounded-full bg-line-strong" />
        <div className="flex w-full items-center gap-2">
          <h2 id={titleId} className="min-w-0 flex-1 truncate text-lg font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => setSnap(ORDER[Math.max(0, idx - 1)]!)}
            disabled={idx === 0}
            aria-label="Collapse list"
            className="grid size-11 place-items-center rounded-full border border-line-strong bg-surface disabled:opacity-40"
          >
            <ChevronDown aria-hidden="true" size={20} />
          </button>
          <button
            type="button"
            onClick={() => setSnap(ORDER[Math.min(2, idx + 1)]!)}
            disabled={idx === 2}
            aria-label="Expand list"
            className="grid size-11 place-items-center rounded-full border border-line-strong bg-surface disabled:opacity-40"
          >
            <ChevronUp aria-hidden="true" size={20} />
          </button>
        </div>
        {summary && <div className="w-full pb-2 text-sm text-muted">{summary}</div>}
      </div>
      <div
        data-lenis-prevent
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8"
        style={{ maxHeight: h - offsets[snap] - 72 }}
      >
        {children}
      </div>
    </motion.section>
  );
}
