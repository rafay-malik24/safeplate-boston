/**
 * F2 search data (mock, Phase 1B): the kit's seeded places with a street address, the violation
 * categories cited at the last visit, and an illustrative dish photo per cuisine word. Filtering and
 * sorting follow the shared SearchQuery (q, neighborhood, violation, result, sort) plus a client-side
 * risk range. Kept in this folder so the variant stays self-contained.
 */
import type { SearchQuery } from "@safeplate/shared";
import { formatDate, RISK_BAND_LABEL, riskBand, STATUS_LABEL } from "../../../lib/format";
import { violationCategories } from "../../../mocks";
import { mockPlaces, rng, type MockPlace } from "../../kit/mock";
import type { MediaId } from "../../media/manifest";

export type ResultFilter = "all" | "pass" | "conditional" | "fail";
export type Sort = SearchQuery["sort"];

export interface Place extends MockPlace {
  street: string;
  /** Violation category slugs cited at the latest inspection. */
  categories: string[];
  photo: MediaId;
}

/** Real Boston streets; house numbers are invented. */
const STREETS = [
  "Tremont St", "Boylston St", "Hanover St", "Washington St", "Newbury St", "Centre St", "Dorchester Ave",
  "Massachusetts Ave", "Harrison Ave", "Cambridge St", "Charles St", "Blue Hill Ave", "Huntington Ave",
  "Commonwealth Ave", "Beacon St", "Salem St", "Broadway", "Meridian St", "Brighton Ave", "Columbus Ave",
];

/** Illustrative photos per cuisine word in the mock name (a dish, never the restaurant itself). */
const PHOTO: [RegExp, MediaId[]][] = [
  [/Noodle|Pho/, ["pho-overhead"]],
  [/Bagel/, ["bagels-stacked", "sourdough-crumb"]],
  [/Taqueria/, ["tacos-beef-cilantro"]],
  [/Oyster/, ["oysters-on-ice"]],
  [/Dumpling/, ["dumplings-pan-fried"]],
  [/Bakery/, ["croissants-baking-sheet", "sourdough-crumb"]],
  [/Café/, ["croissants-baking-sheet", "eggs-carton-grid"]],
  [/Slice/, ["pizza-slice-paper", "basil-leaves"]],
  [/Curry/, ["curry-steel-bowls", "spice-tin"]],
  [/Sushi/, ["sushi-salmon-pink"]],
  [/Cannoli/, ["cannoli-orange"]],
  [/Chowder/, ["clam-chowder"]],
  [/Market/, ["bell-peppers-market", "lemons-on-linen"]],
  [/Grill/, ["bell-peppers-market", "salad-blue-bowl"]],
  [/Tea Room/, ["lemons-on-linen"]],
  [/Diner/, ["eggs-carton-grid", "sourdough-crumb"]],
];

const SLUGS = violationCategories.map((c) => c.slug);

function build(): Place[] {
  const r = rng(2026);
  const seen = new Set<string>();
  return mockPlaces(200, 7)
    .filter((p) => (seen.has(p.name) ? false : (seen.add(p.name), true)))
    .map((p) => {
      const pick = PHOTO.find(([re]) => re.test(p.name))?.[1] ?? ["salad-blue-bowl"];
      const n = p.violations === 0 ? 0 : Math.min(3, 1 + Math.floor(r() * Math.min(3, p.violations)));
      const cats = new Set<string>();
      // Critical findings lean toward temperature, pests and hygiene, like the real data.
      if (p.critical) cats.add(["temperature", "pests", "hygiene"][Math.floor(r() * 3)]!);
      while (cats.size < n) cats.add(SLUGS[Math.floor(r() * SLUGS.length)]!);
      return {
        ...p,
        street: `${10 + Math.floor(r() * 890)} ${STREETS[Math.floor(r() * STREETS.length)]}`,
        categories: [...cats],
        photo: pick[Math.floor(r() * pick.length)]!,
      };
    });
}

export const PLACES: Place[] = build();
export const TOTAL = PLACES.length;
export const CATEGORIES = violationCategories;
export const NEIGHBORHOOD_LIST = [...new Set(PLACES.map((p) => p.neighborhood))].sort((a, b) => a.localeCompare(b));

export interface Filters {
  q: string;
  result: ResultFilter;
  neighborhood: string;
  violation: string;
  risk: [number, number];
  sort: Sort;
}

export const DEFAULT_FILTERS: Filters = { q: "", result: "all", neighborhood: "", violation: "", risk: [0, 100], sort: "relevance" };

const norm = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Text match score: name prefix > name word > name > street > neighborhood (0 = no match). */
function score(p: Place, q: string): number {
  if (!q) return 1;
  const name = norm(p.name);
  if (name.startsWith(q)) return 5;
  if (name.split(/\s+/).some((w) => w.startsWith(q))) return 4;
  if (name.includes(q)) return 3;
  if (norm(p.street).includes(q)) return 2;
  if (norm(p.neighborhood).includes(q)) return 1.5;
  return 0;
}

export function applyFilters(places: Place[], f: Filters): Place[] {
  const q = norm(f.q.trim());
  const rows = places
    .map((p) => ({ p, s: score(p, q) }))
    .filter(({ p, s }) =>
      s > 0 &&
      (f.result === "all" || p.result === f.result) &&
      (!f.neighborhood || p.neighborhood === f.neighborhood) &&
      (!f.violation || p.categories.includes(f.violation)) &&
      p.risk >= f.risk[0] &&
      p.risk <= f.risk[1],
    );
  const recent = (a: Place, b: Place) => b.inspected.localeCompare(a.inspected) || a.name.localeCompare(b.name);
  rows.sort((a, b) => {
    switch (f.sort) {
      case "name":
        return a.p.name.localeCompare(b.p.name);
      case "risk":
        return b.p.risk - a.p.risk || a.p.name.localeCompare(b.p.name);
      case "recent":
        return recent(a.p, b.p);
      default:
        return b.s - a.s || recent(a.p, b.p);
    }
  });
  return rows.map((r) => r.p);
}

/** Number of filters that differ from the defaults (search text not included). */
export function activeCount(f: Filters): number {
  return (
    Number(f.result !== "all") +
    Number(!!f.neighborhood) +
    Number(!!f.violation) +
    Number(f.risk[0] !== 0 || f.risk[1] !== 100) +
    Number(f.sort !== "relevance")
  );
}

export const SORT_LABEL: Record<Sort, string> = { relevance: "Best match", name: "Name", risk: "Highest risk", recent: "Most recent" };

export const fmt = {
  date: (p: Place) => formatDate(p.inspected),
  status: (p: Place) => STATUS_LABEL[p.result],
  band: (p: Place) => RISK_BAND_LABEL[riskBand(p.risk)],
  violations: (p: Place) =>
    p.violations === 0 ? "No violations" : `${p.violations} violation${p.violations === 1 ? "" : "s"}${p.critical ? `, ${p.critical} critical` : ""}`,
  categories: (p: Place) => p.categories.map((s) => CATEGORIES.find((c) => c.slug === s)?.label ?? s).join(", "),
  /** Full accessible description of a result card. */
  card: (p: Place) =>
    `${p.name}, ${p.street}, ${p.neighborhood}. Latest result ${STATUS_LABEL[p.result]}, inspected ${formatDate(p.inspected)}. Risk ${p.risk} of 100, ${RISK_BAND_LABEL[riskBand(p.risk)]} (SafePlate's estimate).`,
};

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
