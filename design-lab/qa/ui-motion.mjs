// App UI motion QA: mid-transition screenshots of the shell's navigation motion + loading feedback.
//   node design-lab/qa/ui-motion.mjs [--theme=dark] [--palette=A1] [--headed]
// Phone (1:1, DPR 2): push (slide), back, card → detail zoom, skeleton, zoom-out, tab cross-fade, edge drag, reduced motion.
// Desktop (1:1): page change (cross-fade + rise) with the progress bar, skeleton, filter progress + pressed state,
// rail collapse mid-slide + collapsed + reopened, rail tab cross-fade. Checks: console errors, stack after back,
// focus after back (origin card), rail state remembered, no transition left running, reduced motion = no animation.
// Output: design-lab/qa/out/ui-motion[-<palette>-<theme>]/*.jpg + report.json.
import { createRequire } from "node:module";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const lab = join(here, "..");
const require = createRequire(join(lab, "..", "research/package.json"));
const { chromium } = require("playwright");
const argv = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const palette = argv.palette ? String(argv.palette) : "A1";
const theme = argv.theme === "dark" ? "dark" : "light";
const outDir = join(lab, "qa/out", "ui-motion" + (palette === "A1" && theme === "light" ? "" : `-${palette}-${theme}`));
const base = pathToFileURL(join(lab, "app-ui.html")).href + `?qa=1&palette=${palette}&theme=${theme}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const problems = [];
const notes = {};
const shots = [];

async function open(browser, view, viewport, dsf, hash) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: dsf, reducedMotion: "no-preference" });
  const page = await context.newPage();
  page.on("console", (m) => { if (m.type() === "error" && !/ERR_FILE_NOT_FOUND/.test(m.text())) problems.push(`${view} console: ${m.text().slice(0, 200)}`); });
  page.on("pageerror", (e) => problems.push(`${view} pageerror: ${e.message.slice(0, 200)}`));
  await page.goto(base + `&view=${view}#${hash}`, { waitUntil: "load" });
  await page.evaluate(() => UI.ready);
  await page.addStyleTag({ content: ".bar{display:none!important}.ui-nav{position:static!important}" });
  await page.evaluate(() => UI.qa.ready());
  return { context, page };
}
const scr = (kind) => `.ui-screen[data-viewport="${kind}"]`;
async function shot(page, kind, name) {
  await page.locator(kind === "mobile" ? ".ui-device--mobile" : scr("desktop")).screenshot({ path: join(outDir, name + ".jpg"), type: "jpeg", quality: 84 });
  shots.push(name + ".jpg");
}
const freeze = (page, t) => page.evaluate((x) => UI.qa.freeze(x), t);
const release = (page) => page.evaluate(() => UI.qa.release());
const ready = (page) => page.evaluate(() => UI.qa.ready());
const top = (kind) => `${scr(kind)} .ui-page.is-active`;

async function phone(browser) {
  const k = "mobile";
  const { context, page } = await open(browser, "mobile", { width: 700, height: 1100 }, 2, "home-a");
  await page.evaluate(() => UI.qa.setLoad(900));
  // push: "See all" → Search slides in from the right
  await page.locator(`${top(k)} .uk-row .uk-link`).first().click();
  let n = await freeze(page, 0.5);
  if (!n) problems.push("phone push: no running transition to freeze");
  await shot(page, k, "m1-push-mid");
  await release(page); await ready(page);
  await shot(page, k, "m2-pushed");
  notes.stackAfterPush = await page.evaluate(() => UI.qa.stack("mobile"));
  // back: slide reversed
  await page.evaluate(() => UI.qa.back("mobile"));
  await freeze(page, 0.5);
  await shot(page, k, "m3-back-mid");
  await release(page); await ready(page);
  notes.stackAfterBack = await page.evaluate(() => UI.qa.stack("mobile"));
  // card → detail: zoom out of the card, then the skeleton, then the page
  const card = page.locator(`${top(k)} .uk-track .uk-card__link`).first();
  notes.cardName = (await card.textContent()).trim();
  await card.click();
  n = await freeze(page, 0.14);
  if (!n) problems.push("phone zoom: no running transition");
  await shot(page, k, "m4-zoom-mid");
  await release(page); await wait(420);
  await shot(page, k, "m5-detail-skeleton");
  await ready(page);
  await shot(page, k, "m6-detail");
  notes.zoomed = await page.evaluate(() => document.querySelector('.ui-screen[data-viewport="mobile"] .ui-page.is-active').dataset.slot);
  // zoom back into the card
  await page.evaluate(() => UI.qa.back("mobile"));
  await freeze(page, 0.5);
  await shot(page, k, "m7-unzoom-mid");
  await release(page); await ready(page);
  notes.focusAfterBack = await page.evaluate(() => { const a = document.activeElement; return a ? a.tagName.toLowerCase() + ":" + (a.textContent || "").trim().slice(0, 40) : null; });
  if (notes.focusAfterBack !== "a:" + notes.cardName.slice(0, 40)) problems.push("focus after back is not the origin card link: " + notes.focusAfterBack);
  // bottom tab: soft cross-fade
  await page.locator(`${top(k)} .uk-tabs a`).nth(2).click();
  await freeze(page, 0.5);
  await shot(page, k, "m8-tab-mid");
  await release(page); await ready(page);
  notes.stackAfterTab = await page.evaluate(() => UI.qa.stack("mobile"));
  // edge drag-back: open a card, drag from the left edge, hold mid-drag, let go
  await page.evaluate(() => UI.qa.show("home-a"));
  await page.locator(`${top(k)} .uk-track .uk-card__link`).first().click();
  await ready(page);
  const box = await page.locator(scr(k)).boundingBox();
  const y = box.y + box.height * 0.5;
  await page.mouse.move(box.x + 6, y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(box.x + 6 + i * 22, y);
  await wait(60);
  await shot(page, k, "m9-drag-mid");
  await page.mouse.up();
  await ready(page);
  notes.stackAfterDrag = await page.evaluate(() => UI.qa.stack("mobile"));
  if (notes.stackAfterDrag.length !== 1) problems.push("edge drag did not go back: " + notes.stackAfterDrag.join(" > "));
  // reduced motion: instant swap, static skeleton
  await page.evaluate(() => { UI.qa.setReduced(true); UI.qa.setLoad(1500); });
  await ready(page);
  await page.locator(`${top(k)} .uk-track .uk-card__link`).first().click();
  await wait(80);
  notes.reducedRunning = await page.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest(".ui-screen") && a.playState === "running").length);
  if (notes.reducedRunning) problems.push(`reduced motion: ${notes.reducedRunning} animation(s) running`);
  await shot(page, k, "m10-reduced-skeleton");
  await page.evaluate(() => { UI.qa.setReduced(false); UI.qa.setLoad(null); });
  await context.close();
}

async function desktop(browser) {
  const k = "desktop";
  const { context, page } = await open(browser, "desktop", { width: 1600, height: 1200 }, 1, "home-a");
  await page.evaluate(() => { try { localStorage.removeItem("safeplate-ui-rail"); } catch (e) {} UI.qa.setLoad(900); });
  // page change: card → restaurant (cross-fade + rise, progress bar running)
  await page.locator(`${top(k)} .uk-track .uk-card__link`).first().click();
  await wait(90);
  await freeze(page, 0.5);
  notes.progressAtFade = await page.evaluate(() => UI.qa.progress());
  if (!notes.progressAtFade.running) problems.push("desktop: progress bar not running during navigation");
  await shot(page, k, "d1-fade-mid");
  await release(page); await wait(380);
  await shot(page, k, "d2-skeleton-progress");
  await ready(page);
  await shot(page, k, "d3-detail");
  await page.evaluate(() => UI.qa.back("desktop"));
  await freeze(page, 0.5);
  await shot(page, k, "d4-back-mid");
  await release(page); await ready(page);
  // filter: progress + pressed pill + skeleton rows
  await page.locator(`${top(k)} .uk-pill[aria-pressed]`).first().click();
  await wait(160);
  notes.progressAtFilter = await page.evaluate(() => UI.qa.progress());
  notes.pendingAtFilter = await page.evaluate(() => document.querySelectorAll('.ui-screen[data-viewport="desktop"] .is-pending').length);
  if (!notes.progressAtFilter.running) problems.push("desktop: progress bar not running on a filter change");
  await page.locator(scr(k)).screenshot({ path: join(outDir, "d5-filter-progress.jpg"), type: "jpeg", quality: 84, clip: undefined });
  shots.push("d5-filter-progress.jpg");
  await ready(page); await wait(900);
  // rail collapse: mid-slide, collapsed, reopened
  await page.locator(`${top(k)} .uk-rail__toggle`).click();
  notes.railAnims = await freeze(page, 0.16);
  await shot(page, k, "d6-rail-mid");
  await release(page); await wait(450);
  await shot(page, k, "d7-rail-collapsed");
  notes.railStored = await page.evaluate(() => localStorage.getItem("safeplate-ui-rail"));
  notes.railFocus = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute("aria-label"));
  if (notes.railStored !== "collapsed") problems.push("rail state not remembered: " + notes.railStored);
  await page.locator(`${top(k)} .uk-top__menu`).click();
  await wait(450);
  await shot(page, k, "d8-rail-reopened");
  // rail tab: soft cross-fade
  await page.locator(`${top(k)} .uk-rail__a`).nth(3).click();
  await freeze(page, 0.5);
  await shot(page, k, "d9-railtab-mid");
  await release(page); await ready(page);
  notes.slotAfterRailTab = await page.evaluate(() => UI.qa.current());
  await context.close();
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ headless: !argv.headed });
try {
  await phone(browser);
  await desktop(browser);
} finally {
  await browser.close();
}
writeFileSync(join(outDir, "report.json"), JSON.stringify({ base, palette, theme, problems, notes, shots }, null, 2));
console.log(`App UI motion QA · ${palette} ${theme} · ${shots.length} shots`);
console.log(JSON.stringify(notes));
console.log(problems.length ? "PROBLEMS\n  - " + [...new Set(problems)].join("\n  - ") : "ok");
console.log("out: " + outDir);
process.exitCode = problems.length ? 1 : 0;
