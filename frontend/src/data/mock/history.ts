/**
 * Per-place inspection history, ported from design-lab/app.js `detail()` / `violationsFor()` with the lab's
 * rng call order, so every visit, violation, note and follower count matches the lab. The generated latest visit
 * is the roster's result, date, violation and critical counts (a non-lab place may have a City closure after
 * it, see CLOSURES). Dates use the Boston clock (time.ts).
 */
import type { ResultCategory, Severity } from "@safeplate/shared";
import { rng, seedOf, type RosterPlace, type RosterResult } from "./roster";
import { bostonDate, bostonMidnight, DAY_MS } from "./time";

export interface ViolationType {
  code: string;
  /** the City's wording */
  description: string;
  /** the plain-language line the app shows first */
  plain: string;
  severity: Severity;
  category: string;
}

/** design-lab/app.js VT (key → type). */
export const VT = {
  coldHold: { code: "V-301", description: "Cold-held food above 41°F", plain: "Some cold food was warmer than 41°F, where bacteria grow quickly.", severity: 3, category: "temperature" },
  hotHold: { code: "V-302", description: "Hot-held food below 135°F", plain: "Some hot food had cooled below 135°F while it waited to be served.", severity: 3, category: "temperature" },
  pests: { code: "V-110", description: "Evidence of rodent or insect activity", plain: "The inspector found signs of mice or insects.", severity: 3, category: "pests" },
  bareHand: { code: "V-120", description: "Bare-hand contact with ready-to-eat food", plain: "Staff handled food that won't be cooked again without gloves or utensils.", severity: 3, category: "hygiene" },
  crossCont: { code: "V-140", description: "Raw animal food stored above ready-to-eat food", plain: "Raw meat was stored where it could drip onto food that won't be cooked.", severity: 3, category: "storage" },
  handSink: { code: "V-205", description: "Hand sink blocked or missing soap", plain: "A hand sink was blocked or had no soap, so staff couldn't wash properly.", severity: 2, category: "hygiene" },
  sanitize: { code: "V-410", description: "Food-contact surfaces not sanitized", plain: "Surfaces that touch food weren't sanitized between uses.", severity: 2, category: "hygiene" },
  dateMark: { code: "V-330", description: "Ready-to-eat food missing date marks", plain: "Prepared food had no date label, so its age couldn't be checked.", severity: 2, category: "storage" },
  cooler: { code: "V-512", description: "Refrigeration unit not holding temperature", plain: "A fridge wasn't keeping food cold enough.", severity: 2, category: "equipment" },
  manager: { code: "V-705", description: "Certified food protection manager not on site", plain: "No certified food-safety manager was on duty.", severity: 2, category: "documentation" },
  cloths: { code: "V-210", description: "Wiping cloths not stored in sanitizer", plain: "Wiping cloths were left out instead of kept in sanitizer.", severity: 1, category: "hygiene" },
  thermo: { code: "V-515", description: "Thermometer missing from cooler", plain: "A fridge had no thermometer to check its temperature.", severity: 1, category: "equipment" },
  floors: { code: "V-620", description: "Floors, walls, or ceilings in disrepair", plain: "Floors, walls or ceilings needed cleaning or repair.", severity: 1, category: "facility" },
  allergen: { code: "V-703", description: "Allergen awareness notice not posted", plain: "The allergen notice for customers wasn't posted.", severity: 1, category: "documentation" },
  lighting: { code: "V-630", description: "Inadequate lighting in food preparation area", plain: "Lighting in a prep area was too dim to work safely.", severity: 1, category: "facility" },
} as const satisfies Record<string, ViolationType>;
export type ViolationKey = keyof typeof VT;
/** Every violation type, for the admin form and code lookups. */
export const VIOLATION_TYPES: readonly ViolationType[] = Object.values(VT);
export const violationTypeByCode = new Map<string, ViolationType>(VIOLATION_TYPES.map((t) => [t.code, t]));

const NOTES: Partial<Record<ViolationKey, string[]>> = {
  coldHold: ["Prepared sauces held at 48°F.", "Cut tomatoes at 46°F in the prep cooler."],
  hotHold: ["Rice held at 118°F on the line.", "Soup at 121°F in the steam well."],
  pests: ["Droppings observed in dry storage.", "Fruit flies near the bar drain."],
  crossCont: ["Raw chicken stored above cut vegetables in the walk-in."],
  cooler: ["Reach-in cooler at 45°F; serviced the same day."],
  dateMark: ["Two containers of cooked rice unlabeled."],
  sanitize: ["Slicer not sanitized between uses."],
};
const POOL: Record<Severity, ViolationKey[]> = {
  3: ["coldHold", "hotHold", "pests", "bareHand", "crossCont"],
  2: ["handSink", "sanitize", "dateMark", "cooler", "manager"],
  1: ["cloths", "thermo", "floors", "allergen", "lighting"],
};

/** RESULT_TYPE rows the mock uses (PASS/COND/FAIL are placeholders until the real map, DECISIONS 2026-11-26). */
export const RESULT_TYPES = [
  { code: "PASS", label: "Pass", category: "pass" },
  { code: "COND", label: "Conditional pass", category: "conditional" },
  { code: "FAIL", label: "Fail", category: "fail" },
  { code: "CLOSED", label: "Closed", category: "closed" },
] as const satisfies readonly { code: string; label: string; category: ResultCategory }[];

/**
 * City closures added on top of the generator (which only makes pass / conditional / fail). Only on places that
 * are not in the lab (key "name|neighborhood"), so no lab fact changes: the Downtown Copper Café failed on
 * Oct 21, 2026 and the City closed it at the follow-up visit.
 */
const CLOSURES: Readonly<Record<string, { date: string; keys: ViolationKey[]; note: string }>> = {
  "Copper Café|Downtown": { date: "2026-10-30", keys: ["pests", "coldHold", "handSink"], note: "Rodent activity in dry storage not corrected since the last visit." },
};
export const resultOf = (category: ResultCategory) => RESULT_TYPES.find((t) => t.category === category) ?? RESULT_TYPES[0];

export interface MockViolation extends ViolationType {
  /** 1..n within the visit (the lab's id); the API id is inspectionId × 100 + this */
  n: number;
  status: "Corrected" | "Cited";
  comments: string | null;
}
export interface MockVisit {
  inspectionId: number;
  date: string;
  result: ResultCategory;
  violations: MockViolation[];
  /** a follow-up visit two to three weeks after a fail */
  reinspection?: boolean;
}

function violationsFor(r: () => number, total: number, critical: number, result: RosterResult): MockViolation[] {
  const rest = Math.max(0, total - critical);
  const major = result === "pass" ? 0 : result === "conditional" ? Math.ceil(rest / 2) : Math.ceil(rest * 0.6);
  const counts: Record<Severity, number> = { 3: Math.min(critical, 5), 2: Math.min(major, 5), 1: Math.min(rest - major, 5) };
  const out: MockViolation[] = [];
  let n = 1;
  for (const sev of [3, 2, 1] as const) {
    const pool = POOL[sev].slice();
    for (let i = 0; i < counts[sev] && pool.length; i++) {
      const key = pool.splice(Math.floor(r() * pool.length), 1)[0]!;
      const t = VT[key];
      const notes = NOTES[key];
      const corrected = sev < 3 ? r() < 0.35 : r() < 0.5;
      const comments = notes && r() < 0.75 ? notes[Math.floor(r() * notes.length)]! : null;
      out.push({ ...t, n: n++, status: corrected ? "Corrected" : "Cited", comments });
    }
  }
  return out;
}

export interface MockHistory {
  /** newest first */
  visits: MockVisit[];
  followerCount: number;
}

const cache = new Map<string, MockHistory>();
/** The lab's detail(p): inspections newest first + the follower count. */
export function historyOf(p: RosterPlace): MockHistory {
  const hit = cache.get(p.id);
  if (hit) return hit;
  const seed = seedOf(p);
  const r = rng(seed);
  const visits: MockVisit[] = [{ inspectionId: 0, date: p.inspected, result: p.result, violations: violationsFor(r, p.violations, p.critical, p.result) }];
  const prevCount = 2 + Math.floor(r() * 3);
  let d = bostonMidnight(p.inspected);
  for (let i = 0; i < prevCount; i++) {
    d -= (150 + Math.floor(r() * 220)) * DAY_MS;
    const roll = r();
    const result: RosterResult = roll < 0.66 ? "pass" : roll < 0.9 ? "conditional" : "fail";
    const total = result === "pass" ? Math.floor(r() * 3) : result === "conditional" ? 2 + Math.floor(r() * 3) : 4 + Math.floor(r() * 4);
    const crit = result === "fail" ? 1 + Math.floor(r() * 2) : result === "conditional" ? Math.floor(r() * 2) : 0;
    const visit: MockVisit = { inspectionId: 0, date: bostonDate(d), result, violations: violationsFor(r, total, crit, result) };
    // a failed visit is followed by a re-inspection two to three weeks later
    if (result === "fail") {
      const re = d + (14 + Math.floor(r() * 8)) * DAY_MS;
      const date = bostonDate(re);
      const count = Math.floor(r() * 2);
      visits.push({ inspectionId: 0, date, result: "pass", violations: violationsFor(r, count, 0, "pass"), reinspection: true });
    }
    visits.push(visit);
  }
  const closure = p.source !== "lab" ? CLOSURES[p.name + "|" + p.neighborhood] : undefined;
  if (closure) {
    visits.push({
      inspectionId: 0, date: closure.date, result: "closed",
      violations: closure.keys.map((k, i) => ({ ...VT[k], n: i + 1, status: "Cited" as const, comments: i === 0 ? closure.note : null })),
    });
  }
  visits.sort((a, b) => b.date.localeCompare(a.date));
  visits.forEach((v, i) => { v.inspectionId = seed * 10 + (visits.length - i); });
  const out = { visits, followerCount: 9 + Math.floor(r() * 80) };
  cache.set(p.id, out);
  return out;
}
