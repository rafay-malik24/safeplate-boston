/**
 * Mock adapter check: `npx tsx scripts/check-mock.ts` (from frontend/).
 * 1. Calls every SafePlateApi method with representative inputs and parses each response with its shared zod
 *    schema (routes[name].response), plus the error paths (400 / 401 / 403 / 404 / 409, injected 503).
 * 2. Roster consistency: unique license numbers, inspection and violation ids; neighborhood ↔ coordinates; every
 *    date on or before the data's as-of date (Nov 1, 2026); lab facts for named places.
 * 3. Canonical numbers: the City-wide tables sum to 9,412 / 6,683 / 847 / 3,184 / 1,260; 23 neighborhoods.
 * Exits 1 on the first failed section with every failure listed.
 */
import { routes, type RouteName } from "@safeplate/shared";
import { ApiError, type SafePlateApi } from "../src/data/api";
import { createMockApi } from "../src/data/mock/adapter";
import { CANON, CANON_SUMS, NEIGHBORHOODS } from "../src/data/mock/city";
import { historyOf } from "../src/data/mock/history";
import { CENTERS, roster } from "../src/data/mock/roster";
import { seedReviews } from "../src/data/mock/seed";
import { DATA_AS_OF } from "../src/data/mock/time";
import { COPLEY_SQUARE, distanceM, mostImproved } from "../src/data/places";

const failures: string[] = [];
const covered = new Set<RouteName>();
let checks = 0;
function ok(cond: unknown, msg: string) {
  checks++;
  if (!cond) failures.push(msg);
}
function parse<R extends RouteName>(name: R, data: unknown) {
  covered.add(name);
  const r = routes[name].response.safeParse(data);
  ok(r.success, `${name}: response fails its schema${r.success ? "" : ": " + JSON.stringify(r.error.issues[0])}`);
  return data as Awaited<ReturnType<SafePlateApi[R]>>;
}
async function expectError(label: string, status: number, fn: () => Promise<unknown>, name?: RouteName) {
  if (name) covered.add(name);
  try {
    await fn();
    ok(false, `${label}: expected ${status}, got success`);
  } catch (e) {
    ok(e instanceof ApiError && e.status === status, `${label}: expected ApiError ${status}, got ${e instanceof ApiError ? e.status + " " + e.code : String(e)}`);
  }
}

const api = createMockApi({ latency: 0, persist: false, readUrl: false });

/* ------------------------------------------------------------------ 1. every route */

const meta = parse("meta", await api.meta());
ok(meta.asOf === "2026-11-01" && meta.stats?.inspections === 9412 && meta.stats.passRate === 0.71 && meta.stats.establishments === 3184 && meta.stats.neighborhoods === 23, "meta: canonical numbers");
parse("health", await api.health());

const near = parse("nearby", await api.nearby({ lat: COPLEY_SQUARE.lat, lng: COPLEY_SQUARE.lng }));
ok(near.items.length > 0 && near.items.length <= 25, "nearby: default limit 25");
ok(near.items.every((x, i, a) => x.distanceM <= 800 && (i === 0 || a[i - 1]!.distanceM <= x.distanceM)), "nearby: within 800 m, nearest first");
const wide = parse("nearby", await api.nearby({ lat: COPLEY_SQUARE.lat, lng: COPLEY_SQUARE.lng, radius: 5000, limit: 50 }));
ok(wide.items.length === 50, "nearby: radius 5000 fills limit 50");
await expectError("nearby: outside Boston", 400, () => api.nearby({ lat: 40.7, lng: -74 }));

const all = parse("search", await api.search());
ok(all.total === roster().all.length && all.items.length === 20 && all.offset === 0, "search: no filters = every place, page of 20");
ok(all.facets?.neighborhood.length === 23 && all.facets.result.reduce((s, x) => s + x.count, 0) === all.total, "search: facets cover 23 neighborhoods, result counts sum to total");
const pho = parse("search", await api.search({ q: "pho", sort: "name", limit: 50 }));
ok(pho.total > 0 && pho.items.every((x) => /pho/i.test(x.businessName + " " + x.cuisine)), "search: q=pho matches names / cuisine");
const filtered = parse("search", await api.search({ results: ["fail", "conditional"], riskMax: 70, cuisines: ["noodles"], withinDays: 365, sort: "risk" }));
ok(filtered.items.every((x, i, a) => x.latestResult?.category !== "pass" && (x.riskScore ?? 0) <= 70 && x.cuisineGroup === "noodles" && (i === 0 || (a[i - 1]!.riskScore ?? 0) <= (x.riskScore ?? 0))), "search: multi filters + risk sort");
const csv = parse("search", await api.search({ results: "pass,fail" as never, neighborhoods: "2,11" as never }));
ok(csv.total > 0 && csv.items.every((x) => (x.neighborhood === "Back Bay" || x.neighborhood === "Fenway") && x.latestResult?.category !== "conditional"), "search: comma-separated lists (URL form)");
const nearest = parse("search", await api.search({ lat: COPLEY_SQUARE.lat, lng: COPLEY_SQUARE.lng, limit: 10 }));
const dists = nearest.items.map((x) => distanceM(COPLEY_SQUARE, { lat: x.latitude!, lng: x.longitude! }));
ok(dists.every((d, i) => i === 0 || dists[i - 1]! <= d), "search: relevance with a point = nearest first");
const page2 = parse("search", await api.search({ limit: 20, offset: 20 }));
ok(page2.offset === 20 && page2.items[0]?.licenseNo !== all.items[0]?.licenseNo, "search: offset pages");
const pests = parse("search", await api.search({ violation: "pests", limit: 50 }));
ok(pests.total > 0, "search: violation category filter");
await expectError("search: bad sort", 400, () => api.search({ sort: "loudest" as never }));

const juniper = roster().byName.get("Juniper Grill")!;
const det = parse("establishment", await api.establishment({ licenseNo: juniper.id }));
ok(det.businessName === "Juniper Grill" && det.neighborhood === "Charlestown" && det.riskScore === 61 && det.latestResult?.date === "2026-09-11" && det.latestResult.category === "conditional", "establishment: lab facts for Juniper Grill");
ok(det.chain?.id === 1 && det.chainLocationCount === 3 && det.riskChange?.from === 52 && det.riskChange.to === 61, "establishment: chain + risk change");
ok(det.riskCompare?.[0]?.count === roster().all.length && det.photoUrl?.startsWith("/media/") === true, "establishment: risk compare + photo");
await expectError("establishment: unknown license", 404, () => api.establishment({ licenseNo: "L-1" }));
const ins = parse("inspections", await api.inspections({ licenseNo: juniper.id }));
ok(ins.items.map((v) => v.date).join(" ") === "2026-09-11 2025-12-08 2025-03-12 2024-08-05 2024-07-15 2023-10-13", "inspections: Juniper Grill history = lab");
ok(ins.items.every((v) => v.violations.every((x) => typeof x.plain === "string")), "inspections: plain-language lines");
const revs = parse("reviews", await api.reviews({ licenseNo: juniper.id }));
ok(revs.items.length === det.reviewSummary.count, "reviews: count = summary");

const chains = parse("chains", await api.chains());
ok(chains.items.map((c) => `${c.chainName}:${c.locationCount}`).join(",") === "Juniper Grill:3,Bramble Bagel Co.:3,Copper Café:4", "chains: the lab's three chains");
const cmp = parse("chainCompare", await api.chainCompare({ id: 3 }));
ok(cmp.locations.length === 4 && cmp.locations.every((l) => l.businessName === "Copper Café" && l.chainId === 3), "chainCompare: Copper Café locations");
await expectError("chainCompare: unknown", 404, () => api.chainCompare({ id: 99 }));
const hoods = parse("neighborhoods", await api.neighborhoods());
ok(hoods.items.length === 23, "neighborhoods: 23");
parse("violationCategories", await api.violationCategories());

const rec = parse("recovery", await api.recovery());
ok(rec.items.length > 0 && rec.items.every((r) => r.nextPassDate == null || r.nextPassDate > r.failDate), "recovery: next pass after the fail");
ok(mostImproved(rec.items).length > 0, "recovery: some places passed again");
const rvi = parse("reviewsVsInspections", await api.reviewsVsInspections());
ok(rvi.items.length > 0 && rvi.items.every((x) => x.reviewCount >= 3), "reviewsVsInspections: minReviews default 3");
parse("reviewsVsInspections", await api.reviewsVsInspections({ minReviews: 6 }));
const ni = parse("neighborhoodInsights", await api.neighborhoodInsights());
ok(ni.items.length === 23 && ni.city?.inspections === 9412 && ni.city.passed === 6683 && ni.city.failed === 847 && ni.city.conditional === 1882, "neighborhoodInsights: 23 + canonical city totals");
ok(ni.items.reduce((s, x) => s + x.establishments, 0) === 3184 && ni.items.every((x) => (x.months ?? []).reduce((s, m) => s + m.inspections, 0) === x.inspections), "neighborhoodInsights: places sum 3,184; months sum per neighborhood");

parse("csrf", await api.csrf());
await expectError("me: signed out", 401, () => api.me(), "me");
await expectError("follows: signed out", 401, () => api.follows(), "follows");
await expectError("login: wrong password shape", 401, () => api.login({ email: "sam@example.com", password: "short" }));
await expectError("login: unknown email", 401, () => api.login({ email: "nobody@example.com", password: "a long enough pass" }));
await expectError("login: not an email", 400, () => api.login({ email: "nope", password: "x" }));

const sam = parse("login", await api.login({ email: "SAM@example.com ", password: "correct horse battery" }));
ok(sam.name === "Sam Rivera" && sam.role === "diner", "login: demo diner");
parse("me", await api.me());
const fol = parse("follows", await api.follows());
ok(fol.items.length === 11 && fol.items.every((f) => f.establishment?.licenseNo === f.licenseNo), "follows: the lab's six + five");
ok(fol.items[0]?.businessName === "Copper Café" && fol.items[0].latestResult?.category === "closed", "follows: newest result first (the Downtown closure)");
const al = parse("alerts", await api.alerts());
ok(al.items.length === 7 && al.unread === 3 && al.items[0]?.businessName === "Copper Café" && al.items[0].result.category === "closed" && al.items[0].previousResult?.category === "fail", "alerts: seven seeded, three unread, newest = the closure after a fail");
ok(al.items.every((a) => a.result.category === "fail" || a.result.category === "closed"), "alerts: only fail / closed results (trigger rule)");
ok(al.items.every((a) => !("kind" in a) && !("scoreFrom" in a)), "alerts: no score-change kind");
const followedAt = new Map(fol.items.map((f) => [f.licenseNo, f.followedAt]));
ok(al.items.every((a) => Date.parse(a.createdAt) >= Date.parse(a.inspectionDate) && a.inspectionDate >= (followedAt.get(a.licenseNo) ?? "9").slice(0, 10)), "alerts: for followed places, inspected after the follow, created after the inspection");
const target = roster().byName.get("Harbor Kitchen")!;
const before = (await api.establishment({ licenseNo: target.id })).followerCount;
parse("follow", await api.follow({ licenseNo: target.id }));
parse("follow", await api.follow({ licenseNo: target.id })); // idempotent
ok((await api.establishment({ licenseNo: target.id })).followerCount === before + 1, "follow: follower count +1 (once)");
parse("unfollow", await api.unfollow({ licenseNo: target.id }));
ok((await api.follows()).items.length === 11, "unfollow: back to eleven");
parse("readAlert", await api.readAlert({ id: 6 }));
ok((await api.alerts()).unread === 2, "readAlert: unread 3 → 2");
await expectError("readAlert: not mine / missing", 404, () => api.readAlert({ id: 9999 }));
await expectError("admin as diner", 403, () => api.adminInspection({ licenseNo: target.id, date: "2026-11-01", resultCode: "PASS" }));
const myReview = parse("addReview", await api.addReview({ licenseNo: target.id }, { rating: 4, body: "Tidy counter, quick service." }));
ok((await api.reviews({ licenseNo: target.id })).items[0]?.reviewId === myReview.reviewId, "addReview: newest first");
parse("logout", await api.logout());
await expectError("logout: twice", 401, () => api.logout());

parse("login", await api.login({ email: "admin@example.com", password: "admin demo password" }));
const ferry = roster().byName.get("Ferry Grill")!;
const riskBefore = (await api.establishment({ licenseNo: ferry.id })).riskScore!;
const made = parse("adminInspection", await api.adminInspection({ licenseNo: ferry.id, date: "2026-11-01", resultCode: "FAIL", violations: [{ code: "V-301", comments: "Soup at 48°F." }, { code: "V-110" }] }));
ok(made.alertsCreated === 1, "adminInspection: fail → one alert for Sam (follows Ferry Grill)");
const wharf = roster().byName.get("Wharf Oyster Bar")!, ferryCafe = roster().byName.get("Ferry Café")!;
ok((await api.adminInspection({ licenseNo: wharf.id, date: "2026-11-01", resultCode: "PASS" })).alertsCreated === 0, "adminInspection: pass → no alert");
ok((await api.adminInspection({ licenseNo: ferryCafe.id, date: "2026-10-31", resultCode: "CLOSED", violations: [{ code: "V-110" }] })).alertsCreated === 1, "adminInspection: closed → one alert");
ok((await api.adminInspection({ licenseNo: target.id, date: "2026-10-31", resultCode: "FAIL" })).alertsCreated === 0, "adminInspection: fail at a place nobody follows → no alert");
await expectError("adminInspection: same date", 409, () => api.adminInspection({ licenseNo: ferry.id, date: "2026-11-01", resultCode: "PASS" }));
await expectError("adminInspection: unknown result", 400, () => api.adminInspection({ licenseNo: ferry.id, date: "2026-10-30", resultCode: "MAYBE" }));
await expectError("adminInspection: future", 400, () => api.adminInspection({ licenseNo: ferry.id, date: "2026-12-25", resultCode: "PASS" }));
const after = await api.establishment({ licenseNo: ferry.id });
ok(after.latestResult?.category === "fail" && after.latestResult.date === "2026-11-01" && after.riskScore! > riskBefore && after.inspectionCount === historyOf(ferry).visits.length + 1, "adminInspection: latest result + risk move");
const seedRev = seedReviews()[0]!;
parse("adminDeleteReview", await api.adminDeleteReview({ id: seedRev.reviewId }));
await expectError("adminDeleteReview: again", 404, () => api.adminDeleteReview({ id: seedRev.reviewId }));
parse("adminDeleteReview", await api.adminDeleteReview({ id: myReview.reviewId }));
await api.logout();

await api.login({ email: "sam@example.com", password: "correct horse battery" });
const al2 = await api.alerts();
ok(al2.items.length === 9 && al2.unread === 4 && al2.items[0]?.licenseNo === ferryCafe.id && al2.items[0].result.category === "closed" && al2.items[1]?.licenseNo === ferry.id && al2.items[1].result.category === "fail" && al2.items[1].violationCount === 2, "trigger: Sam got the closure and the fail, newest first");
parse("deleteMe", await api.deleteMe());
await expectError("login after delete", 401, () => api.login({ email: "sam@example.com", password: "correct horse battery" }));
const nu = parse("register", await api.register({ name: "Test Person", email: "test@example.com", password: "twelve chars ok" }));
ok(nu.role === "diner" && (await api.follows()).items.length === 0 && (await api.alerts()).unread === 0, "register: signed in, empty follows + alerts");
await expectError("register: same email", 409, () => api.register({ name: "Again", email: "test@example.com", password: "twelve chars ok" }));
await expectError("register: short password", 400, () => api.register({ name: "X", email: "x@example.com", password: "short" }));
await expectError("register: over 72 bytes", 400, () => api.register({ name: "X", email: "y@example.com", password: "é".repeat(40) }));

// latency + injected errors
api.control.configure({ latency: [350, 700] });
const t0 = performance.now();
await api.meta();
const took = performance.now() - t0;
ok(took >= 340 && took < 900, `latency: one call took ${Math.round(took)} ms (want 350–700)`);
api.control.configure({ latency: 0, errors: { search: 1 } });
await expectError("mockError=search", 503, () => api.search());
api.control.configure({ errors: {} });
parse("search", await api.search({ limit: 1 }));

const missing = (Object.keys(routes) as RouteName[]).filter((r) => !covered.has(r));
ok(missing.length === 0, "every route exercised (missing: " + missing.join(", ") + ")");

/* ------------------------------------------------------------------ 2. roster consistency */

const places = roster().all;
ok(places.length === 391 && places.filter((p) => p.source === "lab").length === 360, `roster: 360 lab + 7 chain + 24 supplement (got ${places.length})`);
ok(new Set(places.map((p) => p.id)).size === places.length, "roster: unique license numbers");
const hoodNames = new Set(NEIGHBORHOODS.map((n) => n.name));
ok(hoodNames.size === 23 && new Set(places.map((p) => p.neighborhood)).size === 23, "roster: all 23 neighborhoods have places");
for (const p of places) {
  ok(hoodNames.has(p.neighborhood), `${p.name}: unknown neighborhood ${p.neighborhood}`);
  // the generator places a point at most 2 radii from one of its own neighborhood's centres (1.35× in longitude)
  const own = CENTERS.filter((c) => c[2] === p.neighborhood);
  const d = Math.min(...own.map((c) => distanceM({ lat: c[0], lng: c[1] }, p) / (c[3] * 111_320)));
  ok(d <= 2 * 1.35 + 0.01, `${p.name} (${p.id}): coordinates ${p.lat}, ${p.lng} are not in ${p.neighborhood}`);
  ok(p.inspected <= DATA_AS_OF, `${p.name}: latest inspection after the as-of date`);
}
const inspIds = new Set<number>(), violIds = new Set<number>();
let dupInsp = 0, dupViol = 0, lateVisit = 0;
for (const p of places) {
  for (const v of historyOf(p).visits) {
    if (inspIds.has(v.inspectionId)) dupInsp++;
    inspIds.add(v.inspectionId);
    if (v.date > DATA_AS_OF) lateVisit++;
    for (const x of v.violations) { const id = v.inspectionId * 100 + x.n; if (violIds.has(id)) dupViol++; violIds.add(id); }
  }
}
ok(dupInsp === 0 && dupViol === 0, `roster: unique inspection (${dupInsp}) and violation (${dupViol}) ids`);
ok(lateVisit === 0, `roster: ${lateVisit} visits after Nov 1, 2026`);
ok(seedReviews().every((r) => Date.parse(r.createdAt) <= Date.parse("2026-11-01T23:59:59-05:00")), "reviews: none after the as-of date");
ok(new Set(seedReviews().map((r) => r.reviewId)).size === seedReviews().length, "reviews: unique ids");
const lab = places.filter((p) => p.source === "lab");
const counts = { pass: 0, conditional: 0, fail: 0 };
lab.forEach((p) => counts[p.result]++);
ok(counts.pass === 246 && counts.conditional === 80 && counts.fail === 34, "roster: lab result split 246 / 80 / 34");
const share = places.filter((p) => p.result === "pass").length / places.length;
ok(Math.abs(share - CANON.passRate) <= 0.05, `roster-derived pass share ${(share * 100).toFixed(1)} % within 5 points of the City's 71 %`);
const fixtures: [string, string, string, string, number, string][] = [
  ["Ferry Grill", "L-248388", "East Boston", "conditional", 32, "2026-10-10"],
  ["Wharf Oyster Bar", "L-615903", "South Boston", "pass", 20, "2026-10-27"],
  ["Cobble Market", "L-295574", "Charlestown", "fail", 87, "2026-07-19"],
  ["Copper Café", "L-390545", "North End", "pass", 28, "2026-10-15"],
];
for (const [name, id, hood, result, risk, date] of fixtures) {
  const p = roster().byName.get(name);
  ok(p && p.id === id && p.neighborhood === hood && p.result === result && p.risk === risk && p.inspected === date, `lab fixture: ${name}`);
}

/* ------------------------------------------------------------------ 3. canonical numbers */

ok(CANON_SUMS.monthInspections === 9412 && CANON_SUMS.monthPassed === 6683 && CANON_SUMS.monthFailed === 847, "canonical: months sum to 9,412 / 6,683 / 847");
ok(CANON_SUMS.hoodPlaces === 3184 && CANON_SUMS.hoodInspections === 9412 && CANON_SUMS.hoodPassed === 6683 && CANON_SUMS.hoodFailed === 847, "canonical: neighborhoods sum to 3,184 / 9,412 / 6,683 / 847");
ok(CANON_SUMS.criticalCitations === 1260, "canonical: critical citations 1,260");
ok(Math.round((CANON.passed / CANON.inspections) * 100) === 71, "canonical: 71 % passed");

/* ------------------------------------------------------------------ report */

if (failures.length) {
  console.error(`check-mock: ${failures.length} of ${checks} checks failed`);
  for (const f of failures) console.error("  ✗ " + f);
  process.exit(1);
}
console.log(`check-mock: all ${checks} checks passed · ${covered.size} routes · ${places.length} places (${counts.pass}/${counts.conditional}/${counts.fail} lab split)`);
