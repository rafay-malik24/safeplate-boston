// Share of each section screenshot covered by the bright accent (D1 lime #CCF25C): flags effects where a
// large area turns lime (Rafay: a whole screen of lime looks "very bright and weird").
// Run from research/: node ../design-lab/qa/limeshare.mjs <qa out dir>
import { createRequire } from "node:module";
const sharp = createRequire(new URL("../../research/package.json", import.meta.url))("sharp");
import { readdirSync } from "node:fs";
import { join } from "node:path";
const dir = process.argv[2];
const L = [0xcc, 0xf2, 0x5c];
const rows = [];
for (const w of ["1440", "390"]) {
  for (const f of readdirSync(join(dir, w)).filter((f) => /-(start|mid|end)\.jpg$/.test(f))) {
    const { data, info } = await sharp(join(dir, w, f)).resize(160).raw().toBuffer({ resolveWithObject: true });
    let n = 0;
    for (let i = 0; i < data.length; i += info.channels) {
      const d = Math.abs(data[i] - L[0]) + Math.abs(data[i + 1] - L[1]) + Math.abs(data[i + 2] - L[2]);
      if (d < 70) n++;
    }
    rows.push({ w, f, share: n / (info.width * info.height) });
  }
}
const by = {};
for (const r of rows) { const id = r.f.slice(0, 2); by[id] = by[id] || {}; by[id][r.w] = Math.max(by[id][r.w] || 0, r.share); }
for (const id of Object.keys(by).sort()) {
  const a = by[id]["1440"] || 0, b = by[id]["390"] || 0;
  console.log(id, "max lime share 1440:", (a * 100).toFixed(0) + "%", " 390:", (b * 100).toFixed(0) + "%", Math.max(a, b) > 0.4 ? "  <-- large lime area" : "");
}
