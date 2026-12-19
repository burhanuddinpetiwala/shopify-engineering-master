# Tooling and verification

Use these to get the real answer instead of a remembered one.

## Shopify Dev MCP server

Runs locally, needs no authentication, and gives the agent Shopify documentation search plus validators for Liquid, GraphQL (Admin, Storefront, Customer Account, Partner, Functions) and UI extension code.

```bash
# Claude Code
claude mcp add --transport stdio shopify-dev-mcp -- npx -y @shopify/dev-mcp@latest
```

```json
{
  "mcpServers": {
    "shopify-dev-mcp": { "command": "npx", "args": ["-y", "@shopify/dev-mcp@latest"] }
  }
}
```

VS Code uses `"servers"` instead of `"mcpServers"`. Codex uses `[mcp_servers.shopify-dev-mcp]` with `command = "npx"` and `args = ["-y", "@shopify/dev-mcp@latest"]` in `~/.codex/config.toml`.

Tool names change between releases, so list the server's tools and use the ones for documentation search, schema introspection and validation. Telemetry can be turned off with `OPT_OUT_INSTRUMENTATION=true`.

## Shopify AI Toolkit

Shopify's official agent plugin (MIT) bundles the same documentation search and validators as scripts, with a routing table per surface (Liquid, Admin, Storefront, Functions, checkout, customer account, POS, Hydrogen, Flow, ShopifyQL, custom data). In Claude Code: `claude plugin install shopify-ai-toolkit@claude-plugins-official`. If it is installed, use it alongside this skill: this skill gives judgement, workflow and review standards, the toolkit gives schema-exact validation.

## shopify.dev as markdown

Add `.md` to almost any shopify.dev URL to get clean markdown, which is ideal for an agent:

- Liquid filter: `https://shopify.dev/docs/api/liquid/filters/<name>.md`
- Liquid tag: `https://shopify.dev/docs/api/liquid/tags/<name>.md`
- Liquid object: `https://shopify.dev/docs/api/liquid/objects/<name>.md`
- Input settings: `https://shopify.dev/docs/storefronts/themes/architecture/settings/input-settings.md`
- Theme performance index: `https://shopify.dev/docs/storefronts/themes/best-practices/performance.md` (each linked practice also has a `.md` page)
- Admin GraphQL type: `https://shopify.dev/docs/api/admin-graphql/latest/objects/<Type>.md`
- Checkout UI extensions: `https://shopify.dev/docs/api/checkout-ui-extensions.md`

When a name is not in the docs, it does not exist on Shopify. Liquid on Shopify is not Jekyll Liquid and not Rails: `titleize`, `where_exp`, `number_with_delimiter`, `xml_escape` and similar do not exist.

## Theme Check

Shopify's official linter (`@shopify/theme-check-node`, used by `shopify theme check`). It catches unknown filters, objects and tags, invalid schema JSON, missing translation keys, parser-blocking scripts, oversized assets, `img_url` use, missing `render` arguments documented with LiquidDoc, and more.

```bash
shopify theme check --path .                 # whole theme
shopify theme check --path . --auto-correct  # fixes the safe ones
shopify theme check --path . --output json   # machine-readable
```

Without the CLI, use this skill's wrapper, which installs the package into a cache folder on first run:

```bash
node <skill-dir>/scripts/validate-theme.mjs <theme-dir> [--json] [--fail-level error|warning|suggestion]
```

Theme Check does not catch everything the platform rejects. `scripts/check-theme-json.mjs` covers the JSON template problems it misses (see `references/theme-json-editing.md`).

## API versions

Shopify releases a new API version every quarter on the first day of the quarter. Each stable version is supported for at least 12 months.

As verified in December 2026:

- Latest stable: `2026-10`
- Release candidate: `2027-01`
- Still supported: `2026-01`, `2026-04`, `2026-07`
- Unsupported: `2025-10` and older

Re-check `https://shopify.dev/docs/api/usage/versioning.md` when it matters. Use the version the project already pins (`api_version` in TOML files, the client constructor, the Hydrogen package version). Use the latest stable for new work. Never use `unstable` in production unless an API only exists there.

## A verification habit

Before returning code, ask of every name in it: did I see this in the docs, the schema, or the project during this task? If not, look it up. This one habit removes most AI-written Shopify bugs.
