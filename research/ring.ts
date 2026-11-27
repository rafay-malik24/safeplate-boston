// Ring/arc progress (research tooling only): samples a circle around (cx,cy) at radius r and reports
// how many degrees (clockwise from 12 o'clock) are drawn, split by colour class.
// Usage: npx tsx ring.ts <ID> --c=cx,cy --r=78 --from=i --to=j [--lum=90]
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ID = process.argv[2];
const arg = (k: string, d = '') => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const DIR = path.join(HERE, 'showcase', ID);
const frames = JSON.parse(fs.readFileSync(path.join(DIR, 'capture.json'), 'utf8')).frames;
const [cx, cy] = arg('c').split(',').map(Number); const R = Number(arg('r')); const LUM = Number(arg('lum', '90'));
const out: any[] = [];
for (let f = Number(arg('from')); f <= Number(arg('to')); f++) {
  const { data, info } = await sharp(path.join(DIR, 'frames', frames[f].file)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const cls: string[] = [];
  for (let a = 0; a < 360; a++) {
    let best = [0, 0, 0], bl = -1;
    for (let dr = -4; dr <= 4; dr++) { const rr = R + dr; const x = Math.round(cx + rr * Math.sin((a * Math.PI) / 180)), y = Math.round(cy - rr * Math.cos((a * Math.PI) / 180)); const o = (y * info.width + x) * 3; const l = 0.3 * data[o] + 0.59 * data[o + 1] + 0.11 * data[o + 2]; if (l > bl) { bl = l; best = [data[o], data[o + 1], data[o + 2]]; } }
    const [r, g, b] = best; const sat = Math.max(r, g, b) - Math.min(r, g, b);
    cls.push(bl < LUM ? '.' : sat < 40 ? 'w' : r > b ? 'o' : 'b');
  }
  const cnt = (c: string) => cls.filter((x) => x === c).length;
  out.push({ f, ms: Math.round(frames[f].t * 1000), drawn: 360 - cnt('.'), o: cnt('o'), w: cnt('w'), b: cnt('b'), strip: cls.filter((_, i) => i % 10 === 0).join('') });
}
for (const r of out) console.log(`#${r.f} ${r.ms}ms drawn ${r.drawn} (o${r.o} w${r.w} b${r.b}) ${r.strip}`);
fs.writeFileSync(path.join(DIR, `ring-${arg('name', 'x')}.json`), JSON.stringify(out, null, 1));
