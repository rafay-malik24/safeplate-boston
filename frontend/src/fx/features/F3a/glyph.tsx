/**
 * Result glyphs for charts (F3a timeline, F3b calendar): the same silhouettes as the status
 * badges (circle = pass, triangle = conditional, octagon = fail) so a mark never relies on color.
 * Decorative: the text next to it (or the control's name) always says the result.
 */
import type { ResultCategory } from "@safeplate/shared";
import { STATUS_FILL } from "../../../components/StatusBadge";

const OCT = "M7.1 1.5h5.8l4.1 4.1v5.8l-4.1 4.1H7.1L3 11.4V5.6z";

export function ResultGlyph({ category, size = 12, className = "", ring = false }: { category: ResultCategory; size?: number; className?: string; ring?: boolean }) {
  const fill = STATUS_FILL[category];
  const stroke = ring ? "var(--sp-bg)" : "none";
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 20 17" className={`shrink-0 overflow-visible ${className}`}>
      {category === "pass" && <circle cx="10" cy="8.5" r="7" fill={fill} stroke={stroke} strokeWidth={ring ? 2 : 0} />}
      {category === "conditional" && <path d="M10 1.2 18.4 15.8H1.6z" fill={fill} stroke={stroke} strokeWidth={ring ? 2 : 0} strokeLinejoin="round" />}
      {category === "fail" && <path d={OCT} fill={fill} stroke={stroke} strokeWidth={ring ? 2 : 0} />}
      {(category === "closed" || category === "other") && <rect x="3" y="1.5" width="14" height="14" rx="2" fill={fill} stroke={stroke} strokeWidth={ring ? 2 : 0} />}
    </svg>
  );
}
