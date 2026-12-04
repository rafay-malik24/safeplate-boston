/**
 * The trial Lottie animations (docs/ANIMATION_CREDITS.md) at desktop 1440×900 and phone 390×844: no search results,
 * all caught up (Following → Alerts) and the full-page error. Each renders a fixed aria-hidden box next to visible
 * text, plays once and rests without console errors, and axe stays at 0. Under reduced motion (OS or the in-app
 * switch) each draws one still frame and never plays. The locating loop is not wired into the app yet; its 10 s cap
 * is checked in the /dev/ui gallery.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const PW = "correct horse battery staple";
const TOP = "#main .sp-layer:not(.is-parked):not([inert])";
const top = (page: Page) => page.locator(TOP);

type Spot = "no-results" | "all-caught-up" | "offline";
const SPOTS: Spot[] = ["no-results", "all-caught-up", "offline"];

test.beforeEach(async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", (r) => r.abort());
});

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  return () => errors.filter((e) => !/Download the React DevTools|net::ERR_FAILED/.test(e));
}

async function calm(page: Page) {
  await page.evaluate(async () => {
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    for (let i = 0; i < 3; i++) {
      await frame();
      const running = document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getComputedTiming().iterations !== Infinity);
      if (!running.length) break;
      await Promise.all(running.map((a) => a.finished.catch(() => undefined)));
    }
  });
}

async function settled(page: Page) {
  await expect(top(page)).toHaveCount(1);
  await expect(top(page).locator(".sp-scroll__content h1").first()).toBeAttached();
  await expect(top(page).locator(".sp-screen__skel")).toHaveCount(0);
  await expect(page.locator("#main .sp-layer:not(.is-parked)")).toHaveCount(1);
  await calm(page);
  await page.waitForTimeout(200);
}

async function audit(page: Page, label: string) {
  await calm(page);
  const violations = (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations;
  const report = violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n    ${v.nodes.slice(0, 4).map((n) => n.target.join(" ")).join("\n    ")}`).join("\n");
  expect(violations, `${label}\n${report}`).toEqual([]);
}

async function signIn(page: Page) {
  await page.goto("/login?latency=0");
  await settled(page);
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByLabel("Password", { exact: true }).fill(PW);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL(/\/account$/);
  await settled(page);
}

/** opens the state behind a spot and returns its animation box plus the visible text that carries the meaning */
async function open(page: Page, spot: Spot): Promise<{ box: Locator; text: Locator; size: number }> {
  if (spot === "no-results") {
    await page.goto("/search?q=zzzzqq&latency=0");
    await settled(page);
    const empty = top(page).locator(".sr-empty");
    return { box: empty.locator(".uk-lottie"), text: empty.getByText("No kitchens match “zzzzqq”"), size: 96 };
  }
  if (spot === "all-caught-up") {
    await signIn(page);
    await page.goto("/following?latency=0");
    await settled(page);
    await expect(top(page).locator(".fo-caught")).toHaveCount(0); // unread alerts: no check yet
    await top(page).getByRole("button", { name: "Mark all read" }).click();
    const note = top(page).locator(".fo-caught");
    return { box: note.locator(".uk-lottie"), text: note.getByText("All caught up"), size: 28 };
  }
  await page.goto("/search?mockError=search&latency=0");
  await settled(page);
  const err = top(page).locator(".uk-empty--error").filter({ hasText: "Results didn't load" });
  return { box: err.locator(".uk-lottie"), text: err.getByText("Results didn't load"), size: 40 };
}

async function expectBox(box: Locator, text: Locator, size: number) {
  await expect(box).toHaveCount(1);
  await expect(box).toHaveAttribute("aria-hidden", "true");
  await expect(text).toBeVisible();
  const r = await box.boundingBox();
  expect(r && Math.round(r.width) === size && Math.round(r.height) === size, `box is ${size}×${size}`).toBe(true);
  await expect(box.locator("svg")).toHaveCount(1);
  expect(await box.locator("a, button, [tabindex]").count()).toBe(0);
}

for (const spot of SPOTS) {
  test(`lottie ${spot}: aria-hidden fixed box beside its text, plays once and rests, axe 0, no console errors`, async ({ page }) => {
    const errors = watchErrors(page);
    const { box, text, size } = await open(page, spot);
    await expectBox(box, text, size);
    await expect(box).toHaveAttribute("data-lottie", /^(playing|done)$/);
    await expect(box).toHaveAttribute("data-lottie", "done", { timeout: 5_000 });
    await audit(page, `lottie ${spot}`);
    expect(errors()).toEqual([]);
  });
}

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  for (const spot of SPOTS) {
    test(`lottie ${spot}: one still frame, never plays (OS setting)`, async ({ page }) => {
      const errors = watchErrors(page);
      const { box, text, size } = await open(page, spot);
      await expectBox(box, text, size);
      await expect(box).toHaveAttribute("data-lottie", "still");
      const a = await box.innerHTML();
      await page.waitForTimeout(600);
      expect(await box.innerHTML(), "the frame does not change").toBe(a);
      await expect(box).toHaveAttribute("data-lottie", "still");
      await audit(page, `lottie ${spot} reduced`);
      expect(errors()).toEqual([]);
    });
  }
});

test("lottie: the in-app Reduce motion switch also shows a still frame (dark theme)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("safeplate-prefs", JSON.stringify({ theme: "dark", reduceMotion: true })));
  const errors = watchErrors(page);
  const { box, text, size } = await open(page, "offline");
  await expectBox(box, text, size);
  await expect(box).toHaveAttribute("data-lottie", "still");
  await audit(page, "lottie offline dark, in-app reduce");
  expect(errors()).toEqual([]);
});

test("lottie: if the animation can't load, the box stays empty and the static icon shows", async ({ page }) => {
  await page.route("**/lottie/offline.json", (r) => r.fulfill({ status: 404, body: "" }));
  const { box } = await open(page, "offline");
  await expect(box).toHaveAttribute("data-lottie", "failed");
  await expect(box.locator("svg")).toHaveCount(0);
  await expect(top(page).locator(".uk-empty--error .uk-lottie__fallback")).toBeVisible();
});

test("lottie loop (/dev/ui gallery): plays while on screen and rests after 10 s at most", async ({ page }) => {
  test.slow();
  const errors = watchErrors(page);
  await page.goto("/dev/ui");
  await settled(page);
  const box = top(page).locator("span", { hasText: "Finding your location" }).locator(".uk-lottie").first();
  await box.scrollIntoViewIfNeeded();
  await expect(box).toHaveAttribute("aria-hidden", "true");
  await expect(box).toHaveAttribute("data-lottie", "playing");
  await page.waitForTimeout(8_500);
  await expect(box).toHaveAttribute("data-lottie", "done", { timeout: 2_500 });
  expect(errors()).toEqual([]);
});
