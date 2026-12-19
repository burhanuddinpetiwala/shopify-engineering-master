# Theme architecture (Online Store 2.0)

## Folders

```
layout/      theme.liquid (and any alternates, e.g. password.liquid). Must output {{ content_for_header }} in <head> and {{ content_for_layout }} in <body>.
templates/   One per page type. JSON (preferred) or .liquid. customers/ subfolder for legacy account pages. gift_card.liquid and robots.txt.liquid stay Liquid.
sections/    Section .liquid files, plus section group JSON files (header-group.json, footer-group.json, ...).
blocks/      Theme blocks: reusable, nestable components with their own schema.
snippets/    Reusable Liquid fragments without schema, rendered with {% render %}.
assets/      Static CSS, JS, images, fonts, served from the Shopify CDN via asset_url.
config/      settings_schema.json (global settings definitions) and settings_data.json (their values, plus presets).
locales/     en.default.json (storefront strings), en.default.schema.json (editor strings), other languages.
```

Starting points:

- **Skeleton theme** is Shopify's recommended minimal starting point. Version `1.0.0` is the only approved codebase for new Theme Store submissions (themes derived from Dawn or Horizon are not eligible). Newer Skeleton branches (2.x release candidates) use the block-first developer preview described at the end of this file; check which version you are on.
- **Horizon** is Shopify's flagship theme family and the best reference for theme blocks, static blocks and section groups in production.
- **Dawn** is the previous reference theme (sections with local blocks). Plenty of live stores run Dawn-based themes.
- `shopify theme init` clones a starting theme. Read a theme's `AGENTS.md`, if it has one, before editing it.

## Choosing the right building block

| Need | Use | Notes |
| --- | --- | --- |
| A full-width module the merchant adds, removes and reorders on a page | Section | Has `{% schema %}`; appears in the editor's section list |
| A component inside a section that the merchant edits, reorders or nests | Theme block (`blocks/`) | Reusable across sections; can nest up to 8 levels below the section |
| A component only one section uses | Section-local block (defined inside the section schema) | Cannot be used with theme blocks in the same section |
| A fixed part of a section or block that the merchant edits but cannot move or delete | Static block via `{% content_for 'block', type: '...', id: '...' %}` | You must set the `id`; Shopify never generates it |
| Shared markup or logic with no editor settings | Snippet | `{% render 'name', param: value %}`; isolated scope |
| Something that must appear on every page (header, footer, announcement) | Section group | `{% sections 'header-group' %}` in the layout |
| Content from an app | App block (`@app`) or app embed | Comes from a theme app extension |

## JSON templates

```json
{
  "sections": {
    "main": { "type": "main-product", "settings": {}, "blocks": {}, "block_order": [] },
    "recommendations": { "type": "product-recommendations", "settings": { "heading": "You may also like" } }
  },
  "order": ["main", "recommendations"]
}
```

- Top-level keys: `sections` and `order` (required), `layout` and `wrapper` (optional).
- Up to 25 sections per template, up to 50 blocks per section.
- Section and block IDs are alphanumeric (Shopify also generates IDs with underscores and hyphens, such as `featured_collection_aB12Cd`; keep to that pattern).
- Every ID in `order` must exist in `sections`, with no duplicates.
- `"disabled": true` on a section hides it but keeps it editable.
- Alternate templates: `product.wholesale.json` gives the merchant a template they can assign to specific products.
- Shopify rewrites these files when the merchant saves in the editor and adds a `/* ... */` comment header. Strip that header before parsing.

See `theme-json-editing.md` before changing any of these files.

## Section groups

JSON files in `sections/` with `"type": "header"`, `"footer"`, `"aside"` or `"custom.<name>"` and a `"name"` (50 characters max). Rendered with `{% sections 'header-group' %}`. Same limits as templates: 25 sections, 50 blocks each. A section can declare which groups it may be added to via `enabled_on` / `disabled_on` with `"groups": ["header"]`.

## Theme blocks in practice

Section accepting any theme block and app blocks:

```liquid
<div class="feature-row">
  {% content_for 'blocks' %}
</div>

{% schema %}
{
  "name": "t:sections.feature_row.name",
  "blocks": [{ "type": "@theme" }, { "type": "@app" }],
  "presets": [{ "name": "t:sections.feature_row.name" }]
}
{% endschema %}
```

- A block that accepts children declares `"blocks": [{ "type": "@theme" }]` (or specific types) and renders `{% content_for 'blocks' %}` where they go.
- A `blocks` array that lists specific types is an allow-list: only those types may be direct children.
- Files named with a leading underscore (`blocks/_card-media.liquid`) are a convention for private blocks meant to be used only where they are explicitly listed or rendered statically. Do not assume `@theme` exposes them in the editor.
- Presets can include nested blocks so a section arrives pre-assembled.
- Static blocks (`content_for 'block'`) don't count toward `max_blocks`, are marked `"static": true` in JSON, and never appear in `block_order`. Their IDs only need to be unique within their parent.

## Rendering order and scope

- `layout/theme.liquid` wraps the template; sections render in `order`.
- `section` and `block` objects are only available inside their own files. Pass data to snippets explicitly.
- `section.index` (1-based position) and `section.location` tell you whether a section is likely above the fold; use them to choose eager or lazy loading.
- A snippet rendered with `{% render %}` can't see variables from the caller, can't use `{% include %}` inside it, and its `assign`s do not leak out.

## Required pieces of a working theme

- `layout/theme.liquid` with `content_for_header` and `content_for_layout`
- `templates/index.json`, `product.json`, `collection.json`, `cart.json`, `page.json`, `blog.json`, `article.json`, `search.json`, `404.json`, `list-collections.json`, `password.json`, `gift_card.liquid` (the Theme Store also requires `page.contact.json`)
- `config/settings_schema.json` with a `theme_info` entry, and `config/settings_data.json`
- `locales/en.default.json`

## Developer preview: block-first Liquid templates ("Liquid July '26")

Shopify is previewing two new Liquid tags. At the time of writing they run on development stores with the preview enabled, not on live stores, so don't use them in production themes unless the docs say they are generally available.

- `{% block 'name', param: value %}...{% endblock %}` renders `blocks/name.liquid` directly from a layout or template (only there). Named parameters become variables in the block, and also set `block.settings.<id>` when they match a schema setting. The body is available inside the block as `{{ content }}`. Inline literal arrays are allowed as arguments.
- `{% partial 'name' %}...{% endpartial %}` marks a server-rendered region that JavaScript can refresh by name with the `@shopify/partial-rendering` package (`partials.refresh('name')`, or `fetch()` then `apply()`), preserving focus, selection, form values and scroll position.
- Themes built this way (Skeleton 2.x) use Liquid templates instead of JSON templates, have no `sections/` folder, and keep CSS and JS in `assets/`.

Existing JSON templates, sections and theme blocks are unaffected and remain the production architecture. Check `https://shopify.dev/docs/api/liquid/tags/block.md` and `.../tags/partial.md` for current status before relying on either tag.
