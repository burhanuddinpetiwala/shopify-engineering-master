# Schema, settings and translations

## Section schema

Attributes: `name`, `tag` (`article`, `aside`, `div` (default), `footer`, `header`, `section`), `class`, `limit`, `settings`, `blocks`, `max_blocks` (up to 50), `presets`, `default`, `locales`, `enabled_on` / `disabled_on` (only one of them).

```liquid
{% schema %}
{
  "name": "t:sections.image_with_text.name",
  "tag": "section",
  "class": "section-image-with-text",
  "settings": [
    { "type": "header", "content": "t:labels.content" },
    { "type": "image_picker", "id": "image", "label": "t:labels.image" },
    { "type": "inline_richtext", "id": "heading", "label": "t:labels.heading", "default": "Made to last" },
    { "type": "select", "id": "layout", "label": "t:labels.layout",
      "options": [
        { "value": "image-first", "label": "t:options.image_first" },
        { "value": "text-first", "label": "t:options.text_first" }
      ],
      "default": "image-first" },
    { "type": "range", "id": "padding_top", "label": "t:labels.padding_top", "min": 0, "max": 100, "step": 4, "unit": "px", "default": 36 },
    { "type": "color_scheme", "id": "color_scheme", "label": "t:labels.color_scheme", "default": "scheme-1" }
  ],
  "blocks": [{ "type": "@theme" }, { "type": "@app" }],
  "presets": [{ "name": "t:sections.image_with_text.name" }],
  "enabled_on": { "templates": ["*"] }
}
{% endschema %}
```

Rules:

- A section that appears in "Add section" needs `presets`. A section rendered statically with `{% section 'name' %}` must not have presets; give it `default` instead.
- `enabled_on` / `disabled_on` take `templates` (page types or `["*"]`) and/or `groups` (`header`, `footer`, `aside`, `custom.<name>`, or `["*"]`).
- Theme blocks or local blocks, not both, in one section.
- `max_blocks` limits reorderable blocks; static blocks don't count toward it.
- The schema must be valid JSON: no trailing commas, no comments, one `{% schema %}` per file.
- `{% schema %}` content is not Liquid; you can't use Liquid inside it.
- `{% doc %}` (LiquidDoc) belongs in snippets and blocks only. In a section it is an error (`UnsupportedDocTag`); document sections with `{% comment %}`.

## Theme block schema

Attributes: `name`, `settings`, `blocks`, `presets`, `tag`, `class`. Blocks nest up to 8 levels below the section.

```liquid
{% doc %}
  Renders a single feature with an icon, heading and text.

  @example
  {% content_for 'block', type: 'feature', id: 'feature' %}
{% enddoc %}

<div class="feature feature--{{ block.settings.alignment }}" {{ block.shopify_attributes }}>
  {%- if block.settings.icon != blank -%}
    {{ block.settings.icon | image_url: width: 96 | image_tag: alt: '', loading: 'lazy' }}
  {%- endif -%}
  {%- if block.settings.heading != blank -%}
    <h3 class="feature__heading">{{ block.settings.heading }}</h3>
  {%- endif -%}
  {{ block.settings.text }}
</div>

{% stylesheet %}
  .feature { display: grid; gap: 0.75rem; }
  .feature--center { text-align: center; justify-items: center; }
{% endstylesheet %}

{% schema %}
{
  "name": "t:blocks.feature.name",
  "settings": [
    { "type": "image_picker", "id": "icon", "label": "t:labels.icon" },
    { "type": "inline_richtext", "id": "heading", "label": "t:labels.heading", "default": "Free returns" },
    { "type": "richtext", "id": "text", "label": "t:labels.text", "default": "<p>Within 30 days of delivery.</p>" },
    { "type": "text_alignment", "id": "alignment", "label": "t:labels.alignment", "default": "left" }
  ],
  "presets": [{ "name": "t:blocks.feature.name" }]
}
{% endschema %}
```

`text_alignment` values are `left`, `center` and `right`, which is why the class above works.

## Input setting types

Basic: `checkbox`, `number`, `radio`, `range`, `select`, `text`, `textarea`.

Specialized: `article`, `article_list`, `blog`, `collection`, `collection_list`, `color`, `color_background`, `color_palette`, `color_scheme`, `color_scheme_group`, `font_picker`, `html`, `image_picker`, `inline_richtext`, `link_list`, `liquid`, `metaobject`, `metaobject_list`, `page`, `product`, `product_list`, `richtext`, `text_alignment`, `url`, `video`, `video_url`.

Sidebar (no value, no `id` needed): `header`, `paragraph`.

Standard attributes: `type`, `id`, `label` (required); `default`, `info` (optional). Many types also accept `placeholder`. Most types accept `visible_if`.

Default value rules that cause upload errors:

| Type | Rule |
| --- | --- |
| `range` | `min`, `max` and `default` required, all numbers (not strings). `step` defaults to 1. `default` and every saved value must land on `min + n * step`. |
| `number` | `default` must be a number, not a string. |
| `font_picker` | `default` required (a font handle such as `assistant_n4`). |
| `color_palette` | `default` required with 2 to 20 colors. |
| `richtext` | Top-level elements in `default` must be `<p>` or `<ul>`. |
| `liquid` | `default` can't be an empty string. |
| `link_list` | Accepted defaults: `main-menu`, `footer`. |
| `url` | Accepted defaults: `/`, `/collections`, `/collections/all`. |
| `article`, `blog`, `collection`, `image_picker`, `page`, `product`, `video` | No `default` at all. |
| `select`, `radio` | Without a default, the first option is used. `default` must match an option `value` exactly. |
| `checkbox` | Without a default, `false`. |
| `text`, `textarea`, `inline_richtext` | Omit `default` rather than set `""`. |

Resource settings (`product`, `collection`, `page`, `blog`, `article`, `metaobject`, lists, `image_picker`, `video`) return the object, not a handle. Always guard for blank: `{% if section.settings.product != blank %}`. Lists return arrays you can `paginate`.

`video_url` needs `"accept": ["youtube", "vimeo"]`.

## Conditional settings

```json
{ "type": "range", "id": "columns", "label": "t:labels.columns", "min": 1, "max": 6, "step": 1, "default": 3,
  "visible_if": "{{ section.settings.layout == 'grid' }}" }
```

`visible_if` is a Liquid boolean expression over setting values. It can't read runtime data (the current product, a resolved dynamic source). Hidden settings are still validated, so their saved values must still be legal.

## Presets

```json
"presets": [
  {
    "name": "t:sections.feature_row.presets.three_features",
    "category": "t:categories.text",
    "settings": { "padding_top": 40 },
    "blocks": [
      { "type": "feature", "settings": { "heading": "Free shipping" } },
      { "type": "feature", "settings": { "heading": "30-day returns" } },
      { "type": "feature", "settings": { "heading": "Secure checkout" } }
    ]
  }
]
```

Every preset setting and block must satisfy the same schema rules as a saved template. Give the merchant a working, good-looking section the moment it is added.

## Global settings (`config/settings_schema.json`)

An array of groups. The first entry is `theme_info` (`theme_name`, `theme_version`, `theme_author`, `theme_documentation_url`, `theme_support_url` or `theme_support_email`). Each other group has a `name` and `settings`. Global values are read with `settings.<id>` anywhere, including `.css.liquid` and `.js.liquid` assets.

Use global settings for the design system (color schemes, typography, radii, buttons, spacing scale) and section or block settings for local decisions. Color schemes are defined once with a `color_scheme_group` setting and chosen per section with a `color_scheme` setting.

## Translations

Storefront strings live in `locales/<lang>.json` (one file is `en.default.json`); editor strings in `locales/<lang>.schema.json`.

```liquid
{{ 'products.product.add_to_cart' | t }}
{{ 'cart.general.item_count' | t: count: cart.item_count }}
{{ 'general.greeting_html' | t: name: customer.first_name }}
```

```json
{
  "products": { "product": { "add_to_cart": "Add to cart" } },
  "cart": { "general": { "item_count": { "one": "{{ count }} item", "other": "{{ count }} items" } } },
  "general": { "greeting_html": "Welcome back, <strong>{{ name }}</strong>" }
}
```

- Interpolation: pass named arguments to `t`, reference them as `{{ name }}` in the string.
- Pluralization: pass `count`; keys are the CLDR categories `zero`, `one`, `two`, `few`, `many`, `other`.
- Output is HTML-escaped unless the final key ends in `_html`. Never put customer input into an `_html` string.
- Keys are snake_case, grouped by area, three levels deep is the convention. Use sentence case.
- A locale file holds at most 3,400 translations.
- Schema labels use `"label": "t:labels.heading"`, resolved from the `.schema.json` file.
- When you add a key, add it to `en.default.json` (and the schema file for editor strings). Theme Check's `TranslationKeyExists` catches missing keys.
