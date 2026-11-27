/** Shared data for the detail variants: Bramble Bagel Co. (Jamaica Plain), a fictional chain location. */
import type { Review } from "@safeplate/shared";
import { Stars } from "../../../components/inspection";
import { formatRelative } from "../../../lib/format";
import { byLicense, chain, chainLocations, inspections, reviews } from "../../../mocks";

export const SUBJECT = "L-11232";

export function useDetail() {
  const e = byLicense(SUBJECT)!;
  const history = inspections[SUBJECT]!;
  return {
    e,
    history,
    latest: history[0]!,
    reviews: reviews[SUBJECT] ?? [],
    chain,
    others: chainLocations.filter((c) => c.licenseNo !== SUBJECT),
  };
}

export function ReviewList({ items, headingLevel = 3 }: { items: Review[]; headingLevel?: 3 | 4 }) {
  const H = `h${headingLevel}` as "h3" | "h4";
  return (
    <ul className="flex flex-col gap-3">
      {items.map((r) => (
        <li key={r.reviewId} className="rounded-2xl border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <H className="font-semibold">{r.userName}</H>
            <Stars rating={r.rating} />
          </div>
          <p className="mt-2">{r.body}</p>
          <p className="mt-1 text-sm text-muted">{formatRelative(r.createdAt)}</p>
        </li>
      ))}
    </ul>
  );
}

export const reviewNote = "Reviews are from SafePlate users and are separate from city inspection results.";
