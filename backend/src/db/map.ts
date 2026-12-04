/**
 * Row → JSON mapping for procedure result sets. No computation that SQL already does: these only rename
 * columns to the shared/ schemas' camelCase, turn 0/1 into booleans, and format timestamps:
 *   app timestamps (UTC DATETIME)          → "YYYY-MM-DDTHH:MM:SSZ"
 *   inspection times (Boston local)         → "YYYY-MM-DD" (the date only)
 */
import type {
  Alert,
  CityInsight,
  EstablishmentSummary,
  Follow,
  Inspection,
  LatestResult,
  MonthlyResults,
  NeighborhoodInsight,
  RecoveryInsight,
  RecoverySummary,
  ResultCategory,
  Review,
  ReviewsVsInspections,
  RiskScope,
  Severity,
  Violation,
  ViolationCount,
} from "@safeplate/shared";
import type { Row } from "./pool.js";

// ---------- primitives

/** "2026-11-02 06:00:00" (UTC) → "2026-11-02T06:00:00Z" */
export const utc = (s: string) => s.slice(0, 19).replace(" ", "T") + "Z";
/** "2026-03-10 10:00:00" (Boston local) → "2026-03-10" */
export const isoDate = (s: string) => s.slice(0, 10);
export const num = (v: unknown): number => (v == null ? 0 : Number(v));
export const numOrNull = (v: unknown): number | null => (v == null ? null : Number(v));
export const bool = (v: unknown): boolean => v === true || v === 1 || v === "1";

/** Result sets come back untyped; each mapper states the columns it reads. */
export const set = <T>(sets: Row[][], i: number): T[] => (sets[i] ?? []) as T[];

// ---------- cards (sp_emit_cards: [cards] [recent])

export interface CardRow {
  ord: number;
  distance_m: number | null;
  license_no: string;
  business_name: string;
  dba_name: string | null;
  address: string | null;
  zip: string | null;
  neighborhood_id: number | null;
  neighborhood: string | null;
  latitude: number | null;
  longitude: number | null;
  chain_id: number | null;
  license_status: string;
  cuisine: string | null;
  cuisine_group: string | null;
  latest_inspection_id: number | null;
  latest_at: string | null;
  latest_code: string | null;
  latest_label: string | null;
  latest_category: ResultCategory | null;
  latest_violation_count: number | null;
  latest_critical_count: number | null;
  risk_score: number | null;
}

export interface RecentRow {
  license_no: string;
  inspection_id: number;
  inspected_at: string;
  result_code: string;
  result_label: string;
  category: ResultCategory;
  violation_count: number;
  critical_count: number;
  inspection_count: number;
}

/** Columns every "latest result" carries (cards, reviews-vs-inspections). */
interface LatestCols {
  latest_at: string | null;
  latest_code: string | null;
  latest_label: string | null;
  latest_category: ResultCategory | null;
  latest_violation_count: number | null;
  latest_critical_count: number | null;
}

export function latestOf(r: LatestCols): LatestResult | null {
  if (r.latest_code == null || r.latest_at == null) return null;
  return {
    code: r.latest_code,
    label: r.latest_label ?? r.latest_code,
    category: r.latest_category ?? "other",
    date: isoDate(r.latest_at),
    violationCount: num(r.latest_violation_count),
    criticalCount: num(r.latest_critical_count),
  };
}

export function groupRecent(rows: RecentRow[]): Map<string, RecentRow[]> {
  const m = new Map<string, RecentRow[]>();
  for (const r of rows) {
    const list = m.get(r.license_no);
    if (list) list.push(r);
    else m.set(r.license_no, [r]);
  }
  return m;
}

export function toSummary(c: CardRow, recent: Map<string, RecentRow[]>): EstablishmentSummary {
  const rec = recent.get(c.license_no) ?? [];
  return {
    licenseNo: c.license_no,
    businessName: c.business_name,
    dbaName: c.dba_name,
    address: c.address ?? "",
    zip: c.zip ?? "",
    neighborhood: c.neighborhood,
    latitude: numOrNull(c.latitude),
    longitude: numOrNull(c.longitude),
    chainId: c.chain_id,
    latestResult: latestOf(c),
    riskScore: numOrNull(c.risk_score),
    photoUrl: null,
    cuisine: c.cuisine,
    cuisineGroup: c.cuisine_group,
    recentResults: rec.slice(0, 5).map((r) => ({
      code: r.result_code,
      label: r.result_label,
      category: r.category,
      date: isoDate(r.inspected_at),
      violationCount: num(r.violation_count),
      criticalCount: num(r.critical_count),
    })),
    inspectionCount: rec[0] ? num(rec[0].inspection_count) : 0,
  };
}

/** sp_emit_cards' two sets (at index i and i + 1) → summaries in the procedure's order, keyed by license. */
export function cardsFrom(sets: Row[][], i: number): { list: EstablishmentSummary[]; rows: CardRow[]; byLicense: Map<string, EstablishmentSummary> } {
  const rows = set<CardRow>(sets, i);
  const recent = groupRecent(set<RecentRow>(sets, i + 1));
  const list = rows.map((c) => toSummary(c, recent));
  return { list, rows, byLicense: new Map(list.map((s) => [s.licenseNo, s])) };
}

// ---------- inspections (sp_establishment_history)

export interface HistoryRow {
  inspection_id: number;
  inspected_at: string;
  result_code: string;
  result_label: string;
  category: ResultCategory;
}

export interface ViolationRow {
  inspection_violation_id: number;
  inspection_id: number;
  violation_code: string;
  description: string;
  severity: number;
  category: string;
  plain_description: string | null;
  status: string | null;
  comments: string | null;
}

export function toInspections(inspections: HistoryRow[], violations: ViolationRow[]): Inspection[] {
  const byInspection = new Map<number, Violation[]>();
  for (const v of violations) {
    const list = byInspection.get(v.inspection_id) ?? [];
    list.push({
      id: v.inspection_violation_id,
      code: v.violation_code,
      description: v.description,
      severity: v.severity as Severity,
      category: v.category,
      status: v.status,
      comments: v.comments == null ? null : v.comments.slice(0, 5000),
      plain: v.plain_description,
    });
    byInspection.set(v.inspection_id, list);
  }
  return inspections.map((i) => ({
    inspectionId: i.inspection_id,
    date: isoDate(i.inspected_at),
    result: { code: i.result_code, label: i.result_label, category: i.category },
    violations: byInspection.get(i.inspection_id) ?? [],
  }));
}

// ---------- reviews

export interface ReviewRow {
  review_id: number;
  user_id: number;
  user_name: string;
  rating: number;
  body: string;
  created_at: string;
}

/** `mine` is set only when a viewer is signed in. */
export const toReview = (r: ReviewRow, viewerId: number | null): Review => ({
  reviewId: r.review_id,
  userName: r.user_name,
  rating: r.rating,
  body: r.body,
  createdAt: utc(r.created_at),
  ...(viewerId == null ? {} : { mine: r.user_id === viewerId }),
});

// ---------- follows and alerts

export const toFollow = (f: { license_no: string; followed_at: string }, s: EstablishmentSummary): Follow => ({
  licenseNo: f.license_no,
  businessName: s.businessName,
  neighborhood: s.neighborhood,
  followedAt: utc(f.followed_at),
  latestResult: s.latestResult,
  riskScore: s.riskScore,
  establishment: s,
});

export interface AlertRow {
  alert_id: number;
  inspection_id: number;
  created_at: string;
  is_read: number;
  license_no: string;
  business_name: string;
  inspected_at: string;
  result_code: string;
  result_label: string;
  category: ResultCategory;
  violation_count: number;
  critical_count: number;
  prev_at: string | null;
  prev_code: string | null;
  prev_label: string | null;
  prev_category: ResultCategory | null;
}

export const toAlert = (a: AlertRow, s: EstablishmentSummary | undefined): Alert => ({
  alertId: a.alert_id,
  inspectionId: a.inspection_id,
  licenseNo: a.license_no,
  businessName: a.business_name,
  inspectionDate: isoDate(a.inspected_at),
  result: { code: a.result_code, label: a.result_label, category: a.category },
  createdAt: utc(a.created_at),
  isRead: bool(a.is_read),
  previousResult:
    a.prev_code == null || a.prev_at == null
      ? null
      : { code: a.prev_code, label: a.prev_label ?? a.prev_code, category: a.prev_category ?? "other", date: isoDate(a.prev_at) },
  violationCount: num(a.violation_count),
  criticalCount: num(a.critical_count),
  ...(s ? { establishment: s } : {}),
});

// ---------- risk distribution (sp_risk_distribution)

export function toRiskScope(sets: Row[][]): RiskScope {
  const head = set<{ scope: "city" | "neighborhood"; label: string; median: number | null; count: number }>(sets, 0)[0];
  const points = set<{ license_no: string; name: string; risk: number }>(sets, 1);
  const scope: RiskScope = {
    scope: head?.scope ?? "city",
    label: head?.label ?? "Boston",
    median: numOrNull(head?.median),
    count: num(head?.count),
  };
  if (scope.scope === "neighborhood") scope.points = points.map((p) => ({ licenseNo: p.license_no, name: p.name, risk: num(p.risk) }));
  return scope;
}

// ---------- insights

export interface RecoveryRow {
  license_no: string;
  business_name: string;
  inspection_id: number;
  fail_at: string;
  next_pass_at: string | null;
  days_to_recover: number | null;
  is_repeat_failure: number;
}

export const toRecovery = (r: RecoveryRow, s: EstablishmentSummary | undefined): RecoveryInsight => ({
  licenseNo: r.license_no,
  businessName: r.business_name,
  failDate: isoDate(r.fail_at),
  nextPassDate: r.next_pass_at == null ? null : isoDate(r.next_pass_at),
  daysToRecover: numOrNull(r.days_to_recover),
  isRepeatFailure: bool(r.is_repeat_failure),
  ...(s ? { establishment: s } : {}),
});

export const toRecoverySummary = (r: Row | undefined): RecoverySummary => ({
  failedInspections: num(r?.failed_inspections),
  recoveredShare: numOrNull(r?.recovered_share),
  medianDaysToRecover: numOrNull(r?.median_days_to_recover),
  repeatPlaces: num(r?.repeat_places),
});

export const toReviewsVsInspections = (r: Row & LatestCols): ReviewsVsInspections => ({
  licenseNo: String(r.license_no),
  businessName: String(r.business_name),
  reviewCount: num(r.review_count),
  averageRating: num(r.average_rating),
  riskScore: numOrNull(r.risk_score),
  latestResult: latestOf(r),
});

const toMonth = (r: Row): MonthlyResults => ({
  month: String(r.month),
  inspections: num(r.inspections),
  passed: num(r.passed),
  failed: num(r.failed),
});

const toViolationCount = (r: Row): ViolationCount => ({
  code: String(r.code),
  description: String(r.description),
  plain: r.plain == null ? null : String(r.plain),
  severity: num(r.severity) as Severity,
  category: String(r.category),
  citations: num(r.citations),
});

/** sp_city_insights: [headline] [months] [top violations] */
export function toCityInsight(sets: Row[][]): CityInsight {
  const h = set<Row>(sets, 0)[0] ?? {};
  return {
    periodStart: isoDate(String(h.period_start)),
    periodEnd: isoDate(String(h.period_end)),
    inspections: num(h.inspections),
    passRate: num(h.pass_rate),
    establishments: num(h.establishments),
    neighborhoods: num(h.neighborhoods),
    passed: num(h.passed),
    conditional: num(h.conditional),
    failed: num(h.failed),
    passRatePrevYear: numOrNull(h.pass_rate_prev_year),
    criticalCitations: num(h.critical_citations),
    months: set<Row>(sets, 1).map(toMonth),
    topViolations: set<Row>(sets, 2).map(toViolationCount),
  };
}

/** sp_neighborhood_insights: [neighborhoods] [months per neighborhood] [top 5 per neighborhood] */
export function toNeighborhoodInsights(sets: Row[][]): NeighborhoodInsight[] {
  const months = new Map<number, MonthlyResults[]>();
  for (const r of set<Row>(sets, 1)) {
    const id = num(r.id);
    months.set(id, [...(months.get(id) ?? []), toMonth(r)]);
  }
  const top = new Map<number, ViolationCount[]>();
  for (const r of set<Row>(sets, 2)) {
    const id = num(r.id);
    top.set(id, [...(top.get(id) ?? []), toViolationCount(r)]);
  }
  return set<Row>(sets, 0).map((r) => {
    const id = num(r.id);
    return {
      neighborhood: { id, name: String(r.name) },
      establishments: num(r.establishments),
      failRate: num(r.fail_rate),
      averageRiskScore: numOrNull(r.average_risk),
      inspections: num(r.inspections),
      passed: num(r.passed),
      conditional: num(r.conditional),
      failed: num(r.failed),
      passRatePrevYear: numOrNull(r.pass_rate_prev_year),
      months: months.get(id) ?? [],
      topViolations: top.get(id) ?? [],
    };
  });
}

