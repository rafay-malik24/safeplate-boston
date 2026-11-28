// Lab QA: screenshots + isolation checks for every registered effect (or --ids=07,08; app screens: --ids=S1,S2).
//   node design-lab/qa/shoot.mjs [--ids=07,08] [--fixture] [--posters] [--widths=1440,390] [--no-320] [--headed]
// Output: design-lab/qa/out/<ids|all>/<width>/… (jpg) + report.json (or --out=<dir>), a compact console summary.
// Uses playwright + sharp from research/node_modules.
import { createRequire } from "node:module";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const lab = join(here, "..");
const repo = join(lab, "..");
const require = createRequire(join(repo, "research/package.json"));
const { chromium } = require("playwright");

const argv = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const wantIds = argv.ids ? String(argv.ids).split(",").map((s) => s.trim().padStart(2, "0")) : null;
const widths = String(argv.widths || "1440,390").split(",").map(Number);
// Each run writes its own folder (qa/out/<ids|all>, or --out=<dir>) so parallel runs never wipe each other.
const outDir = argv.out ? String(argv.out) : join(lab, "qa/out", wantIds ? wantIds.join("-") : "all");
const VIEWPORTS = {
  1440: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  320: { viewport: { width: 320, height: 700 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
};

const qs = ["qa=1"];
if (argv.fixture) qs.push("fixture=1");
if (wantIds) qs.push("only=" + wantIds.join(","));
const url = pathToFileURL(join(lab, "index.html")).href + "?" + qs.join("&");

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const effects = {}; // id → { name, problems: [], warnings: [], shots: [], gl: 0 }
const pageProblems = [];
let missing = [];

function rec(id) {
  return (effects[id] ??= { name: "", problems: [], warnings: [], shots: [], gl: 0 });
}

/* Runs in the page: isolation checks for effect `id`. */
function pageCheck(id) {
  const out = { overflowX: 0, intersects: [], escapes: [], clipped: [], gl: LAB.qa.liveGL(), error: null, bodyExtras: [] };
  const de = document.documentElement;
  out.overflowX = Math.max(0, de.scrollWidth - de.clientWidth);
  const own = document.querySelector(`.fx[data-fx-id="${id}"]`);
  if (!own) { out.error = "section missing"; return out; }
  const screens = own.parentElement.id === "screens-list"; // app screens live in their own band after Icons
  const secs = [...own.parentElement.children].filter((c) => c.matches(".fx"));
  const i = secs.indexOf(own);
  const sec = secs[i];
  const me = sec.getBoundingClientRect();
  const prevEl = secs[i - 1] || document.querySelector(screens ? "#screens" : "#index");
  const nextEl = secs[i + 1] || (screens ? [...document.querySelectorAll("#screens-planned:not([hidden]), .lab-foot")][0] : document.querySelector("#type"));
  const prev = prevEl.getBoundingClientRect(), next = nextEl.getBoundingClientRect();
  if (prev.bottom > me.top + 1) out.intersects.push(`overlaps previous (${prevEl.id}) by ${Math.round(prev.bottom - me.top)}px`);
  if (me.bottom > next.top + 1) out.intersects.push(`overlaps next (${nextEl.id}) by ${Math.round(me.bottom - next.top)}px`);
  const err = sec.querySelector(".fx-error");
  if (err) out.error = err.textContent;

  const root = sec.querySelector(".fx-root");
  const frameEl = sec.dataset.frame === "device" ? sec.querySelector(".device__screen") : sec.querySelector(".fx-stage");
  const F = frameEl.getBoundingClientRect();
  const VW = innerWidth, VH = innerHeight;
  const inter = (a, b) => { const r = { left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) }; return r.right - r.left > 0.5 && r.bottom - r.top > 0.5 ? r : null; };
  // what makes an ancestor the containing block of position:fixed (container-type does NOT)
  const containsFixed = (cs) => cs.transform !== "none" || cs.filter !== "none" || cs.perspective !== "none" || /layout|paint|strict|content/.test(cs.contain) || /transform|filter|perspective/.test(cs.willChange) || (cs.backdropFilter && cs.backdropFilter !== "none");
  const hiddenChain = (el) => {
    let op = 1;
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.display === "none" || cs.visibility === "hidden" || cs.contentVisibility === "hidden") return true;
      op *= parseFloat(cs.opacity);
      if (op < 0.05) return true;
    }
    return false;
  };
  const visibleRect = (el) => {
    const b = el.getBoundingClientRect();
    if (b.width < 2 || b.height < 2) return null; // skips sr-only (1px) boxes
    let r = { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
    let fixed = getComputedStyle(el).position === "fixed";
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (fixed) { if (containsFixed(cs)) fixed = false; else continue; }
      if (cs.overflowX !== "visible" || cs.overflowY !== "visible" || /paint|strict|content/.test(cs.contain)) {
        r = inter(r, a.getBoundingClientRect());
        if (!r) return null;
      }
      if (cs.position === "fixed") fixed = true;
    }
    return r;
  };
  const hasText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const interactive = (el) => /^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL)$/.test(el.tagName) || el.getAttribute("role") === "button";
  const describe = (el, r) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/)[0] : ""} "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 32)}" @${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.right - r.left)}×${Math.round(r.bottom - r.top)}`;
  for (const el of root.querySelectorAll("*")) {
    if (!(hasText(el) || interactive(el))) continue;
    if (hiddenChain(el)) continue;
    let r = visibleRect(el);
    if (!r) continue;
    r = inter(r, { left: 0, top: 0, right: VW, bottom: VH });
    if (!r) continue;
    if (r.left < F.left - 1 || r.right > F.right + 1 || r.top < F.top - 1 || r.bottom > F.bottom + 1) out.escapes.push(describe(el, r));
    const raw = el.getBoundingClientRect();
    if (hasText(el) && (raw.left < F.left - 1 || raw.right > F.right + 1) && raw.bottom > 0 && raw.top < VH) out.clipped.push(describe(el, raw));
  }
  const known = window.__qaBody || [];
  out.bodyExtras = [...document.body.children].filter((c) => !known.includes(c) && c.tagName !== "SCRIPT").map((c) => c.tagName.toLowerCase() + "." + (c.className || ""));
  out.escapes = out.escapes.slice(0, 8);
  out.clipped = out.clipped.slice(0, 5);
  return out;
}

function absorb(id, label, c, w) {
  const e = rec(id);
  e.gl = Math.max(e.gl, c.gl);
  if (c.error) e.problems.push(`${w} ${label}: mount error: ${c.error}`);
  if (c.overflowX > 0) e.problems.push(`${w} ${label}: horizontal overflow ${c.overflowX}px`);
  for (const s of c.intersects) e.problems.push(`${w} ${label}: ${s}`);
  for (const s of c.escapes) e.problems.push(`${w} ${label}: outside its frame: ${s}`);
  for (const s of c.bodyExtras) e.problems.push(`${w} ${label}: element appended to <body>: ${s}`);
  if (c.gl > 3) e.problems.push(`${w} ${label}: ${c.gl} live WebGL contexts`);
  if (c.clipped.length) e.warnings.push(`${w} ${label}: text cut by frame edge: ${c.clipped.join("; ")}`);
}

async function shot(page, w, name, id, opts = {}) {
  const dir = join(outDir, String(w));
  const file = join(dir, name + ".jpg");
  if (opts.el) await opts.el.screenshot({ path: file, type: "jpeg", quality: 82 });
  else await page.screenshot({ path: file, type: "jpeg", quality: 80 });
  if (id) rec(id).shots.push(`${w}/${name}.jpg`);
}

async function waitReady(page, id, ms = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await page.evaluate((i) => LAB.qa.isReady(i) || !!document.querySelector(`#e${i} .fx-error`), id)) return true;
    await wait(100);
  }
  return false;
}

async function openPage(browser, w) {
  const context = await browser.newContext({ ...VIEWPORTS[w], reducedMotion: "no-preference" });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  const page = await context.newPage();
  const state = { current: "page" };
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const loc = msg.location()?.url || "";
    if (/ERR_FILE_NOT_FOUND/.test(msg.text()) && /\/design-lab\/fx\//.test(loc)) return; // planned effect not built yet
    const text = `${w} console: ${msg.text().slice(0, 240)}${loc ? " (" + loc.split("/").slice(-2).join("/") + ")" : ""}`;
    if (state.current === "page") pageProblems.push(text); else rec(state.current).problems.push(text);
  });
  page.on("pageerror", (err) => {
    const text = `${w} pageerror: ${err.message.slice(0, 240)}`;
    if (state.current === "page") pageProblems.push(text); else rec(state.current).problems.push(text);
  });
  await page.goto(url, { waitUntil: "load" });
  await page.evaluate(() => LAB.ready);
  await page.evaluate(() => { window.__qaBody = [...document.body.children]; });
  return { context, page, state };
}

async function runWidth(browser, w, defs) {
  mkdirSync(join(outDir, String(w)), { recursive: true });
  const { context, page, state } = await openPage(browser, w);
  const touch = !!VIEWPORTS[w].hasTouch;
  const pageOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (pageOverflow > 0) pageProblems.push(`${w}: page overflows horizontally by ${pageOverflow}px at load`);
  await shot(page, w, "_top");

  // index cards: idle + live preview (app screens have no card)
  for (const d of defs.filter((x) => x.category !== "screen")) {
    state.current = d.id;
    const card = page.locator(`.card[data-id="${d.id}"]`);
    await page.evaluate((id) => { const el = document.querySelector(`.card[data-id="${id}"]`); LAB.qa.scrollTo(scrollY + el.getBoundingClientRect().top - innerHeight / 2 + el.offsetHeight / 2); }, d.id);
    await wait(250);
    await shot(page, w, `${d.id}-card-idle`, d.id, { el: card });
    if (touch) await card.locator(".pv-btn").tap(); else await card.hover({ position: { x: 40, y: 40 } });
    await wait(1700);
    const pvId = await page.evaluate(() => LAB.qa.previewing());
    if (pvId !== d.id) rec(d.id).problems.push(`${w} card: preview did not mount (previewing ${pvId})`);
    const gl = await page.evaluate(() => LAB.qa.liveGL());
    rec(d.id).gl = Math.max(rec(d.id).gl, gl);
    if (gl > 3) rec(d.id).problems.push(`${w} card: ${gl} live WebGL contexts`);
    await shot(page, w, `${d.id}-card-preview`, d.id, { el: card });
    if (touch) await card.locator(".pv-btn").tap(); else await page.mouse.move(2, 2);
    await wait(200);
    if (await page.evaluate(() => LAB.qa.previewing())) await page.evaluate(() => LAB.qa.stopPreview());
  }

  // sections: start / mid / end (+ reduced motion)
  for (const d of defs) {
    state.current = d.id;
    const timed = !d.scroll;
    await page.evaluate((id) => LAB.qa.jump(id, "head"), d.id);
    await waitReady(page, d.id);
    await wait(300);
    await shot(page, w, `${d.id}-head`, d.id);
    await page.evaluate((id) => LAB.qa.jump(id, "start"), d.id);
    if (!(await waitReady(page, d.id))) rec(d.id).problems.push(`${w}: never mounted`);
    if (timed) { await page.evaluate((id) => LAB.qa.replay(id), d.id); await waitReady(page, d.id); }
    for (const [pos, t] of [["start", 250], ["mid", 1200], ["end", 3000]]) {
      if (timed) {
        await wait(pos === "start" ? t : pos === "mid" ? t - 250 : t - 1200);
        if (d.frame === "device" && pos === "end") await page.evaluate((id) => LAB.qa.jump(id, "end"), d.id);
      } else {
        await page.evaluate(([id, p]) => LAB.qa.jump(id, p), [d.id, pos]);
        await wait(900);
      }
      await shot(page, w, `${d.id}-${pos}`, d.id);
      absorb(d.id, pos, await page.evaluate(pageCheck, d.id), w);
    }
    await page.evaluate(() => LAB.qa.setReduced(true));
    await page.evaluate((id) => LAB.qa.jump(id, "start"), d.id);
    await waitReady(page, d.id);
    await wait(700);
    await shot(page, w, `${d.id}-reduced`, d.id);
    absorb(d.id, "reduced", await page.evaluate(pageCheck, d.id), w);
    await page.evaluate(() => LAB.qa.setReduced(false));
    await wait(200);
    // app screens: every extra state (empty, loading, …) at the top of the screen, then back to the first
    for (const s of (d.states || []).slice(1)) {
      await page.evaluate((id) => LAB.qa.jump(id, "start"), d.id);
      await waitReady(page, d.id);
      await page.evaluate(([id, sid]) => LAB.qa.state(id, sid), [d.id, s]);
      await wait(900);
      await shot(page, w, `${d.id}-state-${s}`, d.id);
      absorb(d.id, "state " + s, await page.evaluate(pageCheck, d.id), w);
    }
    if (d.states) await page.evaluate(([id, sid]) => LAB.qa.state(id, sid), [d.id, d.states[0]]);
  }
  state.current = "page";

  // bands at this width
  for (const sel of ["#type", "#icons"]) {
    await page.evaluate((s) => LAB.qa.scrollTo(scrollY + document.querySelector(s).getBoundingClientRect().top), sel);
    await wait(400);
    await shot(page, w, "_" + sel.slice(1));
    const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (ov > 0) pageProblems.push(`${w} ${sel}: horizontal overflow ${ov}px`);
  }

  // copy my picks (desktop only)
  if (w === 1440 && defs.length) {
    const d = defs[0];
    const key = (d.category === "screen" ? "screen:" : "fx:") + d.id;
    await page.evaluate(([k]) => { LAB.qa.setPick(k, true); LAB.qa.setNote(k, "slower, keep the bar"); LAB.qa.setPick("type:T2", true); }, [key]);
    await page.evaluate(() => LAB.qa.scrollTo(0));
    await page.click("#bar-copy");
    await wait(400);
    const copied = await page.evaluate(() => LAB.qa.lastCopied);
    let clip = null;
    try { clip = await page.evaluate(() => navigator.clipboard.readText()); } catch { clip = null; }
    const dialogOpen = await page.evaluate(() => document.querySelector("#copy-dialog").open);
    const expect = `${d.id} ${d.name} — slower, keep the bar`;
    const ok = copied.includes(expect) && copied.includes("Type: T2");
    const norm = (s) => String(s).replace(/\r\n/g, "\n");
    report.copy = { ok, clipboard: clip == null ? "unreadable" : norm(clip) === copied ? "matches" : "differs", fallbackDialog: dialogOpen, text: copied };
    if (!ok) pageProblems.push("copy my picks: text is missing the pick/note");
    await shot(page, w, "_copied");
    if (dialogOpen) await page.keyboard.press("Escape");

    // switchers: type remounts mounted effects, icons repaint in place, pause stops gsap's global timeline
    const d0 = defs[0];
    await page.evaluate((id) => LAB.qa.jump(id, "mid"), d0.id);
    await waitReady(page, d0.id);
    await page.selectOption("#ctl-type", "T3");
    await wait(1200);
    const sw = await page.evaluate((id) => ({
      font: getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim(),
      want: LAB_TYPE_ICONS.type.find((t) => t.id === "T3").display.stack,
      loaded: document.fonts.check('32px "' + LAB_TYPE_ICONS.type.find((t) => t.id === "T3").display.family + '"'),
      remounted: LAB.qa.isReady(id),
    }), d0.id);
    await page.selectOption("#ctl-icons", "I5");
    await wait(200);
    const icon = await page.evaluate(() => {
      const s = LAB_TYPE_ICONS.icons.find((x) => x.id === "I5"), svg = document.querySelector("#bar-copy svg");
      return { ok: svg.getAttribute("viewBox") === (s.icons.copy ? s.viewBox : "0 0 24 24") && svg.innerHTML.length > 0 && (s.style === "fill" ? svg.getAttribute("fill") === "currentColor" : svg.getAttribute("stroke-width") === String(s.strokeWidth)), viewBox: svg.getAttribute("viewBox") };
    });
    await page.click("#ctl-pause");
    const pausedOk = await page.evaluate(() => LAB.paused && gsap.globalTimeline.paused());
    await page.click("#ctl-pause");
    const resumedOk = await page.evaluate(() => !LAB.paused && !gsap.globalTimeline.paused());
    await shot(page, w, "_switch-T3-I5");
    report.switchers = { typeFont: sw.font, fontLoaded: sw.loaded, remounted: sw.remounted, icon, pausedOk, resumedOk };
    if (sw.font !== sw.want || !sw.remounted) pageProblems.push("type switcher: vars or remount failed " + JSON.stringify(sw));
    if (!sw.loaded) pageProblems.push("type switcher: T3 display font did not load from its CSS");
    if (!icon.ok) pageProblems.push("icon switcher: lab icons not repainted " + JSON.stringify(icon));
    if (!pausedOk || !resumedOk) pageProblems.push("pause toggle failed");
    await page.selectOption("#ctl-type", "T1");
    await page.selectOption("#ctl-icons", "I1");
    await wait(600);
  }
  await context.close();
}

async function run320(browser, defs) {
  const w = 320;
  mkdirSync(join(outDir, String(w)), { recursive: true });
  const { context, page, state } = await openPage(browser, w);
  const ov0 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (ov0 > 0) pageProblems.push(`320: page overflows horizontally by ${ov0}px at load`);
  await shot(page, w, "_top");
  for (const d of defs) {
    state.current = d.id;
    for (const pos of ["start", "mid", "end"]) {
      await page.evaluate(([id, p]) => LAB.qa.jump(id, p), [d.id, pos]);
      await waitReady(page, d.id, 4000);
      await wait(500);
      const c = await page.evaluate(pageCheck, d.id);
      absorb(d.id, pos, { ...c, clipped: [] }, w);
    }
    await shot(page, w, `${d.id}-mid`, d.id);
  }
  await context.close();
}

async function posters(browser, defs) {
  const sharp = require("sharp");
  const dir = join(lab, "posters");
  mkdirSync(dir, { recursive: true });
  const { context, page, state } = await openPage(browser, 1440);
  for (const d of defs.filter((x) => x.category !== "screen")) {
    state.current = d.id;
    await page.evaluate(([id, s]) => LAB.qa.jump(id, s ? 0.55 : "start"), [d.id, d.scroll]);
    await waitReady(page, d.id);
    if (!d.scroll) { await page.evaluate((id) => LAB.qa.replay(id), d.id); await waitReady(page, d.id); }
    await wait(d.scroll ? 1000 : 1800);
    const box = await page.evaluate((id) => {
      const sec = document.getElementById("e" + id);
      const el = sec.querySelector(sec.dataset.frame === "device" ? ".device__screen" : ".fx-stage");
      const r = el.getBoundingClientRect();
      const top = Math.max(0, r.top), bottom = Math.min(innerHeight - document.querySelector("#bar").offsetHeight, r.bottom);
      return { x: Math.max(0, r.left), y: top, width: Math.min(innerWidth, r.right) - Math.max(0, r.left), height: bottom - top };
    }, d.id);
    if (box.width < 50 || box.height < 50) continue;
    const png = await page.screenshot({ clip: box, type: "png" });
    await sharp(png).resize(640, 400, { fit: "contain", background: "#0D0E0B" }).webp({ quality: 78 }).toFile(join(dir, d.id + ".webp"));
  }
  await context.close();
  const ids = readdirSync(dir).filter((f) => /^\d\d\.webp$/.test(f)).map((f) => f.slice(0, 2)).sort();
  writeFileSync(join(dir, "index.js"), "// Written by qa/shoot.mjs --posters: ids that have a posters/NN.webp. Empty = CSS posters everywhere.\nwindow.LAB_POSTERS = " + JSON.stringify(ids) + ";\n");
  console.log(`posters: ${ids.length} (${ids.join(", ")})`);
}

const report = { url, date: new Date().toISOString(), widths, missing: [], page: pageProblems, effects, copy: null };

const browser = await chromium.launch({ headless: !argv.headed });
try {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const probe = await openPage(browser, 1440);
  const defs = (await probe.page.evaluate(() => LAB.qa.defs())).filter((d) => !wantIds || wantIds.includes(d.id));
  missing = await probe.page.evaluate(() => LAB.qa.missing());
  const addonsOk = await probe.page.evaluate(() => import("three/addons/math/ImprovedNoise.js").then(() => true, (e) => String(e)));
  if (addonsOk !== true) pageProblems.push("three/addons dynamic import failed: " + addonsOk);
  await probe.context.close();
  for (const d of defs) rec(d.id).name = d.name;
  report.missing = missing;
  if (argv.posters) await posters(browser, defs);
  for (const w of widths) await runWidth(browser, w, defs);
  if (!argv["no-320"]) await run320(browser, defs);
} finally {
  await browser.close();
}

writeFileSync(join(outDir, "report.json"), JSON.stringify(report, null, 2));
const ids = Object.keys(effects).sort();
const failed = ids.filter((id) => effects[id].problems.length);
console.log(`\nLab QA · ${ids.length} effect(s) · widths ${widths.join("/")}${argv["no-320"] ? "" : " + 320"} · ${missing.length} planned file(s) not built`);
for (const id of ids) {
  const e = effects[id];
  const head = `${id} ${e.name.padEnd(36).slice(0, 36)} gl≤${e.gl}  shots ${e.shots.length}`;
  console.log(e.problems.length ? `FAIL ${head}\n     - ${[...new Set(e.problems)].slice(0, 6).join("\n     - ")}` : `ok   ${head}${e.warnings.length ? `  (${e.warnings.length} warning${e.warnings.length > 1 ? "s" : ""})` : ""}`);
}
if (pageProblems.length) console.log("PAGE\n     - " + [...new Set(pageProblems)].slice(0, 10).join("\n     - "));
if (report.copy) console.log(`copy my picks: ${report.copy.ok ? "ok" : "FAIL"} (clipboard ${report.copy.clipboard}${report.copy.fallbackDialog ? ", fallback dialog" : ""})`);
console.log(`report: ${join(outDir, "report.json")} · screenshots: ${join(outDir, "<width>")}/`);
process.exitCode = failed.length || pageProblems.length ? 1 : 0;
