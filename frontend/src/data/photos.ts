/**
 * Mock photo keys. The City data has no photos, so the mock gives each place a licensed dish shot for its kind
 * of kitchen (design-lab/ui/kit.js PHOTO_BY_KIND; Unsplash/Pexels files in public/media, docs/IMAGE_CREDITS.md),
 * never a real restaurant. The API field is a URL (`photoUrl`, null when there is no photo); UI code that wants
 * the responsive renditions maps the URL back to its manifest entry with `mediaIdFromPhotoUrl`.
 */
import { mediaById, type MediaId } from "../fx/media/manifest";

const PHOTO_BY_KIND: Record<string, MediaId> = {
  Kitchen: "salad-blue-bowl", "Noodle House": "pho-overhead", "Bagel Co.": "bagels-stacked", Taqueria: "tacos-beef-cilantro",
  "Oyster Bar": "oysters-on-ice", "Dumpling Room": "dumplings-pan-fried", Bakery: "croissants-baking-sheet", Pho: "pho-overhead",
  Slice: "pizza-slice-paper", "Curry House": "curry-steel-bowls", Diner: "eggs-carton-grid", "Café": "bistro-tables-plants",
  "Sushi Counter": "sushi-salmon-pink", "Cannoli Shop": "cannoli-orange", "Chowder Hall": "clam-chowder", Grill: "spice-tin",
  Market: "bell-peppers-market", "Tea Room": "table-setting-glassware",
};
const KINDS = Object.keys(PHOTO_BY_KIND);

/** Neutral room / kitchen-detail shots for a hero next to a non-pass result (never appetising food beside a fail). */
const NEUTRAL: readonly MediaId[] = ["ladles-steel-rack", "table-detail-wood", "teal-banquette", "canisters-labeled"];

/** The card photo for a place's kind (design-lab K.photoId). */
export const photoIdOf = (name: string): MediaId => {
  const k = KINDS.find((s) => name.endsWith(" " + s));
  return k ? PHOTO_BY_KIND[k]! : "table-detail-wood";
};

/** A served URL for a manifest photo (the 960 px WebP; UI can build srcset from the id). */
export function photoUrlFor(id: MediaId): string | null {
  const m = mediaById(id);
  if (m.kind !== "photo") return null;
  const w = m.sizes.includes(960) ? 960 : m.sizes[m.sizes.length - 1];
  return `${m.src}-${w}.webp`;
}

/** The manifest id behind a mock photoUrl ("/media/pho-overhead-960.webp" → "pho-overhead"), or null. */
export function mediaIdFromPhotoUrl(url: string | null | undefined): MediaId | null {
  if (!url) return null;
  const m = /^\/media\/([a-z0-9-]+?)-\d+\.(?:webp|avif)$/.exec(url);
  const item = m ? mediaById(m[1]!) : undefined;
  return item && item.kind === "photo" ? item.id : null;
}

/**
 * The Restaurant hero: the kind's dish photo after a pass; a neutral room or kitchen detail after any other result
 * (design-lab restaurant-parts R.heroPhotoId). Returns a manifest id; null when the place has no photo at all.
 */
export function heroMediaId(p: { licenseNo: string; photoUrl?: string | null; latestResult: { category: string } | null }): MediaId | null {
  const card = mediaIdFromPhotoUrl(p.photoUrl);
  if (!card) return null;
  if (p.latestResult?.category === "pass") return card;
  return NEUTRAL[(parseInt(p.licenseNo.replace(/\D/g, ""), 10) || 0) % NEUTRAL.length]!;
}
