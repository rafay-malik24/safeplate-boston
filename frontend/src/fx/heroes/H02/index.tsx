/**
 * H02 Set in Type (REF-K2, GoFundMe "The Kind 50" mixed headline by Study Hall). A giant display
 * headline with kitchen photos set inline between the words, sized like the reference (≈ 1.2× cap height). Each photo pops
 * in when it enters the viewport (40 px rise, 0.8 → 1 scale, ±3° untwisting to its own resting tilt,
 * 800 ms cubic-bezier(0.22, 1, 0.36, 1), 100 ms stagger by slot), drops back in 250 ms when it
 * leaves, and leans in 3D toward the cursor (≤ 12°, exponential follow τ ≈ 160 ms, perspective 847 px).
 * The words never move. All measured values are from research/traces/REF-K2/reveal-lean-desktop.
 */
import { Search } from "lucide-react";
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import { CustomEase } from "gsap/CustomEase";
import { TOKENS_EVENT } from "../../../design/applyTokens";
import { CTA } from "../../kit/copy";
import { useFx } from "../../kit/env";
import { gsap, useGSAP } from "../../kit/gsap";
import { Photo } from "../../kit/Photo";
import { useSlot } from "../../kit/slot";

gsap.registerPlugin(CustomEase);
const EASE = CustomEase.create("h02-reveal", "0.22,1,0.36,1");

/** Measured: reveal 800 ms, exit 250 ms, stagger 100 ms per slot, rise 40 px (2.5 rem), scale 0.8. */
const REVEAL = 0.8;
const EXIT = 0.25;
const STAGGER = 0.1;
const RISE = 40;
const FROM_SCALE = 0.8;
/** In-view threshold on the slot's own (transformed) box: the reference fires at ≈ 15 % visible both ways. */
const AMOUNT = 0.15;
/** Lean: ≤ 12° per axis, linear in the pointer offset from the centre, exponential follow τ ≈ 160 ms. */
const LEAN_MAX = 12;
const LEAN_TAU = 0.16;
const PERSPECTIVE = 847;

/** Each photo: hidden twist (alternating ±3°) and its fixed resting tilt (reference: +6.42°, +2.11°). */
const SLOTS = [
  { id: "gloved-hands-prep", wide: false, from: -3, rest: 6.42 },
  { id: "thermometer-in-pot", wide: true, from: 3, rest: 2.11 },
] as const;

function Slot({ index }: { index: number }) {
  const s = SLOTS[index]!;
  return (
    <span
      data-slot={index}
      className={`relative inline-block h-[0.85em] shrink-0 supports-[height:1cap]:h-[1.2cap] ${s.wide ? "aspect-[3/2]" : "aspect-square"}`}
    >
      <span data-reveal className="absolute inset-0 block" style={{ transform: `rotate(${s.rest}deg)` }}>
        <span data-lean className="block h-full w-full" style={{ perspective: `${PERSPECTIVE}px` }}>
          <span data-plane className="block h-full w-full overflow-hidden" style={{ borderRadius: "clamp(6px, 0.06em, 12px)" }}>
            <Photo
              id={s.id}
              decorative
              priority
              sizes={s.wide ? "(max-width: 767px) 30vw, 22vw" : "(max-width: 767px) 20vw, 15vw"}
              className="block h-full w-full"
              imgClassName="block h-full w-full object-cover"
            />
          </span>
        </span>
      </span>
    </span>
  );
}

function Row({ children }: { children: ReactNode }) {
  return (
    <span data-row className="flex w-fit items-center justify-center whitespace-nowrap" style={{ columnGap: "max(8px, 0.04em)" }}>
      {children}
    </span>
  );
}

/** Fits the widest row to ~87 % of the viewport width (reference: 0.874 at 1440, 0.90 at 390). */
function useFitHeadline(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    let raf = 0;
    const fit = () => {
      el.style.setProperty("--h02-fs", "100px");
      const rows = [...el.querySelectorAll<HTMLElement>("[data-row]")];
      const w = Math.max(...rows.map((r) => r.getBoundingClientRect().width));
      const cs = getComputedStyle(box);
      const inner = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const vw = window.innerWidth;
      const target = Math.min(inner, (vw < 768 ? 0.9 : 0.874) * vw);
      if (!w || target <= 0) return;
      el.style.setProperty("--h02-fs", `${((100 * target) / w).toFixed(2)}px`);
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

/** Resolves when a preloader (if any) starts leaving, with a 3 s safety timeout. */
function afterPreloader(start: () => void): () => void {
  if (document.documentElement.dataset.preloader !== "on") {
    start();
    return () => {};
  }
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    window.removeEventListener("sp:preloader-exit", go);
    clearTimeout(t);
    start();
  };
  const t = setTimeout(go, 3000);
  window.addEventListener("sp:preloader-exit", go);
  return () => {
    done = true;
    window.removeEventListener("sp:preloader-exit", go);
    clearTimeout(t);
  };
}

export default function H02() {
  const { reducedMotion, canHover, go } = useFx();
  const { H } = useSlot();
  const root = useRef<HTMLElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  useFitHeadline(head);

  useGSAP(
    () => {
      const section = root.current;
      if (!section || reducedMotion) return;
      const slots = [...section.querySelectorAll<HTMLElement>("[data-slot]")];
      const reveals = slots.map((s) => s.querySelector<HTMLElement>("[data-reveal]")!);
      const leans = slots.map((s) => s.querySelector<HTMLElement>("[data-lean]")!);
      const planes = slots.map((s) => s.querySelector<HTMLElement>("[data-plane]")!);
      const shown = slots.map(() => false);

      reveals.forEach((el, i) => gsap.set(el, { opacity: 0, y: RISE, scale: FROM_SCALE, rotation: SLOTS[i]!.from }));

      const show = (i: number) => {
        shown[i] = true;
        gsap.to(reveals[i]!, { opacity: 1, y: 0, scale: 1, rotation: SLOTS[i]!.rest, duration: REVEAL, delay: i * STAGGER, ease: EASE, overwrite: true });
      };
      const hide = (i: number) => {
        shown[i] = false;
        gsap.to(reveals[i]!, { opacity: 0, y: RISE, scale: FROM_SCALE, rotation: SLOTS[i]!.from, duration: EXIT, ease: EASE, overwrite: true });
      };
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            const i = reveals.indexOf(e.target as HTMLElement);
            if (i < 0) continue;
            const inView = e.isIntersecting && e.intersectionRatio >= AMOUNT - 0.001;
            if (inView && !shown[i]) show(i);
            else if (!inView && shown[i]) hide(i);
          }
        },
        { threshold: [0, AMOUNT] },
      );
      const stopWaiting = afterPreloader(() => reveals.forEach((el) => io.observe(el)));

      // 3D lean toward the pointer (fine pointers only).
      const target = slots.map(() => ({ x: 0, y: 0 }));
      const cur = slots.map(() => ({ x: 0, y: 0 }));
      let running = false;
      const tick = (_t: number, dtMs: number) => {
        const a = 1 - Math.exp(-Math.min(dtMs, 100) / 1000 / LEAN_TAU);
        let moving = false;
        for (let i = 0; i < slots.length; i++) {
          const c = cur[i]!;
          const t = target[i]!;
          c.x += (t.x - c.x) * a;
          c.y += (t.y - c.y) * a;
          if (Math.abs(t.x - c.x) < 0.01 && Math.abs(t.y - c.y) < 0.01) {
            c.x = t.x;
            c.y = t.y;
          } else moving = true;
          planes[i]!.style.transform = c.x || c.y ? `rotateX(${c.x.toFixed(3)}deg) rotateY(${c.y.toFixed(3)}deg)` : "";
        }
        if (!moving) {
          gsap.ticker.remove(tick);
          running = false;
        }
      };
      const wake = () => {
        if (running) return;
        running = true;
        gsap.ticker.add(tick);
      };
      const offs: (() => void)[] = [];
      if (canHover) {
        leans.forEach((el, i) => {
          const move = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") return;
            const r = el.getBoundingClientRect();
            const nx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
            const ny = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
            // The corner under the pointer is pushed in.
            target[i]!.x = -ny * LEAN_MAX;
            target[i]!.y = nx * LEAN_MAX;
            wake();
          };
          const leave = () => {
            target[i]!.x = 0;
            target[i]!.y = 0;
            wake();
          };
          el.addEventListener("pointermove", move, { passive: true });
          el.addEventListener("pointerleave", leave);
          offs.push(() => {
            el.removeEventListener("pointermove", move);
            el.removeEventListener("pointerleave", leave);
          });
        });
      }

      return () => {
        stopWaiting();
        io.disconnect();
        gsap.ticker.remove(tick);
        offs.forEach((f) => f());
      };
    },
    { scope: root, dependencies: [reducedMotion, canHover], revertOnUpdate: true },
  );

  const fs: CSSProperties = { fontSize: "var(--h02-fs, 13vw)" };

  return (
    <section ref={root} aria-labelledby="h02-title" className="relative isolate flex min-h-svh flex-col items-center overflow-x-clip bg-bg px-5 pb-24 pt-24 text-ink md:px-12 md:pb-32 md:pt-24">
      <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted">The public record, read for you</p>
      <H id="h02-title" ref={head} className="fx-display mt-6 flex flex-col items-center text-center md:mt-8" style={fs}>
        <Row>
          <span>Every kitchen </span>
        </Row>
        <Row>
          <Slot index={0} />
          <span>in Boston, </span>
        </Row>
        <Row>
          <span>inspected </span>
          <Slot index={1} />
        </Row>
        <Row>
          <span>and explained.</span>
        </Row>
      </H>
      <p className="mt-10 max-w-[34ch] text-center text-lg leading-snug md:mt-14 md:text-2xl">
        We read every report the City of Boston publishes, then tell you what it means for the meal in front of you.
      </p>
      <button
        type="button"
        onClick={() => go("F2")}
        className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 font-semibold text-on-accent md:h-14 md:px-7"
      >
        <Search aria-hidden="true" size={18} />
        {CTA.search}
      </button>
    </section>
  );
}
