/**
 * H01 Lazy Susan (REF-K1, GoFundMe "The Kind 50" hero by Study Hall). A ring of 16 keystone photo
 * cards turns slowly through the giant SafePlate wordmark: the left half passes in front of the
 * letters, the right half behind them. The ring plane leans toward a smoothed cursor and the card
 * under it lifts outward; on scroll the ring lets go of the page, sinks and shrinks into a dock at
 * the bottom of the viewport while the hero lifts off the bridge copy, and leaves with the section.
 *
 * Built as layers in one stacking context: ground → bridge copy → back ring (+ fade band) → h1 →
 * front ring → tagline, CTA and pause control. The two ring copies get identical transforms every
 * frame from one gsap.ticker callback, and each card is shown in exactly one copy: the front copy
 * while its centre is left of the ring's axis, the back copy otherwise (the reference flips a
 * per-card z-index the same way). So every card casts one shadow, front cards shadow the letters,
 * and no clip seam ever runs through a card; shadows fade out near the 12/6 o'clock hand-off so the
 * copy switch is invisible. Every measured constant lives in ./ring.ts.
 */
import { ClipboardCheck, LocateFixed, Soup, Thermometer } from "lucide-react";
import { memo, useEffect, useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";
import { TOKENS_EVENT } from "../../../design/applyTokens";
import { CTA, DATA_CREDIT, HEADLINES, STATS } from "../../kit/copy";
import { useFx } from "../../kit/env";
import { gsap, ScrollTrigger, useGSAP } from "../../kit/gsap";
import { PauseButton, usePausable } from "../../kit/PauseButton";
import { Photo } from "../../kit/Photo";
import { useSlot } from "../../kit/slot";
import {
  CARD_H, CARD_W, CARDS, COUNT, DOCK_BELOW, HALF_ANGLE, HOVER_SPEED, KEYSTONE, LEAN_TAU, LEAN_VMAX, LEAN_X, LEAN_Y, LIFT, LIFT_SCALE,
  LIFT_TAU, RAMP_TAU, RECOVER_TAU, SHADOW_FADE, SLOW_TAU, SPIN, SPIN_PER_VH, SPIN_START, STEP, clamp, layoutFor, smoothstep, type Card,
} from "./ring";

/** Card shadow per theme: the reference's 0 12px 24px at 40 % on dark grounds; a softer ink shadow on light ones. */
const SHADOW_DARK = { "--h01-sh-y": "12px", "--h01-sh-blur": "12px", "--h01-sh-c": "color-mix(in srgb, var(--sp-bg) 45%, transparent)" } as CSSProperties;
const SHADOW_LIGHT = { "--h01-sh-y": "8px", "--h01-sh-blur": "8px", "--h01-sh-c": "color-mix(in srgb, var(--sp-text) 16%, transparent)" } as CSSProperties;

const FACTS: [string, string][] = [
  [STATS.establishments.toLocaleString("en-US"), "Licensed kitchens"],
  [STATS.inspectionsLastYear.toLocaleString("en-US"), "Inspections last year"],
  [String(STATS.neighborhoods), "Neighborhoods"],
];

const ICONS = { clipboard: ClipboardCheck, soup: Soup, thermometer: Thermometer } as const;
/** Tile = a keystone rim + an inset keystone fill (a sticker edge that keeps it apart from the letters it crosses). */
const TONES = {
  accent: { rim: "bg-bg", fill: "bg-accent text-on-accent" },
  mid: { rim: "bg-bg", fill: "bg-line-strong text-ink" },
  ground: { rim: "bg-line-strong", fill: "bg-bg text-accent-text" },
  // duotones: the accent is the ink itself, so the accent tile takes the muted tone instead
  inkAccent: { rim: "bg-bg", fill: "bg-muted text-bg" },
} as const;

/** Icon tile. The glyph is counter-rotated by the ticker (`[data-glyph]`) so it stays upright, like a label on a lazy Susan. */
function Tile({ card, inkAccent }: { card: Extract<Card, { kind: "tile" }>; inkAccent: boolean }) {
  const Icon = ICONS[card.icon];
  const tone = TONES[card.tone === "accent" && inkAccent ? "inkAccent" : card.tone];
  return (
    <div className={`relative h-full w-full ${tone.rim}`}>
      <div className={`absolute inset-x-[2.9%] inset-y-[4.1%] grid place-items-center ${tone.fill}`} style={{ clipPath: KEYSTONE }}>
        <span data-glyph className="block aspect-square h-[56%]">
          <Icon aria-hidden="true" strokeWidth={2.25} className="block h-full w-full" />
        </span>
      </div>
    </div>
  );
}

/**
 * One copy of the ring. Each card is visible in one copy only (the ticker flips `visibility` as it
 * crosses 12 and 6 o'clock), starting with all of them at the back. The shadow is its own element (a
 * blurred keystone under the picture, moving with the lift) so the ticker can fade it with opacity.
 */
const Ring = memo(function Ring({ side, inkAccent }: { side: "back" | "front"; inkAccent: boolean }) {
  return (
    <div data-ring={side} className="absolute left-0 top-0 h-0 w-0" style={{ perspective: "1121px", perspectiveOrigin: "0 0", willChange: "transform" }}>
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
            visibility: side === "front" ? "hidden" : undefined,
            willChange: "transform",
          }}
        >
          <div data-lift className="relative h-full w-full">
            <div data-shadow className="absolute inset-0" style={{ transform: "translateY(var(--h01-sh-y, 12px))", filter: "blur(var(--h01-sh-blur, 12px))" }}>
              <div className="h-full w-full" style={{ clipPath: KEYSTONE, background: "var(--h01-sh-c)" }} />
            </div>
            <div className="relative h-full w-full" style={{ clipPath: KEYSTONE }}>
              {card.kind === "photo" ? (
                <Photo id={card.id} decorative priority sizes="(max-width: 767px) 24vw, 180px" className="block h-full w-full" imgClassName="block h-full w-full object-cover" />
              ) : (
                <Tile card={card} inkAccent={inkAccent} />
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
});

/**
 * Fits the wordmark: one line across ~90 % of the width on desktop, two stacked lines inside the ring on phones.
 * Desktop: the ring's left crossing (cards in front of the letters) always covers the same slanted band,
 * x ≈ cx − R ± 0.145R. Within ±5 % size, ±1.1 vw shift and ±0.015 em extra tracking, pick the variant that
 * hides the least of any one glyph, so the band straddles a glyph seam instead of swallowing a letter (the
 * reference hides ~40 % of the "H" in THE). Small changes are preferred (mild cost per unit of change).
 */
function useFitTitle(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    let raf = 0;
    const fit = () => {
      const lines = [...el.querySelectorAll<HTMLElement>("[data-line]")];
      el.style.setProperty("--h01-tr", "0em");
      el.style.setProperty("--h01-dx", "0px");
      el.style.setProperty("--h01-fs", "100px");
      const widths = lines.map((l) => l.getBoundingClientRect().width);
      const vw = box.clientWidth;
      const vh = window.innerHeight;
      const mobile = vw < 768;
      const w = mobile ? Math.max(...widths) : widths.reduce((a, b) => a + b, 0);
      if (!w) return;
      const fs = Math.min((100 * (mobile ? 0.62 : 0.9) * vw) / w, mobile ? 0.42 * vw : 0.36 * vh);
      el.style.setProperty("--h01-fs", `${fs.toFixed(2)}px`);
      if (mobile) return;

      // Glyph boxes at the fitted size, in the hero box's coordinates.
      const bb = box.getBoundingClientRect();
      const hb = el.getBoundingClientRect();
      const yc = (hb.top + hb.bottom) / 2 - bb.top;
      const glyphs: { l: number; r: number; y: number }[] = [];
      const range = document.createRange();
      for (const line of lines) {
        const node = line.firstChild;
        if (!(node instanceof Text)) continue;
        for (let i = 0; i < node.length; i++) {
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const b = range.getBoundingClientRect();
          if (b.width > 0) glyphs.push({ l: b.left - bb.left, r: b.right - bb.left, y: (b.top + b.bottom) / 2 - bb.top });
        }
      }
      const { r0: R, cy: cyFrac } = layoutFor(vw, vh);
      const cx = vw / 2;
      const cy = cyFrac * vh;
      const n = glyphs.length;
      const total = (fs * w) / 100;
      const worst = (k: number, dx: number, tr: number) => {
        let m = 0;
        for (let i = 0; i < n; i++) {
          const g = glyphs[i]!;
          const sh = (i - (n - 1) / 2) * tr * fs * k + dx;
          const l = cx + (g.l - cx) * k + sh;
          const r = cx + (g.r - cx) * k + sh;
          const dy = Math.min(0.95 * R, Math.abs(yc + (g.y - yc) * k - cy));
          const c = Math.sqrt(R * R - dy * dy); // ring centre-line offset from cx at this height
          const half = ((CARD_H * R) / 2) * (R / c);
          const ov = Math.min(r, cx - c + half) - Math.max(l, cx - c - half);
          if (ov > 0) m = Math.max(m, ov / (r - l));
        }
        return m;
      };
      const dxMax = 0.011 * vw;
      let best = { k: 1, dx: 0, tr: 0, cost: Infinity };
      for (let k = 0.95; k <= 1.0501; k += 0.01)
        for (let dx = -dxMax; dx <= dxMax + 1e-6; dx += dxMax / 8)
          for (let tr = -0.015; tr <= 0.01501; tr += 0.005) {
            if (total * k + n * tr * fs * k > 0.96 * vw) continue;
            const cost = worst(k, dx, tr) + (0.002 * Math.abs(dx) * 1440) / vw + 0.3 * Math.abs(k - 1) + 2 * Math.abs(tr);
            if (cost < best.cost) best = { k, dx, tr, cost };
          }
      el.style.setProperty("--h01-fs", `${(fs * best.k).toFixed(2)}px`);
      el.style.setProperty("--h01-tr", `${best.tr.toFixed(3)}em`);
      el.style.setProperty("--h01-dx", `${best.dx.toFixed(1)}px`);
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
  const { reducedMotion, canHover, go, tokens, settings } = useFx();
  const inkAccent = tokens.accent.toLowerCase() === tokens.text.toLowerCase();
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
      const layer = section.querySelector<HTMLElement>("[data-layer]");
      const back = section.querySelector<HTMLElement>('[data-ring="back"]');
      const front = section.querySelector<HTMLElement>('[data-ring="front"]');
      if (!layer || !back || !front) return;
      const rings = [back, front];
      const cards = rings.map((r) => [...r.querySelectorAll<HTMLElement>("[data-card]")]);
      const lifts = rings.map((r) => [...r.querySelectorAll<HTMLElement>("[data-lift]")]);
      const shadows = cards.map((cs) => cs.map((c) => c.querySelector<HTMLElement>("[data-shadow]")));
      const glyphs = cards.map((cs) => cs.map((c) => c.querySelector<HTMLElement>("[data-glyph]")));
      const band = section.querySelector<HTMLElement>("[data-band]");

      const st = {
        vw: 1, vh: 1, L: layoutFor(1, 1), top: 0, h: 0,
        spin: 0, speed: 0, ramp: true, hold: Math.max(0, SPIN_START - performance.now()) / 1000,
        // lean (deg), raw pointer (client px), smoothed pointer (client px; chases the raw one at <= LEAN_VMAX)
        lx: 0, ly: 0, cx: 0, cy: 0, px: window.innerWidth / 2, py: window.innerHeight / 2, inside: false, hovered: -1,
        lift: new Array<number>(COUNT).fill(0),
        /** Which copy shows each card (true = front); null until the first placement. */
        side: new Array<boolean | null>(COUNT).fill(null),
        /** Last written shadow opacity per card (quantised to 0.02). */
        shade: new Array<number>(COUNT).fill(-1),
        visible: true,
      };

      const place = (cx: number, cy: number, k: number, theta: number, lx: number, ly: number) => {
        const ring = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0) scale(${k.toFixed(4)})`;
        back.style.transform = ring;
        front.style.transform = ring;
        const lean = lx || ly ? `rotateX(${lx.toFixed(3)}deg) rotateY(${ly.toFixed(3)}deg) ` : "";
        const r0 = st.L.r0.toFixed(2);
        for (let i = 0; i < COUNT; i++) {
          const deg = theta + i * STEP;
          const t = `${lean}rotate(${deg.toFixed(3)}deg) translate3d(0, -${r0}px, 0)`;
          cards[0]![i]!.style.transform = t;
          cards[1]![i]!.style.transform = t;
          // Left of the axis → front copy (over the letters); otherwise the back copy (under them).
          const isFront = Math.sin((deg * Math.PI) / 180) < -1e-6;
          if (isFront !== st.side[i]) {
            st.side[i] = isFront;
            cards[0]![i]!.style.visibility = isFront ? "hidden" : "";
            cards[1]![i]!.style.visibility = isFront ? "" : "hidden";
          }
          // Shadow fades out near the 12/6 o'clock axis, where the card changes copy.
          const a = ((deg % 180) + 180) % 180;
          const shade = Math.round(smoothstep(SHADOW_FADE[0], SHADOW_FADE[1], Math.min(a, 180 - a)) * 50) / 50;
          if (shade !== st.shade[i]) {
            st.shade[i] = shade;
            for (let j = 0; j < 2; j++) shadows[j]![i]!.style.opacity = String(shade);
          }
          // Tile glyphs stay upright.
          if (glyphs[0]![i]) {
            const g = `rotate(${(-deg).toFixed(2)}deg)`;
            for (let j = 0; j < 2; j++) glyphs[j]![i]!.style.transform = g;
          }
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
        // Phase A follows the page; one smoothstep progress m blends centre + radius to the dock. The
        // docked ring then stays until the section ends and leaves with it (sticky layer + pause control).
        const m = smoothstep(L.dock[0], L.dock[1], v);
        const cx = vw / 2;
        const cy = (L.cy * vh - s) * (1 - m) + (vh + DOCK_BELOW) * m;
        const R = L.r0 + (L.rd - L.r0) * m;

        // Idle spin: starts ~1.1 s after navigation and eases in; a hovered card slows it; pause stops it.
        if (st.hold > 0) st.hold -= dt;
        else {
          const target = pausedRef.current ? 0 : st.hovered >= 0 ? HOVER_SPEED : 1;
          // The slow ease-in only governs the first approach to full speed: a hover or a pause ends it,
          // so slowdown and recovery always run on their own (measured) time constants.
          if (st.ramp && target < 1) st.ramp = false;
          const tau = target < st.speed ? SLOW_TAU : st.ramp ? RAMP_TAU : RECOVER_TAU;
          st.speed += (target - st.speed) * (1 - Math.exp(-dt / tau));
          if (st.ramp && st.speed > 0.97) st.ramp = false;
        }
        st.spin += SPIN * st.speed * dt;
        const theta = st.spin + SPIN_PER_VH * v;

        // A smoothed pointer chases the real one at <= LEAN_VMAX px/s; the ring leans toward it
        // (exponential follow) and the card under it lifts. Both match the reference trace.
        let hovered = -1;
        if (canHover) {
          const layerTop = raw < 0 ? -raw : Math.min(0, stickyEnd - raw);
          if (st.inside) {
            const dx = st.cx - st.px;
            const dy = st.cy - st.py;
            const d = Math.hypot(dx, dy);
            if (d > 0) {
              const f = Math.min(1, (LEAN_VMAX * dt) / d);
              st.px += dx * f;
              st.py += dy * f;
            }
          }
          const px = st.px;
          const py = st.py - layerTop;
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
      tick(0, 0); // place the ring before the first paint

      return () => {
        gsap.ticker.remove(tick);
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < COUNT; i++) {
            lifts[j]![i]!.style.transform = "";
            cards[j]![i]!.style.zIndex = "";
          }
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
    <section
      ref={root}
      aria-labelledby="h01-title"
      className="relative isolate overflow-x-clip bg-primary text-ink"
      style={settings.theme === "dark" ? SHADOW_DARK : SHADOW_LIGHT}
    >
      {/* Hero ground with the curved bottom edge (sag ≈ 4 % of the width, as measured). It lifts off the
          inverted ground (primary), like the reference's dark hero lifting off its cream page. */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 z-0 h-[calc(100svh+4vw)] bg-surface-2" style={{ borderRadius: "0 0 50% 50% / 0 0 4vw 4vw" }} />

      {/* Back ring + bottom fade band: behind the wordmark, above the bridge copy. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[3]">
        <div data-layer="back" className={`${layerPos} top-0 h-svh overflow-hidden`}>
          {!reducedMotion && <div
              data-band
              className="absolute inset-x-0 bottom-0 opacity-0"
              style={{
                height: "min(24svh, 252px)",
                background: "linear-gradient(to bottom, transparent, var(--sp-primary) 85%)",
                backdropFilter: "blur(4px)",
                WebkitBackdropFilter: "blur(4px)",
                maskImage: "linear-gradient(to bottom, transparent, black 60%)",
                WebkitMaskImage: "linear-gradient(to bottom, transparent, black 60%)",
              }}
            />}
          <Ring side="back" inkAccent={inkAccent} />
        </div>
      </div>

      {/* The wordmark sits between the two rings. */}
      <div className="relative z-[4] h-[calc(100svh+4vw)]">
        <H
          id="h01-title"
          ref={title}
          aria-label={HEADLINES.wordmark}
          className="fx-display absolute inset-x-0 top-[40.2svh] text-center transition-none md:top-[50.2svh] [&>span]:transition-none"
          // transition-none (h1 + lines): the global reduced-motion rule (transition-duration 0.01ms on *)
          // would make font-size lag a frame, so the fit would measure the old size. --h01-* come from useFitTitle.
          style={{
            fontSize: "var(--h01-fs, 18vw)",
            letterSpacing: "calc(var(--sp-display-tracking, 0em) + var(--h01-tr, 0em))",
            translate: "var(--h01-dx, 0px) -50%",
          }}
        >
          <span data-line className="mx-auto block w-fit whitespace-nowrap md:inline-block">
            {HEADLINES.wordmark.slice(0, 4)}
          </span>
          <span data-line className="mx-auto block w-fit whitespace-nowrap md:inline-block">
            {HEADLINES.wordmark.slice(4)}
          </span>
        </H>
      </div>

      {/* Tagline + CTA above the front ring: the primary action is never shaded or covered by a card. */}
      <div className="absolute inset-x-0 top-0 z-[6] h-[calc(100svh+4vw)]">
        <p className="fx-display absolute inset-x-0 top-[70.9svh] mx-auto max-w-[19ch] px-5 text-center text-[clamp(1.375rem,6vw,1.75rem)] md:top-[70.3svh] md:max-w-[17ch] md:text-[clamp(1.5rem,2.2vw,2.25rem)]">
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
      </div>

      {/* Bridge on the inverted ground: the ring docks at the bottom while this scrolls past (under both rings).
          Its bottom padding keeps the stats above the fade band and the docked arc when the section ends. */}
      <div className={`relative z-[1] flex flex-col items-center px-5 text-center text-on-primary md:px-12 ${reducedMotion ? "py-24 md:py-40" : "pb-[26svh] pt-[14svh] md:pt-[30svh]"}`}>
        <p className="font-mono text-xs uppercase tracking-[0.08em]">One public record</p>
        <p className="fx-display mt-6 max-w-[22ch] text-[clamp(1.75rem,3.5vw,3rem)]">{HEADLINES.inline.join(" ")}</p>
        <dl className={`grid w-full max-w-3xl grid-cols-3 gap-4 border-t border-on-primary/30 pt-6 text-left ${reducedMotion ? "mt-16" : "mt-[16svh] md:mt-[22svh]"}`}>
          {FACTS.map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse justify-end gap-2">
              <dt className="font-mono text-xs uppercase tracking-[0.08em]">{label}</dt>
              <dd className="fx-display text-[clamp(1.75rem,4vw,3.5rem)]">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 w-full max-w-3xl text-left font-mono text-xs tracking-[0.04em]">
          {DATA_CREDIT.split(". ")[0]} · counts as of <time dateTime={STATS.asOfIso}>{STATS.asOf}</time>
        </p>
      </div>

      {/* Front ring: the same ring above the wordmark; shows only the cards left of the axis. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5]">
        <div data-layer="front" className={`${layerPos} top-0 h-svh overflow-hidden`}>
          <Ring side="front" inkAccent={inkAccent} />
        </div>
      </div>

      {/* The pause control rides with the ring (hero and dock) and leaves with it, in the same sticky span.
          Phones: icon-only 44 × 44 in the top corner (clear of the wordmark and the docked arc, below any
          sticky nav); desktop: labelled, bottom corner, clear of the ring. */}
      {!reducedMotion && (
        <div className="pointer-events-none absolute inset-0 z-[6]">
          <div className="sticky top-0 h-svh">
            <PauseButton
              paused={paused}
              onToggle={toggle}
              label="ring"
              className="pointer-events-auto absolute right-5 top-[calc(var(--sp-sticky-top,0px)+1.25rem)] max-md:w-11 max-md:px-0 max-md:[&>span]:sr-only md:bottom-8 md:right-12 md:top-auto"
            />
          </div>
        </div>
      )}
    </section>
  );
}
