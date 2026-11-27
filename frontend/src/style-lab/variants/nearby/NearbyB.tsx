/** Nearby B · Map First: T05 floating search pill, T07 shared-element row→card, T14 mono labels. */
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Search, X } from "lucide-react";
import type { NearbyEstablishment } from "@safeplate/shared";
import { BottomSheet } from "../../../components/BottomSheet";
import { LazyMap } from "../../../components/LazyMap";
import { Logo } from "../../../components/Logo";
import { StatusBadge } from "../../../components/StatusBadge";
import { spring } from "../../../design/motion";
import { formatDate, formatDistance, RISK_BAND_LABEL, riskBand } from "../../../lib/format";
import { useIsDesktop } from "../../../lib/useMedia";
import { inspections } from "../../../mocks";
import { displayName, mono } from "../shared";
import { countText, FilterChips, LocateButton, MapCredit, NearbyRow, useNearby } from "./common";

function DetailCard({ e, onClose }: { e: NearbyEstablishment; onClose: () => void }) {
  const reduce = useReducedMotion();
  const last = inspections[e.licenseNo]?.[0];
  return (
    <motion.article layoutId={`nB-${e.licenseNo}`} transition={reduce ? { duration: 0 } : spring.layout} className="rounded-3xl border-2 border-primary bg-surface p-5" aria-labelledby={`nB-t-${e.licenseNo}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`${mono} text-muted`}>{formatDistance(e.distanceM)} · Lic. {e.licenseNo}</p>
          <h3 id={`nB-t-${e.licenseNo}`} className="mt-1 text-xl font-semibold">{displayName(e)}</h3>
        </div>
        <button type="button" onClick={onClose} aria-label={`Close ${displayName(e)} details`} className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-line-strong">
          <X aria-hidden="true" size={18} />
        </button>
      </div>
      <p className="mt-1 text-sm text-muted">{e.address}, {e.neighborhood}</p>
      {e.latestResult && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <StatusBadge category={e.latestResult.category} variant="large" />
          <p className="text-sm">
            Inspected <span className="font-semibold tabular">{formatDate(e.latestResult.date)}</span>
            <br />
            {last ? `${last.violations.length} violation${last.violations.length === 1 ? "" : "s"} recorded` : null}
          </p>
        </div>
      )}
      {e.riskScore != null && (
        <p className="mt-4 text-sm">
          <span className="font-semibold">Risk estimate {e.riskScore}/100</span> ({RISK_BAND_LABEL[riskBand(e.riskScore)].toLowerCase()}). SafePlate's estimate, not an official rating.
        </p>
      )}
      <a href="#main" className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-on-primary">
        Full history <ArrowRight aria-hidden="true" size={16} />
      </a>
    </motion.article>
  );
}

export default function NearbyB() {
  const desktop = useIsDesktop();
  const reduce = useReducedMotion();
  const s = useNearby();
  const sel = s.items.find((e) => e.licenseNo === s.selected) ?? null;

  const list = (
    <LayoutGroup id="nB">
      <AnimatePresence initial={false}>{sel && <DetailCard key={sel.licenseNo} e={sel} onClose={() => s.setSelected(null)} />}</AnimatePresence>
      <ul className="mt-3 flex flex-col gap-2" aria-label="Nearby restaurants (same results as the map)">
        {s.items
          .filter((e) => e.licenseNo !== s.selected)
          .map((e) => (
            <motion.li key={e.licenseNo} layoutId={`nB-${e.licenseNo}`} transition={reduce ? { duration: 0 } : spring.layout}>
              <NearbyRow e={e} selected={false} onSelect={() => s.setSelected(e.licenseNo)} monoDistance />
            </motion.li>
          ))}
      </ul>
    </LayoutGroup>
  );

  const searchPill = (
    <form role="search" onSubmit={(e) => e.preventDefault()} className="flex h-14 w-full max-w-xl items-center gap-2 rounded-full border border-line bg-surface pl-3 pr-1.5 shadow-[0_10px_30px_rgb(0_0_0/0.15)]">
      <span className="hidden md:block"><Logo withWordmark={false} /></span>
      <label htmlFor="nB-q" className="sr-only">Search nearby restaurants</label>
      <Search aria-hidden="true" size={18} className="shrink-0 text-muted" />
      <input id="nB-q" type="search" placeholder="Search nearby" className="h-11 min-w-0 flex-1 bg-transparent placeholder:text-muted" />
      <LocateButton compact className="size-11 shrink-0 px-0" />
    </form>
  );
  const status = <p role="status" className={`${mono} text-muted`}>{countText(s.items.length)}</p>;

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <main id="main" tabIndex={-1} className="relative h-dvh overflow-hidden outline-none">
        <h1 className="sr-only">Nearby restaurants</h1>
        <LazyMap className="absolute inset-0" items={s.items} center={s.center} selected={s.selected} onSelect={s.setSelected} />
        <div className="pointer-events-none absolute inset-x-0 top-4 z-[460] flex justify-center px-3 [&>*]:pointer-events-auto">{searchPill}</div>
        {desktop ? (
          <section aria-labelledby="nB-h" className="absolute bottom-4 left-4 top-24 z-[450] flex w-[400px] flex-col rounded-3xl border border-line bg-bg/95 shadow-2xl backdrop-blur">
            <div className="flex flex-col gap-3 border-b border-line p-5">
              <h2 id="nB-h" className="text-xl font-semibold">Results</h2>
              {status}
              <FilterChips value={s.filter} onChange={s.setFilter} />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4" data-lenis-prevent>
              {list}
              <MapCredit />
            </div>
          </section>
        ) : (
          <BottomSheet title="Results" initial="peek" summary={<div className="flex flex-col gap-2">{status}<FilterChips value={s.filter} onChange={s.setFilter} /></div>}>
            {list}
            <MapCredit />
          </BottomSheet>
        )}
      </main>
    </>
  );
}
