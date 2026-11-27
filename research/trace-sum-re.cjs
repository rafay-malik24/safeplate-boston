// R-E helper (research tooling only): compact summary of a trace.ts output dir.
// Usage: node trace-sum-re.cjs traces/REF-E01/preloader-desktop [--el=3,4] [--min=8] [--tw=40] [--grep=loader]
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const a = JSON.parse(fs.readFileSync(path.join(dir, 'analysis.json'), 'utf8'));
const onlyEl = opt('el', '') ? opt('el', '').split(',').map(Number) : null;
const minDelta = Number(opt('min', '8'));
const grep = opt('grep', '');
const re = grep ? new RegExp(grep, 'i') : null;
const els = Object.fromEntries(a.elements.map((e) => [e.id, e]));
const short = (p) => (p || '').split(' > ').slice(-2).join(' > ').slice(0, 90);
console.log(`# ${a.id} ${a.label} ${a.viewport} fps=${a.fps} longFrames=${a.longFrames} marks=${JSON.stringify(a.marks.map((m) => [m.name, Math.round(m.t)]))}`);
let segs = a.segments.filter((s) => Math.abs(s.delta ?? 0) >= (['opacity', 'sx', 'sy'].includes(s.channel) ? 0.05 : minDelta) || s.scroll);
if (onlyEl) segs = segs.filter((s) => onlyEl.includes(s.el));
if (re) segs = segs.filter((s) => re.test(els[s.el]?.path || '') || re.test(els[s.el]?.text || ''));
console.log(`segments ${segs.length}/${a.segments.length}`);
for (const s of segs.slice(0, Number(opt('n', '45')))) {
  const e = els[s.el] || {};
  const sc = s.scroll ? ` scroll{r2=${s.scroll.r2 ?? s.scroll.rSquared}, perPx=${s.scroll.valuePerPx ?? s.scroll.perPx}, lag=${s.scroll.lagMs}, y=${JSON.stringify(s.scroll.yRange || s.scroll.range || '')}}` : '';
  console.log(` el${s.el} ${s.channel} ${fmt(s.from)}→${fmt(s.to)} t0=${Math.round(s.t0)} dur=${Math.round(s.durationMs)} t50=${Math.round(s.t50)} t95=${Math.round(s.t95)} ${s.bezierCss || ''} rmse=${s.rmse} os=${s.overshootPct}%${sc} | ${short(e.path)} "${(e.text || '').slice(0, 24)}"`);
}
console.log('stagger groups:');
for (const g of a.staggerGroups.slice(0, 14)) console.log(` ${g.channel} n=${g.members.length} stagger=${g.staggerMs}±${g.staggerSd} dur=${g.durationMs} delta=${g.delta} ${g.bezier} first=${Math.round(g.starts[0])} els=${[...new Set(g.members)].slice(0, 8).join(',')}`);
if (a.cssAnimations?.length) console.log('css:', JSON.stringify(a.cssAnimations).slice(0, 700));
const g = a.gsap || {};
if (g.present) {
  const tw = (g.tweens || []).filter((t) => t.duration > 0 || Object.keys(t.props || {}).length);
  const seen = new Map();
  for (const t of tw) {
    const key = JSON.stringify([t.duration, t.delay, t.ease, Object.keys(t.props || {}).sort(), t.stagger, (t.targets || '').replace(/\d+:/, '').split(' > ').slice(-1)[0]?.replace(/:nth-of-type\(\d+\)/g, '')]);
    if (!seen.has(key)) seen.set(key, { t, n: 0 });
    seen.get(key).n++;
  }
  console.log(`gsap ${g.version} tweens=${g.tweenCount} unique=${seen.size}`);
  let i = 0;
  for (const { t, n } of seen.values()) {
    if (re && !re.test(t.targets || '')) continue;
    if (i++ >= Number(opt('tw', '30'))) break;
    console.log(` @${Math.round(t.at)} x${n} dur=${t.duration} delay=${t.delay} ease=${t.ease} stagger=${t.stagger || ''} props=${JSON.stringify(t.props).slice(0, 140)} st=${t.scrollTrigger ? JSON.stringify(t.scrollTrigger).slice(0, 160) : ''} → ${short(t.targets)}`);
  }
  if (g.scrollTriggers?.length) {
    console.log(`scrollTriggers ${g.scrollTriggers.length}`);
    for (const s of g.scrollTriggers.slice(0, Number(opt('st', '12')))) console.log(' ', JSON.stringify(s).slice(0, 260));
  }
}
if (a.lenis && Object.keys(a.lenis).length > 1) console.log('lenis:', JSON.stringify(a.lenis).slice(0, 300));
if (a.webgl && (a.webgl.contexts?.length || a.webgl.programs?.length)) {
  console.log('webgl contexts:', JSON.stringify(a.webgl.contexts).slice(0, 400));
  console.log('programs:', JSON.stringify(a.webgl.programs).slice(0, 900));
  const u = a.webgl.uniforms || {};
  for (const [k, v] of Object.entries(u).slice(0, 30)) console.log(' u', k, JSON.stringify(v).slice(0, 220));
}
if (a.three) console.log('three:', JSON.stringify(a.three).slice(0, 400));
function fmt(v) {
  return typeof v === 'number' ? Math.round(v * 1000) / 1000 : JSON.stringify(v);
}
