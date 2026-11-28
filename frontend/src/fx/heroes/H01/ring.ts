/**
 * H01 geometry + measured constants (REF-K1: research/traces/REF-K1/*, catalog REF-K1.json). Lengths
 * are in units of the hero ring radius R unless noted; scroll positions are in viewport heights (vh).
 *
 * Measured on gofundme.com/kind-50 (1440x900 and 390x844):
 * - 16 cards 22.5 deg apart, card box 0.414 R x 0.29 R centred on radius R, rotated with the ring
 *   (bottom cards upside down). Desktop R = clamp(290px, 190.6px + 12.94vw, 408px) (377 px @1440);
 *   phone R = 0.5 vw (195 px @390). Card clamps in the reference are proportional to R (0.414 R).
 * - Idle spin 2.0 deg/s (0.035 rad/s) clockwise, starting ~1.1 s after navigation and easing in
 *   (exponential, tau ~1.5 s fits the load trace). A hovered card slows the ring to 0.35x (tau 0.7 s);
 *   speed recovers with tau 0.3 s (two-state ODE fit to the load trace's hover section, Measure 2). Scroll adds ~92 deg per vh (0.102 deg/px @900, 0.110 @844).
 * - Cursor lean: the ring reads a smoothed pointer that chases the real one at no more than 340 px/s;
 *   the ring plane turns toward it, rotateY = nx*3 deg, rotateX = -ny*2 deg (n = offset from the
 *   viewport centre / half viewport), exponential follow tau 160 ms, perspective 1121 px (700 px on
 *   phones, where there is no lean). Fit to the load trace: RMSE 0.076 deg (a plain exponential on the
 *   raw pointer: 0.89 deg). Hover is hit-tested on the same smoothed pointer (lift windows match the
 *   trace within ~0.1 s; on the raw pointer they are 0.5-1.5 s early).
 * - Hover lift: card moves 24 px outward (0.0637 R) and scales 1.1, exponential tau ~90 ms (t95 270 ms).
 * - Scroll: the ring follows the page (centre = c0 - scroll); one progress m = smoothstep over
 *   150 -> 715 px @900 (35 -> 605 px @844, least-squares fit to the phone trace) blends the centre to a dock 89 px below the viewport bottom
 *   and the radius to the dock radius (178 px desktop, 150 px phone). The fade band opacity is linear
 *   in scroll over the same stretch.
 */

export const COUNT = 16;
export const STEP = 360 / COUNT;
export const CARD_W = 0.414;
export const CARD_H = 0.29;
/** Half the angular width of a card (outer chord = CARD_W). */
export const HALF_ANGLE = (Math.asin(CARD_W / 2 / (1 + CARD_H / 2)) * 180) / Math.PI; // ≈ 10.4°
export const LIFT = 0.0637;
export const LIFT_SCALE = 0.1;
export const LIFT_TAU = 0.09;
export const SPIN = 2.0;
export const SPIN_PER_VH = 92;
/** Navigation time (ms) before the idle spin starts. */
export const SPIN_START = 1100;
export const HOVER_SPEED = 0.35;
export const RAMP_TAU = 1.5;
export const SLOW_TAU = 0.7;
export const RECOVER_TAU = 0.3;
export const LEAN_Y = 3;
export const LEAN_X = 2;
export const LEAN_TAU = 0.16;
/** Speed cap (px/s) of the smoothed pointer that drives lean and hover. */
export const LEAN_VMAX = 340;
/**
 * Card shadows fade out near the 12/6 o'clock axis (angular distance in deg, smoothstep), where a card
 * changes ring copy: no shadow crosses between the copies there, so the hand-off is invisible.
 */
export const SHADOW_FADE: readonly [number, number] = [16, 42];
export const DOCK_BELOW = 89;

export interface Layout {
  mobile: boolean;
  /** Hero radius (px). */
  r0: number;
  /** Hero ring centre y as a fraction of the viewport height. */
  cy: number;
  /** Dock radius (px). */
  rd: number;
  /** Dock progress window (vh): smoothstep from a to b. */
  dock: readonly [number, number];
  /** Fade band window (vh), linear. */
  band: readonly [number, number];
  perspective: number;
}

export function layoutFor(vw: number, vh: number): Layout {
  const mobile = vw < 768;
  return mobile
    ? { mobile, r0: 0.5 * vw, cy: 339.18 / 844, rd: Math.min(0.198 * vh, 0.385 * vw), dock: [35 / 844, 605 / 844], band: [33 / 844, 615 / 844], perspective: 700 }
    : { mobile, r0: clamp(190.6 + 0.1294 * vw, 290, 408), cy: 471.42 / 900, rd: Math.min(0.198 * vh, 0.385 * vw), dock: [150 / 900, 715 / 900], band: [173 / 900, 716 / 900], perspective: 1121 };
}

export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

/**
 * Keystone card outline (an annulus sector with rounded corners) as a CSS polygon in % of the card
 * box, matching the reference's tiles: wide outer arc, narrower concave inner arc.
 */
function keystone(): string {
  const W = CARD_W;
  const H = CARD_H;
  const ro = 1 + H / 2;
  const half = (HALF_ANGLE * Math.PI) / 180;
  const ri = (ro - H) / Math.cos(half);
  const rc = 0.034; // corner radius (≈ 13 px at R = 377)
  const pt = (a: number, r: number): [number, number] => [W / 2 + r * Math.sin(a), ro - r * Math.cos(a)];
  const out: [number, number][] = [];
  const arc = (r: number, a0: number, a1: number, n: number) => {
    for (let i = 0; i <= n; i++) out.push(pt(a0 + ((a1 - a0) * i) / n, r));
  };
  const corner = (from: [number, number], c: [number, number], to: [number, number]) => {
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      const u = 1 - t;
      out.push([u * u * from[0] + 2 * u * t * c[0] + t * t * to[0], u * u * from[1] + 2 * u * t * c[1] + t * t * to[1]]);
    }
  };
  const dOut = rc / ro;
  const dIn = rc / ri;
  // outer arc, left → right
  arc(ro, -half + dOut, half - dOut, 12);
  corner(pt(half - dOut, ro), pt(half, ro), pt(half, ro - rc));
  out.push(pt(half, ro - rc), pt(half, ri + rc));
  corner(pt(half, ri + rc), pt(half, ri), pt(half - dIn, ri));
  // inner arc, right → left
  arc(ri, half - dIn, -half + dIn, 10);
  corner(pt(-half + dIn, ri), pt(-half, ri), pt(-half, ri + rc));
  out.push(pt(-half, ri + rc), pt(-half, ro - rc));
  corner(pt(-half, ro - rc), pt(-half, ro), pt(-half + dOut, ro));
  const pct = (v: number) => `${+(v * 100).toFixed(2)}%`;
  return `polygon(${out.map(([x, y]) => `${pct(x / W)} ${pct(y / H)}`).join(", ")})`;
}

export const KEYSTONE = keystone();

/**
 * Cards clockwise from 12 o'clock. Tiles sit where the reference's illustrated tiles sit (3, 6, 9 o'clock).
 * No tile is ever filled with the wordmark's ink: the ring passes in front of and behind the letters, and
 * an ink tile would melt into them (tones are resolved in index.tsx; duotone accents equal the ink).
 */
export type Card =
  | { kind: "photo"; id: string }
  | { kind: "tile"; tone: "accent" | "mid" | "ground"; icon: "clipboard" | "soup" | "thermometer" };

export const CARDS: Card[] = [
  { kind: "photo", id: "pho-overhead" },
  { kind: "photo", id: "dumplings-pan-fried" },
  { kind: "photo", id: "basil-leaves" },
  { kind: "photo", id: "beacon-hill-acorn-street" },
  { kind: "tile", tone: "ground", icon: "thermometer" },
  { kind: "photo", id: "sushi-salmon-pink" },
  { kind: "photo", id: "thermometer-in-pot" },
  { kind: "photo", id: "croissants-baking-sheet" },
  { kind: "tile", tone: "accent", icon: "soup" },
  { kind: "photo", id: "tacos-beef-cilantro" },
  { kind: "photo", id: "lemons-on-linen" },
  { kind: "photo", id: "bell-peppers-market" },
  { kind: "tile", tone: "mid", icon: "clipboard" },
  { kind: "photo", id: "oysters-on-ice" },
  { kind: "photo", id: "cannoli-orange" },
  { kind: "photo", id: "clam-chowder" },
];
