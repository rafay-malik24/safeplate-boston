/** Shared state and pieces for the Nearby variants (mock of sp_nearby from the demo location). */
import { motion, useReducedMotion } from "motion/react";
import { LocateFixed } from "lucide-react";
import { useMemo, useState } from "react";
import type { NearbyEstablishment, ResultCategory } from "@safeplate/shared";
import { StatusBadge } from "../../../components/StatusBadge";
import { spring } from "../../../design/motion";
import { useAnnounce } from "../../../lib/announce";
import { formatDate, formatDistance, RISK_BAND_LABEL, riskBand } from "../../../lib/format";
import { DEMO_LOCATION, nearby } from "../../../mocks";
import { displayName, mono } from "../shared";

export type Filter = "all" | Extract<ResultCategory, "pass" | "conditional" | "fail">;
export const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pass", label: "Pass" },
  { id: "conditional", label: "Conditional" },
  { id: "fail", label: "Fail" },
];

export function useNearby(maxMeters = Infinity) {
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<string | null>(null);
  const items = useMemo(
    () => nearby.filter((e) => e.distanceM <= maxMeters && (filter === "all" || e.latestResult?.category === filter)),
    [filter, maxMeters],
  );
  return { filter, setFilter, selected, setSelected, items, center: DEMO_LOCATION };
}

export const countText = (n: number) => `${n} ${n === 1 ? "place" : "places"} near ${DEMO_LOCATION.label}`;

/** Filter chips: radio-like toggle buttons; the active chip pops (T09). */
export function FilterChips({ value, onChange, className = "" }: { value: Filter; onChange: (f: Filter) => void; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div role="group" aria-label="Filter by latest result" className={`flex gap-2 overflow-x-auto pb-1 ${className}`} data-lenis-prevent>
      {FILTERS.map((f) => (
        <motion.button
          key={f.id}
          type="button"
          aria-pressed={value === f.id}
          onClick={() => onChange(f.id)}
          animate={value === f.id && !reduce ? { scale: [1, 1.08, 1] } : { scale: 1 }}
          transition={spring.pop}
          className={`h-11 shrink-0 rounded-full border-2 px-4 text-sm font-semibold ${value === f.id ? "border-primary bg-primary text-on-primary" : "border-line-strong bg-surface"}`}
        >
          {f.label}
        </motion.button>
      ))}
    </div>
  );
}

/** "Check where I am": in the real app this asks for location on tap only; the lab uses a demo location. */
export function LocateButton({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const announce = useAnnounce();
  return (
    <button
      type="button"
      onClick={() => announce(`Showing results near ${DEMO_LOCATION.label}.`)}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-on-accent ${className}`}
    >
      <LocateFixed aria-hidden="true" size={18} />
      {compact ? <span className="sr-only">Check where I am</span> : "Check where I am"}
    </button>
  );
}

/** One result row: a select button (pairs with the map) plus the full text equivalent of its marker. */
export function NearbyRow({ e, selected, onSelect, monoDistance = false }: { e: NearbyEstablishment; selected: boolean; onSelect: () => void; monoDistance?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`flex w-full flex-col gap-2 rounded-2xl border-2 p-4 text-left transition-transform duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] [@media(hover:hover)]:hover:-translate-y-0.5 ${selected ? "border-primary bg-surface" : "border-transparent bg-surface"}`}
    >
      <span className="flex w-full items-start justify-between gap-3">
        <span className="text-base font-semibold leading-snug">{displayName(e)}</span>
        <span className={monoDistance ? `${mono} shrink-0 pt-1 text-muted` : "shrink-0 text-sm text-muted"}>{formatDistance(e.distanceM)}</span>
      </span>
      <span className="text-sm text-muted">{e.address}, {e.neighborhood}</span>
      {e.latestResult && (
        <span className="flex w-full flex-wrap items-center justify-between gap-2">
          <StatusBadge category={e.latestResult.category} />
          <span className="text-sm text-muted">
            <span className="tabular">{formatDate(e.latestResult.date)}</span>
            {e.riskScore != null && <> · Risk {e.riskScore} ({RISK_BAND_LABEL[riskBand(e.riskScore)].toLowerCase()})</>}
          </span>
        </span>
      )}
    </button>
  );
}

export function MapCredit() {
  return <p className="mt-6 text-xs text-muted">Map data © OpenStreetMap contributors. Inspection data: City of Boston, Analyze Boston. Student project; not affiliated with the City.</p>;
}
