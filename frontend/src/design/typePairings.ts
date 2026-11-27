/**
 * Phase 1B type pairings (DDR-012). Six pairings: display + body + mono. Each loads its own fonts
 * on demand (load()), so the lab only downloads what it shows. Licenses were read from each font's
 * actual license file (research/fonts/REPORT.md); sources and hosting are logged in
 * docs/THIRD_PARTY_LICENSES.md (fonts table) and ADR-013.
 * - OFL fonts: Fontsource npm packages (self-hosted from our origin) or, for Sprat, the official
 *   woff2 in public/fonts/sprat/ with its OFL.txt.
 * - Pairing 4 (Zodiak + Switzer, ITF Free Font License 2.0): the license forbids putting the files in
 *   a repository or on public servers for others, so they load from Fontshare's CSS API
 *   (api.fontshare.com → cdn.fontshare.com; CSP allows both).
 */
export type TypeId = 1 | 2 | 3 | 4 | 5 | 6;
export const TYPE_IDS: TypeId[] = [1, 2, 3, 4, 5, 6];

export interface Face {
  family: string;
  /** CSS font-family stack (with fallbacks). */
  stack: string;
  license: string;
  source: string;
  designer: string;
  /** Variable axes available, e.g. { wght: [100, 900], wdth: [50, 200] }. */
  axes?: Record<string, [number, number]>;
}
export interface TypePairing {
  id: TypeId;
  name: string;
  mood: string;
  display: Face & {
    weight: number;
    tracking: string;
    leading: number;
    uppercase?: boolean;
    italic?: boolean;
    /** font-stretch for wide/condensed display faces, e.g. "130%". */
    stretch?: string;
    /** font-variation-settings for custom axes, e.g. '"FLAR" 100, "VOLM" 60'. */
    variation?: string;
  };
  body: Face & { weight: number };
  mono: Face;
  /** Commercial faces on award winners that this pairing stands in for. */
  standsInFor: string;
  /** Where the faces were seen in use. */
  seenIn: string[];
  /** Notes for builders (figures, axis quirks). */
  notes?: string;
  load: () => Promise<unknown>;
}

/** Injects a stylesheet link once (Fontshare CSS API). */
function linkOnce(href: string): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  const existing = document.querySelector<HTMLLinkElement>(`link[data-font="${href}"]`);
  if (existing) return Promise.resolve();
  return new Promise((resolve) => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = href;
    l.dataset.font = href;
    l.crossOrigin = "anonymous";
    l.onload = () => resolve();
    l.onerror = () => resolve(); // fall back to the stack's next face
    document.head.appendChild(l);
  });
}

/** Sprat (Collletttivo, OFL): self-hosted variable woff2. Non-standard axes: wght 10–200, wdth 100–200. */
function spratFace(): Promise<void> {
  if (typeof document === "undefined" || document.getElementById("font-sprat")) return Promise.resolve();
  const s = document.createElement("style");
  s.id = "font-sprat";
  s.textContent = `@font-face{font-family:"Sprat";src:url("/fonts/sprat/SpratVF.woff2") format("woff2");font-weight:10 200;font-stretch:100% 200%;font-display:swap;}`;
  document.head.appendChild(s);
  return Promise.resolve();
}

const COMMIT: Face = { family: "Commit Mono", stack: `"Commit Mono", ui-monospace, Consolas, monospace`, license: "OFL-1.1", source: "@fontsource/commit-mono", designer: "Eigil Nikolajsen" };
const ATKINSON_MONO: Face = { family: "Atkinson Hyperlegible Mono", stack: `"Atkinson Hyperlegible Mono Variable", ui-monospace, Consolas, monospace`, license: "OFL-1.1", source: "@fontsource-variable/atkinson-hyperlegible-mono", designer: "Braille Institute, Applied Design Works", axes: { wght: [200, 800] } };

export const TYPE_PAIRINGS: TypePairing[] = [
  {
    id: 1,
    name: "Public Record",
    mood: "A news serif over a public broadcaster's sans: credible, calm, quietly editorial.",
    display: { family: "Newsreader", stack: `"Newsreader Variable", "Iowan Old Style", Georgia, serif`, license: "OFL-1.1", source: "@fontsource-variable/newsreader", designer: "Production Type", axes: { opsz: [6, 72], wght: [200, 800] }, weight: 340, tracking: "-0.025em", leading: 0.94 },
    body: { family: "Radio Canada", stack: `"Radio Canada Variable", "Segoe UI", system-ui, sans-serif`, license: "OFL-1.1", source: "@fontsource-variable/radio-canada", designer: "Charles Daoud, Coppers and Brasses (CBC/Radio-Canada)", axes: { wdth: [75, 100], wght: [300, 700] }, weight: 400 },
    mono: COMMIT,
    standsInFor: "psTimes + Basel Grotesk (Odyssee), PP Pangaia + Switzer structure (Grail), Mixta (Bulletproof)",
    seenIn: ["https://fontsinuse.com/typefaces/152858/newsreader", "https://fontsinuse.com/typefaces/250038/radio-canada"],
    notes: "Light optical-size-72 serif headlines match the measured award pattern (weights 300–400 on 11 of 15 H1s). Both have tabular figures.",
    load: () => Promise.all([import("@fontsource-variable/newsreader/opsz.css"), import("@fontsource-variable/newsreader/opsz-italic.css"), import("@fontsource-variable/radio-canada/wdth.css"), import("@fontsource/commit-mono/400.css")]),
  },
  {
    id: 2,
    name: "City Signal",
    mood: "Civic signage: a tall industrial gothic over the US government's sans, with a hyperlegible mono for IDs.",
    display: { family: "Big Shoulders", stack: `"Big Shoulders Variable", "Arial Narrow", system-ui, sans-serif`, license: "OFL-1.1", source: "@fontsource-variable/big-shoulders", designer: "Patric King (XO Type), City of Chicago", axes: { opsz: [10, 72], wght: [100, 900] }, weight: 800, tracking: "-0.005em", leading: 0.84, uppercase: true },
    body: { family: "Public Sans", stack: `"Public Sans Variable", "Segoe UI", system-ui, sans-serif`, license: "OFL-1.1 + CC0", source: "@fontsource-variable/public-sans", designer: "USWDS / GSA", axes: { wght: [100, 900] }, weight: 400 },
    mono: ATKINSON_MONO,
    standsInFor: "FK Screamer (La boîte à slides), Trade Gothic",
    seenIn: ["https://fontsinuse.com/typefaces/205793/big-shoulders", "https://fontsinuse.com/typefaces/140530/public-sans"],
    notes: "Big Shoulders has no tabular figures: display only. The mono's slashed zero separates 0/O in license numbers.",
    load: () => Promise.all([import("@fontsource-variable/big-shoulders/opsz.css"), import("@fontsource-variable/public-sans/wght.css"), import("@fontsource-variable/atkinson-hyperlegible-mono/wght.css")]),
  },
  {
    id: 3,
    name: "Kinetic Gothic",
    mood: "The variable showpiece: a wide-to-compressed gothic with a contrast axis, for type that moves.",
    display: { family: "Science Gothic", stack: `"Science Gothic Variable", "Arial Black", system-ui, sans-serif`, license: "OFL-1.1", source: "@fontsource-variable/science-gothic", designer: "Thomas Phinney, Vassil Kateliev, Brandon Buerkle", axes: { wdth: [50, 200], wght: [100, 900], slnt: [-10, 0], CTRS: [0, 85] }, weight: 620, tracking: "-0.01em", leading: 0.88, uppercase: true, stretch: "125%" },
    body: { family: "Schibsted Grotesk", stack: `"Schibsted Grotesk Variable", "Segoe UI", system-ui, sans-serif`, license: "OFL-1.1", source: "@fontsource-variable/schibsted-grotesk", designer: "Bakken & Bæck, Henrik Kongsvoll", axes: { wght: [400, 900] }, weight: 400 },
    mono: { family: "Martian Mono", stack: `"Martian Mono Variable", ui-monospace, Consolas, monospace`, license: "OFL-1.1", source: "@fontsource-variable/martian-mono", designer: "Roman Shamin, Evil Martians", axes: { wdth: [75, 112.5], wght: [100, 800] } },
    standsInFor: "Monument Extended (Realevate), NB Architekt (Huxley Saga), GT Standard widths (twks), ABC Diatype / DieGrotesk (Butter), protoMono (Lidar)",
    seenIn: ["https://fontsinuse.com/typefaces/245321/schibsted-grotesk", "https://fontsinuse.com/typefaces/194847/martian-mono"],
    notes: "Clamp width to 110–130 below 768 px for long headlines. Apply tabular-nums only to numeric cells.",
    load: () => Promise.all([import("@fontsource-variable/science-gothic/full.css"), import("@fontsource-variable/schibsted-grotesk/wght.css"), import("@fontsource-variable/martian-mono/wdth.css")]),
  },
  {
    id: 4,
    name: "Swiss Grail",
    mood: "The award-winner register: a sharp contemporary serif over the exact grotesk two winners use.",
    display: { family: "Zodiak", stack: `"Zodiak-Variable", "Zodiak", "Newsreader Variable", Georgia, serif`, license: "ITF FFL 2.0", source: "Fontshare CSS API", designer: "Jérémie Hornus, Théo Guillard et al. (Indian Type Foundry)", axes: { wght: [100, 900] }, weight: 400, tracking: "-0.03em", leading: 0.92 },
    body: { family: "Switzer", stack: `"Switzer-Variable", "Switzer", "Segoe UI", system-ui, sans-serif`, license: "ITF FFL 2.0", source: "Fontshare CSS API", designer: "Jérémie Hornus (Indian Type Foundry)", axes: { wght: [100, 900] }, weight: 400 },
    mono: { family: "Fragment Mono", stack: `"Fragment Mono", ui-monospace, Consolas, monospace`, license: "OFL-1.1", source: "@fontsource/fragment-mono", designer: "Wei Huang, URW" },
    standsInFor: "PP Pangaia + Switzer (Grail), Switzer + protoMono (Lidar Drone Scanning)",
    seenIn: ["https://fontsinuse.com/typefaces/40409/switzer", "https://www.typewolf.com/switzer"],
    notes: "Loaded from Fontshare (license forbids committing the files). Sends the visitor's IP to Fontshare; noted in SECURITY.md.",
    load: () => Promise.all([linkOnce("https://api.fontshare.com/v2/css?f[]=zodiak@1,2&display=swap"), linkOnce("https://api.fontshare.com/v2/css?f[]=switzer@1,2&display=swap"), import("@fontsource/fragment-mono/400.css")]),
  },
  {
    id: 5,
    name: "Sharp Plate",
    mood: "A razor-cut display serif with width and weight axes over a warm, precise grotesk.",
    display: { family: "Sprat", stack: `"Sprat", "Didot", "Bodoni 72", Georgia, serif`, license: "OFL-1.1", source: "self-hosted public/fonts/sprat (Collletttivo repo @bdf9c50)", designer: "Ethan Nakache / Collletttivo", axes: { wght: [10, 200], wdth: [100, 200] }, weight: 100, tracking: "-0.015em", leading: 0.9, stretch: "112%" },
    body: { family: "Host Grotesk", stack: `"Host Grotesk Variable", "Segoe UI", system-ui, sans-serif`, license: "OFL-1.1", source: "@fontsource-variable/host-grotesk", designer: "Element Type", axes: { wght: [300, 800] }, weight: 400 },
    mono: COMMIT,
    standsInFor: "Migra (Milledollars), PP Pangaia (Grail), Roslindale Display (Realevate)",
    seenIn: ["https://fontsinuse.com/typefaces/124067/sprat"],
    notes: "Sprat's axes are non-standard: weight 10–200 (Regular 100, Bold 175) and width 100–200 (Condensed 100, Normal 122, Extended 200). Always set both explicitly; CSS 400/700 clamp to Black. Host Grotesk's I/l look alike: never use it for IDs.",
    load: () => Promise.all([spratFace(), import("@fontsource-variable/host-grotesk/wght.css"), import("@fontsource/commit-mono/400.css")]),
  },
  {
    id: 6,
    name: "Long Read",
    mood: "A flared, voluminous display sans over a book serif: warm, readable, made for explaining.",
    display: { family: "Commissioner", stack: `"Commissioner Variable", "Segoe UI", system-ui, sans-serif`, license: "OFL-1.1", source: "@fontsource-variable/commissioner", designer: "Kostas Bartsokas", axes: { wght: [100, 900], slnt: [-12, 0], FLAR: [0, 100], VOLM: [0, 100] }, weight: 640, tracking: "-0.03em", leading: 0.92, variation: '"FLAR" 100, "VOLM" 60' },
    body: { family: "Literata", stack: `"Literata Variable", "Iowan Old Style", Georgia, serif`, license: "OFL-1.1", source: "@fontsource-variable/literata", designer: "TypeTogether", axes: { opsz: [7, 72], wght: [200, 900] }, weight: 400 },
    mono: ATKINSON_MONO,
    standsInFor: "Aeonik (LPAS) with Mixta-style book serif body (Bulletproof)",
    seenIn: ["https://fontsinuse.com/typefaces/151557/commissioner", "https://fontsinuse.com/typefaces/168709/literata"],
    notes: "Commissioner's tabular figures don't work in the Fontsource files (measured): set numbers in Literata or the mono.",
    load: () => Promise.all([import("@fontsource-variable/commissioner/full.css"), import("@fontsource-variable/literata/opsz.css"), import("@fontsource-variable/atkinson-hyperlegible-mono/wght.css")]),
  },
];

export const typeById = (id: TypeId) => TYPE_PAIRINGS.find((t) => t.id === id) ?? TYPE_PAIRINGS[0]!;
