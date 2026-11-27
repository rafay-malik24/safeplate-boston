// Global vertical shift per frame pair (research tooling only): finds dy minimising SAD between consecutive
// frames (downscaled 1/2, central 60% columns). Cumulative sum = scroll position of a single-layer scene.
// Usage: npx tsx vshift.ts <ID> --from=i --to=j [--max=90]
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ID = process.argv[2];
const arg = (k: string, d = '') => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const DIR = path.join(HERE, 'showcase', ID);
const frames = JSON.parse(fs.readFileSync(path.join(DIR, 'capture.json'), 'utf8')).frames;
const MAX = Number(arg('max', '90'));
const load = async (f: number) => { const { data, info } = await sharp(path.join(DIR, 'frames', frames[f].file)).resize({ width: 400 }).grayscale().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; };
let prev = await load(Number(arg('from'))); let pos = 0; const out: any[] = [{ ms: Math.round(frames[Number(arg('from'))].t * 1000), pos: 0 }];
for (let f = Number(arg('from')) + 1; f <= Number(arg('to')); f++) {
  const cur = await load(f); const x0 = Math.round(cur.w * Number(arg('x0', '0.2'))), x1 = Math.round(cur.w * Number(arg('x1', '0.8')));
  let best = 0, be = Infinity;
  for (let dy = -MAX / 2; dy <= MAX / 2; dy++) { let s = 0, n = 0; for (let y = Math.max(0, -dy); y < Math.min(cur.h, cur.h - dy); y += 2) for (let x = x0; x < x1; x += 2) { s += Math.abs(prev.d[(y + dy) * cur.w + x] - cur.d[y * cur.w + x]); n++; } s /= n; if (s < be) { be = s; best = dy; } }
  pos += best * 2; out.push({ ms: Math.round(frames[f].t * 1000), pos, dy: best * 2, err: +be.toFixed(1) }); prev = cur;
}
console.log(out.map((o) => `${o.ms}:${o.pos}`).join(' '));
console.log('--t=' + out.map((o) => o.ms).join(',') + ' --p=' + out.map((o) => o.pos).join(','));
