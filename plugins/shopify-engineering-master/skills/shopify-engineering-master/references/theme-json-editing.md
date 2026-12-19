# Editing theme JSON safely

`templates/*.json`, section group files and `config/settings_data.json` hold the merchant's content and design choices. They are data, not code, and breaking them breaks a live store. Treat every edit as a database migration.

## Before you change anything

1. **Pick the right theme.** Never edit the live (MAIN) theme directly unless the owner has explicitly asked for that. Duplicate it (`shopify theme duplicate`) or work on a development or unpublished theme, then let the owner publish.
2. **Back up the file you are about to change** (pull it, or save the current content) so you can restore it byte for byte.
3. **Re-read the file right before writing.** Merchants keep editing in the theme editor. A copy you fetched an hour ago, or one cached by a tool, may be stale. Writing a stale copy silently reverts their work. If a tool keeps its own working copy of theme files, compare it with the live file before you push.
4. **Build an allow-list from the theme itself:**
   - Section types: basenames in `sections/*.liquid`.
   - For each section you touch: its schema's `blocks` (`@theme`, `@app`, specific types, or local block definitions), its setting IDs, and each setting's type and constraints.
   - For each theme block you nest: its schema's `blocks` and settings.
5. **Write a settings ledger** for every setting you will set: `range` (`min`, `max`, `step`), `select` / `radio` (exact `options[].value` strings), and the value type the setting expects. Don't emit a value you haven't checked.

## Rules for valid template JSON

- Strip the `/* ... */` comment Shopify adds at the top before parsing. Never leave two JSON objects in one file.
- `sections` and `order` are required. Every `order` ID exists in `sections`; no duplicates.
- Up to 25 sections per template or group, up to 50 blocks per section.
- Every `type` must exist: section types in `sections/`, block types in `blocks/` (theme blocks) or in the parent's local block definitions.
- Every child block type must be allowed by its **immediate** parent's schema. Being a valid theme block elsewhere is not enough.
- `block_order` lists reorderable sibling blocks only. Each ID in it must exist in the sibling `blocks` object. Static blocks (`"static": true`) are in `blocks` but never in `block_order`.
- Static block IDs come from the Liquid (`content_for 'block', id: 'x'`), and the JSON key must match it.
- Instance IDs are your choice (`hero_banner`, `feature_1`), unique among siblings, and don't start with `_`. Block *types* may start with `_`.
- `range` values must land exactly on `min + n * step`. A range with `min: 10`, `step: 2` rejects `13`.
- `select` values must be one of the listed option values, character for character.
- Settings hidden by `visible_if` are still validated.
- Resource settings hold references, not objects: a product handle string for `product`, `shopify://shop_images/<file-name>` for `image_picker`, `shopify://collections/<handle>` style URLs for `url`. Don't paste CDN URLs into `image_picker`.
- `richtext` values only allow `p`, headings, lists, `a`, `strong`, `em`, `br`, `span`. Inline `style` attributes are stripped.
- Use a setting the schema exposes instead of inventing `custom_css`. Only use `custom_css` if the schema offers it, and give it complete rules (`.rte { ... }`), never bare declarations.

## Editing mechanics

Prefer structured edits over text edits.

```bash
# Read one section's settings
jq '.sections.hero_banner.settings' templates/index.json

# Change one value and write back
jq '.sections.hero_banner.settings.heading = "Winter sale"' templates/index.json > /tmp/index.json && mv /tmp/index.json templates/index.json

# Remove a section cleanly from both sections and order
jq 'del(.sections.old_banner) | .order -= ["old_banner"]' templates/index.json > /tmp/index.json && mv /tmp/index.json templates/index.json
```

Strip the comment header first if `jq` refuses the file:

```bash
node -e "const s=require('fs').readFileSync(process.argv[1],'utf8').replace(/^\uFEFF?\s*\/\*[\s\S]*?\*\/\s*/,'');process.stdout.write(JSON.stringify(JSON.parse(s),null,2))" templates/index.json | jq .
```

Then diff the parsed old and new files and confirm that only the paths you meant to change differ:

```bash
diff <(jq -S . old.json) <(jq -S . new.json)
```

Then run this skill's checker, which applies every rule above against the theme's real schemas:

```bash
node <skill-dir>/scripts/check-theme-json.mjs <theme-dir>            # all templates and groups
node <skill-dir>/scripts/check-theme-json.mjs <theme-dir> templates/index.json
```

## Pushing and confirming

- `shopify theme push --theme <id> --only templates/index.json` pushes one file. Pushing to the live theme needs `--allow-live`; don't add it without the owner's go-ahead.
- Through the Admin API, `themeFilesUpsert` can accept a file and still not apply it (for example, when a URL body fails validation asynchronously). After any write, read the file back and confirm its `updatedAt`, size or checksum changed and that your values are present. Shopify reformats JSON, so compare parsed values, not raw checksums.
- When an upload is rejected without detail, bisect: push half the sections, then the other half, until you find the bad one. Common causes are an unknown type, a value off a `range` step, a `select` value not in options, too many blocks, a blank resource setting, a section used in a template it isn't enabled on, or a static block listed in `block_order`.
- After publishing, verify on the storefront itself (fetch the page, check that every changed section renders, check the browser console). Report anything you could not verify.

## `config/settings_data.json`

- `current` holds the active values (either an object or the name of a preset in `presets`). Keep its shape.
- Global design work goes here: color schemes, typography, button and input styles, spacing scale. Every key must exist in `config/settings_schema.json` with a legal value.
- Prefer creating or updating a named color scheme over repeating local color overrides in many sections.

## When the editor is the better tool

For a merchant who wants to keep editing visually, or for settings whose IDs you can't confirm, make the change in the theme editor (or show the merchant how) instead of writing JSON. The editor validates every value as it is set.
