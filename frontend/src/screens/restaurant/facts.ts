/**
 * Restaurant facts (design-lab/ui/restaurant-parts.js R.facts and friends), computed from the API's
 * EstablishmentDetail + inspections: visits newest first with severity counts, corrected-on-site counts and
 * follow-up flags; every violation across visits grouped by severity; relative dates from the data's as-of date
 * (never the clock). Pure functions, no fetching.
 */
import type { Inspection, ResultCategory, Severity, Violation } from "@safeplate/shared";
import { AS_OF_ISO, formatDate, plural } from "../../ui";

export const SEV = [3, 2, 1] as const;
export const SEVERITY: Record<Severity, string> = { 3: "Critical", 2: "Major", 1: "Minor" };
export const SEV_LINE: Record<Severity, string> = {
  3: "Can make people sick directly, like food held at the wrong temperature.",
  2: "Can lead to a critical problem if it isn't fixed.",
  1: "Upkeep and paperwork.",
};
export const RESULT_LINE: Record<ResultCategory, string> = {
  pass: "The kitchen met the food code at this visit.",
  conditional: "Violations to fix by a set date; the City checks again.",
  fail: "Serious violations; the City requires a follow-up visit.",
  closed: "The City closed the kitchen until the problems found are fixed.",
  other: "The City recorded another kind of result at this visit.",
};
/** the app's one word per result, the same as the stickers */
export const RESULT_WORD: Record<ResultCategory, string> = { pass: "Pass", conditional: "Conditional", fail: "Fail", closed: "Closed", other: "Other" };

const DAY = 86_400_000;
const ms = (iso: string) => Date.parse(iso.slice(0, 10) + "T12:00:00Z");
export const daysBetween = (a: string, b: string) => Math.round((ms(b) - ms(a)) / DAY);

export interface Visit {
  i: number;
  inspectionId: number;
  date: string;
  year: number;
  category: ResultCategory;
  violations: Violation[];
  counts: Record<Severity, number>;
  total: number;
  corrected: number;
  /** days since the visit before (older), null for the first on file */
  gap: number | null;
  /** a follow-up within 30 days of a fail */
  reinspection: boolean;
}

/** visits newest first (the API's order), with the lab's derived fields */
export function visitsOf(items: readonly Inspection[]): Visit[] {
  const list = items.slice().sort((a, b) => b.date.localeCompare(a.date) || b.inspectionId - a.inspectionId);
  return list.map((v, i) => {
    const prev = list[i + 1] ?? null;
    const counts: Record<Severity, number> = { 3: 0, 2: 0, 1: 0 };
    for (const x of v.violations) counts[x.severity]++;
    const gap = prev ? daysBetween(prev.date, v.date) : null;
    return {
      i, inspectionId: v.inspectionId, date: v.date, year: Number(v.date.slice(0, 4)), category: v.result.category,
      violations: v.violations, counts, total: v.violations.length,
      corrected: v.violations.filter((x) => x.status === "Corrected").length,
      gap, reinspection: !!(prev && prev.result.category === "fail" && gap != null && gap <= 30),
    };
  });
}

/** relative time from the data's as-of date (Nov 1, 2026): "7 weeks ago", "2 years ago" */
export function ago(iso: string): string {
  const days = daysBetween(iso, AS_OF_ISO);
  if (days <= 0) return "On " + formatDate(AS_OF_ISO);
  if (days === 1) return "1 day earlier";
  if (days < 14) return days + " days ago";
  if (days < 60) return Math.round(days / 7) + " weeks ago";
  if (days < 730) { const m = Math.round(days / 30.44); return m + (m === 1 ? " month ago" : " months ago"); }
  const y = Math.floor(days / 365.25);
  return y + (y === 1 ? " year ago" : " years ago");
}
/** a date the data can vouch for: never later than the as-of date */
export const capDate = (iso: string) => (iso.slice(0, 10) > AS_OF_ISO ? AS_OF_ISO : iso.slice(0, 10));

/** "3 violations · 1 critical" | "2 violations · none critical" | "No violations" */
export const visitSummary = (v: Visit) =>
  v.total ? plural(v.total, "violation") + (v.counts[3] ? ` · ${v.counts[3]} critical` : " · none critical") : "No violations";

/** "Latest visit · 7 weeks ago" | "Follow-up visit, 21 days after a fail" | "1 year ago" */
export const visitMeta = (v: Visit) =>
  v.reinspection ? `Follow-up visit, ${v.gap} days after a fail` : v.i === 0 ? "Latest visit · " + ago(v.date) : ago(v.date);

/** what changed since the visit before (option D) */
export function changeLine(v: Visit, prev: Visit | null): string {
  if (!prev) return "The first visit on file.";
  const d = v.total - prev.total;
  const when = ` than the visit before (${formatDate(prev.date)})`;
  if (d < 0) return plural(-d, "fewer violation", "fewer violations") + when + ".";
  if (d > 0) return plural(d, "more violation", "more violations") + when + ".";
  return `The same number of violations as the visit before (${formatDate(prev.date)}).`;
}

export interface ViolationEntry {
  code: string;
  description: string;
  plain: string | null | undefined;
  severity: Severity;
  seen: { date: string; status: string | null; comments: string | null }[];
}
/** every violation across visits, one entry per City code, grouped Critical / Major / Minor */
export function allViolations(visits: readonly Visit[]): { s: Severity; list: ViolationEntry[] }[] {
  const by = new Map<string, ViolationEntry>();
  for (const v of visits) {
    for (const x of v.violations) {
      let e = by.get(x.code);
      if (!e) by.set(x.code, (e = { code: x.code, description: x.description, plain: x.plain, severity: x.severity, seen: [] }));
      e.seen.push({ date: v.date, status: x.status, comments: x.comments });
    }
  }
  return SEV.map((s) => ({
    s,
    list: [...by.values()].filter((e) => e.severity === s).sort((a, b) => b.seen[0]!.date.localeCompare(a.seen[0]!.date) || b.seen.length - a.seen.length),
  }));
}

/** "Juniper Grill" → "juniper-grill" (neighborhood slugs in Search URLs) */
export const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
