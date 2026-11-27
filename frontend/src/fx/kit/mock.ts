/**
 * Procedural mock data for maps, lists, and dashboards (Phase 1B; real data arrives in Phase 3).
 * Seeded, so every render and every test sees the same places. All names are invented.
 */
import type { ResultCategory } from "@safeplate/shared";
import { NEIGHBORHOODS } from "./copy";

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ["Bramble", "Harbor", "Copper", "Juniper", "Lantern", "Saltbox", "Tidewater", "Fig & Fennel", "Granite", "Cobble", "Marigold", "Wharf", "Sparrow", "Kettle", "Ember", "Clover", "Beacon", "Orchard", "Ferry", "Larkspur"];
const SECOND = ["Kitchen", "Noodle House", "Bagel Co.", "Taqueria", "Oyster Bar", "Dumpling Room", "Bakery", "Pho", "Slice", "Curry House", "Diner", "Café", "Sushi Counter", "Cannoli Shop", "Chowder Hall", "Grill", "Market", "Tea Room"];

/** Approximate centers of a few neighborhoods (for plausible clustering). */
const CENTERS: [number, number][] = [
  [42.3505, -71.0763], [42.3601, -71.0589], [42.3647, -71.0542], [42.3398, -71.0892], [42.3519, -71.0552], [42.3736, -71.0395],
  [42.3076, -71.1144], [42.3188, -71.0846], [42.3324, -71.0465], [42.3496, -71.1324], [42.3584, -71.0598], [42.3601, -71.0705],
];

export interface MockPlace {
  id: string;
  name: string;
  neighborhood: string;
  lat: number;
  lng: number;
  result: Extract<ResultCategory, "pass" | "conditional" | "fail">;
  risk: number;
  inspected: string; // YYYY-MM-DD
  violations: number;
  critical: number;
}

/** n places around Boston, seeded. Result mix ≈ 70 % pass / 20 % conditional / 10 % fail. */
export function mockPlaces(n = 120, seed = 7): MockPlace[] {
  const r = rng(seed);
  const out: MockPlace[] = [];
  for (let i = 0; i < n; i++) {
    const c = CENTERS[Math.floor(r() * CENTERS.length)]!;
    const u = r(), v = r();
    const rad = Math.sqrt(-2 * Math.log(u + 1e-9)) * 0.006;
    const lat = c[0] + rad * Math.cos(2 * Math.PI * v);
    const lng = c[1] + rad * 1.35 * Math.sin(2 * Math.PI * v);
    const roll = r();
    const result = roll < 0.7 ? "pass" : roll < 0.9 ? "conditional" : "fail";
    const risk = Math.round(result === "pass" ? 5 + r() * 30 : result === "conditional" ? 30 + r() * 35 : 60 + r() * 38);
    const day = 1 + Math.floor(r() * 300);
    const d = new Date(Date.UTC(2026, 0, 1) + day * 86400000).toISOString().slice(0, 10);
    const violations = result === "pass" ? Math.floor(r() * 3) : result === "conditional" ? 2 + Math.floor(r() * 4) : 4 + Math.floor(r() * 6);
    out.push({
      id: `L-${(100000 + Math.floor(r() * 899999)).toString()}`,
      name: `${FIRST[Math.floor(r() * FIRST.length)]} ${SECOND[Math.floor(r() * SECOND.length)]}`,
      neighborhood: NEIGHBORHOODS[Math.floor(r() * NEIGHBORHOODS.length)]!,
      lat: +lat.toFixed(5),
      lng: +lng.toFixed(5),
      result,
      risk,
      inspected: d,
      violations,
      critical: result === "fail" ? 1 + Math.floor(r() * 3) : result === "conditional" ? Math.floor(r() * 2) : 0,
    });
  }
  return out;
}

/** Haversine distance in meters. */
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000, toR = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
