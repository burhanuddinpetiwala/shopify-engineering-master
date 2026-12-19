# Auditing a Shopify store

For a full review with an interview, parallel specialist agents, a merged plan and a fix loop, follow `store-review-workflow.md`. This file is the quick, single-pass version.

Fastest evidence: `node <skill-dir>/scripts/site-crawl.mjs <url>` (SEO, AEO, GEO, agent files) and `node <skill-dir>/scripts/ux-device-matrix.mjs <url> --axe` (devices, accessibility, lab speed). Admin-side checks and queries: `store-audit-admin.md`.

Use this when asked to audit, review or "check" a store, a theme or a page. Measure before you judge, and rank findings by impact.

## Gather evidence

1. The URLs: home, one or two collections, two or three products (one with variants, one simple), cart, search, a blog post, a policy page.
2. If you have theme access: `shopify theme pull` (or read the theme files), run Theme Check and `scripts/check-theme-json.mjs`.
3. Rendered HTML (the server response, not only the DOM after JS) for each URL: head tags, headings, JSON-LD, image tags, scripts.
4. Lighthouse / PageSpeed Insights (mobile and desktop), plus field data (CrUX / the Web Performance dashboard) when available.
5. Screenshots at 390 px and 1440 px.
6. A keyboard pass and an automated accessibility scan.
7. Installed apps and the scripts they inject (app embeds, `theme.liquid`, Customer Events).

State which of these you could and couldn't do. Never present an assumption as a finding.

## What to check (in order)

1. **Broken or risky:** errors in the console, broken images or links, failing add to cart, a password page, `noindex` on important pages, theme code errors, secrets in theme files.
2. **Speed:** LCP element and how it loads, render-blocking scripts and apps, image sizing, layout shift sources, JS weight (`performance.md`).
3. **Conversion:** product page above the fold on mobile, trust near the buy button, variant UX, cart drawer, accelerated checkout (`cro.md`).
4. **SEO:** indexability, titles and descriptions, headings, structured data validity and duplicates, internal links, image alt text (`seo-and-structured-data.md`).
5. **Accessibility:** contrast, focus, keyboard, labels, alt text, carousels, dialogs (`accessibility.md`).
6. **Code quality and maintainability:** hardcoded content, missing translations, deprecated APIs, giant sections, leftover app code (`code-review.md`).
7. **Merchant experience:** can the merchant edit what they need in the theme editor?

## Report format

```
Verdict: <one sentence>

Top 3 actions (highest impact first)
1. <what>: <why it matters, with the metric or evidence>. Fix: <fix>. Effort: S/M/L
2. ...
3. ...

Findings by area
<area>: <finding> | evidence | fix | impact (High/Medium/Low)

What I verified: <tools, pages, devices>
What I could not verify: <and why>
```

Keep it specific: name the element, the file and line when you have the code, the measured number when you have one. Don't pad the report with generic best practices the store already follows.
