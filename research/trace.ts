// Motion tracer (research tooling only; never shipped). See TRACE.md.
// Records per-frame computed transform / opacity / clip-path / filter / rect of animating elements,
// CDP Animation-domain timing (CSS transitions, CSS animations, WAAPI), GSAP tween vars and
// ScrollTriggers, Lenis options, WebGL uniform values and draw counts, and a JPEG filmstrip, while
// a scripted interaction runs. Then fits easing curves and stagger. Works on live sites and on
// http://localhost (our components) the same way, so the two can be compared (compare.ts).
import { chromium, devices, type Browser, type BrowserContext, type CDPSession, type Page } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { segments, staggerGroups } from './trace/analyze.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const INPAGE = fs.readFileSync(path.join(HERE, 'trace', 'inpage.js'), 'utf8');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------- args ----------
const argv = process.argv.slice(2);
const arg = (k: string, d?: string) => {
  const hit = argv.find((a) => a === `--${k}` || a.startsWith(`--${k}=`));
  if (!hit) return d;
  if (hit.includes('=')) return hit.slice(hit.indexOf('=') + 1);
  const i = argv.indexOf(hit);
  const next = argv[i + 1];
  return next && !next.startsWith('--') ? next : 'true';
};
const flag = (k: string) => argv.includes(`--${k}`) || arg(k) === 'true';

export type Step =
  | { do: 'wait'; ms: number }
  | { do: 'waitFor'; selector: string; timeout?: number }
  | { do: 'mark'; name: string }
  | { do: 'wheel'; dy: number; dx?: number; steps?: number; ms?: number; at?: [number, number] }
  | { do: 'scrollTo'; y: number; smooth?: boolean }
  | { do: 'scrollToSelector'; selector: string; block?: 'start' | 'center' }
  | { do: 'move'; to: [number, number]; from?: [number, number]; ms?: number; steps?: number }
  | { do: 'hover'; selector: string; ms?: number; steps?: number; offset?: [number, number] }
  | { do: 'path'; points: [number, number][]; ms: number }
  | { do: 'drag'; from: [number, number]; to: [number, number]; ms?: number; steps?: number; holdMs?: number }
  | { do: 'swipe'; from: [number, number]; to: [number, number]; ms?: number; steps?: number }
  | { do: 'tap'; at?: [number, number]; selector?: string }
  | { do: 'key'; key: string; repeat?: number; gapMs?: number }
  | { do: 'click'; selector?: string; at?: [number, number] }
  | { do: 'focus'; selector: string }
  | { do: 'eval'; js: string }
  | { do: 'track'; selector: string };

interface Opts {
  id: string;
  url: string;
  label: string;
  viewports: ('desktop' | 'mobile')[];
  steps: Step[];
  pre: Step[];
  track: string[];
  auto: boolean;
  fromLoad: boolean;
  frames: boolean;
  frameWidth?: number;
  maxElements: number;
  gpu: boolean;
  headed: boolean;
  reducedMotion: boolean;
  robots: boolean;
  out: string;
  tailMs: number;
  settleMs: number;
}

function readSteps(v?: string): Step[] {
  if (!v) return [];
  if (v.trim().startsWith('[')) return JSON.parse(v);
  return JSON.parse(fs.readFileSync(path.resolve(v), 'utf8'));
}

function parseOpts(): Opts {
  const id = arg('id');
  const url = arg('url');
  if (!id || !url) {
    console.error('usage: npx tsx trace.ts --id REF-X --url https://… [--label hero] [--viewport desktop|mobile|both] [--steps steps.json] [--pre pre.json] [--track ".a;;.b"] [--from-load] [--no-auto] [--gpu] [--reduced-motion]');
    process.exit(2);
  }
  const vp = arg('viewport', 'both')!;
  return {
    id,
    url,
    label: arg('label', 'run')!,
    viewports: vp === 'both' ? ['desktop', 'mobile'] : [vp as 'desktop' | 'mobile'],
    steps: readSteps(arg('steps')),
    pre: readSteps(arg('pre')),
    track: (arg('track', '') || '').split(';;').map((s) => s.trim()).filter(Boolean),
    auto: !flag('no-auto'),
    fromLoad: flag('from-load'),
    frames: !flag('no-frames'),
    frameWidth: arg('frame-width') ? Number(arg('frame-width')) : undefined,
    maxElements: Number(arg('max-elements', '120')),
    gpu: !flag('no-gpu'),
    headed: flag('headed'),
    reducedMotion: flag('reduced-motion'),
    robots: !flag('no-robots'),
    out: arg('out', path.join(HERE, 'traces'))!,
    tailMs: Number(arg('tail', '800')),
    settleMs: Number(arg('settle', '1500')),
  };
}

// ---------- robots.txt ----------
async function robotsAllowed(url: string): Promise<{ ok: boolean; note: string }> {
  const u = new URL(url);
  if (['localhost', '127.0.0.1'].includes(u.hostname)) return { ok: true, note: 'local' };
  try {
    const res = await fetch(`${u.origin}/robots.txt`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return { ok: true, note: `robots ${res.status}` };
    const txt = await res.text();
    let applies = false;
    const dis: string[] = [], allow: string[] = [];
    for (const raw of txt.split(/\r?\n/)) {
      const line = raw.replace(/#.*/, '').trim();
      const m = /^([\w-]+)\s*:\s*(.*)$/.exec(line);
      if (!m) continue;
      const k = m[1]!.toLowerCase(), v = m[2]!.trim();
      if (k === 'user-agent') applies = v === '*';
      else if (applies && k === 'disallow' && v) dis.push(v);
      else if (applies && k === 'allow' && v) allow.push(v);
    }
    const p = u.pathname + u.search;
    const match = (rule: string) => {
      const re = new RegExp('^' + rule.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
      return re.test(p);
    };
    const d = dis.filter(match).sort((a, b) => b.length - a.length)[0];
    const a = allow.filter(match).sort((a, b) => b.length - a.length)[0];
    if (d && (!a || d.length > a.length)) return { ok: false, note: `disallowed by "${d}"` };
    return { ok: true, note: 'allowed' };
  } catch (e) {
    return { ok: true, note: `robots unreachable (${String(e).slice(0, 40)})` };
  }
}

// ---------- step runner ----------
async function runSteps(page: Page, cdp: CDPSession, steps: Step[], recording: boolean) {
  const mark = async (name: string) => {
    if (recording) await page.evaluate((n) => (window as any).__trace.mark(n), name).catch(() => {});
  };
  let mouse: [number, number] = [0, 0];
  for (const s of steps) {
    switch (s.do) {
      case 'wait':
        await sleep(s.ms);
        break;
      case 'waitFor':
        await page.waitForSelector(s.selector, { timeout: s.timeout ?? 10000, state: 'attached' }).catch(() => console.warn(`  waitFor timeout: ${s.selector}`));
        break;
      case 'mark':
        await mark(s.name);
        break;
      case 'wheel': {
        const n = s.steps ?? 12, ms = s.ms ?? 600;
        if (s.at) await page.mouse.move(...s.at);
        await mark(`wheel ${s.dy}`);
        for (let i = 0; i < n; i++) {
          await page.mouse.wheel((s.dx ?? 0) / n, s.dy / n);
          await sleep(ms / n);
        }
        break;
      }
      case 'scrollTo':
        await mark(`scrollTo ${s.y}`);
        await page.evaluate(({ y, smooth }) => window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'instant' as ScrollBehavior }), { y: s.y, smooth: !!s.smooth });
        break;
      case 'scrollToSelector':
        await mark(`scrollToSelector ${s.selector}`);
        await page.evaluate(({ sel, block }) => document.querySelector(sel)?.scrollIntoView({ block: block as ScrollLogicalPosition, behavior: 'instant' as ScrollBehavior }), { sel: s.selector, block: s.block ?? 'start' });
        break;
      case 'move': {
        const from = s.from ?? mouse, n = s.steps ?? 20, ms = s.ms ?? 400;
        await page.mouse.move(...from);
        await mark(`move ${from} → ${s.to}`);
        for (let i = 1; i <= n; i++) {
          await page.mouse.move(from[0] + ((s.to[0] - from[0]) * i) / n, from[1] + ((s.to[1] - from[1]) * i) / n);
          await sleep(ms / n);
        }
        mouse = s.to;
        break;
      }
      case 'hover': {
        const box = await page.locator(s.selector).first().boundingBox().catch(() => null);
        if (!box) {
          console.warn(`  hover target missing: ${s.selector}`);
          break;
        }
        const to: [number, number] = [box.x + (s.offset?.[0] ?? box.width / 2), box.y + (s.offset?.[1] ?? box.height / 2)];
        const n = s.steps ?? 15, ms = s.ms ?? 300, from = mouse;
        await mark(`hover ${s.selector}`);
        for (let i = 1; i <= n; i++) {
          await page.mouse.move(from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n);
          await sleep(ms / n);
        }
        mouse = to;
        break;
      }
      case 'path': {
        await mark('path');
        const per = s.ms / Math.max(1, s.points.length - 1);
        for (const p of s.points) {
          await page.mouse.move(...p);
          await sleep(per);
        }
        mouse = s.points[s.points.length - 1] ?? mouse;
        break;
      }
      case 'drag': {
        const n = s.steps ?? 20, ms = s.ms ?? 400;
        await page.mouse.move(...s.from);
        await page.mouse.down();
        await mark(`drag ${s.from} → ${s.to}`);
        for (let i = 1; i <= n; i++) {
          await page.mouse.move(s.from[0] + ((s.to[0] - s.from[0]) * i) / n, s.from[1] + ((s.to[1] - s.from[1]) * i) / n);
          await sleep(ms / n);
        }
        if (s.holdMs) await sleep(s.holdMs);
        await page.mouse.up();
        await mark('drag release');
        mouse = s.to;
        break;
      }
      case 'swipe': {
        const n = s.steps ?? 12, ms = s.ms ?? 250;
        await mark(`swipe ${s.from} → ${s.to}`);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: s.from[0], y: s.from[1] }] });
        for (let i = 1; i <= n; i++) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: s.from[0] + ((s.to[0] - s.from[0]) * i) / n, y: s.from[1] + ((s.to[1] - s.from[1]) * i) / n }] });
          await sleep(ms / n);
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await mark('swipe release');
        break;
      }
      case 'tap': {
        let at = s.at;
        if (s.selector) {
          const b = await page.locator(s.selector).first().boundingBox();
          if (b) at = [b.x + b.width / 2, b.y + b.height / 2];
        }
        if (at) {
          await mark(`tap ${s.selector ?? at}`);
          await page.touchscreen.tap(...at);
        }
        break;
      }
      case 'key':
        for (let i = 0; i < (s.repeat ?? 1); i++) {
          await mark(`key ${s.key}`);
          await page.keyboard.press(s.key);
          if (s.gapMs) await sleep(s.gapMs);
        }
        break;
      case 'click':
        await mark(`click ${s.selector ?? s.at}`);
        if (s.selector) await page.locator(s.selector).first().click({ timeout: 5000 }).catch((e) => console.warn(`  click failed: ${String(e).slice(0, 80)}`));
        else if (s.at) await page.mouse.click(...s.at);
        break;
      case 'focus':
        await mark(`focus ${s.selector}`);
        await page.locator(s.selector).first().focus().catch(() => {});
        break;
      case 'eval':
        await page.evaluate(s.js).catch((e) => console.warn(`  eval failed: ${String(e).slice(0, 80)}`));
        break;
      case 'track':
        await page.evaluate((sel) => (window as any).__trace.trackSelector(sel, 'step'), s.selector);
        break;
    }
  }
}

// ---------- one viewport ----------
async function runViewport(browser: Browser, o: Opts, vp: 'desktop' | 'mobile') {
  const dir = path.join(o.out, o.id, `${o.label}-${vp}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'frames'), { recursive: true });
  const ctxOpts =
    vp === 'desktop'
      ? { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }
      : { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  const context: BrowserContext = await browser.newContext({ ...ctxOpts, reducedMotion: o.reducedMotion ? 'reduce' : 'no-preference' });
  await context.addInitScript({ content: INPAGE });
  if (o.fromLoad) {
    const startCfg = JSON.stringify({ auto: o.auto, max: o.maxElements, selectors: [] });
    const sels = JSON.stringify(o.track);
    await context.addInitScript({
      content: `(() => { const T = window.__trace; if (!T || T.recording) return; T.start(${startCfg});
        const S = ${sels}; const apply = () => S.forEach((s) => T.trackSelector(s, 'selector'));
        document.addEventListener('DOMContentLoaded', apply); addEventListener('load', apply); setTimeout(apply, 300); setTimeout(apply, 1200); })();`,
    });
  }
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const anims: any[] = [];
  const nodeIds: { rec: any; backendNodeId: number }[] = [];
  const frames: { wall: number; file: string }[] = [];
  let frameNo = 0;
  await cdp.send('Animation.enable');
  cdp.on('Animation.animationStarted', async (e: any) => {
    if (anims.length > 600) return;
    const a = e.animation;
    const rec: any = {
      wall: Date.now(),
      type: a.type,
      name: a.name,
      delay: a.source?.delay,
      duration: a.source?.duration,
      iterations: a.source?.iterations,
      direction: a.source?.direction,
      easing: a.source?.easing,
      keyframes: a.source?.keyframesRule?.keyframes?.slice(0, 8).map((k: any) => ({ offset: k.offset, easing: k.easing })),
      cssId: a.cssId,
    };
    anims.push(rec);
    if (a.source?.backendNodeId && nodeIds.length < 200) nodeIds.push({ rec, backendNodeId: a.source.backendNodeId });
  });
  const startCast = async () => {
    if (!o.frames) return;
    cdp.on('Page.screencastFrame', async (f: any) => {
      const file = `f${String(frameNo++).padStart(5, '0')}.jpg`;
      fs.writeFileSync(path.join(dir, 'frames', file), Buffer.from(f.data, 'base64'));
      frames.push({ wall: f.metadata.timestamp * 1000, file });
      cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 62, maxWidth: o.frameWidth ?? (vp === 'desktop' ? 1440 : 390), maxHeight: vp === 'desktop' ? 900 : 844, everyNthFrame: 1 });
  };

  const t0 = Date.now();
  if (o.fromLoad) await startCast();
  const resp = await page.goto(o.url, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch((e) => {
    console.warn(`  goto: ${String(e).slice(0, 100)}`);
    return null;
  });
  if (!o.fromLoad) {
    await page.waitForLoadState('load', { timeout: 30000 }).catch(() => {});
    await sleep(o.settleMs);
    await runSteps(page, cdp, o.pre, false);
    anims.length = 0;
    await startCast();
    await page.evaluate((cfg) => (window as any).__trace.start(cfg), { auto: o.auto, max: o.maxElements, selectors: o.track });
  }
  await runSteps(page, cdp, o.steps, true);
  await sleep(o.tailMs);
  const data: any = await page.evaluate(() => (window as any).__trace.stop()).catch((e) => ({ error: String(e) }));
  if (o.frames) await cdp.send('Page.stopScreencast').catch(() => {});
  // Resolve animation nodes only after recording (resolving during it stalls the renderer).
  await cdp.send('DOM.enable').catch(() => {});
  await cdp.send('DOM.getDocument', { depth: 0 }).catch(() => {});
  for (const { rec, backendNodeId } of nodeIds) {
    try {
      const { object } = await cdp.send('DOM.resolveNode', { backendNodeId });
      if (!object?.objectId) continue;
      const r: any = await cdp.send('Runtime.callFunctionOn', {
        objectId: object.objectId,
        functionDeclaration: 'function(){ return { traceId: this.getAttribute ? this.getAttribute("data-trace-id") : null, tag: this.tagName, cls: String(this.className && this.className.baseVal !== undefined ? this.className.baseVal : this.className).slice(0, 60) }; }',
        returnByValue: true,
      });
      rec.node = r.result?.value;
    } catch {
      /* node gone */
    }
  }
  await sleep(150);

  const t0Wall: number = data.t0Wall ?? t0;
  const frameIndex = frames.map((f) => ({ t: +(f.wall - t0Wall).toFixed(1), file: f.file })).filter((f) => f.t > -2000);
  const trace = {
    id: o.id,
    label: o.label,
    viewport: vp,
    url: o.url,
    status: resp?.status() ?? null,
    when: new Date().toISOString(),
    renderer: data.webgl?.contexts?.[0]?.renderer ?? null,
    steps: o.steps,
    fromLoad: o.fromLoad,
    reducedMotion: o.reducedMotion,
    ...data,
    viewport: vp,
    viewportSize: data.viewport,
    cdpAnimations: anims.map((a) => ({ ...a, t: +(a.wall - t0Wall).toFixed(1), wall: undefined })),
    frames: frameIndex,
  };
  fs.writeFileSync(path.join(dir, 'trace.json'), JSON.stringify(trace));

  // ---------- analysis ----------
  let analysis: any = { error: 'no samples' };
  if (data.samples?.t?.length) {
    const segs = segments(data.samples);
    const groups = staggerGroups(segs);
    const ranked = [...segs].sort((a, b) => b.durationMs * Math.min(1, Math.abs(b.delta) / 40) - a.durationMs * Math.min(1, Math.abs(a.delta) / 40));
    const cssSummary = summarizeCss(trace.cdpAnimations);
    const frameMs = data.samples.frameMs as number[];
    const tt = data.samples.t as number[];
    const dts = tt.slice(1).map((v, i) => v - tt[i]!);
    analysis = {
      id: o.id,
      label: o.label,
      viewport: vp,
      fps: dts.length ? +(1000 / (dts.reduce((a, b) => a + b, 0) / dts.length)).toFixed(1) : null,
      longFrames: dts.filter((d) => d > 34).length,
      samplerCostMs: frameMs.length ? +(frameMs.reduce((a, b) => a + b, 0) / frameMs.length).toFixed(2) : null,
      elements: data.elements,
      segments: ranked.slice(0, 200),
      staggerGroups: groups,
      cssAnimations: cssSummary,
      inPageAnimations: summarizeInPage(data.animations ?? []),
      gsap: data.gsap ? { present: data.gsap.present, version: data.gsap.version, tweenCount: data.gsap.tweens?.length, tweens: data.gsap.tweens?.slice(0, 150), scrollTriggers: data.gsap.scrollTriggers } : null,
      lenis: data.lenis,
      webgl: data.webgl ? { contexts: data.webgl.contexts, programs: data.webgl.programs, uniforms: summarizeUniforms(data.webgl.uniforms) } : null,
      three: data.three,
      marks: data.marks,
    };
  }
  fs.writeFileSync(path.join(dir, 'analysis.json'), JSON.stringify(analysis, null, 1));
  if (o.frames && frameIndex.length) await contactSheet(dir, frameIndex, data.marks ?? [], vp);
  await context.close();
  printSummary(analysis, dir);
}

function summarizeCss(list: any[]) {
  const by = new Map<string, { count: number; duration: number; delay: number[]; easing: string; type: string; name: string }>();
  for (const a of list) {
    const k = `${a.type}|${a.name}|${a.duration}|${a.easing}`;
    const v = by.get(k) ?? { count: 0, duration: a.duration, delay: [], easing: a.easing, type: a.type, name: a.name };
    v.count++;
    if (v.delay.length < 40) v.delay.push(a.delay);
    by.set(k, v);
  }
  return [...by.values()].sort((a, b) => b.count - a.count).slice(0, 40).map((v) => {
    const d = [...new Set(v.delay)].sort((a, b) => a - b);
    const gaps = d.slice(1).map((x, i) => x - d[i]!);
    return { ...v, delays: d.slice(0, 16), delayStep: gaps.length ? +(gaps.reduce((a, b) => a + b, 0) / gaps.length).toFixed(1) : 0, delay: undefined };
  });
}

function summarizeInPage(list: any[]) {
  const by = new Map<string, { type: string; name: string; duration: number; easing: string; delays: number[]; els: number[]; firstT: number }>();
  for (const a of list) {
    const k = `${a.type}|${a.name}|${a.duration}|${a.easing}`;
    const v = by.get(k) ?? { type: a.type, name: a.name, duration: a.duration, easing: a.easing, delays: [], els: [], firstT: a.t };
    if (v.delays.length < 40) v.delays.push(a.delay);
    if (v.els.length < 40) v.els.push(a.el);
    by.set(k, v);
  }
  return [...by.values()].sort((a, b) => b.els.length - a.els.length).slice(0, 40);
}

function summarizeUniforms(u: Record<string, { t: number[]; v: any[] }>) {
  const out: Record<string, any> = {};
  for (const [k, s] of Object.entries(u ?? {})) {
    const nums = s.v.map((x) => (Array.isArray(x) ? x[0] : x)).filter((x) => typeof x === 'number');
    const first = s.v[0], last = s.v[s.v.length - 1];
    const changing = new Set(s.v.map((x) => JSON.stringify(x))).size > 1;
    let ratePerSec: number | null = null;
    if (nums.length > 4 && s.t.length > 4) {
      const dt = (s.t[s.t.length - 1]! - s.t[0]!) / 1000;
      ratePerSec = dt > 0 ? +((nums[nums.length - 1]! - nums[0]!) / dt).toFixed(4) : null;
    }
    const step = Math.max(1, Math.floor(s.t.length / 30));
    out[k] = { samples: s.t.length, changing, first, last, min: nums.length ? Math.min(...nums) : null, max: nums.length ? Math.max(...nums) : null, ratePerSec, series: s.t.filter((_, i) => i % step === 0).map((t, j) => [t, s.v[j * step]]) };
  }
  return out;
}

async function contactSheet(dir: string, frames: { t: number; file: string }[], marks: { name: string; t: number }[], vp: string) {
  const startT = Math.max(0, (marks.find((m) => m.name !== 'start')?.t ?? 0) - 100);
  const pool = frames.filter((f) => f.t >= startT);
  const use = pool.length ? pool : frames;
  const N = Math.min(12, use.length);
  const pick = Array.from({ length: N }, (_, i) => use[Math.round((i * (use.length - 1)) / Math.max(1, N - 1))]!);
  const cellW = vp === 'desktop' ? 360 : 195;
  const tiles = await Promise.all(
    pick.map(async (f) => {
      const img = sharp(path.join(dir, 'frames', f.file)).resize({ width: cellW });
      const buf = await img.toBuffer();
      const meta = await sharp(buf).metadata();
      const label = Buffer.from(`<svg width="${cellW}" height="22"><rect width="${cellW}" height="22" fill="#000" opacity="0.7"/><text x="6" y="15" font-family="monospace" font-size="12" fill="#fff">${f.t.toFixed(0)} ms</text></svg>`);
      return { buf: await sharp(buf).composite([{ input: label, top: 0, left: 0 }]).toBuffer(), h: meta.height ?? 200 };
    }),
  );
  const cols = vp === 'desktop' ? 4 : 6;
  const rows = Math.ceil(tiles.length / cols);
  const cellH = Math.max(...tiles.map((t) => t.h));
  const sheet = sharp({ create: { width: cols * (cellW + 6) + 6, height: rows * (cellH + 6) + 6, channels: 3, background: '#222' } });
  await sheet
    .composite(tiles.map((t, i) => ({ input: t.buf, left: 6 + (i % cols) * (cellW + 6), top: 6 + Math.floor(i / cols) * (cellH + 6) })))
    .jpeg({ quality: 70 })
    .toFile(path.join(dir, 'sheet.jpg'));
}

function printSummary(a: any, dir: string) {
  console.log(`  → ${path.relative(HERE, dir)}  fps≈${a.fps} longFrames=${a.longFrames} elements=${a.elements?.length ?? 0} segments=${a.segments?.length ?? 0}`);
  for (const s of (a.segments ?? []).slice(0, 8)) console.log(`    el${s.el} ${s.channel} ${s.from}→${s.to} @${s.t0}ms ${s.durationMs}ms ${s.bezierCss} rmse=${s.rmse}${s.overshootPct ? ` over=${s.overshootPct}%` : ''}${s.scrollLinked ? ` scroll r2=${s.scrollLinked.r2} lag=${s.scrollLinked.lagMs}` : ''}`);
  for (const g of (a.staggerGroups ?? []).slice(0, 4)) console.log(`    stagger ${g.channel} n=${g.members.length} ${g.staggerMs}±${g.staggerSd}ms dur=${g.durationMs} ${g.bezier}`);
  for (const c of (a.cssAnimations ?? []).slice(0, 4)) console.log(`    css ${c.type} ${c.name || ''} ×${c.count} ${c.duration}ms ${c.easing}${c.delayStep ? ` delayStep=${c.delayStep}` : ''}`);
  if (a.gsap?.present) console.log(`    gsap ${a.gsap.version} tweens=${a.gsap.tweenCount} triggers=${a.gsap.scrollTriggers?.length ?? 0}`);
  if (a.webgl?.contexts?.length) console.log(`    webgl ${a.webgl.contexts.length} ctx, renderer=${a.webgl.contexts[0].renderer}, uniforms=${Object.keys(a.webgl.uniforms ?? {}).length}`);
}

// ---------- main ----------
async function main() {
  const o = parseOpts();
  if (o.robots) {
    const r = await robotsAllowed(o.url);
    console.log(`robots: ${r.note}`);
    if (!r.ok) {
      console.error('robots.txt disallows this URL; not visiting.');
      process.exit(3);
    }
  }
  const args = o.gpu ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-swiftshader'] : [];
  const browser = await chromium.launch({ headless: !o.headed, channel: 'chromium', args });
  try {
    for (const [i, vp] of o.viewports.entries()) {
      if (i > 0) await sleep(2000); // politeness between page loads
      console.log(`${o.id} ${o.label} ${vp}: ${o.url}`);
      await runViewport(browser, o, vp);
    }
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
