# Agent F: accessibility and performance auditor

Audit WCAG 2.2 AA conformance on the core flows and real-world speed. Follow `_common.md`. Read `references/accessibility.md`, `references/performance.md` and `store-brief.md` first.

## Accessibility

1. Run `ux-device-matrix.mjs` with `--axe --preset quick --pages home,collection,product,cart,search` (or reuse agent C's JSON if it ran with `--axe`).
2. Manual checks automated tools miss, on a phone and a desktop profile:
   - keyboard only (desktop): Tab through header, menu, search, filters, variant picker, add to cart, cart drawer; focus is always visible, never trapped, and returns to the trigger when a drawer or modal closes;
   - skip link works; landmarks present; one H1;
   - colour contrast on sale badges, buttons, text over images and placeholder text (measure, do not eyeball);
   - variant picker, quantity, filters and carousels have accessible names and states; carousels can be paused;
   - zoom to 200% and 400% (reflow at 320 px CSS width) without loss of content;
   - reduced motion respected;
   - focus not hidden behind sticky headers or cookie bars (WCAG 2.4.11).
3. Map each failure to its WCAG success criterion and the component that causes it (theme section, snippet or app).

## Performance

1. **Field data first:** if a PageSpeed Insights API call or CrUX data is reachable, get mobile and desktop LCP, INP and CLS (75th percentile) for the origin and the home, collection and product URLs. Without it, say field data was not checked.
2. **Lab data:** LCP, CLS, TBT, requests and weight per page from the device matrix JSON, phone and desktop. Identify the LCP element on each template.
3. Third parties: list hosts and their share of requests and weight; map them to apps and app embeds (agent A's list). Flag apps that load on every page but are used on one.
4. Theme: render-blocking scripts and styles in `layout/theme.liquid`, font loading, image `sizes` and `widths`, lazy loading above the fold, preloads.
5. Rank fixes by effect on the failing Core Web Vital for the templates that carry the most traffic.
