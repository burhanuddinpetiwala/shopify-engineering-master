# Theme app extensions

How apps put UI into Online Store 2.0 themes without editing theme code. Merchants add app blocks in the theme editor and toggle app embeds in Theme settings > App embeds. Never inject code into a merchant's theme files from an app; use an extension.

Scaffold with `shopify app generate extension --template theme_app_extension --name my-extension`.

```
extensions/my-extension/
  assets/        CSS, JS, images served from Shopify's CDN
  blocks/        App blocks and app embed blocks (.liquid with schema)
  snippets/      Liquid shared by blocks
  locales/       Translations (en.default.json, en.default.schema.json)
  shopify.extension.toml
```

## Limits

| Limit | Value |
| --- | --- |
| All files | 10 MB total |
| Blocks | 30 |
| Liquid across all files | 100 KB |
| Locale files | 100, each up to 15 KB |
| CSS referenced by a schema | 100 KB compressed (suggested) |
| JS referenced by a schema | 10 KB compressed (suggested) |

## App block

```liquid
<div class="reviews-summary" data-product-id="{{ product.id }}">
  {%- if block.settings.heading != blank -%}
    <h2>{{ block.settings.heading }}</h2>
  {%- endif -%}
</div>

{% schema %}
{
  "name": "Reviews summary",
  "target": "content",
  "javascript": "reviews.js",
  "stylesheet": "reviews.css",
  "enabled_on": { "templates": ["product"] },
  "settings": [
    { "type": "text", "id": "heading", "label": "Heading", "default": "Customer reviews" },
    { "type": "product", "id": "product", "label": "Product", "autofill": true }
  ]
}
{% endschema %}
```

- `target` for an app block is `content`. The older value `section` still works and behaves the same. App blocks appear wherever a section or block accepts `@app`.
- `javascript` and `stylesheet` name files in `assets/`; Shopify loads them once per page, only when the block is present.
- A `product` or `collection` setting with `"autofill": true` fills from the page context.
- `available_if` hides a block unless an app-data metafield of type boolean is true: `"available_if": "{{ app.metafields.flags.reviews_enabled }}"`. Use it for paid features.

## App embed block

For floating or invisible functionality (chat widgets, analytics, consent banners):

```json
{
  "name": "Chat widget",
  "target": "body",
  "javascript": "chat.js",
  "settings": []
}
```

`target` is `head`, `body` or `compliance_head` (loads first; for consent banners only). Shopify injects embeds before `</head>` or `</body>`.

## Data and theme compatibility

- Use app-owned metafields (`app.metafields.<namespace>.<key>`) and the global objects available to app blocks. App blocks get `block`, `app` and the page's normal objects (`product` on a product page).
- Don't assume the theme's CSS classes or JS. Ship self-contained, namespaced CSS and keep JS small, deferred and framework-free where possible.
- Reserve space for content that loads late to avoid layout shift.
- Detect theme support for app blocks via the Admin API (the main template's main section accepts `@app`) and fall back to instructions or an app embed for vintage themes.
- Validate app block Liquid as app context (the Dev MCP / AI Toolkit Liquid validator has an app mode); validating it as theme code reports false errors about `target`, `javascript` and `stylesheet`.
- Deploy with `shopify app deploy`; theme app extensions are versioned with the app.
