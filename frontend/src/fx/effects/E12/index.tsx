/** (ribbon)
 * E12 Ribbon: section. One giant line, "Every kitchen in Boston, inspected —", runs across the
 * bottom of a full-viewport composition and turns around with your scroll: scroll down and it runs
 * left, scroll up and it eases to a stop and runs right (dennissnellenberg.com hero name, REF-E12).
 *
 * Measured and matched: linear loop at 116 px/s at 1440 (75 px/s at 390), scaled with the viewport;
 * on a scroll-direction change the loop's time scale is tweened to ±1 over 0.5 s with GSAP's default
 * power1.out (fitted from the reference's per-frame velocity: -116 → +116 px/s in ≈ 500 ms,
 * monotonic, no overshoot). Speed never follows scroll velocity; no skew (none was measured).
 *
 * Ours: the line crosses an ink-dipped photo and inverts color where it passes over it (a second,
 * clipped copy of the same track). Pause button, pause on hover of the line and on focus within,
 * screen readers get the h2 once (every visual copy is aria-hidden), static wrapped text under
 * reduced motion.
 */
import { MapPin } from "lucide-react";
import { useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from "react";
import { CTA, STATS } from "../../kit/copy";
import { useFx } from "../../kit/env";
import { gsap, ScrollTrigger, useGSAP } from "../../kit/gsap";
import { PauseButton, usePausable } from "../../kit/PauseButton";
import { Photo } from "../../kit/Photo";
import { useSlot } from "../../kit/slot";

const LINE = "Every kitchen in Boston, inspected";
/** Measured loop speed: px/s per px of viewport width (116 px/s at 1440, 75 px/s at 390). */
const SPEED = { desktop: 116 / 1440, mobile: 75 / 390 };
/** Direction flip: timeScale → ±1, 0.5 s, GSAP default ease (power1.out), as on the reference. */
const FLIP = { duration: 0.5, ease: "power1.out" };
const COPIES = 3;
const LEDGER = [
  { label: "Kitchens on file", value: STATS.establishments.toLocaleString("en-US") },
  { label: "Inspections, 12 months", value: STATS.inspectionsLastYear.toLocaleString("en-US") },
  { label: "Neighborhoods", value: String(STATS.neighborhoods) },
];

/** Ribbon band position: the reference line sits at 70–94 % of the hero height. */
const BAND = "absolute inset-x-0 bottom-[30svh] md:bottom-[5svh]";
const TYPE = "fx-display whitespace-nowrap text-[clamp(5rem,30vw,9rem)] leading-[1.08] md:text-[clamp(6rem,13.5vw,16rem)]";
const STATIC_TYPE = "fx-display text-[clamp(3rem,13vw,4.5rem)] leading-[0.95] md:text-[clamp(4rem,8.5vw,9.5rem)]";

function Track({ trackRef, still }: { trackRef?: RefObject<HTMLDivElement | null>; still: boolean }) {
  if (still)
    return (
      <p className={`${STATIC_TYPE} max-w-[14ch] px-5 md:px-12`}>
        {LINE}
      </p>
    );
  return (
    <div ref={trackRef} data-e12-track className="flex w-max will-change-transform">
      {Array.from({ length: COPIES }, (_, i) => (
        <span key={i} data-e12-copy className={`${TYPE} pr-[0.28em]`}>
          {LINE} —
        </span>
      ))}
    </div>
  );
}

export default function RibbonMarquee() {
  const { reducedMotion, canHover, go } = useFx();
  const { H } = useSlot();
  const headingId = useId();
  const { paused, toggle } = usePausable();
  const [hover, setHover] = useState(false);
  const [focusHold, setFocusHold] = useState(false);
  const section = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const layerA = useRef<HTMLDivElement>(null);
  const layerB = useRef<HTMLDivElement>(null);
  const trackA = useRef<HTMLDivElement>(null);
  const trackB = useRef<HTMLDivElement>(null);
  const [clip, setClip] = useState<string>("inset(100%)");
  /** Shared motion state; `run` eases to 0 for pause/hover/focus, `dir` is the flipping time scale. */
  const motion = useRef({ x: 0, dir: 1, run: 1, w: 0, v: 0, live: false });

  // The inverted copy is clipped to the photo frame, corner radii included.
  useEffect(() => {
    const s = section.current, f = frame.current, b = layerB.current;
    if (!s || !f || !b) return;
    const measure = () => {
      const fr = f.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      const r = parseFloat(getComputedStyle(f).borderTopLeftRadius) || 0;
      const top = fr.top - br.top, bottom = br.bottom - fr.bottom;
      const rt = top >= 0 ? r : 0, rb = bottom >= 0 ? r : 0;
      setClip(`inset(${Math.max(0, top)}px ${Math.max(0, br.right - fr.right)}px ${Math.max(0, bottom)}px ${Math.max(0, fr.left - br.left)}px round ${rt}px ${rt}px ${rb}px ${rb}px)`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(s);
    ro.observe(b);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, [reducedMotion]);

  useGSAP(
    () => {
      if (reducedMotion) return;
      const m = motion.current;
      const a = trackA.current, b = trackB.current;
      if (!a || !b) return;
      const setA = gsap.quickSetter(a, "x", "px");
      const setB = gsap.quickSetter(b, "x", "px");
      const measure = () => {
        const copy = a.querySelector<HTMLElement>("[data-e12-copy]");
        m.w = copy?.offsetWidth ?? 0;
        const vw = window.innerWidth;
        m.v = (vw < 768 ? SPEED.mobile : SPEED.desktop) * vw;
      };
      measure();
      const tick = (_t: number, dtMs: number) => {
        if (!m.live || !m.w) return;
        m.x = gsap.utils.wrap(-m.w, 0, m.x - m.dir * m.run * m.v * (dtMs / 1000));
        setA(m.x);
        setB(m.x);
      };
      gsap.ticker.add(tick);
      let last = 1;
      const st = ScrollTrigger.create({
        trigger: section.current,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => (m.live = self.isActive),
        onUpdate: (self) => {
          if (self.direction === last) return;
          last = self.direction;
          gsap.to(m, { dir: self.direction, ...FLIP, overwrite: "auto" });
        },
        onRefresh: (self) => {
          measure();
          m.live = self.isActive;
        },
      });
      m.live = st.isActive;
      document.fonts?.ready.then(measure).catch(() => {});
      return () => gsap.ticker.remove(tick);
    },
    { scope: section, dependencies: [reducedMotion], revertOnUpdate: true },
  );

  // Pause button, hover on the line, or keyboard focus inside: ease the loop to a stop (and back).
  const held = paused || hover || focusHold;
  useEffect(() => {
    if (reducedMotion) return;
    const tw = gsap.to(motion.current, { run: held ? 0 : 1, ...FLIP, overwrite: "auto" });
    return () => {
      tw.kill();
    };
  }, [held, reducedMotion]);

  const still = reducedMotion;
  const clipStyle: CSSProperties = { clipPath: clip, WebkitClipPath: clip };

  return (
    <section
      ref={section}
      aria-labelledby={headingId}
      data-e12-root
      className="relative isolate min-h-[max(100svh,40rem)] overflow-hidden bg-bg text-ink"
      onFocus={(e) => setFocusHold(!(e.target as HTMLElement).closest("[data-e12-pause]"))}
      onBlur={(e) => {
        if (!section.current?.contains(e.relatedTarget as Node | null)) setFocusHold(false);
      }}
    >
      <H id={headingId} className="sr-only">
        {LINE}
      </H>

      {/* Line, ink: sits under the photo frame. */}
      <div ref={layerA} aria-hidden="true" className={`${BAND} z-0`}>
        <Track trackRef={trackA} still={still} />
      </div>

      {/* Ink-dipped photo: grayscale luminosity over the ink color keeps the inverted line ≥ 3:1. */}
      <div
        ref={frame}
        className="absolute inset-x-5 bottom-[25svh] top-[13svh] z-10 isolate overflow-hidden rounded-[clamp(12px,1.4vw,22px)] bg-primary md:inset-x-auto md:bottom-[9svh] md:left-[40%] md:top-[13svh] md:w-[clamp(17rem,31vw,32rem)]"
      >
        <Photo
          id="ladles-steel-rack"
          decorative
          sizes="(max-width: 767px) 90vw, 31vw"
          className="block h-full w-full"
          imgClassName="h-full w-full object-cover"
          imgStyle={{ filter: "grayscale(1) contrast(1.08)", mixBlendMode: "luminosity", opacity: 0.5 }}
        />
      </div>

      {/* Same line, inverted, clipped to the frame. */}
      <div ref={layerB} aria-hidden="true" className={`${BAND} z-20 text-bg`} style={clipStyle}>
        <Track trackRef={trackB} still={still} />
      </div>

      {/* Hover target for the line (pause while the pointer rests on it). */}
      {!still && canHover && (
        <div aria-hidden="true" className={`${BAND} z-30 h-[1.08em] ${TYPE.replace("whitespace-nowrap ", "")}`} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} />
      )}

      {/* Chrome around the line. */}
      <div className="relative z-40 flex items-start justify-between gap-4 px-5 pt-5 md:px-12 md:pt-8">
        <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted">
          Citywide · {STATS.inspectionsLastYear.toLocaleString("en-US")} inspections
        </p>
        {!still && (
          <span data-e12-pause className="shrink-0">
            <PauseButton paused={paused} onToggle={toggle} label="marquee" className="whitespace-nowrap" />
          </span>
        )}
      </div>

      {/* The record behind the line (mock counts until Phase 3). */}
      <dl className="absolute left-12 top-[22%] z-40 hidden w-[min(19rem,24vw)] border-b border-line md:block">
        {LEDGER.map((row) => (
          <div key={row.label} className="grid grid-cols-[1fr_auto] items-baseline gap-4 border-t border-line py-4">
            <dt className="font-mono text-xs uppercase tracking-[0.08em] text-muted">{row.label}</dt>
            <dd className="fx-display tabular text-[clamp(1.75rem,3vw,2.75rem)]">{row.value}</dd>
          </div>
        ))}
      </dl>

      <div className="absolute inset-x-5 bottom-6 z-40 md:inset-x-auto md:bottom-auto md:right-12 md:top-[24%] md:w-[min(20rem,22vw)]">
        <p className="max-w-[22ch] text-xl leading-snug md:text-[clamp(1.25rem,1.7vw,1.6rem)]">
          City inspection records, read in plain language.
        </p>
        <button
          type="button"
          onClick={() => go("F1")}
          className="mt-5 inline-flex h-12 items-center gap-2 rounded-full border border-line-strong px-5 font-semibold text-ink md:mt-8"
        >
          <MapPin aria-hidden="true" size={18} />
          {CTA.locate}
        </button>
      </div>
    </section>
  );
}
