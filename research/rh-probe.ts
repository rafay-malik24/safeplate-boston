// R-H discovery probe (research tooling only; never shipped). One site per run, homepage only.
// Usage: npx tsx rh-probe.ts --spec=<file.json>
// spec: { ref, url, desktop: Step[], mobile: Step[] }
// Step: {do:'wait',ms} {do:'shot',name} {do:'film',name,n,every} {do:'wheel',dy,steps?} {do:'scrollTo',y}
//       {do:'mouse',x,y,steps?} {do:'hover',sel} {do:'click',sel} {do:'key',key} {do:'info',name}
//       {do:'anims',name} {do:'eval',name,js}
// robots.txt is checked first (skip if Disallow: / for *). Desktop 1440x900 then mobile 390x844, 2.5 s apart.
// Output: showcase/<ref>/d-*.jpg, m-*.jpg, probe.json. Reads runtime state only (computed styles,
// getAnimations(), GSAP tween vars); never saves site source or assets.
import { chromium, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const arg = (k: string) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3);
const spec = JSON.parse(fs.readFileSync(path.resolve(arg('spec')), 'utf8'));
const OUT = path.join(HERE, 'showcase', spec.ref);
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const INIT = fs.readFileSync(path.join(HERE, 'init.js'), 'utf8');

async function robots(url: string) {
  try {
    const u = new URL(url);
    const res = await fetch(`${u.origin}/robots.txt`, { headers: { 'user-agent': 'SafePlateResearch/1.0 (student design study)' } });
    if (!res.ok) return `none (${res.status})`;
    const txt = (await res.text()).slice(0, 100_000);
    if (/<html/i.test(txt.slice(0, 400))) return 'none (html)';
    const groups: { a: string[]; r: [string, string][] }[] = [];
    let cur: any = null, inR = false;
    for (const raw of txt.split(/\r?\n/)) {
      const l = raw.replace(/#.*$/, '').trim();
      const m = l.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
      if (!m) continue;
      const k = m[1].toLowerCase(), v = m[2].trim();
      if (k === 'user-agent') { if (!cur || inR) { cur = { a: [], r: [] }; groups.push(cur); inR = false; } cur.a.push(v.toLowerCase()); }
      else if ((k === 'disallow' || k === 'allow') && cur) { inR = true; cur.r.push([k, v]); }
    }
    const star = groups.filter((g) => g.a.includes('*'));
    const path0 = u.pathname || '/';
    for (const g of star) {
      const dis = g.r.filter(([k, v]) => k === 'disallow' && v && (v === '/' || v === '/*' || path0.startsWith(v.replace(/\*.*$/, ''))));
      const allow = g.r.some(([k, v]) => k === 'allow' && (v === '/' || v === '/$' || v === '/*' || (v.length > 1 && path0.startsWith(v))));
      if (dis.length && !allow) return `BLOCKED (${dis.map((d) => d[1]).join(' ')})`;
    }
    return 'allowed';
  } catch (e) {
    return `error ${String(e).slice(0, 60)}`;
  }
}

// in-page helpers (plain JS string so tsx does not transform it)
const HELPERS = `
window.__sel = (el) => { if (!el || !el.tagName) return null; const parts = []; let n = el, d = 0;
  while (n && n.tagName && d < 4) { let s = n.tagName.toLowerCase(); if (n.id) { s += '#' + n.id; parts.unshift(s); break; }
    const c = (typeof n.className === 'string' ? n.className : (n.getAttribute && n.getAttribute('class')) || '').trim().split(/\\s+/).filter(Boolean).slice(0, 2);
    if (c.length) s += '.' + c.join('.'); parts.unshift(s); n = n.parentElement; d++; }
  return parts.join(' > '); };
window.__box = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
  return { sel: __sel(el), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), pos: cs.position,
    tf: cs.transform === 'none' ? null : cs.transform, op: cs.opacity, bg: cs.backgroundColor, rad: cs.borderRadius, bf: cs.backdropFilter !== 'none' ? cs.backdropFilter : null,
    clip: cs.clipPath !== 'none' ? cs.clipPath : null, vis: cs.visibility, disp: cs.display, z: cs.zIndex }; };
window.__info = () => { const R = {}; const all = [...document.querySelectorAll('header, nav, [class*="nav" i], [class*="header" i], [class*="menu" i], [class*="burger" i]')];
  R.bars = all.filter((e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return (cs.position === 'fixed' || cs.position === 'sticky') && r.width > 40 && r.height > 10; }).slice(0, 10).map(__box);
  R.buttons = [...document.querySelectorAll('button, [role="button"], a, div[class*="burger" i], div[class*="menu" i]')].filter((e) => { const t = ((e.getAttribute('aria-label') || '') + ' ' + (e.textContent || '').trim().slice(0, 20) + ' ' + (typeof e.className === 'string' ? e.className : '')).toLowerCase(); const r = e.getBoundingClientRect(); return /menu|burger|hamburger|toggle|open nav|navigation/.test(t) && r.width > 8 && r.height > 8 && r.width < 400; }).slice(0, 8).map((e) => ({ ...__box(e), text: (e.textContent || '').trim().slice(0, 30), aria: e.getAttribute('aria-label'), exp: e.getAttribute('aria-expanded') }));
  R.navLinks = [...document.querySelectorAll('nav a, header a')].filter((a) => { const r = a.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.y < innerHeight; }).slice(0, 14).map((a) => ({ ...__box(a), text: (a.textContent || '').trim().slice(0, 30) }));
  R.canvases = [...document.querySelectorAll('canvas')].slice(0, 6).map(__box);
  R.videos = [...document.querySelectorAll('video')].slice(0, 6).map((v) => ({ ...__box(v), auto: v.autoplay, loop: v.loop, muted: v.muted, ct: Math.round(v.currentTime * 100) / 100 }));
  const h1 = document.querySelector('h1'); if (h1) { const cs = getComputedStyle(h1); R.h1 = { ...__box(h1), text: (h1.textContent || '').trim().slice(0, 80), font: cs.fontFamily.slice(0, 60), size: cs.fontSize, lh: cs.lineHeight, ls: cs.letterSpacing, wt: cs.fontWeight, fvs: cs.fontVariationSettings, color: cs.color, spans: h1.querySelectorAll('span, div').length }; }
  R.gl = (window.__rec && window.__rec.gl) || []; R.scrollY = scrollY; R.docH = document.documentElement.scrollHeight;
  R.libs = { gsap: window.gsap && window.gsap.version, ST: !!window.ScrollTrigger, lenis: !!(window.lenis || window.Lenis || document.documentElement.classList.contains('lenis')), three: window.__THREE__ || null, motion: !!window.__framer_importFromPackage };
  try { if (window.ScrollTrigger) R.st = window.ScrollTrigger.getAll().slice(0, 30).map((t) => ({ trig: __sel(t.trigger), start: Math.round(t.start), end: Math.round(t.end), pin: t.pin ? __sel(t.pin) : null, scrub: t.vars && t.vars.scrub, startV: typeof t.vars.start === 'string' ? t.vars.start : null, endV: typeof t.vars.end === 'string' ? t.vars.end : null })); } catch (e) {}
  return R; };
window.__anims = () => { const R = {}; try { R.css = document.getAnimations().slice(0, 60).map((a) => { const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {}; const el = a.effect && a.effect.target;
    return { el: el ? __sel(el) : null, type: a.constructor.name, prop: a.transitionProperty || a.animationName || null, dur: t.duration, delay: t.delay, ease: t.easing, state: a.playState, ct: a.currentTime != null ? Math.round(a.currentTime) : null }; }); } catch (e) { R.cssErr = String(e); }
  try { if (window.gsap) { const kids = window.gsap.globalTimeline.getChildren(true, true, false); R.gsapTotal = kids.length;
    R.gsap = kids.filter((t) => t.isActive() || (t.progress() > 0 && t.progress() < 1) || (window.gsap.ticker.time - t.startTime() < 3 && t.startTime() <= window.gsap.ticker.time + 2)).slice(0, 40).map((t) => { const v = t.vars || {}; const tg = t.targets ? t.targets() : [];
      const props = Object.keys(v).filter((k) => !/^(ease|duration|delay|stagger|onComplete|onUpdate|onStart|scrollTrigger|overwrite|immediateRender|callbackScope|data|id|paused|repeat|yoyo|lazy|inherit|parent|runBackwards|startAt)$/.test(k)).slice(0, 10);
      const pv = {}; for (const k of props) { const x = v[k]; pv[k] = typeof x === 'object' ? '[obj]' : String(x).slice(0, 60); }
      return { dur: t.duration(), delay: t.delay(), ease: typeof v.ease === 'string' ? v.ease : (v.ease ? 'fn:' + (v.ease.name || 'custom') : 'default'), stagger: typeof v.stagger === 'object' ? JSON.stringify(v.stagger).slice(0, 80) : v.stagger, n: tg.length, t0: tg[0] ? __sel(tg[0]) : null, props: pv, prog: Math.round(t.progress() * 100) / 100, st: !!v.scrollTrigger }; }); R.gsapDefaultsEase = window.gsap.defaults && window.gsap.defaults().ease; } } catch (e) { R.gsapErr = String(e).slice(0, 80); }
  return R; };
`;

async function run(page: Page, steps: any[], pre: string, log: any) {
  for (const s of steps) {
    try {
      if (s.do === 'wait') await sleep(s.ms);
      else if (s.do === 'shot') await page.screenshot({ path: path.join(OUT, `${pre}-${s.name}.jpg`), type: 'jpeg', quality: 55, timeout: 10000 });
      else if (s.do === 'film') {
        const t0 = Date.now();
        for (let i = 0; i < s.n; i++) {
          const ti = Date.now() - t0;
          await page.screenshot({ path: path.join(OUT, `${pre}-${s.name}-${String(i).padStart(2, '0')}-${ti}ms.jpg`), type: 'jpeg', quality: 50, timeout: 10000 });
          const wait = s.every - (Date.now() - t0 - ti);
          if (wait > 0) await sleep(wait);
        }
      } else if (s.do === 'wheel') {
        const n = s.steps || 1;
        for (let i = 0; i < n; i++) { await page.mouse.wheel(0, s.dy / n); await sleep(s.gap || 60); }
      } else if (s.do === 'scrollTo') await page.evaluate(`window.scrollTo(0, ${s.y})`);
      else if (s.do === 'mouse') await page.mouse.move(s.x, s.y, { steps: s.steps || 1 });
      else if (s.do === 'hover') await page.hover(s.sel, { timeout: 5000, force: true });
      else if (s.do === 'click') {
        if (s.x != null) await page.mouse.click(s.x, s.y);
        else await page.click(s.sel, { timeout: 5000, force: true });
      } else if (s.do === 'clickMenu') {
        const r: any = await page.evaluate(`(() => { const c = [...document.querySelectorAll('button, [role="button"], a, div, span')].filter((e) => { const t = ((e.getAttribute('aria-label') || '') + ' ' + (e.children.length < 6 ? (e.textContent || '').trim().slice(0, 12) : '') + ' ' + (typeof e.className === 'string' ? e.className : '')).toLowerCase(); const r = e.getBoundingClientRect(); return /(^|[^a-z])menu([^a-z]|$)|burger|hamburger|nav-ham|open navigation|nav-toggle|menu-toggle|menu-btn|menu-button|open menu/.test(t) && r.width > 10 && r.height > 10 && r.width < 300 && r.y < 200 && r.y >= 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none'; });
          const e = c.find((x) => x.tagName === 'BUTTON') || c[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { sel: __sel(e), x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
        log[`${pre}-menuBtn-${s.name || ''}`] = r;
        if (r) { if (pre === 'm') await page.touchscreen.tap(r.x, r.y); else { await page.mouse.move(r.x, r.y, { steps: 4 }); await page.mouse.down(); await page.mouse.up(); } }
      } else if (s.do === 'key') await page.keyboard.press(s.key);
      else if (s.do === 'info') log[`${pre}-${s.name}`] = await page.evaluate('window.__info()');
      else if (s.do === 'anims') log[`${pre}-anim-${s.name}`] = await page.evaluate('window.__anims()');
      else if (s.do === 'eval') log[`${pre}-${s.name}`] = await page.evaluate(s.js);
    } catch (e) {
      log[`${pre}-err-${s.do}-${s.name || s.sel || ''}`] = String(e).split('\n')[0].slice(0, 160);
    }
  }
}

async function main() {
  const log: any = { ref: spec.ref, url: spec.url, date: new Date().toISOString() };
  log.robots = await robots(spec.url);
  console.log(`[${spec.ref}] robots: ${log.robots}`);
  if (log.robots.startsWith('BLOCKED')) { fs.writeFileSync(path.join(OUT, 'probe.json'), JSON.stringify(log, null, 1)); return; }
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  try {
    for (const [pre, vp, steps] of [['d', { width: 1440, height: 900 }, spec.desktop], ['m', { width: 390, height: 844 }, spec.mobile]] as const) {
      if (!steps || !steps.length) continue;
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: pre === 'm', hasTouch: pre === 'm', reducedMotion: 'no-preference',
        userAgent: pre === 'm' ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' : undefined });
      await ctx.addInitScript({ content: INIT });
      await ctx.addInitScript({ content: HELPERS });
      const page = await ctx.newPage();
      const kill = setTimeout(() => ctx.close().catch(() => {}), spec.timeoutMs || 120_000);
      try {
        const t0 = Date.now();
        const resp = await page.goto(spec.url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
        log[`${pre}-status`] = resp ? resp.status() : null;
        log[`${pre}-dcl`] = Date.now() - t0;
        await run(page, steps, pre, log);
      } catch (e) {
        log[`${pre}-fatal`] = String(e).split('\n')[0].slice(0, 200);
      }
      clearTimeout(kill);
      await ctx.close().catch(() => {});
      await sleep(2500);
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(OUT, 'probe.json'), JSON.stringify(log, null, 1));
  console.log(`[${spec.ref}] done: ${Object.keys(log).filter((k) => k.includes('err') || k.includes('fatal')).join(', ') || 'no errors'}`);
}
main().catch((e) => { console.error('fatal', String(e).slice(0, 200)); process.exit(1); });
