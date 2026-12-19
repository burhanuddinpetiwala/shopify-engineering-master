# Shopify Engineering Master

One agent skill for building, editing, reviewing and auditing anything on Shopify, written to the standard of a Shopify Theme Store reviewer and checked against shopify.dev (API version `2026-10`, December 2026).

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

## Tools included

Both scripts run on Node.js 18+ with no setup.

```bash
# Theme Check (Shopify's official linter); installs @shopify/theme-check-node into a cache folder on first run
node scripts/validate-theme.mjs <theme-dir> [--json] [--fail-level error|warning|info] [--files a.liquid,b.json]

# JSON template and section group validator (no dependencies)
node scripts/check-theme-json.mjs <theme-dir> [templates/index.json ...] [--json] [--strict]
```

`check-theme-json.mjs` checks every template and section group against the theme's own schemas. It catches unknown section and block types, children a parent doesn't allow (including private `_blocks` under `@theme` and app blocks without `@app`), `block_order` and static-block mistakes, invalid or duplicate IDs, the 25-section and 50-block limits, nesting depth, `enabled_on` / `disabled_on`, `range` values off their step, `select` values not in the options, wrong value types and malformed files. These are the errors that make template saves fail, sometimes silently.

Both were tested on Shopify's Horizon, Dawn and Skeleton themes and on a deliberately broken fixture theme.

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

## Layout

```
.claude-plugin/marketplace.json
plugins/shopify-engineering-master/
  .claude-plugin/plugin.json
  skills/shopify-engineering-master/
    SKILL.md                 router: surfaces, verification, 15 rules, validation, reporting
    references/              21 topic files, loaded only when a task needs them
    scripts/                 validate-theme.mjs, check-theme-json.mjs
    assets/examples/         a small theme slice that passes Theme Check
```

## Keeping it accurate

Shopify ships a new API version every quarter. Facts that change (API versions, deprecations, limits, preview features) are dated in the files. Issues and pull requests with a shopify.dev link are welcome.

## License

MIT. See [LICENSE](LICENSE). Third-party sources and their licenses are listed in [CREDITS.md](CREDITS.md). Shopify, Liquid, Hydrogen and related names are trademarks of Shopify Inc.; this project is not affiliated with or endorsed by Shopify.
