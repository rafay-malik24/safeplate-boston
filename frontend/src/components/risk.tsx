/**
 * Risk-score visualizations (DDR-007). The score is SafePlate's own estimate (v_risk_score),
 * always labeled as such, with the actual number in text for screen readers (WCAG 1.1.1).
 * Graphic parts that carry meaning use --sp-primary (≥ 3:1 on bg/surface in every palette).
 */
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef } from "react";
import { duration, ease } from "../design/motion";
import { RISK_BAND_LABEL, riskBand } from "../lib/format";

export function riskSentence(score: number | null): string {
  if (score == null) return "SafePlate risk estimate: not enough recent inspections to score.";
  return `SafePlate risk estimate: ${score} out of 100, ${RISK_BAND_LABEL[riskBand(score)].toLowerCase()}. Lower is better. Based on violation severity, recency, and repeat failures over the last 24 months.`;
}

function useProgress(score: number) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  const mv = useMotionValue(reduce ? score : 0);
  useEffect(() => {
    if (!inView) return;
    if (reduce) return void mv.set(score);
    const c = animate(mv, score, { duration: 1.2, ease: ease.outExpo, delay: 0.15 });
    return () => c.stop();
  }, [inView, reduce, score, mv]);
  return { ref, mv };
}

/** A: semicircle gauge with band ticks and a counting numeral. */
export function RiskGauge({ score, className = "" }: { score: number; className?: string }) {
  const { ref, mv } = useProgress(score);
  const R = 80;
  const len = Math.PI * R;
  const dash = useTransform(mv, (v) => `${(v / 100) * len} ${len}`);
  const label = useTransform(mv, (v) => String(Math.round(v)));
  return (
    <div ref={ref} className={`relative w-full max-w-[260px] ${className}`}>
      <p className="sr-only">{riskSentence(score)}</p>
      <svg viewBox="0 0 200 116" aria-hidden="true" className="w-full overflow-visible">
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--sp-surface2)" strokeWidth="16" strokeLinecap="round" />
        <motion.path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--sp-primary)" strokeWidth="16" strokeLinecap="round" style={{ strokeDasharray: dash }} />
        {[25, 50, 75].map((t) => {
          const a = Math.PI * (1 - t / 100);
          return <line key={t} x1={100 + 62 * Math.cos(a)} y1={100 - 62 * Math.sin(a)} x2={100 + 70 * Math.cos(a)} y2={100 - 70 * Math.sin(a)} stroke="var(--sp-borderStrong)" strokeWidth="2" />;
        })}
      </svg>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 flex flex-col items-center">
        <motion.span className="font-display text-5xl leading-none tabular" style={{ fontWeight: "var(--sp-display-weight)" }}>{label}</motion.span>
        <span className="mt-1 text-sm font-semibold">{RISK_BAND_LABEL[riskBand(score)]} risk</span>
      </div>
    </div>
  );
}

/** B: horizontal ruler with labeled bands and a sliding marker. */
export function RiskRuler({ score, className = "" }: { score: number; className?: string }) {
  const { ref, mv } = useProgress(score);
  const x = useTransform(mv, (v) => `${v}%`);
  const bands = [
    { from: 0, to: 25, label: "Low" },
    { from: 25, to: 50, label: "Moderate" },
    { from: 50, to: 75, label: "Elevated" },
    { from: 75, to: 100, label: "High" },
  ];
  return (
    <div ref={ref} className={`w-full ${className}`}>
      <p className="sr-only">{riskSentence(score)}</p>
      <div aria-hidden="true">
        <div className="relative h-14">
          <motion.div className="absolute top-0 -translate-x-1/2" style={{ left: x }}>
            <div className="rounded-md bg-primary px-2 py-0.5 text-sm font-bold text-on-primary tabular">{score}</div>
            <div className="mx-auto h-0 w-0 border-x-[7px] border-t-[8px] border-x-transparent border-t-primary" />
          </motion.div>
        </div>
        <div className="flex h-3 overflow-hidden rounded-full">
          {bands.map((b, i) => (
            <div key={b.label} className="h-full flex-1 border-r-2 border-bg last:border-r-0" style={{ background: `color-mix(in oklab, var(--sp-primary) ${18 + i * 22}%, var(--sp-surface2))` }} />
          ))}
        </div>
        <div className="mt-2 grid grid-cols-4 text-xs text-muted">
          {bands.map((b) => (
            <span key={b.label} className={riskBand(score) === b.label.toLowerCase() ? "font-bold text-ink" : ""}>{b.label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** C: full ring with a big numeral; ring draws on when in view. */
export function RiskRing({ score, size = 168, className = "" }: { score: number; size?: number; className?: string }) {
  const { ref, mv } = useProgress(score);
  const R = 42;
  const C = 2 * Math.PI * R;
  const offset = useTransform(mv, (v) => C * (1 - v / 100));
  const label = useTransform(mv, (v) => String(Math.round(v)));
  return (
    <div ref={ref} className={`relative shrink-0 ${className}`} style={{ width: size, height: size }}>
      <p className="sr-only">{riskSentence(score)}</p>
      <svg viewBox="0 0 100 100" aria-hidden="true" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={R} fill="none" stroke="var(--sp-surface2)" strokeWidth="9" />
        <motion.circle cx="50" cy="50" r={R} fill="none" stroke="var(--sp-primary)" strokeWidth="9" strokeLinecap="round" strokeDasharray={C} style={{ strokeDashoffset: offset }} />
      </svg>
      <div aria-hidden="true" className="absolute inset-0 grid place-items-center text-center">
        <div>
          <motion.span className="block font-display text-5xl leading-none tabular" style={{ fontWeight: "var(--sp-display-weight)" }}>{label}</motion.span>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">of 100</span>
        </div>
      </div>
    </div>
  );
}

export function RiskFootnote({ className = "" }: { className?: string }) {
  return (
    <details className={`text-sm ${className}`}>
      <summary className="cursor-pointer rounded font-semibold underline underline-offset-4">How we calculate this</summary>
      <p className="mt-2 max-w-prose text-muted">
        SafePlate's own estimate, not an official city rating. It adds up violations from the last 24 months, weighted by severity
        (critical counts most), fading older inspections, and adding weight for repeat failures. Lower is better.
      </p>
    </details>
  );
}
