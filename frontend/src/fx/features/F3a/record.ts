/**
 * Restaurant record for the F3 detail variants (F3a and F3b both read it). Mock layer only:
 * in the real app the history comes from sp_establishment_history and the estimate from
 * v_risk_score (docs/ARCHITECTURE.md 4.4); nothing here is recomputed in the app.
 *
 * - The showcase record (Bramble Bagel Jamaica Plain, a chain location) gets four earlier visits
 *   so the story has seven chapters; the three newest are the shared mocks unchanged.
 * - The estimate after each visit is the ARCHITECTURE 4.4 formula run over the visits up to that
 *   date. Mock only: K is solved per place so the series ends exactly on the mock riskScore other
 *   screens show (the real constants are calibrated once, in Phase 3).
 * - "All Boston restaurants" for the comparison is the seeded kit population plus the mock
 *   establishments (every name invented).
 */
import type { EstablishmentDetail, Inspection, Severity, Violation } from "@safeplate/shared";
import { establishments, FAIL, inspections as MOCK_INSPECTIONS, PASS } from "../../../mocks";
import { mockPlaces } from "../../kit/mock";

/** "Today" for every relative statement (matches lib/format formatRelative). */
export const TODAY = "2026-11-26";
export const DEFAULT_LICENSE = "L-11232";
export const WINDOW_MONTHS = 24;

const DAY = 86_400_000;
const MONTH_DAYS = 30.4375;
const WEIGHT: Record<Severity, number> = { 1: 1, 2: 3, 3: 5 };

export const toMs = (iso: string) => Date.parse(iso.slice(0, 10) + "T00:00:00Z");
export const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const monthsBetween = (from: string, to: string) => (toMs(to) - toMs(from)) / DAY / MONTH_DAYS;
export const daysBetween = (from: string, to: string) => Math.round((toMs(to) - toMs(from)) / DAY);

let vid = 9000;
let iid = 9000;
const v = (code: string, description: string, severity: Severity, category: string, comments: string | null = null, status = "Cited"): Violation => ({
  id: vid++,
  code,
  description,
  severity,
  category,
  status,
  comments,
});

/** Earlier visits for the showcase record (oldest first). */
const EARLIER: Record<string, Inspection[]> = {
  "L-11232": [
    { inspectionId: iid++, date: "2024-06-11", result: PASS, violations: [] },
    { inspectionId: iid++, date: "2024-12-10", result: PASS, violations: [v("V-515", "Thermometer missing from cooler", 1, "equipment")] },
    {
      inspectionId: iid++,
      date: "2025-04-15",
      result: FAIL,
      violations: [
        v("V-301", "Cold-held food above 41°F", 3, "temperature", "Cream cheese tubs at 47°F in the front cooler."),
        v("V-410", "Food-contact surfaces not sanitized", 2, "hygiene", "Slicer and bagel knives not sanitized between uses."),
        v("V-210", "Wiping cloths not stored in sanitizer", 1, "hygiene"),
      ],
    },
    { inspectionId: iid++, date: "2025-04-29", result: PASS, violations: [] },
  ],
};

export interface Visit extends Inspection {
  /** 0-based, oldest first. */
  index: number;
  /** A follow-up within 45 days of a fail or conditional pass. */
  followUp: boolean;
  /** Days since the previous visit (null for the first). */
  gapDays: number | null;
  /** SafePlate's estimate right after this visit (null: nothing in the window). */
  risk: number | null;
  counts: Record<Severity, number>;
  /** Recency weight this visit still carries in today's estimate (0 once older than 24 months). */
  weightNow: number;
  /** A second (or later) fail inside the 24-month window: the repeat-failure weight applies. */
  repeatFail: boolean;
}

export interface Place extends EstablishmentDetail {
  displayName: string;
}

export interface RiskPoint {
  date: string;
  risk: number;
}

export interface RecordData {
  place: Place;
  visits: Visit[];
  riskNow: number | null;
  /** Share of other Boston restaurants with a lower estimate (0–100). */
  percentile: number;
  /** Every Boston restaurant's estimate (this one included) for the comparison chart. */
  population: number[];
  median: number;
  /** Weekly estimate from the first visit to today (plus the moment of every visit). */
  series: RiskPoint[];
  windowStart: string;
  chain: Place[];
}

function rawScore(list: Inspection[], at: string): number | null {
  let V = 0;
  let F = 0;
  let fails = 0;
  let n = 0;
  for (const i of list) {
    const m = monthsBetween(i.date, at);
    if (m < 0 || m >= WINDOW_MONTHS) continue;
    n++;
    const r = 1 - m / WINDOW_MONTHS;
    for (const x of i.violations) V += WEIGHT[x.severity] * r;
    if (i.result.category === "fail") {
      F += 8 * r;
      fails++;
    }
  }
  if (!n) return null;
  return V + F + (fails >= 2 ? 12 : 0);
}

const named = (e: EstablishmentDetail): Place => ({ ...e, displayName: e.dbaName ?? e.businessName });

let populationCache: number[] | null = null;
function basePopulation() {
  populationCache ??= mockPlaces(420, 11).map((p) => p.risk);
  return populationCache;
}

const cache = new Map<string, RecordData>();

export function getRecord(license?: string | null): RecordData {
  const e = establishments.find((x) => x.licenseNo === license) ?? establishments.find((x) => x.licenseNo === DEFAULT_LICENSE)!;
  const hit = cache.get(e.licenseNo);
  if (hit) return hit;

  const history = [...(EARLIER[e.licenseNo] ?? []), ...(MOCK_INSPECTIONS[e.licenseNo] ?? [])].sort((a, b) => toMs(a.date) - toMs(b.date));

  // Mock calibration: solve K so the estimate today equals the mock riskScore.
  const sNow = rawScore(history, TODAY);
  const target = e.riskScore;
  let K = 30;
  if (sNow && target != null && target > 0 && target < 100) K = Math.min(90, Math.max(8, -sNow / Math.log(1 - target / 100)));
  const score = (at: string) => {
    const s = rawScore(history, at);
    return s == null ? null : Math.round(100 * (1 - Math.exp(-s / K)));
  };

  const visits: Visit[] = history.map((ins, index) => {
    const prev = history[index - 1];
    const counts: Record<Severity, number> = { 1: 0, 2: 0, 3: 0 };
    for (const x of ins.violations) counts[x.severity]++;
    const gapDays = prev ? daysBetween(prev.date, ins.date) : null;
    const m = monthsBetween(ins.date, TODAY);
    const priorFails = history.slice(0, index).filter((p) => p.result.category === "fail" && monthsBetween(p.date, ins.date) < WINDOW_MONTHS).length;
    return {
      ...ins,
      index,
      followUp: !!prev && prev.result.category !== "pass" && gapDays != null && gapDays <= 45,
      gapDays,
      risk: score(ins.date),
      counts,
      weightNow: m >= 0 && m < WINDOW_MONTHS ? +(1 - m / WINDOW_MONTHS).toFixed(2) : 0,
      repeatFail: ins.result.category === "fail" && priorFails > 0,
    };
  });

  const riskNow = target ?? score(TODAY);
  const others = [...basePopulation(), ...establishments.filter((x) => x.licenseNo !== e.licenseNo && x.riskScore != null).map((x) => x.riskScore!)];
  const population = riskNow == null ? others : [...others, riskNow];
  const sorted = [...population].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)]!;
  const percentile = riskNow == null ? 0 : Math.round((100 * others.filter((r) => r < riskNow).length) / others.length);

  // Weekly series from the first visit to today, with a point just before and at each visit (the step).
  const series: RiskPoint[] = [];
  if (history.length) {
    const start = toMs(history[0]!.date);
    const end = toMs(TODAY);
    const stamps = new Set<number>();
    for (let t = start; t <= end; t += 7 * DAY) stamps.add(t);
    for (const h of history) {
      stamps.add(toMs(h.date));
      if (toMs(h.date) - DAY >= start) stamps.add(toMs(h.date) - DAY);
    }
    stamps.add(end);
    for (const t of [...stamps].sort((a, b) => a - b)) series.push({ date: toIso(t), risk: score(toIso(t)) ?? 0 });
  }

  const chain = e.chainId ? establishments.filter((x) => x.chainId === e.chainId).map(named) : [];
  const rec: RecordData = {
    place: named(e),
    visits,
    riskNow,
    percentile,
    population,
    median,
    series,
    windowStart: toIso(toMs(TODAY) - WINDOW_MONTHS * MONTH_DAYS * DAY),
    chain,
  };
  cache.set(e.licenseNo, rec);
  return rec;
}

/** "1 critical, 2 major and 1 minor" (empty string when none). */
export function countPhrase(c: Record<Severity, number>): string {
  const parts = ([3, 2, 1] as Severity[]).filter((s) => c[s]).map((s) => `${c[s]} ${s === 3 ? "critical" : s === 2 ? "major" : "minor"}`);
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

export const violationTotal = (vis: Visit) => vis.violations.length;

/** Plain-language sentence for one visit (calm, factual; dates are shown next to it). */
export function visitSentence(vis: Visit): string {
  const n = vis.violations.length;
  const what = n === 0 ? "no violations recorded" : `${n} violation${n === 1 ? "" : "s"}: ${countPhrase(vis.counts)}`;
  const lead = vis.result.category === "pass" ? "Passed" : vis.result.category === "conditional" ? "Conditional pass" : vis.result.category === "fail" ? "Did not pass" : vis.result.label;
  return `${lead}, ${what}.`;
}

/** How the estimate moved at this visit. */
export function riskSentence(vis: Visit, prev?: Visit): string {
  if (vis.risk == null) return "Not enough recent inspections for an estimate.";
  if (!prev || prev.risk == null) return `SafePlate's estimate starts at ${vis.risk} of 100.`;
  if (vis.risk === prev.risk) return `SafePlate's estimate holds at ${vis.risk}.`;
  return `SafePlate's estimate ${vis.risk > prev.risk ? "rises" : "eases"} from ${prev.risk} to ${vis.risk}.`;
}

/** Plain-language comparison word for the verdict chip. */
export function verdictWord(percentile: number): "lower than most" | "about typical" | "higher than most" {
  if (percentile < 35) return "lower than most";
  if (percentile <= 65) return "about typical";
  return "higher than most";
}

/** Risk at an arbitrary date from the series (linear between points). */
export function riskAtMs(series: RiskPoint[], ms: number): number {
  if (!series.length) return 0;
  if (ms <= toMs(series[0]!.date)) return series[0]!.risk;
  for (let i = 1; i < series.length; i++) {
    const a = series[i - 1]!;
    const b = series[i]!;
    const tb = toMs(b.date);
    if (ms <= tb) {
      const ta = toMs(a.date);
      return a.risk + ((b.risk - a.risk) * (ms - ta)) / Math.max(1, tb - ta);
    }
  }
  return series.at(-1)!.risk;
}
