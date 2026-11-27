/**
 * F1a "Shopfront Grid": Nearby as a photo-card locator beside a sticky pin map
 * (REF-BF1a, Grab&Go store locator by Bürocratik, Awwwards SOTD + Developer Award 2024).
 *
 * Signature: hovering (or focusing) a card zooms its photo 1 → 1.1 while the name lifts 23.4 px to
 * uncover the last visit's violation count, on Grab&Go's authored 1000 ms cubic-bezier(0.075, 0.82,
 * 0.165, 1); the card's pin rises on the same curve. Selecting a card or pin glides the map to it
 * (0.6 s, same curve) and lands an info card above the pin whose photo settles 1.1 → 1. On phones
 * the map steps aside (List / Map) and the card opens a dimmed bottom sheet on the measured timing.
 */
import { motion } from "motion/react";
import { ArrowUpRight, List, LocateFixed, MapIcon, X } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { StatusBadge } from "../../../components/StatusBadge";
import { useAnnounce } from "../../../lib/announce";
import { CTA, DATA_CREDIT, HEADLINES } from "../../kit/copy";
import { useFx } from "../../kit/env";
import { gsap, useGSAP } from "../../kit/gsap";
import { Photo } from "../../kit/Photo";
import { useSlot } from "../../kit/slot";
import { fmt, nearbyPlaces, useLocate, type Place } from "./data";
import { HOVER_CSS, HOVER_MS, LIFT_PX } from "./ease";
import { PIN_CSS, PinMap } from "./PinMap";
import { StoreSheet } from "./Sheet";

const COUNT = 20;
const label = "font-mono text-xs uppercase tracking-[0.08em] text-muted";
const radius = "rounded-[clamp(12px,1.4vw,22px)]";

/** Card hover/selection CSS: the reference's authored transition, verbatim timing. */
const CARD_CSS = `
.f1a-card .f1a-zoom,.f1a-card .f1a-lift{transition:transform ${HOVER_MS}ms ${HOVER_CSS}}
.f1a-card .f1a-reveal{transition:opacity 200ms linear}
@media (hover:hover){.f1a-card:hover .f1a-zoom{transform:scale(1.1)}.f1a-card:hover .f1a-lift{transform:translateY(-${LIFT_PX}px)}.f1a-card:hover .f1a-reveal{opacity:1}}
.f1a-card:focus-visible .f1a-zoom,.f1a-card[aria-pressed="true"] .f1a-zoom{transform:scale(1.1)}
.f1a-card:focus-visible .f1a-lift,.f1a-card[aria-pressed="true"] .f1a-lift{transform:translateY(-${LIFT_PX}px)}
.f1a-card:focus-visible .f1a-reveal,.f1a-card[aria-pressed="true"] .f1a-reveal{opacity:1}
.f1a-rm .f1a-card .f1a-zoom,.f1a-rm .f1a-card .f1a-lift{transform:none!important;transition:none}
`;

function Card({
  p,
  selected,
  phone,
  nearest,
  onPick,
  onHot,
  refCb,
}: {
  p: Place;
  selected: boolean;
  phone: boolean;
  /** The closest place opens the grid at double width (desktop) with a "Closest" tag. */
  nearest: boolean;
  onPick: (id: string) => void;
  onHot: (id: string | null) => void;
  refCb: (el: HTMLButtonElement | null) => void;
}) {
  return (
    <li className={nearest && !phone ? "lg:col-span-2" : undefined}>
      <button
        ref={refCb}
        type="button"
        aria-pressed={selected}
        onClick={() => onPick(p.id)}
        onMouseEnter={() => onHot(p.id)}
        onMouseLeave={() => onHot(null)}
        onFocus={() => onHot(p.id)}
        onBlur={() => onHot(null)}
        className={`f1a-card group relative block w-full overflow-hidden bg-surface-2 text-left ${radius} ${phone ? "aspect-[354/196]" : nearest ? "aspect-[227/196] lg:aspect-[470/236]" : "aspect-[227/196]"}`}
      >
        <span className="f1a-zoom absolute inset-0 block">
          <Photo id={p.photo} decorative sizes={phone ? "92vw" : nearest ? "(max-width: 1279px) 45vw, 40vw" : "(max-width: 1279px) 40vw, 20vw"} className="block h-full w-full" imgClassName="h-full w-full object-cover" />
        </span>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-bg from-25% via-bg/85 via-50% to-transparent" />
        <span className="absolute left-3 top-3">
          <StatusBadge category={p.result} variant="plain" />
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-bg px-2.5 py-1 font-mono text-xs font-semibold text-ink">
          {nearest && <span className="uppercase tracking-[0.08em] text-muted">Closest · </span>}
          {fmt.dist(p)}
        </span>
        <span className="absolute inset-x-4 bottom-3 block">
          <span className="f1a-lift block">
            <span className={`fx-display block text-ink ${nearest && !phone ? "text-[clamp(1.6rem,2.4vw,2.6rem)]" : "text-[clamp(1.3rem,1.55vw,1.6rem)]"}`}>{p.name}</span>
            <span className="mt-1 block font-mono text-xs uppercase tracking-[0.06em] text-ink">
              {fmt.date(p)} · Risk {p.risk}
            </span>
          </span>
          <span className="f1a-reveal absolute inset-x-0 bottom-0 block translate-y-[0.1rem] text-sm text-muted opacity-0">
            {fmt.violations(p)} · {p.area}
          </span>
        </span>
      </button>
    </li>
  );
}

/** Info card pinned above the selected pin (desktop). Arrives like the hovered card it came from. */
function InfoCard({ p, H2, reducedMotion, onClose, onOpen }: { p: Place; H2: "h2" | "h3"; reducedMotion: boolean; onClose: () => void; onOpen: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useGSAP(
    () => {
      if (reducedMotion) {
        gsap.fromTo(root.current, { opacity: 0 }, { opacity: 1, duration: 0.12, ease: "none" });
        return;
      }
      gsap
        .timeline()
        .fromTo(root.current, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none" }, 0)
        .fromTo(root.current, { y: LIFT_PX }, { y: 0, duration: 1, ease: "F1a-circ" }, 0)
        .fromTo(".f1a-info-photo", { scale: 1.1 }, { scale: 1, duration: 1, ease: "F1a-circ" }, 0);
    },
    { scope: root, dependencies: [p.id], revertOnUpdate: true },
  );
  return (
    <div className="pointer-events-auto absolute bottom-[74px] left-0 w-[18.5rem] -translate-x-1/2">
      <div ref={root} role="group" aria-labelledby={titleId} className="overflow-hidden rounded-[18px] border border-line-strong bg-bg shadow-[0_18px_40px_-18px_rgb(0_0_0/0.45)]">
        <div className="relative h-36 overflow-hidden bg-surface-2">
          <div className="f1a-info-photo absolute inset-0">
            <Photo id={p.photo} decorative sizes="300px" className="block h-full w-full" imgClassName="h-full w-full object-cover" />
          </div>
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-bg from-15% via-bg/80 via-45% to-transparent" />
          <H2 id={titleId} className="fx-display absolute inset-x-4 bottom-2.5 pr-10 text-[1.6rem] text-ink">
            {p.name}
          </H2>
          <button type="button" onClick={onClose} aria-label={`Close ${p.name} details`} className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full bg-bg text-ink">
            <X aria-hidden="true" size={18} strokeWidth={2.5} />
          </button>
        </div>
        <div className="px-4 pb-4 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge category={p.result} />
            <span className="font-mono text-sm">{fmt.date(p)}</span>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
            <div>
              <dt className={label}>Risk score</dt>
              <dd className="font-semibold">{fmt.risk(p)}</dd>
            </div>
            <div>
              <dt className={label}>Distance</dt>
              <dd>{fmt.dist(p)}</dd>
            </div>
          </dl>
          <p className="mt-2 text-sm text-muted">{fmt.violations(p)}</p>
          <button type="button" onClick={onOpen} className="mt-3 flex w-full items-center gap-3 rounded-full text-left font-semibold">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-on-primary">
              <ArrowUpRight aria-hidden="true" size={18} />
            </span>
            Open full record
          </button>
        </div>
      </div>
      <span aria-hidden="true" className="absolute -bottom-[7px] left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-b border-r border-line-strong bg-bg" />
    </div>
  );
}

export default function F1a() {
  const { reducedMotion, isMobile, go, settings } = useFx();
  const { H, H2 } = useSlot();
  const announce = useAnnounce();
  const { origin, status, locate } = useLocate();
  const places = useMemo(() => nearbyPlaces(origin, COUNT), [origin]);
  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const [selected, setSelected] = useState<string | null>(null);
  const [hot, setHot] = useState<string | null>(null);
  const [view, setView] = useState<"list" | "map">("list");
  const [sheetId, setSheetId] = useState<string | null>(null);
  const cards = useRef(new Map<string, HTMLButtonElement>());
  const returnFocus = useRef<HTMLElement | null>(null);
  const far = places[places.length - 1];
  const where = origin.demo ? `${origin.label} (demo location)` : "your location";
  const sel = selected ? byId.get(selected) : undefined;
  const sheetPlace = sheetId ? byId.get(sheetId) : undefined;

  useEffect(() => {
    setSelected(null);
    setSheetId(null);
  }, [places]);

  const say = useCallback((p: Place) => announce(`${p.name}: ${fmt.status(p)}, inspected ${fmt.date(p)}, risk ${p.risk}, ${fmt.dist(p)} away.`), [announce]);

  const pick = useCallback(
    (id: string, from: "list" | "map") => {
      const p = byId.get(id);
      if (!p) return;
      setSelected(id);
      if (isMobile) {
        returnFocus.current = document.activeElement as HTMLElement | null;
        setSheetId(id);
        return;
      }
      say(p);
      if (from === "map") cards.current.get(id)?.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" });
    },
    [byId, isMobile, reducedMotion, say],
  );

  const closeInfo = useCallback(() => {
    const id = selected;
    setSelected(null);
    if (id && document.activeElement?.closest(".f1a-map")) cards.current.get(id)?.focus({ preventScroll: false });
  }, [selected]);

  // Escape closes the desktop info card.
  useEffect(() => {
    if (isMobile || !selected) return;
    const on = (e: globalThis.KeyboardEvent) => e.key === "Escape" && closeInfo();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [isMobile, selected, closeInfo]);

  const open = (id: string) => go("F3", { detail: id });
  const theme = settings.theme;
  const mapLabel = `Map of ${places.length} places near ${origin.demo ? origin.label : "you"}. Pins are buttons; the list has the same places.`;

  const header = (
    <div className="max-w-[40rem]">
      <p className={label}>01 / Nearby</p>
      <H className="fx-display mt-4 text-[clamp(2.75rem,5.2vw,5.25rem)]">{HEADLINES.nearby}</H>
      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <p className="inline-flex items-center gap-2 text-ink">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-focus ring-4 ring-focus/20" />
          Near {where}
        </p>
        <button type="button" onClick={locate} className="inline-flex h-11 items-center gap-2 rounded-full border border-line-strong px-4 text-sm font-semibold text-ink">
          <LocateFixed aria-hidden="true" size={16} /> {CTA.locate}
        </button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm text-muted">
        {status}
      </p>
    </div>
  );

  const list = (phone: boolean) => (
    <section aria-labelledby="f1a-list-h" className="mt-8">
      <H2 id="f1a-list-h" className={`${label} flex flex-wrap justify-between gap-2 border-t border-line pt-3`}>
        <span>
          {places.length} places within {far ? fmt.dist(far) : "1 mi"}
        </span>
        <span>Nearest first</span>
      </H2>
      <ul className={`mt-4 grid gap-3 ${phone ? "" : "gap-4 lg:grid-cols-2"}`}>
        {places.map((p, i) => (
          <Card
            key={p.id}
            p={p}
            phone={phone}
            nearest={i === 0}
            selected={selected === p.id}
            onPick={(id) => pick(id, "list")}
            onHot={setHot}
            refCb={(el) => {
              if (el) cards.current.set(p.id, el);
              else cards.current.delete(p.id);
            }}
          />
        ))}
      </ul>
      <p className="mt-10 max-w-[62ch] text-sm text-muted">{DATA_CREDIT}</p>
    </section>
  );

  const css = <style>{PIN_CSS + CARD_CSS}</style>;

  if (isMobile)
    return (
      <div className={`relative px-5 pb-16 pt-24 ${reducedMotion ? "f1a-rm" : ""}`}>
        {css}
        <div inert={!!sheetPlace}>
          {header}
          <div role="group" aria-label="View" className="mt-4 inline-flex rounded-full border border-line-strong p-1">
            {(["list", "map"] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className="relative h-11 rounded-full px-5 font-semibold">
                {view === v && <motion.span layoutId="f1a-seg" className="absolute inset-0 rounded-full bg-ink" transition={{ duration: 0.5, ease: [0.075, 0.82, 0.165, 1] }} />}
                <span className={`relative inline-flex items-center gap-2 ${view === v ? "text-bg" : "text-ink"}`}>
                  {v === "list" ? <List aria-hidden="true" size={16} /> : <MapIcon aria-hidden="true" size={16} />}
                  {v === "list" ? "List" : "Map"}
                </span>
              </button>
            ))}
          </div>
          {view === "list" ? (
            list(true)
          ) : (
            <>
              <PinMap
                places={places}
                origin={origin}
                selected={selected}
                hot={hot}
                onPick={(id) => pick(id, "map")}
                onHot={setHot}
                reducedMotion={reducedMotion}
                theme={theme}
                label={mapLabel}
                anchorY={0.24}
                className={`-mx-5 mt-6 h-[72svh] min-h-[420px]`}
              />
              <p className="mt-4 text-sm text-muted">Every pin is also in the list view, with the same details.</p>
              <p className="mt-6 max-w-[62ch] text-sm text-muted">{DATA_CREDIT}</p>
            </>
          )}
        </div>
        {sheetPlace && (
          <StoreSheet
            key={sheetPlace.id}
            place={sheetPlace}
            origin={origin}
            reducedMotion={reducedMotion}
            headingTag={H2}
            onOpenRecord={() => open(sheetPlace.id)}
            onShowOnMap={
              view === "list"
                ? () => {
                    returnFocus.current = null;
                    setSheetId(null);
                    setView("map");
                  }
                : undefined
            }
            onClosed={() => {
              setSheetId(null);
              const back = returnFocus.current;
              returnFocus.current = null;
              requestAnimationFrame(() => back?.isConnected && back.focus({ preventScroll: true }));
            }}
          />
        )}
      </div>
    );

  return (
    <div className={`relative grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:grid-cols-[minmax(0,40rem)_minmax(0,1fr)] ${reducedMotion ? "f1a-rm" : ""}`}>
      {css}
      <div className="px-5 pb-16 pt-24 md:px-12 md:pt-28">
        {header}
        {list(false)}
      </div>
      <div className="relative border-l border-line">
        <div className="sticky top-[var(--sp-sticky-top)] h-[calc(100svh-var(--sp-sticky-top))]">
          <PinMap
            places={places}
            origin={origin}
            selected={selected}
            hot={hot}
            onPick={(id) => pick(id, "map")}
            onHot={setHot}
            reducedMotion={reducedMotion}
            theme={theme}
            label={mapLabel}
            anchorY={0.74}
            className="h-full w-full"
          >
            {sel && <InfoCard key={sel.id} p={sel} H2={H2} reducedMotion={reducedMotion} onClose={closeInfo} onOpen={() => open(sel.id)} />}
          </PinMap>
        </div>
      </div>
    </div>
  );
}
