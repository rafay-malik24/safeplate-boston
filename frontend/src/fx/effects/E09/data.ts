/**
 * E09 data: fifty invented Boston places (seeded mocks, deduplicated, A–Z like the reference index),
 * each paired with a photo that matches what the name says it serves. No faces in any photo.
 */
import type { MediaId } from "../../media/manifest";
import { mockPlaces, type MockPlace } from "../../kit/mock";

export interface IndexPlace extends MockPlace {
  n: number;
  photo: MediaId;
}

/** Suffix of the invented name → photos to rotate through (manifest ids; video ids use their poster). */
const BY_KIND: [string, MediaId[]][] = [
  ["Bagel Co.", ["bagels-stacked", "sourdough-crumb"]],
  ["Cannoli Shop", ["cannoli-orange", "lemons-on-linen"]],
  ["Noodle House", ["pho-overhead", "ladles-steel-rack"]],
  ["Sushi Counter", ["sushi-salmon-pink", "gloved-hands-prep"]],
  ["Tea Room", ["table-setting-glassware", "table-detail-wood"]],
  ["Curry House", ["curry-steel-bowls", "spice-tin"]],
  ["Bakery", ["croissants-baking-sheet"]],
  ["Chowder Hall", ["clam-chowder", "boston-harbor-dusk"]],
  ["Café", ["bistro-tables-plants", "teal-banquette", "table-detail-wood"]],
  ["Market", ["bell-peppers-market", "eggs-carton-grid", "basil-leaves"]],
  ["Oyster Bar", ["oysters-on-ice"]],
  ["Pho", ["pho-overhead"]],
  ["Taqueria", ["tacos-beef-cilantro"]],
  ["Slice", ["pizza-slice-paper"]],
  ["Grill", ["oil-pour-pan", "thermometer-in-pot"]],
  ["Dumpling Room", ["dumplings-pan-fried", "ladles-steel-rack"]],
  ["Diner", ["teal-banquette"]],
  ["Kitchen", ["gloved-hands-prep", "canisters-labeled"]],
];

function build(): IndexPlace[] {
  const seen = new Set<string>();
  const picked: MockPlace[] = [];
  for (const p of mockPlaces(400, 9)) {
    if (seen.has(p.name)) continue;
    seen.add(p.name);
    picked.push(p);
    if (picked.length === 50) break;
  }
  picked.sort((a, b) => a.name.localeCompare(b.name, "en"));
  const used = new Map<string, number>();
  return picked.map((p, i) => {
    const kind = BY_KIND.find(([s]) => p.name.endsWith(s));
    const list = kind?.[1] ?? ["table-detail-wood"];
    const k = used.get(kind?.[0] ?? "") ?? 0;
    used.set(kind?.[0] ?? "", k + 1);
    return { ...p, n: i + 1, photo: list[k % list.length]! };
  });
}

export const PLACES: IndexPlace[] = build();
/** Distinct photos, for preloading. */
export const PHOTOS: MediaId[] = [...new Set(PLACES.map((p) => p.photo))];
