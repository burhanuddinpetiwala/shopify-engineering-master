# Testing the rendered storefront

Theme Check proves the code is valid. Only the rendered page proves it works. After any visible change, look at the real page.

## Quick checks

- `shopify theme dev` and open the preview, or a pushed unpublished theme's preview link (`?preview_theme_id=<id>` on the storefront).
- Check desktop (1440 px), tablet (820 px) and phone (390 px).
- Open the browser console: no errors from your code.
- Click through the flows you touched: variant change, add to cart, cart drawer, search, filters, menus, with a keyboard as well as a mouse.
- Check the theme editor: the section can be added, its settings work, blocks can be added, removed and reordered, and nothing breaks with empty settings.

## Automated checks with Playwright

The ready-made runner is `node <skill-dir>/scripts/ux-device-matrix.mjs <url>` (8 or 16 device profiles, screenshots, layout, touch, image, overlay, add-to-cart and lab speed checks, optional axe). Usage and how to review its output: `ux-device-testing.md`. The example below shows the technique for custom checks.

Useful for audits, before/after comparisons and regression checks. Reconnaissance first (load the page, wait, look), then act.

```javascript
// node check-pages.mjs https://example-store.com
import { chromium, devices } from 'playwright';

const base = process.argv[2];
const paths = ['/', '/collections/all', '/cart'];
const browser = await chromium.launch();

for (const [name, context] of [
  ['desktop', { viewport: { width: 1440, height: 900 } }],
  ['phone', devices['iPhone 13']],
]) {
  const ctx = await browser.newContext(context);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  for (const path of paths) {
    await page.goto(base + path, { waitUntil: 'load' });
    // Scroll through the page so lazy content loads before measuring.
    const height = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < height; y += 600) await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(1500);

    const report = await page.evaluate(() => ({
      h1: document.querySelectorAll('h1').length,
      horizontalScroll: document.documentElement.scrollWidth > window.innerWidth,
      brokenImages: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc),
      imagesWithoutAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
      jsonLd: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => {
        try { return JSON.parse(s.textContent)['@type']; } catch { return 'INVALID JSON'; }
      }),
    }));
    console.log(name, path, JSON.stringify(report), errors.splice(0));
    await page.screenshot({ path: `${name}${path.replace(/\W+/g, '_') || '_home'}.png`, fullPage: true });
  }
  await ctx.close();
}
await browser.close();
```

Notes:

- Some themes switch off scripts for unknown or headless user agents to "optimise" bots. Use a real device profile (Playwright's `devices`) so the page behaves as it does for shoppers.
- Hide or account for Shopify's preview bar when screenshotting a preview theme.
- Full-page screenshots can restart entrance animations; screenshot the hero separately once it has settled.
- Measure contrast from real pixels or with axe (`@axe-core/playwright`) rather than computed styles alone, since text often sits on images or gradients.
- For performance numbers use Lighthouse (or PageSpeed Insights) rather than timings from an automated browser on a shared machine.

## After publishing

Fetch the live page and confirm each changed element is present (text, image file names, links), the JSON-LD parses, and nothing new appears in the console. Report anything you couldn't check.
