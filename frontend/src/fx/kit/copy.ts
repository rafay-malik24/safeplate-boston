/**
 * SafePlate copy shared by fx components (original copy; never quote references). Calm and
 * factual about inspections, confident in voice. Numbers are mock counts until Phase 3.
 */
export const BRAND = { name: "SafePlate", city: "Boston", full: "SafePlate Boston" };

export const HEADLINES = {
  primary: "Know the kitchen before you order.",
  wordmark: "SafePlate",
  short: "Eat like you read the report.",
  inline: ["Every", "kitchen", "in", "Boston,", "inspected", "and", "explained."],
  promise: "Every inspection the City publishes, in plain language, on the street you're standing on.",
  nearby: "What's safe to eat near you",
  search: "Find any restaurant's record",
  detail: "The full inspection story",
  reveal: "Latest result",
  alerts: "Know when something changes",
  insights: "How Boston's kitchens are doing",
  compare: "Same name, different kitchens",
  signin: "Follow the places you love",
};

export const CTA = {
  locate: "Check where I am",
  search: "Search restaurants",
  follow: "Follow",
  following: "Following",
  how: "How we read a result",
};

/** Mock stats (replaced by real counts in Phase 3). */
export const STATS = {
  establishments: 3184,
  inspectionsLastYear: 9412,
  neighborhoods: 23,
  passRate: 0.71,
  criticalLastYear: 1260,
  /** Mock counts until Phase 3; show this next to any count ("as of Nov 2026"). */
  asOf: "Nov 2026",
  asOfIso: "2026-11-01",
};

/** Neighborhoods used for labels and indexes (real Boston neighborhoods; data is mock). */
export const NEIGHBORHOODS = [
  "Allston", "Back Bay", "Bay Village", "Beacon Hill", "Brighton", "Charlestown", "Chinatown", "Dorchester",
  "Downtown", "East Boston", "Fenway", "Hyde Park", "Jamaica Plain", "Mattapan", "Mission Hill", "North End",
  "Roslindale", "Roxbury", "South Boston", "South End", "West End", "West Roxbury", "Seaport",
];

/** Short explainer lines for sections (how a result is built). */
export const STEPS = [
  { n: "01", title: "An inspector visits", body: "City of Boston inspectors check kitchens on a schedule and after complaints." },
  { n: "02", title: "Violations are recorded", body: "Each one is graded minor, major, or critical, with the inspector's notes." },
  { n: "03", title: "A result is published", body: "Pass, conditional pass, or fail, with the date. We show the date every time." },
  { n: "04", title: "We read the pattern", body: "SafePlate's risk estimate weighs the last 24 months, recent visits counting most." },
];

export const DATA_CREDIT = "Data: City of Boston, Analyze Boston. SafePlate is a student project, not affiliated with the City.";
