/**
 * Fictional mock data for the Style Lab (no backend calls in Phase 1).
 * Every business name is invented; neighborhoods and coordinates are plausible Boston locations.
 * Typed with @safeplate/shared so Phase 5 swaps in the API without changing components.
 */
import type {
  Alert,
  Chain,
  DataFreshness,
  EstablishmentDetail,
  Follow,
  Inspection,
  NearbyEstablishment,
  Result,
  Review,
  Severity,
  Violation,
  ViolationCategory,
} from "@safeplate/shared";

export const PASS: Result = { code: "PASS", label: "Pass", category: "pass" };
export const COND: Result = { code: "COND", label: "Conditional pass", category: "conditional" };
export const FAIL: Result = { code: "FAIL", label: "Fail", category: "fail" };

export const violationCategories: ViolationCategory[] = [
  { slug: "temperature", label: "Temperature" },
  { slug: "pests", label: "Pests" },
  { slug: "hygiene", label: "Hygiene" },
  { slug: "equipment", label: "Equipment" },
  { slug: "storage", label: "Storage" },
  { slug: "facility", label: "Facility" },
  { slug: "documentation", label: "Documentation" },
];

type VType = { code: string; description: string; severity: Severity; category: string };
const V: Record<string, VType> = {
  coldHold: { code: "V-301", description: "Cold-held food above 41°F", severity: 3, category: "temperature" },
  hotHold: { code: "V-302", description: "Hot-held food below 135°F", severity: 3, category: "temperature" },
  pests: { code: "V-110", description: "Evidence of rodent or insect activity", severity: 3, category: "pests" },
  handSink: { code: "V-205", description: "Hand sink blocked or missing soap", severity: 2, category: "hygiene" },
  sanitize: { code: "V-410", description: "Food-contact surfaces not sanitized", severity: 2, category: "hygiene" },
  dateMark: { code: "V-330", description: "Ready-to-eat food missing date marks", severity: 2, category: "storage" },
  cooler: { code: "V-512", description: "Refrigeration unit not holding temperature", severity: 2, category: "equipment" },
  manager: { code: "V-705", description: "Certified food protection manager not on site", severity: 2, category: "documentation" },
  cloths: { code: "V-210", description: "Wiping cloths not stored in sanitizer", severity: 1, category: "hygiene" },
  thermo: { code: "V-515", description: "Thermometer missing from cooler", severity: 1, category: "equipment" },
  floors: { code: "V-620", description: "Floors, walls, or ceilings in disrepair", severity: 1, category: "facility" },
  allergen: { code: "V-703", description: "Allergen awareness notice not posted", severity: 1, category: "documentation" },
};

let vid = 1;
let iid = 1;
const viol = (t: VType, comments: string | null = null, status: string = "Cited"): Violation => ({
  id: vid++,
  ...t,
  status,
  comments,
});
const insp = (date: string, result: Result, violations: Violation[]): Inspection => ({
  inspectionId: iid++,
  date,
  result,
  violations,
});

/** Demo "where I am": near Northeastern University. Never a real user's location. */
export const DEMO_LOCATION = { lat: 42.3398, lng: -71.0892, label: "Huntington Ave (demo location)" };

export const chain: Chain = { chainId: 1, chainName: "Bramble Bagel Co.", locationCount: 3 };

const base = (d: Omit<EstablishmentDetail, "followerCount" | "reviewSummary" | "chain" | "chainId" | "dbaName" | "licenseCategory" | "licenseStatus"> & Partial<EstablishmentDetail>): EstablishmentDetail => ({
  dbaName: null,
  chainId: null,
  chain: null,
  licenseCategory: "Eating & Drinking",
  licenseStatus: "Active",
  followerCount: 0,
  reviewSummary: { count: 0, average: null },
  ...d,
});
const bramble = { chainId: 1, chain: { id: 1, name: "Bramble Bagel Co." } };

export const establishments: EstablishmentDetail[] = [
  base({ licenseNo: "L-10421", businessName: "Copper Kettle Noodle Bar", address: "88 Peterborough St", zip: "02215", neighborhood: "Fenway", latitude: 42.3436, longitude: -71.0985, latestResult: { ...PASS, date: "2026-10-14" }, riskScore: 12, followerCount: 41, reviewSummary: { count: 3, average: 4.7 } }),
  base({ licenseNo: "L-10577", businessName: "Little Gull Oyster Co.", address: "312 Newbury St", zip: "02115", neighborhood: "Back Bay", latitude: 42.3486, longitude: -71.0868, latestResult: { ...PASS, date: "2026-09-02" }, riskScore: 18, followerCount: 63, reviewSummary: { count: 2, average: 4.5 } }),
  base({ licenseNo: "L-10893", businessName: "Mission Hill Morning Bakery", address: "1540 Tremont St", zip: "02120", neighborhood: "Mission Hill", latitude: 42.3331, longitude: -71.1041, latestResult: { ...COND, date: "2026-11-04" }, riskScore: 41, followerCount: 27, licenseCategory: "Retail Food", reviewSummary: { count: 2, average: 4.0 } }),
  base({ licenseNo: "L-11024", businessName: "Saffron & Salt Kitchen", address: "171 Harvard Ave", zip: "02134", neighborhood: "Allston", latitude: 42.3527, longitude: -71.1318, latestResult: { ...FAIL, date: "2026-11-18" }, riskScore: 78, followerCount: 19, reviewSummary: { count: 2, average: 3.5 } }),
  base({ licenseNo: "L-11102", businessName: "Dot Ave Dumpling House", address: "1205 Dorchester Ave", zip: "02125", neighborhood: "Dorchester", latitude: 42.3127, longitude: -71.0571, latestResult: { ...PASS, date: "2026-08-21" }, riskScore: 22, followerCount: 34, reviewSummary: { count: 1, average: 5 } }),
  base({ licenseNo: "L-11230", businessName: "Bramble Bagel Co.", dbaName: "Bramble Bagel Back Bay", address: "560 Boylston St", zip: "02116", neighborhood: "Back Bay", latitude: 42.3502, longitude: -71.0763, latestResult: { ...PASS, date: "2026-10-30" }, riskScore: 15, followerCount: 52, ...bramble, reviewSummary: { count: 1, average: 4 } }),
  base({ licenseNo: "L-11231", businessName: "Bramble Bagel Co.", dbaName: "Bramble Bagel Fenway", address: "1310 Boylston St", zip: "02215", neighborhood: "Fenway", latitude: 42.3449, longitude: -71.0949, latestResult: { ...COND, date: "2026-10-09" }, riskScore: 38, followerCount: 30, ...bramble }),
  base({ licenseNo: "L-11232", businessName: "Bramble Bagel Co.", dbaName: "Bramble Bagel Jamaica Plain", address: "689 Centre St", zip: "02130", neighborhood: "Jamaica Plain", latitude: 42.3125, longitude: -71.1143, latestResult: { ...FAIL, date: "2026-11-12" }, riskScore: 64, followerCount: 22, ...bramble, reviewSummary: { count: 2, average: 3.5 } }),
  base({ licenseNo: "L-11388", businessName: "Ferro Pizza Garage", address: "640 Tremont St", zip: "02118", neighborhood: "South End", latitude: 42.3427, longitude: -71.0752, latestResult: { ...PASS, date: "2026-09-25" }, riskScore: 9, followerCount: 71, reviewSummary: { count: 2, average: 4.5 } }),
  base({ licenseNo: "L-11459", businessName: "Juniper Tea Room", address: "48 Charles St", zip: "02114", neighborhood: "Beacon Hill", latitude: 42.3574, longitude: -71.0703, latestResult: { ...COND, date: "2026-10-22" }, riskScore: 45, followerCount: 15, reviewSummary: { count: 1, average: 4 } }),
  base({ licenseNo: "L-11506", businessName: "Harbor Stack Burgers", address: "25 Fan Pier Blvd", zip: "02210", neighborhood: "Seaport", latitude: 42.3531, longitude: -71.0443, latestResult: { ...FAIL, date: "2026-11-09" }, riskScore: 71, followerCount: 12, reviewSummary: { count: 1, average: 3 } }),
  base({ licenseNo: "L-11617", businessName: "Kumo Ramen Counter", address: "402 Washington St", zip: "02135", neighborhood: "Brighton", latitude: 42.3489, longitude: -71.1557, latestResult: { ...PASS, date: "2026-07-30" }, riskScore: 27, followerCount: 38, reviewSummary: { count: 1, average: 4 } }),
];

export const byLicense = (licenseNo: string) => establishments.find((e) => e.licenseNo === licenseNo);

export const inspections: Record<string, Inspection[]> = {
  "L-10421": [
    insp("2026-10-14", PASS, [viol(V.cloths!, "Corrected during inspection.", "Corrected")]),
    insp("2025-10-02", PASS, [viol(V.thermo!)]),
    insp("2024-09-17", COND, [viol(V.dateMark!, "Two containers of cooked rice unlabeled."), viol(V.floors!)]),
  ],
  "L-10577": [
    insp("2026-09-02", PASS, []),
    insp("2025-08-19", PASS, [viol(V.allergen!)]),
  ],
  "L-10893": [
    insp("2026-11-04", COND, [viol(V.cooler!, "Reach-in cooler at 45°F; unit serviced same day."), viol(V.manager!), viol(V.floors!)]),
    insp("2026-03-11", PASS, [viol(V.cloths!)]),
    insp("2025-04-28", PASS, []),
  ],
  "L-11024": [
    insp("2026-11-18", FAIL, [viol(V.coldHold!, "Prepared sauces held at 48°F."), viol(V.pests!, "Droppings observed in dry storage."), viol(V.handSink!), viol(V.sanitize!), viol(V.floors!)]),
    insp("2026-05-06", COND, [viol(V.dateMark!), viol(V.handSink!), viol(V.thermo!)]),
    insp("2025-11-20", FAIL, [viol(V.hotHold!, "Rice held at 118°F."), viol(V.sanitize!), viol(V.cloths!)]),
    insp("2025-06-02", PASS, [viol(V.allergen!)]),
  ],
  "L-11102": [
    insp("2026-08-21", PASS, [viol(V.thermo!), viol(V.cloths!)]),
    insp("2025-08-14", COND, [viol(V.dateMark!), viol(V.cooler!)]),
  ],
  "L-11230": [
    insp("2026-10-30", PASS, [viol(V.allergen!)]),
    insp("2025-11-06", PASS, []),
  ],
  "L-11231": [
    insp("2026-10-09", COND, [viol(V.sanitize!, "Slicer not sanitized between uses."), viol(V.thermo!)]),
    insp("2025-10-15", PASS, [viol(V.floors!)]),
  ],
  "L-11232": [
    insp("2026-11-12", FAIL, [viol(V.coldHold!, "Cream cheese tubs at 50°F at front counter."), viol(V.handSink!), viol(V.manager!)]),
    insp("2026-04-03", PASS, [viol(V.cloths!)]),
    insp("2025-10-21", COND, [viol(V.dateMark!), viol(V.floors!)]),
  ],
  "L-11388": [
    insp("2026-09-25", PASS, []),
    insp("2025-09-30", PASS, [viol(V.thermo!)]),
    insp("2024-10-08", PASS, []),
  ],
  "L-11459": [
    insp("2026-10-22", COND, [viol(V.dateMark!, "Scones and tea sandwiches missing date labels."), viol(V.allergen!)]),
    insp("2025-10-29", PASS, [viol(V.cloths!)]),
  ],
  "L-11506": [
    insp("2026-11-09", FAIL, [viol(V.hotHold!, "Burger patties held at 120°F."), viol(V.pests!, "Fruit flies near bar drain."), viol(V.cooler!)]),
    insp("2026-06-17", COND, [viol(V.sanitize!), viol(V.thermo!)]),
    insp("2025-12-03", PASS, []),
    insp("2025-05-20", FAIL, [viol(V.coldHold!), viol(V.handSink!)]),
    insp("2024-11-12", PASS, [viol(V.floors!)]),
  ],
  "L-11617": [
    insp("2026-07-30", PASS, [viol(V.cloths!), viol(V.floors!)]),
    insp("2025-07-24", COND, [viol(V.cooler!), viol(V.thermo!)]),
  ],
};

let rid = 1;
const review = (userName: string, rating: number, body: string, createdAt: string): Review => ({ reviewId: rid++, userName, rating, body, createdAt });

export const reviews: Record<string, Review[]> = {
  "L-10421": [
    review("Priya S.", 5, "Spotless open kitchen and the broth is worth the wait.", "2026-11-02T19:12:00-05:00"),
    review("Marcus T.", 5, "Quick lunch before class. Staff wipe tables between every guest.", "2026-10-21T12:40:00-04:00"),
    review("Hana K.", 4, "Great noodles, a little cramped at peak hours.", "2026-09-30T18:05:00-04:00"),
  ],
  "L-10577": [
    review("Dev P.", 5, "Fresh oysters, clear allergen info on the menu.", "2026-10-11T20:15:00-04:00"),
    review("Lena R.", 4, "Pricey but consistent.", "2026-08-28T19:44:00-04:00"),
  ],
  "L-10893": [
    review("Sam O.", 4, "Best morning buns on the hill. Glad the cooler got fixed.", "2026-11-08T08:21:00-05:00"),
    review("Ana G.", 4, "Friendly, busy, worth it.", "2026-10-02T09:03:00-04:00"),
  ],
  "L-11024": [
    review("Jordan W.", 4, "Food is delicious, hope they sort out the inspection issues.", "2026-11-20T19:30:00-05:00"),
    review("Chris B.", 3, "Inconsistent lately.", "2026-09-14T20:02:00-04:00"),
  ],
  "L-11102": [review("Mei L.", 5, "Handmade dumplings, very clean dining room.", "2026-09-05T13:10:00-04:00")],
  "L-11230": [review("Tom H.", 4, "Reliable bagels, fast line.", "2026-11-01T07:55:00-04:00")],
  "L-11232": [
    review("Nina D.", 4, "Great everything bagel. Counter area looked busy and a bit messy.", "2026-11-15T08:40:00-05:00"),
    review("Omar F.", 3, "Hoping the next inspection goes better; staff were friendly.", "2026-10-30T09:12:00-04:00"),
  ],
  "L-11388": [
    review("Ines F.", 5, "Wood-fired and spotless.", "2026-10-03T19:00:00-04:00"),
    review("Rob C.", 4, "Great crust, loud room.", "2026-09-12T20:30:00-04:00"),
  ],
  "L-11459": [review("Grace N.", 4, "Lovely afternoon tea.", "2026-10-26T15:20:00-04:00")],
  "L-11506": [review("Eli V.", 3, "Good burgers, sticky tables.", "2026-10-18T18:45:00-04:00")],
  "L-11617": [review("Yuki A.", 4, "Rich tonkotsu, quick service.", "2026-08-09T19:15:00-04:00")],
};

const haversine = (lat1: number, lng1: number, lat2: number, lng2: number) => {
  const r = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(toRad(lat2 - lat1) / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(toRad(lng2 - lng1) / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(a));
};

/** Mock of sp_nearby from DEMO_LOCATION (the real distance comes from ST_Distance_Sphere). */
export const nearby: NearbyEstablishment[] = establishments
  .map(({ licenseCategory: _c, licenseStatus: _s, chain: _ch, followerCount: _f, reviewSummary: _r, ...e }) => ({
    ...e,
    distanceM: Math.round(haversine(DEMO_LOCATION.lat, DEMO_LOCATION.lng, e.latitude!, e.longitude!)),
  }))
  .sort((a, b) => a.distanceM - b.distanceM);

export const chainLocations = establishments.filter((e) => e.chainId === chain.chainId);

const followOf = (licenseNo: string, followedAt: string): Follow => {
  const e = byLicense(licenseNo)!;
  return { licenseNo, businessName: e.dbaName ?? e.businessName, neighborhood: e.neighborhood, followedAt, latestResult: e.latestResult, riskScore: e.riskScore };
};
export const follows: Follow[] = [
  followOf("L-11024", "2026-06-01T10:00:00-04:00"),
  followOf("L-11232", "2026-05-12T09:30:00-04:00"),
  followOf("L-10421", "2026-03-03T18:20:00-05:00"),
  followOf("L-10893", "2026-01-15T08:10:00-05:00"),
];

const alertOf = (alertId: number, licenseNo: string, createdAt: string, isRead: boolean): Alert => {
  const e = byLicense(licenseNo)!;
  const latest = inspections[licenseNo]![0]!;
  return { alertId, inspectionId: latest.inspectionId, licenseNo, businessName: e.dbaName ?? e.businessName, inspectionDate: latest.date, result: latest.result, createdAt, isRead };
};
export const alerts: Alert[] = [
  alertOf(4, "L-11024", "2026-11-19T07:02:00-05:00", false),
  alertOf(3, "L-11232", "2026-11-13T07:01:00-05:00", false),
  { ...alertOf(2, "L-11024", "2025-11-21T07:00:00-05:00", true), inspectionId: inspections["L-11024"]![2]!.inspectionId, inspectionDate: "2025-11-20", result: FAIL },
  { ...alertOf(1, "L-11506", "2025-05-21T07:00:00-04:00", true), inspectionId: inspections["L-11506"]![3]!.inspectionId, inspectionDate: "2025-05-20", result: FAIL },
];

export const freshness: DataFreshness = { lastLoadedAt: "2026-11-20T09:00:00-05:00" };
export const stats = { establishments: 3184, inspectionsLastYear: 9412, neighborhoods: 23 };
