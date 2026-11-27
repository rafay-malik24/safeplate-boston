// Reference vs ours: overlays motion curves and puts frames side by side at matched timestamps.
// Research tooling only. See TRACE.md.
//   npx tsx compare.ts --list traces/REF-H01/load-desktop
//   npx tsx compare.ts --ref traces/REF-H01/load-desktop --ours traces/OURS-H01/load-desktop \
//       --pairs "3:12,4:13" [--channels ty,opacity] [--align first|mark:<name>] [--out compare/H01-desktop]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { curveDeviation, type Segment } from './trace/analyze.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const arg = (k: string, d?: string) => {
  const i = argv.findIndex((a) => a === `--${k}` || a.startsWith(`--${k}=`));
  if (i < 0) return d;
  const a = argv[i]!;
  return a.includes('=') ? a.slice(a.indexOf('=') + 1) : argv[i + 1];
};
const load = (dir: string) => {
  const d = path.resolve(HERE, dir);
  return { dir: d, trace: JSON.parse(fs.readFileSync(path.join(d, 'trace.json'), 'utf8')), analysis: JSON.parse(fs.readFileSync(path.join(d, 'analysis.json'), 'utf8')) };
};

if (arg('list')) {
  const { trace, analysis } = load(arg('list')!);
  console.log(`${trace.id} ${trace.label} ${trace.viewport}: ${analysis.segments?.length} segments, marks: ${(analysis.marks ?? []).map((m: any) => `${m.name}@${m.t}`).join(', ')}`);
  const els = new Map<number, any>((analysis.elements ?? []).map((e: any) => [e.id, e]));
  for (const s of (analysis.segments as Segment[]).slice(0, Number(arg('n', '40')))) {
    const e = els.get(s.el);
    console.log(`el${s.el} ${s.channel.padEnd(8)} ${String(s.from).padStart(8)}→${String(s.to).padEnd(8)} t0=${s.t0} dur=${s.durationMs} t50=${s.t50} t95=${s.t95} ${s.bezierCss} rmse=${s.rmse}${s.overshootPct ? ` over=${s.overshootPct}%` : ''}${s.scrollLinked ? ` scroll(r2=${s.scrollLinked.r2},k=${s.scrollLinked.valuePerPx},lag=${s.scrollLinked.lagMs})` : ''}  ${e?.path?.slice(-60) ?? ''} "${e?.text ?? ''}"`);
  }
  for (const g of analysis.staggerGroups ?? []) console.log(`stagger ${g.channel} n=${g.members.length} els=[${g.members.slice(0, 12).join(',')}] ${g.staggerMs}±${g.staggerSd}ms dur=${g.durationMs}`);
  process.exit(0);
}

const ref = load(arg('ref')!);
const ours = load(arg('ours')!);
const channels = arg('channels')?.split(',');
const pairsArg = arg('pairs');
const out = path.resolve(HERE, arg('out', `compare/${ours.trace.id}-${ours.trace.viewport}`)!);
fs.mkdirSync(out, { recursive: true });

const segsOf = (a: any, el: number) => (a.segments as Segment[]).filter((s) => s.el === el && (!channels || channels.includes(s.channel)));
type Pair = { refEl: number; oursEl: number; channel: string; r: Segment; o: Segment };
const pairs: Pair[] = [];
if (pairsArg) {
  for (const p of pairsArg.split(',')) {
    const [a, b] = p.split(':').map(Number) as [number, number];
    for (const r of segsOf(ref.analysis, a)) {
      const o = segsOf(ours.analysis, b).find((x) => x.channel === r.channel);
      if (o) pairs.push({ refEl: a, oursEl: b, channel: r.channel, r, o });
    }
  }
} else {
  // Auto: pair the most significant segments by channel, in start order.
  const sig = (s: Segment) => s.durationMs * Math.min(1, Math.abs(s.delta) / (s.channel === 'opacity' ? 0.5 : 40));
  const top = (a: any) => (a.segments as Segment[]).filter((s) => !channels || channels.includes(s.channel)).sort((x, y) => sig(y) - sig(x)).slice(0, 24).sort((x, y) => x.t0 - y.t0);
  const R = top(ref.analysis), O = top(ours.analysis);
  const used = new Set<Segment>();
  for (const r of R) {
    const o = O.find((x) => !used.has(x) && x.channel === r.channel);
    if (o) {
      used.add(o);
      pairs.push({ refEl: r.el, oursEl: o.el, channel: r.channel, r, o });
    }
  }
}
if (!pairs.length) {
  console.error('No comparable segment pairs. Use --list on both traces and pass --pairs refEl:oursEl,...');
  process.exit(2);
}

const alignOf = (an: any, segs: Segment[]) => {
  const m = arg('align', 'first')!;
  if (m.startsWith('mark:')) return (an.marks ?? []).find((x: any) => x.name.startsWith(m.slice(5)))?.t ?? 0;
  return Math.min(...segs.map((s) => s.t0));
};
const a0 = alignOf(ref.analysis, pairs.map((p) => p.r));
const b0 = alignOf(ours.analysis, pairs.map((p) => p.o));
const ratio = (x: number, y: number) => (x ? +(y / x).toFixed(3) : null);
const within = (r: number | null, tol = 0.1) => r == null || Math.abs(r - 1) <= tol;

const rows = pairs.map((p) => {
  const dev = curveDeviation(p.r.progress, p.o.progress);
  const row = {
    refEl: p.refEl,
    oursEl: p.oursEl,
    channel: p.channel,
    ref: { start: +(p.r.t0 - a0).toFixed(1), dur: p.r.durationMs, t50: p.r.t50, t95: p.r.t95, delta: p.r.delta, bezier: p.r.bezierCss, over: p.r.overshootPct, scroll: p.r.scrollLinked ?? null },
    ours: { start: +(p.o.t0 - b0).toFixed(1), dur: p.o.durationMs, t50: p.o.t50, t95: p.o.t95, delta: p.o.delta, bezier: p.o.bezierCss, over: p.o.overshootPct, scroll: p.o.scrollLinked ?? null },
    durRatio: ratio(p.r.durationMs, p.o.durationMs),
    t50Ratio: ratio(p.r.t50, p.o.t50),
    t95Ratio: ratio(p.r.t95, p.o.t95),
    deltaRatio: ratio(Math.abs(p.r.delta), Math.abs(p.o.delta)),
    startDiffMs: +((p.o.t0 - b0) - (p.r.t0 - a0)).toFixed(1),
    curveDev: dev,
    scrollRateRatio: p.r.scrollLinked && p.o.scrollLinked ? ratio(p.r.scrollLinked.valuePerPx, p.o.scrollLinked.valuePerPx) : null,
    pass: false,
  };
  row.pass = within(row.t50Ratio) && within(row.t95Ratio) && dev <= 0.1 && (row.scrollRateRatio == null || within(row.scrollRateRatio));
  return row;
});

// Stagger: compare groups on the same channel.
const stag = (ref.analysis.staggerGroups ?? []).map((g: any) => {
  const o = (ours.analysis.staggerGroups ?? []).find((x: any) => x.channel === g.channel);
  return { channel: g.channel, ref: { n: g.members.length, staggerMs: g.staggerMs, dur: g.durationMs }, ours: o ? { n: o.members.length, staggerMs: o.staggerMs, dur: o.durationMs } : null, staggerRatio: o ? ratio(g.staggerMs, o.staggerMs) : null };
});
const passAll = rows.every((r) => r.pass) && stag.every((s: any) => s.staggerRatio == null || within(s.staggerRatio));
const report = { ref: arg('ref'), ours: arg('ours'), alignRefMs: a0, alignOursMs: b0, pass: passAll, pairs: rows, stagger: stag };
fs.writeFileSync(path.join(out, 'compare.json'), JSON.stringify(report, null, 1));

// ---------- overlay.svg: progress vs ms from alignment, ref solid / ours dashed ----------
const W = 900, H = 420, PAD = 50;
const tMax = Math.max(...rows.map((r) => Math.max(r.ref.start + r.ref.dur, r.ours.start + r.ours.dur))) * 1.05;
const X = (ms: number) => PAD + (ms / tMax) * (W - 2 * PAD);
const Y = (p: number) => H - PAD - p * (H - 2 * PAD) * 0.85;
const COLORS = ['#e6194b', '#3cb44b', '#4363d8', '#f58231', '#911eb4', '#42d4f4', '#f032e6', '#9a6324'];
const poly = (s: Segment, start: number) => s.progress.map((q) => `${X(start + q.u * s.durationMs).toFixed(1)},${Y(q.p).toFixed(1)}`).join(' ');
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="monospace" font-size="11"><rect width="100%" height="100%" fill="#fff"/>`;
svg += `<line x1="${PAD}" y1="${Y(0)}" x2="${W - PAD}" y2="${Y(0)}" stroke="#999"/><line x1="${PAD}" y1="${Y(1)}" x2="${W - PAD}" y2="${Y(1)}" stroke="#ddd"/>`;
for (let ms = 0; ms <= tMax; ms += tMax > 3000 ? 500 : 100) svg += `<text x="${X(ms)}" y="${H - PAD + 16}" text-anchor="middle" fill="#666">${ms}</text>`;
pairs.forEach((p, i) => {
  const c = COLORS[i % COLORS.length];
  svg += `<polyline fill="none" stroke="${c}" stroke-width="2" points="${poly(p.r, rows[i]!.ref.start)}"/>`;
  svg += `<polyline fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="5 4" points="${poly(p.o, rows[i]!.ours.start)}"/>`;
  svg += `<text x="${W - PAD - 260}" y="${20 + i * 14}" fill="${c}">${p.channel} ref el${p.refEl} vs ours el${p.oursEl} ${rows[i]!.pass ? 'PASS' : 'DIFF'}</text>`;
});
svg += `<text x="${PAD}" y="20" fill="#000">progress vs ms (solid = reference, dashed = ours)</text></svg>`;
fs.writeFileSync(path.join(out, 'overlay.svg'), svg);

// ---------- frames side by side at matched timestamps ----------
async function sideBySide() {
  const fr = ref.trace.frames as { t: number; file: string }[];
  const fo = ours.trace.frames as { t: number; file: string }[];
  if (!fr?.length || !fo?.length) return;
  const N = 8;
  const nearest = (list: { t: number; file: string }[], t: number) => list.reduce((b, x) => (Math.abs(x.t - t) < Math.abs(b.t - t) ? x : b), list[0]!);
  const W2 = ref.trace.viewport === 'desktop' ? 480 : 220;
  const rowsImg: Buffer[] = [];
  let rowH = 0;
  for (let k = 0; k < N; k++) {
    const ms = (k / (N - 1)) * tMax;
    const a = nearest(fr, a0 + ms), b = nearest(fo, b0 + ms);
    const ia = await sharp(path.join(ref.dir, 'frames', a.file)).resize({ width: W2 }).toBuffer();
    const ib = await sharp(path.join(ours.dir, 'frames', b.file)).resize({ width: W2 }).toBuffer();
    const h = Math.max((await sharp(ia).metadata()).height!, (await sharp(ib).metadata()).height!);
    rowH = h + 24;
    const label = Buffer.from(`<svg width="${W2 * 2 + 18}" height="22"><text x="6" y="15" font-family="monospace" font-size="13" fill="#fff">+${ms.toFixed(0)} ms   ref (${(a.t - a0).toFixed(0)})   |   ours (${(b.t - b0).toFixed(0)})</text></svg>`);
    rowsImg.push(await sharp({ create: { width: W2 * 2 + 18, height: rowH, channels: 3, background: '#222' } }).composite([{ input: label, top: 0, left: 0 }, { input: ia, top: 22, left: 6 }, { input: ib, top: 22, left: W2 + 12 }]).jpeg().toBuffer());
  }
  await sharp({ create: { width: W2 * 2 + 18, height: rowH * rowsImg.length, channels: 3, background: '#222' } })
    .composite(rowsImg.map((b, i) => ({ input: b, top: i * rowH, left: 0 })))
    .jpeg({ quality: 70 })
    .toFile(path.join(out, 'side-by-side.jpg'));
}
await sideBySide();

console.log(`${passAll ? 'PASS' : 'DIFF'}  → ${path.relative(HERE, out)}`);
for (const r of rows) console.log(`  ${r.channel} ref el${r.refEl} / ours el${r.oursEl}: dur×${r.durRatio} t50×${r.t50Ratio} t95×${r.t95Ratio} Δ×${r.deltaRatio} start${r.startDiffMs >= 0 ? '+' : ''}${r.startDiffMs}ms curveDev=${r.curveDev}${r.scrollRateRatio != null ? ` scroll×${r.scrollRateRatio}` : ''} ${r.pass ? 'PASS' : 'DIFF'}`);
for (const s of stag) console.log(`  stagger ${s.channel}: ref ${s.ref.staggerMs}ms (n=${s.ref.n}) ours ${s.ours ? s.ours.staggerMs + 'ms (n=' + s.ours.n + ')' : '—'} ×${s.staggerRatio}`);
