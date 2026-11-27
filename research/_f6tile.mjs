import sharp from 'sharp'; import fs from 'node:fs';
const dir = process.argv[2];
const t = JSON.parse(fs.readFileSync(dir + '/trace.json', 'utf8'));
for (const f of t.frames) {
  if (f.t > 1100) break;
  const { data, info } = await sharp(`${dir}/frames/${f.file}`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const findTop = (x, test) => { for (let y = 100; y < info.height; y++) { const o = (y * W + x) * 3; if (test(data[o], data[o + 1], data[o + 2])) { // confirm 6 rows
        let ok = true; for (let k = 1; k < 6 && y + k < info.height; k++) { const p = ((y + k) * W + x) * 3; if (!test(data[p], data[p + 1], data[p + 2])) ok = false; } if (ok) return y; } } return -1; };
  const blue = (r, g, b) => b > 220 && r > 180 && r < 225 && b - r > 15;
  const pink = (r, g, b) => r > 220 && g > 150 && g < 200 && b > 170 && r - g > 30;
  console.log(Math.round(f.t), findTop(80, blue), findTop(780, pink));
}
