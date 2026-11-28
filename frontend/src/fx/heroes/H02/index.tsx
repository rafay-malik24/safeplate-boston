/**
 * H02 Set in Type (REF-K2, GoFundMe "The Kind 50" mixed headline by Study Hall). A giant display
 * headline with kitchen photos set inline between the words, sized to the line box like the
 * reference (phones: ≈ 1.33× cap height, ≤ 1.1 line boxes, on a six-row break so the type reaches the
 * reference's ≈ 70 px). Each photo pops in when it enters the viewport (40 px rise, 0.8 → 1 scale,
 * ±3° untwisting to its own resting tilt, 800 ms cubic-bezier(0.22, 1, 0.36, 1), +100 ms delay per
 * slot index), drops back in 250 ms when it leaves, and leans in 3D toward the cursor (≤ 12°,
 * exponential follow τ ≈ 160 ms, perspective 847 px). The words never move.
 * Measured values: research/traces/REF-K2/reveal-lean-desktop (+ REF-K1/scroll-mobile for phones).
 */
import { Search } from "lucide-react";
import { useLayoutEffect, useRef, useSyncExternalStore, type CSSProperties, type ReactNode, type RefObject } from "react";
import { CustomEase } from "gsap/CustomEase";
import { TOKENS_EVENT } from "../../../design/applyTokens";
import { CTA, DATA_CREDIT, HEADLINES, STATS } from "../../kit/copy";
import { useFx } from "../../kit/env";
import { gsap, useGSAP } from "../../kit/gsap";
import { Photo } from "../../kit/Photo";
import { useSlot } from "../../kit/slot";

gsap.registerPlugin(CustomEase);
const EASE = CustomEase.create("h02-reveal", "0.22,1,0.36,1");

/** Measured: reveal 800 ms, exit 250 ms, +100 ms per slot index, rise 40 px (2.5 rem), scale 0.8. */
const REVEAL = 0.8;
const EXIT = 0.25;
const STAGGER = 0.1;
const RISE = 40;
const FROM_SCALE = 0.8;
/** The reference shows a photo once ≈ 15 % of its hidden (transformed) box is on screen and hides it below 15 % of its resting box. */
const AMOUNT = 0.15;
/** Phones / top edge: never start a reveal while the resting photo is entirely off screen. */
const MIN_REST = 0.02;
/** Lean: ≤ 12° per axis, linear in the pointer offset from the centre, exponential follow τ ≈ 160 ms. */
const LEAN_MAX = 12;
const LEAN_TAU = 0.16;
const PERSPECTIVE = 847;
/** Rows sit a little apart so tilted photo corners clear the letters (reference: 8 px at 242 px type). */
const ROW_GAP = "max(6px, 0.045em)";
const COL_GAP = "max(8px, 0.04em)";

/** Each photo: hidden twist (alternating ∓3°) and its fixed resting tilt (reference: +6.42°, +2.11°). */
const SLOTS = [
  { id: "gloved-hands-prep", wide: false, from: -3, rest: 6.42 },
  { id: "thermometer-in-pot", wide: true, from: 3, rest: 2.11 },
] as const;

const [W0, W1, W2, W3, W4, W5, W6] = HEADLINES.inline;
const CREDIT = DATA_CREDIT.split(". ")[0];

/** Height of the axis-aligned box around a w×h rectangle rotated by `deg`. */
const boxH = (w: number, h: number, deg: number) => {
  const a = Math.abs((deg * Math.PI) / 180);
  return h * Math.cos(a) + w * Math.sin(a);
};
/** Visible fraction of a box of height h centred at cy, in a viewport of height vh. */
const seen = (cy: number, h: number, vh: number) => Math.max(0, Math.min(cy + h / 2, vh) - Math.max(cy - h / 2, 0)) / h;

/** md breakpoint (768 px), read synchronously so the first render already has the right row map. */
const WIDE = "(min-width: 768px)";
const subscribeWide = (cb: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const useWide = () => useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches);

function Slot({ index }: { index: number }) {
  const s = SLOTS[index]!;
  return (
    <span
      data-slot={index}
      className={`relative inline-block h-[0.9em] shrink-0 supports-[height:min(1cap,1lh)]:h-[min(1.33cap,1.1lh)] md:supports-[height:min(1cap,1lh)]:h-[1lh] ${s.wide ? "aspect-[3/2]" : "aspect-square"}`}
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
    <span data-row className="flex w-fit items-center justify-center whitespace-nowrap" style={{ columnGap: COL_GAP }}>
      {children}
    </span>
  );
}

/**
 * Desktop: the reference's four rows. Phones: six rows (the sentence is longer than the reference's,
 * so four rows would leave ≈ 58 px type). Same words in the same order either way, so the heading's
 * text is identical; trailing spaces keep the words apart in the accessible name.
 */
function Rows({ wide }: { wide: boolean }) {
  if (wide)
    return (
      <>
        <Row>
          <span>{`${W0} ${W1} `}</span>
        </Row>
        <Row>
          <Slot index={0} />
          <span>{`${W2} ${W3} `}</span>
        </Row>
        <Row>
          <span>{`${W4} `}</span>
          <Slot index={1} />
        </Row>
        <Row>
          <span>{`${W5} ${W6}`}</span>
        </Row>
      </>
    );
  return (
    <>
      <Row>
        <span>{`${W0} `}</span>
      </Row>
      <Row>
        <span>{`${W1} `}</span>
      </Row>
      <Row>
        <Slot index={0} />
        <span>{`${W2} ${W3} `}</span>
      </Row>
      <Row>
        <span>{`${W4} `}</span>
      </Row>
      <Row>
        <span>{`${W5} `}</span>
        <Slot index={1} />
      </Row>
      <Row>
        <span>{W6}</span>
      </Row>
    </>
  );
}

/**
 * Fits the widest row to ~87 % of the viewport width (reference: 0.874 at 1440, 0.90 at 390), and on
 * md+ also to the viewport height so the last row clears the fold; publishes the fitted width as
 * --h02-w for the strip below. The heading's subtree has transitions off, so the global
 * reduced-motion rule (transition-duration 0.01 ms on every property) can't make the 100 px probe
 * read back a stale size.
 */
function useFitHeadline(ref: RefObject<HTMLElement | null>, wide: boolean) {
  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.closest("section");
    if (!el || !box) return;
    let raf = 0;
    const fit = () => {
      el.style.setProperty("--h02-fs", "100px");
      const rows = [...el.querySelectorAll<HTMLElement>("[data-row]")];
      const w = Math.max(...rows.map((r) => r.getBoundingClientRect().width));
      const cs = getComputedStyle(box);
      const inner = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const vw = window.innerWidth;
      // Capped at the shared 1600 px wide-content max so ultrawide screens don't get 400 px type.
      const target = Math.min(inner, (vw < 768 ? 0.9 : 0.874) * vw, 1600);
      if (!w || target <= 0) return;
      let fs = (100 * target) / w;
      if (wide) {
        const above = parseFloat(cs.paddingTop) + (el.previousElementSibling?.getBoundingClientRect().height ?? 0) + parseFloat(getComputedStyle(el).marginTop);
        const h = el.getBoundingClientRect().height;
        const room = window.innerHeight - above - 24;
        if (h > 0 && room > 0) fs = Math.min(fs, (100 * room) / h);
      }
      el.style.setProperty("--h02-fs", `${fs.toFixed(2)}px`);
      box.style.setProperty("--h02-w", `${Math.round((fs * w) / 100)}px`); // the fitted headline's width
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fit);
    };
    fit();
    const ro = new ResizeObserver(schedule);
    ro.observe(box);
    window.addEventListener("resize", schedule);
    const fonts = document.fonts;
    fonts?.addEventListener?.("loadingdone", schedule);
    void fonts?.ready.then(schedule);
    document.documentElement.addEventListener(TOKENS_EVENT, schedule);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", schedule);
      fonts?.removeEventListener?.("loadingdone", schedule);
      document.documentElement.removeEventListener(TOKENS_EVENT, schedule);
    };
  }, [ref, wide]);
}

/** Runs `start` when a preloader (if any) starts leaving, with a 3 s safety timeout. */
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
  const wide = useWide();
  const root = useRef<HTMLElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  useFitHeadline(head, wide);

  useGSAP(
    () => {
      const section = root.current;
      if (!section || reducedMotion) return;
      const slots = [...section.querySelectorAll<HTMLElement>("[data-slot]")];
      const conf = slots.map((s) => SLOTS[Number(s.dataset.slot)]!);
      const order = slots.map((s) => Number(s.dataset.slot));
      const reveals = slots.map((s) => s.querySelector<HTMLElement>("[data-reveal]")!);
      const leans = slots.map((s) => s.querySelector<HTMLElement>("[data-lean]")!);
      const planes = slots.map((s) => s.querySelector<HTMLElement>("[data-plane]")!);
      const shown = slots.map(() => false);

      reveals.forEach((el, i) => gsap.set(el, { opacity: 0, y: RISE, scale: FROM_SCALE, rotation: conf[i]!.from }));

      const show = (i: number) => {
        shown[i] = true;
        gsap.to(reveals[i]!, { opacity: 1, y: 0, scale: 1, rotation: conf[i]!.rest, duration: REVEAL, delay: order[i]! * STAGGER, ease: EASE, overwrite: true });
      };
      const hide = (i: number) => {
        shown[i] = false;
        gsap.to(reveals[i]!, { opacity: 0, y: RISE, scale: FROM_SCALE, rotation: conf[i]!.from, duration: EXIT, ease: EASE, overwrite: true });
      };

      // In-view test on the untransformed slot, modelling the two boxes the reference observes:
      // hidden = 40 px lower, ×0.8, twisted; resting = rotated to its tilt. Show at 15 % of the hidden
      // box (from either edge), hide below 15 % of the resting box. At the top edge the hidden box
      // sits lower, i.e. more on screen than the resting one, so there the hide also waits for the
      // hidden box to drop under 15 % (else show and hide would trade places every frame), and a
      // reveal never starts while the resting photo is fully off screen (phones: 40 px ≈ 65 % of a photo).
      const check = () => {
        const vh = window.innerHeight;
        slots.forEach((el, i) => {
          const r = el.getBoundingClientRect();
          if (!r.height) return;
          const cy = r.top + r.height / 2;
          const c = conf[i]!;
          const hidden = seen(cy + RISE, FROM_SCALE * boxH(r.width, r.height, c.from), vh);
          const rest = seen(cy, boxH(r.width, r.height, c.rest), vh);
          const canShow = hidden >= AMOUNT && rest >= MIN_REST;
          if (!shown[i] && canShow) show(i);
          else if (shown[i] && rest < AMOUNT && !canShow) hide(i);
        });
      };
      let live = false;
      const ro = new ResizeObserver(() => live && check());
      const stopWaiting = afterPreloader(() => {
        live = true;
        check();
        window.addEventListener("scroll", check, { passive: true });
        window.addEventListener("resize", check);
        ro.observe(section);
      });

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
            // The corner under the pointer is pushed in (reference: top-left → rotateX +, rotateY −).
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
        window.removeEventListener("scroll", check);
        window.removeEventListener("resize", check);
        ro.disconnect();
        gsap.ticker.remove(tick);
        planes.forEach((p) => (p.style.transform = ""));
        offs.forEach((f) => f());
      };
    },
    { scope: root, dependencies: [reducedMotion, canHover, wide], revertOnUpdate: true },
  );

  const fs: CSSProperties = { fontSize: "var(--h02-fs, 13vw)", rowGap: ROW_GAP };

  return (
    <section
      ref={root}
      aria-labelledby="h02-title"
      className="relative isolate flex min-h-svh flex-col items-center overflow-x-clip bg-bg px-5 pb-10 pt-20 text-ink md:px-12 md:pb-32 md:pt-[max(3.5rem,calc(var(--sp-sticky-top,0px)+0.75rem))]"
    >
      {/* On phones the headline centres in the space above the strip, which sits in thumb reach. */}
      <div className="my-auto flex w-full flex-col items-center">
        <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted">The public record, read for you</p>
        <H id="h02-title" ref={head} className="fx-display mt-5 flex flex-col items-center text-center transition-none [&_*]:transition-none" style={fs}>
          <Rows wide={wide} />
        </H>
      </div>
      <div
        className="mt-10 grid w-full gap-4 border-t border-line pt-5 md:mt-14 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto] md:items-start md:gap-10 md:pt-7"
        style={{ maxWidth: "var(--h02-w, 100%)" }}
      >
        <p className="grid gap-1 font-mono text-xs uppercase tracking-[0.08em] text-muted md:pt-1.5">
          <span>
            {STATS.establishments.toLocaleString("en-US")} kitchens · {STATS.neighborhoods} neighborhoods
          </span>
          <span>As of {STATS.asOf}</span>
          <span>{CREDIT}</span>
        </p>
        <p className="max-w-[36ch] text-lg leading-snug md:text-2xl">
          We read every report the City of Boston publishes, then tell you what it means for the meal in front of you.
        </p>
        <button
          type="button"
          onClick={() => go("F2")}
          className="mt-2 inline-flex h-12 items-center gap-2 justify-self-start rounded-full bg-accent px-6 font-semibold text-on-accent md:mt-0 md:h-14 md:justify-self-end md:px-7"
        >
          <Search aria-hidden="true" size={18} />
          {CTA.search}
        </button>
      </div>
    </section>
  );
}
