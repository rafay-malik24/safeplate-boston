#!/usr/bin/env node
// Effects catalog → markdown for docs/DESIGN_RESEARCH.md.
// Usage: node catalog-md.cjs [--ids=REF-K1,REF-K2] [--exclude=REF-X,...]   (default: every REF-*.json)
// Reads research/catalog/REF-*.json (gitignored, local) and prints one entry per reference.
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'catalog');
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=');
const ids = arg('ids') ? arg('ids').split(',') : null;
const exclude = new Set(arg('exclude') ? arg('exclude').split(',') : []);

const files = fs.readdirSync(dir).filter((f) => /^REF-.*\.json$/.test(f));
const refs = files
  .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))
  .filter((o) => (!ids || ids.includes(o.id)) && !exclude.has(o.id))
  .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));

const clean = (s) => String(s ?? '').replace(/\s*\n\s*/g, ' ').trim();
const list = (a) => (Array.isArray(a) && a.length ? a.join(', ') : 'n/a');

const out = [];
for (const o of refs) {
  const m = o.measured || {};
  const timing = [
    m.durationMs ? `duration ${m.durationMs} ms` : null,
    m.easing ? `easing ${clean(m.easing)}` : null,
    m.staggerMs ? `stagger ${m.staggerMs} ms` : null,
    m.delayMs ? `delay ${m.delayMs} ms` : null,
  ].filter(Boolean).join(' · ');
  out.push(`#### ${o.id} · ${clean(o.name)} → ${list(o.mapsTo)}`);
  out.push(`- **Source:** ${o.url} · ${clean(o.designer)} · ${clean(o.award)} (${o.year}) · ${o.kind} · confidence ${o.confidence}`);
  out.push(`- **Effect:** ${clean(o.effect)} (trigger: ${o.trigger})`);
  out.push(`- **Frame by frame:** ${clean(o.frames)}`);
  out.push(`- **Measured:** ${timing || 'n/a'}`);
  for (const k of ['path', 'physics', 'scroll', 'input']) if (m[k]) out.push(`  - ${k}: ${clean(m[k])}`);
  if (m.method) out.push(`  - method: ${clean(m.method)}`);
  out.push(`- **Libraries:** ${list(o.libs)} · **Fonts:** ${list(o.fonts)} · **Colors:** ${list(o.colors)}`);
  out.push(`- **Mobile (390):** ${clean(o.mobile)} · **Reduced motion:** ${clean(o.reducedMotion)}`);
  out.push(`- **Adapt:** ${clean(o.adaptNotes)}`);
  if (o.notes) out.push(`- **Notes:** ${clean(o.notes)}`);
  out.push('');
}
process.stdout.write(out.join('\n'));
