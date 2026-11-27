// Motion analysis: segment detection, cubic-bezier + duration fitting, CustomEase paths, stagger,
// scroll mapping. Pure functions over trace.json samples. Research tooling only.

export type Bezier = [number, number, number, number];
export interface Segment {
  el: number;
  channel: string;
  t0: number; // ms from trace start
  t1: number; // t0 + fitted duration
  durationMs: number; // fitted duration (includes long ease-out tails)
  runMs: number; // measured time above the still threshold
  t50: number; // ms from t0 to 50 % progress
  t95: number;
  t99: number;
  from: number;
  to: number;
  delta: number;
  bezier: Bezier;
  bezierCss: string;
  rmse: number; // fit error in progress units (0–1)
  overshootPct: number; // max progress beyond 1 (springs / back eases), %
  customEase: string; // CustomEase path data sampled from the measured progress
  progress: { u: number; p: number }[]; // normalized (time 0–1 over durationMs, progress), ≤ 40 points
  scrollLinked?: ScrollMap;
}
export interface ScrollMap {
  r2: number; // linear fit of value vs scrollY over the segment
  scrollFrom: number;
  scrollTo: number;
  valuePerPx: number;
  lagMs: number; // best cross-correlation lag (scrub smoothing)
}

// ---------- cubic-bezier evaluation (same math as CSS) ----------
export function bezierAt(b: Bezier, x: number): number {
  const [x1, y1, x2, y2] = b;
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const dsx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  let t = x;
  for (let i = 0; i < 8; i++) {
    const err = sx(t) - x;
    if (Math.abs(err) < 1e-6) break;
    const d = dsx(t);
    if (Math.abs(d) < 1e-6) break;
    t -= err / d;
  }
  if (t < 0 || t > 1 || Math.abs(sx(t) - x) > 1e-4) {
    let lo = 0, hi = 1;
    t = x;
    for (let i = 0; i < 40; i++) {
      const v = sx(t);
      if (Math.abs(v - x) < 1e-6) break;
      if (v < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
  }
  return ((ay * t + by) * t + cy) * t;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function nelderMead(f: (v: number[]) => number, x0: number[], scale: number[], iters: number) {
  const n = x0.length;
  let simplex: number[][] = [x0.slice()];
  for (let i = 0; i < n; i++) {
    const v = x0.slice();
    v[i] = v[i]! + scale[i]!;
    simplex.push(v);
  }
  let vals = simplex.map(f);
  for (let it = 0; it < iters; it++) {
    const idx = vals.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    simplex = idx.map((i) => simplex[i]!);
    vals = idx.map((i) => vals[i]!);
    if (Math.abs(vals[n]! - vals[0]!) < 1e-10) break;
    const c = x0.map((_, k) => simplex.slice(0, n).reduce((a, v) => a + v[k]!, 0) / n);
    const worst = simplex[n]!;
    const refl = c.map((ck, k) => ck + (ck - worst[k]!));
    const fr = f(refl);
    if (fr < vals[0]!) {
      const exp = c.map((ck, k) => ck + 2 * (ck - worst[k]!));
      const fe = f(exp);
      if (fe < fr) {
        simplex[n] = exp;
        vals[n] = fe;
      } else {
        simplex[n] = refl;
        vals[n] = fr;
      }
    } else if (fr < vals[n - 1]!) {
      simplex[n] = refl;
      vals[n] = fr;
    } else {
      const con = c.map((ck, k) => ck + 0.5 * (worst[k]! - ck));
      const fc = f(con);
      if (fc < vals[n]!) {
        simplex[n] = con;
        vals[n] = fc;
      } else {
        for (let i = 1; i <= n; i++) {
          simplex[i] = simplex[i]!.map((v, k) => simplex[0]![k]! + 0.5 * (v - simplex[0]![k]!));
          vals[i] = f(simplex[i]!);
        }
      }
    }
  }
  return { v: simplex[0]!, e: vals[0]! };
}

const BZ_STARTS: Bezier[] = [
  [0.16, 1, 0.3, 1],
  [0.19, 1, 0.22, 1],
  [0.25, 0.1, 0.25, 1],
  [0.4, 0, 0.2, 1],
  [0.65, 0, 0.35, 1],
  [0.33, 0, 0.67, 1],
  [0.34, 1.56, 0.64, 1],
  [0.76, 0, 0.24, 1],
];

/** Fits a cubic-bezier to normalized progress points (u, p), u ∈ [0, 1]. */
export function fitBezier(pts: { u: number; p: number }[]): { b: Bezier; rmse: number } {
  const f = (v: number[]) => {
    let s = 0;
    const b: Bezier = [clamp01(v[0]!), v[1]!, clamp01(v[2]!), v[3]!];
    for (const q of pts) s += (bezierAt(b, q.u) - q.p) ** 2;
    return s;
  };
  let best = { v: BZ_STARTS[0]! as number[], e: Infinity };
  for (const s of BZ_STARTS) {
    const r = nelderMead(f, [...s], [0.1, 0.2, 0.1, 0.2], 300);
    if (r.e < best.e) best = r;
  }
  const b = [clamp01(best.v[0]!), best.v[1]!, clamp01(best.v[2]!), best.v[3]!].map((x) => +x.toFixed(3)) as Bezier;
  return { b, rmse: +Math.sqrt(best.e / Math.max(1, pts.length)).toFixed(4) };
}

/** Fits cubic-bezier + duration to progress-over-time points (t in ms from the motion start). */
export function fitTimed(pts: { t: number; p: number }[], runDur: number, t95: number, t99: number): { b: Bezier; dur: number; rmse: number } {
  const step = Math.max(1, Math.floor(pts.length / 90));
  const P = pts.filter((_, i) => i % step === 0);
  const model = (v: number[], tt: number) => {
    const d = Math.exp(v[4]!);
    if (tt <= 0) return 0;
    if (tt >= d) return 1;
    return bezierAt([clamp01(v[0]!), v[1]!, clamp01(v[2]!), v[3]!], tt / d);
  };
  const f = (v: number[]) => {
    let s = 0;
    for (const q of P) s += (model(v, q.t) - q.p) ** 2;
    return s;
  };
  const durs = [...new Set([runDur, t99 * 1.05, t95 * 1.25, t95 * 1.6].filter((d) => d > 10).map((d) => Math.round(d)))];
  let best = { v: [...BZ_STARTS[0]!, Math.log(Math.max(20, runDur))] as number[], e: Infinity };
  for (const b0 of BZ_STARTS) {
    for (const d0 of durs) {
      const r = nelderMead(f, [...b0, Math.log(d0)], [0.1, 0.2, 0.1, 0.2, 0.15], 300);
      if (r.e < best.e) best = r;
    }
  }
  const v = best.v;
  const b = [clamp01(v[0]!), v[1]!, clamp01(v[2]!), v[3]!].map((x) => +x.toFixed(3)) as Bezier;
  return { b, dur: +Math.exp(v[4]!).toFixed(1), rmse: +Math.sqrt(best.e / Math.max(1, P.length)).toFixed(4) };
}

/** CustomEase path data from measured progress (polyline through ≤ 24 points). */
export function customEasePath(pts: { u: number; p: number }[]): string {
  const step = Math.max(1, Math.floor(pts.length / 24));
  const pick = pts.filter((_, i) => i % step === 0 && pts[i]!.u > 0 && pts[i]!.u < 1);
  const body = pick.map((q) => `${q.u.toFixed(3)},${q.p.toFixed(3)}`).join(' ');
  return `M0,0 L${body ? body + ' ' : ''}1,1`;
}

// ---------- segmentation ----------
interface Samples {
  t: number[];
  scrollY: number[];
  el: Record<string, Record<string, (number | null)[]>>;
}

// Speed below which a channel counts as still (units per ms): px 2/s, opacity 0.02/s, scale 0.02/s, deg 2/s.
const VEL: Record<string, number> = { opacity: 0.00002, sx: 0.00002, sy: 0.00002, rz: 0.002, rx: 0.002, ry: 0.002, blur: 0.002 };
const vel = (ch: string) => VEL[ch] ?? 0.002;
const MIN_DELTA: Record<string, number> = { opacity: 0.02, sx: 0.01, sy: 0.01, rz: 0.5, rx: 0.5, ry: 0.5, blur: 0.3 };
const minDelta = (ch: string) => MIN_DELTA[ch] ?? (ch.startsWith('axis_') ? 2 : 1);

/**
 * Motion segments per element/channel. Positions use document coordinates (rect y + scrollY) so page
 * scrolling alone isn't motion; fixed elements (which move 1:1 against scroll in document space) are
 * dropped. A segment runs from the last still sample before motion to the last moving sample (still =
 * speed under VEL for ≥ 80 ms). Easing is fitted together with duration (fitTimed) over the run plus
 * the following still stretch, so long ease-out tails don't shorten the measured duration.
 */
export function segments(samples: Samples, opts: { channels?: string[] } = {}): Segment[] {
  const t = samples.t;
  const out: Segment[] = [];
  for (const [elId, chans0] of Object.entries(samples.el)) {
    const chans: Record<string, (number | null)[]> = { ...chans0 };
    if (chans.y) chans.docY = chans.y.map((v, i) => (v == null ? null : v + (samples.scrollY[i] ?? 0)));
    delete chans.y;
    delete chans.w;
    delete chans.h;
    for (const [ch, arr] of Object.entries(chans)) {
      if (opts.channels && !opts.channels.includes(ch)) continue;
      const runs: [number, number][] = [];
      let runStart = -1, lastMoving = -1;
      for (let i = 1; i < arr.length; i++) {
        const a = arr[i - 1], b = arr[i];
        if (a == null || b == null) continue;
        const dt = Math.max(1, t[i]! - t[i - 1]!);
        const moving = Math.abs(b - a) / dt > vel(ch);
        if (moving) {
          if (runStart < 0) runStart = i - 1;
          lastMoving = i;
        } else if (runStart >= 0 && t[i]! - t[lastMoving]! >= 80) {
          runs.push([runStart, lastMoving]);
          runStart = -1;
        }
      }
      if (runStart >= 0) runs.push([runStart, lastMoving]);
      for (let r = 0; r < runs.length; r++) {
        const [i0, i1] = runs[r]!;
        const v0 = arr[i0], v1 = arr[i1];
        if (v0 == null || v1 == null || Math.abs(v1 - v0) < minDelta(ch)) continue;
        const nextStart = runs[r + 1]?.[0] ?? arr.length - 1;
        let iw = i1;
        while (iw < nextStart && t[iw]! - t[i1]! < 500) iw++;
        const seg = buildSegment(+elId, ch, t, arr, i0, i1, iw, samples.scrollY);
        if (ch === 'docY' && seg.scrollLinked && Math.abs(seg.scrollLinked.valuePerPx - 1) < 0.02) continue; // fixed element
        out.push(seg);
      }
    }
  }
  return out.sort((a, b) => a.t0 - b.t0);
}

function buildSegment(el: number, channel: string, t: number[], arr: (number | null)[], i0: number, i1: number, iw: number, scrollY: number[]): Segment {
  const from = arr[i0] as number;
  const tail = arr.slice(i1, iw + 1).filter((v): v is number => v != null).sort((a, b) => a - b);
  const to = tail.length ? tail[Math.floor(tail.length / 2)]! : (arr[i1] as number);
  const t0 = t[i0]!;
  const pts: { t: number; p: number }[] = [];
  let maxP = 0;
  for (let i = i0; i <= iw; i++) {
    const v = arr[i];
    if (v == null) continue;
    const p = (v - from) / (to - from || 1);
    if (i <= i1) maxP = Math.max(maxP, p);
    pts.push({ t: t[i]! - t0, p });
  }
  const runDur = t[i1]! - t0;
  const reach = (q: number) => pts.find((x) => x.p >= q)?.t ?? runDur;
  const t50 = reach(0.5), t95 = reach(0.95), t99 = reach(0.99);
  const { b, dur, rmse } = fitTimed(pts, runDur, t95, t99);
  const prog = pts.filter((x) => x.t <= dur).map((x) => ({ u: x.t / (dur || 1), p: x.p }));
  const step = Math.max(1, Math.floor(prog.length / 40));
  const seg: Segment = {
    el,
    channel,
    t0: +t0.toFixed(1),
    t1: +(t0 + dur).toFixed(1),
    durationMs: +dur.toFixed(1),
    runMs: +runDur.toFixed(1),
    t50: +t50.toFixed(1),
    t95: +t95.toFixed(1),
    t99: +t99.toFixed(1),
    from: +from.toFixed(3),
    to: +to.toFixed(3),
    delta: +(to - from).toFixed(3),
    bezier: b,
    bezierCss: `cubic-bezier(${b.join(', ')})`,
    rmse,
    overshootPct: +Math.max(0, (maxP - 1) * 100).toFixed(1),
    customEase: customEasePath(prog.length > 2 ? prog : [{ u: 0, p: 0 }, { u: 1, p: 1 }]),
    progress: prog.filter((_, i) => i % step === 0).map((q) => ({ u: +q.u.toFixed(3), p: +q.p.toFixed(4) })),
  };
  const sm = scrollMap(t, arr, scrollY, i0, i1);
  if (sm && sm.r2 > 0.9) seg.scrollLinked = sm;
  return seg;
}

/** Linear relation between a channel and scrollY (scrubbed effects) + the lag that fits best. */
export function scrollMap(t: number[], arr: (number | null)[], scrollY: number[], i0: number, i1: number): ScrollMap | null {
  const xs: number[] = [], ys: number[] = [], ts: number[] = [];
  for (let i = i0; i <= i1; i++) {
    const v = arr[i];
    if (v == null) continue;
    xs.push(scrollY[i]!);
    ys.push(v);
    ts.push(t[i]!);
  }
  if (xs.length < 6 || Math.max(...xs) - Math.min(...xs) < 20) return null;
  const fit = (lagMs: number) => {
    const sx: number[] = [];
    for (let k = 0; k < ts.length; k++) {
      const target = ts[k]! - lagMs;
      let j = k;
      while (j > 0 && ts[j]! > target) j--;
      sx.push(xs[j]!);
    }
    const n = sx.length;
    const mx = sx.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
    let sxy = 0, sxx = 0, syy = 0;
    for (let k = 0; k < n; k++) {
      sxy += (sx[k]! - mx) * (ys[k]! - my);
      sxx += (sx[k]! - mx) ** 2;
      syy += (ys[k]! - my) ** 2;
    }
    return { a: sxx ? sxy / sxx : 0, r2: sxx && syy ? (sxy * sxy) / (sxx * syy) : 0 };
  };
  let best = { lag: 0, ...fit(0) };
  for (let lag = 50; lag <= 1500; lag += 50) {
    const f = fit(lag);
    if (f.r2 > best.r2 + 0.002) best = { lag, ...f };
  }
  return { r2: +best.r2.toFixed(3), scrollFrom: Math.min(...xs), scrollTo: Math.max(...xs), valuePerPx: +best.a.toFixed(5), lagMs: best.lag };
}

/** Groups segments with the same channel and similar delta/duration; reports stagger between starts. */
export function staggerGroups(segs: Segment[], opts: { minSize?: number } = {}) {
  const minSize = opts.minSize ?? 3;
  const groups: { channel: string; delta: number; durationMs: number; members: number[]; starts: number[]; staggerMs: number; staggerSd: number; bezier: string }[] = [];
  const used = new Set<Segment>();
  for (const s of segs) {
    if (used.has(s) || s.scrollLinked) continue;
    const g = segs.filter((o) => !used.has(o) && !o.scrollLinked && o.channel === s.channel && Math.abs(o.delta - s.delta) <= Math.max(2, Math.abs(s.delta) * 0.15) && Math.abs(o.durationMs - s.durationMs) <= Math.max(80, s.durationMs * 0.25));
    if (g.length < minSize) continue;
    g.forEach((o) => used.add(o));
    const starts = g.map((o) => o.t0).sort((a, b) => a - b);
    const gaps = starts.slice(1).map((v, i) => v - starts[i]!);
    const mean = gaps.reduce((a, b) => a + b, 0) / Math.max(1, gaps.length);
    const sd = Math.sqrt(gaps.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, gaps.length));
    groups.push({ channel: s.channel, delta: s.delta, durationMs: Math.round(g.reduce((a, o) => a + o.durationMs, 0) / g.length), members: g.map((o) => o.el), starts, staggerMs: +mean.toFixed(1), staggerSd: +sd.toFixed(1), bezier: s.bezierCss });
  }
  return groups;
}

/** Max absolute difference between two progress curves sampled on u ∈ [0, 1]. */
export function curveDeviation(a: { u: number; p: number }[], b: { u: number; p: number }[]): number {
  const at = (pts: { u: number; p: number }[], u: number) => {
    const j = pts.findIndex((q) => q.u >= u);
    if (j < 0) return pts.length ? pts[pts.length - 1]!.p : 1;
    if (j === 0) return pts[0]!.p;
    const q0 = pts[j - 1]!, q1 = pts[j]!;
    const k = (u - q0.u) / (q1.u - q0.u || 1);
    return q0.p + (q1.p - q0.p) * k;
  };
  let max = 0;
  for (let i = 0; i <= 50; i++) {
    const u = i / 50;
    max = Math.max(max, Math.abs(at(a, u) - at(b, u)));
  }
  return +max.toFixed(4);
}
