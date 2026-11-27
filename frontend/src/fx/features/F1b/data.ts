/**
 * F1b local data: the nearest mock places to the user's (demo) location, with an illustrative dish
 * photo per cuisine and a neighborhood label taken from the nearest real neighborhood center (the
 * kit's mock neighborhood field is random, which would read wrong on a map). Kept in this folder so
 * the variant stays self-contained.
 */
import { useCallback, useState } from "react";
import { DEMO_LOCATION } from "../../../mocks";
import { formatDate, formatDistance, RISK_BAND_LABEL, riskBand, STATUS_LABEL } from "../../../lib/format";
import { distanceM, mockPlaces, type MockPlace } from "../../kit/mock";
import type { MediaId } from "../../media/manifest";

export interface Origin {
  lat: number;
  lng: number;
  /** Short place name used in copy ("Near Huntington Ave"). */
  label: string;
  demo: boolean;
}

export const DEMO_ORIGIN: Origin = { lat: DEMO_LOCATION.lat, lng: DEMO_LOCATION.lng, label: "Huntington Ave", demo: true };
const BOSTON = { lat: 42.3554, lng: -71.0605 };

export interface Place extends MockPlace {
  distanceM: number;
  photo: MediaId;
  area: string;
}

/** Illustrative photo per cuisine word in the mock name (a dish, never the restaurant itself). */
const PHOTO: [RegExp, MediaId][] = [
  [/Noodle|Pho/, "pho-overhead"],
  [/Bagel/, "bagels-stacked"],
  [/Taqueria/, "tacos-beef-cilantro"],
  [/Oyster/, "oysters-on-ice"],
  [/Dumpling/, "dumplings-pan-fried"],
  [/Bakery|Café/, "croissants-baking-sheet"],
  [/Slice/, "pizza-slice-paper"],
  [/Curry/, "curry-steel-bowls"],
  [/Sushi/, "sushi-salmon-pink"],
  [/Cannoli/, "cannoli-orange"],
  [/Chowder/, "clam-chowder"],
  [/Market|Grill/, "bell-peppers-market"],
  [/Tea Room/, "lemons-on-linen"],
  [/Diner/, "sourdough-crumb"],
];
const photoFor = (name: string): MediaId => PHOTO.find(([re]) => re.test(name))?.[1] ?? "salad-blue-bowl";

/** Neighborhood centers (approximate) for labels. */
const AREAS: [number, number, string][] = [
  [42.3505, -71.0763, "Back Bay"], [42.3601, -71.0589, "Downtown"], [42.3647, -71.0542, "North End"],
  [42.3445, -71.0975, "Fenway"], [42.3519, -71.0552, "Chinatown"], [42.3736, -71.0395, "East Boston"],
  [42.3076, -71.1144, "Jamaica Plain"], [42.3188, -71.0846, "Roxbury"], [42.3324, -71.0465, "South Boston"],
  [42.3496, -71.1324, "Allston"], [42.3601, -71.0705, "Beacon Hill"], [42.3317, -71.104, "Mission Hill"],
  [42.341, -71.073, "South End"],
];
const areaFor = (p: { lat: number; lng: number }) =>
  AREAS.reduce((best, a) => (distanceM(p, { lat: a[0], lng: a[1] }) < distanceM(p, { lat: best[0], lng: best[1] }) ? a : best))[2];

/** The n nearest places to `origin` (unique names, nearest first). */
export function nearbyPlaces(origin: Origin, n: number): Place[] {
  const seen = new Set<string>();
  return mockPlaces(120, 7)
    .map((p) => ({ ...p, distanceM: distanceM(origin, p), photo: photoFor(p.name), area: areaFor(p) }))
    .sort((a, b) => a.distanceM - b.distanceM)
    .filter((p) => (seen.has(p.name) ? false : (seen.add(p.name), true)))
    .slice(0, n);
}

export const fmt = {
  dist: (p: Place) => formatDistance(p.distanceM),
  date: (p: Place) => formatDate(p.inspected),
  status: (p: Place) => STATUS_LABEL[p.result],
  risk: (p: Place) => `${p.risk} · ${RISK_BAND_LABEL[riskBand(p.risk)]}`,
  violations: (p: Place) =>
    `${p.violations} violation${p.violations === 1 ? "" : "s"}${p.critical ? `, ${p.critical} critical` : ", none critical"}`,
  /** Marker name: "Name, Pass, 0.3 mi" (ACCESSIBILITY.md). */
  marker: (p: Place) => `${p.name}, ${STATUS_LABEL[p.result]}, ${formatDistance(p.distanceM)}`,
};

/**
 * "Check where I am": asks the browser only when the button is pressed (never on load). Inside
 * Boston the list re-centers on the real position, kept in memory only (never stored or sent);
 * otherwise the demo location stays.
 */
export function useLocate() {
  const [origin, setOrigin] = useState<Origin>(DEMO_ORIGIN);
  const [status, setStatus] = useState("");
  const locate = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setStatus("This browser can't share a location, so results stay near Huntington Ave.");
      return;
    }
    setStatus("Asking your browser for your location…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (distanceM(here, BOSTON) > 15000) {
          setStatus("You're outside Boston, so this demo stays near Huntington Ave.");
          return;
        }
        setOrigin({ ...here, label: "you", demo: false });
        setStatus("Showing places near you. Your location isn't saved.");
      },
      () => setStatus("Location is off, so results stay near Huntington Ave."),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 },
    );
  }, []);
  return { origin, status, locate };
}

/** Rough walking estimate: straight-line distance × 1.3 street factor at 80 m/min. */
export const walkMin = (p: Place) => Math.max(1, Math.round((p.distanceM * 1.3) / 80));
