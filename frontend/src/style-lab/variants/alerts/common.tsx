/** Shared state for the alerts variants: read/unread toggling, empty-state preview, history dots. */
import { useState } from "react";
import type { Alert } from "@safeplate/shared";
import { STATUS_FILL, STATUS_ICON } from "../../../components/StatusBadge";
import { useAnnounce } from "../../../lib/announce";
import { formatDate, formatMonth, STATUS_LABEL } from "../../../lib/format";
import { alerts as mockAlerts, follows as mockFollows, inspections } from "../../../mocks";
import { EmptyPlate } from "../shared";

export function useAlertsState() {
  const announce = useAnnounce();
  const [alerts, setAlerts] = useState<Alert[]>(mockAlerts);
  const [empty, setEmpty] = useState(false);
  const unread = alerts.filter((a) => !a.isRead).length;
  const markRead = (id: number) => {
    setAlerts((prev) => {
      const next = prev.map((a) => (a.alertId === id ? { ...a, isRead: true } : a));
      const n = next.filter((a) => !a.isRead).length;
      announce(`Marked as read. ${n} unread ${n === 1 ? "alert" : "alerts"}.`);
      return next;
    });
  };
  const markAll = () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, isRead: true })));
    announce("All alerts marked as read.");
  };
  return {
    alerts: empty ? [] : alerts,
    follows: empty ? [] : mockFollows,
    unread: empty ? 0 : unread,
    markRead,
    markAll,
    empty,
    setEmpty,
  };
}

export const alertSentence = (a: Alert) => {
  const v = inspections[a.licenseNo]?.find((i) => i.inspectionId === a.inspectionId)?.violations ?? [];
  const critical = v.filter((x) => x.severity === 3).length;
  return `${STATUS_LABEL[a.result.category]} at its ${formatDate(a.inspectionDate)} inspection with ${v.length} violation${v.length === 1 ? "" : "s"}${critical ? ` (${critical} critical)` : ""}.`;
};

export function EmptyToggle({ empty, onChange }: { empty: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" aria-pressed={empty} onClick={() => onChange(!empty)} className="inline-flex h-11 items-center rounded-full border-2 border-dashed border-line-strong px-4 text-sm font-semibold">
      {empty ? "Show sample data" : "Show empty state"}
    </button>
  );
}

export function EmptyState({ title, body, cta }: { title: string; body: string; cta: string }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-line-strong px-6 py-12 text-center">
      <EmptyPlate className="w-40" />
      <p className="mt-4 text-xl font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-muted">{body}</p>
      <a href="#main" className="mt-6 inline-flex h-12 items-center rounded-full bg-primary px-5 font-semibold text-on-primary">{cta}</a>
    </div>
  );
}

/** Last few results as shape-coded dots, with the full sequence in text. */
export function HistoryDots({ licenseNo, max = 4 }: { licenseNo: string; max?: number }) {
  const h = (inspections[licenseNo] ?? []).slice(0, max);
  return (
    <div>
      <p className="sr-only">Recent results: {h.map((i) => `${STATUS_LABEL[i.result.category]} ${formatMonth(i.date)}`).join(", ")}</p>
      <ol aria-hidden="true" className="flex flex-row-reverse justify-end gap-1.5">
        {h.map((i) => {
          const Icon = STATUS_ICON[i.result.category];
          return (
            <li key={i.inspectionId} className="grid size-7 place-items-center rounded-full text-bg" style={{ background: STATUS_FILL[i.result.category] }} title={`${STATUS_LABEL[i.result.category]} · ${formatMonth(i.date)}`}>
              <Icon size={15} strokeWidth={2.75} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}
