// Frame analysis for showcase captures (research tooling only).
// Reads research/showcase/<ID>/capture.json + frames/. Subcommands:
//   sheet <ID> [--from=0 --to=N --every=4 --cols=8 --w=220 --rect=x,y,w,h --name=sheet]  contact sheet with frame # + ms
//   diff  <ID> [--roi=x,y,w,h --thr=1.2]          per-frame change energy -> motion segments (start/end ms)
//   track <ID> --rect=x,y,w,h --from=i --to=j [--search=160 --axis=x|y|xy]  template-track a region -> centroid path + bezier fit
//   bbox  <ID> --from=i --to=j [--roi=x,y,w,h --ref=start|end --thr=28]  bbox of pixels differing from ref frame, per frame
//   fade  <ID> --from=i --to=j [--roi=x,y,w,h]   progress = 1 - d(f,end)/d(start,end) (crossfade/opacity/colour) + bezier fit
//   edge  <ID> --from=i --to=j --line=x|y:<pos>:<a>-<b> [--thr=40]  1-D scan along a row/column: position of strongest edge
//   fit   --t=ms,ms,... --p=v,v,...               fit cubic-bezier to normalized progress samples
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const [cmd, ID] = process.argv.slice(2);
const arg = (k: string, d = '') => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const nums = (s: string) => s.split(',').map(Number);
const DIR = ID && !ID.startsWith('--') ? path.join(HERE, 'showcase', ID) : '';
const cap = DIR ? JSON.parse(fs.readFileSync(path.join(DIR, 'capture.json'), 'utf8')) : null;
const frames: { i: number; t: number; file: string }[] = cap?.frames || [];
const ms = (i: number) => Math.round(frames[i].t * 1000);

async function gray(i: number, roi?: number[], scale = 1) {
  let img = sharp(path.join(DIR, 'frames', frames[i].file));
  if (roi) img = img.extract({ left: roi[0], top: roi[1], width: roi[2], height: roi[3] });
  const meta = await sharp(path.join(DIR, 'frames', frames[i].file)).metadata();
  const w0 = roi ? roi[2] : meta.width!;
  const w = Math.max(1, Math.round(w0 * scale));
  const { data, info } = await img.resize(w).grayscale().raw().toBuffer({ resolveWithObject: true });
  return { d: data, w: info.width, h: info.height };
}
async function rgb(i: number, roi?: number[]) {
  let img = sharp(path.join(DIR, 'frames', frames[i].file)).removeAlpha();
  if (roi) img = img.extract({ left: roi[0], top: roi[1], width: roi[2], height: roi[3] });
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  return { d: data, w: info.width, h: info.height };
}

// ---------- cubic-bezier fitting ----------
function bez(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sy = (u: number) => ((ay * u + by) * u + cy) * u;
  return (x: number) => {
    let lo = 0, hi = 1, u = x;
    for (let k = 0; k < 40; k++) { const v = sx(u); if (Math.abs(v - x) < 1e-6) break; if (v < x) lo = u; else hi = u; u = (lo + hi) / 2; }
    return sy(u);
  };
}
const NAMED: Record<string, number[]> = {
  linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1], 'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1],
  easeOutQuad: [0.5, 1, 0.89, 1], easeOutCubic: [0.33, 1, 0.68, 1], easeOutQuart: [0.25, 1, 0.5, 1], easeOutQuint: [0.22, 1, 0.36, 1], easeOutExpo: [0.16, 1, 0.3, 1], easeOutCirc: [0, 0.55, 0.45, 1],
  easeInOutQuad: [0.45, 0, 0.55, 1], easeInOutCubic: [0.65, 0, 0.35, 1], easeInOutQuart: [0.76, 0, 0.24, 1], easeInOutQuint: [0.83, 0, 0.17, 1], easeInOutExpo: [0.87, 0, 0.13, 1], easeInOutCirc: [0.85, 0, 0.15, 1],
  easeInCubic: [0.32, 0, 0.67, 0], easeInQuart: [0.5, 0, 0.75, 0], easeOutBack: [0.34, 1.56, 0.64, 1], easeInOutBack: [0.68, -0.6, 0.32, 1.6],
};
function rmse(c: number[], t: number[], p: number[]) {
  const f = bez(c[0], c[1], c[2], c[3]);
  let s = 0; for (let k = 0; k < t.length; k++) s += (f(t[k]) - p[k]) ** 2;
  return Math.sqrt(s / t.length);
}
export function fitBezier(t: number[], p: number[]) {
  let best = [0.25, 0.1, 0.25, 1], be = Infinity;
  const ys = [-0.6, -0.3, 0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.5, 1.8];
  const xs = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
  for (const x1 of xs) for (const y1 of ys) for (const x2 of xs) for (const y2 of ys) { const e = rmse([x1, y1, x2, y2], t, p); if (e < be) { be = e; best = [x1, y1, x2, y2]; } }
  let stepv = 0.05;
  for (let it = 0; it < 60; it++) {
    let improved = false;
    for (let k = 0; k < 4; k++) for (const dlt of [-stepv, stepv]) {
      const c = best.slice(); c[k] += dlt;
      if (k % 2 === 0) c[k] = Math.min(1, Math.max(0, c[k]));
      const e = rmse(c, t, p); if (e < be) { be = e; best = c; improved = true; }
    }
    if (!improved) stepv /= 2; if (stepv < 0.002) break;
  }
  const named = Object.entries(NAMED).map(([n, c]) => [n, rmse(c, t, p)] as [string, number]).sort((a, b) => a[1] - b[1]).slice(0, 3);
  return { bezier: `cubic-bezier(${best.map((v) => v.toFixed(2)).join(', ')})`, rmse: +be.toFixed(4), closestNamed: named.map(([n, e]) => `${n} (rmse ${e.toFixed(3)})`) };
}
// Normalize a 1-D series of positions into progress (0..1) between its start value and its settled value.
function progressFit(tsMs: number[], vals: number[]) {
  const a = vals[0], b = vals[vals.length - 1];
  const span = b - a;
  if (Math.abs(span) < 1e-9) return { note: 'no net motion' };
  const p = vals.map((v) => (v - a) / span);
  // motion window: first sample that left start (>2%) .. first sample within 1% of end after last >1% deviation
  let s = p.findIndex((v) => Math.abs(v) > 0.02); s = Math.max(0, s - 1);
  let e = p.length - 1; while (e > s + 1 && Math.abs(p[e - 1] - 1) < 0.01) e--;
  const t0 = tsMs[s], t1 = tsMs[e];
  const T = tsMs.slice(s, e + 1).map((x) => (x - t0) / Math.max(1, t1 - t0));
  const P = p.slice(s, e + 1);
  const peak = Math.max(...p), trough = Math.min(...p);
  const os = peak > 1.005 ? (peak - 1) : 0;
  let spring = '';
  if (os > 0.01) {
    const L = Math.log(os); const zeta = -L / Math.sqrt(Math.PI ** 2 + L * L);
    const tp = (tsMs[p.indexOf(peak)] - t0) / 1000; const wn = Math.PI / (tp * Math.sqrt(1 - zeta * zeta));
    spring = `overshoot ${(os * 100).toFixed(1)}% at ${Math.round(tp * 1000)} ms -> damping ratio ~${zeta.toFixed(2)}, omega_n ~${wn.toFixed(1)} rad/s (stiffness ~${(wn * wn).toFixed(0)} at mass 1, damping ~${(2 * zeta * wn).toFixed(1)})`;
  }
  const half = tsMs[s + P.findIndex((v) => v >= 0.5)] - t0;
  const ninety = tsMs[s + P.findIndex((v) => v >= 0.9)] - t0;
  return { startMs: t0, endMs: t1, durationMs: t1 - t0, delta: +span.toFixed(1), t50ms: half, t90ms: ninety, undershoot: trough < -0.02 ? +(-trough * 100).toFixed(1) + '%' : '', spring, ...fitBezier(T, P.map((v) => Math.min(1.6, v))) };
}

async function sheet() {
  const from = Number(arg('from', '0')), to = Math.min(frames.length - 1, Number(arg('to', String(frames.length - 1))));
  const every = Number(arg('every', '4')), cols = Number(arg('cols', '8')), W = Number(arg('w', '220'));
  const rect = arg('rect') ? nums(arg('rect')) : null;
  const idx: number[] = []; for (let i = from; i <= to; i += every) idx.push(i);
  const first = sharp(path.join(DIR, 'frames', frames[idx[0]].file));
  const m = await first.metadata();
  const sw = rect ? rect[2] : m.width!, sh = rect ? rect[3] : m.height!;
  const H = Math.round((W * sh) / sw);
  const rows = Math.ceil(idx.length / cols);
  const tiles = await Promise.all(idx.map(async (i, k) => {
    let img = sharp(path.join(DIR, 'frames', frames[i].file));
    if (rect) img = img.extract({ left: rect[0], top: rect[1], width: rect[2], height: rect[3] });
    const buf = await img.resize(W, H).jpeg().toBuffer();
    const label = Buffer.from(`<svg width="${W}" height="16"><rect width="${W}" height="16" fill="#000" opacity="0.7"/><text x="3" y="12" font-size="11" font-family="monospace" fill="#ff0">#${i} ${ms(i)}ms</text></svg>`);
    const tile = await sharp(buf).composite([{ input: label, top: 0, left: 0 }]).jpeg().toBuffer();
    return { input: tile, left: (k % cols) * (W + 2), top: Math.floor(k / cols) * (H + 2) };
  }));
  const out = path.join(DIR, `${arg('name', 'sheet')}-${from}-${to}.jpg`);
  await sharp({ create: { width: cols * (W + 2), height: rows * (H + 2), channels: 3, background: '#333' } }).composite(tiles).jpeg({ quality: 80 }).toFile(out);
  console.log(out);
}

async function diff() {
  const roi = arg('roi') ? nums(arg('roi')) : undefined;
  const thr = Number(arg('thr', '1.2'));
  const e: number[] = [0];
  let prev = await gray(0, roi, 0.25);
  for (let i = 1; i < frames.length; i++) {
    const cur = await gray(i, roi, 0.25);
    let s = 0; for (let k = 0; k < cur.d.length; k++) s += Math.abs(cur.d[k] - prev.d[k]);
    e.push(s / cur.d.length); prev = cur;
  }
  const segs: any[] = []; let st = -1, quiet = 0;
  for (let i = 0; i < e.length; i++) {
    if (e[i] > thr) { if (st < 0) st = i; quiet = 0; }
    else if (st >= 0 && ++quiet >= 3) { const en = i - quiet; segs.push({ from: st - 1, to: en, startMs: ms(Math.max(0, st - 1)), endMs: ms(en), durMs: ms(en) - ms(Math.max(0, st - 1)), peak: +Math.max(...e.slice(st, en + 1)).toFixed(2) }); st = -1; quiet = 0; }
  }
  if (st >= 0) segs.push({ from: st - 1, to: e.length - 1, startMs: ms(st - 1), endMs: ms(e.length - 1), open: true });
  fs.writeFileSync(path.join(DIR, `diff${roi ? '-roi' : ''}.json`), JSON.stringify({ roi, energy: e.map((x) => +x.toFixed(2)), segs }, null, 1));
  console.log(`frames=${frames.length} segments (thr ${thr}):`);
  for (const s of segs) console.log(JSON.stringify(s));
}

async function track() {
  const [x, y, w, h] = nums(arg('rect'));
  const from = Number(arg('from')), to = Number(arg('to'));
  const R = Number(arg('search', '160'));
  const axis = arg('axis', 'xy');
  const base = await rgb(from);
  const tpl = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = ((y + j) * base.w + (x + i)) * 3; tpl[j * w + i] = (base.d[o] + base.d[o + 1] + base.d[o + 2]) / 3; }
  let cx = x, cy = y;
  const out: { i: number; ms: number; x: number; y: number; err: number }[] = [];
  const dirn = from <= to ? 1 : -1;
  for (let f = from; dirn > 0 ? f <= to : f >= to; f += dirn) {
    const img = await rgb(f);
    const g = new Float32Array(img.w * img.h);
    for (let k = 0; k < g.length; k++) g[k] = (img.d[k * 3] + img.d[k * 3 + 1] + img.d[k * 3 + 2]) / 3;
    const sad = (px: number, py: number, st: number) => { let s = 0; for (let j = 0; j < h; j += st) for (let i = 0; i < w; i += st) s += Math.abs(g[(py + j) * img.w + px + i] - tpl[j * w + i]); return s; };
    let best = [cx, cy], be = Infinity;
    const rx = axis === 'y' ? 0 : R, ry = axis === 'x' ? 0 : R;
    for (let py = Math.max(0, cy - ry); py <= Math.min(img.h - h, cy + ry); py += 4) for (let px = Math.max(0, cx - rx); px <= Math.min(img.w - w, cx + rx); px += 4) { const s = sad(px, py, 4); if (s < be) { be = s; best = [px, py]; } }
    be = Infinity; const [bx, by] = best;
    for (let py = Math.max(0, by - 4); py <= Math.min(img.h - h, by + 4); py++) for (let px = Math.max(0, bx - 4); px <= Math.min(img.w - w, bx + 4); px++) { const s = sad(px, py, 1); if (s < be) { be = s; best = [px, py]; } }
    cx = best[0]; cy = best[1];
    out.push({ i: f, ms: ms(f), x: cx + w / 2, y: cy + h / 2, err: +(be / (w * h)).toFixed(1) });
  }
  if (dirn < 0) out.reverse();
  const t = out.map((o) => o.ms);
  const res: any = { rect: [x, y, w, h], path: out };
  res.fitX = progressFit(t, out.map((o) => o.x));
  res.fitY = progressFit(t, out.map((o) => o.y));
  const name = arg('name', `track-${from}-${to}`);
  fs.writeFileSync(path.join(DIR, `${name}.json`), JSON.stringify(res, null, 1));
  console.log(out.map((o) => `#${o.i} ${o.ms}ms (${o.x.toFixed(0)},${o.y.toFixed(0)}) e${o.err}`).join('\n'));
  console.log('X:', JSON.stringify(res.fitX)); console.log('Y:', JSON.stringify(res.fitY));
}

async function bbox() {
  const from = Number(arg('from')), to = Number(arg('to'));
  const roi = arg('roi') ? nums(arg('roi')) : undefined;
  const thr = Number(arg('thr', '28'));
  const ref = await gray(arg('ref', 'end') === 'start' ? from : to, roi);
  const ox = roi ? roi[0] : 0, oy = roi ? roi[1] : 0;
  const rows: any[] = [];
  for (let f = from; f <= to; f++) {
    const g = await gray(f, roi);
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0;
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) if (Math.abs(g.d[j * g.w + i] - ref.d[j * g.w + i]) > thr) { n++; if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
    rows.push(n ? { i: f, ms: ms(f), x0: x0 + ox, y0: y0 + oy, x1: x1 + ox, y1: y1 + oy, n } : { i: f, ms: ms(f), n: 0 });
  }
  fs.writeFileSync(path.join(DIR, `${arg('name', `bbox-${from}-${to}`)}.json`), JSON.stringify(rows, null, 1));
  for (const r of rows) console.log(JSON.stringify(r));
}

async function fade() {
  const from = Number(arg('from')), to = Number(arg('to'));
  const roi = arg('roi') ? nums(arg('roi')) : undefined;
  const A = await gray(from, roi, 0.5), B = await gray(to, roi, 0.5);
  const dist = (P: Uint8Array | Buffer, Q: Uint8Array | Buffer) => { let s = 0; for (let k = 0; k < P.length; k++) s += Math.abs(P[k] - Q[k]); return s / P.length; };
  const D = dist(A.d, B.d);
  const t: number[] = [], p: number[] = [];
  for (let f = from; f <= to; f++) { const g = await gray(f, roi, 0.5); t.push(ms(f)); p.push(1 - dist(g.d, B.d) / D); }
  console.log(t.map((x, k) => `${x}ms ${p[k].toFixed(3)}`).join('\n'));
  console.log(JSON.stringify(progressFit(t, p)));
}

async function edge() {
  const from = Number(arg('from')), to = Number(arg('to'));
  const [ax, posS, range] = arg('line').split(':'); const pos = Number(posS); const [a, b] = range.split('-').map(Number);
  const thr = Number(arg('thr', '40'));
  const vals: number[] = [], t: number[] = [];
  for (let f = from; f <= to; f++) {
    const g = await gray(f);
    const at = (k: number) => (ax === 'x' ? g.d[pos * g.w + k] : g.d[k * g.w + pos]);
    let bestK = -1, bestG = 0;
    for (let k = a + 1; k < b; k++) { const gr = Math.abs(at(k) - at(k - 1)); if (gr > bestG) { bestG = gr; bestK = k; } }
    vals.push(bestG >= thr ? bestK : NaN); t.push(ms(f));
    console.log(`#${f} ${ms(f)}ms edge@${bestK} grad ${bestG}`);
  }
  const ok = vals.map((v, k) => [t[k], v]).filter(([, v]) => !Number.isNaN(v));
  console.log(JSON.stringify(progressFit(ok.map((o) => o[0]), ok.map((o) => o[1]))));
}

if (cmd === 'sheet') await sheet();
else if (cmd === 'diff') await diff();
else if (cmd === 'track') await track();
else if (cmd === 'bbox') await bbox();
else if (cmd === 'fade') await fade();
else if (cmd === 'edge') await edge();
else if (cmd === 'fit') { const t = nums(arg('t')), p = nums(arg('p')); console.log(JSON.stringify(progressFit(t, p))); }
else if (cmd !== 'run') console.log('unknown command');

// run <ID> --from --to --line=x|y:<pos>:<a>-<b> --pred=lt:150|gt:240 [--len=6]
// scans from a toward b (a may be > b) and reports where the first run of >= len matching pixels starts.
// Use it to follow an element edge against a contrasting background (card top, overlay edge, bar end).
async function run() {
  const from = Number(arg('from')), to = Number(arg('to'));
  const [ax, posS, range] = arg('line').split(':'); const pos = Number(posS); const [a, b] = range.split('-').map(Number);
  const [op, tv] = arg('pred', 'lt:150').split(':'); const T = Number(tv); const len = Number(arg('len', '6'));
  const ok = (v: number) => (op === 'lt' ? v < T : v > T);
  const vals: number[] = [], t: number[] = [];
  for (let f = from; f <= to; f++) {
    const g = await gray(f);
    const at = (k: number) => (ax === 'x' ? g.d[pos * g.w + k] : g.d[k * g.w + pos]);
    const dir = b >= a ? 1 : -1; let found = NaN, runN = 0, runStart = -1;
    for (let k = a; dir > 0 ? k <= b : k >= b; k += dir) { if (ok(at(k))) { if (!runN) runStart = k; if (++runN >= len) { found = runStart; break; } } else runN = 0; }
    vals.push(found); t.push(ms(f));
    console.log(`#${f} ${ms(f)}ms run@${found}`);
  }
  const okv = vals.map((v, k) => [t[k], v]).filter(([, v]) => !Number.isNaN(v));
  if (okv.length > 2) console.log(JSON.stringify(progressFit(okv.map((o) => o[0]), okv.map((o) => o[1]))));
}
if (cmd === 'run') await run();
