/**
 * axe-core gate (WCAG 2.2 A/AA + best practices): Style Lab viewer and every preview, at
 * desktop (1440×900) and mobile (390×844) via the Playwright projects. Each preview is checked
 * twice: default settings with motion (after entrance animations settle), and a rotating
 * palette/type/theme combination with reduced motion (so every scroll-revealed element is
 * visible and contrast-checked). OSM tiles are stubbed so tests never load real tiles.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const SECTIONS = ["nav", "home", "nearby", "detail", "alerts"] as const;
const VARIANTS = ["A", "B", "C"] as const;
const TABS = ["foundations", ...SECTIONS];
const COMBOS: [number, string, string][] = [
  [1, "B", "dark"], [2, "C", "light"], [3, "A", "dark"], [4, "B", "light"], [5, "C", "dark"],
  [1, "C", "light"], [2, "A", "dark"], [3, "B", "light"], [4, "C", "dark"], [5, "A", "light"],
];
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

test.beforeEach(async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", (r) => r.fulfill({ contentType: "image/png", body: PNG }));
});

async function audit(page: Page, exclude?: string) {
  let b = new AxeBuilder({ page }).withTags(TAGS);
  if (exclude) b = b.exclude(exclude);
  const raw = (await b.analyze()).violations;
  // WCAG 2.5.8 "equivalent" exception: overlapping map markers are allowed because the result
  // list on the same page offers the same action with 44px targets (see ACCESSIBILITY.md).
  const violations = raw
    .map((v) => (v.id === "target-size" ? { ...v, nodes: v.nodes.filter((n) => !String(n.target).includes("leaflet-marker-icon")) } : v))
    .filter((v) => v.nodes.length);
  const report = violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n    ${v.nodes.slice(0, 4).map((n) => n.target.join(" ")).join("\n    ")}`).join("\n");
  expect(violations, report).toEqual([]);
}

let i = 0;
for (const s of SECTIONS) {
  for (const v of VARIANTS) {
    const combo = COMBOS[i++ % COMBOS.length]!;
    test(`preview ${s}/${v} · palette 1 A light · motion`, async ({ page }) => {
      await page.goto(`/style-lab/preview/${s}/${v}?palette=1&type=A&theme=light`);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(2500);
      await audit(page);
    });
    test(`preview ${s}/${v} · palette ${combo[0]} ${combo[1]} ${combo[2]} · reduced motion`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/style-lab/preview/${s}/${v}?palette=${combo[0]}&type=${combo[1]}&theme=${combo[2]}`);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(800);
      await audit(page);
    });
  }
}

for (const tab of TABS) {
  for (const theme of ["light", "dark"]) {
    test(`viewer tab ${tab} · ${theme}`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("sp-lab-settings", JSON.stringify({ palette: 1, type: "A", theme: t })), theme);
      await page.goto(`/style-lab?tab=${tab}`);
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(500);
      // Iframe contents are the previews, audited directly above.
      await audit(page, "iframe");
    });
  }
}
