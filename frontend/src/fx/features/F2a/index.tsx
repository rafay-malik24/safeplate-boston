/**
 * F2a "Contact Sheet": Search as a monochrome index of Boston kitchens
 * (REF-BF2a, BEINGS talent directory by Grafik, Awwwards SOTD + Developer Award 2025).
 *
 * Signature: every dish photo sits in grey, so the only colour in the grid is each card's result
 * sticker. Point at a card and its whole cell drifts toward the cursor (0.25 × the offset, critically
 * damped, ω 14 in / 8 out) while the photo blooms into colour and grows 1.09× (BEINGS's authored 300 ms
 * ease-out) and a round "follow" button pops in (200 ms ease-out). Filter pills recolour in 100 ms; the
 * grid re-sorts with GSAP Flip (300 ms ease-out, leavers fade in 150 ms). On phones the row crossing the
 * middle of the screen blooms instead, and the follow button is always shown.
 */
import { useLenis } from "lenis/react";
import { Check, ChevronDown, Plus, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { STATUS_ICON, StatusBadge } from "../../../components/StatusBadge";
import { useAnnounce } from "../../../lib/announce";
import { DATA_CREDIT, HEADLINES } from "../../kit/copy";
import { useFx } from "../../kit/env";
import { gsap } from "../../kit/gsap";
import { Photo } from "../../kit/Photo";
import { useSlot } from "../../kit/slot";
import {
  activeCount,
  applyFilters,
  CATEGORIES,
  DEFAULT_FILTERS,
  fmt,
  NEIGHBORHOOD_LIST,
  PLACES,
  plural,
  SORT_LABEL,
  TOTAL,
  type Filters,
  type Place,
  type ResultFilter,
  type Sort,
} from "./data";
import { DRIFT, Flip, FLIP, HOVER } from "./ease";

const PAGE = 24;
const DESK_COLS = [3, 4, 5, 6];
const PHONE_COLS = [1, 2, 3];
const label = "font-mono text-xs uppercase tracking-[0.08em] text-muted";

const RESULT_PILLS: { value: ResultFilter; text: string }[] = [
  { value: "all", text: "All" },
  { value: "pass", text: "Pass" },
  { value: "conditional", text: "Conditional" },
  { value: "fail", text: "Fail" },
];

/** BEINGS's authored transitions, verbatim timing (see ease.ts). */
const CSS = `
.f2a .f2a-pill{transition:background-color ${HOVER.pillMs}ms ease,color ${HOVER.pillMs}ms ease}
.f2a .f2a-photo{filter:grayscale(1);transform-origin:50% 50%;transition:transform ${HOVER.photoMs}ms ease-out,filter ${HOVER.photoMs}ms ease-out}
.f2a .f2a-follow{transform:scale(0);transition:transform ${HOVER.buttonMs}ms ease-out}
.f2a .f2a-cell:hover,.f2a .f2a-cell:focus-within{z-index:2}
@media (hover:hover) and (pointer:fine){
.f2a .f2a-card:hover .f2a-photo{transform:scale(${HOVER.scale});filter:grayscale(0)}
.f2a .f2a-card:hover .f2a-follow{transform:scale(1)}
.f2a .f2a-card:hover .f2a-name{text-decoration:underline;text-underline-offset:.18em;text-decoration-thickness:1px}
}
.f2a .f2a-card:focus-within .f2a-photo,.f2a [data-bloom] .f2a-photo{transform:scale(${HOVER.scale});filter:grayscale(0)}
.f2a .f2a-card:focus-within .f2a-follow,.f2a .f2a-follow[aria-pressed="true"],.f2a.f2a-touch .f2a-follow{transform:scale(1)}
.f2a.f2a-rm .f2a-photo{transform:none!important}
.f2a .f2a-open:focus-visible{outline:none}
.f2a .f2a-open:focus-visible::after{outline:3px solid var(--sp-focus);outline-offset:4px}
.f2a .f2a-cell{scroll-margin-top:calc(var(--sp-sticky-top,0px) + var(--f2a-bar,0px) + 12px)}
.f2a input[type=range].f2a-range{-webkit-appearance:none;appearance:none;background:transparent;height:44px;cursor:pointer}
.f2a .f2a-range::-webkit-slider-runnable-track{height:32px;border-radius:999px;background:linear-gradient(var(--sp-bg),var(--sp-bg)) center/calc(100% - 28px) 1px no-repeat,var(--sp-text)}
.f2a .f2a-range::-moz-range-track{height:32px;border-radius:999px;background:linear-gradient(var(--sp-bg),var(--sp-bg)) center/calc(100% - 28px) 1px no-repeat,var(--sp-text)}
.f2a .f2a-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:18px;height:18px;margin-top:7px;border-radius:2px;background:var(--sp-bg);border:0}
.f2a .f2a-range::-moz-range-thumb{width:18px;height:18px;border-radius:2px;background:var(--sp-bg);border:0}
.f2a select.f2a-select{-webkit-appearance:none;appearance:none}
`;

/** Result count that rolls digit by digit (Motion; decorative, the live region carries the text). */
function Roll({ value }: { value: number }) {
  const digits = String(value).split("");
  return (
    <span aria-hidden="true" className="inline-flex font-mono tabular-nums">
      {digits.map((d, i) => (
        <span key={digits.length - i} className="relative inline-block h-[1.15em] w-[1ch] overflow-hidden">
          <AnimatePresence initial={false}>
            <motion.span
              key={d}
              className="absolute inset-0 leading-[1.15em]"
              initial={{ y: "100%" }}
              animate={{ y: "0%" }}
              exit={{ y: "-100%" }}
              transition={{ duration: HOVER.photoMs / 1000, ease: [0, 0, 0.58, 1] }}
            >
              {d}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

function Card({
  p,
  following,
  onFollow,
  onOpen,
  Hn,
  cols,
  phone,
}: {
  p: Place;
  following: boolean;
  onFollow: (p: Place) => void;
  onOpen: (p: Place) => void;
  Hn: "h3" | "h4";
  cols: number;
  phone: boolean;
}) {
  const nameId = useId();
  const descId = useId();
  const width = phone ? "w-full" : cols >= 5 ? "w-[84%]" : "w-[72%]";
  return (
    <article className="f2a-card relative" aria-labelledby={nameId}>
      <div className={`relative mx-auto aspect-[3/4] ${width}`}>
        <div className="f2a-photo absolute inset-0 overflow-hidden bg-surface-2">
          <Photo
            id={p.photo}
            decorative
            sizes={phone ? `${Math.round(100 / cols)}vw` : `${Math.round((cols >= 5 ? 84 : 72) / cols)}vw`}
            className="block h-full w-full"
            imgClassName="h-full w-full object-cover"
          />
        </div>
        <span className="absolute left-2 top-2 z-[2]">
          <StatusBadge category={p.result} variant="plain" />
        </span>
        <button
          type="button"
          aria-pressed={following}
          aria-label={`Follow ${p.name}`}
          onClick={() => onFollow(p)}
          className="f2a-follow absolute bottom-0 right-0 z-[3] grid h-11 w-11 place-items-center rounded-full"
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-accent text-on-accent ring-2 ring-bg">
            {following ? <Check aria-hidden="true" size={17} strokeWidth={2.75} /> : <Plus aria-hidden="true" size={18} strokeWidth={2.75} />}
          </span>
        </button>
      </div>
      <div className={`mx-auto mt-3 ${width}`}>
        <div className="flex items-baseline justify-between gap-3">
          <Hn id={nameId} className="min-w-0 text-[0.95rem] font-semibold leading-snug md:text-base">
            <button
              type="button"
              onClick={() => onOpen(p)}
              aria-describedby={descId}
              className="f2a-open f2a-name text-left after:absolute after:inset-0 after:content-['']"
            >
              {p.name}
            </button>
          </Hn>
          <span className="shrink-0 font-mono text-xs">{fmt.date(p)}</span>
        </div>
        <p className="mt-1 text-sm text-muted">
          {p.street} · {p.neighborhood}
        </p>
        <p className="mt-0.5 text-sm text-muted">
          Est. risk <span className="font-mono text-ink">{p.risk}</span> · {fmt.band(p)}
        </p>
        <span id={descId} className="sr-only">
          {`Latest result ${fmt.status(p)}, inspected ${fmt.date(p)}. Risk ${p.risk} of 100, ${fmt.band(p)}, SafePlate's estimate. Opens the inspection record.`}
        </span>
      </div>
    </article>
  );
}

function SelectField({ id, text, value, onChange, children }: { id: string; text: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className={label}>
        {text}
      </label>
      <span className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="f2a-select h-11 w-full min-w-[11rem] rounded-[4px] bg-ink pl-3 pr-9 text-sm font-semibold uppercase tracking-[0.02em] text-bg"
        >
          {children}
        </select>
        <ChevronDown aria-hidden="true" size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-bg" />
      </span>
    </div>
  );
}

export default function F2a() {
  const { reducedMotion, isMobile, canHover, go } = useFx();
  const { H, H2 } = useSlot();
  const Hn = H2 === "h2" ? "h3" : "h4";
  const announce = useAnnounce();
  const lenis = useLenis();

  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [visible, setVisible] = useState(PAGE);
  const [density, setDensity] = useState(1);
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [following, setFollowing] = useState<Set<string>>(() => new Set());
  const [live, setLive] = useState("");

  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLUListElement>(null);
  const ghosts = useRef<HTMLDivElement>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const qInput = useRef<HTMLInputElement>(null);
  const searchBtn = useRef<HTMLButtonElement>(null);
  const pending = useRef<{ state: Flip.FlipState; scroll: boolean; hadFocus: boolean } | null>(null);
  const lastFlip = useRef<gsap.core.Timeline | null>(null);
  const focusAfter = useRef<string | null>(null);

  const ids = { q: useId(), adv: useId(), hood: useId(), viol: useId(), rMin: useId(), rMax: useId(), sort: useId(), dens: useId(), results: useId() };

  const colsList = isMobile ? PHONE_COLS : DESK_COLS;
  const di = Math.min(density, colsList.length - 1);
  const cols = colsList[di]!;

  const results = useMemo(() => applyFilters(PLACES, filters), [filters]);
  const shown = results.slice(0, visible);
  const counts = useMemo(() => {
    const base = applyFilters(PLACES, { ...filters, result: "all" });
    return {
      all: base.length,
      pass: base.filter((p) => p.result === "pass").length,
      conditional: base.filter((p) => p.result === "conditional").length,
      fail: base.filter((p) => p.result === "fail").length,
    } as Record<ResultFilter, number>;
  }, [filters]);
  const nActive = activeCount(filters);

  /** Record where every cell is before React re-renders (First of FLIP). */
  const capture = useCallback(
    (scroll: boolean) => {
      if (reducedMotion || !grid.current) return;
      const cells = grid.current.querySelectorAll<HTMLElement>("[data-cell]");
      const state = Flip.getState(cells, { props: "opacity" });
      // Finish an in-flight flip after measuring, so the new one starts from what was on screen.
      lastFlip.current?.progress(1).kill();
      lastFlip.current = null;
      pending.current = { state, scroll, hadFocus: !!grid.current.contains(document.activeElement) };
    },
    [reducedMotion],
  );

  const update = useCallback(
    (patch: Partial<Filters>) => {
      capture(true);
      setFilters((f) => ({ ...f, ...patch }));
      setVisible(PAGE);
    },
    [capture],
  );

  // Last, Invert, Play: runs after every commit that captured a state.
  useLayoutEffect(() => {
    const job = pending.current;
    pending.current = null;
    const g = grid.current;
    if (!job || !g) return;
    if (job.scroll) {
      const stickyTop = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sp-sticky-top")) || 0;
      const barH = isMobile ? 0 : (bar.current?.offsetHeight ?? 0);
      const top = g.getBoundingClientRect().top;
      if (top < stickyTop + barH - 1) {
        const y = Math.max(0, window.scrollY + top - stickyTop - barH);
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
      }
    }
    // Leavers: React already removed them; fade a copy out where it stood (150 ms).
    const layer = ghosts.current;
    if (layer) {
      for (const s of job.state.elementStates) {
        const el = s.element as HTMLElement;
        const b = s.bounds;
        if (el.isConnected || b.bottom < 0 || b.top > window.innerHeight) continue;
        const copy = el.cloneNode(true) as HTMLElement;
        copy.removeAttribute("data-cell");
        Object.assign(copy.style, { position: "fixed", left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px`, margin: "0", transform: "none" });
        layer.appendChild(copy);
        gsap.to(copy, { opacity: 0, duration: FLIP.leave, ease: "F2a-out", onComplete: () => copy.remove() });
      }
    }
    const cells = g.querySelectorAll<HTMLElement>("[data-cell]");
    lastFlip.current = Flip.from(job.state, {
      targets: cells,
      duration: FLIP.move,
      ease: "F2a-out",
      onEnter: (els) => gsap.fromTo(els, { opacity: 0 }, { opacity: 1, duration: FLIP.enter, ease: "F2a-out" }),
    });
    if (job.hadFocus && !g.contains(document.activeElement)) resultsHeading.current?.focus({ preventScroll: true });
  });

  // Move focus to the first card of a newly shown page.
  useEffect(() => {
    const id = focusAfter.current;
    if (!id) return;
    focusAfter.current = null;
    grid.current?.querySelector<HTMLButtonElement>(`[data-id="${id}"] .f2a-open`)?.focus();
  }, [visible]);

  // Polite count announcement (debounced so typing doesn't chatter).
  useEffect(() => {
    const q = filters.q.trim();
    const msg = `${plural(results.length, "kitchen")} ${results.length === 1 ? "matches" : "match"}${q ? ` “${q}”` : ""}.`;
    const t = window.setTimeout(() => setLive(msg), 450);
    return () => window.clearTimeout(t);
  }, [results.length, filters]);

  // Bar height → scroll-margin for focused cards (focus never hides under the sticky bar).
  useEffect(() => {
    const b = bar.current;
    const r = root.current;
    if (!b || !r) return;
    const ro = new ResizeObserver(() => r.style.setProperty("--f2a-bar", isMobile ? "0px" : `${b.offsetHeight}px`));
    ro.observe(b);
    return () => ro.disconnect();
  }, [isMobile]);

  // Cursor drift: the cell under the pointer moves toward it by 0.25 × the offset from its centre,
  // on a critically damped spring (measured ω 14 entering, 8 returning to rest).
  useEffect(() => {
    const g = grid.current;
    if (!g || !canHover || reducedMotion) return;
    type S = { x: number; y: number; vx: number; vy: number; inner: HTMLElement };
    const live = new Map<HTMLElement, S>();
    let hovered: HTMLElement | null = null;
    let px = 0, py = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = e.clientX;
      py = e.clientY;
      const cell = (e.target as Element | null)?.closest?.<HTMLElement>("[data-cell]") ?? null;
      hovered = cell && g.contains(cell) ? cell : null;
      if (hovered && !live.has(hovered)) {
        const inner = hovered.querySelector<HTMLElement>(".f2a-drift");
        if (inner) live.set(hovered, { x: 0, y: 0, vx: 0, vy: 0, inner });
      }
    };
    const onOut = () => (hovered = null);
    const tick = (_t: number, dtMs: number) => {
      if (!live.size) return;
      let dt = Math.min(dtMs, 64) / 1000;
      for (const [cell, s] of live) {
        let tx = 0, ty = 0, w: number = DRIFT.omegaLeave;
        if (cell === hovered && cell.isConnected) {
          const r = cell.getBoundingClientRect();
          if (px >= r.left && px <= r.right && py >= r.top && py <= r.bottom) {
            tx = DRIFT.k * (px - (r.left + r.width / 2));
            ty = DRIFT.k * (py - (r.top + r.height / 2));
            w = DRIFT.omegaEnter;
          } else hovered = null;
        }
        // Semi-implicit Euler in ≤ 8 ms steps: x'' = ω²(target − x) − 2ωx' (critically damped).
        let left = dt;
        while (left > 0) {
          const h = Math.min(left, 0.008);
          s.vx += (w * w * (tx - s.x) - 2 * w * s.vx) * h;
          s.vy += (w * w * (ty - s.y) - 2 * w * s.vy) * h;
          s.x += s.vx * h;
          s.y += s.vy * h;
          left -= h;
        }
        const rest = tx === 0 && ty === 0 && Math.abs(s.x) < 0.05 && Math.abs(s.y) < 0.05 && Math.abs(s.vx) < 0.5 && Math.abs(s.vy) < 0.5;
        if (rest || !cell.isConnected) {
          s.inner.style.transform = "";
          live.delete(cell);
        } else s.inner.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0)`;
      }
      dt = 0;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onOut);
    gsap.ticker.add(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onOut);
      gsap.ticker.remove(tick);
      for (const s of live.values()) s.inner.style.transform = "";
    };
  }, [canHover, reducedMotion]);

  // Phones: the row crossing the middle of the screen blooms into colour (scroll stands in for hover).
  useEffect(() => {
    const g = grid.current;
    if (!g || canHover) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => (e.target as HTMLElement).toggleAttribute("data-bloom", e.isIntersecting)),
      { rootMargin: "-44% 0px -44% 0px" },
    );
    g.querySelectorAll("[data-cell]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [canHover, shown]);

  const toggleFollow = useCallback(
    (p: Place) => {
      setFollowing((prev) => {
        const next = new Set(prev);
        const on = !next.has(p.id);
        if (on) next.add(p.id);
        else next.delete(p.id);
        announce(`${on ? "Following" : "Stopped following"} ${p.name}. ${plural(next.size, "place")} followed.`);
        return next;
      });
    },
    [announce],
  );
  const open = useCallback((p: Place) => go("F3", { detail: p.id }), [go]);

  const showMore = () => {
    capture(false);
    focusAfter.current = results[visible]?.id ?? null;
    setVisible((v) => v + PAGE);
  };

  const clearAll = () => update({ ...DEFAULT_FILTERS });

  const toggleSearch = () => {
    if (searchOpen) {
      setSearchOpen(false);
      return;
    }
    setSearchOpen(true);
    requestAnimationFrame(() => qInput.current?.focus());
  };

  const q = filters.q.trim();
  const phone = isMobile;

  return (
    <div ref={root} className={`f2a relative bg-bg text-ink ${reducedMotion ? "f2a-rm" : ""} ${canHover ? "" : "f2a-touch"}`}>
      <style>{CSS}</style>

      <header className="mx-auto max-w-[1600px] px-5 pb-10 pt-8 md:px-12 md:pb-16 md:pt-12">
        <div className="flex items-center justify-between gap-4">
          <p className={label}>02 / Search · {TOTAL} kitchens on file</p>
          <button
            type="button"
            onClick={() => go("F5")}
            className="inline-flex h-11 items-center rounded-[4px] px-1 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-ink underline-offset-4 hover:underline"
          >
            Following ({following.size})
          </button>
        </div>
        <H className="fx-display mt-6 max-w-[13ch] text-[clamp(3.25rem,9.6vw,10rem)] md:mt-10">{HEADLINES.search}</H>
        <div className="mt-8 grid gap-6 md:mt-12 md:grid-cols-12">
          <p className="max-w-[54ch] indent-[2.5em] text-lg leading-relaxed md:col-span-6 md:col-start-5 md:text-xl">
            Every kitchen the City inspects, laid out like a contact sheet. Photos stay grey until you point at one, so the first colour on
            every card is its latest result. Dish photos are illustrative; risk is SafePlate's estimate from the last 24 months.
          </p>
          <p className={`${label} self-end md:col-span-3 md:col-start-10 md:text-right`}>Data: City of Boston, Analyze Boston</p>
        </div>
      </header>

      {/* Control bar (sticky on desktop): result pills, collapsible search, more filters, count, density. */}
      <div ref={bar} className="z-20 border-y border-ink bg-bg md:sticky" style={{ top: "var(--sp-sticky-top, 0px)" }}>
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-3 gap-y-3 px-5 py-3 md:px-12">
          <fieldset className="m-0 flex min-w-0 flex-wrap gap-1.5 border-0 p-0">
            <legend className="sr-only">Latest result</legend>
            {RESULT_PILLS.map((o) => {
              const Icon = o.value === "all" ? null : STATUS_ICON[o.value];
              const on = filters.result === o.value;
              return (
                <label key={o.value} className="relative">
                  <input
                    type="radio"
                    name={`${ids.q}-result`}
                    value={o.value}
                    checked={on}
                    onChange={() => update({ result: o.value })}
                    className="peer sr-only"
                  />
                  <span
                    className={`f2a-pill inline-flex h-11 cursor-pointer select-none items-center gap-1.5 rounded-[4px] px-3 text-sm font-bold uppercase tracking-[0.02em] peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus ${
                      on ? "bg-accent text-on-accent" : "bg-ink text-bg"
                    }`}
                  >
                    {Icon && <Icon aria-hidden="true" size={15} strokeWidth={2.5} />}
                    {o.text}
                    <span className="font-mono text-[0.7rem] font-semibold opacity-80">{counts[o.value]}</span>
                  </span>
                </label>
              );
            })}
          </fieldset>

          <div className={`flex h-11 items-center rounded-full bg-ink text-bg ${searchOpen ? "w-[min(20rem,100%)] pl-4" : "w-11"}`}>
            <label htmlFor={ids.q} className="sr-only">
              Search by name, street, or neighborhood
            </label>
            <input
              ref={qInput}
              id={ids.q}
              type="search"
              hidden={!searchOpen}
              value={filters.q}
              onChange={(e) => update({ q: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setSearchOpen(false);
                  searchBtn.current?.focus();
                }
              }}
              placeholder="Name, street, neighborhood"
              autoComplete="off"
              className="h-9 min-w-0 flex-1 rounded-sm bg-transparent text-sm font-semibold text-bg placeholder:text-bg/75"
            />
            <button
              ref={searchBtn}
              type="button"
              aria-expanded={searchOpen}
              aria-controls={ids.q}
              aria-label={searchOpen ? "Hide search" : "Search"}
              onClick={toggleSearch}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full"
            >
              <Search aria-hidden="true" size={18} strokeWidth={2.5} />
            </button>
          </div>

          <button
            type="button"
            aria-expanded={moreOpen}
            aria-controls={ids.adv}
            onClick={() => setMoreOpen((o) => !o)}
            className="inline-flex h-11 items-center gap-1.5 px-2 text-sm font-semibold underline-offset-4 hover:underline"
          >
            {moreOpen ? "Fewer filters" : "More filters"}
            {nActive > 0 && <span className="rounded-full bg-ink px-1.5 font-mono text-xs text-bg">{nActive}</span>}
          </button>

          <div className="ml-auto flex flex-wrap items-center gap-x-5 gap-y-2">
            <p className="flex items-baseline gap-1.5 text-sm font-semibold">
              <Roll value={results.length} />
              <span aria-hidden="true">{results.length === 1 ? "kitchen" : "kitchens"}</span>
              <span className="sr-only">{plural(results.length, "kitchen")}</span>
            </p>
            <div className="flex items-center gap-2">
              <label htmlFor={ids.dens} className={label}>
                Density
              </label>
              <input
                id={ids.dens}
                type="range"
                min={0}
                max={colsList.length - 1}
                step={1}
                value={di}
                aria-valuetext={`${cols} per row`}
                onChange={(e) => setDensity(Number(e.target.value))}
                className="f2a-range w-28 md:w-40"
              />
              <span className="w-[4.5ch] font-mono text-xs">{cols}/row</span>
            </div>
          </div>
        </div>

        <div id={ids.adv} hidden={!moreOpen} className="border-t border-line">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-end gap-x-4 gap-y-4 px-5 py-4 md:px-12">
            <SelectField id={ids.hood} text="Neighborhood" value={filters.neighborhood} onChange={(v) => update({ neighborhood: v })}>
              <option value="">All neighborhoods</option>
              {NEIGHBORHOOD_LIST.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </SelectField>
            <SelectField id={ids.viol} text="Violation cited" value={filters.violation} onChange={(v) => update({ violation: v })}>
              <option value="">Any category</option>
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.label}
                </option>
              ))}
            </SelectField>
            <fieldset className="m-0 min-w-0 border-0 p-0">
              <legend className={label}>Risk, SafePlate's estimate</legend>
              <div className="mt-1 flex flex-wrap items-center gap-x-3">
                <label htmlFor={ids.rMin} className="sr-only">
                  Lowest risk
                </label>
                <input
                  id={ids.rMin}
                  type="range"
                  min={0}
                  max={100}
                  value={filters.risk[0]}
                  onChange={(e) => update({ risk: [Math.min(Number(e.target.value), filters.risk[1]), filters.risk[1]] })}
                  className="f2a-range w-32"
                />
                <label htmlFor={ids.rMax} className="sr-only">
                  Highest risk
                </label>
                <input
                  id={ids.rMax}
                  type="range"
                  min={0}
                  max={100}
                  value={filters.risk[1]}
                  onChange={(e) => update({ risk: [filters.risk[0], Math.max(Number(e.target.value), filters.risk[0])] })}
                  className="f2a-range w-32"
                />
                <output htmlFor={`${ids.rMin} ${ids.rMax}`} className="font-mono text-sm">
                  {filters.risk[0]}–{filters.risk[1]}
                </output>
              </div>
            </fieldset>
            <SelectField id={ids.sort} text="Sort by" value={filters.sort} onChange={(v) => update({ sort: v as Sort })}>
              {(Object.keys(SORT_LABEL) as Sort[]).map((s) => (
                <option key={s} value={s}>
                  {SORT_LABEL[s]}
                </option>
              ))}
            </SelectField>
            <button
              type="button"
              onClick={clearAll}
              disabled={nActive === 0 && !q}
              className="inline-flex h-11 items-center gap-1.5 px-2 text-sm font-semibold underline underline-offset-4 disabled:no-underline disabled:opacity-60"
            >
              <X aria-hidden="true" size={16} strokeWidth={2.5} />
              Clear all
            </button>
          </div>
        </div>
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {live}
        </p>
      </div>

      <section aria-labelledby={ids.results} className="mx-auto max-w-[1600px] px-1 pb-16 md:px-6 md:pb-24">
        <H2 id={ids.results} ref={resultsHeading} tabIndex={-1} className="sr-only">
          Results
        </H2>
        <div ref={ghosts} aria-hidden="true" inert className="pointer-events-none fixed inset-0 z-10 overflow-hidden" />
        <ul ref={grid} className="grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {shown.map((p) => (
            <li key={p.id} data-cell="" data-id={p.id} className="f2a-cell relative px-3 py-7 md:px-6 md:py-11">
              <div className="f2a-drift">
                <Card p={p} following={following.has(p.id)} onFollow={toggleFollow} onOpen={open} Hn={Hn} cols={cols} phone={phone} />
              </div>
            </li>
          ))}
        </ul>
        {shown.length === 0 && (
          <div className="px-4 py-24 md:px-6">
            <p className="fx-display text-[clamp(1.75rem,3.5vw,3rem)]">No kitchens match{q ? ` “${q}”` : ""}.</p>
            <p className="mt-3 max-w-[52ch] text-muted">Try a wider risk range, another neighborhood, or fewer filters.</p>
            <button type="button" onClick={clearAll} className="mt-6 inline-flex h-11 items-center rounded-[4px] bg-ink px-4 text-sm font-bold uppercase text-bg">
              Clear all filters
            </button>
          </div>
        )}
        {results.length > visible && (
          <div className="mt-6 flex flex-wrap items-center gap-4 px-4 md:px-6">
            <button type="button" onClick={showMore} className="inline-flex h-12 items-center rounded-[4px] bg-ink px-5 text-sm font-bold uppercase tracking-[0.02em] text-bg">
              Show {Math.min(PAGE, results.length - visible)} more
            </button>
            <span className={label}>
              {visible} of {results.length} shown
            </span>
          </div>
        )}
        <p className="mt-14 px-4 text-sm text-muted md:px-6">{DATA_CREDIT}</p>
      </section>
    </div>
  );
}
