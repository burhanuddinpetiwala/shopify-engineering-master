# SEO, structured data and AI search visibility

Shopify already provides clean URLs, `sitemap.xml`, `robots.txt`, canonical URLs and automatic `hreflang` for Shopify Markets. A theme's job is to not break those, to output correct head metadata and structured data, and to render real, crawlable content.

## Head metadata (in `layout/theme.liquid`)

```liquid
<title>
  {{- page_title -}}
  {%- if current_tags %} &ndash; {{ 'general.meta.tagged_with' | t: tags: current_tags | join: ', ' }}{% endif -%}
  {%- if current_page != 1 %} &ndash; {{ 'general.meta.page' | t: page: current_page }}{% endif -%}
  {%- unless page_title contains shop.name %} &ndash; {{ shop.name }}{% endunless -%}
</title>
{%- if page_description -%}
  <meta name="description" content="{{ page_description | escape }}">
{%- endif -%}
<link rel="canonical" href="{{ canonical_url }}">
```

- `page_title` and `page_description` come from the SEO fields the merchant fills in (with Shopify's fallbacks). Don't override them with hardcoded text.
- `canonical_url` already removes variant and filter parameters where appropriate. Never point every page's canonical at the home page, and don't add a second canonical tag.
- Open Graph and X (Twitter) card tags: `og:title`, `og:description`, `og:url` (`canonical_url`), `og:type` (`product` on product pages, `website` elsewhere), `og:image` (from `page_image`, with `og:image:width` / `height`), `og:site_name`, and for products `og:price:amount` / `og:price:currency`. Escape every value.
- `{{ content_for_header }}` must stay in the head. It carries Shopify's scripts and the automatic `hreflang` tags.
- Paginated collections: each page is its own canonical; use real `<a href>` pagination links that crawlers can follow, even if JS enhances them to "load more".

## Headings and content

- One `<h1>` per page that names the page: product title, collection title, article title, page title. On the home page, the hero heading or the store name. Section headings are `<h2>`, card titles usually `<h3>`. Let merchants choose a heading level setting where a section might appear in different positions, but default sensibly.
- Render product descriptions, collection descriptions and key product facts in server-side HTML. Content injected by JavaScript is slower to index and invisible to many AI crawlers.
- Internal links: collections link to products, products link back to their collection (breadcrumbs) and to related products, the footer links to key collections and policies.
- Image `alt` text describes the image; it is not a keyword dump.

## robots.txt

Only customise via `templates/robots.txt.liquid`, starting from Shopify's default groups so you keep Shopify's rules:

```liquid
{% for group in robots.default_groups %}
  {{- group.user_agent }}

  {%- for rule in group.rules -%}
    {{ rule }}
  {%- endfor -%}

  {%- if group.user_agent.value == '*' -%}
    {{ 'Disallow: /*?q=*' }}
  {%- endif -%}

  {%- if group.sitemap != blank -%}
    {{ group.sitemap }}
  {%- endif -%}
{% endfor %}
```

Save the current `/robots.txt` output before changing anything and compare afterwards. Never disallow pages you want indexed (`/collections`, `/products`), and don't block CSS or JS. Only add host-specific rules when Markets uses separate domains.

## International SEO

With Shopify Markets, Shopify adds `hreflang` tags automatically through `content_for_header`. Only build them manually if the merchant turns off automatic `hreflang` in Online Store preferences; then generate them from the `localization` object and make sure each localized URL is its own canonical. Build language and country switchers with `{% form 'localization' %}`.

## Structured data

### Products and articles: use Shopify's filter first

```liquid
<script type="application/ld+json">
  {{ product | structured_data }}
</script>
```

`structured_data` outputs a schema.org `Product` for a product without variants, and a `ProductGroup` (with `hasVariant`) for a product with variants, which is what Google's product variant guidelines ask for. For articles it outputs `Article`. Prefer it to hand-written JSON-LD: it stays correct as variants, prices and availability change. Don't output a second, conflicting Product block from the theme or an app; check the rendered page for duplicates.

### Hand-written JSON-LD

When you need types the filter doesn't cover, build JSON-LD with the `json` filter on every dynamic value so quotes and special characters are escaped:

```liquid
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": {{ shop.name | json }},
  "url": {{ request.origin | append: routes.root_url | json }},
  {%- if settings.logo != blank %}
  "logo": {{ settings.logo | image_url: width: 600 | prepend: 'https:' | json }},
  {%- endif %}
  "sameAs": {{ settings.social_links | default: '' | split: ',' | compact | json }}
}
</script>
```

Adapt the setting names to the theme. Useful types for stores:

- `Organization` on the home page (name, url, logo, `sameAs` social profiles). A store-wide return policy (`hasMerchantReturnPolicy` with `MerchantReturnPolicy`) and shipping policy (`ShippingService`) can be nested under `Organization` so Google can show them across merchant listings. Only state policies that match the store's real policies.
- `BreadcrumbList` on product and collection pages, matching the visible breadcrumb.
- `Article` / `BlogPosting` for blog posts (or the `structured_data` filter).
- `WebSite` with `name` for site name selection. The sitelinks search box is retired, so `SearchAction` brings no visible feature.
- `FAQPage` markup no longer produces rich results for ordinary commercial sites; visible, well-structured FAQ content still helps users and AI answers.

Rules:

- Markup must describe content visible on the page.
- Prices in JSON-LD are decimal numbers or strings without currency symbols, with `priceCurrency` set to `cart.currency.iso_code` (or `shop.currency` for a single-currency store). Liquid prices are in hundredths, so `{{ variant.price | divided_by: 100.0 }}` gives the number; never use `money` output in JSON-LD.
- `availability` is a schema.org URL (`https://schema.org/InStock`, `OutOfStock`, `PreOrder`, `BackOrder`).
- Only add `aggregateRating` and `review` from real reviews (usually the reviews app provides this). Never fabricate ratings.
- Validate with Google's Rich Results Test and the Schema Markup Validator on the rendered page, and watch Search Console's merchant listings and product snippets reports.

## AI search and answer engines

AI assistants and AI search features read the same signals, with less patience for JavaScript:

- Server-rendered, specific product facts: materials, dimensions, compatibility, care, what's in the box, shipping and return terms. Put them in the description or in metafield-driven specification blocks, not only in images.
- Clear headings and short, factual sentences that answer real questions ("Is it machine washable?").
- Consistent product identifiers (SKU, GTIN/barcode, brand) in structured data and in the Merchant Center feed.
- Fast, accessible pages: crawlers time out on slow pages too.
- Don't block AI crawlers in `robots.txt` unless the merchant decides to; that is a business decision, not a theme default.
- Current Shopify stores already serve `/agents.md`, `/llms.txt`, `/llms-full.txt` and `/.well-known/ucp` by default (overridable with `templates/agents.md.liquid` or `templates/llms.txt.liquid`). No major search engine ranks on `llms.txt`. Spend effort on server-rendered content and structured data first; see `aeo-geo-and-agentic-commerce.md` for the agent files, AI crawlers and answer-engine content.
- To crawl a live store for all of this, run `node <skill-dir>/scripts/site-crawl.mjs <store-url>`.

## SEO audit order

1. Indexability: robots.txt, `noindex` tags, canonical tags, duplicate templates, password page.
2. Structured data: present, valid, no duplicates, matches visible content.
3. Titles and descriptions: unique, specific, within roughly 60 and 155 characters.
4. Headings and content depth on product and collection pages.
5. Internal linking, breadcrumbs, navigation, orphan pages.
6. Images: alt text, sizes, formats.
7. Performance and mobile (see `performance.md`).

For each finding give the affected page type, the evidence, the fix, and whether it is a rich-result opportunity or hygiene.
