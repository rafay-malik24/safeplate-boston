// R-H targeted analysis over a trace.json (research tooling only). Runs trace/analyze.ts segment fitting on a
// subset of elements so long recordings don't take minutes. Usage:
//   npx tsx rh-analyze.ts <traceDir> [--ids=0,3,7] [--match=regex] [--channels=tx,ty,opacity] [--max=12] [--from=ms] [--to=ms]
// Writes <traceDir>/analysis-rh.json and prints one line per segment.
import fs from 'node:fs';
import path from 'node:path';
import { segments, staggerGroups } from './trace/analyze.ts';

const dir = process.argv[2];
const arg = (k: string) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3);
const t = JSON.parse(fs.readFileSync(path.join(dir, 'trace.json'), 'utf8'));
const ids = arg('ids') ? arg('ids').split(',').map(Number) : null;
const match = arg('match') ? new RegExp(arg('match'), 'i') : null;
const channels = arg('channels') ? arg('channels').split(',') : undefined;
const max = Number(arg('max') || 12);
const from = arg('from') ? Number(arg('from')) : -Infinity;
const to = arg('to') ? Number(arg('to')) : Infinity;
const els = (t.elements || []).filter((e: any) => (!ids || ids.includes(e.id)) && (!match || match.test(`${e.path} ${e.text || ''}`))).slice(0, max);
const keep = new Set(els.map((e: any) => String(e.id)));
const T: number[] = t.samples.t;
const idx = T.map((v, i) => [v, i] as [number, number]).filter(([v]) => v >= from && v <= to).map(([, i]) => i);
const pick = <X,>(arr: X[]) => idx.map((i) => arr[i]);
const el: Record<string, any> = {};
for (const [k, chans] of Object.entries(t.samples.el)) {
  if (!keep.has(k)) continue;
  const c: Record<string, any> = {};
  for (const [ch, arr] of Object.entries(chans as Record<string, any[]>)) c[ch] = pick(arr);
  el[k] = c;
}
const samples = { t: pick(T), scrollY: pick(t.samples.scrollY), frameMs: [], el } as any;
const segs = segments(samples, { channels });
const groups = staggerGroups(segs);
const out = { dir, elements: els, marks: t.marks, segments: segs.map((s) => ({ ...s, progress: undefined })), staggerGroups: groups };
fs.writeFileSync(path.join(dir, 'analysis-rh.json'), JSON.stringify(out, null, 1));
for (const s of segs) {
  const e = els.find((x: any) => x.id === s.el);
  console.log(`el${s.el} ${String(e?.path).slice(-55)} ${s.channel} t0=${s.t0} dur=${s.durationMs} run=${s.runMs} t50=${s.t50} t95=${s.t95} ${s.from}->${s.to} ${s.bezierCss} rmse=${s.rmse.toFixed(3)} os=${s.overshootPct}%${s.scrollLinked ? ` SCROLL r2=${s.scrollLinked.r2.toFixed(2)} vpp=${s.scrollLinked.valuePerPx.toFixed(3)} lag=${s.scrollLinked.lagMs} sy=${s.scrollLinked.scrollFrom}-${s.scrollLinked.scrollTo}` : ''}`);
}
for (const g of groups.slice(0, 6)) console.log('stagger', JSON.stringify(g).slice(0, 300));
