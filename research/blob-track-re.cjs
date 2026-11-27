// R-E helper (research tooling only): track a canvas-drawn cursor effect from trace frames.
// Diffs each frame against a reference frame (no effect visible), reports the centroid/bbox of
// changed pixels, and the cursor position reconstructed from the trace's path steps, then fits a lag.
// Usage: node blob-track-re.cjs <traceDir> <refFrameMs> <fromMs> <toMs> [threshold=40]
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const [dir, refMs, fromMs, toMs, thr] = process.argv.slice(2);
const T = Number(thr || 40);
const t = JSON.parse(fs.readFileSync(path.join(dir, 'trace.json'), 'utf8'));
const frames = t.frames;
const near = (ms) => frames.reduce((a, f) => (Math.abs(f.t - ms) < Math.abs(a.t - ms) ? f : a));
// reconstruct cursor from 'path' steps + marks
const pathSteps = (t.steps || []).filter((s) => s.do === 'path');
const pathMarks = t.marks.filter((m) => m.name === 'path');
const cursorAt = (ms) => {
  let pos = null;
  pathSteps.forEach((s, i) => {
    const m = pathMarks[i];
    if (!m) return;
    const pts = s.points;
    const segs = pts.length - 1;
    const local = (ms - m.t) / s.ms;
    if (local < 0) return;
    if (local >= 1) { pos = pts[pts.length - 1]; return; }
    const f = local * segs;
    const k = Math.floor(f);
    const r = f - k;
    pos = [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * r, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * r];
  });
  return pos;
};
(async () => {
  const W = 360;
  const load = async (f) => {
    const img = sharp(path.join(dir, 'frames', f.file)).resize(W).removeAlpha().raw();
    const { data, info } = await img.toBuffer({ resolveWithObject: true });
    return { data, info };
  };
  const ref = await load(near(Number(refMs)));
  const scale = (t.viewportSize?.w || 1440) / W;
  const rows = [];
  for (const f of frames.filter((f) => f.t >= Number(fromMs) && f.t <= Number(toMs))) {
    const { data, info } = await load(f);
    let n = 0, sx = 0, sy = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 3;
      const d = Math.abs(data[i] - ref.data[i]) + Math.abs(data[i + 1] - ref.data[i + 1]) + Math.abs(data[i + 2] - ref.data[i + 2]);
      if (d > T && !(x < 45 && y < 45)) { n++; sx += x; sy += y; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
    }
    const c = n ? [(sx / n) * scale, (sy / n) * scale] : null;
    rows.push({ t: f.t, n, c, bbox: n ? [x0 * scale, y0 * scale, (x1 - x0) * scale, (y1 - y0) * scale].map(Math.round) : null, cur: cursorAt(f.t) });
  }
  // lag fit: shift cursor path by L ms, minimise centroid distance
  let best = null;
  for (let L = 0; L <= 600; L += 20) {
    let e = 0, k = 0;
    for (const r of rows) {
      if (!r.c) continue;
      const p = cursorAt(r.t - L);
      if (!p) continue;
      e += Math.hypot(r.c[0] - p[0], r.c[1] - p[1]);
      k++;
    }
    if (k && (!best || e / k < best.err)) best = { lagMs: L, err: e / k, n: k };
  }
  for (const r of rows.filter((_, i) => i % Math.max(1, Math.floor(rows.length / 30)) === 0))
    console.log(Math.round(r.t), 'px', r.n, 'centroid', r.c ? r.c.map(Math.round).join(',') : '-', 'bbox', r.bbox ? r.bbox.join(',') : '-', 'cursor', r.cur ? r.cur.map(Math.round).join(',') : '-');
  console.log('best lag', JSON.stringify(best));
})();
