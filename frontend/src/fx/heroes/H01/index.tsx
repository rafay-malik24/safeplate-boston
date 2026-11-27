/**
 * H01 Lazy Susan (REF-K1, GoFundMe "The Kind 50" hero by Study Hall). A ring of 16 keystone photo
 * cards turns slowly through the giant SafePlate wordmark: the left half passes in front of the
 * letters, the right half behind them. The ring plane leans toward a smoothed cursor and the card
 * under it lifts outward; on scroll the ring lets go of the page, sinks and shrinks into a dock at
 * the bottom of the viewport while the hero scrolls away.
 *
 * Built as three layers in one stacking context: ground → bridge copy → back ring (+ fade band) →
 * hero copy (h1) → front ring clipped to the left half. Both rings get identical transforms every
 * frame from one gsap.ticker callback; every measured constant lives in ./ring.ts.
 */
import { ClipboardCheck, LocateFixed, Soup, Sparkles, Thermometer } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { TOKENS_EVENT } from "../../../design/applyTokens";
import { CTA, HEADLINES, STATS } from "../../kit/copy";
import { useFx } from "../../kit/env";
import { gsap, ScrollTrigger, useGSAP } from "../../kit/gsap";
import { PauseButton, usePausable } from "../../kit/PauseButton";
import { Photo } from "../../kit/Photo";
import { useSlot } from "../../kit/slot";
import {
  CARD_H, CARD_W, CARDS, COUNT, DOCK_BELOW, HALF_ANGLE, HOVER_SPEED, KEYSTONE, LEAN_TAU, LEAN_X, LEAN_Y, LIFT, LIFT_SCALE,
  LIFT_TAU, RAMP_TAU, RECOVER_TAU, SLOW_TAU, SPIN, SPIN_PER_VH, SPIN_START, STEP, clamp, layoutFor, smoothstep, type Card,
} from "./ring";

const FACTS: [string, string][] = [
  [STATS.establishments.toLocaleString("en-US"), "Licensed kitchens"],
  [STATS.inspectionsLastYear.toLocaleString("en-US"), "Inspections last year"],
  [String(STATS.neighborhoods), "Neighborhoods"],
];

const ICONS = { clipboard: ClipboardCheck, soup: Soup, thermometer: Thermometer } as const;
const TONES = { accent: "bg-accent text-on-accent", primary: "bg-primary text-on-primary", ground: "bg-bg text-accent-text" } as const;

function Tile({ card }: { card: Extract<Card, { kind: "tile" }> }) {
  const Icon = ICONS[card.icon];
  return (
    <div className={`relative grid h-full w-full place-items-center ${TONES[card.tone]}`}>
      <Icon aria-hidden="true" strokeWidth={1.6} className="h-[46%] w-[46%]" />
      <Sparkles aria-hidden="true" strokeWidth={1.8} className="absolute right-[17%] top-[16%] h-[17%] w-[17%] opacity-80" />
    </div>
  );
}

/** One copy of the ring. The back copy casts the card shadows; the front copy (left half) does not, so they never double up. */
function Ring({ shadow }: { shadow: boolean }) {
  return (
    <div data-ring className="absolute left-0 top-0 h-0 w-0" style={{ perspective: "1121px", perspectiveOrigin: "0 0", willChange: "transform" }}>
      {CARDS.map((card, i) => (
        <div
          key={i}
          data-card
          className="absolute"
          style={{
            width: "var(--h01-cw, 0px)",
            height: "var(--h01-ch, 0px)",
            left: "calc(var(--h01-cw, 0px) / -2)",
            top: "calc(var(--h01-ch, 0px) / -2)",
            filter: shadow ? "drop-shadow(0 12px 24px rgb(0 0 0 / 0.4))" : undefined,
            willChange: "transform",
          }}
        >
          <div data-lift className="h-full w-full" style={{ clipPath: KEYSTONE }}>
            {card.kind === "photo" ? (
              <Photo id={card.id} decorative priority sizes="(max-width: 767px) 24vw, 180px" className="block h-full w-full" imgClassName="block h-full w-full object-cover" />
            ) : (
              <Tile card={card} />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Fits the wordmark: one line across ~90 % of the width on desktop, two stacked lines inside the ring on phones. */
function useFitTitle(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    let raf = 0;
    const fit = () => {
      const lines = [...el.querySelectorAll<HTMLElement>("[data-line]")];
      el.style.setProperty("--h01-fs", "100px");
      const widths = lines.map((l) => l.getBoundingClientRect().width);
      const vw = box.clientWidth;
      const vh = window.innerHeight;
      const mobile = vw < 768;
      const w = mobile ? Math.max(...widths) : widths.reduce((a, b) => a + b, 0);
      if (!w) return;
      const fs = Math.min((100 * (mobile ? 0.62 : 0.9) * vw) / w, mobile ? 0.42 * vw : 0.36 * vh);
      el.style.setProperty("--h01-fs", `${fs.toFixed(2)}px`);
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fit);
    };
    fit();
    const ro = new ResizeObserver(schedule);
    ro.observe(box);
    const fonts = document.fonts;
    fonts?.addEventListener?.("loadingdone", schedule);
    void fonts?.ready.then(schedule);
    document.documentElement.addEventListener(TOKENS_EVENT, schedule);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      fonts?.removeEventListener?.("loadingdone", schedule);
      document.documentElement.removeEventListener(TOKENS_EVENT, schedule);
    };
  }, [ref]);
}

export default function H01() {
  const { reducedMotion, canHover, go } = useFx();
  const { H } = useSlot();
  const { paused, toggle } = usePausable();
  const root = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useFitTitle(title);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;
      const layers = [...section.querySelectorAll<HTMLElement>("[data-layer]")];
      const rings = [...section.querySelectorAll<HTMLElement>("[data-ring]")];
      const cards = rings.map((r) => [...r.querySelectorAll<HTMLElement>("[data-card]")]);
      const lifts = rings.map((r) => [...r.querySelectorAll<HTMLElement>("[data-lift]")]);
      const band = section.querySelector<HTMLElement>("[data-band]");
      const layer = layers[0];
      if (!layer || rings.length !== 2) return;

      const st = {
        vw: 1, vh: 1, L: layoutFor(1, 1), top: 0, h: 0,
        spin: 0, speed: 0, ramp: true, hold: Math.max(0, SPIN_START - performance.now()) / 1000,
        lx: 0, ly: 0, cx: 0, cy: 0, inside: false, hovered: -1,
        lift: new Array<number>(COUNT).fill(0),
        visible: true,
      };

      const place = (cx: number, cy: number, k: number, theta: number, lx: number, ly: number) => {
        const ring = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0) scale(${k.toFixed(4)})`;
        rings[0]!.style.transform = ring;
        rings[1]!.style.transform = ring;
        const lean = lx || ly ? `rotateX(${lx.toFixed(3)}deg) rotateY(${ly.toFixed(3)}deg) ` : "";
        const r0 = st.L.r0.toFixed(2);
        for (let i = 0; i < COUNT; i++) {
          const t = `${lean}rotate(${(theta + i * STEP).toFixed(3)}deg) translate3d(0, -${r0}px, 0)`;
          cards[0]![i]!.style.transform = t;
          cards[1]![i]!.style.transform = t;
        }
      };

      const measure = () => {
        st.vw = layer.clientWidth || window.innerWidth;
        st.vh = layer.clientHeight || window.innerHeight;
        st.L = layoutFor(st.vw, st.vh);
        st.top = section.getBoundingClientRect().top + window.scrollY;
        st.h = section.offsetHeight;
        for (const r of rings) {
          r.style.setProperty("--h01-cw", `${(CARD_W * st.L.r0).toFixed(2)}px`);
          r.style.setProperty("--h01-ch", `${(CARD_H * st.L.r0).toFixed(2)}px`);
          r.style.perspective = `${st.L.perspective}px`;
        }
        if (reducedMotion) place(st.vw / 2, st.L.cy * st.vh, 1, 0, 0, 0);
      };
      measure();

      if (reducedMotion) {
        const trig = ScrollTrigger.create({ trigger: section, start: "top top", end: "bottom bottom", onRefresh: measure });
        return () => trig.kill();
      }

      const trig = ScrollTrigger.create({ trigger: section, start: "top top", end: "bottom bottom", onRefresh: measure });

      // With a preloader on screen, the idle spin waits for it to start leaving (3 s safety timeout).
      let preTimer = 0;
      const preGo = () => {
        st.hold = 0;
        window.clearTimeout(preTimer);
        window.removeEventListener("sp:preloader-exit", preGo);
      };
      if (document.documentElement.dataset.preloader === "on") {
        st.hold = Infinity;
        preTimer = window.setTimeout(preGo, 3000);
        window.addEventListener("sp:preloader-exit", preGo);
      }

      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        st.inside = true;
        st.cx = e.clientX;
        st.cy = e.clientY;
      };
      const onLeave = () => {
        st.inside = false;
      };
      if (canHover) {
        section.addEventListener("pointermove", onMove, { passive: true });
        section.addEventListener("pointerleave", onLeave);
      }
      const io = new IntersectionObserver(([e]) => (st.visible = !!e?.isIntersecting), { rootMargin: "120px" });
      io.observe(section);

      const tick = (_time: number, dtMs: number) => {
        if (!st.visible) return;
        const dt = Math.min(dtMs, 100) / 1000;
        const { vw, vh, L } = st;
        const raw = window.scrollY - st.top;
        const s = clamp(raw, 0, st.h);
        const v = s / vh;
        const stickyEnd = Math.max(0, st.h - vh);
        // Phase A follows the page; one smoothstep progress m blends centre + radius to the dock.
        const m = smoothstep(L.dock[0], L.dock[1], v);
        const exitLen = 0.35 * vh;
        const ex = clamp((s - (stickyEnd - exitLen)) / exitLen, 0, 1);
        const cx = vw / 2;
        const cy = (L.cy * vh - s) * (1 - m) + (vh + DOCK_BELOW) * m + ex * ex * (L.rd * (1 + CARD_H) + 40);
        const R = L.r0 + (L.rd - L.r0) * m;

        // Idle spin: starts ~1.1 s after navigation and eases in; a hovered card slows it; pause stops it.
        if (st.hold > 0) st.hold -= dt;
        else {
          const target = pausedRef.current ? 0 : st.hovered >= 0 ? HOVER_SPEED : 1;
          const tau = st.ramp ? RAMP_TAU : target < st.speed ? SLOW_TAU : RECOVER_TAU;
          st.speed += (target - st.speed) * (1 - Math.exp(-dt / tau));
          if (st.ramp && (st.speed > 0.97 || pausedRef.current)) st.ramp = false;
        }
        st.spin += SPIN * st.speed * dt;
        const theta = st.spin + SPIN_PER_VH * v;

        // Lean toward the pointer (exponential follow) and hit-test the card under it.
        let hovered = -1;
        if (canHover) {
          const layerTop = raw < 0 ? -raw : Math.min(0, stickyEnd - raw);
          const px = st.cx;
          const py = st.cy - layerTop;
          const nx = st.inside ? clamp((px - vw / 2) / (vw / 2), -1, 1) : 0;
          const ny = st.inside ? clamp((py - vh / 2) / (vh / 2), -1, 1) : 0;
          const a = 1 - Math.exp(-dt / LEAN_TAU);
          st.ly += (nx * LEAN_Y - st.ly) * a;
          st.lx += (-ny * LEAN_X - st.lx) * a;
          if (st.inside) {
            const dx = px - cx;
            const dy = py - cy;
            if (Math.abs(Math.hypot(dx, dy) - R) < (CARD_H * R) / 2) {
              const phi = (Math.atan2(dx, -dy) * 180) / Math.PI;
              const rel = (((phi - theta) % 360) + 360) % 360;
              const n = Math.round(rel / STEP);
              if (Math.abs(rel - n * STEP) < HALF_ANGLE) hovered = n % COUNT;
            }
          }
        }
        st.hovered = hovered;
        const lx = Math.abs(st.lx) < 1e-4 ? 0 : st.lx;
        const ly = Math.abs(st.ly) < 1e-4 ? 0 : st.ly;

        place(cx, cy, R / L.r0, theta, lx, ly);

        const lift = LIFT * L.r0;
        const a = 1 - Math.exp(-dt / LIFT_TAU);
        for (let i = 0; i < COUNT; i++) {
          const goal = i === hovered ? 1 : 0;
          const prev = st.lift[i]!;
          if (prev === goal) continue;
          let next = prev + (goal - prev) * a;
          if (Math.abs(goal - next) < 0.002) next = goal;
          st.lift[i] = next;
          const t = next ? `translate3d(0, ${(-next * lift).toFixed(2)}px, 0) scale(${(1 + next * LIFT_SCALE).toFixed(4)})` : "";
          const z = next > 0.01 ? "2" : "";
          for (let j = 0; j < 2; j++) {
            lifts[j]![i]!.style.transform = t;
            cards[j]![i]!.style.zIndex = z;
          }
        }

        if (band) band.style.opacity = clamp((v - L.band[0]) / (L.band[1] - L.band[0]), 0, 1).toFixed(3);
      };
      gsap.ticker.add(tick);

      return () => {
        gsap.ticker.remove(tick);
        trig.kill();
        io.disconnect();
        window.clearTimeout(preTimer);
        window.removeEventListener("sp:preloader-exit", preGo);
        section.removeEventListener("pointermove", onMove);
        section.removeEventListener("pointerleave", onLeave);
      };
    },
    { scope: root, dependencies: [reducedMotion, canHover], revertOnUpdate: true },
  );

  const layerPos = reducedMotion ? "relative" : "sticky";

  return (
    <section ref={root} aria-labelledby="h01-title" className="relative isolate overflow-x-clip bg-bg text-ink">
      {/* Hero ground with the curved bottom edge (sag ≈ 4 % of the width, as measured). */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 z-0 h-[calc(100svh+4vw)] bg-surface-2" style={{ borderRadius: "0 0 50% 50% / 0 0 4vw 4vw" }} />

      {/* Back ring + bottom fade band: behind the wordmark, above the bridge copy. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[3]">
        <div data-layer="back" className={`${layerPos} top-0 h-svh overflow-hidden`}>
          {!reducedMotion && <div
              data-band
              className="absolute inset-x-0 bottom-0 opacity-0"
              style={{
                height: "min(24svh, 252px)",
                background: "linear-gradient(to bottom, transparent, var(--sp-bg) 85%)",
                backdropFilter: "blur(4px)",
                WebkitBackdropFilter: "blur(4px)",
                maskImage: "linear-gradient(to bottom, transparent, black 60%)",
                WebkitMaskImage: "linear-gradient(to bottom, transparent, black 60%)",
              }}
            />}
          <Ring shadow />
        </div>
      </div>

      {/* Hero copy sits between the two rings. */}
      <div className="relative z-[4] h-[calc(100svh+4vw)]">
        <H
          id="h01-title"
          ref={title}
          className="fx-display absolute inset-x-0 top-[40.2svh] -translate-y-1/2 text-center md:top-[50.2svh]"
          style={{ fontSize: "var(--h01-fs, 18vw)" }}
        >
          <span data-line className="mx-auto block w-fit whitespace-nowrap md:inline-block">
            {HEADLINES.wordmark.slice(0, 4)}
          </span>
          <span data-line className="mx-auto block w-fit whitespace-nowrap md:inline-block">
            {HEADLINES.wordmark.slice(4)}
          </span>
        </H>
        <p className="fx-display absolute inset-x-0 top-[70.9svh] mx-auto max-w-[17ch] px-5 text-center text-[clamp(1.375rem,6vw,1.75rem)] md:top-[70.3svh] md:max-w-[15ch] md:text-[clamp(1.5rem,2.2vw,2.25rem)]">
          {HEADLINES.primary}
        </p>
        <div className="absolute inset-x-0 top-[80.9svh] flex justify-center px-5 md:top-[79.6svh]">
          <button
            type="button"
            onClick={() => go("F1")}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 font-semibold text-on-accent md:h-14 md:px-7"
          >
            <LocateFixed aria-hidden="true" size={18} />
            {CTA.locate}
          </button>
        </div>
        {!reducedMotion && (
          <PauseButton paused={paused} onToggle={toggle} label="ring" className="absolute bottom-[calc(4vw+1.25rem)] right-5 md:right-12" />
        )}
      </div>

      {/* Bridge: the ring docks at the bottom while this scrolls past (it sits under both rings). */}
      <div className={`relative z-[1] flex flex-col items-center px-5 text-center md:px-12 ${reducedMotion ? "py-24 md:py-40" : "min-h-[150svh] pb-[30svh] pt-[30svh]"}`}>
        <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted">One public record</p>
        <p className="fx-display mt-6 max-w-[22ch] text-[clamp(1.75rem,3.5vw,3rem)]">{HEADLINES.promise}</p>
        <dl className={`grid w-full max-w-3xl grid-cols-3 gap-4 border-t border-line pt-6 text-left ${reducedMotion ? "mt-16" : "mt-[22svh]"}`}>
          {FACTS.map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse gap-2">
              <dt className="font-mono text-xs uppercase tracking-[0.08em] text-muted">{label}</dt>
              <dd className="fx-display text-[clamp(1.75rem,4vw,3.5rem)]">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Front ring: the same ring, clipped to the left half, above the wordmark. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5]">
        <div data-layer="front" className={`${layerPos} top-0 h-svh overflow-hidden`} style={{ clipPath: "inset(0 50% 0 0)" }}>
          <Ring shadow={false} />
        </div>
      </div>
    </section>
  );
}
