/**
 * Twenty invented inspection "stories" for the wheel (names, results and notes are fictional; photos
 * are dishes, ingredients and kitchen work only: no faces, no dining rooms, no storefronts).
 * Result mix ≈ 70 % pass / 15 % conditional / 15 % fail, every result with its inspection date.
 */
import type { ResultCategory } from "@safeplate/shared";
import type { MediaId } from "../../media/manifest";

export interface Finding {
  text: string;
  severity: "Minor" | "Major" | "Critical";
  /** Corrected while the inspector was on site. */
  fixed?: boolean;
}

export interface Story {
  id: string;
  photo: MediaId;
  name: string;
  neighborhood: string;
  result: Extract<ResultCategory, "pass" | "conditional" | "fail">;
  /** YYYY-MM-DD */
  inspected: string;
  /** One factual line, shown under the wheel and as the story headline. */
  line: string;
  findings: Finding[];
  next: string;
}

export const STORIES: Story[] = [
  { id: "bramble", photo: "pho-overhead", name: "Bramble Noodle House", neighborhood: "Chinatown", result: "pass", inspected: "2026-11-18", line: "A clean sheet, no violations at all", findings: [], next: "Routine inspection again in about a year." },
  { id: "harbor-dumpling", photo: "dumplings-pan-fried", name: "Harbor Dumpling Room", neighborhood: "Chinatown", result: "pass", inspected: "2026-11-12", line: "Passed, one note on dry-storage labels", findings: [{ text: "Bulk flour bins missing date labels", severity: "Minor", fixed: true }], next: "No follow-up needed." },
  { id: "copper-oyster", photo: "oysters-on-ice", name: "Copper Oyster Bar", neighborhood: "Seaport", result: "conditional", inspected: "2026-11-09", line: "Raw bar ran warm, fixed on the re-check", findings: [{ text: "Shellfish held at 46 °F on the display ice (limit 41 °F)", severity: "Critical", fixed: true }, { text: "Shellstock tags not kept for 90 days", severity: "Major" }], next: "Re-inspection within 10 days." },
  { id: "saltbox", photo: "bagels-stacked", name: "Saltbox Bagel Co.", neighborhood: "South End", result: "pass", inspected: "2026-11-05", line: "Third clean inspection in a row", findings: [], next: "Routine inspection again in about a year." },
  { id: "juniper", photo: "tacos-beef-cilantro", name: "Juniper Taqueria", neighborhood: "East Boston", result: "pass", inspected: "2026-10-30", line: "Passed, hot-holding checked twice", findings: [{ text: "Wiping-cloth bucket below sanitizer strength", severity: "Minor", fixed: true }], next: "No follow-up needed." },
  { id: "lantern", photo: "croissants-baking-sheet", name: "Lantern Bakery", neighborhood: "North End", result: "pass", inspected: "2026-10-27", line: "No violations, a new hand sink by the ovens", findings: [], next: "Routine inspection again in about a year." },
  { id: "cobble", photo: "pizza-slice-paper", name: "Cobble Slice", neighborhood: "Allston", result: "fail", inspected: "2026-10-22", line: "Failed on two critical items, re-check booked", findings: [{ text: "Cheese and sauce held at 48 °F in the prep cooler", severity: "Critical" }, { text: "Signs of rodent activity behind the dough mixer", severity: "Critical" }, { text: "Hand sink used for storage", severity: "Major" }], next: "Re-inspection scheduled; the result here updates when the City publishes it." },
  { id: "fig-fennel", photo: "salad-blue-bowl", name: "Fig & Fennel Market", neighborhood: "Jamaica Plain", result: "pass", inspected: "2026-10-19", line: "Passed with no critical violations", findings: [{ text: "Cutting board worn and hard to clean", severity: "Minor" }], next: "No follow-up needed." },
  { id: "ember", photo: "curry-steel-bowls", name: "Ember Curry House", neighborhood: "Mission Hill", result: "conditional", inspected: "2026-10-15", line: "Curry on the line held below 135 °F", findings: [{ text: "Hot-held curry at 121 °F (minimum 135 °F)", severity: "Critical", fixed: true }, { text: "No thermometer in the reach-in cooler", severity: "Major" }], next: "Re-inspection within 10 days." },
  { id: "tidewater", photo: "sushi-salmon-pink", name: "Tidewater Sushi Counter", neighborhood: "Back Bay", result: "pass", inspected: "2026-10-11", line: "Rice log complete, passed clean", findings: [], next: "Routine inspection again in about a year." },
  { id: "marigold", photo: "cannoli-orange", name: "Marigold Cannoli Shop", neighborhood: "North End", result: "pass", inspected: "2026-10-08", line: "Passed, two small notes on equipment", findings: [{ text: "Gasket torn on the pastry cooler door", severity: "Minor" }, { text: "Light shield missing over the piping station", severity: "Minor" }], next: "No follow-up needed." },
  { id: "wharf", photo: "clam-chowder", name: "Wharf Chowder Hall", neighborhood: "Charlestown", result: "pass", inspected: "2026-10-02", line: "Clean visit after a spring conditional", findings: [], next: "Routine inspection again in about a year." },
  { id: "sparrow", photo: "gloved-hands-prep", name: "Sparrow Kitchen", neighborhood: "Roslindale", result: "pass", inspected: "2026-09-29", line: "Gloves, hand sink and logs all in order", findings: [], next: "Routine inspection again in about a year." },
  { id: "clover", photo: "basil-leaves", name: "Clover Café", neighborhood: "Fenway", result: "pass", inspected: "2026-09-24", line: "Passed, produce wash station noted", findings: [{ text: "Produce rinsed in the hand sink", severity: "Minor", fixed: true }], next: "No follow-up needed." },
  { id: "orchard", photo: "bell-peppers-market", name: "Orchard Market", neighborhood: "Dorchester", result: "conditional", inspected: "2026-09-19", line: "Walk-in crates on the floor, moved that day", findings: [{ text: "Produce crates stored on the walk-in floor", severity: "Major", fixed: true }, { text: "Walk-in cooler at 44 °F", severity: "Critical" }], next: "Re-inspection within 10 days." },
  { id: "granite", photo: "sourdough-crumb", name: "Granite Bakery", neighborhood: "Roxbury", result: "pass", inspected: "2026-09-15", line: "No violations on a busy morning", findings: [], next: "Routine inspection again in about a year." },
  { id: "kettle", photo: "eggs-carton-grid", name: "Kettle Diner", neighborhood: "South Boston", result: "fail", inspected: "2026-09-10", line: "Failed on cold holding, re-check scheduled", findings: [{ text: "Shell eggs held at 52 °F on the line", severity: "Critical" }, { text: "Cooling log not kept for soups", severity: "Major" }], next: "Re-inspection scheduled; the result here updates when the City publishes it." },
  { id: "larkspur", photo: "spice-tin", name: "Larkspur Curry House", neighborhood: "Hyde Park", result: "pass", inspected: "2026-09-04", line: "Passed, spices relabeled on site", findings: [{ text: "Unlabeled spice containers", severity: "Minor", fixed: true }], next: "No follow-up needed." },
  { id: "ferry", photo: "thermometer-in-pot", name: "Ferry Grill", neighborhood: "West End", result: "pass", inspected: "2026-08-28", line: "Every probe reading in range", findings: [], next: "Routine inspection again in about a year." },
  { id: "beacon-tea", photo: "handwash-steel-sink", name: "Beacon Tea Room", neighborhood: "Beacon Hill", result: "fail", inspected: "2026-08-21", line: "No hot water at the hand sink during service", findings: [{ text: "Hand sink without hot water during service", severity: "Critical" }, { text: "Sanitizer test strips not available", severity: "Major" }], next: "Re-inspection scheduled; the result here updates when the City publishes it." },
];
