/** 
 * E01 Probe Check: preloader. A probe-thermometer dial (46-bar arc + digital °F readout) climbs to
 * 165 °F, settles back to the 41 °F cold-holding mark, then lifts away while four full-height
 * columns slide up in random order and uncover the page (S-2K gauge-cluster loader, REF-E01).
 *
 * Timing: the hand-off is the reference's authored tween (CustomEase "M0,0 C0.7,0.024 0.199,0.976
 * 1,1", 1.19 s, 70 ms random stagger, gauge -70vh, columns -100vh). The reference's 3.6 s pre-roll
 * (fade 0.5 s, climb ≈ 1.6 s power4.inOut, hold ≈ 0.2 s, drop ≈ 0.45 s) is compressed ×0.45 so the
 * whole overlay is gone at 2.48 s (cap 2.5 s). Overlay is aria-hidden; the page stays in the DOM
 * underneath; any key, click, wheel or touch jumps to the hand-off. Skipped under reduced motion.
 */
import { CustomEase } from "gsap/CustomEase";
import { useRef, useState } from "react";
import { contrast } from "../../../design/color";
import { STATS } from "../../kit/copy";
import { useFx } from "../../kit/env";
import { gsap, useGSAP } from "../../kit/gsap";
import { litAmount, PEAK_F, REST_F, scaleTicks, SEGMENTS, segmentPaths, VIEW, ZONE_FROM } from "./gauge";

gsap.registerPlugin(CustomEase);
/** Authored exit curve of the reference (GSAP tween list), fitted cubic-bezier(0.704,0.017,0.202,0.974). */
const EXIT = CustomEase.create("e01-exit", "M0,0 C0.7,0.024 0.199,0.976 1,1");

/** Seconds from mount (see header for the compression). */
const T = {
  fade: 0.3, // gauge opacity 0→1, power3.inOut (ref 0.5 s)
  riseAt: 0.06,
  rise: 0.68, // 0→165 °F, power4.inOut (ref ≈ 1.6 s)
  dropAt: 0.82, // hold 80 ms at the peak (ref ≈ 200 ms)
  drop: 0.26, // 165→41 °F, power4.inOut (ref ≈ 0.45 s)
  exitAt: 1.08,
  exit: 1.19, // ref 1.19 s (fitted 1.19–1.20 s, t50 ≈ 560 ms)
  stagger: 0.067, // ref t50 gaps 66 ms (desktop) / 67 ms (mobile); onset fit 69.5 ± 11 ms; random order
};

const PATHS = segmentPaths();
const SCALE = scaleTicks();
const COLS = [0, 1, 2, 3];

export default function ProbeCheckPreloader() {
  const { reducedMotion, tokens, settings } = useFx();
  const [done, setDone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  /**
   * The reference is a dark instrument panel over a bright page. Light themes: ink columns
   * (bg-primary) over the light page. Dark themes: a raised dark ground (surface-2) with a strong
   * bottom edge on every column, so the four staggered edges read as they rise off the dark page.
   */
  const dark = settings.theme === "dark";
  const ground = dark ? tokens.surface2 : tokens.primary;
  const fg = dark ? tokens.text : tokens.onPrimary;
  /** Lit bars use the accent when it reads on the ground (≥ 3:1, e.g. A1's orange), else the ink. */
  const lit = contrast(tokens.accent, ground) >= 3 ? tokens.accent : fg;

  useGSAP(
    () => {
      const el = root.current;
      if (reducedMotion || !el) return;
      const cols = el.querySelectorAll<HTMLElement>("[data-e01-col]");
      const gauge = el.querySelector<HTMLElement>("[data-e01-gauge]");
      const bars = el.querySelectorAll<SVGPathElement>("[data-e01-lit]");
      const readout = el.querySelector<SVGTSpanElement>("[data-e01-readout]");
      const state = { t: 0 };
      const render = () => {
        if (readout) readout.textContent = String(Math.round(state.t));
        bars.forEach((p, i) => (p.style.opacity = i >= ZONE_FROM ? "1" : litAmount(i, state.t).toFixed(3)));
      };
      render();

      const tl = gsap.timeline({
        onComplete: () => {
          window.dispatchEvent(new CustomEvent("sp:preloader-done"));
          setDone(true);
        },
      });
      tl.to(gauge, { opacity: 1, duration: T.fade, ease: "power3.inOut" }, 0)
        .to(state, { t: PEAK_F, duration: T.rise, ease: "power4.inOut", onUpdate: render }, T.riseAt)
        .to(state, { t: REST_F, duration: T.drop, ease: "power4.inOut", onUpdate: render }, T.dropAt)
        .addLabel("exit", T.exitAt)
        .call(() => window.dispatchEvent(new CustomEvent("sp:preloader-exit")), [], "exit")
        .to(gauge, { y: () => -0.7 * window.innerHeight, duration: T.exit, ease: EXIT }, "exit")
        .to(cols, { yPercent: -100, duration: T.exit, ease: EXIT, stagger: { each: T.stagger, from: "random" } }, "exit");

      // Never hold anyone up: the first key, click, wheel or touch jumps to the hand-off, twice as fast.
      const skip = () => {
        if (tl.time() < T.exitAt) tl.seek("exit");
        tl.timeScale(2);
      };
      const evs = ["keydown", "pointerdown", "wheel", "touchstart"] as const;
      evs.forEach((e) => window.addEventListener(e, skip, { passive: true, once: true }));
      return () => evs.forEach((e) => window.removeEventListener(e, skip));
    },
    { scope: root, dependencies: [reducedMotion], revertOnUpdate: true },
  );

  if (reducedMotion || done) return null;

  return (
    <div ref={root} aria-hidden="true" data-e01-root className="fixed inset-0 z-[950] overflow-hidden">
      <div className="absolute inset-0 grid grid-cols-4">
        {COLS.map((i) => (
          <div
            key={i}
            data-e01-col
            className={`relative h-full will-change-transform ${dark ? "border-b border-line-strong bg-surface-2 text-ink" : "bg-primary text-on-primary"}`}
          >
            {i < 3 && <span className="absolute inset-y-0 right-0 w-px bg-current opacity-10" />}
            {i === 0 && <span className="absolute left-5 top-5 font-mono text-xs uppercase tracking-[0.08em] md:left-12 md:top-8">SafePlate</span>}
            {i === 3 && <span className="absolute bottom-5 right-5 font-mono text-xs uppercase tracking-[0.08em] md:bottom-8 md:right-12">°F</span>}
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div data-e01-gauge className={`flex w-[clamp(13.5rem,23vw,22rem)] flex-col items-center will-change-transform ${dark ? "text-ink" : "text-on-primary"}`} style={{ opacity: 0 }}>
          <svg viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} className="block w-full overflow-visible">
            <g fill="currentColor" opacity={0.2}>
              {PATHS.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
            <g fill={lit}>
              {PATHS.map((d, i) => (
                <path key={i} d={d} data-e01-lit style={{ opacity: i >= ZONE_FROM ? 1 : 0 }} />
              ))}
            </g>
            <g stroke="currentColor" strokeLinecap="round">
              {SCALE.ticks.map((t, i) => (
                <path key={i} d={t.d} strokeWidth={t.major ? 1.4 : 0.8} opacity={t.major ? 0.9 : 0.5} />
              ))}
              <path d={SCALE.zone} fill="none" strokeWidth={2.2} strokeDasharray="1.5 2.5" opacity={0.75} />
            </g>
            <g className="font-mono" fill="currentColor" fontSize={8.5} textAnchor="middle" dominantBaseline="middle" opacity={0.85}>
              {SCALE.labels.map((l) => (
                <text key={l.t} x={l.x} y={l.y}>
                  {l.t}
                </text>
              ))}
            </g>
            <text x={VIEW.cx - 4} y={VIEW.cy - 2} className="font-mono" fill="currentColor" textAnchor="middle" style={{ fontVariantNumeric: "tabular-nums" }}>
              <tspan data-e01-readout fontSize={36} fontWeight={500} letterSpacing={-1}>
                0
              </tspan>
              <tspan dx={4} dy={-18} fontSize={9} letterSpacing={0.6}>
                °F
              </tspan>
            </text>
          </svg>
          <p className="mt-3 font-mono text-xs uppercase tracking-[0.08em]">
            Reading {STATS.inspectionsLastYear.toLocaleString("en-US")} inspections
          </p>
        </div>
      </div>
    </div>
  );
}
