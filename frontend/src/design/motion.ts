/**
 * Motion tokens (DDR-004), from measured values in docs/DESIGN_RESEARCH.md (T02).
 * Transform and opacity only. Reduced motion: Lenis unmounted, reveals instant or fade-only,
 * springs off (T15).
 */
export const ease = {
  /** UI default (Grail, 186 timings): hovers, nav slide, chips. */
  ui: [0.22, 1, 0.36, 1] as const,
  /** Expo-out (GSAP expo.out equivalent; Emotion, Odyssee): headline and line reveals. */
  outExpo: [0.16, 1, 0.3, 1] as const,
  /** Section reveals (Bulletproof 810 timings, Delta 346). */
  reveal: [0.19, 1, 0.22, 1] as const,
  /** Material standard (Odyssee, twks, Agrumea): steppers, small state changes. */
  std: [0.4, 0, 0.2, 1] as const,
  /** Symmetric moves (Emotion): tab indicator, layout swaps. */
  inOut: [0.65, 0, 0.35, 1] as const,
};

/** Seconds. 200 and 300 ms are in the top-5 durations of 10/20 sites each; 500 ms 9/20. */
export const duration = {
  fast: 0.2,
  base: 0.3,
  slow: 0.5,
  reveal: 0.8, // 0.6 on phones (T02 mobile)
  hero: 0.8,
};

export const stagger = {
  tight: 0.05, // list items (T08), capped at 8 items
  base: 0.1, // words/lines (T03: Polpharma, twks, Realevate 0.09–0.1 s), total capped ~0.6 s
  mobile: 0.06,
};

export const spring = {
  /** T09: ~+16% overshoot, peak ~160 ms (Lidar's spring `linear()` curves). One per screen. */
  pop: { type: "spring", stiffness: 530, damping: 23 } as const,
  /** Presses and toggles without visible overshoot. */
  press: { type: "spring", stiffness: 520, damping: 34 } as const,
  /** Layout / shared-element transitions. */
  layout: { type: "spring", stiffness: 300, damping: 34 } as const,
  /** Bottom sheet snapping. */
  sheet: { type: "spring", stiffness: 380, damping: 40 } as const,
};

/** T01: measured instances lerp 0.05–0.1; ~85–90% of wheel travel by ~300 ms, done ~800 ms. */
export const lenisOptions = { lerp: 0.1, wheelMultiplier: 1, smoothWheel: true, syncTouch: false, anchors: true } as const;

export const isNarrow = () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
