/**
 * Style Lab registry: sections, variants, and the technique library they draw on
 * (docs/DESIGN_RESEARCH.md T01–T15). Each variant applies at least two techniques besides the
 * T02 motion tokens and T15 reduced-motion gating that every variant uses.
 */
import type { ComponentType } from "react";
import type { SectionId, VariantId } from "../lib/labSettings";

export interface VariantMeta {
  id: VariantId;
  name: string;
  concept: string;
  techniques: string[];
  load: () => Promise<{ default: ComponentType }>;
}
export interface SectionMeta {
  id: SectionId;
  n: number;
  title: string;
  blurb: string;
  variants: VariantMeta[];
}

export const TECHNIQUES: Record<string, { name: string; sources: string[] }> = {
  T01: { name: "Light Lenis smooth scroll", sources: ["Polpharma", "ZIRKA", "twks"] },
  T02: { name: "Motion tokens", sources: ["Bulletproof", "Butter", "Grail"] },
  T03: { name: "Staggered word reveal", sources: ["Polpharma", "Realevate", "twks"] },
  T04: { name: "Scroll-scrubbed hero visual", sources: ["Polpharma", "twks", "Agrumea"] },
  T05: { name: "Floating pill nav + docking CTA", sources: ["Grail", "Butter", "Polpharma", "Delta"] },
  T06: { name: "Hover/press micro-interactions", sources: ["Grail", "Butter", "Odyssee"] },
  T07: { name: "Shared-element / route transition", sources: ["Polpharma", "LPAS"] },
  T08: { name: "On-enter section and list reveal", sources: ["Odyssee", "Realevate", "LPAS"] },
  T09: { name: "Spring overshoot", sources: ["Lidar Drone Scanning", "Delta Cafes"] },
  T10: { name: "Marquee ticker with pause", sources: ["SANTAL", "Realevate"] },
  T11: { name: "Stepper with progress rule", sources: ["Odyssee Clinic"] },
  T12: { name: "Inset rounded frame", sources: ["Milledollars"] },
  T13: { name: "Gated cursor follower", sources: ["Grail", "Butter"] },
  T14: { name: "Mono micro-labels", sources: ["ZIRKA", "Lidar", "Emotion"] },
  T15: { name: "Reduced-motion and input gating", sources: ["Agrumea", "Realevate", "Grail"] },
};

export const SECTIONS: SectionMeta[] = [
  {
    id: "nav",
    n: 1,
    title: "Navigation",
    blurb: "Desktop navigation plus a mobile pattern, each with an alerts badge and a search entry point. Scroll the previews to see hide/show behavior.",
    variants: [
      { id: "A", name: "Harbor Pill", concept: "A floating pill bar that slips away as you read and returns when you scroll up; a 'Check where I am' pill docks at the bottom. Phones get logo + Menu pill with a staggered full-screen menu.", techniques: ["T05", "T09", "T08"], load: () => import("./variants/nav/NavA") },
      { id: "B", name: "Ledger Bar", concept: "Plain-text links spread edge to edge over a hairline rule, mono data stamp, and a command-style search. Phones get a bottom tab bar whose indicator springs between tabs.", techniques: ["T14", "T06", "T09"], load: () => import("./variants/nav/NavB") },
      { id: "C", name: "Inset Frame", concept: "The app sits in an inset rounded frame with a slim icon rail and corner meta labels. Phones get a floating dock with a raised Locate button.", techniques: ["T12", "T14", "T09"], load: () => import("./variants/nav/NavC") },
    ],
  },
  {
    id: "home",
    n: 2,
    title: "Home",
    blurb: "Hero, value proposition, the 'Check where I am' call to action, and a peek at nearby results. Lenis smooth scroll and scroll-linked reveals live here.",
    variants: [
      { id: "A", name: "Editorial Calm", concept: "A big serif promise that rises word by word, an original plate-and-map illustration that drifts with scroll, and a three-step 'how a result is built' stepper.", techniques: ["T01", "T03", "T04", "T11"], load: () => import("./variants/home/HomeA") },
      { id: "B", name: "Live Ticker", concept: "Product-like and data-forward: counting stats, a pausable ticker of the latest results, and a bento grid of nearby places with lift-on-hover.", techniques: ["T01", "T10", "T06", "T14"], load: () => import("./variants/home/HomeB") },
      { id: "C", name: "Neighborhood Postcard", concept: "An inset postcard frame, a circular 'check where I am' badge that turns as you scroll, neighborhood chips, and a soft cursor label over cards on desktop.", techniques: ["T01", "T12", "T04", "T13"], load: () => import("./variants/home/HomeC") },
    ],
  },
  {
    id: "nearby",
    n: 3,
    title: "Nearby",
    blurb: "Map + list for 'check where I am' (OpenStreetMap). On phones the list lives in a bottom sheet you can drag or move with Expand/Collapse buttons. The list is the full accessible equivalent of the map.",
    variants: [
      { id: "A", name: "Split Ledger", concept: "Classic split: a calm list beside a sticky map; selecting either highlights both. Filter chips pop with a spring.", techniques: ["T08", "T06", "T09"], load: () => import("./variants/nearby/NearbyA") },
      { id: "B", name: "Map First", concept: "Full-bleed map with a floating search pill and a glassy results panel; picking a place morphs its row into a detail card.", techniques: ["T05", "T07", "T14"], load: () => import("./variants/nearby/NearbyB") },
      { id: "C", name: "Walking Rings", concept: "Results grouped by walking time along a stepper rule, with radius buttons instead of a slider and a count badge that pops on change.", techniques: ["T11", "T09", "T08"], load: () => import("./variants/nearby/NearbyC") },
    ],
  },
  {
    id: "detail",
    n: 4,
    title: "Restaurant detail",
    blurb: "Latest result, the 0–100 risk estimate, inspection timeline, violations by severity, follow, reviews, and other locations in the chain. Shown: Bramble Bagel Co. (Jamaica Plain), a fictional chain location.",
    variants: [
      { id: "A", name: "Report Card", concept: "Result first: a large status, a gauge that sweeps to the score, and a clickable timeline that swaps the violation list in place.", techniques: ["T03", "T09", "T07"], load: () => import("./variants/detail/DetailA") },
      { id: "B", name: "Ledger", concept: "Editorial two columns: a sticky summary with mono record labels and a risk ruler, and a timeline whose progress rule fills as you scroll.", techniques: ["T01", "T11", "T14"], load: () => import("./variants/detail/DetailB") },
      { id: "C", name: "Bento", concept: "A dashboard of cards (ring score, latest result, chain comparison, reviews) that lift on hover and arrive in a quick stagger.", techniques: ["T06", "T08", "T09"], load: () => import("./variants/detail/DetailC") },
    ],
  },
  {
    id: "alerts",
    n: 5,
    title: "Alerts & following",
    blurb: "Alerts inbox (unread/read), followed restaurants, and empty states. Each preview has a 'Show empty state' toggle.",
    variants: [
      { id: "A", name: "Inbox", concept: "Tabs for Alerts and Following; unread rows carry a dot and re-sort smoothly when marked read; the badge pops.", techniques: ["T09", "T07", "T08"], load: () => import("./variants/alerts/AlertsA") },
      { id: "B", name: "Digest", concept: "A calm daily digest grouped by date with mono timestamps, a headline that rises in, and followed places as a scannable roster.", techniques: ["T03", "T14", "T08"], load: () => import("./variants/alerts/AlertsB") },
      { id: "C", name: "Watchlist Board", concept: "Followed places as a board of cards in an inset frame, each with its last few results as shape-coded dots; alerts stack on the side.", techniques: ["T12", "T06", "T09"], load: () => import("./variants/alerts/AlertsC") },
    ],
  },
];
