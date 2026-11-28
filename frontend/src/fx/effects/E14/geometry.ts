/**
 * Measured geometry and physics of the Kind 50 story wheel (REF-K3, traces/REF-K3/wheel-desktop,
 * wheel-mobile), as fluid rules. All values below are from the trace unless marked "ours".
 */

/** 16 slots × 22.5° (π/8). */
export const SLOTS = 16;
export const SLOT_DEG = 360 / SLOTS;

/** Active card growth: ×1.32 and pushed outward by 0.1122 W (half the growth of a 0.7013 W card). */
export const GROW = 0.32;
export const PUSH = 0.1122;
/**
 * Neighbour spread at rest, as arc length at R: first neighbour +(G + S) and every further card +S
 * more (desktop ±26.90°, ±49.86°, ±72.82°; mobile ±26.62°).
 */
export const GAP_G = 0.1643;
export const GAP_S = 0.01905;

/** Drag: rotation = 0.9 · dx / R rad (desktop 0.0574°/px, mobile 0.0986°/px). */
export const DRAG_GAIN = 0.9;
/** Growth collapse / return: exponential follow, τ ≈ 75 ms (fitted on both traces). */
export const ENLARGE_TAU = 75;

/** Settle: easeOutCubic, ≈410 ms for one slot (key), ≈330 ms for a sub-slot release, ≈850 ms for 2.5 slots. */
export const settleSeconds = (slots: number) => Math.max(0.33, 0.41 * Math.pow(Math.max(slots, 0.001), 0.75));

/**
 * Flick law (ours, matched to the measured outcomes because the reference's law could not be isolated):
 * nothing extra below 0.8 px/ms (every reference drag released slower than that advanced exactly one
 * item); above it, 2.4 slots per px/ms, so a 1.2–2 px/ms flick lands +2…+3 items like the reference's
 * flicks. Capped at 2.9 extra slots: the hardest reference throw (a 400 px drag + flick, ≈1 slot of
 * drag) landed 4 items away, never more.
 */
export const flickSlots = (pxPerMs: number) => Math.min(2.9, Math.max(0, Math.abs(pxPerMs) - 0.8) * 2.4);

/** Curtain (story open), measured on the showcase frames and both traces. */
export const CURTAIN = {
  /** First curtain pixel after the click (ref 174–226 ms desktop, 212 ms mobile). */
  delay: 0.18,
  /** Cover: leading corners 0 → 100 % of the viewport (desktop 320 ms, mobile 280 ms, fitted). */
  coverDesktop: 0.32,
  coverMobile: 0.28,
  easeDesktop: "0.35,0.15,0.3,0.7",
  easeMobile: "0.25,0,0.35,0.7",
  /** Reveal starts at ≈1.0–1.06 s after the click in the reference (it holds while the route loads). */
  revealAt: 1.04,
};

export interface WheelGeom {
  /** Stage width (px). */
  vw: number;
  /** Card width (top chord) and ring radius at the card origin. */
  W: number;
  R: number;
  /** Sector: outer/inner radius, half-angle (rad), corner radius. */
  Ro: number;
  Ri: number;
  half: number;
  corner: number;
  /** Crop box (relative to the card origin): left, top, width, height. */
  box: { x: number; y: number; w: number; h: number };
  /** Pivot inside the stage. */
  cx: number;
  cy: number;
  /** Top of the active (scaled) card and bottom of its inner edge, inside the stage. */
  crownTop: number;
  cardBottom: number;
  /** Clip path for the crop (CSS path(), in crop-box px). */
  path: string;
  /** Arc for the curved hint (SVG path in stage px). */
  hintArc: string;
  hintSize: number;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * W = clamp(204px, 26.21vw, 440px), R = clamp(523px, 62.39vw, 1048px): both hit the measured
 * 377 / 898.3 px at 1440 and 204 / 523 px at 390. The visible card is an annular sector around the
 * pivot: outer edge 0.394 W above the card origin, inner edge 0.281 W below it (screenshot outline),
 * chord W at the outer corners, corner radius 0.068 W.
 */
export function wheelGeom(vw: number): WheelGeom {
  const W = clamp(0.2621 * vw, 204, 440);
  const R = clamp(0.6239 * vw, 523, 1048);
  const Ro = R + 0.394 * W;
  const Ri = R - 0.281 * W;
  const half = Math.asin((0.5 * W) / Ro);
  const corner = 0.068 * W;
  const bottomY = R - Ri * Math.cos(half); // inner corners, below the origin
  const box = { x: -W / 2, y: -(Ro - R), w: W, h: Ro - R + bottomY };
  const hintSize = clamp(0.0159 * vw, 17, 23);
  const crownGap = clamp(0.045 * vw, 52, 66);
  const crownTop = crownGap + hintSize * 0.9;
  const activeR = R + PUSH * W;
  const cy = crownTop + activeR + (1 + GROW) * (Ro - R);
  const cardBottom = cy - (activeR - (1 + GROW) * (R - Ri));
  const cx = vw / 2;
  const hr = cy - crownTop + hintSize * 0.9 + 14;
  const span = Math.min(0.42, (vw * 0.42) / hr);
  const hintArc = `M ${(cx - hr * Math.sin(span)).toFixed(1)} ${(cy - hr * Math.cos(span)).toFixed(1)} A ${hr.toFixed(1)} ${hr.toFixed(1)} 0 0 1 ${(cx + hr * Math.sin(span)).toFixed(1)} ${(cy - hr * Math.cos(span)).toFixed(1)}`;
  return { vw, W, R, Ro, Ri, half, corner, box, cx, cy, crownTop, cardBottom, path: sectorPath(R, Ro, Ri, half, corner, box), hintArc, hintSize };
}

/**
 * Rounded annular sector in crop-box px. Built in pivot-centred coordinates (pivot at 0,0, y down):
 * the eroded sector's corners carry the fillets, so every edge stays exactly on the outer arc, the
 * inner arc or the radial side.
 */
function sectorPath(R: number, Ro: number, Ri: number, half: number, r: number, box: { x: number; y: number }) {
  // Pivot-centred → crop box: the card origin is at (0, -R) from the pivot.
  const tx = (x: number) => (x - box.x).toFixed(2);
  const ty = (y: number) => (y + R - box.y).toFixed(2);
  const side = (s: 1 | -1) => {
    const d = { x: s * Math.sin(half), y: -Math.cos(half) }; // along the side, outward
    // Inward normal of the side line (points toward the card's centre line).
    const inward = { x: -s * Math.cos(half), y: -Math.sin(half) };
    const ro = Ro - r, ri = Ri + r;
    const to = Math.sqrt(ro * ro - r * r), ti = Math.sqrt(ri * ri - r * r);
    const co = { x: to * d.x + r * inward.x, y: to * d.y + r * inward.y }; // outer corner centre
    const ci = { x: ti * d.x + r * inward.x, y: ti * d.y + r * inward.y }; // inner corner centre
    const lo = Math.hypot(co.x, co.y), li = Math.hypot(ci.x, ci.y);
    return {
      outerArc: { x: (co.x * Ro) / lo, y: (co.y * Ro) / lo }, // tangent on the outer circle
      outerSide: { x: co.x - r * inward.x, y: co.y - r * inward.y }, // tangent on the side
      innerSide: { x: ci.x - r * inward.x, y: ci.y - r * inward.y },
      innerArc: { x: (ci.x * Ri) / li, y: (ci.y * Ri) / li },
    };
  };
  const L = side(-1), Rt = side(1);
  const P = (p: { x: number; y: number }) => `${tx(p.x)} ${ty(p.y)}`;
  const a = (rad: number, p: { x: number; y: number }, sweep: 0 | 1) => `A ${rad.toFixed(2)} ${rad.toFixed(2)} 0 0 ${sweep} ${P(p)}`;
  return [
    `M ${P(L.outerArc)}`,
    a(Ro, Rt.outerArc, 1),
    a(r, Rt.outerSide, 1),
    `L ${P(Rt.innerSide)}`,
    a(r, Rt.innerArc, 1),
    a(Ri, L.innerArc, 0),
    a(r, L.innerSide, 1),
    `L ${P(L.outerSide)}`,
    a(r, L.outerArc, 1),
    "Z",
  ].join(" ");
}

/** Shortest signed slot distance on the ring of n stories. */
export const wrapIndex = (i: number, n: number) => ((i % n) + n) % n;
