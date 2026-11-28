/**
 * E03 Kitchen Reel Headline (REF-K4, GoFundMe "The Kind 50"): muted, looping kitchen clips set
 * inline in a display statement. Each window is a flex item the height of the line box (0.85 em at
 * the reference's 0.85 leading) holding a still frame underneath and the kit's <InlineVideo> on top
 * at opacity 0. When about 15 % of a window's hidden box is on screen it pops in with the shared slot
 * entrance of REF-K2 (opacity 0 → 1, y 40 px → 0, scale 0.8 → 1, ±3° → resting tilt; 800 ms
 * cubic-bezier(0.22, 1, 0.36, 1), +100 ms per window index) and its video starts; in the frame the
 * entrance starts the video swaps in instantly (opacity 0 → 1, never back). Under 15 % visible the
 * window drops back (250 ms, same curve) and the video pauses where it was. No scrub, no hover play.
 *
 * Section-level Pause control (the loops run > 5 s). Reduced motion: no <video> at all, stills only,
 * windows in their final state. Windows are aria-hidden; the heading is the real sentence and the
 * list under it says what each clip stands for.
 * Measured values: research/traces/REF-K1/scroll-{desktop,mobile} (el13 slot, el15 video), research/loop/E03.md.
 */
import { CustomEase } from "gsap/CustomEase";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { TOKENS_EVENT } from "../../../design/applyTokens";
import { STATS } from "../../kit/copy";
import { useFx } from "../../kit/env";
import { gsap, ScrollTrigger, useGSAP } from "../../kit/gsap";
import { PauseButton, usePausable } from "../../kit/PauseButton";
import { InlineVideo, Photo } from "../../kit/Photo";
import { useSlot } from "../../kit/slot";
import type { MediaId } from "../../media/manifest";

gsap.registerPlugin(CustomEase);
/** The reference's authored entrance curve (WAAPI cubic-bezier(0.22, 1, 0.36, 1), REF-K2/K4). */
const EASE = CustomEase.create("e03-slot", "0.22,1,0.36,1");
const REVEAL = 0.8;
const EXIT = 0.25;
const STAGGER = 0.1;
const RISE = 40;
const FROM_SCALE = 0.8;
/** Share of a window that must be on screen: 15 % of the hidden box to show, under 15 % of the resting box to hide. */
const AMOUNT = 0.15;
/** Reference: 0.85 leading, window = line box, 12 px radius and 8 px gaps at 242 px type. */
const LEADING = 0.85;
const RADIUS = "0.05em";
const GAP = "max(6px, 0.04em)";

interface Slot {
  id: MediaId;
  /** Width in em (height is always the 0.85 em line box): 0.85 square, 1.275 wide (reference 1.5×). */
  w: number;
  /** Entrance tilt and resting tilt in degrees (reference: ±3° → −3.08°, +2.10°, …). */
  from: number;
  rest: number;
  /** object-position for the crop. */
  pos: string;
}

const SLOTS: Slot[] = [
  { id: "steam-stew-pot", w: 0.85, from: -3, rest: 4.2, pos: "38% 50%" },
  { id: "oil-pour-pan", w: 0.85, from: 3, rest: -3.08, pos: "50% 50%" },
  { id: "knife-dicing-onion", w: 1.275, from: -3, rest: 2.1, pos: "50% 55%" },
];

/** Lede under the statement (the kit's promise line also opens with "Every", so it would echo the headline). */
const LEDE = "The City publishes each inspection: what was checked, what was found, and when. SafePlate puts it in plain language, on the street you're standing on.";

/** What each clip stands for (aria-hidden windows; this list carries the meaning). */
const CHECKS = ["Hot food held at 135°F or above", "Pans and food-contact surfaces clean", "Raw and ready-to-eat kept apart"];

/** Lines of the statement: numbers are window indexes. Phones get four lines so the type stays large. */
type Line = { indent: number; parts: (number | string)[] };
const WIDE: Line[] = [
  { indent: 0, parts: [0, "Every"] },
  { indent: 0.9, parts: ["kitchen", 1] },
  { indent: 0.35, parts: [2, "on record."] },
];
const NARROW: Line[] = [
  { indent: 0, parts: [0, "Every"] },
  { indent: 0.55, parts: ["kitchen", 1] },
  { indent: 0.1, parts: [2, "on"] },
  { indent: 1.05, parts: ["record."] },
];

function useNarrow(query = "(max-width: 559px)") {
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setNarrow(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [query]);
  return narrow;
}

/**
 * Fits the widest line to the reference's share of the viewport (0.874 at 1440, 0.90 at 390; capped
 * at the 1600 px content max) through --e03-fs. Transitions are off in the heading so the global
 * reduced-motion rule (0.01 ms on every property) can't make the 100 px probe read a stale size.
 */
function useFitHeadline(ref: RefObject<HTMLElement | null>, layout: unknown) {
  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.closest("section");
    if (!el || !box) return;
    let raf = 0;
    const fit = () => {
      el.style.setProperty("--e03-fs", "100px");
      const lines = [...el.querySelectorAll<HTMLElement>("[data-e03-line]")];
      const w = Math.max(...lines.map((l) => l.getBoundingClientRect().width + (parseFloat(getComputedStyle(l).marginLeft) || 0)));
      const cs = getComputedStyle(box);
      const inner = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const vw = window.innerWidth;
      const target = Math.min(inner, (vw < 768 ? 0.9 : 0.874) * vw, 1600);
      if (!w || target <= 0) return;
      el.style.setProperty("--e03-fs", `${((100 * target) / w).toFixed(2)}px`);
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        fit();
        ScrollTrigger.refresh();
      });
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
  }, [ref, layout]);
}

/** One window: still frame underneath, muted looping video on top (opacity 0 until its entrance starts). */
function Window({ i, rm, playing }: { i: number; rm: boolean; playing: boolean }) {
  const s = SLOTS[i]!;
  return (
    <span data-e03-slot={i} aria-hidden="true" className="relative block shrink-0" style={{ width: `${s.w}em`, height: `${LEADING}em` }}>
      <span data-e03-reveal className="absolute inset-0 block overflow-hidden bg-surface-2" style={{ borderRadius: RADIUS, transform: `rotate(${s.rest}deg)` }}>
        <Photo id={s.id} decorative sizes="(max-width: 559px) 30vw, 18vw" className="absolute inset-0 block h-full w-full" imgClassName="h-full w-full object-cover" imgStyle={{ objectPosition: s.pos }} />
        {!rm && <InlineVideo id={s.id} paused={!playing} className="absolute inset-0 block h-full w-full object-cover" style={{ objectPosition: s.pos, opacity: 0 }} />}
      </span>
    </span>
  );
}

export default function KitchenReelHeadline() {
  const { reducedMotion } = useFx();
  const { H } = useSlot();
  const root = useRef<HTMLElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const narrow = useNarrow();
  const lines = narrow ? NARROW : WIDE;
  const { paused, toggle } = usePausable();
  /** Windows currently shown (their video may play). */
  const [on, setOn] = useState<boolean[]>(() => SLOTS.map(() => false));
  useFitHeadline(head, lines);

  useGSAP(
    () => {
      const section = root.current;
      if (!section || reducedMotion) return;
      const set = (i: number, v: boolean) => setOn((prev) => (prev[i] === v ? prev : prev.map((p, k) => (k === i ? v : p))));
      section.querySelectorAll<HTMLElement>("[data-e03-slot]").forEach((slot) => {
        const i = Number(slot.dataset.e03Slot);
        const s = SLOTS[i]!;
        const el = slot.querySelector<HTMLElement>("[data-e03-reveal]")!;
        const video = () => slot.querySelector<HTMLVideoElement>("video");
        let shown = false;
        gsap.set(el, { opacity: 0, y: RISE, scale: FROM_SCALE, rotation: s.from });
        const show = () => {
          if (shown) return;
          shown = true;
          set(i, true);
          gsap.to(el, {
            opacity: 1, y: 0, scale: 1, rotation: s.rest, duration: REVEAL, delay: i * STAGGER, ease: EASE, overwrite: true,
            // Instant still → video swap in the entrance's first frame, masked by it (stays visible after).
            onStart: () => {
              const v = video();
              if (v) v.style.opacity = "1";
            },
          });
        };
        const hide = () => {
          if (!shown) return;
          shown = false;
          set(i, false);
          gsap.to(el, { opacity: 0, y: RISE, scale: FROM_SCALE, rotation: s.from, duration: EXIT, ease: EASE, overwrite: true });
        };
        // Thresholds on the untransformed slot box (h = line box): show once 15 % of the hidden box
        // (40 px lower, ×0.8) is on screen, mirrored at the top edge; hide under 15 % of the resting box.
        const showAt = () => Math.round(RISE + (0.5 - FROM_SCALE * (0.5 - AMOUNT)) * slot.offsetHeight);
        const hideAt = () => Math.round(AMOUNT * slot.offsetHeight);
        ScrollTrigger.create({ trigger: slot, start: () => `top bottom-=${showAt()}`, end: () => `bottom top+=${showAt()}`, onEnter: show, onEnterBack: show });
        ScrollTrigger.create({ trigger: slot, start: () => `top bottom-=${hideAt()}`, end: () => `bottom top+=${hideAt()}`, onLeave: hide, onLeaveBack: hide });
      });
      return () => setOn(SLOTS.map(() => false));
    },
    { scope: root, dependencies: [reducedMotion, narrow], revertOnUpdate: true },
  );

  return (
    <section ref={root} aria-labelledby="e03-title" className="relative overflow-x-clip bg-bg px-5 py-24 text-ink md:px-12 md:py-40">
      <div className="mx-auto max-w-[1600px]">
        <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted">What an inspector looks at</p>
        <H
          id="e03-title"
          ref={head}
          className="fx-display mt-8 transition-none md:mt-14 [&_*]:transition-none"
          style={{ fontSize: "var(--e03-fs, 12vw)", lineHeight: LEADING }}
        >
          {lines.map((line, n) => (
            <Fragment key={n}>
              {n > 0 && " "}
              <span data-e03-line className="flex w-max items-center" style={{ marginLeft: line.indent ? `${line.indent}em` : undefined, columnGap: GAP }}>
                {line.parts.map((p) => (typeof p === "number" ? <Window key={`w${p}`} i={p} rm={reducedMotion} playing={!paused && on[p]!} /> : <span key={p}>{p}</span>))}
              </span>
            </Fragment>
          ))}
        </H>
        <div className="mt-14 grid gap-10 md:mt-20 md:grid-cols-12 md:gap-6">
          <div className="md:col-span-5">
            <ol className="border-b border-line">
              {CHECKS.map((c, i) => (
                <li key={c} className="flex items-baseline gap-4 border-t border-line py-3">
                  <span className="font-mono text-xs tabular-nums text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <span>{c}</span>
                </li>
              ))}
            </ol>
            {!reducedMotion && <PauseButton paused={paused} onToggle={toggle} label="videos" className="mt-6" />}
          </div>
          <div className="md:col-span-5 md:col-start-8">
            <p className="max-w-[44ch] text-lg md:text-xl">{LEDE}</p>
            <p className="mt-5 font-mono text-xs uppercase tracking-[0.08em] text-muted">
              {STATS.inspectionsLastYear.toLocaleString("en-US")} inspections in the last 12 months · Data: City of Boston, Analyze Boston
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
