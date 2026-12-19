# Liquid on Shopify

Shopify Liquid is Liquid plus Shopify-specific objects, filters and tags. When unsure of a name, fetch `https://shopify.dev/docs/api/liquid/<filters|tags|objects>/<name>.md`.

## Syntax essentials

- `{{ ... }}` outputs; `{% ... %}` runs logic. A hyphen trims whitespace: `{{- x -}}`, `{%- if -%}`.
- `{% liquid %}` holds several statements without delimiters; use `echo` to output inside it.
- Operators: `==`, `!=`, `>`, `<`, `>=`, `<=`, `and`, `or`, `contains`.
- No parentheses. `and` / `or` evaluate right to left. For anything non-trivial, nest `if` tags.
- No ternary operator. No filters inside a comparison: `{% if a == b | plus: 1 %}` is an error. `assign` first.
- Truthiness: only `nil` and `false` are falsy. An empty string `""` and `0` are truthy. Test text settings with `!= blank` and arrays with `.size > 0` or `!= empty`.
- `contains` works on strings and on arrays of strings, not on arrays of objects. For objects use `where` or `map` first.
- String comparison is case-sensitive. Normalise with `downcase` or `handleize`.
- `forloop` gives `index`, `index0`, `rindex`, `rindex0`, `first`, `last`, `length`, `parentloop`.
- `for` stops at 50 iterations. Use `{% paginate %}` (up to 250 items per page) or the `limit:` parameter, which also reduces what Shopify fetches for `collection.products` and `collections`.
- `{% render 'snippet' for collection.products as product %}` renders once per item with its own scope; `{% render 'snippet' with product as item %}` passes one object.
- `{% comment %}...{% endcomment %}` or the inline form `{% # note %}`.
- `{% raw %}` stops Liquid from parsing (useful around client-side templates).

## Scope rules that cause bugs

- `render` isolates scope: the snippet sees only the arguments passed, plus global objects. Variables assigned inside it don't leak out.
- `include` is deprecated. Never use it in new code.
- `section`, `block` and `settings` objects only exist where they belong (`section` in section files, `block` in block files or inside a section's `for block in section.blocks` loop).
- Global objects available everywhere include `shop`, `settings`, `cart`, `customer`, `request`, `routes`, `localization`, `collections`, `pages`, `blogs`, `linklists`, `all_products` (max 20 unique handle lookups per page), `metaobjects`, `images`, `template`, `theme`, `canonical_url`, `page_title`, `page_description`, `page_image`, `handle`, `current_page`, `content_for_header`, `content_for_layout`.
- Page objects exist only on their template: `product` (product), `collection` and `current_tags` (collection), `article` and `blog` (article), `blog` (blog), `page` (page), `search` (search), `order` (customer order), `gift_card` (gift card).

## Filters you will use most

Images and media:

```liquid
{{ image | image_url: width: 1200 | image_tag: widths: '400, 800, 1200', sizes: '(min-width: 990px) 50vw, 100vw', loading: 'lazy', alt: image.alt | escape }}
{{ product.featured_media | image_url: width: 600 }}
{{ media | media_tag }}  {{ media | video_tag: autoplay: true, muted: true, loop: true, playsinline: true }}
{{ media | external_video_tag }}  {{ media | model_viewer_tag }}
{{ 'product-1' | placeholder_svg_tag: 'placeholder' }}
```

`image_tag` writes `width`, `height` and a `srcset` automatically. It sets `loading="lazy"` on its own for sections further down the page. `preload: true` sends a Link preload header (it does not change the tag). `image_url` accepts `width`, `height`, `crop` (`center`, `top`, `bottom`, `left`, `right`, `region`), `format` (`pjpg`, `jpg`) and `pad_color`. Deprecated: `img_url`, `img_tag`, `product_img_url`, `collection_img_url`, `article_img_url`.

Money: `money`, `money_with_currency`, `money_without_currency`, `money_without_trailing_zeros`. Liquid prices are integers in hundredths (1000 renders as $10.00 in a USD store).

Strings: `append`, `prepend`, `capitalize`, `downcase`, `upcase`, `escape`, `escape_once`, `strip`, `lstrip`, `rstrip`, `strip_html`, `strip_newlines`, `newline_to_br`, `truncate`, `truncatewords`, `replace`, `replace_first`, `replace_last`, `remove`, `remove_first`, `remove_last`, `split`, `slice`, `handleize` (alias `handle`), `camelize`, `pluralize`, `url_encode`, `url_decode`, `url_escape`, `url_param_escape`, `base64_encode`, `base64_decode`, `md5`, `sha1`, `sha256`, `hmac_sha1`, `hmac_sha256`.

Arrays: `first`, `last`, `size`, `join`, `split`, `map`, `where`, `reject`, `find`, `find_index`, `has`, `sort`, `sort_natural`, `uniq`, `reverse`, `compact`, `concat`, `sum`.
`where` with one argument keeps truthy items: `collection.products | where: 'available'`.

Math: `plus`, `minus`, `times`, `divided_by` (integer division when both are integers; use `100.0` for decimals), `modulo`, `round`, `ceil`, `floor`, `abs`, `at_least`, `at_most`.

HTML and assets: `asset_url`, `asset_img_url`, `file_url`, `file_img_url`, `global_asset_url`, `shopify_asset_url`, `stylesheet_tag`, `script_tag`, `preload_tag: as: 'style'`, `inline_asset_content` (inline an SVG or small asset from `assets/`), `link_to`, `time_tag`, `class_list` (for theme block style settings).

Localization and format: `t` (alias of `translate`), `date: format: 'abbreviated_date'` or `date: '%B %-d, %Y'`, `format_address`, `json`, `structured_data`, `default`, `default_errors`, `default_pagination`, `weight_with_unit`, `unit_price_with_measurement`, `currency_selector`.

Fonts: `font_face: font_display: 'swap'`, `font_url`, `font_modify: 'weight', 'bold'`.

Color: `color_to_rgb`, `color_to_hsl`, `color_to_hex`, `color_to_oklch`, `color_modify`, `color_lighten`, `color_darken`, `color_saturate`, `color_desaturate`, `color_mix`, `color_contrast`, `color_brightness`, `color_difference`, `brightness_difference`, `hex_to_rgba`.

Metafields: `metafield_tag`, `metafield_text` (format a metafield for display without knowing its type).

Customer and payments: `customer_login_link`, `customer_logout_link`, `customer_register_link`, `avatar`, `login_button`, `payment_button`, `payment_terms`, `payment_type_svg_tag`.

## Shopify tags you will use most

- `{% form 'product', product %}` and the other form types: `cart`, `contact`, `customer`, `customer_login`, `create_customer`, `customer_address`, `recover_customer_password`, `reset_customer_password`, `activate_customer_password`, `guest_login`, `localization`, `new_comment`, `currency`, `storefront_password`.
- `{% paginate collection.products by 24 %} ... {{ paginate | default_pagination }} {% endpaginate %}`
- `{% content_for 'blocks' %}`, `{% content_for 'block', type: 'price', id: 'price' %}`
- `{% section 'name' %}` (static section in a Liquid file), `{% sections 'group' %}`
- `{% schema %}`, `{% stylesheet %}`, `{% javascript %}`, `{% style %}` (Liquid-aware CSS that live-updates in the editor), `{% doc %}`
- `{% layout 'alternate' %}` or `{% layout none %}` in Liquid templates

## Useful request and editor values

- `request.design_mode` is true inside the theme editor. Use it to show editor-only hints or disable autoplay.
- `request.visual_preview_mode` is true in the editor's section preview thumbnails.
- `request.page_type`, `request.path`, `request.locale.iso_code`, `request.host`.
- `localization.available_countries`, `localization.country`, `localization.available_languages`, `localization.language` for country and language selectors.
- `routes.*` for every storefront URL (`cart_url`, `cart_add_url`, `cart_change_url`, `cart_update_url`, `search_url`, `predictive_search_url`, `account_url`, `account_login_url`, `collections_url`, `all_products_collection_url`, `root_url`, `product_recommendations_url`).

## Product and variant patterns

```liquid
{%- liquid
  assign current_variant = product.selected_or_first_available_variant
  assign on_sale = false
  if current_variant.compare_at_price > current_variant.price
    assign on_sale = true
  endif
-%}

<span class="price">{{ current_variant.price | money }}</span>
{%- if on_sale -%}
  <s class="price__compare">{{ current_variant.compare_at_price | money }}</s>
{%- endif -%}
```

- Options: `product.options_with_values`, each with `name`, `position`, `selected_value` and `values` (each value has `available`, `selected`, `variant`, `product_url`, `swatch`). This is the modern way to build option pickers, including combined listings.
- `product.selected_variant` is nil unless the URL has `?variant=`; `selected_or_first_available_variant` is what you usually want.
- Don't loop over all `product.variants` on collection pages; it forces expensive data loading. Use `product.options_with_values` and fetch variant data on demand.
- Inventory: `variant.inventory_quantity` is only meaningful when `variant.inventory_management == 'shopify'`. Never show invented stock levels.

## Common hallucinations and their real equivalents

| Written | Reality |
| --- | --- |
| `titleize`, `humanize`, `number_with_delimiter`, `where_exp`, `xml_escape`, `jsonify` | Don't exist on Shopify. Use `capitalize`, `money` / `round`, `where`, `escape`, `json`. |
| `product.metafields.custom.key` printed directly | Prints the metafield object. Use `.value` (or `metafield_tag` / `metafield_text`). |
| `{% include %}` | Deprecated. `{% render %}`. |
| `img_url`, `img_tag` | Deprecated. `image_url` + `image_tag`. |
| `product.price | divided_by: 100` for display | Wrong currency formats. `money`. |
| `{{ 'key' | t: default: 'Fallback' }}` | `default` is not a documented `t` argument, and a missing key renders a "translation missing" message. Add the key to `locales/en.default.json`. |
| `section.blocks` inside a theme block file | Theme blocks render children with `{% content_for 'blocks' %}`; `block` is the current block. |
| `collection.products` with more than 50 items in one `for` | Truncated at 50. Paginate. |
| `settings.some_id` for a section setting | Section settings live in `section.settings`; `settings` is global theme settings. |
| `customer.orders` on any page | Only meaningful on customer account pages, for a logged-in customer. |
| `{{ product.description | truncate: 150 }}` for meta descriptions | Strip HTML first: `strip_html | truncate: 155`. |
