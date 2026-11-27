// Showcase frame stepper (research tooling only; never shipped).
// One visit to one Dribbble shot page (no login, no scrolling beyond the media), then either:
//  - video: pause the page's own <video>, seek it in fixed steps (default 1/30 s), wait for `seeked`
//    + requestVideoFrameCallback, screenshot it at its native size (capped), or
//  - GIF: take the GIF body the page already loaded (Playwright response) and split it with sharp.
// Nothing is downloaded outside what the page itself loads. Frames are measurement evidence only.
// Usage: npx tsx showcase.ts --id=REF-SF1 --url=https://dribbble.com/shots/... [--index=0]
//        [--from=0] [--maxSec=30] [--step=0.0333] [--maxW=1200]
import { chromium, type Response } from 'playwright';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const arg = (k: string, d = '') => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const ID = arg('id');
const URL_ = arg('url');
const INDEX = Number(arg('index', '0'));
const FROM = Number(arg('from', '0'));
const MAXSEC = Number(arg('maxSec', '30'));
const STEP_ARG = arg('step', '');
const MAXW = Number(arg('maxW', '1200'));
if (!ID || !URL_) throw new Error('need --id and --url');
const OUT = path.join(HERE, 'showcase', ID);
const FR = path.join(OUT, 'frames');
fs.mkdirSync(FR, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await ctx.addInitScript('window.__name = (f) => f;');
const page = await ctx.newPage();
const gifs: { url: string; size: number; buf: Buffer }[] = [];
page.on('response', async (r: Response) => {
  try {
    const ct = r.headers()['content-type'] || '';
    if (!/image\/gif/.test(ct)) return;
    const buf = await r.body();
    if (buf.length > 20000 && !/\/still-/.test(r.url())) gifs.push({ url: r.url(), size: buf.length, buf });
  } catch {}
});

const resp = await page.goto(URL_, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(4000);

// ---- page metadata (credit, counts, date, tags) ----
const meta = await page.evaluate(() => {
  const m = (n: string) => (document.querySelector(`meta[property="${n}"], meta[name="${n}"]`) as HTMLMetaElement | null)?.content || '';
  const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent || '').join('\n').slice(0, 4000);
  const main = (document.querySelector('main, #main, [role="main"], #content') as HTMLElement | null)?.innerText || document.body.innerText;
  const times = [...document.querySelectorAll('time, [datetime]')].map((t) => (t.getAttribute('datetime') || '') + ' ' + (t as HTMLElement).innerText).slice(0, 5);
  const tags = [...document.querySelectorAll('a[href*="/tags/"]')].map((a) => (a as HTMLElement).innerText.trim()).filter(Boolean).slice(0, 30);
  const vids = [...document.querySelectorAll('video')].map((v) => ({ src: v.currentSrc || v.src || v.querySelector('source')?.src || v.getAttribute('data-src') || '', w: v.videoWidth, h: v.videoHeight, dur: v.duration, cls: v.className, rect: v.getBoundingClientRect().toJSON() }));
  const imgs = [...document.querySelectorAll('img')].filter((i) => /\.gif/i.test(i.currentSrc || i.src)).map((i) => ({ src: i.currentSrc || i.src, w: i.naturalWidth, h: i.naturalHeight }));
  const html = document.documentElement.outerHTML;
  const hits: string[] = [];
  for (const re of [/"?(published_at|created_at|datePublished|posted_on|postedOn)"?\s*[:=]\s*"([^"]{6,40})"/g, /"?(likes_count|likesCount|views_count|viewsCount|saves_count)"?\s*[:=]\s*"?(\d+)/g, /data-(likes|views)[a-z-]*="(\d+)"/g])
    for (const mm of html.matchAll(re)) { if (hits.length < 20) hits.push(`${mm[1]}=${mm[2]}`); }
  const counts = [...document.querySelectorAll('[class*="like"], [class*="view"], [class*="stat"]')].map((e) => (e as HTMLElement).innerText?.trim()).filter((s) => s && s.length < 30 && /\d/.test(s)).slice(0, 12);
  return { hits, counts, title: document.title, ogTitle: m('og:title'), ogDesc: m('og:description'), desc: m('description'), author: m('author') || m('twitter:creator'), times, tags, ld, text: main.slice(0, 3500), vids, imgs };
});
if (/\(404\)|doesn't exist/i.test(meta.title)) { console.log(`${ID}: 404 page, aborting`); await browser.close(); process.exit(2); }
const result: any = { id: ID, url: URL_, status: resp?.status(), visitedAt: new Date().toISOString(), meta };

const vidCount = await page.evaluate(() => document.querySelectorAll('video').length);
if (vidCount > INDEX && !/\.gif$/i.test(arg('force', ''))) {
  // ---- video path ----
  const info = await page.evaluate(async (idx) => {
    const v = [...document.querySelectorAll('video')][idx] as HTMLVideoElement;
    v.scrollIntoView({ block: 'center' });
    v.muted = true;
    if (v.readyState < 1) { v.preload = 'auto'; v.load(); }
    await new Promise<void>((res) => { if (v.readyState >= 1) res(); else { v.addEventListener('loadedmetadata', () => res(), { once: true }); setTimeout(res, 15000); } });
    // fps estimate from presented frames during 1.5 s of playback
    const times: number[] = [];
    try {
      v.currentTime = 0; await v.play();
      await new Promise<void>((res) => {
        const t0 = performance.now();
        const cb = (_n: number, md: any) => { times.push(md.mediaTime); if (performance.now() - t0 < 1500) (v as any).requestVideoFrameCallback(cb); else res(); };
        (v as any).requestVideoFrameCallback(cb);
        setTimeout(res, 4000);
      });
    } catch {}
    v.pause();
    const d = times.slice(1).map((t, i) => t - times[i]).filter((x) => x > 0.001).sort((a, b) => a - b);
    const med = d.length ? d[Math.floor(d.length / 2)] : 0;
    const min = d.length ? d[0] : 0;
    // move the element to <body> on its own, full size, on top of everything
    v.dataset.cap = '1';
    document.body.appendChild(v);
    Object.assign(v.style, { position: 'fixed', left: '0', top: '0', zIndex: '2147483647', maxWidth: 'none', maxHeight: 'none', objectFit: 'contain', background: '#000', transform: 'none', margin: '0', borderRadius: '0' });
    v.removeAttribute('controls');
    return { src: v.currentSrc, w: v.videoWidth, h: v.videoHeight, dur: v.duration, fpsMedian: med ? 1 / med : 0, fpsMinDelta: min ? 1 / min : 0, samples: times.length };
  }, INDEX);
  const scale = Math.min(1, MAXW / info.w);
  const W = Math.round(info.w * scale), H = Math.round(info.h * scale);
  await page.setViewportSize({ width: W, height: H });
  await page.evaluate(([w, h, idx]) => { const v = document.querySelector('video[data-cap]') as HTMLVideoElement; v.style.width = w + 'px'; v.style.height = h + 'px'; }, [W, H, INDEX]);
  const fps = info.fpsMinDelta > 20 ? info.fpsMinDelta : 30;
  const step = STEP_ARG ? Number(STEP_ARG) : Math.max(1 / 30, 1 / Math.round(fps));
  const end = Math.min(info.dur, FROM + MAXSEC);
  const frames: { i: number; t: number; mediaTime: number; file: string }[] = [];
  let i = 0;
  for (let t = FROM; t < end - 1e-6; t += step, i++) {
    const target = Math.min(t + 0.25 / Math.max(fps, 24), end - 0.001);
    const mt = await page.evaluate(async (tt) => {
      const v = document.querySelector('video[data-cap]') as HTMLVideoElement;
      const p = new Promise<number>((res) => {
        let done = false;
        (v as any).requestVideoFrameCallback((_n: number, md: any) => { if (!done) { done = true; res(md.mediaTime); } });
        setTimeout(() => { if (!done) { done = true; res(-1); } }, 1500);
      });
      await new Promise<void>((res) => { v.addEventListener('seeked', () => res(), { once: true }); v.currentTime = tt; setTimeout(res, 3000); });
      return p;
    }, target);
    const file = `f${String(i).padStart(4, '0')}.jpg`;
    await page.screenshot({ path: path.join(FR, file), type: 'jpeg', quality: 82 });
    frames.push({ i, t: +t.toFixed(4), mediaTime: mt, file });
  }
  result.media = { type: 'video', ...info, captureW: W, captureH: H, scale, step, from: FROM, to: end, frames: frames.length };
  result.frames = frames;
  console.log(`${ID}: video ${info.w}x${info.h} ${info.dur.toFixed(2)}s fps~${fps.toFixed(1)} -> ${frames.length} frames @ ${W}x${H}`);
} else {
  // ---- GIF path ----
  await page.waitForTimeout(3000);
  gifs.sort((a, b) => b.size - a.size);
  const g = gifs[INDEX] || gifs[0];
  if (g && process.env.SC_TMP) fs.writeFileSync(path.join(process.env.SC_TMP, ID + '.gif.tmp'), g.buf); // scratch copy for re-splitting only; deleted after analysis
  if (!g) { result.error = 'no video and no GIF response found'; console.log(`${ID}: no media`); }
  else {
    const md = await sharp(g.buf, { pages: -1 }).metadata();
    const n = md.pages || 1, ph = md.pageHeight || md.height!, w = md.width!;
    const delays = (md.delay || []).slice(0, n);
    const frames: { i: number; t: number; delay: number; file: string }[] = [];
    let t = 0;
    const sc = Math.min(1, MAXW / w);
    for (let k = 0; k < n; k++) {
      const file = `f${String(k).padStart(4, '0')}.png`;
      let img = sharp(g.buf, { page: k, pages: 1 });
      if (sc < 1) img = sharp(await img.png().toBuffer()).resize(Math.round(w * sc));
      await img.png().toFile(path.join(FR, file));
      const d = delays[k] ?? 100;
      frames.push({ i: k, t: +(t / 1000).toFixed(4), delay: d, file });
      t += d <= 10 ? 100 : d; // browsers clamp <=10 ms delays to 100 ms
    }
    result.media = { type: 'gif', src: g.url, bytes: g.size, w, h: ph, frames: n, totalMs: t, loop: md.loop, delays, captureScale: sc, otherGifs: gifs.slice(0, 6).map((x) => ({ url: x.url, size: x.size })) };
    result.frames = frames;
    console.log(`${ID}: gif ${w}x${ph} ${n} frames ${t} ms`);
  }
}
fs.writeFileSync(path.join(OUT, 'capture.json'), JSON.stringify(result, null, 2));
await browser.close();
