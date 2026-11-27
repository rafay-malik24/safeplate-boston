/**
 * Probe-thermometer dial geometry (original drawing; only the reference's structure is kept: a
 * segmented outer arc of 46 bars that fills left to right, a fine inner scale, a fixed "zone" at the
 * end of the arc, and a digital readout in the middle).
 */

export const VIEW = { w: 240, h: 142, cx: 120, cy: 118 };
/** Number of outer bars (the reference gauge has 46). */
export const SEGMENTS = 46;
/** Scale of the dial in °F. */
export const SCALE_MAX = 180;
/** Safe minimum internal temperature for poultry and reheated food (FDA Food Code): the peak. */
export const PEAK_F = 165;
/** Cold-holding limit (41 °F or below): where the needle settles before the hand-off. */
export const REST_F = 41;
/** Bars at the end of the arc that are always lit (the reference's "redline" analog: ≥ 165 °F). */
export const ZONE_FROM = 42;

const START = 188; // degrees, math convention (0 = right, counter-clockwise positive)
const SWEEP = 196;
const R_OUT = 112;
const R_IN = 97;

const rad = (d: number) => (d * Math.PI) / 180;
const pt = (r: number, deg: number) => [VIEW.cx + r * Math.cos(rad(deg)), VIEW.cy - r * Math.sin(rad(deg))] as const;
const f = (n: number) => n.toFixed(2);

/** Angle for a temperature on the dial. */
export const angleFor = (t: number) => START - (t / SCALE_MAX) * SWEEP;

/** One annular wedge per bar, as SVG path data. */
export function segmentPaths(): string[] {
  const step = SWEEP / SEGMENTS;
  const gap = 1.35;
  return Array.from({ length: SEGMENTS }, (_, i) => {
    const a0 = START - i * step - gap / 2;
    const a1 = START - (i + 1) * step + gap / 2;
    const [x0, y0] = pt(R_OUT, a0);
    const [x1, y1] = pt(R_OUT, a1);
    const [x2, y2] = pt(R_IN, a1);
    const [x3, y3] = pt(R_IN, a0);
    return `M${f(x0)} ${f(y0)}A${R_OUT} ${R_OUT} 0 0 1 ${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}A${R_IN} ${R_IN} 0 0 0 ${f(x3)} ${f(y3)}Z`;
  });
}

/** Inner scale: minor ticks every 10 °F, major ticks + labels every 40 °F, and the 41 / 165 marks. */
export function scaleTicks() {
  const ticks: { d: string; major: boolean }[] = [];
  for (let t = 0; t <= SCALE_MAX; t += 10) {
    const major = t % 40 === 0;
    const a = angleFor(t);
    const [x0, y0] = pt(90, a);
    const [x1, y1] = pt(major ? 82 : 86, a);
    ticks.push({ d: `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`, major });
  }
  const labels = [0, 40, 80, 120, 160].map((t) => {
    const [x, y] = pt(73, angleFor(t));
    return { t, x, y };
  });
  /** Short arc on the inner ring between the cold-holding and cooking limits (the "danger zone"). */
  const [zx0, zy0] = pt(92.5, angleFor(REST_F));
  const [zx1, zy1] = pt(92.5, angleFor(135));
  const zone = `M${f(zx0)} ${f(zy0)}A92.5 92.5 0 0 1 ${f(zx1)} ${f(zy1)}`;
  return { ticks, labels, zone };
}

/**
 * How lit bar i is for a reading of `temp` °F: a soft two-bar front, scaled so the peak (165 °F)
 * fills every bar below the zone and 0 °F fills none (the reference's power4 fill reads soft too).
 */
export function litAmount(i: number, temp: number): number {
  const u = (temp / PEAK_F) * (ZONE_FROM + 1) - 1;
  return Math.min(1, Math.max(0, (u - i + 1) / 2));
}
