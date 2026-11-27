/**
 * FX library gate: every component preview (/fx/view/<ID>) at desktop 1440×900 and mobile 390×844
 * (Playwright projects), with motion (after entrance animations settle) and with reduced motion
 * (OS emulation + the lab override): axe-core WCAG 2.2 A/AA + best practices = 0 violations, no
 * console/page errors, no sideways scrolling, an h1 present, and no `cursor: none` anywhere.
 * Filter with FX_IDS="H01,E05" to check only some components.
 * OSM tiles are stubbed so tests never load real tiles.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "../src/fx");
const ALL = ["heroes", "nav", "effects", "features"].flatMap((fam) =>
  existsSync(join(ROOT, fam)) ? readdirSync(join(ROOT, fam)).filter((d) => existsSync(join(ROOT, fam, d, "meta.ts"))) : [],
);
const ONLY = (process.env.FX_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const IDS = ONLY.length ? ALL.filter((id) => ONLY.includes(id)) : ALL;
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const COMBOS = [["D1", 1, "dark"], ["A2", 2, "light"], ["D2", 3, "light"], ["A3", 4, "dark"], ["D3", 5, "dark"], ["A1", 6, "light"], ["A4", 1, "light"]] as const;

test.beforeEach(async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", (r) => r.fulfill({ contentType: "image/png", body: PNG }));
});

async function audit(page: Page) {
  const raw = (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations;
  // WCAG 2.5.8 "equivalent" exception for overlapping map markers (same action in the 44 px list).
  const violations = raw
    .map((v) => (v.id === "target-size" ? { ...v, nodes: v.nodes.filter((n) => !String(n.target).includes("leaflet-marker-icon")) } : v))
    .filter((v) => v.nodes.length);
  const report = violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n    ${v.nodes.slice(0, 4).map((n) => n.target.join(" ")).join("\n    ")}`).join("\n");
  expect(violations, report).toEqual([]);
}

async function checks(page: Page, errors: string[]) {
  await expect(page.locator("h1").first()).toBeAttached();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "horizontal overflow (px)").toBeLessThanOrEqual(1);
  const hidden = await page.evaluate(() => [...document.querySelectorAll("*")].filter((el) => getComputedStyle(el).cursor === "none").length);
  expect(hidden, "elements with cursor: none (native cursor must stay visible)").toBe(0);
  expect(errors.filter((e) => !/Download the React DevTools/.test(e))).toEqual([]);
}

IDS.forEach((id, i) => {
  const [pal, type, theme] = COMBOS[i % COMBOS.length]!;
  test(`${id} · motion · ${pal}/${type}/${theme}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto(`/fx/view/${id}?palette=${pal}&type=${type}&theme=${theme}`);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(3000);
    await audit(page);
    await page.mouse.wheel(0, 1400);
    await page.waitForTimeout(1200);
    await audit(page);
    await checks(page, errors);
  });
  test(`${id} · reduced motion · ${pal}/${type}/${theme}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/fx/view/${id}?palette=${pal}&type=${type}&theme=${theme}&rm=1`);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(900);
    await audit(page);
    await checks(page, errors);
  });
});

test("reflow at 320 px: no sideways scrolling", async ({ page }) => {
  test.skip(test.info().project.name !== "mobile", "mobile project only");
  await page.setViewportSize({ width: 320, height: 720 });
  for (const id of IDS) {
    await page.goto(`/fx/view/${id}?theme=light`);
    await page.waitForTimeout(700);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${id} overflow at 320px`).toBeLessThanOrEqual(1);
  }
});

for (const tab of ["heroes", "nav", "effects", "features", "color", "type"]) {
  test(`lab tab ${tab}`, async ({ page }) => {
    test.skip(!!ONLY.length, "component filter active");
    await page.goto(`/fx?tab=${tab}`);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(400);
    const raw = (await new AxeBuilder({ page }).withTags(TAGS).exclude("iframe").analyze()).violations;
    expect(raw.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
}

test("composer", async ({ page }) => {
  test.skip(!!ONLY.length, "component filter active");
  await page.goto(`/fx/composer`);
  await page.waitForLoadState("networkidle");
  const raw = (await new AxeBuilder({ page }).withTags(TAGS).exclude("iframe").analyze()).violations;
  expect(raw.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});
