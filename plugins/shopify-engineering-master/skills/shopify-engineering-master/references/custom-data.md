# Metafields and metaobjects

Use custom data for anything structured: product specifications, size charts, care instructions, ingredient lists, brand pages, store locations, FAQs. Never parse it out of titles, tags or descriptions.

- **Metafield:** a typed field attached to a resource (product, variant, collection, customer, order, page, blog, article, shop, company, location, market, cart).
- **Metaobject:** a custom content type with its own fields (an "Author", a "Size chart", a "Store location"), referenced from metafields or settings, optionally with its own web page.

## Who owns the definition

| Situation | Where to define | Namespace |
| --- | --- | --- |
| Merchant's store data used by the theme | Shopify admin, Settings > Custom data | Usually `custom` (merchant-owned) |
| An app's own data | `shopify.app.toml` | `$app` (resolves to the app's reserved namespace) |
| An app that needs definitions created at runtime, or shared with other apps | Admin GraphQL `metafieldDefinitionCreate` / `metaobjectDefinitionCreate` | Merchant-owned namespace |

Always create a definition. Definitions give types, validation, admin editing UI, storefront access and dynamic sources in the theme editor.

## In a theme (Liquid)

```liquid
{%- assign material = product.metafields.custom.material -%}
{%- if material != blank -%}
  <p>{{ 'products.product.material' | t }}: {{ material.value }}</p>
{%- endif -%}

{%- comment -%} Rich text, lists, references and other complex types {%- endcomment -%}
{{ product.metafields.custom.care_guide | metafield_tag }}

{%- comment -%} List of references (e.g. list.product_reference) {%- endcomment -%}
{%- for item in product.metafields.custom.related_products.value -%}
  {% render 'product-card', product: item %}
{%- endfor -%}

{%- comment -%} Metaobject reference {%- endcomment -%}
{%- assign chart = product.metafields.custom.size_chart.value -%}
{%- if chart -%}
  <h2>{{ chart.title.value }}</h2>
  {{ chart.table | metafield_tag }}
{%- endif -%}

{%- comment -%} All entries of a metaobject type {%- endcomment -%}
{%- for location in metaobjects.store_location.values -%}
  {{ location.name.value }}
{%- endfor -%}
```

- `.value` returns the typed value: a string, number, boolean, money object, measurement, a resource object for references, an array for lists.
- `metafield_tag` renders a sensible default (rich text becomes HTML, references become links); `metafield_text` gives plain text.
- Metaobject fields are read as `entry.<field_key>.value`. `metaobjects.<type>.<handle>` reads one entry by handle.
- Metaobjects need storefront access enabled in their definition to be readable in Liquid and the Storefront API.
- Read metafields once, outside loops, for performance.

Prefer **dynamic sources** over hardcoded metafield paths in sections and blocks: a merchant can connect a text, image or URL setting to a metafield in the editor, and your Liquid just reads the setting. Hardcode a metafield path only when the component exists solely to show that field.

Metaobject web pages use `templates/metaobject/<type>.json`, with the entry available as `metaobject`.

## In an app (TOML definitions)

```toml
# shopify.app.toml
[product.metafields.app.care_guide]
type = "multi_line_text_field"
name = "Care guide"
access.admin = "merchant_read_write"
access.storefront = "public_read"

[metaobjects.app.author]
name = "Author"
display_name_field = "name"
access.storefront = "public_read"

[metaobjects.app.author.fields.name]
name = "Name"
type = "single_line_text_field"
required = true

[product.metafields.app.author]
type = "metaobject_reference<$app:author>"
name = "Author"
```

Then reference them as namespace `$app`, key `care_guide`, and metaobject type `$app:author`. Not `app`, not a hard-coded app namespace.

Write values with Admin GraphQL:

```graphql
mutation SetCareGuide($metafields: [MetafieldsSetInput!]!) {
  metafieldsSet(metafields: $metafields) {
    metafields { id key value }
    userErrors { field message code }
  }
}
```

with variables `{"metafields": [{"ownerId": "gid://shopify/Product/123", "namespace": "$app", "key": "care_guide", "type": "multi_line_text_field", "value": "Hand wash cold"}]}`. Use `metaobjectUpsert` to create or update metaobject entries by handle. Read with `jsonValue` in Admin GraphQL, `value` in the Storefront API, and alias each metafield (`careGuide: metafield(namespace: "$app", key: "care_guide") { value }`).

In checkout and customer account UI extensions, declare the metafields in `shopify.extension.toml` and read app-owned metafields directly from the extension API, without a network call. In Functions, select them in the input query (`metafield(namespace: "$app", key: "config") { jsonValue }`).

## Common types

`single_line_text_field`, `multi_line_text_field`, `rich_text_field`, `number_integer`, `number_decimal`, `boolean`, `date`, `date_time`, `money`, `weight`, `dimension`, `volume`, `rating`, `color`, `url`, `json`, `file_reference`, `product_reference`, `variant_reference`, `collection_reference`, `page_reference`, `metaobject_reference`, `mixed_reference`, and `list.<type>` versions of most. Check the exact list at `https://shopify.dev/docs/apps/build/custom-data/metafields/list-of-data-types.md` before using a type.
