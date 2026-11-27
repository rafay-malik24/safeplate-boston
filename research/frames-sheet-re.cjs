// R-E helper (research tooling only): contact sheet of trace frames between two timestamps.
// Usage: node frames-sheet-re.cjs <traceDir> <fromMs> <toMs> <n> <out.jpg> [width=360]
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const [dir, from, to, n, out, width] = process.argv.slice(2);
const t = JSON.parse(fs.readFileSync(path.join(dir, 'trace.json'), 'utf8'));
const frames = (t.frames || []).filter((f) => f.t >= Number(from) && f.t <= Number(to));
const N = Number(n);
const pick = [];
for (let i = 0; i < N; i++) pick.push(frames[Math.round((i * (frames.length - 1)) / Math.max(1, N - 1))]);
const W = Number(width || 360);
(async () => {
  const items = pick.filter(Boolean);
  if (!items.length) return console.log('no frames', (t.frames || []).length, t.frames?.[0]);
  const bufs = [];
  for (const f of items) {
    const file = path.join(dir, 'frames', f.file || f.name || f.path);
    const img = sharp(file).resize(W);
    const meta = await img.clone().metadata();
    const svg = Buffer.from(`<svg width="${W}" height="22"><rect width="${W}" height="22" fill="#000"/><text x="6" y="16" font-size="14" fill="#fff" font-family="monospace">${Math.round(f.t)} ms</text></svg>`);
    bufs.push(await img.composite([{ input: svg, top: 0, left: 0 }]).toBuffer());
  }
  const H = (await sharp(bufs[0]).metadata()).height;
  const cols = Math.min(4, bufs.length);
  const rows = Math.ceil(bufs.length / cols);
  await sharp({ create: { width: W * cols, height: H * rows, channels: 3, background: '#333' } })
    .composite(bufs.map((b, i) => ({ input: b, left: (i % cols) * W, top: Math.floor(i / cols) * H })))
    .jpeg({ quality: 72 })
    .toFile(out);
  console.log('sheet', out, items.map((f) => Math.round(f.t)).join(','));
})();
