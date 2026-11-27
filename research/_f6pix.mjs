import sharp from 'sharp'; import fs from 'node:fs';
const dir = process.argv[2]; const lo = +(process.argv[3] ?? 6800), hi = +(process.argv[4] ?? 9000);
const t = JSON.parse(fs.readFileSync(dir + '/trace.json', 'utf8'));
const isW = (d, i) => { const r = d[i], g = d[i + 1], b = d[i + 2]; const mn = Math.min(r, g, b), mx = Math.max(r, g, b); return mn > 228 && mx - mn < 22; };
const out = [];
for (const f of t.frames) {
  if (f.t < lo || f.t > hi) continue;
  const { data, info } = await sharp(`${dir}/frames/${f.file}`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  let top02 = -1;
  for (let y = 110; y < 880; y++) { let c = 0; for (let x = 35; x < 150; x++) if (isW(data, (y * W + x) * 3)) c++; if (c >= 25) { top02 = y; break; } }
  if (top02 < 0) { out.push([Math.round(f.t), -1, 0]); continue; }
  const top = top02 + 132;
  let n = 0;
  for (let y = top; y < Math.min(info.height, top + 245); y++) for (let x = 30; x < 620; x++) if (isW(data, (y * W + x) * 3)) n++;
  out.push([Math.round(f.t), top02, n, top + 245 > info.height ? 'clipped' : '']);
}
const max = Math.max(...out.map((o) => o[2]));
for (const o of out) console.log(o[0], o[1], (o[2] / max).toFixed(3), o[3] ?? '');
