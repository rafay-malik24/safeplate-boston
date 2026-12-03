/** Nearby's view of an API row (sp_nearby): the facts F1a's cards, pins, info card and sheet print. */
import type { NearbyEstablishment, ResultCategory } from "@safeplate/shared";
import { mediaIdFromPhotoUrl } from "../../data";
import { formatDate, formatDistance, mediaSrc, placeName, RESULT_LABEL, riskBand } from "../../ui";

export type Place = NearbyEstablishment & { latitude: number; longitude: number };
export const hasPoint = (p: NearbyEstablishment): p is Place => p.latitude != null && p.longitude != null;

export const nameOf = (p: Place) => placeName(p);
export const catOf = (p: Place): ResultCategory | null => p.latestResult?.category ?? null;

/** the place's photo as a responsive srcset; null → PlacePhoto's designed tile */
export function photoOf(p: Pick<Place, "photoUrl">): { src: string; srcSet?: string } | null {
  const id = mediaIdFromPhotoUrl(p.photoUrl);
  if (id) return mediaSrc(id);
  return p.photoUrl ? { src: p.photoUrl } : null;
}

export const fmt = {
  dist: (p: Place) => formatDistance(p.distanceM),
  date: (p: Place) => (p.latestResult ? formatDate(p.latestResult.date) : null),
  status: (p: Place) => (p.latestResult ? RESULT_LABEL[p.latestResult.category] : "No inspection yet"),
  /** "22 · Low" */
  risk: (p: Place) => (p.riskScore == null ? "Not estimated" : `${p.riskScore} · ${riskBand(p.riskScore).word}`),
  /** "2 violations, none critical" (the latest visit) */
  violations: (p: Place) => {
    const r = p.latestResult;
    if (!r || r.violationCount == null) return null;
    const n = r.violationCount, c = r.criticalCount ?? 0;
    if (n === 0) return "No violations cited";
    return `${n} violation${n === 1 ? "" : "s"}${c ? `, ${c} critical` : ", none critical"}`;
  },
};
