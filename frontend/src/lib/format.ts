import type { ResultCategory } from "@safeplate/shared";

const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const shortFmt = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

/** "Mar 4, 2026" from YYYY-MM-DD (dates are calendar dates; no time zone shift). */
export const formatDate = (iso: string) => dateFmt.format(new Date(iso.slice(0, 10) + "T00:00:00Z"));
export const formatMonth = (iso: string) => shortFmt.format(new Date(iso.slice(0, 10) + "T00:00:00Z"));

export function formatRelative(iso: string, now = new Date("2026-11-26T12:00:00-05:00")): string {
  const days = Math.round((now.getTime() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.round(days / 30.4);
  return months < 12 ? `${months} mo ago` : `${Math.round(months / 12)} yr ago`;
}

/** Distance in miles for US readers: "0.3 mi" (or feet under 0.1 mi). */
export function formatDistance(m: number): string {
  const mi = m / 1609.344;
  return mi < 0.1 ? `${Math.round(m * 3.281 / 10) * 10} ft` : `${mi.toFixed(1)} mi`;
}

export const STATUS_LABEL: Record<ResultCategory, string> = {
  pass: "Pass",
  conditional: "Conditional",
  fail: "Fail",
  closed: "Closed",
  other: "Other",
};

export type RiskBand = "low" | "moderate" | "elevated" | "high";
export function riskBand(score: number): RiskBand {
  if (score < 25) return "low";
  if (score < 50) return "moderate";
  if (score < 75) return "elevated";
  return "high";
}
export const RISK_BAND_LABEL: Record<RiskBand, string> = {
  low: "Low",
  moderate: "Moderate",
  elevated: "Elevated",
  high: "High",
};

export const SEVERITY_LABEL = { 1: "Minor", 2: "Major", 3: "Critical" } as const;
