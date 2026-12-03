/**
 * Photo sources for place cards and the Restaurant hero. The API gives `photoUrl` (null = no photo: the UI shows the
 * designed tile); a mock URL maps back to its manifest entry so the image gets its responsive renditions.
 * Shared by Search, Chain comparison and Restaurant.
 */
import type { EstablishmentSummary } from "@safeplate/shared";
import { heroMediaId, mediaIdFromPhotoUrl } from "../../data";
import { mediaById } from "../../fx/media/manifest";
import { mediaSrc } from "../../ui";

type Src = { src: string; srcSet?: string };

function rendition(id: string): Src | null {
  const m = mediaById(id);
  if (!m || m.kind !== "photo") return null;
  return mediaSrc(id, m.sizes.filter((w) => w <= 1440));
}

/** a card's photo, or null for the designed tile */
export function cardPhoto(p: Pick<EstablishmentSummary, "photoUrl">): Src | null {
  if (!p.photoUrl) return null;
  const id = mediaIdFromPhotoUrl(p.photoUrl);
  return id ? rendition(id) : { src: p.photoUrl };
}

/** the Restaurant hero: the dish after a pass, a neutral room or kitchen detail after any other result; null = tile */
export function heroPhoto(p: Pick<EstablishmentSummary, "licenseNo" | "photoUrl" | "latestResult">): Src | null {
  const id = heroMediaId(p);
  if (id) return rendition(id);
  return p.photoUrl ? { src: p.photoUrl } : null;
}
