/**
 * Effects library contract (Phase 1B). Every component lives in src/fx/<family>/<ID>/ with:
 *   meta.ts   → `export const meta: FxMeta` (read eagerly by the lab and composer)
 *   index.tsx → `export default function` (lazy-loaded; heavy code stays inside)
 * See src/fx/README.md for the full checklist (mobile, reduced motion, WebGL gating, a11y).
 */
export type FxFamily = "hero" | "nav" | "effect" | "feature";

/** Composer slots a component can fill. */
export type FxSlot = "nav" | "preloader" | "hero" | "section" | "transition" | "footer" | "feature";

/** Feature groups (Track B). Each has two variants, a and b. */
export type FeatureId = "F1" | "F2" | "F3" | "F4" | "F5" | "F6" | "F7" | "F8";
export const FEATURES: { id: FeatureId; name: string; page: string }[] = [
  { id: "F1", name: "Map + list (near me)", page: "Nearby" },
  { id: "F2", name: "Search & filters", page: "Search" },
  { id: "F3", name: "Restaurant detail: timeline + risk score", page: "Restaurant" },
  { id: "F4", name: "Result reveal", page: "Result" },
  { id: "F5", name: "Alerts & following", page: "Following" },
  { id: "F6", name: "Insights", page: "Insights" },
  { id: "F7", name: "Chain comparison", page: "Compare" },
  { id: "F8", name: "Sign in / onboarding", page: "Sign in" },
];

export interface InspiredBy {
  /** Effects catalog entry in docs/DESIGN_RESEARCH.md (e.g. "REF-K3"). */
  ref: string;
  site: string;
  url: string;
  designer: string;
  /** Award or feature status + year, e.g. "Awwwards SOTD 2025". */
  award: string;
  /** The specific effect reproduced. */
  effect: string;
  /** Measured values we matched (duration, easing, stagger, physics, scroll mapping). */
  measured: string;
}

export interface FxMeta {
  /** H01–H08, N00–N06, E01–E16, F1a–F8b. */
  id: string;
  family: FxFamily;
  /** Short original name. */
  name: string;
  /** The one signature move, in a sentence. */
  signature: string;
  feature?: FeatureId;
  variant?: "a" | "b";
  inspiredBy: InspiredBy;
  /** Libraries used, e.g. ["GSAP", "ScrollTrigger", "Three.js"]. */
  libs: string[];
  /** Performance notes: weight, WebGL budget, DPR cap, what pauses off-screen. */
  perf: string;
  /** How it adapts on phones. */
  mobile: string;
  /** What the reduced-motion version shows. */
  reducedMotion: string;
  slots: FxSlot[];
  /** True if anything moves on its own for more than 5 s (needs a pause control). */
  autoplay?: boolean;
  webgl?: boolean;
  /** How closely it matched the reference (filled in by the Step 6 loop). */
  match?: { summary: string; desktop?: string; mobile?: string; passes?: number };
  /** Research traces for the dev-only Reference vs ours view: research/traces/<dir>. */
  traces?: { ref: string; ours: string; compare?: string }[];
  /** Short demo instructions shown in the lab ("Drag the wheel or use ← →"). */
  hint?: string;
}

/** Pages inside a composed build. "home" is the landing page; features are app screens. */
export type FxPage = "home" | FeatureId;
