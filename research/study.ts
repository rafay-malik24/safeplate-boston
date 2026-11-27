// Design research study script (research tooling only; never shipped, never a workspace).
// Usage: npx tsx study.ts [--only=slug1,slug2]
// One homepage visit per site (a desktop context load + a mobile context load, no retries, no crawling),
// sequential, 2 s apart. robots.txt is checked first. Output: raw/<slug>.json + screenshots/<slug>-*.jpg
import { chromium, type BrowserContext, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RAW = path.join(HERE, 'raw');
const SHOTS = path.join(HERE, 'screenshots');
fs.mkdirSync(RAW, { recursive: true });
fs.mkdirSync(SHOTS, { recursive: true });

const INIT = fs.readFileSync(path.join(HERE, 'init.js'), 'utf8');
const INPAGE = fs.readFileSync(path.join(HERE, 'inpage.js'), 'utf8');

type Site = { name: string; url: string; award: string; year: number; category: string; reserve?: boolean };
// --sites=<file> (relative to research/ or absolute) reads another site list; default stays sites.json.
const SITES_ARG = (process.argv.find((a) => a.startsWith('--sites=')) || '').replace('--sites=', '');
const SITES_FILE = SITES_ARG ? path.resolve(HERE, SITES_ARG) : path.join(HERE, 'sites.json');
const sites: Site[] = JSON.parse(fs.readFileSync(SITES_FILE, 'utf8'));
const TARGET = 20;
const DESKTOP_TIMEOUT = 45_000;
const MOBILE_TIMEOUT = 25_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- webappalyzer-js core (rules engine only; its puppeteer driver is NOT used) ----------
let wapReady = false;
let Wap: any = null;
let wapJsTechs: { name: string; chains: string[] }[] = [];
let wapDomTechs: { name: string; selectors: any[] }[] = [];
let wapAll: any[] = [];
let wapNote = '';
try {
  const req = createRequire(import.meta.url);
  const pkg = path.dirname(req.resolve('webappalyzer-js/package.json'));
  Wap = req(path.join(pkg, 'wappalyzer.js'));
  let techs: Record<string, unknown> = {};
  for (let i = 0; i < 27; i++) {
    const ch = i ? String.fromCharCode(i + 96) : '_';
    Object.assign(techs, JSON.parse(fs.readFileSync(path.join(pkg, 'technologies', `${ch}.json`), 'utf8')));
  }
  Wap.setTechnologies(techs);
  Wap.setCategories(JSON.parse(fs.readFileSync(path.join(pkg, 'categories.json'), 'utf8')));
  wapAll = Wap.technologies;
  wapJsTechs = wapAll.filter((t) => t.js && Object.keys(t.js).length).map((t) => ({ name: t.name, chains: Object.keys(t.js) }));
  wapDomTechs = wapAll
    .filter((t) => t.dom && t.dom.constructor === Object)
    .map((t) => ({
      name: t.name,
      selectors: Object.keys(t.dom).flatMap((selector) =>
        (t.dom[selector] as any[]).map((d) => ({
          selector,
          exists: !!d.exists,
          text: !!d.text,
          props: Object.keys(d.properties || {}),
          attrs: Object.keys(d.attributes || {}),
        })),
      ),
    }));
  wapReady = true;
} catch (e) {
  wapNote = `webappalyzer-js unavailable: ${String(e).slice(0, 80)}`;
}

function runWapp(data: any, url: string, headers: Record<string, string>, cookies: any[], js: any[], dom: any[]): string[] {
  if (!wapReady) return [];
  const hdr: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(headers)) hdr[k.toLowerCase()] = [String(v)];
  const ck: Record<string, string[]> = {};
  for (const c of cookies) ck[String(c.name).toLowerCase()] = [String(c.value)];
  const dets: any[] = [];
  dets.push(
    ...Wap.analyze({
      url,
      html: data.html,
      text: data.text,
      scripts: data.scripts,
      scriptSrc: data.scriptSrc,
      meta: data.meta,
      headers: hdr,
      cookies: ck,
    }),
  );
  for (const j of js) {
    const t = wapAll.find((x) => x.name === j.name);
    if (t) dets.push(...Wap.analyzeManyToMany(t, 'js', { [j.chain]: [j.value] }));
  }
  for (const d of dom) {
    const t = wapAll.find((x) => x.name === d.name);
    if (!t) continue;
    if (d.exists !== undefined) dets.push(...Wap.analyzeManyToMany(t, 'dom.exists', { [d.selector]: [''] }));
    else if (d.text !== undefined) dets.push(...Wap.analyzeManyToMany(t, 'dom.text', { [d.selector]: [d.text] }));
    else if (d.property !== undefined) dets.push(...Wap.analyzeManyToMany(t, `dom.properties.${d.property}`, { [d.selector]: [d.value] }));
    else if (d.attribute !== undefined) dets.push(...Wap.analyzeManyToMany(t, `dom.attributes.${d.attribute}`, { [d.selector]: [d.value] }));
  }
  const resolved = Wap.resolve(dets.filter(Boolean).flat());
  return resolved
    .filter((r: any) => r.confidence >= 50)
    .map((r: any) => `${r.name}${r.version ? ' ' + r.version : ''}`)
    .slice(0, 40);
}

// ---------- robots.txt ----------
async function robotsCheck(url: string): Promise<{ status: 'allowed' | 'blocked' | 'none' | 'error'; note?: string }> {
  try {
    const u = new URL(url);
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 8000);
    const res = await fetch(`${u.origin}/robots.txt`, { signal: ctl.signal, redirect: 'follow', headers: { 'user-agent': 'SafePlateResearch/1.0 (student design study)' } });
    clearTimeout(t);
    if (res.status === 404 || res.status === 410) return { status: 'none' };
    if (!res.ok) return { status: 'none', note: `robots ${res.status}` };
    const ct = res.headers.get('content-type') || '';
    const txt = (await res.text()).slice(0, 100_000);
    if (/html/i.test(ct) && /<html|<!doctype/i.test(txt.slice(0, 500))) return { status: 'none', note: 'robots returned html' };
    // parse groups
    const lines = txt.split(/\r?\n/).map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean);
    let agents: string[] = [];
    let inRules = false;
    const groups: { agents: string[]; rules: [string, string][] }[] = [];
    let cur: { agents: string[]; rules: [string, string][] } | null = null;
    for (const l of lines) {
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
      } else if (k === 'disallow' || k === 'allow') {
        inRules = true;
        if (cur) cur.rules.push([k, v]);
      }
    }
    void agents;
    const pick = (name: string) => groups.filter((g) => g.agents.includes(name));
    let g = pick('safeplateresearch');
    if (!g.length) g = pick('*');
    for (const grp of g) {
      const dis = grp.rules.some(([k, v]) => k === 'disallow' && (v === '/' || v === '/*'));
      const allowRoot = grp.rules.some(([k, v]) => k === 'allow' && (v === '/' || v === '/$' || v === '/*'));
      if (dis && !allowRoot) return { status: 'blocked', note: 'Disallow: / for *' };
    }
    return { status: 'allowed' };
  } catch (e) {
    return { status: 'error', note: String(e).slice(0, 60) };
  }
}

// ---------- helpers ----------
async function ev<T = any>(page: Page, expr: string, fallback: T | null = null): Promise<T | null> {
  try {
    return (await page.evaluate(expr)) as T;
  } catch {
    return fallback;
  }
}

function mergeCounts(a: Record<string, number>, b: Record<string, number> | undefined) {
  if (!b) return a;
  for (const [k, v] of Object.entries(b)) a[k] = (a[k] || 0) + v;
  return a;
}
const top = (m: Record<string, number>, n: number): [string, number][] =>
  Object.entries(m)
    .sort((x, y) => y[1] - x[1])
    .slice(0, n);

async function jpeg(page: Page, file: string) {
  try {
    await page.screenshot({ path: path.join(SHOTS, file), type: 'jpeg', quality: 60, fullPage: false, timeout: 8000 });
    return true;
  } catch {
    return false;
  }
}

function bytes(o: unknown) {
  return Buffer.byteLength(JSON.stringify(o));
}

// ---------- one site ----------
async function studySite(site: Site, slug: string): Promise<any> {
  const out: any = { name: site.name, url: site.url, award: site.award, year: site.year, category: site.category, captured: new Date().toISOString().slice(0, 10), shots: [] };
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  let ctx: BrowserContext | null = null;
  let timer: NodeJS.Timeout | null = null;
  try {
    // ---------------- desktop ----------------
    ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 0.7, reducedMotion: 'no-preference' });
    await ctx.addInitScript({ content: INIT });
    const page = await ctx.newPage();
    timer = setTimeout(() => ctx && ctx.close().catch(() => {}), DESKTOP_TIMEOUT);
    const resp = await page.goto(site.url, { waitUntil: 'domcontentloaded', timeout: 20_000 });
    out.status = resp ? resp.status() : null;
    out.finalUrl = page.url().slice(0, 100);
    if (resp && resp.status() >= 400) throw new Error(`HTTP ${resp.status()}`);
    await page.waitForLoadState('load', { timeout: 8000 }).catch(() => {});
    await sleep(4000);
    await page.evaluate(INPAGE);

    // stack
    const checks = await ev<any>(page, 'window.__study.stackChecks()', {});
    const wdata = await ev<any>(page, 'window.__study.collectForWapp()', null);
    const headers = resp ? await resp.allHeaders().catch(() => ({})) : {};
    const cookies = await ctx.cookies().catch(() => []);
    let wapp: string[] = [];
    if (wdata && wapReady) {
      let js: any[] = [];
      let dom: any[] = [];
      try {
        js = (await page.evaluate(`window.__study.wappJs(${JSON.stringify(wapJsTechs)})`)) as any[];
      } catch {}
      try {
        dom = (await page.evaluate(`window.__study.wappDom(${JSON.stringify(wapDomTechs)})`)) as any[];
      } catch {}
      try {
        wapp = runWapp(wdata, page.url(), headers as any, cookies, js, dom);
      } catch (e) {
        out.wappErr = String(e).slice(0, 80);
      }
    }
    out.stack = { wapp, checks };
    out.server = [headers['server'], headers['x-powered-by'], headers['x-vercel-id'] ? 'vercel' : undefined, headers['cf-ray'] ? 'cloudflare' : undefined].filter(Boolean).join(' ').slice(0, 60) || null;

    // measurements @1440
    const m = await ev<any>(page, 'window.__study.measure(false)', null);
    out.desktop = m;
    const a1 = await ev<any>(page, 'window.__study.anims()', null);
    const gs = await ev<any>(page, 'window.__study.gsapInfo()', null);
    const ls = await ev<any>(page, 'window.__study.lenisInfo()', null);
    if (gs) out.gsap = gs;
    if (ls && (ls.cls || ls.instance)) out.lenis = ls;
    if (await jpeg(page, `${slug}-desktop-hero.jpg`)) out.shots.push('desktop-hero');

    // custom cursor test (before scrolling)
    const fixedN = (await ev<number>(page, 'window.__study.fixedSmall()', 0)) || 0;
    const before = await ev<any[]>(page, 'window.__study.fixedPositions()', []);
    await page.mouse.move(220, 220);
    await sleep(100);
    await page.mouse.move(980, 560, { steps: 14 });
    await sleep(700);
    const after = await ev<any[]>(page, 'window.__study.fixedPositions()', []);
    let followers = 0;
    if (before && after) {
      for (let i = 0; i < Math.min(before.length, after.length); i++) {
        const dx = after[i][0] - before[i][0];
        const dy = after[i][1] - before[i][1];
        if (Math.hypot(dx, dy) > 120 && Math.abs(after[i][0] - 980) < 140 && Math.abs(after[i][1] - 560) < 140) followers++;
        else if (after[i][2] !== before[i][2] && Math.hypot(dx, dy) < 2) {
          // transform-driven follower: compare transform translate
          const t0 = String(before[i][2]).match(/matrix\([^)]*?, ([-\d.]+), ([-\d.]+)\)/);
          const t1 = String(after[i][2]).match(/matrix\([^)]*?, ([-\d.]+), ([-\d.]+)\)/);
          if (t0 && t1 && Math.hypot(+t1[1] - +t0[1], +t1[2] - +t0[2]) > 120) followers++;
        }
      }
    }
    const cur = await ev<any>(page, 'window.__study.cursorNone()', {});

    // scroll tests
    const nSnap = await ev<number>(page, 'window.__study.snapInit()', 0);
    await sleep(1500);
    const idleChanged = await ev<number>(page, 'window.__study.snapCompare()', 0);
    const si0 = await ev<any>(page, 'window.__study.scrollInfo()', {});
    await page.mouse.move(900, 520);
    await page.mouse.wheel(0, 1350);
    const ys: number[] = [];
    for (const w of [50, 100, 150, 200, 300]) {
      await sleep(w);
      const s = await ev<any>(page, 'window.scrollY', 0);
      ys.push(Math.round(s || 0));
    }
    let scrolledVia = 'wheel';
    await sleep(700);
    let y = (await ev<number>(page, 'window.scrollY', 0)) || 0;
    if (y < 100 && (si0?.max || 0) > 400) {
      await page.evaluate('window.scrollTo(0, 1350)').catch(() => {});
      scrolledVia = 'scrollTo (wheel did not scroll)';
      await sleep(1500);
      y = (await ev<number>(page, 'window.scrollY', 0)) || 0;
    }
    const scrollChanged = await ev<number>(page, 'window.__study.snapCompare()', 0);
    if (await jpeg(page, `${slug}-desktop-scroll.jpg`)) out.shots.push('desktop-scroll');
    const a2 = await ev<any>(page, 'window.__study.anims()', null);
    const gs2 = await ev<any>(page, 'window.__study.gsapInfo()', null);
    if (gs2 && !gs) out.gsap = gs2;
    else if (gs2 && out.gsap) {
      out.gsap.tweens2 = gs2.tweens;
      out.gsap.dur2 = gs2.dur;
      out.gsap.ease2 = gs2.ease;
      out.gsap.stagger2 = gs2.stagger;
      out.gsap.scrollTriggers = gs2.scrollTriggers ?? out.gsap.scrollTriggers;
      out.gsap.scrub = gs2.scrub ?? out.gsap.scrub;
      out.gsap.pin = gs2.pin ?? out.gsap.pin;
    }

    // durations / easings (computed + getAnimations + recorded animate())
    const rec = await ev<any>(page, 'window.__rec', {});
    const dur: Record<string, number> = {};
    const ease: Record<string, number> = {};
    for (const a of [a1, a2]) {
      if (!a) continue;
      mergeCounts(dur, a.dur);
      mergeCounts(ease, a.ease);
    }
    const waapi = { dur: {} as Record<string, number>, ease: {} as Record<string, number> };
    for (const r of (rec && rec.anim) || []) {
      if (r[0]) waapi.dur[Math.round(r[0])] = (waapi.dur[Math.round(r[0])] || 0) + 1;
      if (r[1]) waapi.ease[r[1]] = (waapi.ease[r[1]] || 0) + 1;
    }
    out.motion = {
      durMs: top(dur, 5),
      easing: top(ease, 5),
      waapiCalls: ((rec && rec.anim) || []).length,
      waapiDur: top(waapi.dur, 4),
      waapiEase: top(waapi.ease, 4),
      elsWithTransition: a1?.withTransition,
      elsWithCssAnim: a1?.withAnimation,
    };

    // behaviors
    const css = await ev<any>(page, 'window.__study.cssFlags()', {});
    const vids = await ev<any>(page, 'window.__study.videos()', {});
    const chk = checks || {};
    const has = (n: string) => !!chk[n];
    const sc: any = { evidence: [] };
    if (has('Lenis')) sc.evidence.push(`Lenis ${chk['Lenis'][0]} (${chk['Lenis'][1]})`);
    if (has('Locomotive Scroll')) sc.evidence.push(`Locomotive ${chk['Locomotive Scroll'][0]}`);
    if (has('ScrollSmoother')) sc.evidence.push('GSAP ScrollSmoother');
    if (out.lenis && out.lenis.cls && !has('Lenis')) sc.evidence.push('html.lenis class');
    const distinct = new Set(ys.filter((v) => v > 0 && v < y));
    const eased = ys.length >= 3 && y >= 400 && distinct.size >= 2;
    if (eased) sc.evidence.push(`eased scrollY samples ${ys.join('>')}`);
    const hijackLib = sc.evidence.some((e: string) => /Lenis|Locomotive|ScrollSmoother/.test(e));
    sc.value = hijackLib ? true : (si0?.max || 0) < 50 ? 'unknown' : eased ? 'likely' : false;
    const stScrub = out.gsap && out.gsap.scrub ? out.gsap.scrub : 0;
    const scrollLinked: any = { snapElements: nSnap, idleChanged, afterScrollChanged: scrollChanged, scrub: stScrub, scrollTriggers: out.gsap?.scrollTriggers ?? 0, cssTimelineEls: a1?.timelineEls || 0, cssTimelineRule: !!css?.animationTimelineRule };
    scrollLinked.value = stScrub > 0 || scrollLinked.cssTimelineEls > 0 || (scrollChanged || 0) - (idleChanged || 0) >= 3 ? true : (si0?.max || 0) < 50 ? 'unknown' : false;
    const cursorTrue = followers > 0 || (cur?.cursorNoneEls || 0) >= 3;
    const pt: any = { evidence: [] };
    for (const n of ['Barba.js', 'Swup']) if (has(n)) pt.evidence.push(`${n} ${chk[n][0]}`);
    if (rec?.vt > 0) pt.evidence.push(`startViewTransition called ${rec.vt}x`);
    if (css?.viewTransitionRule) pt.evidence.push('view-transition CSS found');
    pt.value = pt.evidence.length ? true : 'unknown';
    const glCount = (rec?.gl || []).length;
    const rmMq = ((rec && rec.mq) || []).filter((q: string) => /prefers-reduced-motion/.test(q));
    const rm: any = { cssRules: css?.reducedMotionRules || 0, matchMedia: rmMq.length, inaccessibleSheets: css?.inaccessibleSheets || 0 };
    rm.value = rm.cssRules > 0 || rm.matchMedia > 0 ? true : rm.inaccessibleSheets > 0 ? 'unknown' : false;
    out.behavior = {
      smoothScroll: sc,
      scrollLinked,
      customCursor: { value: cursorTrue ? true : (cur?.cursorClassEl ? 'unknown' : false), followers, fixedSmall: fixedN, cursorNoneEls: cur?.cursorNoneEls || 0, mousemoveListeners: rec?.ev?.mousemove, pointermoveListeners: rec?.ev?.pointermove },
      pageTransitions: pt,
      webgl: { value: glCount > 0 || (chk['Three.js'] ? true : false), contexts: glCount, canvases: chk._canvasCount, lib: chk['Three.js'] ? 'Three.js' : chk['OGL'] ? 'OGL' : chk['PixiJS'] ? 'PixiJS' : null },
      autoplayVideo: { value: (vids?.autoplayAttr || 0) > 0 || (vids?.playing || 0) > 0 ? true : (vids?.count || 0) === 0 ? false : 'unknown', ...vids },
      reducedMotion: rm,
      wheelListeners: { total: rec?.ev?.wheel, nonPassive: rec?.ev?.wheelNonPassive },
      scrollMax: si0?.max,
      scrolledVia,
    };
    delete chk._canvasCount;
    clearTimeout(timer);
    timer = null;
    await ctx.close().catch(() => {});
    ctx = null;

    // ---------------- mobile ----------------
    ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await ctx.addInitScript({ content: INIT });
    const mp = await ctx.newPage();
    timer = setTimeout(() => ctx && ctx.close().catch(() => {}), MOBILE_TIMEOUT);
    await mp.goto(site.url, { waitUntil: 'domcontentloaded', timeout: 15_000 });
    await mp.waitForLoadState('load', { timeout: 6000 }).catch(() => {});
    await sleep(3000);
    await mp.evaluate(INPAGE);
    out.mobile = await ev<any>(mp, 'window.__study.measure(true)', null);
    if (out.mobile) {
      const si = await ev<any>(mp, 'window.__study.scrollInfo()', {});
      out.mobile.hScroll = out.mobile.docWidth > 392;
      out.mobile.scrollMax = si?.max;
    }
    if (await jpeg(mp, `${slug}-mobile-hero.jpg`)) out.shots.push('mobile-hero');
  } catch (e) {
    out.error = String(e).slice(0, 160);
  } finally {
    if (timer) clearTimeout(timer);
    if (ctx) await ctx.close().catch(() => {});
    await browser.close().catch(() => {});
  }
  // compact: drop null/undefined, keep under ~6 KB
  const trim = (o: any): any => JSON.parse(JSON.stringify(o, (_k, v) => (v === null || v === undefined || (Array.isArray(v) && v.length === 0) ? undefined : v)));
  let res = trim(out);
  if (bytes(res) > 6000 && res.stack?.wapp) {
    res.stack.wapp = res.stack.wapp.slice(0, 20);
    res = trim(res);
  }
  if (bytes(res) > 6000 && res.motion) {
    delete res.motion.waapiEase;
    delete res.motion.waapiDur;
  }
  return res;
}

// ---------- main ----------
async function main() {
  const testUrl = (process.argv.find((a) => a.startsWith('--test=')) || '').replace('--test=', '');
  if (testUrl) {
    const r = await studySite({ name: '_test', url: testUrl, award: 'test', year: 2026, category: 'test' }, '_test');
    fs.writeFileSync(path.join(RAW, '_test.json'), JSON.stringify(r));
    console.log(`test: ${(bytes(r) / 1024).toFixed(1)}KB error=${r.error || 'none'} shots=${(r.shots || []).length}`);
    return;
  }
  const only = (process.argv.find((a) => a.startsWith('--only=')) || '').replace('--only=', '').split(',').filter(Boolean);
  const primaries = sites.filter((s) => !s.reserve);
  const reserves = sites.filter((s) => s.reserve);
  const queue = only.length ? [...sites] : [...primaries];
  const results: { slug: string; name: string; ok: boolean; reason?: string }[] = [];
  const replaced: { name: string; reason: string; by?: string }[] = [];
  let okCount = 0;
  console.log(`study start: ${primaries.length} primaries, ${reserves.length} reserves, webappalyzer-js core: ${wapReady ? 'loaded' : 'NOT loaded (' + wapNote + ')'}`);
  while (queue.length) {
    const site = queue.shift()!;
    const slug = slugify(site.name);
    if (only.length && !only.includes(slug)) continue;
    if (okCount >= TARGET && !only.length) break;
    const t0 = Date.now();
    const rb = await robotsCheck(site.url);
    if (rb.status === 'blocked') {
      console.log(`[skip] ${site.name}: robots.txt disallows / (${rb.note})`);
      results.push({ slug, name: site.name, ok: false, reason: 'robots.txt disallow' });
      const nx = reserves.shift();
      replaced.push({ name: site.name, reason: 'robots.txt disallows /', by: nx?.name });
      if (nx) queue.push(nx);
      await sleep(2000);
      continue;
    }
    const r = await studySite(site, slug);
    r.robots = rb.status + (rb.note ? ` (${rb.note})` : '');
    // a near-empty DOM means the site refused the headless browser ("browser not supported", bot wall, empty shell)
    const ok = !!r.desktop && (r.desktop.elCount || 0) >= 15;
    if (r.desktop && !ok) r.error = `near-empty page (${r.desktop.elCount} elements): likely blocks headless browsers`;
    r.ok = ok;
    fs.writeFileSync(path.join(RAW, `${slug}.json`), JSON.stringify(r));
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    const kb = (bytes(r) / 1024).toFixed(1);
    if (ok) {
      okCount++;
      console.log(`[ok ${okCount}] ${site.name} ${secs}s ${kb}KB shots=${(r.shots || []).length}${r.error ? ' partial: ' + r.error : ''}`);
      results.push({ slug, name: site.name, ok: true, reason: r.error });
    } else {
      console.log(`[fail] ${site.name} ${secs}s: ${r.error || 'no desktop data'}`);
      results.push({ slug, name: site.name, ok: false, reason: r.error || 'no data' });
      const nx = reserves.shift();
      replaced.push({ name: site.name, reason: String(r.error || 'no data').slice(0, 80), by: nx?.name });
      if (nx) queue.push(nx);
    }
    await sleep(2000);
  }
  const summaryName = SITES_ARG ? `_summary-${path.basename(SITES_FILE, '.json')}.json` : '_summary.json';
  fs.writeFileSync(path.join(RAW, summaryName), JSON.stringify({ date: new Date().toISOString().slice(0, 10), ok: okCount, wapReady, wapNote, results, replaced }, null, 1));
  console.log(`done: ${okCount} ok, ${replaced.length} replaced`);
}

main().catch((e) => {
  console.error('fatal', String(e).slice(0, 200));
  process.exit(1);
});
