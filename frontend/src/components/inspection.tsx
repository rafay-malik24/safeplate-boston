/** Inspection timeline and violation groupings, shared by the detail variants. */
import type { Inspection, Severity, Violation } from "@safeplate/shared";
import { formatDate, SEVERITY_LABEL } from "../lib/format";
import { StatusBadge, STATUS_FILL } from "./StatusBadge";

export function groupBySeverity(violations: Violation[]) {
  const groups: Record<Severity, Violation[]> = { 3: [], 2: [], 1: [] };
  for (const v of violations) groups[v.severity].push(v);
  return ([3, 2, 1] as Severity[]).map((s) => ({ severity: s, label: SEVERITY_LABEL[s], items: groups[s] }));
}

/** Severity pips: filled count conveys severity alongside the text label (never color alone). */
export function SeverityPips({ severity }: { severity: Severity }) {
  return (
    <span aria-hidden="true" className="inline-flex gap-0.5">
      {[1, 2, 3].map((i) => (
        <span key={i} className={`size-2 rounded-full border border-ink ${i <= severity ? "bg-ink" : "bg-transparent"}`} />
      ))}
    </span>
  );
}

export function ViolationGroups({ violations, headingLevel = 3 }: { violations: Violation[]; headingLevel?: 3 | 4 }) {
  const H = `h${headingLevel}` as "h3" | "h4";
  if (!violations.length) return <p className="text-muted">No violations recorded at this inspection.</p>;
  return (
    <div className="flex flex-col gap-5">
      {groupBySeverity(violations)
        .filter((g) => g.items.length)
        .map((g) => (
          <div key={g.severity}>
            <H className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider">
              <SeverityPips severity={g.severity} />
              {g.label} <span className="text-muted">({g.items.length})</span>
            </H>
            <ul className="mt-2 divide-y divide-line rounded-xl border border-line bg-surface">
              {g.items.map((v) => (
                <li key={v.id} className="px-4 py-3">
                  <p className="font-medium">{v.description}</p>
                  <p className="mt-0.5 text-sm text-muted">
                    {v.category[0]!.toUpperCase() + v.category.slice(1)} · Code {v.code}
                    {v.status ? ` · ${v.status}` : ""}
                  </p>
                  {v.comments && <p className="mt-1 text-sm">{v.comments}</p>}
                </li>
              ))}
            </ul>
          </div>
        ))}
    </div>
  );
}

/** Vertical timeline: shape-coded dot + date + result + violation count. */
export function Timeline({ items, onSelect, selectedId }: { items: Inspection[]; onSelect?: (id: number) => void; selectedId?: number }) {
  return (
    <ol className="relative flex flex-col gap-1">
      {items.map((it, i) => (
        <li key={it.inspectionId} className="relative flex gap-4 pl-1">
          <div className="flex flex-col items-center" aria-hidden="true">
            <span className="mt-4 size-3.5 rounded-full ring-4 ring-bg" style={{ background: STATUS_FILL[it.result.category] }} />
            {i < items.length - 1 && <span className="w-0.5 flex-1 bg-line-strong/50" />}
          </div>
          {onSelect ? (
            <button
              type="button"
              onClick={() => onSelect(it.inspectionId)}
              aria-pressed={selectedId === it.inspectionId}
              className={`mb-1 flex min-h-11 flex-1 flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left ${selectedId === it.inspectionId ? "bg-surface-2" : "hover:bg-surface-2"}`}
            >
              <span className="font-semibold tabular">{formatDate(it.date)}</span>
              <span className="flex items-center gap-3">
                <span className="text-sm text-muted">{it.violations.length} violation{it.violations.length === 1 ? "" : "s"}</span>
                <StatusBadge category={it.result.category} />
              </span>
            </button>
          ) : (
            <div className="mb-1 flex flex-1 flex-wrap items-center justify-between gap-2 px-3 py-2.5">
              <span className="font-semibold tabular">{formatDate(it.date)}</span>
              <span className="flex items-center gap-3">
                <span className="text-sm text-muted">{it.violations.length} violation{it.violations.length === 1 ? "" : "s"}</span>
                <StatusBadge category={it.result.category} />
              </span>
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

export function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-semibold">
      <span aria-hidden="true" className="tracking-tight">{"★".repeat(rating)}<span className="text-line-strong">{"★".repeat(5 - rating)}</span></span>
      <span className="sr-only">{rating} out of 5 stars</span>
    </span>
  );
}
