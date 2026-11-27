// Colour-blob timing (research tooling only): finds blobs of a target colour in a reference frame,
// then reports per-frame pixel count + bbox size of that colour inside each blob's ROI.
// Usage: npx tsx blobs.ts <ID> --ref=<frame> --from=i --to=j --color=r,g,b --tol=60 [--roi=x,y,w,h] [--min=20] [--pad=14]
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ID = process.argv[2];
const arg = (k: string, d = '') => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const DIR = path.join(HERE, 'showcase', ID);
const cap = JSON.parse(fs.readFileSync(path.join(DIR, 'capture.json'), 'utf8'));
const frames = cap.frames;
const [cr, cg, cb] = arg('color').split(',').map(Number); const tol = Number(arg('tol', '60'));
const roi = arg('roi') ? arg('roi').split(',').map(Number) : null;
const min = Number(arg('min', '20')), pad = Number(arg('pad', '14'));
async function load(i: number) { const { data, info } = await sharp(path.join(DIR, 'frames', frames[i].file)).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; }
const match = (d: Buffer, o: number) => Math.abs(d[o] - cr) + Math.abs(d[o + 1] - cg) + Math.abs(d[o + 2] - cb) < tol;
const ref = await load(Number(arg('ref')));
const [rx, ry, rw, rh] = roi || [0, 0, ref.w, ref.h];
const seen = new Uint8Array(ref.w * ref.h); const blobs: any[] = [];
for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) {
  const k = y * ref.w + x; if (seen[k] || !match(ref.d, k * 3)) continue;
  const st = [k]; seen[k] = 1; let n = 0, x0 = x, x1 = x, y0 = y, y1 = y, sx = 0, sy = 0;
  while (st.length) { const q = st.pop()!; const qx = q % ref.w, qy = (q / ref.w) | 0; n++; sx += qx; sy += qy; x0 = Math.min(x0, qx); x1 = Math.max(x1, qx); y0 = Math.min(y0, qy); y1 = Math.max(y1, qy);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = qx + dx, ny = qy + dy; if (nx < rx || ny < ry || nx >= rx + rw || ny >= ry + rh) continue; const nk = ny * ref.w + nx; if (!seen[nk] && match(ref.d, nk * 3)) { seen[nk] = 1; st.push(nk); } } }
  if (n >= min) blobs.push({ cx: Math.round(sx / n), cy: Math.round(sy / n), w: x1 - x0 + 1, h: y1 - y0 + 1, n, roi: [x0 - pad, y0 - pad, x1 - x0 + 1 + 2 * pad, y1 - y0 + 1 + 2 * pad] });
}
console.log('blobs in ref:', blobs.map((b) => `(${b.cx},${b.cy}) ${b.w}x${b.h} n${b.n}`).join('  '));
const from = Number(arg('from')), to = Number(arg('to'));
const series: any[] = blobs.map(() => []);
for (let f = from; f <= to; f++) {
  const im = await load(f);
  blobs.forEach((b, bi) => {
    let n = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let y = Math.max(0, b.roi[1]); y < Math.min(im.h, b.roi[1] + b.roi[3]); y++) for (let x = Math.max(0, b.roi[0]); x < Math.min(im.w, b.roi[0] + b.roi[2]); x++) if (match(im.d, (y * im.w + x) * 3)) { n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    series[bi].push({ f, ms: Math.round(frames[f].t * 1000), n, w: n ? x1 - x0 + 1 : 0, h: n ? y1 - y0 + 1 : 0, cy: n ? (y0 + y1) / 2 : null });
  });
}
blobs.forEach((b, bi) => {
  const s = series[bi]; const first = s.find((r: any) => r.n > 0); const full = s.find((r: any) => r.n >= b.n * 0.9);
  const peakW = Math.max(...s.map((r: any) => r.w));
  console.log(`blob${bi} (${b.cx},${b.cy}) final ${b.w}x${b.h}: first ${first?.ms}ms, >=90% px ${full?.ms}ms, peak width ${peakW} (${((peakW / b.w - 1) * 100).toFixed(0)}% over)`);
  console.log('   ' + s.filter((r: any) => r.n > 0).slice(0, 12).map((r: any) => `${r.ms}:${r.n}/${r.w}`).join(' '));
});
fs.writeFileSync(path.join(DIR, `blobs-${arg('name', 'x')}.json`), JSON.stringify({ blobs, series }, null, 1));
