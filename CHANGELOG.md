# Changelog

## 2.0.0 (2026-12-19)

Store reviews, device testing and AI visibility.

- **Full store review workflow** (`references/store-review-workflow.md`): merchant interview, connection and baseline, six specialist audits in parallel, one prioritized plan tied to the merchant's goal, approval, fixes on a duplicate theme with re-tests, and before and after evidence.
- **Merchant interview** (`references/discovery-interview.md`) with a Store brief template that every agent reads.
- **Seven agents** with briefs in `references/agent-briefs/` (usable from any agent host) and, in the Claude Code plugin, as installed subagents: store-settings-auditor, catalog-auditor, ux-device-tester, journey-cro-reviewer, seo-aeo-geo-auditor, a11y-performance-auditor, theme-fixer.
- **Three plugin commands:** `/store-review`, `/ux-test`, `/seo-audit`.
- **`scripts/ux-device-matrix.mjs`:** Playwright over up to 16 device profiles with screenshots, overflow, tap-target, text, image, overlay, sticky-header and add-to-cart checks, lab LCP, CLS and TBT, console errors, optional axe-core and preview themes.
- **`scripts/site-crawl.mjs`:** robots.txt and AI crawler rules, sitemaps and the agentic discovery sitemap, `/agents.md`, `/llms.txt`, `/llms-full.txt`, `/.well-known/ucp`, titles, descriptions, canonicals, noindex, H1, hreflang, Open Graph, JSON-LD validity and completeness, duplicates, thin content and question headings.
- **Admin audit reference** (`references/store-audit-admin.md`) with read-only GraphQL queries verified against a live store's Admin API, Shopify CLI store commands, and thresholds for payments, policies, markets, branding assets, navigation, products and collections.
- **AEO, GEO and agentic commerce reference** covering Shopify's agent files and templates, UCP, Agentic Storefronts and Shopify Catalog, AI crawler trade-offs, and content answer engines quote.
- Updated SEO, audit and storefront-testing references to point to the new tools.

## 1.0.0 (2026-12-19)

First release.

- One master skill (`shopify-engineering-master`) with a router `SKILL.md` and 21 topic references covering themes, Liquid, schema and settings, theme JSON, CSS/JS and cart, design and UX, performance, accessibility, SEO and structured data, CRO, custom data, theme app extensions, Functions, checkout and customer account extensions, Hydrogen and headless, apps and GraphQL, CLI workflow, code review, audits and storefront testing.
- `scripts/validate-theme.mjs`: runs Shopify Theme Check with readable or JSON output.
- `scripts/check-theme-json.mjs`: validates JSON templates and section groups against the theme's schemas.
- `assets/examples/`: a theme slice (section with theme blocks, block, snippets, layout, locales, JSON template) that passes Theme Check.
- Facts verified against shopify.dev in December 2026 (API 2026-10).
