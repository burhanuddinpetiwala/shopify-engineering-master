# Shopify Engineering Master

An agent skill and Claude Code plugin for building, reviewing, testing and fixing Shopify stores, written to the standard of a Shopify Theme Store reviewer and checked against shopify.dev (API version `2026-10`, December 2026).

- **Engineering:** Liquid themes, theme blocks, JSON templates, settings, design, apps, Functions, checkout extensions and Hydrogen, with Theme Check and a JSON template validator.
- **Store reviews:** interviews the merchant about their goals, reads the store's settings and catalog through the Shopify Admin API (read-only), runs six specialist agents in parallel, merges one prioritized plan, then fixes approved items on a draft theme and re-tests them.
- **Testing:** a Playwright device matrix (up to 16 real phone, tablet, laptop and desktop profiles) with screenshots and accessibility checks, and an SEO, AEO and GEO crawler that covers `/agents.md`, `/llms.txt`, robots rules for AI crawlers and structured data.

It combines and reconciles the 50 Shopify, Liquid, design, SEO, accessibility and performance skills listed in [CREDITS.md](CREDITS.md) into a single skill. Where those sources disagreed with each other or with Shopify's current docs, the docs won.

## What it covers

| Area | Highlights |
| --- | --- |
| Theme architecture | Sections, theme blocks, static blocks, section groups, JSON templates, limits, Skeleton / Horizon / Dawn, the block-first developer preview |
| Liquid | Syntax and scope rules, the filters and tags that matter, common hallucinations and their real equivalents |
| Schema and settings | All 32 input types, default-value rules that break uploads, `visible_if`, presets, translations and pluralisation |
| Theme JSON | Safe editing of templates, section groups and `settings_data.json` on live stores, with a validator |
| CSS, JS, cart | Component CSS and JS, Web Components, theme editor events, Ajax Cart API, bundled section rendering, Section Rendering API |
| Design and UX | Visual direction, responsive rules, page anatomy for home, collection, product and cart, merchant editability |
| Performance | Core Web Vitals thresholds and Shopify's own essential practices for Liquid, images, JS, CSS and fonts |
| Accessibility | WCAG 2.2 AA thresholds, Theme Store checkpoints, patterns for product cards, prices, variant pickers, carousels, drawers |
| SEO | Head metadata, robots.txt, hreflang with Markets, `structured_data`, JSON-LD for merchant listings, AI search visibility |
| CRO | Product page, cart, collection and search, honest urgency, audit format |
| Custom data | Metafields and metaobjects in Liquid, app TOML definitions, `$app` namespaces, Admin GraphQL writes |
| Apps | Theme app extensions, Functions (limits, workflow, activation), checkout and customer account UI extensions, Admin GraphQL, webhooks |
| Headless | Hydrogen 2026-10 versus legacy Hydrogen, Storefront API, mock.shop, Customer Account API |
| Workflow | Shopify CLI for themes and apps, environments, GitHub integration, a safe change process for live stores |
| Review and audits | A severity-graded review checklist for AI-written Liquid and a store audit report format |
| Store reviews | Merchant interview, Store brief, parallel specialist agents, one prioritized plan, fix loop on a duplicate theme, before and after evidence |
| Admin audit | Verified read-only GraphQL for settings, payments and wallets, policies, markets, menus, redirects, favicon, logo, app embeds, products and collections, with thresholds |
| Devices and UX | 16 device profiles, screenshot review checklist, customer journey walk-through, fixes mapped to findings |
| AEO, GEO, agentic commerce | Shopify's `/agents.md`, `/llms.txt`, `/llms-full.txt`, UCP, Agentic Storefronts and Shopify Catalog, AI crawler trade-offs, content answer engines quote |

## The agent team

| Agent | Job |
| --- | --- |
| `store-settings-auditor` | Payments and wallets, policies, contact, domains, markets, languages, favicon, logo, navigation, redirects, theme version, app embeds |
| `catalog-auditor` | Product and collection data: image count, resolution and alt text, titles, descriptions, SEO fields, category, price sanity, stock, thin collections, with CSV lists of affected products |
| `ux-device-tester` | Runs the device matrix, reviews every screenshot, opens menus, filters, variant pickers and cart drawers on phones |
| `journey-cro-reviewer` | Home to search, collection, product, cart and checkout start, on phone and desktop |
| `seo-aeo-geo-auditor` | Crawlability, sitemaps, AI crawlers, agent files, structured data, metadata, content for answer engines |
| `a11y-performance-auditor` | WCAG 2.2 AA (axe plus manual) and Core Web Vitals, third-party scripts |
| `theme-fixer` | Applies approved fixes on a duplicate theme, validates, re-tests, never publishes |

In Claude Code the plugin installs them as `shopify-engineering-master:<agent>` plus three commands:

- `/shopify-engineering-master:store-review <url>`: the full review (interview, parallel audits, plan, fixes on approval)
- `/shopify-engineering-master:ux-test <url> [--theme <id>]`: device and journey testing
- `/shopify-engineering-master:seo-audit <url>`: search and AI visibility

With `npx skills` (other agents), the same briefs live in `references/agent-briefs/`, and the skill tells the agent to start one subagent per brief or run them in sequence.

Every audit is read-only. Nothing in the store or the live theme changes until you approve a plan, fixes go to an unpublished copy of the theme, and publishing is always your call. The tools never ask for or type passwords, tokens or payment details.

## Tools included

All scripts run on Node.js 18+. Dependencies install into a cache folder on first use.

```bash
# Device matrix: screenshots and UX, accessibility and lab speed checks across real device profiles
node scripts/ux-device-matrix.mjs <store-url> [--preset quick|full|phones|tablets|desktops] [--axe] [--theme <preview-id>] [--pages home,product] [--out dir]

# SEO, AEO and GEO crawl (no dependencies)
node scripts/site-crawl.mjs <store-url> [--limit 30] [--per-type 4] [--theme <preview-id>] [--out dir]

# Theme Check (Shopify's official linter)
node scripts/validate-theme.mjs <theme-dir> [--json] [--fail-level error|warning|info] [--files a.liquid,b.json]

# JSON template and section group validator (no dependencies)
node scripts/check-theme-json.mjs <theme-dir> [templates/index.json ...] [--json] [--strict]
```

`check-theme-json.mjs` checks every template and section group against the theme's own schemas. It catches unknown section and block types, children a parent doesn't allow (including private `_blocks` under `@theme` and app blocks without `@app`), `block_order` and static-block mistakes, invalid or duplicate IDs, the 25-section and 50-block limits, nesting depth, `enabled_on` / `disabled_on`, `range` values off their step, `select` values not in the options, wrong value types and malformed files. These are the errors that make template saves fail, sometimes silently.

The theme scripts were tested on Shopify's Horizon, Dawn and Skeleton themes and on a deliberately broken fixture theme. The device matrix and crawler were tested against live Shopify stores, including a store on a custom theme and a headless-style storefront.

## Install

### Claude Code (plugin marketplace)

```bash
claude plugin marketplace add burhanuddinpetiwala/shopify-engineering-master
claude plugin install shopify-engineering-master@shopify-engineering-master
```

Or inside a session: `/plugin marketplace add burhanuddinpetiwala/shopify-engineering-master`, then `/plugin install shopify-engineering-master@shopify-engineering-master`.

### Any agent that supports skills (Claude Code, Codex, Cursor, OpenCode and others)

```bash
npx skills add burhanuddinpetiwala/shopify-engineering-master
```

Add `-g` to install globally, or `-a <agent>` to pick the agent.

### Manually

Copy `plugins/shopify-engineering-master/skills/shopify-engineering-master/` into your agent's skills folder (for Claude Code: `~/.claude/skills/` or `.claude/skills/` in a project). On claude.ai, zip that folder and upload it under Settings > Capabilities > Skills.

## Recommended companions

The skill tells the agent to verify names against Shopify's live documentation and schemas. It works best with one of these installed:

- **Shopify Dev MCP server** (no authentication needed):
  `claude mcp add --transport stdio shopify-dev-mcp -- npx -y @shopify/dev-mcp@latest`
- **Shopify AI Toolkit** plugin: `claude plugin install shopify-ai-toolkit@claude-plugins-official`
- **Shopify CLI**: `npm install -g @shopify/cli@latest`

Without them the skill falls back to fetching shopify.dev pages as markdown (add `.md` to any docs URL) and to the bundled scripts.

For store reviews, the agents read Admin data through a Shopify connector or MCP server with GraphQL query tools if you have one, or through Shopify CLI (`shopify store auth` then `shopify store execute`, which refuses mutations unless explicitly allowed). Without Admin access they audit the public storefront only and say what they could not check.

## Layout

```
.claude-plugin/marketplace.json
plugins/shopify-engineering-master/
  .claude-plugin/plugin.json
  agents/                    7 specialist agents (thin wrappers around the briefs)
  commands/                  store-review, ux-test, seo-audit
  skills/shopify-engineering-master/
    SKILL.md                 router: surfaces, store-review workflow, verification, 15 rules, validation, reporting
    references/              26 topic files, loaded only when a task needs them
    references/agent-briefs/ the 7 agent briefs plus shared rules (used by any agent host)
    scripts/                 ux-device-matrix.mjs, site-crawl.mjs, validate-theme.mjs, check-theme-json.mjs
    assets/examples/         a small theme slice that passes Theme Check
```

## Keeping it accurate

Shopify ships a new API version every quarter. Facts that change (API versions, deprecations, limits, preview features) are dated in the files. Issues and pull requests with a shopify.dev link are welcome.

## License

MIT. See [LICENSE](LICENSE). Third-party sources and their licenses are listed in [CREDITS.md](CREDITS.md). Shopify, Liquid, Hydrogen and related names are trademarks of Shopify Inc.; this project is not affiliated with or endorsed by Shopify.
