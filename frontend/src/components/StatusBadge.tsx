import { CircleCheck, CircleHelp, OctagonX, Store, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ResultCategory } from "@safeplate/shared";
import { STATUS_LABEL } from "../lib/format";

/** Distinct silhouettes per status (circle / triangle / octagon) so shape alone also differs. */
export const STATUS_ICON: Record<ResultCategory, LucideIcon> = {
  pass: CircleCheck,
  conditional: TriangleAlert,
  fail: OctagonX,
  closed: Store,
  other: CircleHelp,
};

const SOFT: Record<ResultCategory, string> = {
  pass: "bg-pass-bg text-pass-fg",
  conditional: "bg-cond-bg text-cond-fg",
  fail: "bg-fail-bg text-fail-fg",
  closed: "bg-surface-2 text-ink",
  other: "bg-surface-2 text-ink",
};
const TEXT: Record<ResultCategory, string> = {
  pass: "text-pass-fg",
  conditional: "text-cond-fg",
  fail: "text-fail-fg",
  closed: "text-ink",
  other: "text-ink",
};

interface Props {
  category: ResultCategory;
  /** soft = tinted pill; plain = icon + label inline; large = hero display. */
  variant?: "soft" | "plain" | "large";
  label?: string;
  className?: string;
}

/** Status is never color alone: always an icon with a text label. */
export function StatusBadge({ category, variant = "soft", label, className = "" }: Props) {
  const Icon = STATUS_ICON[category];
  const text = label ?? STATUS_LABEL[category];
  if (variant === "plain")
    return (
      <span className={`inline-flex items-center gap-1.5 font-semibold ${TEXT[category]} ${className}`}>
        <Icon aria-hidden="true" size={18} strokeWidth={2.25} />
        {text}
      </span>
    );
  if (variant === "large")
    return (
      <span className={`inline-flex items-center gap-3 rounded-2xl px-4 py-3 text-2xl font-semibold ${SOFT[category]} ${className}`}>
        <Icon aria-hidden="true" size={30} strokeWidth={2.25} />
        {text}
      </span>
    );
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold ${SOFT[category]} ${className}`}>
      <Icon aria-hidden="true" size={16} strokeWidth={2.5} />
      {text}
    </span>
  );
}

/** Solid status color class for graphics (markers, gauge, timeline dots). */
export const STATUS_FILL: Record<ResultCategory, string> = {
  pass: "var(--sp-pass)",
  conditional: "var(--sp-cond)",
  fail: "var(--sp-fail)",
  closed: "var(--sp-muted)",
  other: "var(--sp-muted)",
};
