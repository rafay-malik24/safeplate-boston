// R-B: compact summary of a trace.ts analysis.json (research tooling only).
// node rb/sum.cjs traces/<ID>/<label>-<vp> [maxSegments]
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
const max = +(process.argv[3] || 40);
const a = JSON.parse(fs.readFileSync(path.join(dir, 'analysis.json'), 'utf8'));
const els = {};
for (const e of a.elements || []) els[e.id] = e;
const p = (o) => JSON.stringify(o);
console.log(`${a.id} ${a.label} ${a.viewport} fps=${a.fps} long=${p(a.longFrames)}`);
console.log('marks:', (a.marks || []).map((m) => `${Math.round(m.t)} ${m.name.slice(0, 60)}`).join(' | '));
const segs = (a.segments || []).slice().sort((x, y) => x.t0 - y.t0);
for (const s of segs.slice(0, max)) {
  const e = els[s.el] || {};
  const name = (e.path || e.css || e.sel || e.selector || '').toString().slice(-70);
  console.log(`  el${s.el} ${s.channel} ${s.from}->${s.to} t0=${s.t0} dur=${s.durationMs} run=${s.runMs} t50=${s.t50} t95=${s.t95} os=${s.overshootPct}% ${s.bezierCss} rmse=${s.rmse}${s.scroll ? ' scroll=' + p(s.scroll).slice(0, 120) : ''} | ${name}`);
}
if (a.staggerGroups && a.staggerGroups.length) console.log('stagger:', p(a.staggerGroups).slice(0, 600));
if (a.cssAnimations) console.log('css:', p(a.cssAnimations).slice(0, 900));
if (a.inPageAnimations) console.log('inpage:', p(a.inPageAnimations).slice(0, 500));
if (a.gsap) console.log('gsap:', p(a.gsap).slice(0, 900));
if (a.lenis) console.log('lenis:', p(a.lenis).slice(0, 300));
if (a.webgl) console.log('webgl:', p(a.webgl).slice(0, 300));
if (a.three) console.log('three:', p(a.three).slice(0, 200));
