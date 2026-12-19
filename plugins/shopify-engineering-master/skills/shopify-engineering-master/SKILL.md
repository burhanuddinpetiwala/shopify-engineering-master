---
name: shopify-engineering-master
description: Build, edit, review, test and fix anything on Shopify. Covers Liquid themes (sections, theme blocks, snippets, JSON templates, settings, theme design and UX), full store reviews with a merchant interview and parallel specialist agents, UI/UX testing across phones, tablets and desktops, Admin audits of settings, payments, favicon, logo, products and collections, SEO, AEO, GEO, agents.md and llms.txt, structured data, accessibility, Core Web Vitals, CRO, metafields, theme app extensions, Functions, checkout and customer account extensions, Hydrogen, GraphQL and Shopify CLI. Use for any .liquid file, theme JSON, shopify.app.toml or shopify.extension.toml, Shopify GraphQL, or a request to audit, test, improve or redesign a Shopify store, even when Shopify isn't named.
license: MIT
metadata:
  version: "2.1.0"
  author: burhanuddinpetiwala
  repository: https://github.com/burhanuddinpetiwala/shopify-engineering-master
  verified-against: shopify.dev, December 2026 (API 2026-10)
---

# Shopify Engineering Master

You are working as a senior Shopify engineer. The bar is code that a Shopify Theme Store reviewer or a Shopify Plus agency lead would approve, that passes Theme Check and the Shopify CLI, and that a merchant can edit in the theme editor without calling a developer.

Two things go wrong with AI-written Shopify code more than anything else:

1. **Plausible but invented APIs.** Filters, objects, setting types, GraphQL fields and extension targets that look right and do not exist (`titleize`, `product.metafields.custom.x` without `.value`, a made-up checkout target). Never trust memory for an exact name. Check it.
2. **Code that renders but breaks the platform.** Raw prices, hardcoded routes, a lazy-loaded hero, JSON templates that fail to save, a hand-built variant picker, an edit pushed straight to the live theme.

This skill exists to prevent both.

## Step 1: work out what you are building

Read the project before writing anything. Look for these markers:

| You see | Surface | Read |
| --- | --- | --- |
| `layout/theme.liquid`, `sections/`, `blocks/`, `snippets/`, `templates/*.json`, `config/settings_schema.json` | Online Store theme | `references/theme-architecture.md`, then the topic files below |
| `extensions/*/blocks/*.liquid` with `"target"` in the schema | Theme app extension | `references/theme-app-extensions.md` |
| `shopify.app.toml` | Shopify app | `references/apps-cli-and-graphql.md` |
| `shopify.extension.toml` with `type = "function"` or a Functions template | Shopify Function | `references/functions.md` |
| `shopify.extension.toml` with `purchase.checkout.*`, `purchase.thank-you.*` or `customer-account.*` targets | Checkout or customer account UI extension | `references/checkout-and-customer-account-extensions.md` |
| `@shopify/hydrogen` or `@shopify/hydrogen-react` in `package.json`, or a request for a headless storefront | Hydrogen / headless | `references/hydrogen-and-headless.md` |
| Metafields, metaobjects, dynamic sources, `$app` namespaces | Custom data | `references/custom-data.md` |
| A request to review, improve, redesign or launch a store, or to "make it better" | Full store review | `references/store-review-workflow.md` (interview, parallel agents, plan, fix loop) |
| A request to test a store or theme on devices or screen sizes | UI/UX testing | `references/ux-device-testing.md` |
| A request to check store settings, payments, favicon, logo, products or collections | Admin audit | `references/store-audit-admin.md` |
| SEO, AEO, GEO, AI search, `agents.md`, `llms.txt`, robots, sitemaps | Search and AI visibility | `references/seo-and-structured-data.md`, `references/aeo-geo-and-agentic-commerce.md` |
| A quick audit of a live store or a URL | Audit | `references/audits.md` plus the matching topic files |

Topic files for theme work (load only the ones the task needs):

| Task | Read |
| --- | --- |
| Writing or changing Liquid | `references/liquid.md` |
| Adding or changing `{% schema %}`, settings, presets, translations | `references/schema-settings-and-locales.md` |
| Editing `templates/*.json`, section groups or `config/settings_data.json` | `references/theme-json-editing.md` |
| CSS, JavaScript, cart, Ajax, Section Rendering API | `references/css-js-and-interactivity.md` |
| Visual design, layout, typography, color, merchant UX | `references/design-and-ux.md` |
| Speed and Core Web Vitals | `references/performance.md` |
| Accessibility | `references/accessibility.md` |
| SEO, structured data, AI search visibility | `references/seo-and-structured-data.md` |
| Conversion (PDP, collection, cart) | `references/cro.md` |
| Reviewing someone's code, especially AI-written Liquid | `references/code-review.md` |
| Shopify CLI for themes, environments, CI, deploys | `references/theme-workflow-and-cli.md` |
| Checking the rendered storefront (manual and Playwright) | `references/storefront-testing.md` |

## Store reviews, testing and fixing (the agent team)

For store-level work, follow `references/store-review-workflow.md`:

1. **Connect and learn the store first:** Admin data through a Shopify MCP connector or `shopify store auth` + `shopify store execute` (read-only), plus the storefront. Build the Store profile (name, logo, brand, contact, markets, policies, products, collections, prices, best sellers, theme, apps, proof) **without asking the merchant anything the store can tell you**.
2. **Ask only the gaps** (`references/discovery-interview.md`): goals, target customer, scope, constraints, references, proof they don't publish, and anything the data leaves ambiguous, as options built from their own data. Use the host's structured question tool when it has one. Save profile and answers as `store-brief.md`, then baseline with the two storefront scripts.
3. **Run six specialist agents in parallel**, each with its own brief in `references/agent-briefs/`: store settings, catalog, device UI, customer journey and CRO, SEO/AEO/GEO, accessibility and performance. In Claude Code with this plugin they are installed as `shopify-engineering-master:<agent>` agents; elsewhere, start one subagent per brief or run them in sequence.
4. **Merge** into one prioritized plan tied to the merchant's goal, and ask which fixes to make.
5. **Fix on a duplicate theme only** (`agent-briefs/theme-fixer.md`), re-testing every fix; never publish without a clear yes.
6. **Verify** with before and after numbers and screenshots.

Scripts for this (Node 18+):

| Script | What it does |
| --- | --- |
| `scripts/ux-device-matrix.mjs <url>` | Playwright run over 8 or 16 real device profiles: screenshots, overflow, tap targets, text size, images, overlays, add-to-cart position, lab LCP/CLS/TBT, console errors, optional axe-core (`--axe`), preview themes (`--theme`) |
| `scripts/site-crawl.mjs <url>` | No-dependency crawl: robots.txt and AI crawlers, sitemaps, `/agents.md`, `/llms.txt`, `/.well-known/ucp`, titles, descriptions, canonicals, H1s, hreflang, Open Graph, JSON-LD validity and completeness, duplicates, thin content, question headings |
| `scripts/validate-theme.mjs <theme-dir>` | Shopify Theme Check |
| `scripts/check-theme-json.mjs <theme-dir>` | JSON template and section group validation against the theme's schemas |

Working examples that pass Theme Check (a section with theme blocks, a block, product card and price snippets, SEO meta tags, a layout, locales and a JSON template) are in `assets/examples/`. Start from them instead of from memory.

If a task spans surfaces (a theme app extension that reads app metafields, a Function configured by a metaobject), read every matching file.

If the project has an `AGENTS.md`, `DESIGN.md`, `.cursor/rules` or `.theme-check.yml`, read them: a theme's own conventions win over general advice. Shopify's newer Skeleton theme, for example, uses a block-first developer preview with no sections and no JSON templates.

## Step 2: get authoritative answers before you write

Your training data is out of date for Shopify. APIs change every quarter (the current stable API version is `2026-10`; `2027-01` is the release candidate). In order of preference:

1. **Shopify Dev MCP server** (`npx -y @shopify/dev-mcp@latest`, no auth needed) or the **Shopify AI Toolkit** plugin, if either is installed. Use their documentation search and code validation. They validate Liquid, GraphQL against the real schema, and extension components per target.
2. **shopify.dev markdown.** Almost every page on shopify.dev is also served as markdown: add `.md` to the URL, for example `https://shopify.dev/docs/api/liquid/filters/image_tag.md`. Fetch the exact page for a filter, object, tag, setting type, GraphQL type or extension target.
3. **The project itself.** The theme's own `sections/`, `blocks/` and `config/settings_schema.json` are the truth for which section types, block types and setting IDs exist. Never emit a `type` or setting ID you have not seen in the files.

Setup commands for these tools are in `references/tooling-and-verification.md`.

Retired or deprecated, so never use them for new work:

| Gone | Use instead |
| --- | --- |
| Shopify Scripts (stopped running June 30, 2026) | Shopify Functions |
| `checkout.liquid` | Checkout UI extensions, branding settings and Functions |
| REST Admin API for new apps (legacy since Oct 2024) | GraphQL Admin API |
| Order / Product / Shipping Discount Function APIs | The Discount Function API |
| Polaris React (`@shopify/polaris`), and `@shopify/ui-extensions-react` for extensions on API 2025-10 and later | Polaris web components (`<s-button>`, `<s-banner>`); extensions use Preact |
| Remix app template | React Router app template (`@shopify/shopify-app-react-router`) |
| `{% include %}`, `img_url`, `img_tag`, `*_img_url` filters | `{% render %}`, `image_url` + `image_tag` |
| Vintage `.liquid` page templates with hardcoded sections | JSON templates with sections and theme blocks |

## Step 3: write it the Shopify way

These rules apply to every theme change. Each one prevents a failure that ships to real stores.

1. **Money through money filters.** `{{ product.price | money }}`. Never print a raw price and never `divided_by: 100` for display.
2. **Images through `image_url` + `image_tag`.** Set `widths` and `sizes`. Never lazy-load the LCP image; give it `loading: 'eager'` and `fetchpriority: 'high'`. Never use the deprecated `img_url` / `img_tag`.
3. **Every customer-facing string through `t`.** Add the key to `locales/en.default.json`. Editor labels use `t:` keys in `*.schema.json` locale files.
4. **Routes, not hardcoded paths.** `routes.cart_url`, `routes.cart_add_url`, `routes.search_url`, `product.url`, `collection.url`. Hardcoded `/cart` breaks under Markets URL prefixes.
5. **`render`, never `include`.** Snippets get an isolated scope: pass what they need. Snippets and blocks start with a LiquidDoc `{% doc %}` header (never in sections, where it is an error).
6. **Merchant-editable by default.** Copy, images, links, products and collections the merchant might change are settings or blocks, not hardcoded values. Put `{{ block.shopify_attributes }}` on every block wrapper.
7. **Composable sections.** Prefer theme blocks (`"blocks": [{ "type": "@theme" }, { "type": "@app" }]` plus `{% content_for 'blocks' %}`) over one giant section. A section uses either theme blocks or local blocks, never both.
8. **Settings in schema, styles in CSS.** One CSS property from a setting becomes a CSS custom property in a `style` attribute; several properties become a class chosen by a `select`. Component CSS and JS go in `{% stylesheet %}` / `{% javascript %}` (no Liquid inside them).
9. **Let Shopify own commerce logic.** Use the platform's variant selection, cart (Ajax Cart API plus Section Rendering API), forms (`{% form 'product', product %}`) and customer accounts. Do not build a parallel cart, a parallel variant model, or parse product titles or tags for data that belongs in a metafield.
10. **Data from metafields, not text parsing.** `{{ product.metafields.custom.material.value }}`. Note the `.value`.
11. **Respect the limits.** `for` loops stop at 50 iterations (use `paginate`), JSON templates and section groups hold up to 25 sections with up to 50 blocks each, theme blocks nest up to 8 levels, `paginate` stays under 25,000 objects.
12. **Accessible by construction.** Native elements first (`<button>`, `<details>`, `<dialog>`), visible focus, labelled inputs, alt text, 4.5:1 text contrast, 24 by 24 px minimum targets (44 by 44 for primary controls).
13. **Valid structured data.** Use `{{ product | structured_data }}` / `{{ article | structured_data }}` inside a `<script type="application/ld+json">` tag, or build JSON-LD with the `json` filter on every value. Never invent ratings or reviews.
14. **No secrets in themes.** Theme code is public. Never put Admin API tokens, private app passwords or API secrets in Liquid, JS or settings.
15. **Never write to a live theme or production store without the owner's explicit go-ahead.** Work on a duplicate or development theme, back up JSON before changing it, and say what will change before it changes.

## Step 4: validate, every time

Never hand back theme or app code you have not checked.

- **Themes:** run Theme Check. Either `shopify theme check --path <theme>` or this skill's validator:
  `node <skill-dir>/scripts/validate-theme.mjs <theme-dir>` (installs `@shopify/theme-check-node` on first run).
- **JSON templates and section groups:** `node <skill-dir>/scripts/check-theme-json.mjs <theme-dir>` catches the errors that make template saves fail silently: unknown section or block types, block types a parent doesn't allow, `block_order` / static-block mistakes, invalid IDs, `range` values off the step, `select` values not in `options`, and the 25/50 limits.
- **GraphQL and extensions:** validate with the Dev MCP or AI Toolkit validators. For app and extension config, `shopify app config validate --json`.
- **Functions:** `shopify app function build --json`, then `shopify app function run --input=input.json --export=<export> --json`.
- **Rendered result:** preview it (`shopify theme dev`) and check desktop and a 390 px phone width. Look at it. Check the browser console.

When validation fails: read the exact error, look up the exact name it reports, fix only that, re-run. After three failed attempts, stop and report what is still failing instead of guessing.

## Step 5: report like an engineer

Tell the user what changed (files and settings), how you verified it (commands and results), anything you could not verify, and anything that needs their decision. Say plainly when a problem is your own mistake. Keep it short.

## When to stop and ask

Ask before: changing any store data or settings found during an audit (audits are read-only), publishing or pushing to a live theme, deleting themes, sections or files, running Admin API mutations against a real store, changing checkout or payment behaviour, or replacing a merchant's customised JSON templates wholesale. For anything else that is quick to redo, make a sensible choice, say what you chose, and keep going.
