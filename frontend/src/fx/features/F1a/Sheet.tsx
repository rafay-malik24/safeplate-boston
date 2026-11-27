/**
 * F1a phone detail sheet (REF-BF1a mobile: tap a store card → the page dims and a photo-topped card
 * sheet rises from the bottom). Modal dialog: focus moves in, Tab stays inside, Escape and the close
 * button dismiss it, focus returns to the card (parent). Expand/Collapse buttons are the single-pointer
 * alternative to dragging the handle (WCAG 2.5.7).
 */
import { ArrowUpRight, ChevronDown, ChevronUp, MapPin, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { StatusBadge } from "../../../components/StatusBadge";
import { gsap, useGSAP } from "../../kit/gsap";
import { Photo } from "../../kit/Photo";
import { fmt, type Origin, type Place } from "./data";
import { mirrored, SHEET } from "./ease";

const PHOTO_H = 200;
const label = "font-mono text-xs uppercase tracking-[0.08em] text-muted";

function sizes() {
  const vh = window.innerHeight;
  const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sp-sticky-top")) || 0) + 16;
  const H = vh - top - 16;
  const P = Math.min(H, Math.max(420, Math.round(vh * 0.63)));
  return { vh, top, H, P };
}

export function StoreSheet({
  place: p,
  origin,
  reducedMotion,
  headingTag: H2,
  onClosed,
  onShowOnMap,
  onOpenRecord,
}: {
  place: Place;
  origin: Origin;
  reducedMotion: boolean;
  headingTag: "h2" | "h3";
  onClosed: () => void;
  onShowOnMap?: () => void;
  onOpenRecord: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [dims, setDims] = useState(sizes);
  const [full, setFull] = useState(false);
  const closing = useRef(false);
  const drag = useRef<number | null>(null);

  useLayoutEffect(() => {
    const on = () => setDims(sizes());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  const { contextSafe } = useGSAP(
    () => {
      const d = sizes();
      const peekY = d.H - d.P;
      if (reducedMotion) {
        gsap.set(sheet.current, { y: peekY });
        gsap.fromTo([scrim.current, sheet.current], { opacity: 0 }, { opacity: 1, duration: 0.12, ease: "none" });
        return;
      }
      gsap
        .timeline()
        // As measured: the dim layer mounts at 0.5 with the sheet (+16 ms) and deepens to 1 over 383 ms.
        .set(scrim.current, { opacity: 0.5 }, SHEET.delay + SHEET.dimLag)
        .to(scrim.current, { opacity: 1, duration: SHEET.dimRest, ease: "F1a-dim" }, SHEET.delay + SHEET.dimLag)
        .fromTo(sheet.current, { y: d.vh - d.top }, { y: peekY, duration: SHEET.duration, ease: "F1a-sheet" }, SHEET.delay)
        // The locator's hover zoom, played once as the photo lands (1.1 → 1, 1000 ms circ-out).
        .fromTo(photo.current, { scale: 1.1 }, { scale: 1, duration: 1, ease: "F1a-circ" }, SHEET.delay);
    },
    { scope: root },
  );

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, []);

  const close = contextSafe(() => {
    if (closing.current) return;
    closing.current = true;
    if (reducedMotion) {
      gsap.to([scrim.current, sheet.current], { opacity: 0, duration: 0.12, ease: "none", onComplete: onClosed });
      return;
    }
    const d = sizes();
    gsap
      .timeline({ onComplete: onClosed })
      .to(sheet.current, { y: d.vh - d.top, duration: SHEET.duration, ease: mirrored("F1a-sheet") }, 0)
      .to(scrim.current, { opacity: 0, duration: SHEET.duration, ease: mirrored("F1a-dim") }, 0.08);
  });

  const setExpanded = contextSafe((next: boolean) => {
    const d = sizes();
    if (next) setFull(true);
    gsap.to(sheet.current, {
      y: next ? 0 : d.H - d.P,
      duration: reducedMotion ? 0 : SHEET.duration,
      ease: "F1a-sheet",
      onComplete: () => {
        if (!next) setFull(false);
      },
    });
  });

  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
        return;
      }
      if (e.key !== "Tab" || !sheet.current) return;
      const f = [...sheet.current.querySelectorAll<HTMLElement>("button, [href], [tabindex]:not([tabindex='-1'])")].filter((n) => !n.hasAttribute("disabled"));
      if (!f.length) return;
      const first = f[0]!, last = f[f.length - 1]!;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === title.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    },
    [close],
  );

  const onDown = (e: PointerEvent) => {
    drag.current = e.clientY;
  };
  const onUp = (e: PointerEvent) => {
    if (drag.current == null) return;
    const dy = e.clientY - drag.current;
    drag.current = null;
    if (dy < -32 && !full) setExpanded(true);
    else if (dy > 32) {
      if (full) setExpanded(false);
      else close();
    }
  };

  const bodyMax = (full ? dims.H : dims.P) - PHOTO_H;
  const titleId = `f1a-sheet-${p.id}`;

  return (
    <div ref={root} className="fixed inset-0 z-[900]" onKeyDown={onKeyDown}>
      <div ref={scrim} className="absolute inset-0 bg-bg/80" style={{ opacity: 0 }} onClick={close} aria-hidden="true" />
      <div
        ref={sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-lenis-prevent
        className="absolute inset-x-[18px] overflow-hidden rounded-[22px] border border-line-strong bg-surface"
        style={{ top: dims.top, height: dims.H, transform: `translateY(${dims.vh}px)` }}
      >
        <div className="relative overflow-hidden bg-surface-2" style={{ height: PHOTO_H }}>
          <div ref={photo} className="absolute inset-0">
            <Photo id={p.photo} decorative sizes="92vw" className="block h-full w-full" imgClassName="h-full w-full object-cover" />
          </div>
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-surface from-15% via-surface/80 via-45% to-transparent" />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 flex h-9 touch-none justify-center pt-2.5"
            onPointerDown={onDown}
            onPointerUp={onUp}
            onPointerCancel={() => (drag.current = null)}
          >
            <span className="h-1.5 w-11 rounded-full bg-bg/85" />
          </div>
          <div className="absolute inset-x-5 bottom-4">
            <p className={label}>
              <span className="text-ink">{fmt.dist(p)}</span> · {p.area}
            </p>
            <H2 ref={title} id={titleId} tabIndex={-1} className="fx-display mt-1 text-[2rem] outline-none focus-visible:outline-3 focus-visible:outline-focus">
              {p.name}
            </H2>
          </div>
          <button
            type="button"
            onClick={close}
            className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-accent text-on-accent"
            aria-label={`Close ${p.name} details`}
          >
            <X aria-hidden="true" size={20} strokeWidth={2.5} />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pb-6 pt-4" style={{ maxHeight: bodyMax }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge category={p.result} />
              <span className="font-mono text-sm text-ink">Inspected {fmt.date(p)}</span>
            </div>
            <button
              type="button"
              aria-expanded={full}
              onClick={() => setExpanded(!full)}
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line-strong px-4 text-sm font-semibold text-ink"
            >
              {full ? <ChevronDown aria-hidden="true" size={16} /> : <ChevronUp aria-hidden="true" size={16} />}
              {full ? "Collapse" : "Expand"}
            </button>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4">
            <div>
              <dt className={label}>Risk score</dt>
              <dd className="mt-1 text-lg font-semibold">{fmt.risk(p)}</dd>
            </div>
            <div>
              <dt className={label}>Last visit</dt>
              <dd className="mt-1">{fmt.violations(p)}</dd>
            </div>
            <div>
              <dt className={label}>Distance</dt>
              <dd className="mt-1">
                {fmt.dist(p)} from {origin.demo ? origin.label : "you"}
              </dd>
            </div>
            <div>
              <dt className={label}>License</dt>
              <dd className="mt-1 font-mono">{p.id}</dd>
            </div>
          </dl>
          <div className="mt-6 grid gap-3">
            <button type="button" onClick={onOpenRecord} className="inline-flex h-12 items-center justify-between rounded-full bg-primary pl-5 pr-2 font-semibold text-on-primary">
              Open full record
              <span className="grid h-9 w-9 place-items-center rounded-full bg-on-primary text-primary">
                <ArrowUpRight aria-hidden="true" size={18} />
              </span>
            </button>
            {onShowOnMap && (
              <button type="button" onClick={onShowOnMap} className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-line-strong font-semibold text-ink">
                <MapPin aria-hidden="true" size={18} /> Show on the map
              </button>
            )}
          </div>
          <p className="mt-6 max-w-[62ch] text-sm text-muted">
            Latest result from the City's most recent routine inspection. The risk score weighs the last 24 months, recent visits counting most.
          </p>
        </div>
      </div>
    </div>
  );
}
