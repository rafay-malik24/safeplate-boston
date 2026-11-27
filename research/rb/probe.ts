// R-B probe (research tooling only; never shipped). Discovery + interaction recorder for Track B references.
// Usage (from research/):
//   npx tsx rb/probe.ts --id=REF-BF1a --url=https://... [--steps=rb/steps/REF-BF1a.json] [--w=1440|390] [--settle=4000]
// Without --steps: loads the page once at the given width, screenshots it and dumps a compact structure
// (map libs, repeated lists, inputs/controls, transition declarations, easing values, fonts, colors).
// With --steps: performs the listed actions and records, per step, CDP Animation-domain events
// (CSS transitions/animations + WAAPI: duration, delay, easing, target) and optional per-frame samples
// of selected elements (rect, transform, opacity) for later fitting. Output: showcase/<id>/probe-*.json + jpgs.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const arg = (k: string, d = '') => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').replace(`--${k}=`, '') || d;
const ID = arg('id');
const URL_ = arg('url');
const W = +arg('w', '1440');
const SETTLE = +arg('settle', '4000');
const STEPS = arg('steps');
const TAG = arg('tag', STEPS ? 'steps' : 'disc');
if (!ID || !URL_) throw new Error('--id and --url required');
const OUT = path.join(ROOT, 'showcase', ID);
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const mobile = W < 600;

const HELPERS = `
window.__rb = (() => {
  const short = (s, n = 40) => (s || '').replace(/\\s+/g, ' ').trim().slice(0, n);
  const cls = (el) => [...el.classList].filter((c) => !/^(is-|has-)/.test(c)).slice(0, 2);
  function sel(el) {
    if (!el || el.nodeType !== 1) return null;
    if (el.id && document.querySelectorAll('#' + CSS.escape(el.id)).length === 1) return '#' + CSS.escape(el.id);
    const parts = [];
    let n = el;
    for (let d = 0; n && n.nodeType === 1 && d < 5; d++) {
      let p = n.tagName.toLowerCase();
      const c = cls(n);
      if (c.length) p += '.' + c.map((x) => CSS.escape(x)).join('.');
      const par = n.parentElement;
      if (par) {
        const same = [...par.children].filter((x) => x.tagName === n.tagName && (!c.length || c.every((k) => x.classList.contains(k))));
        if (same.length > 1) p += ':nth-of-type(' + ([...par.children].filter((x) => x.tagName === n.tagName).indexOf(n) + 1) + ')';
      }
      parts.unshift(p);
      const s = parts.join(' > ');
      try { if (document.querySelectorAll(s).length === 1) return s; } catch (e) {}
      if (n.id) { parts[0] = '#' + CSS.escape(n.id); break; }
      n = par;
    }
    return parts.join(' > ');
  }
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.01; };
  const rect = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; };
  function maps() {
    const w = window;
    const libs = {
      mapboxgl: w.mapboxgl ? (w.mapboxgl.version || true) : undefined,
      maplibregl: w.maplibregl ? (w.maplibregl.version || true) : undefined,
      leaflet: w.L && w.L.version ? w.L.version : undefined,
      googleMaps: w.google && w.google.maps ? (w.google.maps.version || true) : undefined,
      openlayers: w.ol ? true : undefined,
      deckgl: w.deck ? (w.deck.VERSION || true) : undefined,
      d3: w.d3 ? (w.d3.version || true) : undefined,
    };
    const dom = {};
    for (const [k, s] of Object.entries({ mapbox: '.mapboxgl-map', maplibre: '.maplibregl-map', leaflet: '.leaflet-container', google: '.gm-style', ol: '.ol-viewport', svgMap: 'svg path[d][class*=country], svg [class*=map]' })) {
      const el = document.querySelector(s); if (el) dom[k] = { sel: sel(el), rect: rect(el), n: document.querySelectorAll(s).length };
    }
    const canv = [...document.querySelectorAll('canvas')].filter(vis).map((c) => ({ sel: sel(c), rect: rect(c) })).slice(0, 6);
    const svgs = [...document.querySelectorAll('svg')].filter((s) => { const r = s.getBoundingClientRect(); return r.width > 200 && r.height > 120; }).map((s) => ({ sel: sel(s), rect: rect(s), paths: s.querySelectorAll('path,rect,circle,line').length })).slice(0, 8);
    return { libs: Object.fromEntries(Object.entries(libs).filter(([, v]) => v !== undefined)), dom, canvases: canv, bigSvgs: svgs };
  }
  function lists() {
    const out = [];
    for (const p of document.querySelectorAll('body *')) {
      const kids = [...p.children].filter((c) => !/^(SCRIPT|STYLE|TEMPLATE|BR)$/.test(c.tagName));
      if (kids.length < 4) continue;
      const key = (c) => c.tagName + '.' + (c.classList[0] || '');
      const counts = {};
      for (const k of kids) counts[key(k)] = (counts[key(k)] || 0) + 1;
      const [bestKey, n] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
      if (n < 4) continue;
      const first = kids.find((k) => key(k) === bestKey);
      const pr = p.getBoundingClientRect();
      if (pr.width < 40 || pr.height < 20) continue;
      const fr = first.getBoundingClientRect();
      out.push({ sel: sel(p), n, child: bestKey.toLowerCase(), childRect: rect(first), rect: rect(p), sample: short(first.innerText, 50), scrollable: p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY) });
    }
    out.sort((a, b) => b.n - a.n);
    // drop lists nested in an already-listed list with same count
    return out.slice(0, 14);
  }
  function controls() {
    const q = 'input,select,textarea,[role=search],[role=combobox],[role=tab],[role=switch],[role=slider],[aria-pressed],[aria-expanded],[role=checkbox],[role=radio],[type=range]';
    const els = [...document.querySelectorAll(q)].filter(vis).slice(0, 40);
    const ctrls = els.map((e) => ({ sel: sel(e), tag: e.tagName.toLowerCase(), type: e.getAttribute('type') || e.getAttribute('role') || '', label: short(e.getAttribute('aria-label') || e.getAttribute('placeholder') || e.innerText || e.value, 30), rect: rect(e) }));
    const btns = [...document.querySelectorAll('button,a[href],[role=button]')].filter(vis).filter((b) => { const r = b.getBoundingClientRect(); return r.top < innerHeight * 1.2; }).slice(0, 45).map((b) => ({ sel: sel(b), t: short(b.innerText || b.getAttribute('aria-label'), 28), href: b.getAttribute('href') ? b.getAttribute('href').slice(0, 70) : undefined }));
    return { ctrls, btns };
  }
  function transitions() {
    const seen = {};
    for (const el of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(el);
      if (!cs.transitionDuration || cs.transitionDuration.split(',').every((d) => parseFloat(d) === 0)) continue;
      const k = cs.transitionProperty + ' | ' + cs.transitionDuration + ' | ' + cs.transitionTimingFunction + ' | ' + cs.transitionDelay;
      if (!seen[k]) seen[k] = { n: 0, ex: sel(el) };
      seen[k].n++;
    }
    return Object.entries(seen).sort((a, b) => b[1].n - a[1].n).slice(0, 30).map(([k, v]) => ({ t: k.slice(0, 220), n: v.n, ex: v.ex }));
  }
  function sheets() {
    const ease = {}; const kf = []; let rm = 0; let blocked = 0;
    const walk = (rules) => { for (const r of rules) {
      if (r.type === 7) { if (kf.length < 40) kf.push(r.name); continue; }
      if (r.media && /prefers-reduced-motion/.test(r.media.mediaText || '')) rm++;
      if (r.cssRules) walk(r.cssRules);
      const t = r.cssText || '';
      for (const m of t.matchAll(/cubic-bezier\\([^)]*\\)|linear\\([^)]{0,80}/g)) ease[m[0]] = (ease[m[0]] || 0) + 1;
    } };
    for (const s of document.styleSheets) { try { walk(s.cssRules); } catch (e) { blocked++; } }
    return { easings: Object.entries(ease).sort((a, b) => b[1] - a[1]).slice(0, 20), keyframes: kf, reducedMotionRules: rm, blockedSheets: blocked };
  }
  function looks() {
    const fam = {}; try { for (const f of document.fonts) if (f.status === 'loaded') fam[f.family.replace(/["']/g, '')] = (fam[f.family.replace(/["']/g, '')] || 0) + 1; } catch (e) {}
    const cf = (s) => { const el = document.querySelector(s); return el ? getComputedStyle(el).fontFamily.slice(0, 80) : null; };
    const hex = (c) => { const m = c && c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(',').map((x) => parseFloat(x)); if (p.length > 3 && p[3] < 0.05) return null; return '#' + p.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''); };
    const bg = {}; const fg = {};
    for (const el of [...document.querySelectorAll('body, body *')].slice(0, 4000)) {
      const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.width < 1) continue;
      const cs = getComputedStyle(el); const b = hex(cs.backgroundColor); if (b) bg[b] = (bg[b] || 0) + Math.min(r.width * r.height, innerWidth * innerHeight) / 1000;
      let txt = 0; for (const c of el.childNodes) if (c.nodeType === 3) txt += c.nodeValue.trim().length; if (txt) { const f = hex(cs.color); if (f) fg[f] = (fg[f] || 0) + txt; }
    }
    const topk = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
    return { fontsLoaded: Object.keys(fam).slice(0, 10), body: cf('body'), h1: cf('h1'), button: cf('button'), bg: topk(bg, 6), text: topk(fg, 6) };
  }
  return { sel, rect, maps, lists, controls, transitions, sheets, looks, vis, short };
})();
`;

// sampler: per-frame rect/transform/opacity of selectors for ms
const SAMPLER = `(async ([sels, ms]) => {
  const els = sels.map((s) => { try { return [...document.querySelectorAll(s)].slice(0, 6); } catch (e) { return []; } });
  const rows = []; const t0 = performance.now();
  await new Promise((res) => { const f = () => { const t = performance.now() - t0; rows.push([Math.round(t), els.map((g) => g.map((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return [Math.round(r.x * 10) / 10, Math.round(r.y * 10) / 10, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10, cs.transform === 'none' ? 0 : cs.transform, Math.round(+cs.opacity * 1000) / 1000, cs.clipPath === 'none' ? 0 : cs.clipPath.slice(0, 60)]; }))]); if (t < ms) requestAnimationFrame(f); else res(0); }; requestAnimationFrame(f); });
  return rows;
})`;

type Step = { do: string; sel?: string; text?: string; ms?: number; name?: string; sample?: string[]; sampleMs?: number; x?: number; y?: number; dy?: number; js?: string; nth?: number };

async function main() {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext(
    mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 0.75 },
  );
  await ctx.addInitScript({ content: fs.readFileSync(path.join(ROOT, 'init.js'), 'utf8') });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const anims: any[] = [];
  await cdp.send('DOM.enable');
  await cdp.send('Animation.enable');
  cdp.on('Animation.animationStarted', async (e: any) => {
    const a = e.animation;
    const rec: any = { t: Date.now(), type: a.type, name: a.name, dur: a.source?.duration, delay: a.source?.delay, easing: a.source?.easing, iters: a.source?.iterations, dir: a.source?.direction, fill: a.source?.fill };
    try {
      if (a.source?.backendNodeId) {
        const d: any = await cdp.send('DOM.describeNode', { backendNodeId: a.source.backendNodeId });
        const n = d.node; const at: Record<string, string> = {};
        for (let i = 0; i < (n.attributes || []).length; i += 2) at[n.attributes[i]] = n.attributes[i + 1];
        rec.node = `${n.localName}${at.id ? '#' + at.id : ''}${at.class ? '.' + at.class.trim().split(/\s+/).slice(0, 3).join('.') : ''}`.slice(0, 120);
      }
      if (a.source?.keyframesRule?.keyframes) rec.kf = a.source.keyframesRule.keyframes.map((k: any) => `${k.offset} ${k.easing}`).slice(0, 6);
    } catch {}
    if (anims.length < 600) anims.push(rec);
  });
  const resp = await page.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
  await sleep(SETTLE);
  await page.evaluate(HELPERS);
  const out: any = { id: ID, url: URL_, finalUrl: page.url(), status: resp?.status(), width: W, at: new Date().toISOString() };
  const shot = async (name: string) => {
    const f = `${TAG}-${W}-${name}.jpg`;
    await page.screenshot({ path: path.join(OUT, f), type: 'jpeg', quality: 62, timeout: 10000 }).catch(() => {});
    return f;
  };
  if (!STEPS) {
    out.loadAnims = anims.splice(0).map(({ t, ...r }) => r).slice(0, 60);
    out.shot = await shot('load');
    for (const k of ['maps', 'lists', 'controls', 'transitions', 'sheets', 'looks']) out[k] = await page.evaluate(`window.__rb.${k}()`).catch((e) => String(e).slice(0, 80));
    out.rec = await page.evaluate('({ mq: (window.__rec||{}).mq, gl: (window.__rec||{}).gl, waapi: ((window.__rec||{}).anim||[]).length })').catch(() => null);
  } else {
    const steps: Step[] = JSON.parse(fs.readFileSync(path.resolve(ROOT, STEPS), 'utf8'));
    anims.splice(0);
    out.steps = [];
    for (const [i, s] of steps.entries()) {
      const r: any = { i, do: s.do, sel: s.sel, name: s.name };
      const t0 = Date.now();
      try {
        const loc = s.sel ? page.locator(s.sel).nth(s.nth || 0) : null;
        let samp: Promise<any> | null = null;
        const startSample = () => { if (s.sample) samp = page.evaluate(`${SAMPLER}(${JSON.stringify([s.sample, s.sampleMs || 1500])})`); };
        if (s.do === 'hover' && loc) { await loc.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {}); startSample(); await loc.hover({ timeout: 5000 }); }
        else if (s.do === 'click' && loc) { startSample(); await loc.click({ timeout: 5000 }); }
        else if (s.do === 'tap' && loc) { startSample(); await loc.tap({ timeout: 5000 }); }
        else if (s.do === 'type' && loc) { startSample(); await loc.pressSequentially(s.text || '', { delay: 90 }); }
        else if (s.do === 'key') { startSample(); await page.keyboard.press(s.text || 'Enter'); }
        else if (s.do === 'clickxy') { startSample(); await page.mouse.click(s.x || 0, s.y || 0); }
        else if (s.do === 'clickNext') { const p: any = await page.evaluate('window.__nb || null'); if (p) { startSample(); await page.mouse.click(p[0], p[1]); r.at = p; } await page.evaluate('window.__nb = null'); }
        else if (s.do === 'mouse') { startSample(); await page.mouse.move(s.x || 0, s.y || 0, { steps: 8 }); }
        else if (s.do === 'wheel') { await page.mouse.move(s.x || W / 2, s.y || 400); startSample(); await page.mouse.wheel(0, s.dy || 600); }
        else if (s.do === 'scrollTo') { startSample(); await page.evaluate(`window.scrollTo(0, ${s.y || 0})`); }
        else if (s.do === 'eval') { startSample(); r.ret = await page.evaluate(s.js || '0'); }
        else if (s.do === 'probe') { await page.evaluate(HELPERS); for (const k of ['lists', 'controls', 'transitions', 'maps']) r[k] = await page.evaluate(`window.__rb.${k}()`).catch(() => null); }
        else if (s.do === 'wait') { /* nothing */ }
        if (samp) r.samples = await samp;
        await sleep(s.ms ?? 900);
      } catch (e) { r.err = String(e).slice(0, 140); }
      r.anims = anims.splice(0).map(({ t, ...a }) => ({ dt: t - t0, ...a })).slice(0, 80);
      if (s.name) r.shot = await shot(`${String(i).padStart(2, '0')}-${s.name}`);
      out.steps.push(r);
    }
  }
  const file = path.join(OUT, `probe-${TAG}-${W}.json`);
  fs.writeFileSync(file, JSON.stringify(out, null, 1));
  console.log('wrote', path.relative(ROOT, file), (fs.statSync(file).size / 1024).toFixed(1) + 'KB');
  await browser.close();
}
main().catch((e) => { console.error(String(e).slice(0, 300)); process.exit(1); });
