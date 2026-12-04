/**
 * Place pictures. The City publishes no photos, so the API's `photoUrl` is null. Instead (decided 2026-12-03):
 * - a place with a cuisine group shows that group's licensed illustrative dish photo (Unsplash/Pexels files in
 *   public/media, docs/IMAGE_CREDITS.md): decorative (alt=""), the same picture for every place in the group, and
 *   never presented as the place itself;
 * - when its latest result is a fail or a closure, a neutral room or kitchen-detail shot instead (never appetising
 *   food next to a failed inspection);
 * - with no cuisine group (most places: groups come from name keywords), the designed tile (initials + result mark).
 * If the API ever sends a photoUrl, it wins.
 */
import type { EstablishmentSummary, ResultCategory } from "@safeplate/shared";
import { mediaById, type MediaId } from "../fx/media/manifest";

/** cuisine group → its illustrative dish (the same picture as the Cuisine filter's tile) */
export const CUISINE_MEDIA: Readonly<Record<string, MediaId>> = {
  bakery: "croissants-baking-sheet", noodles: "pho-overhead", seafood: "sushi-salmon-pink", grill: "eggs-carton-grid",
  pizza: "pizza-slice-paper", mexican: "tacos-beef-cilantro", indian: "curry-steel-bowls", market: "bell-peppers-market",
};

/** Neutral room / kitchen-detail shots for a place whose latest result is a fail or a closure. */
const NEUTRAL: readonly MediaId[] = ["table-detail-wood", "teal-banquette", "ladles-steel-rack", "canisters-labeled"];
const SOMBER: ReadonlySet<ResultCategory> = new Set<ResultCategory>(["fail", "closed"]);

type PhotoInput = Pick<EstablishmentSummary, "licenseNo" | "latestResult"> & Partial<Pick<EstablishmentSummary, "photoUrl" | "cuisineGroup">>;

const pick = (licenseNo: string, list: readonly MediaId[]) => list[(parseInt(licenseNo.replace(/\D/g, ""), 10) || 0) % list.length]!;

/** The illustrative picture for a place (a manifest id), or null for the designed tile. */
export function placeMediaId(p: PhotoInput): MediaId | null {
  const own = mediaIdFromPhotoUrl(p.photoUrl);
  if (own) return own;
  const dish = p.cuisineGroup ? CUISINE_MEDIA[p.cuisineGroup] : undefined;
  if (!dish) return null;
  return p.latestResult && SOMBER.has(p.latestResult.category) ? pick(p.licenseNo, NEUTRAL) : dish;
}

export interface PhotoSources { src: string; srcSet?: string }

/** Responsive WebP renditions of a manifest photo (up to 1440 px). */
export function mediaSources(id: MediaId | string, maxW = 1440): PhotoSources | null {
  const m = mediaById(id);
  if (!m || m.kind !== "photo") return null;
  const widths = m.sizes.filter((w) => w <= maxW);
  if (!widths.length) return null;
  const mid = widths.includes(960) ? 960 : widths[widths.length - 1]!;
  return { src: `${m.src}-${mid}.webp`, srcSet: widths.map((w) => `${m.src}-${w}.webp ${w}w`).join(", ") };
}

/** A place's picture as img src/srcset, or null → PlacePhoto's designed tile. */
export function placePhoto(p: PhotoInput | null | undefined): PhotoSources | null {
  if (!p) return null;
  const id = placeMediaId(p);
  if (id) return mediaSources(id);
  return p.photoUrl ? { src: p.photoUrl } : null;
}

/** The Restaurant hero uses the same rule as the cards (the dish after a pass, a neutral room after a fail). */
export const heroMediaId = placeMediaId;

/** The manifest id behind a /media URL ("/media/pho-overhead-960.webp" → "pho-overhead"), or null. */
export function mediaIdFromPhotoUrl(url: string | null | undefined): MediaId | null {
  if (!url) return null;
  const m = /^\/media\/([a-z0-9-]+?)-\d+\.(?:webp|avif)$/.exec(url);
  const item = m ? mediaById(m[1]!) : undefined;
  return item && item.kind === "photo" ? item.id : null;
}
