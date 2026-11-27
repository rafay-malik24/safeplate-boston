/** (index)
 * E09 Index: a numbered A–Z index of fifty Boston kitchens with hover-reveal photos.
 *
 * Two measured references, one per layer:
 * - The numbered pill index and the pill interaction come from GoFundMe "The Kind 50" (Study Hall,
 *   REF-K5): column-flow grid of numbered pills; on hover a circle twice the pill's width grows from a
 *   hover origin that eases to the pointer (grow 1250 ms / shrink 450 ms cubic-bezier(0.32,0.72,0,1),
 *   origin 500 ms ease-out), the pill squashes to scale(1.065, 1.095) in 400 ms
 *   cubic-bezier(0.34,2.27,0.64,1), :active scale(0.955, 0.925) 150 ms, label colour 400 ms ease-out.
 *   Plain CSS transitions, as on the reference (e09.css).
 * - The photo comes from The Line Studio's work index (REF-K5b): a 5:3 frame (≈27vw) centred on the
 *   pointer, following with exponential smoothing τ = 160 ms (no velocity tilt); each new row's photo
 *   is a hard cut that drops in: translateY(10 %) rotate(2°) → none in 400 ms
 *   cubic-bezier(0.19,1,0.22,1) while the image fades in over 600 ms cubic-bezier(0.14,1,0.34,1); it
 *   hides the instant the pointer leaves the list. The hovered row rides above its own photo.
 *
 * Fixed gaps: keyboard focus shows the photo pinned beside the focused pill; phones get a sticky
 * photo slot that swaps as each row reaches the reading line under it; reduced motion gets a static
 * slot that swaps instantly. Swaps are capped at 3 per second so fast sweeps never strobe.
 */
import { CustomEase } from "gsap/CustomEase";
import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { StatusBadge } from "../../../components/StatusBadge";
import { formatDate, STATUS_LABEL } from "../../../lib/format";
import { STATS } from "../../kit/copy";
import { useFx } from "../../kit/env";
import { gsap, ScrollTrigger, useGSAP } from "../../kit/gsap";
import { photoUrl } from "../../kit/Photo";
import { useSlot } from "../../kit/slot";
import { mediaById } from "../../media/manifest";
import { PHOTOS, PLACES, type IndexPlace } from "./data";
import "./e09.css";

gsap.registerPlugin(CustomEase);
/** REF-K5b figure entrance (authored CSS): slide/untwist and image fade. */
const DROP = CustomEase.create("e09-drop", "0.19,1,0.22,1");
const FADE = CustomEase.create("e09-fade", "0.14,1,0.34,1");
/** REF-K5b follow: exponential smoothing time constant (ms). */
const TAU = 160;
/** At most 3 photo swaps per second (no strobing on fast sweeps). */
const MIN_SWAP = 334;
const FOLLOW_W = "clamp(240px, 27vw, 460px)";
const followWidth = () => Math.min(460, Math.max(240, window.innerWidth * 0.27));
const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
const LABEL = "font-mono text-xs uppercase tracking-[0.08em] text-muted";

type Layout = "follow" | "slot" | "column";
interface ViewerApi {
  show: (i: number) => void;
  hide: () => void;
}

const warmed = new Set<string>();
function warm(id: string, cssW: number) {
  const url = photoUrl(id, Math.round(cssW * dpr()));
  if (!url || warmed.has(url)) return;
  warmed.add(url);
  const img = new Image();
  img.decoding = "async";
  img.src = url;
}

/** One photo. Mounted fresh for every swap (hard cut), then drops in unless motion is reduced. */
function Figure({ place, rm, cssW, variant }: { place: IndexPlace; rm: boolean; cssW: number; variant: "follow" | "card" }) {
  const fig = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const m = mediaById(place.photo);
  useGSAP(
    () => {
      if (rm) return;
      gsap.fromTo(fig.current, { yPercent: 10, rotation: 2 }, { yPercent: 0, rotation: 0, duration: 0.4, ease: DROP });
      gsap.fromTo(img.current, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: FADE });
    },
    { scope: fig, dependencies: [rm] },
  );
  return (
    <div ref={fig} data-e09-fig className="absolute inset-0" style={{ backgroundColor: m?.dominant }}>
      <img
        ref={img}
        data-e09-img
        src={photoUrl(place.photo, Math.round(cssW * dpr()))}
        alt=""
        width={m?.width}
        height={m?.height}
        decoding="async"
        draggable={false}
        className="h-full w-full object-cover"
        style={{ backgroundImage: m ? `url("${m.lqip}")` : undefined, backgroundSize: "cover", backgroundPosition: "center" }}
      />
      <StatusBadge category={place.result} variant="plain" className="absolute left-3 top-3" />
      {variant === "follow" && (
        <span className="absolute bottom-3 left-3 rounded-full bg-bg px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-ink">
          {place.neighborhood} · {formatDate(place.inspected)}
        </span>
      )}
    </div>
  );
}

/** Desktop: the frame that follows the pointer (position written by the parent's ticker). */
function Follower({ apiRef, rootRef }: { apiRef: RefObject<ViewerApi | null>; rootRef: RefObject<HTMLDivElement | null> }) {
  const [shown, setShown] = useState(-1);
  const [w, setW] = useState(388);
  useImperativeHandle(
    apiRef,
    () => ({
      show: (i) => setShown(i),
      hide: () => {
        if (rootRef.current) rootRef.current.style.visibility = "hidden";
        setShown(-1);
      },
    }),
    [rootRef],
  );
  useLayoutEffect(() => {
    if (rootRef.current) rootRef.current.style.visibility = shown >= 0 ? "visible" : "hidden";
  }, [shown, rootRef]);
  useEffect(() => setW(followWidth()), []);
  const place = shown >= 0 ? PLACES[shown] : undefined;
  return (
    <div ref={rootRef} aria-hidden="true" data-e09-follow className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform">
      <div className="absolute left-0 top-0 aspect-[5/3] -translate-x-1/2 -translate-y-1/2" style={{ width: FOLLOW_W }}>
        {place && <Figure key={shown} place={place} rm={false} cssW={w} variant="follow" />}
      </div>
    </div>
  );
}

/** Phones and reduced motion: a photo slot that stays put and swaps. */
function Card({ apiRef, rm }: { apiRef: RefObject<ViewerApi | null>; rm: boolean }) {
  const [shown, setShown] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(360);
  useImperativeHandle(apiRef, () => ({ show: (i) => setShown(Math.max(0, i)), hide: () => {} }), []);
  useLayoutEffect(() => setW(box.current?.offsetWidth || 360), []);
  const place = PLACES[shown]!;
  return (
    <div aria-hidden="true" data-e09-card>
      <div ref={box} className="relative aspect-[5/3] w-full">
        <Figure key={shown} place={place} rm={rm} cssW={w} variant="card" />
      </div>
      <p className={`${LABEL} relative flex flex-wrap justify-between gap-x-4 gap-y-1 border-b border-line bg-bg py-2.5`}>
        <span>
          No. {String(place.n).padStart(2, "0")} · {place.neighborhood}
        </span>
        <span>Inspected {formatDate(place.inspected)}</span>
      </p>
    </div>
  );
}

const GRID: Record<Layout, string> = {
  follow:
    "grid gap-x-5 gap-y-0.5 md:grid-flow-col md:auto-cols-[minmax(0,1fr)] md:grid-rows-[repeat(17,auto)] lg:grid-rows-[repeat(13,auto)] min-[1680px]:grid-rows-[repeat(10,auto)]",
  slot: "grid gap-x-5 gap-y-0.5 md:grid-flow-col md:auto-cols-[minmax(0,1fr)] md:grid-rows-[repeat(25,auto)] lg:grid-rows-[repeat(17,auto)]",
  column: "grid gap-y-1",
};

function Pill({ p, i, layout, onOpen }: { p: IndexPlace; i: number; layout: Layout; onOpen: (p: IndexPlace) => void }) {
  const column = layout === "column";
  return (
    <li className="min-w-0" style={column ? { scrollMarginTop: "calc(var(--sp-sticky-top) + var(--e09-card, 0px) + 12px)" } : undefined}>
      <button
        type="button"
        data-e09-pill
        data-e09-i={i}
        onClick={() => onOpen(p)}
        className={`e09-pill h-11 max-w-full items-center rounded-full text-left ${column ? "flex w-full gap-3" : "inline-flex align-top"}`}
      >
        <span data-e09-shape className="relative flex h-9 min-w-0 items-center gap-2 rounded-full pl-[5px] pr-4">
          <span aria-hidden="true" className="e09-bg absolute inset-0 overflow-hidden rounded-full border border-line bg-bg">
            <span className="e09-origin absolute inset-0">
              <span className="e09-circle absolute left-1/2 top-1/2 aspect-square w-[200%] rounded-full bg-accent" />
            </span>
          </span>
          <span className="tabular relative flex size-[26px] shrink-0 items-center justify-center rounded-full bg-surface-2 font-mono text-[11px] text-ink">
            {p.n}
          </span>
          <span className="relative grid min-w-0 text-[1.0625rem] font-semibold leading-tight">
            <span className="e09-off col-start-1 row-start-1 truncate text-ink">{p.name}</span>
            <span aria-hidden="true" className="e09-on col-start-1 row-start-1 truncate text-on-accent">
              {p.name}
            </span>
          </span>
        </span>
        <span className="sr-only">, </span>
        <span className={column ? `${LABEL} ml-auto shrink-0` : "sr-only"}>{p.neighborhood}</span>
        <span className="sr-only">
          . {STATUS_LABEL[p.result]}, inspected {formatDate(p.inspected)}
        </span>
      </button>
    </li>
  );
}

export default function IndexReveal() {
  const { reducedMotion: rm, isMobile, canHover, go } = useFx();
  const { H } = useSlot();
  const headingId = useId();
  const layout: Layout = isMobile ? "column" : rm || !canHover ? "slot" : "follow";

  const section = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const follower = useRef<HTMLDivElement>(null);
  const cardBox = useRef<HTMLDivElement>(null);
  const spacer = useRef<HTMLDivElement>(null);
  const viewer = useRef<ViewerApi | null>(null);
  /** Swap state: shown index, time of the last swap, pending index while throttled. */
  const sw = useRef({ shown: -1, last: -1e9, pending: -1, timer: 0 });
  const onCommit = useRef<((i: number) => void) | null>(null);

  useGSAP(
    () => {
      const ol = list.current;
      const sec = section.current;
      if (!ol || !sec) return;
      const s = sw.current;
      s.shown = layout === "follow" ? -1 : 0;
      s.last = -1e9;
      s.pending = -1;
      const pillAt = (i: number) => ol.querySelector<HTMLElement>(`[data-e09-i="${i}"]`);
      const indexOf = (t: EventTarget | null) => {
        const el = (t as Element | null)?.closest?.<HTMLElement>("[data-e09-pill]");
        return el ? Number(el.dataset.e09I) : -1;
      };
      const commit = (i: number) => {
        if (s.shown >= 0) pillAt(s.shown)?.removeAttribute("data-active");
        s.shown = i;
        s.last = performance.now();
        if (i >= 0) pillAt(i)?.setAttribute("data-active", "");
        onCommit.current?.(i);
        viewer.current?.show(i);
      };
      const request = (i: number) => {
        if (i === s.shown) {
          s.pending = -1;
          return;
        }
        const wait = MIN_SWAP - (performance.now() - s.last);
        if (wait <= 0) {
          window.clearTimeout(s.timer);
          s.timer = 0;
          s.pending = -1;
          commit(i);
          return;
        }
        s.pending = i;
        if (!s.timer)
          s.timer = window.setTimeout(() => {
            s.timer = 0;
            const p = s.pending;
            s.pending = -1;
            if (p >= 0 && p !== s.shown) commit(p);
          }, wait);
      };
      const hide = () => {
        window.clearTimeout(s.timer);
        s.timer = 0;
        s.pending = -1;
        if (s.shown >= 0) pillAt(s.shown)?.removeAttribute("data-active");
        s.shown = -1;
        viewer.current?.hide();
      };
      const cleanups: (() => void)[] = [
        () => {
          window.clearTimeout(s.timer);
          s.timer = 0;
          onCommit.current = null;
          ol.querySelectorAll("[data-active],[data-line]").forEach((el) => {
            el.removeAttribute("data-active");
            el.removeAttribute("data-line");
          });
        },
      ];
      const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement | Window, type: K, fn: (e: HTMLElementEventMap[K]) => void, opts?: AddEventListenerOptions) => {
        el.addEventListener(type, fn as EventListener, opts);
        cleanups.push(() => el.removeEventListener(type, fn as EventListener, opts));
      };

      // Hover origin for the circle fill (REF-K5): pointer position relative to the pill's centre,
      // written on enter/move and once more at the exit point; CSS eases it (500 ms ease-out).
      if (layout !== "column") {
        let last: HTMLElement | null = null;
        const setOrigin = (pill: HTMLElement, e: PointerEvent) => {
          const shape = pill.querySelector<HTMLElement>("[data-e09-shape]");
          if (!shape) return;
          const r = shape.getBoundingClientRect();
          pill.style.setProperty("--hx", `${(e.clientX - (r.left + r.width / 2)).toFixed(1)}px`);
          pill.style.setProperty("--hy", `${(e.clientY - (r.top + r.height / 2)).toFixed(1)}px`);
        };
        const track = (e: PointerEvent) => {
          if (e.pointerType === "touch") return;
          const pill = (e.target as Element | null)?.closest?.<HTMLElement>("[data-e09-pill]") ?? null;
          if (last && last !== pill) setOrigin(last, e);
          if (pill) setOrigin(pill, e);
          last = pill;
        };
        on(ol, "pointerover", track);
        on(ol, "pointermove", track);
        on(ol, "pointerleave", (e) => {
          if (last) setOrigin(last, e);
          last = null;
        });
      }

      if (layout === "follow") {
        const root = follower.current;
        const box = wrap.current;
        if (!root || !box) return () => cleanups.forEach((c) => c());
        const setX = gsap.quickSetter(root, "x", "px") as (v: number) => void;
        const setY = gsap.quickSetter(root, "y", "px") as (v: number) => void;
        const m = { px: 0, py: 0, has: false, init: false, anchored: false, x: 0, y: 0, wx: -1e9, wy: -1e9, live: false };
        const place = (x: number, y: number) => {
          m.x = x;
          m.y = y;
          m.init = true;
          if (Math.abs(x - m.wx) > 0.02 || Math.abs(y - m.wy) > 0.02) {
            setX(x);
            setY(y);
            m.wx = x;
            m.wy = y;
          }
        };
        // Keyboard: pin the photo beside the focused pill (right, else left, else below).
        const anchorTo = (i: number) => {
          const shape = pillAt(i)?.querySelector<HTMLElement>("[data-e09-shape]");
          if (!shape) return;
          const pr = shape.getBoundingClientRect();
          const wr = box.getBoundingClientRect();
          const fw = followWidth(), fh = fw * 0.6, gap = 24, vw = document.documentElement.clientWidth;
          let x: number, y = pr.top + pr.height / 2 - wr.top;
          if (pr.right + gap + fw <= vw - 12) x = pr.right + gap + fw / 2 - wr.left;
          else if (pr.left - gap - fw >= 12) x = pr.left - gap - fw / 2 - wr.left;
          else {
            x = pr.left + pr.width / 2 - wr.left;
            y = pr.bottom + gap + fh / 2 - wr.top;
          }
          place(x, y);
        };
        onCommit.current = (i) => {
          if (i >= 0 && m.anchored) anchorTo(i);
        };
        const tick = (_t: number, dt: number) => {
          if (!m.live || m.anchored || !m.has) return;
          const r = box.getBoundingClientRect();
          const tx = m.px - r.left, ty = m.py - r.top;
          if (!m.init) return place(tx, ty);
          const k = 1 - Math.exp(-dt / TAU);
          place(m.x + (tx - m.x) * k, m.y + (ty - m.y) * k);
        };
        gsap.ticker.add(tick);
        cleanups.push(() => gsap.ticker.remove(tick));
        const st = ScrollTrigger.create({
          trigger: sec,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => {
            m.live = self.isActive;
            // Warm every photo once the index is close, so hard cuts land on a decoded image.
            if (self.isActive) {
              const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
              idle(() => PHOTOS.forEach((id) => warm(id, followWidth())));
            }
          },
        });
        m.live = st.isActive;

        on(window, "pointermove", (e) => {
          if (e.pointerType === "touch") return;
          if (m.has && e.clientX === m.px && e.clientY === m.py) return;
          m.px = e.clientX;
          m.py = e.clientY;
          m.has = true;
          if (m.anchored && ol.contains(e.target as Node)) m.anchored = false;
        }, { passive: true });
        on(ol, "pointerover", (e) => {
          if (e.pointerType === "touch") return;
          const i = indexOf(e.target);
          if (i < 0) return;
          if (m.anchored) m.anchored = false;
          if (!m.has || !m.init) {
            m.px = e.clientX;
            m.py = e.clientY;
            m.has = true;
            const r = box.getBoundingClientRect();
            if (!m.init) place(m.px - r.left, m.py - r.top);
          }
          request(i);
        });
        on(ol, "pointerleave", () => {
          if (!m.anchored) hide();
        });
        on(ol, "focusin", (e) => {
          const t = e.target as HTMLElement;
          const i = indexOf(t);
          if (i < 0 || !t.matches(":focus-visible")) return;
          m.anchored = true;
          if (i === s.shown) anchorTo(i);
          request(i);
        });
        on(ol, "focusout", (e) => {
          if (ol.contains(e.relatedTarget as Node | null)) return;
          if (m.anchored) {
            m.anchored = false;
            hide();
          }
        });
      }

      if (layout === "slot") {
        on(ol, "pointerover", (e) => {
          const i = indexOf(e.target);
          if (i >= 0) request(i);
        });
        on(ol, "focusin", (e) => {
          const i = indexOf(e.target);
          if (i >= 0) request(i);
        });
      }

      if (layout === "column") {
        const card = cardBox.current;
        if (!card) return () => cleanups.forEach((c) => c());
        // The sticky slot's height sets the spacer (so the last rows clear it) and the rows'
        // scroll margin (so a focused row is never hidden under it).
        const ro = new ResizeObserver(() => {
          const h = card.offsetHeight;
          wrap.current?.style.setProperty("--e09-card", `${h}px`);
          if (spacer.current) spacer.current.style.height = `${h}px`;
        });
        ro.observe(card);
        cleanups.push(() => ro.disconnect());
        let lineAt = -1;
        const setLine = (i: number) => {
          if (i === lineAt) return;
          if (lineAt >= 0) pillAt(lineAt)?.removeAttribute("data-line");
          lineAt = i;
          if (i >= 0) pillAt(i)?.setAttribute("data-line", "");
        };
        onCommit.current = (i) => {
          const w = card.offsetWidth || 360;
          for (const j of [i + 1, i + 2, i + 3, i - 1]) {
            const p = PLACES[j];
            if (p) warm(p.photo, w);
          }
        };
        // Reading line: just under the slot. The row crossing it fills and takes the slot.
        const read = () => {
          const items = ol.children;
          if (items.length < 2) return;
          const lineY = card.getBoundingClientRect().bottom + 10;
          const top = items[0]!.getBoundingClientRect().top;
          const pitch = items[1]!.getBoundingClientRect().top - top || 48;
          const raw = Math.floor((lineY - top) / pitch);
          setLine(raw >= 0 && raw < PLACES.length ? raw : -1);
          request(Math.min(PLACES.length - 1, Math.max(0, raw)));
        };
        ScrollTrigger.create({ trigger: ol, start: "top bottom", end: "bottom top", onUpdate: read, onRefresh: read });
        on(ol, "focusin", (e) => {
          const i = indexOf(e.target);
          if (i >= 0) request(i);
        });
      }

      return () => cleanups.forEach((c) => c());
    },
    { scope: section, dependencies: [layout, rm], revertOnUpdate: true },
  );

  const open = (p: IndexPlace) => go("F3", { detail: p.id });
  const pills = PLACES.map((p, i) => <Pill key={p.id} p={p} i={i} layout={layout} onOpen={open} />);

  return (
    <section
      ref={section}
      aria-labelledby={headingId}
      data-layout={layout}
      data-rm={rm ? "" : undefined}
      className="e09 relative overflow-x-clip bg-bg px-5 py-24 md:px-12 md:py-40"
    >
      <div className="mx-auto max-w-[1600px]">
        <div className="grid gap-y-6 md:grid-cols-12 md:gap-x-8">
          <p className={`${LABEL} flex justify-between gap-4 md:col-span-12`}>
            <span>Index · A to Z</span>
            <span>
              50 of {STATS.establishments.toLocaleString("en-US")} kitchens
            </span>
          </p>
          <H id={headingId} className="fx-display text-[clamp(2.5rem,6.5vw,6.5rem)] md:col-span-8">
            Fifty kitchens on the record.
          </H>
          <p className="max-w-[62ch] text-muted md:col-span-4 md:self-end">
            Each one inspected by the City this year, listed by name. Open any of them for the full inspection story.
          </p>
        </div>

        {layout === "follow" && (
          <div ref={wrap} className="relative isolate mt-14 md:mt-20">
            <ol ref={list} role="list" aria-label="Fifty kitchens, A to Z" className={GRID.follow}>
              {pills}
            </ol>
            <Follower apiRef={viewer} rootRef={follower} />
          </div>
        )}

        {layout === "slot" && (
          <div ref={wrap} className="mt-14 grid grid-cols-12 gap-x-8 md:mt-20">
            <ol ref={list} role="list" aria-label="Fifty kitchens, A to Z" className={`${GRID.slot} col-span-8 lg:col-span-9`}>
              {pills}
            </ol>
            <div className="col-span-4 lg:col-span-3">
              <div ref={cardBox} className="sticky" style={{ top: "calc(var(--sp-sticky-top) + 24px)" }}>
                <Card apiRef={viewer} rm={rm} />
              </div>
            </div>
          </div>
        )}

        {layout === "column" && (
          <div ref={wrap} className="relative mt-12">
            <div ref={cardBox} className="sticky z-20 bg-bg pt-3" style={{ top: "var(--sp-sticky-top)" }}>
              <Card apiRef={viewer} rm={rm} />
            </div>
            <ol ref={list} role="list" aria-label="Fifty kitchens, A to Z" className={`${GRID.column} mt-1`}>
              {pills}
            </ol>
            <div ref={spacer} aria-hidden="true" />
          </div>
        )}

        <p className={`${LABEL} mt-10 md:mt-14`}>Latest published result for each kitchen</p>
      </div>
    </section>
  );
}
