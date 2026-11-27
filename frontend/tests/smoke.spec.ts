/**
 * Smoke checks axe can't see: no console errors or page errors, no sideways scrolling
 * (WCAG 1.4.10 reflow; the map may pan inside its own box), and the viewer renders live iframes.
 */
import { expect, test } from "@playwright/test";

const SECTIONS = ["nav", "home", "nearby", "detail", "alerts"] as const;
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

test.beforeEach(async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", (r) => r.fulfill({ contentType: "image/png", body: PNG }));
});

for (const s of SECTIONS) {
  for (const v of ["A", "B", "C"]) {
    test(`smoke ${s}/${v}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await page.goto(`/style-lab/preview/${s}/${v}`);
      await expect(page.locator("h1").first()).toBeAttached();
      await page.mouse.wheel(0, 1600);
      await page.waitForTimeout(900);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, "horizontal overflow (px)").toBeLessThanOrEqual(1);
      expect(errors).toEqual([]);
    });
  }
}

test("viewer renders 3 variant cards with live iframes per section", async ({ page }) => {
  await page.goto("/style-lab?tab=nearby");
  await expect(page.getByRole("button", { name: /Choose [ABC]/ })).toHaveCount(3);
  await expect(page.locator("iframe").first()).toBeAttached();
});

test("reflow at 320px: no sideways scrolling in previews", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const s of SECTIONS) {
    for (const v of ["A", "B", "C"]) {
      await page.goto(`/style-lab/preview/${s}/${v}?theme=light`);
      await page.waitForTimeout(400);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${s}/${v} overflow at 320px`).toBeLessThanOrEqual(1);
    }
  }
});
