/**
 * Small helpers shared by the Following, Insights, Account and Admin screens: card photos from the mock photoUrl,
 * the data's clock and Boston calendar labels ("2 h ago", "Yesterday", "Thu, Oct 29"), and plain-language counts.
 */
import type { EstablishmentSummary } from "@safeplate/shared";
import { MOCK_NOW_ISO, mediaIdFromPhotoUrl } from "../../data";
import { mediaSrc } from "../../ui";

/** responsive renditions for a place's photoUrl (licensed mock dish shots), or null → the designed tile */
export function photoOf(p: Pick<EstablishmentSummary, "photoUrl"> | null | undefined): { src: string; srcSet: string } | null {
  const id = mediaIdFromPhotoUrl(p?.photoUrl);
  return id ? mediaSrc(id) : null;
}

/**
 * The data's "now": the mock clock starts at Nov 1, 2026, 9:30 AM in Boston and ticks with the session, so an
 * alert created a minute ago reads "1 min ago". (With the real API this becomes Date.now().)
 */
const BOOT = Date.now();
export const dataNowMs = () => Date.parse(MOCK_NOW_ISO) + Math.max(0, Date.now() - BOOT);

const TZ = "America/New_York";
const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** YYYY-MM-DD of an instant in Boston */
export const bostonDay = (ms: number) => dayFmt.format(new Date(ms));
const dayNumber = (isoDay: string) => Math.round(Date.parse(isoDay + "T00:00:00Z") / 86_400_000);
const daysAgo = (ms: number, now: number) => dayNumber(bostonDay(now)) - dayNumber(bostonDay(ms));

/** "Just now" · "12 min ago" · "2 h ago" · "Yesterday" · "Oct 29" (· ", 2025" in another year) */
export function relTime(iso: string, now = dataNowMs()): string {
  const t = Date.parse(iso);
  const ms = now - t;
  if (ms < 60_000) return "Just now";
  if (ms < 3_600_000) return `${Math.round(ms / 60_000)} min ago`;
  const d = daysAgo(t, now);
  if (d <= 0) return `${Math.round(ms / 3_600_000)} h ago`;
  if (d === 1) return "Yesterday";
  const [y, m, day] = bostonDay(t).split("-").map(Number) as [number, number, number];
  return `${MONTHS[m - 1]} ${day}${y !== Number(bostonDay(now).slice(0, 4)) ? `, ${y}` : ""}`;
}

/** "Today" · "Yesterday" · "Thu, Oct 29" (grouping heading) */
export function dayLabel(iso: string, now = dataNowMs()): string {
  const t = Date.parse(iso);
  const d = daysAgo(t, now);
  if (d <= 0) return "Today";
  if (d === 1) return "Yesterday";
  const day = bostonDay(t);
  const [y, m, dd] = day.split("-").map(Number) as [number, number, number];
  const wd = WEEKDAYS[new Date(day + "T12:00:00Z").getUTCDay()];
  return `${wd}, ${MONTHS[m - 1]} ${dd}${y !== Number(bostonDay(now).slice(0, 4)) ? `, ${y}` : ""}`;
}

/** "Apr 2026" from a date or date-time (Boston calendar) */
export function monthYear(iso: string): string {
  const day = iso.length > 10 ? bostonDay(Date.parse(iso)) : iso;
  const [y, m] = day.split("-").map(Number) as [number, number];
  return `${MONTHS[m - 1]} ${y}`;
}

/** "3 violations, 1 critical" · "1 violation, none critical" · "No violations recorded" */
export function violationLine(n: number | undefined, critical: number | undefined): string | null {
  if (n == null) return null;
  if (!n) return "No violations recorded";
  const c = critical ?? 0;
  return `${n} ${n === 1 ? "violation" : "violations"}, ${c ? `${c} critical` : "none critical"}`;
}

/** a same-origin, relative path from ?next= (anything else → null) */
export function safeNext(raw: string | null | undefined): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return null;
  try {
    const u = new URL(raw, window.location.origin);
    if (u.origin !== window.location.origin) return null;
    const path = u.pathname + u.search + u.hash;
    return /^\/(login|register)(\/|$|\?)/.test(u.pathname) ? null : path;
  } catch {
    return null;
  }
}
