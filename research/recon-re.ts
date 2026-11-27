// R-E recon (research tooling only; never shipped). One homepage load at 1440x900 to find the selectors
// and scroll positions of effects before tracing. Records ScrollTriggers (if GSAP is global), candidate
// effect elements by class/attribute, fonts, colors, and a low-res screenshot strip. No crawling.
// Usage: npx tsx recon-re.ts --id=<REF-ID or slug> --url=https://… [--shots=12] [--mobile]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const arg = (k: string, d = '') => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const id = arg('id');
const url = arg('url');
const nShots = Number(arg('shots', '12'));
const mobile = process.argv.includes('--mobile');
const outDir = path.join(HERE, 'showcase', id, 'recon');
fs.mkdirSync(outDir, { recursive: true });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const PROBE = `(() => {
  const sel = (el) => { if (!el || !el.tagName) return null; let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; const c = (typeof el.className === 'string' ? el.className : (el.className && el.className.baseVal) || '').trim().split(/\\s+/).filter(Boolean).slice(0, 3); if (c.length) s += '.' + c.join('.'); return s; };
  const out = { gsap: null, st: [], lenis: null, barba: !!window.barba, taxi: !!window.taxi, swup: !!window.swup, cands: [], fonts: [], colors: {}, canvases: [], docH: document.documentElement.scrollHeight, attrs: {} };
  try {
    const g = window.gsap;
    if (g) {
      out.gsap = g.version;
      const ST = window.ScrollTrigger || (g.core && g.core.globals && g.core.globals().ScrollTrigger);
      if (ST && ST.getAll) out.st = ST.getAll().slice(0, 60).map((t) => ({ trig: sel(t.trigger), start: Math.round(t.start), end: Math.round(t.end), pin: t.pin ? sel(t.pin) : null, scrub: t.vars && t.vars.scrub, startV: t.vars && String(t.vars.start || ''), endV: t.vars && String(t.vars.end || ''), anim: t.animation ? { dur: t.animation.duration && t.animation.duration(), ease: t.animation.vars && String(t.animation.vars.ease || ''), keys: t.animation.vars ? Object.keys(t.animation.vars).slice(0, 12) : [] } : null }));
    }
  } catch (e) { out.gsapErr = String(e).slice(0, 80); }
  try { const l = window.lenis || window.__lenis || (window.app && window.app.lenis); if (l && l.options) out.lenis = { lerp: l.options.lerp, duration: l.options.duration, wheelMultiplier: l.options.wheelMultiplier, smoothWheel: l.options.smoothWheel }; } catch (e) {}
  out.htmlClass = document.documentElement.className.slice(0, 160);
  out.bodyClass = document.body.className.slice(0, 160);
  const re = /(preload|loader|loading|intro|marquee|ticker|footer|cursor|trail|stack|card|horizontal|h-scroll|pin|sticky|magnet|btn|button|reveal|split|char|word|line|transition|curtain|overlay|wipe|gallery|slider|zoom|mask|clip|canvas|webgl|gl-|distort)/i;
  const seen = new Set();
  for (const el of document.querySelectorAll('body *')) {
    if (out.cands.length > 220) break;
    const c = typeof el.className === 'string' ? el.className : '';
    const da = Array.from(el.attributes).filter((a) => a.name.startsWith('data-')).map((a) => a.name + (a.value && a.value.length < 30 ? '=' + a.value : '')).slice(0, 4);
    for (const a of da) out.attrs[a] = (out.attrs[a] || 0) + 1;
    if (!re.test(c) && !da.some((a) => re.test(a))) continue;
    const s = sel(el);
    if (seen.has(s)) continue;
    seen.add(s);
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    out.cands.push({ s, da: da.join(' '), y: Math.round(r.top + scrollY), h: Math.round(r.height), w: Math.round(r.width), pos: cs.position, ov: cs.overflow, cp: cs.clipPath !== 'none' ? cs.clipPath.slice(0, 60) : undefined, tf: cs.transform !== 'none' ? cs.transform.slice(0, 60) : undefined });
  }
  for (const el of document.querySelectorAll('canvas')) { const r = el.getBoundingClientRect(); out.canvases.push({ s: sel(el), w: Math.round(r.width), h: Math.round(r.height), pos: getComputedStyle(el).position, y: Math.round(r.top + scrollY) }); }
  const ff = {};
  for (const el of document.querySelectorAll('h1,h2,h3,p,a,button,span,li')) { const f = getComputedStyle(el).fontFamily; ff[f] = (ff[f] || 0) + 1; }
  out.fonts = Object.entries(ff).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const toHex = (c) => { const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(',').map((x) => parseFloat(x)); if (p.length > 3 && p[3] === 0) return null; return '#' + p.slice(0, 3).map((x) => Math.round(x).toString(16).padStart(2, '0')).join(''); };
  const bg = {}, fg = {};
  for (const el of document.querySelectorAll('body, body *')) { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); const a = r.width * r.height; const b = toHex(cs.backgroundColor); if (b && a > 2000) bg[b] = (bg[b] || 0) + a; if (el.childNodes.length && el.textContent.trim()) { const f = toHex(cs.color); if (f) fg[f] = (fg[f] || 0) + 1; } }
  out.colors.bg = Object.entries(bg).sort((a, b) => b[1] - a[1]).slice(0, 6).map((x) => x[0]);
  out.colors.fg = Object.entries(fg).sort((a, b) => b[1] - a[1]).slice(0, 6).map((x) => x[0]);
  out.attrs = Object.entries(out.attrs).sort((a, b) => b[1] - a[1]).slice(0, 40);
  return out;
})()`;

async function sheet(dir: string, prefix: string, out: string) {
  const files = fs.readdirSync(dir).filter((f) => f.startsWith(prefix) && f.endsWith('.jpg')).sort();
  if (!files.length) return;
  const W = 360;
  const imgs = await Promise.all(files.map((f) => sharp(path.join(dir, f)).resize(W).toBuffer()));
  const H = (await sharp(imgs[0]).metadata()).height || 225;
  const cols = 4;
  const rows = Math.ceil(imgs.length / cols);
  await sharp({ create: { width: W * cols, height: H * rows, channels: 3, background: '#777' } })
    .composite(imgs.map((b, i) => ({ input: b, left: (i % cols) * W, top: Math.floor(i / cols) * H })))
    .jpeg({ quality: 70 })
    .toFile(out);
}

(async () => {
  const browser = await chromium.launch();
  const ctx = mobile
    ? await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
    : await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch((e) => console.log('goto', String(e).slice(0, 80)));
  // load sequence: shots at fixed times from DOMContentLoaded
  for (const t of [150, 500, 900, 1400, 2000, 2800, 3800, 5000]) {
    const wait = t - (Date.now() - t0);
    if (wait > 0) await sleep(wait);
    await page.screenshot({ path: path.join(outDir, `${mobile ? 'm' : 'd'}-load-${String(t).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 55 }).catch(() => {});
  }
  await sleep(1500);
  const click = arg('click');
  if (click) {
    await page.locator(click).first().click({ timeout: 8000 }).catch((e) => console.log('click', String(e).slice(0, 80)));
    await sleep(2500);
  }
  if (process.argv.includes('--mouse')) {
    // a slow loop across the viewport, screenshots every 250 ms (cursor / trail / hover follower check)
    const W = mobile ? 390 : 1440, Hh = mobile ? 844 : 900;
    const pts: [number, number][] = [[0.2, 0.3], [0.5, 0.25], [0.8, 0.35], [0.7, 0.7], [0.4, 0.75], [0.15, 0.6], [0.35, 0.45], [0.65, 0.5]];
    let k = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i]!, [x1, y1] = pts[i + 1]!;
      for (let s = 1; s <= 10; s++) {
        await page.mouse.move(W * (x0 + ((x1 - x0) * s) / 10), Hh * (y0 + ((y1 - y0) * s) / 10));
        await sleep(25);
      }
      if (i % 2 === 1) await page.screenshot({ path: path.join(outDir, `${mobile ? 'm' : 'd'}-mouse-${String(k++).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 55 }).catch(() => {});
    }
    await sleep(400);
    await page.screenshot({ path: path.join(outDir, `${mobile ? 'm' : 'd'}-mouse-${String(k++).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 55 }).catch(() => {});
    await sleep(1200);
    await page.screenshot({ path: path.join(outDir, `${mobile ? 'm' : 'd'}-mouse-${String(k++).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 55 }).catch(() => {});
  }
  const info: any = await page.evaluate(PROBE).catch((e) => ({ err: String(e).slice(0, 120) }));
  const vh = mobile ? 844 : 900;
  const docH = info.docH || vh;
  const virtual = docH <= vh + 10; // transform-based smooth scroll (Locomotive etc.): wheel blindly
  const steps = virtual || arg('to') ? nShots : Math.min(nShots, Math.max(1, Math.ceil(docH / vh)));
  const from = Number(arg('from', '0')), to = Number(arg('to', '0'));
  const stepPx = to > from ? (to - from) / Math.max(1, steps - 1) : virtual ? vh * 0.9 : (docH - vh) / Math.max(1, steps - 1);
  if (from > 0) { await page.evaluate(`(window.lenis && window.lenis.scrollTo) ? window.lenis.scrollTo(${from}, { immediate: true }) : window.scrollTo(0, ${from})`).catch(() => {}); await sleep(300); await page.mouse.wheel(0, 1); await sleep(1500); }
  await page.mouse.move(mobile ? 195 : 720, mobile ? 400 : 450);
  let y = from;
  for (let i = 0; i < steps; i++) {
    const target = Math.round(from + i * stepPx);
    const dy = target - y;
    for (let k = 0; k < 6; k++) { await page.mouse.wheel(0, dy / 6); await sleep(60); }
    y = target;
    await sleep(900);
    const sy = await page
      .evaluate(`Math.round(scrollY) || Math.round(-(new DOMMatrix(getComputedStyle(document.querySelector('[data-scroll-container]') || document.body).transform).m42))`)
      .catch(() => -1);
    await page.screenshot({ path: path.join(outDir, `${mobile ? 'm' : 'd'}-scroll-${String(i).padStart(2, '0')}-y${sy}.jpg`), type: 'jpeg', quality: 55 }).catch(() => {});
  }
  const info2: any = await page.evaluate(PROBE).catch(() => null);
  if (info2) { info.docH2 = info2.docH; info.st2 = info2.st?.length; }
  fs.writeFileSync(path.join(outDir, `${mobile ? 'm' : 'd'}-probe.json`), JSON.stringify(info, null, 1));
  const pfx = mobile ? 'm' : 'd';
  await sheet(outDir, `${pfx}-load`, path.join(outDir, '..', `${pfx}-sheet-load.jpg`));
  await sheet(outDir, `${pfx}-scroll`, path.join(outDir, '..', `${pfx}-sheet-scroll.jpg`));
  await sheet(outDir, `${pfx}-mouse`, path.join(outDir, '..', `${pfx}-sheet-mouse.jpg`));
  console.log(JSON.stringify({ id, gsap: info.gsap, st: info.st?.length, lenis: info.lenis, barba: info.barba, docH, canvases: info.canvases?.length, fonts: info.fonts?.slice(0, 3), colors: info.colors }));
  await browser.close();
})();
