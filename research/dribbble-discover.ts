// Dribbble discovery (research tooling only). Loads a few Dribbble search/listing pages
// sequentially (>= 3 s apart, no login, no scrolling beyond the first batch) and lists shot cards
// with title, designer, likes, views and whether the card carries motion (video teaser / GIF).
// Usage: npx tsx dribbble-discover.ts <out.json> <url1> [url2 ...]
import { chromium } from 'playwright';
import fs from 'node:fs';

const [out, ...urls] = process.argv.slice(2);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const results: any[] = [];
for (const [i, url] of urls.entries()) {
  if (i) await sleep(4000);
  try {
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForTimeout(2500);
    const cards = await page.evaluate(() => {
      const rows: any[] = [];
      document.querySelectorAll('.shot2-item, li[id^="screenshot-"]').forEach((it) => {
        const a = it.querySelector('a[href*="/shots/"]') as HTMLAnchorElement | null;
        if (!a) return;
        const th = it.querySelector('drb-thumbnail');
        const lines = (it as HTMLElement).innerText.split(/\n/).map((x) => x.trim()).filter(Boolean);
        rows.push({
          href: a.href.split('?')[0],
          title: (it.querySelector('.shot2-item-thumbnail__title') as HTMLElement | null)?.innerText.trim() || a.innerText.trim(),
          mediaType: th?.getAttribute('hover-media-type') || '',
          text: lines.filter((l) => !/^View /.test(l)).join(' | '),
        });
      });
      return rows;
    });
    results.push({ url, status: resp?.status(), title: await page.title(), cards });
    console.log(`${url} -> ${resp?.status()} ${cards.length} cards`);
  } catch (e: any) {
    results.push({ url, error: String(e?.message || e) });
    console.log(`${url} -> ERROR ${e?.message}`);
  }
}
fs.writeFileSync(out, JSON.stringify(results, null, 2));
await browser.close();
