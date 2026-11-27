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

/** Sticker tint + label color per status (DDR-011: badges are light stickers in both themes). */
const SOFT: Record<ResultCategory, string> = {
  pass: "bg-pass-bg text-pass-fg",
  conditional: "bg-cond-bg text-cond-fg",
  fail: "bg-fail-bg text-fail-fg",
  closed: "bg-surface-2 text-ink",
  other: "bg-surface-2 text-ink",
};
/** Icon in the solid status color (≥ 3:1 on its own tint). */
const ICON: Record<ResultCategory, string> = {
  pass: "text-pass",
  conditional: "text-cond",
  fail: "text-fail",
  closed: "text-ink",
  other: "text-ink",
};

interface Props {
  category: ResultCategory;
  /** soft = sticker pill; plain = compact sticker; large = hero display sticker. */
  variant?: "soft" | "plain" | "large";
  label?: string;
  className?: string;
}

/**
 * Status is never color alone: always an icon with a text label, on the status's own light tint
 * ("sticker"), so it reads the same on any palette, theme, or photo, and never looks like the brand
 * accent.
 */
export function StatusBadge({ category, variant = "soft", label, className = "" }: Props) {
  const Icon = STATUS_ICON[category];
  const text = label ?? STATUS_LABEL[category];
  if (variant === "large")
    return (
      <span className={`inline-flex items-center gap-3 rounded-2xl px-4 py-3 text-2xl font-semibold ${SOFT[category]} ${className}`}>
        <Icon aria-hidden="true" size={30} strokeWidth={2.25} className={ICON[category]} />
        {text}
      </span>
    );
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${variant === "plain" ? "px-2 py-0.5 text-sm" : "px-2.5 py-1 text-sm"} ${SOFT[category]} ${className}`}>
      <Icon aria-hidden="true" size={16} strokeWidth={2.5} className={ICON[category]} />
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
