/**
 * Formatting shared by the UI kit (pure). Dates are calendar dates (YYYY-MM-DD, no time-zone shift).
 * Risk bands follow the design lab (design-lab/app.js BANDS): Very low · Low · Moderate · Elevated · High.
 */
import type { ResultCategory } from "@safeplate/shared";

/** The data's as-of date (mock "now" = Nov 1, 2026). No date in the app is later than the "as of" line. */
export const AS_OF_ISO = "2026-11-01";
export const AS_OF_LABEL = "Nov 1, 2026";
export const AS_OF_YEAR = 2026;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const parts = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return { y: y ?? 1970, m: (m ?? 1) - 1, d: d ?? 1 };
};

/** "Oct 27, 2026" */
export const formatDate = (iso: string) => { const p = parts(iso); return `${MONTHS[p.m]} ${p.d}, ${p.y}`; };
/** "Oct 27" (+ ", 2025" when withYear) */
export const formatShort = (iso: string, withYear = false) => { const p = parts(iso); return `${MONTHS[p.m]} ${p.d}${withYear ? `, ${p.y}` : ""}`; };
/** "October 27, 2026" (screen-reader friendly) */
export const formatLong = (iso: string) => { const p = parts(iso); return `${MONTHS_LONG[p.m]} ${p.d}, ${p.y}`; };
export const yearOf = (iso: string) => parts(iso).y;

/** "0.4 mi" from meters (US readers); "0.1 mi" floor so a place never reads as 0. */
export function formatDistance(m: number): string {
  const mi = m / 1609.344;
  return `${mi < 0.1 ? "0.1" : mi < 10 ? mi.toFixed(1) : Math.round(mi)} mi`;
}

export const RESULT_LABEL: Record<ResultCategory, string> = { pass: "Pass", conditional: "Conditional", fail: "Fail", closed: "Closed", other: "Other" };

export interface RiskBand { from: number; to: number; word: string }
export const RISK_BANDS: RiskBand[] = [
  { from: 0, to: 19, word: "Very low" },
  { from: 20, to: 39, word: "Low" },
  { from: 40, to: 59, word: "Moderate" },
  { from: 60, to: 79, word: "Elevated" },
  { from: 80, to: 100, word: "High" },
];
export const riskBand = (n: number): RiskBand => RISK_BANDS[Math.max(0, RISK_BANDS.findIndex((b) => n <= b.to))] ?? RISK_BANDS[0]!;
/** the full sentence for screen readers and titles */
export const riskSentence = (n: number | null) =>
  n == null
    ? "SafePlate's estimate: not enough recent inspections to score."
    : `SafePlate's estimate: ${n} of 100, ${riskBand(n).word.toLowerCase()}. Lower is better.`;

/** two letters for the monogram tile ("Fig & Fennel Dumpling Room" → "FF") */
export const initials = (name: string) =>
  name.split(/\s+/).filter((w) => /^[A-Za-z0-9]/.test(w)).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

/** a stable 1–6 tint index per neighborhood (the designed photo fallback) */
export function tintIndex(key: string | null | undefined): number {
  let h = 0;
  for (const c of key ?? "") h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (h % 6) + 1;
}

export const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
