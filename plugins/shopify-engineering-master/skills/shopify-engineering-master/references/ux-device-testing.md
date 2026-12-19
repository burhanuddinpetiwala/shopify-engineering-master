# UI/UX testing across devices and screen sizes

Two layers: the **script** measures what code can measure on every device profile, and **you look** at the screenshots for what only eyes catch (hierarchy, alignment, cramped or empty areas, ugly crops, wrong imagery, confusing copy).

## Run the device matrix

```bash
node <skill-dir>/scripts/ux-device-matrix.mjs <store-url> --preset quick --axe --out ./audit/ux
```

| Option | Use |
| --- | --- |
| `--preset quick` | 8 profiles: iPhone SE, iPhone 15 Pro, Pixel 7, iPad Mini, iPad Pro 11 landscape, 1280, 1440, 1920 (default) |
| `--preset full` | 16 profiles: 320 to 430 px phones (iPhone SE, Galaxy S24, Pixel 7, iPhone 15 Pro and Pro Max), phone landscape, 640 to 1194 px tablets in both orientations, and 1024 to 2560 px laptops and desktops |
| `--preset phones` / `tablets` / `desktops` | One class only |
| `--devices "Galaxy S24,iPad Pro 11,desktop-1440"` | Any Playwright device name, or `small-laptop-1024`, `laptop-1280`, `laptop-1366`, `desktop-1440`, `desktop-1920`, `desktop-2560` |
| `--pages home,product` | Limit to page types found in the sitemap: home, collection, product, page, article, cart, search |
| `--urls u1,u2` | Exact URLs instead of discovery |
| `--theme <id>` | Test an unpublished theme through `?preview_theme_id=` |
| `--axe` | Run axe-core (WCAG 2.0/2.1/2.2 A and AA rules) on the first phone and the first desktop |
| `--engine webkit` | Real Safari engine (run `npx playwright install webkit` first if missing). Default is Chromium with each device's own user agent, viewport, pixel ratio and touch settings |
| `--no-full` | Skip full-page screenshots (faster) |
| `--fail-on high` | Exit 1 when any high finding exists (for CI) |

Outputs: `ux-report.md` (findings grouped across devices plus a metrics table), `ux-report.json` (everything, for merging), and `screenshots/<page>-<device>-fold.jpg` and `-full.jpg`.

Why devices look "real": each profile sets viewport, device pixel ratio, mobile and touch flags, the device's user agent and `navigator.platform`; desktops use a Windows or macOS Chrome identity. Some themes switch scripts off for headless Linux browsers (a "speed" trick aimed at Lighthouse); a default headless browser would test a broken page.

## What the script checks on every page and device

- **Layout:** horizontal overflow (and the elements that cause it), missing or zoom-blocking viewport meta (read after scripts run, because apps sometimes rewrite it), H1 count, heading level skips.
- **Touch:** targets under 24x24 px without enough spacing (WCAG 2.5.8; inline text links are exempt), form fields under 16 px font (iOS zooms in on focus).
- **Text:** elements under 12 px.
- **Images:** broken, no `alt` attribute, upscaled (source smaller than display size x pixel ratio, so blurry), far larger than needed, lazy-loaded inside the first screen (delays LCP), missing width/height.
- **Overlays:** fixed elements that really cover the page centre after load (pop-ups, chat), and the height of sticky bars at the top of phone screens.
- **Commerce:** on product pages, whether add-to-cart exists and is in the first screen on phones; Product JSON-LD present and parseable.
- **Speed (lab):** LCP and its element, CLS, total blocking time, TTFB, requests, transferred KB, third-party hosts, console errors, failed requests.

Lab numbers come from one run on a fast connection. Use them to compare before and after, not as the store's real Core Web Vitals; for those, see `performance.md` (CrUX / PageSpeed Insights field data).

## Look at the screenshots (required)

Open the fold and full screenshots for at least: home, a collection and a product, on the smallest phone, a tablet and a 1440 desktop. For each, note:

- **First screen:** Is it obvious within 3 seconds what the store sells and why buy here? Is the main call to action visible? Is the hero image cropped badly on phones (heads cut off, product out of frame, text over a busy area)?
- **Hierarchy:** One clear focal point per section; headings readable; prices and buttons stand out; no wall of equal-weight elements.
- **Spacing and alignment:** consistent section spacing; nothing touching screen edges; grids aligned; no orphaned single cards on a row; no giant empty gaps (common at tablet widths when a section switches columns).
- **Collection grid:** consistent image ratios; titles not truncated to uselessness; price, sale price and badges readable; filters usable on phones (drawer, not a squeezed sidebar).
- **Product page:** images large and swipeable; variant options readable and not cramped; price, delivery promise, returns and add-to-cart near each other; trust content (reviews, guarantees) near the buy button, not 3 screens below.
- **Header:** logo size sensible; menu, search and cart reachable with a thumb; announcement bar not eating the screen.
- **Footer:** policies, contact and newsletter present and tappable.
- **Tablet and landscape:** the most neglected sizes. Check for desktop layouts squeezed into 768 px and phone layouts stretched to 1024 px.
- **Large desktop (1920 and 2560):** content width capped; images not pixelated; text lines not 200 characters long.

Record each visual finding with the screenshot path and the device, in the same table as the script findings.

## Customer journey (see `agent-briefs/journey-cro-reviewer.md`)

Walk the main path on a phone profile and a desktop profile with Playwright or the browser tools: home → navigation or search → collection (sort, filter) → product (choose a variant) → add to cart → cart (or cart drawer) → checkout start. Stop at the checkout page: never enter payment, never place an order. Note every step that is slow, confusing, hidden, or needs more taps than it should.

## Fixing what the tests find

Always on a duplicate theme (see `agent-briefs/theme-fixer.md`). Typical fixes, from least to most invasive:

| Finding | First fix to try |
| --- | --- |
| Horizontal overflow | Find the offending element in the report; usually a fixed-width embed, a table, a long unbroken string, or a carousel. Constrain with `max-width: 100%`, `overflow-wrap: anywhere`, or a scroll wrapper for tables |
| Zoom blocked | Remove `maximum-scale=1` / `user-scalable=no` from the viewport meta, including any script that rewrites it |
| Form fields under 16 px | Set input font-size to 16 px on small screens (fixes iOS zoom without blocking zoom) |
| Small tap targets | Increase padding (not font size) to reach 24 px, 44 px for primary controls; space icon buttons apart |
| Upscaled images | Raise the `widths` list and `sizes` in `image_url` / `image_tag`; replace source images under 1024 px |
| Lazy image in first screen | `loading: 'eager'` and `fetchpriority: 'high'` on the LCP image only; keep others lazy |
| CLS | Width and height on images, reserved space for announcement bars, review stars and app blocks, `font-display` choices |
| Overlay on load | Delay pop-ups until engagement (scroll or time), make them easy to close, never cover add-to-cart on phones |
| Tall sticky header on phones | Hide the announcement bar on scroll, reduce header padding, avoid two stacked sticky bars |
| Add-to-cart far down on phones | Move price and buy button above long content; use the theme's sticky add-to-cart setting if it has one |

Re-run the exact device and page that failed after each fix (`--devices "<device>" --pages <page> --theme <id>`), then the full preset once at the end.
