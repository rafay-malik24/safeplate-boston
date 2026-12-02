// App UI options QA: screenshots + checks for every registered screen in design-lab/app-ui.html.
//   node design-lab/qa/ui-shoot.mjs [--ids=home-a,search] [--palette=A1] [--theme=light|dark] [--out=<dir>] [--no-axe] [--headed]
// Per screen: the 1440 × 900 page with both frames (+ checks + axe), the desktop frame at 1:1 (top, middle, end
// of its own scroller), the phone frame at 1:1 (top, middle, end), and the phone at 320 wide. Checks: console
// errors, horizontal overflow inside each frame (390 and 320), anything cut by a frame edge, elements added to
// <body>, axe on the page. Plus: the page itself at 390, Copy my picks, Type/Icons switchers.
// Output: design-lab/qa/out/ui-<ids|all>[-<palette>-<theme>]/ (jpg) + report.json. Playwright + axe-core from research/.
import { createRequire } from "node:module";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const lab = join(here, "..");
const repo = join(lab, "..");
const require = createRequire(join(repo, "research/package.json"));
const { chromium } = require("playwright");
const axePath = require.resolve("axe-core/axe.min.js");

const argv = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const wantIds = argv.ids ? String(argv.ids).split(",").map((s) => s.trim().toLowerCase()) : null;
const palette = argv.palette ? String(argv.palette) : "A1";
const theme = argv.theme === "dark" ? "dark" : "light";
const tag = palette === "A1" && theme === "light" ? "" : `-${palette}-${theme}`;
const outDir = argv.out ? String(argv.out) : join(lab, "qa/out", "ui-" + (wantIds ? wantIds.join("-") : "all") + tag);
const base = pathToFileURL(join(lab, "app-ui.html")).href + `?qa=1&palette=${palette}&theme=${theme}`;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const screens = {}; // id → { title, problems, warnings, shots }
const pageProblems = [];
const rec = (id) => (screens[id] ??= { title: "", problems: [], warnings: [], shots: [] });
const report = { base, date: new Date().toISOString(), palette, theme, page: pageProblems, screens, axe: {}, copy: null, switchers: null, page390: null };

/* Runs in the page: isolation checks for one frame. */
function frameCheck(kind) {
  const out = { overflowX: 0, cut: [], bodyExtras: [], error: null, mounted: true };
  const screen = document.querySelector(`.ui-screen[data-viewport="${kind}"]`);
  if (!screen || screen.closest("[hidden]")) { out.mounted = false; return out; }
  const page = screen.querySelector(".ui-page.is-active") || screen;
  const sc = page.querySelector(".ui-scroll");
  out.overflowX = Math.max(0, sc.scrollWidth - sc.clientWidth);
  const err = page.querySelector(".ui-error");
  if (err) out.error = err.textContent;
  const F = screen.getBoundingClientRect();
  const s = F.width / screen.offsetWidth || 1; // frame scale (desktop is scaled to fit)
  const inter = (a, b) => { const r = { left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) }; return r.right - r.left > 0.5 && r.bottom - r.top > 0.5 ? r : null; };
  const hidden = (el) => { for (let a = el; a && a !== screen; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.05) return true; } return false; };
  const containsFixed = (cs) => cs.transform !== "none" || cs.filter !== "none" || /layout|paint|strict|content/.test(cs.contain);
  // visible box: clipped by every overflow ancestor between the element and the screen (not the screen itself)
  const visible = (el) => {
    const b = el.getBoundingClientRect();
    if (b.width < 2 * s || b.height < 2 * s) return null; // sr-only
    let r = { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
    let fixed = getComputedStyle(el).position === "fixed";
    for (let a = el.parentElement; a && a !== screen; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (fixed) { if (containsFixed(cs)) fixed = false; else continue; }
      if (cs.overflowX !== "visible" || cs.overflowY !== "visible") { r = inter(r, a.getBoundingClientRect()); if (!r) return null; }
      if (cs.position === "fixed") fixed = true;
    }
    return r;
  };
  const hasText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const interactive = (el) => /^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL|IMG)$/.test(el.tagName);
  for (const el of page.querySelectorAll(".ui-root *")) {
    if (!(hasText(el) || interactive(el)) || hidden(el)) continue;
    const r = visible(el);
    if (!r) continue;
    if (r.left < F.left - 1 || r.right > F.right + 1 || r.top < F.top - 1 || r.bottom > F.bottom + 1) {
      out.cut.push(`${el.tagName.toLowerCase()}${typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/)[0] : ""} "${(el.textContent || el.getAttribute("aria-label") || el.getAttribute("alt") || "").trim().slice(0, 30)}" @${Math.round((r.left - F.left) / s)},${Math.round((r.top - F.top) / s)} ${Math.round((r.right - r.left) / s)}×${Math.round((r.bottom - r.top) / s)}`);
    }
  }
  out.cut = out.cut.slice(0, 6);
  out.pages = screen.querySelectorAll(".ui-page").length;
  out.skeleton = !!screen.querySelector(".ui-skel-layer");
  const known = window.__qaBody || [];
  out.bodyExtras = [...document.body.children].filter((c) => !known.includes(c) && c.tagName !== "SCRIPT").map((c) => c.tagName.toLowerCase() + "." + (c.className || ""));
  return out;
}

function absorb(id, label, c) {
  const e = rec(id);
  if (!c.mounted) return;
  if (c.error) e.problems.push(`${label}: mount error: ${c.error}`);
  if (c.overflowX > 0) e.problems.push(`${label}: horizontal overflow ${c.overflowX}px inside the frame`);
  for (const s of c.cut) e.problems.push(`${label}: cut by the frame edge: ${s}`);
  for (const s of c.bodyExtras) e.problems.push(`${label}: element appended to <body>: ${s}`);
  if (c.skeleton) e.problems.push(`${label}: skeleton still showing after ready`);
}

async function openPage(browser, { viewport, dsf = 1, view = "both", hash = "", mobile = false }) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: dsf, isMobile: mobile, hasTouch: mobile, reducedMotion: "no-preference" });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  const page = await context.newPage();
  const state = { current: "page", w: viewport.width };
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const loc = msg.location()?.url || "";
    if (/ERR_FILE_NOT_FOUND/.test(msg.text()) && /\/design-lab\/ui\//.test(loc)) return; // screen file not built yet
    const text = `${state.w} console: ${msg.text().slice(0, 240)}${loc ? " (" + loc.split("/").slice(-2).join("/") + ")" : ""}`;
    if (state.current === "page") pageProblems.push(text); else rec(state.current).problems.push(text);
  });
  page.on("pageerror", (err) => {
    const text = `${state.w} pageerror: ${err.message.slice(0, 240)}`;
    if (state.current === "page") pageProblems.push(text); else rec(state.current).problems.push(text);
  });
  await page.goto(base + `&view=${view}` + (hash ? "#" + hash : ""), { waitUntil: "load" });
  await page.evaluate(() => UI.ready);
  await page.evaluate(() => { window.__qaBody = [...document.body.children]; });
  return { context, page, state };
}

async function shotEl(page, sel, file, id) {
  const el = page.locator(sel).first();
  await el.screenshot({ path: join(outDir, file), type: "jpeg", quality: 84 });
  if (id) rec(id).shots.push(file);
}
const show = (page, id) => page.evaluate((i) => UI.qa.show(i), id);
// QA only: load every frame image now (lazy images inside nested scrollers can lag the shot) and hide the picks bar
const settle = async (page, ms = 500) => {
  await page.evaluate(async () => {
    document.querySelectorAll(".ui-screen img[loading=lazy]").forEach((i) => { i.loading = "eager"; });
    await Promise.race([Promise.all([...document.querySelectorAll(".ui-screen img")].map((i) => (i.complete ? 0 : i.decode().catch(() => 0)))), new Promise((r) => setTimeout(r, 3000))]);
    await document.fonts.ready;
  });
  await wait(ms);
};
const hideBar = (page) => page.addStyleTag({ content: ".bar{display:none!important}.ui-nav{position:static!important}" });

/* Pass A: 1440 × 900, both frames side by side: page shot, checks top/mid/end, axe */
async function overview(browser, ids) {
  const { context, page, state } = await openPage(browser, { viewport: { width: 1440, height: 900 }, view: "both", hash: ids[0] });
  const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (ov > 0) pageProblems.push(`1440: page overflows horizontally by ${ov}px`);
  if (!argv["no-axe"]) await page.addScriptTag({ path: axePath });
  for (const id of ids) {
    state.current = id;
    await show(page, id);
    await settle(page, 700);
    await page.screenshot({ path: join(outDir, `${id}-page.jpg`), type: "jpeg", quality: 80 });
    rec(id).shots.push(`${id}-page.jpg`);
    for (const [pos, p] of [["top", 0], ["mid", 0.5], ["end", "end"]]) {
      for (const kind of ["desktop", "mobile"]) {
        await page.evaluate(([k, x]) => UI.qa.scroll(k, x), [kind, p]);
      }
      await wait(250);
      for (const kind of ["desktop", "mobile"]) absorb(id, `both/${kind} ${pos}`, await page.evaluate(frameCheck, kind));
    }
    for (const kind of ["desktop", "mobile"]) await page.evaluate((k) => UI.qa.scroll(k, 0), kind);
    if (!argv["no-axe"]) {
      const res = await page.evaluate(async () => {
        const r = await axe.run(document, { resultTypes: ["violations"], preload: false });
        return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, targets: v.nodes.slice(0, 3).map((n) => n.target.join(" ")) }));
      });
      report.axe[id] = res;
      for (const v of res) rec(id).problems.push(`axe ${v.id} (${v.impact}, ${v.nodes}): ${v.help} — ${v.targets.join(" | ")}`);
    }
  }
  state.current = "page";

  // Copy my picks
  const id0 = ids[0];
  await page.evaluate((i) => { UI.qa.setPick("ui:" + i, true); UI.qa.setNote("ui:" + i, "keep the chips, calmer banner"); }, id0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click("#bar-copy");
  await wait(400);
  const copied = await page.evaluate(() => UI.qa.lastCopied);
  let clip = null;
  try { clip = await page.evaluate(() => navigator.clipboard.readText()); } catch { clip = null; }
  const ok = /Palette viewed: A1 Stainless · light|Palette viewed: \w+ /.test(copied) && copied.includes(`[${id0}] — keep the chips, calmer banner`);
  report.copy = { ok, clipboard: clip == null ? "unreadable" : clip.replace(/\r\n/g, "\n") === copied ? "matches" : "differs", text: copied };
  if (!ok) pageProblems.push("copy my picks: text is missing the palette line or the pick + note");
  await page.screenshot({ path: join(outDir, "_copied.jpg"), type: "jpeg", quality: 80 });
  if (await page.evaluate(() => document.querySelector("#copy-dialog").open)) await page.keyboard.press("Escape");

  // switchers: Type remounts with the new font vars; Icons repaint app glyphs in place
  await page.selectOption("#ctl-type", "T3");
  await wait(1200);
  await page.selectOption("#ctl-icons", "I5");
  await wait(300);
  const sw = await page.evaluate(() => {
    const t = LAB_TYPE_ICONS.type.find((x) => x.id === "T3"), s = LAB_TYPE_ICONS.icons.find((x) => x.id === "I5");
    const svg = document.querySelector('.ui-screen svg[data-lab-icon="home"]') || document.querySelector('.ui-screen svg[data-lab-icon="search"]');
    return {
      font: getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() === t.display.stack,
      icon: !!svg && svg.getAttribute("viewBox") === s.viewBox && svg.getAttribute("fill") === "currentColor",
      remounted: !!document.querySelector(".ui-screen .uk-app, .ui-screen .ui-missing"),
    };
  });
  report.switchers = sw;
  if (!sw.font || !sw.icon || !sw.remounted) pageProblems.push("switchers: " + JSON.stringify(sw));
  await page.screenshot({ path: join(outDir, "_switch-T3-I5.jpg"), type: "jpeg", quality: 80 });
  await context.close();
}

/* Pass B: desktop frame at 1:1 (window wide enough for scale 1) */
async function desktopFull(browser, ids) {
  const { context, page, state } = await openPage(browser, { viewport: { width: 1600, height: 1200 }, view: "desktop", hash: ids[0] });
  await hideBar(page);
  for (const id of ids) {
    state.current = id;
    await show(page, id);
    await settle(page, 600);
    const scale = await page.evaluate(() => { const s = document.querySelector('.ui-screen[data-viewport="desktop"]'); return s.getBoundingClientRect().width / s.offsetWidth; });
    if (Math.abs(scale - 1) > 0.01) rec(id).warnings.push(`desktop frame not 1:1 (${scale.toFixed(3)})`);
    for (const [pos, p] of [["top", 0], ["mid", 0.5], ["end", "end"]]) {
      await page.evaluate((x) => UI.qa.scroll("desktop", x), p);
      await wait(350);
      await shotEl(page, '.ui-screen[data-viewport="desktop"]', `${id}-desktop-${pos}.jpg`, id);
      absorb(id, `desktop ${pos}`, await page.evaluate(frameCheck, "desktop"));
    }
  }
  await context.close();
}

/* Pass C: phone frame at 1:1 (DPR 2), then the phone at 320 wide */
async function phoneFull(browser, ids) {
  const { context, page, state } = await openPage(browser, { viewport: { width: 700, height: 1100 }, dsf: 2, view: "mobile", hash: ids[0] });
  await hideBar(page);
  for (const id of ids) {
    state.current = id;
    await show(page, id);
    await settle(page, 600);
    for (const [pos, p] of [["top", 0], ["mid", 0.5], ["end", "end"]]) {
      await page.evaluate((x) => UI.qa.scroll("mobile", x), p);
      await wait(350);
      await shotEl(page, '.ui-device--mobile', `${id}-mobile-${pos}.jpg`, id);
      absorb(id, `390 ${pos}`, await page.evaluate(frameCheck, "mobile"));
    }
    await page.evaluate(() => UI.qa.phone(320));
    await settle(page, 400);
    for (const [pos, p] of [["top", 0], ["mid", 0.5], ["end", "end"]]) {
      await page.evaluate((x) => UI.qa.scroll("mobile", x), p);
      await wait(250);
      absorb(id, `320 ${pos}`, await page.evaluate(frameCheck, "mobile"));
      if (pos === "top") await shotEl(page, ".ui-device--mobile", `${id}-mobile320-top.jpg`, id);
    }
    await page.evaluate(() => UI.qa.phone(390));
  }
  await context.close();
}

/* Pass D: the options page itself on a 390 phone (stacked frames, no page overflow) */
async function page390(browser, ids) {
  const { context, page } = await openPage(browser, { viewport: { width: 390, height: 844 }, dsf: 2, mobile: true, view: "both", hash: ids[0] });
  await settle(page, 500);
  const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  report.page390 = { overflowX: ov };
  if (ov > 0) pageProblems.push(`390: options page overflows horizontally by ${ov}px`);
  await page.screenshot({ path: join(outDir, "_page-390.jpg"), type: "jpeg", quality: 78, fullPage: false });
  await context.close();
}

const browser = await chromium.launch({ headless: !argv.headed });
try {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const probe = await openPage(browser, { viewport: { width: 1440, height: 900 } });
  const all = await probe.page.evaluate(() => UI.qa.slots());
  report.missing = await probe.page.evaluate(() => UI.qa.missing());
  await probe.context.close();
  const ids = all.filter((s) => s.built && (!wantIds || wantIds.includes(s.id))).map((s) => s.id);
  for (const s of all) if (ids.includes(s.id)) rec(s.id).title = s.title;
  if (!ids.length) throw new Error("no registered screens match " + (wantIds || []).join(","));
  await overview(browser, ids);
  await desktopFull(browser, ids);
  await phoneFull(browser, ids);
  await page390(browser, ids);
} finally {
  await browser.close();
}

writeFileSync(join(outDir, "report.json"), JSON.stringify(report, null, 2));
const ids = Object.keys(screens);
const failed = ids.filter((id) => screens[id].problems.length);
console.log(`\nApp UI QA · ${ids.length} screen(s) · ${palette} ${theme} · ${report.missing.length} file(s) not built yet`);
for (const id of ids) {
  const e = screens[id];
  const head = `${id.padEnd(14)} ${e.title.padEnd(28).slice(0, 28)} shots ${e.shots.length}`;
  console.log(e.problems.length ? `FAIL ${head}\n     - ${[...new Set(e.problems)].slice(0, 10).join("\n     - ")}` : `ok   ${head}${e.warnings.length ? `  (${e.warnings.join("; ")})` : ""}`);
}
if (pageProblems.length) console.log("PAGE\n     - " + [...new Set(pageProblems)].slice(0, 10).join("\n     - "));
console.log(`copy my picks: ${report.copy?.ok ? "ok" : "FAIL"} (clipboard ${report.copy?.clipboard}) · switchers: ${JSON.stringify(report.switchers)} · page at 390: overflow ${report.page390?.overflowX}px`);
console.log(`report: ${join(outDir, "report.json")}`);
process.exitCode = failed.length || pageProblems.length ? 1 : 0;
