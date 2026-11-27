// R-B: path-aware robots.txt check for a list of URLs (longest-match, '*' group). Research tooling only.
const urls = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function parse(txt) {
  const groups = [];
  let cur = null;
  let inRules = false;
  for (const raw of txt.split(/\r?\n/)) {
    const l = raw.replace(/#.*$/, '').trim();
    const m = l.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const k = m[1].toLowerCase();
    const v = m[2].trim();
    if (k === 'user-agent') {
      if (!cur || inRules) {
        cur = { agents: [], rules: [] };
        groups.push(cur);
        inRules = false;
      }
      cur.agents.push(v.toLowerCase());
    } else if (k === 'allow' || k === 'disallow') {
      inRules = true;
      if (cur) cur.rules.push([k, v]);
    }
  }
  return groups;
}
function toRe(p) {
  const anchored = p.endsWith('$');
  const body = (anchored ? p.slice(0, -1) : p)
    .split('*')
    .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, (c) => '\\' + c))
    .join('.*');
  return new RegExp('^' + body + (anchored ? '$' : ''));
}
for (const u of urls) {
  const url = new URL(u);
  try {
    const r = await fetch(url.origin + '/robots.txt', { redirect: 'follow', headers: { 'user-agent': 'SafePlateResearch/1.0 (student design study)' } });
    if (!r.ok) {
      console.log(`${u} -> robots ${r.status} (treat as allowed)`);
      continue;
    }
    const txt = (await r.text()).slice(0, 200000);
    if (/<html/i.test(txt.slice(0, 300))) {
      console.log(`${u} -> robots returned html (allowed)`);
      continue;
    }
    const g = parse(txt).filter((x) => x.agents.includes('*'));
    const p = url.pathname + url.search;
    let best = null;
    for (const grp of g)
      for (const [k, v] of grp.rules) {
        if (!v) continue;
        if (toRe(v).test(p) && (!best || v.length > best[1].length || (v.length === best[1].length && k === 'allow'))) best = [k, v];
      }
    console.log(`${u} -> ${best && best[0] === 'disallow' ? 'BLOCKED by ' + best[1] : 'allowed' + (best ? ' (' + best.join(' ') + ')' : '')} [groups*=${g.length}]`);
  } catch (e) {
    console.log(`${u} -> error ${String(e).slice(0, 80)}`);
  }
  await sleep(300);
}
