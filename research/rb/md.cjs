// R-B: build research/catalog/R-B.md from catalog/REF-BF*.json (~10 lines per reference).
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'catalog');
const files = fs.readdirSync(dir).filter((f) => /^REF-BF\d[ab]\.json$/.test(f)).sort();
const out = ['# R-B: Track B feature references (F1-F8), live award-winning sites', '', 'Generated from research/catalog/REF-BF*.json. Measured with trace.ts unless stated. Inspiration only: never copy code, assets or copy.', ''];
for (const f of files) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const m = j.measured || {};
  out.push(`## ${j.id} · ${j.name}`);
  out.push(`- **Maps to** ${j.mapsTo.join(', ')} · **Award** ${j.award} · ${j.awardSource}`);
  out.push(`- **URL** ${j.url} · **Studio** ${j.designer} · **Trigger** ${j.trigger} · **Confidence** ${j.confidence}`);
  out.push(`- **Effect** ${j.effect}`);
  out.push(`- **Timing** ${m.durationMs} ms · easing ${m.easing} · stagger ${m.staggerMs} ms · delay ${m.delayMs} ms`);
  out.push(`- **Motion** ${m.path}${m.physics ? ' · physics: ' + m.physics : ''}${m.scroll ? ' · scroll: ' + m.scroll : ''}`);
  out.push(`- **Frames** ${j.frames}`);
  out.push(`- **Mobile 390** ${j.mobile} · **Reduced motion** ${j.reducedMotion}`);
  out.push(`- **Libs** ${j.libs.join('; ')} · **Fonts** ${j.fonts.join(', ')} · **Colors** ${j.colors.join(' ')}`);
  out.push(`- **Adapt for SafePlate** ${j.adaptNotes}`);
  out.push(`- **Evidence** ${j.evidence.join(', ')} · method: ${m.method}`);
  if (j.notes) out.push(`- **Notes** ${j.notes}`);
  out.push('');
}
fs.writeFileSync(path.join(dir, 'R-B.md'), out.join('\n'));
console.log('wrote catalog/R-B.md with', files.length, 'references');
