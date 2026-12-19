# Store audit through the Admin API (read-only)

What to read from the store's Admin and what "good" looks like. Everything here is a **query**. During an audit, never run a mutation.

## Getting Admin access

1. **Shopify MCP connector** with a GraphQL query tool (for example the claude.ai Shopify connector, which validates every query against its pinned Admin schema before running it).
2. **Shopify CLI 3.x store commands.** Authenticate once with the scopes the audit needs, then run queries. `store execute` blocks mutations unless `--allow-mutations` is passed.
   ```bash
   shopify store auth --store <shop>.myshopify.com --scopes read_products,read_inventory,read_content,read_online_store_pages,read_themes,read_online_store_navigation,read_markets,read_locales,read_legal_policies,read_files,read_reports --json
   shopify store execute --store <shop>.myshopify.com --query-file store-settings.graphql --json --output-file audit/store-settings.json
   ```
   Payments account details need `read_shopify_payments_accounts`; without it, `shopifyPaymentsAccount` returns an access-denied error. Note that in the report instead of guessing.
3. **No Admin access:** audit the storefront only and say so.

## Schema drift: let the validator correct you

Admin fields are deprecated and replaced every quarter, and a connector may be pinned to a newer version than the docs you remember. Fields that changed recently include `Shop.billingAddress` (now `shopAddress`), `ProductVariant.barcode` (now `barcodes`), `Collection.ruleSet` (now `sources`) and the store `brand` object, which exists in the **Storefront** API but not on the Admin `Shop` type. When a query is rejected, read the error, look the field up (schema tool, or `https://shopify.dev/docs/api/admin-graphql/latest/objects/<Type>.md`), fix only that field and re-run. The queries below ran without errors against a live store's Admin API in December 2026.

Counts such as `productsCount` and `urlRedirectsCount` stop at 10,000 unless you pass `limit: null`.

## Query 0: store profile (for discovery, before any question to the merchant)

```graphql
query StoreProfile {
  shop {
    name description url myshopifyDomain contactEmail currencyCode
    shopAddress { city provinceCode countryCodeV2 }
    primaryDomain { host }
    plan { publicDisplayName }
  }
  productTypes(first: 100) { nodes }
  productVendors(first: 100) { nodes }
  collections(first: 100, sortKey: TITLE) { nodes { title handle productsCount { count } } }
  blogs(first: 10) { nodes { title handle articlesCount { count } } }
  pages(first: 50) { nodes { title handle isPublished } }
}
```

With `read_reports`, ShopifyQL answers best sellers and device split without asking:

```graphql
query { shopifyqlQuery(query: """FROM sales SHOW net_sales, orders GROUP BY product_title SINCE -90d UNTIL today ORDER BY net_sales DESC LIMIT 20""") { tableData { columns { name } rows } parseErrors } }
query { shopifyqlQuery(query: """FROM sessions SHOW sessions GROUP BY session_device_type SINCE -30d UNTIL today ORDER BY sessions DESC""") { tableData { columns { name } rows } parseErrors } }
```

If `parseErrors` is not empty, fix the ShopifyQL and re-run.

## Query 1: store settings

```graphql
query StoreSettings {
  shop {
    name email contactEmail currencyCode ianaTimezone setupRequired checkoutApiSupported
    primaryDomain { url host sslEnabled }
    plan { publicDisplayName shopifyPlus partnerDevelopment }
    shopAddress { countryCodeV2 }
    shopPolicies { type title url updatedAt }
    paymentSettings { supportedDigitalWallets }
    shipsToCountries
    enabledPresentmentCurrencies
    resourceLimits { maxProductVariants maxProductOptions locationLimit redirectLimitReached }
  }
  shopLocales { locale primary published }
  markets(first: 10) { nodes { name handle status type } }
  productsCount(limit: null) { count }
  collectionsCount { count }
  urlRedirectsCount(limit: null) { count }
  menus(first: 25) { nodes { title handle items { title url type items { title url items { title url } } } } }
  themes(first: 20) { nodes { id name role themeStoreId updatedAt } }
}
```

Optional, with `read_shopify_payments_accounts`: `shopifyPaymentsAccount { activated country }`.

## Query 2: theme configuration (favicon, logo, app embeds, agent and robots overrides)

```graphql
query ThemeConfig($id: ID!) {
  theme(id: $id) {
    name role themeStoreId
    files(filenames: [
      "config/settings_data.json", "config/settings_schema.json", "sections/header-group.json",
      "sections/footer-group.json", "layout/theme.liquid", "templates/robots.txt.liquid",
      "templates/agents.md.liquid", "templates/llms.txt.liquid", "templates/llms-full.txt.liquid"
    ], first: 20) {
      nodes { filename size updatedAt body { ... on OnlineStoreThemeFileBodyText { content } } }
      userErrors { code filename }
    }
  }
}
```

`NOT_FOUND` in `userErrors` for the optional templates is normal: it means Shopify's defaults are in use. Strip the leading `/* … */` comment from JSON files before parsing them.

What to read from the result:

- **Favicon:** `current.favicon` in `settings_data.json` (most themes; the setting ID is theme-specific, so confirm in `settings_schema.json`). Missing means browsers and Google show a generic icon.
- **Logo:** usually a setting on the header section in `sections/header-group.json` (or `current.logo` in older themes). Check that it exists, that its image is at least 2x its displayed width, and that the header has a text fallback.
- **App embeds:** entries in `current.blocks` with a `type` starting `shopify://apps/`. `"disabled": true` means the embed is switched off. Embeds left on for uninstalled or unused apps cost load time.
- **Theme age:** `themeStoreId` plus the theme's own version in `settings_schema.json` (`theme_info` → `theme_version`). Compare with the current version on the Theme Store; old versions miss performance and accessibility fixes.

## Query 3: catalog (paginate; 100 items per page maximum)

```graphql
query CatalogPage($first: Int!, $after: String) {
  products(first: $first, after: $after, query: "status:active", sortKey: UPDATED_AT, reverse: true) {
    pageInfo { hasNextPage endCursor }
    nodes {
      id title handle vendor productType tags status onlineStoreUrl
      description(truncateAt: 600)
      seo { title description }
      category { fullName }
      mediaCount { count }
      featuredMedia { ... on MediaImage { image { url width height altText } } }
      media(first: 15) { nodes { mediaContentType alt ... on MediaImage { image { width height } } } }
      variantsCount { count }
      variants(first: 5) { nodes { sku price compareAtPrice inventoryQuantity } }
    }
  }
}
```

For catalogs over about 2,000 products, sample (newest 300, a random slice of pages, and the products in the main menu's collections) unless the user asks for a full pass. A full pass uses a bulk query (`bulkOperationRunQuery`, or `shopify store bulk execute` in the CLI): it is read-only in effect but is a mutation call, so mention it before running it.

## Query 4: collections, pages, articles, redirects

```graphql
query Content {
  collections(first: 100, sortKey: UPDATED_AT, reverse: true) {
    pageInfo { hasNextPage endCursor }
    nodes { title handle description(truncateAt: 400) seo { title description } image { url width height altText } productsCount { count } templateSuffix sortOrder }
  }
  pages(first: 100) { nodes { title handle isPublished bodySummary templateSuffix } }
  articles(first: 50, sortKey: PUBLISHED_AT, reverse: true) { nodes { title handle isPublished publishedAt blog { handle } image { altText width } summary } }
}
```

## Checklist and thresholds

### Payments and checkout

| Check | Good | Why |
| --- | --- | --- |
| `supportedDigitalWallets` | Includes `SHOPIFY_PAY`, plus `APPLE_PAY` and `GOOGLE_PAY` where available | Accelerated wallets cut mobile checkout to a few taps |
| Shopify Payments active (if scope allows) | `activated: true` in supported countries | Needed for Shop Pay, wallets and Shop Pay Installments; third-party gateways add a redirect |
| Express checkout buttons | Rendered on PDP and cart (confirm on the storefront with the device test) | Theme setting, often off by default on the product page |
| Checkout branding | Matches the storefront (logo, colours) | Ask the merchant to check Settings > Checkout > Customize; some branding needs Plus |

Payment provider changes are merchant-only actions. Never change payment settings.

### Trust, legal and contact

- `shopPolicies` includes REFUND_POLICY, PRIVACY_POLICY, TERMS_OF_SERVICE, SHIPPING_POLICY and CONTACT_INFORMATION. Each linked in the footer (check the `footer` menu items).
- A published contact page (pages query) with a real response time. `contactEmail` set to a monitored address.
- Policy pages are not unpublished duplicates of Shopify's policies (look for unpublished pages named like policies).
- Wording of legal policies is a merchant decision. Flag gaps; do not write legal text without being asked.

### Domains, markets and languages

- `primaryDomain.sslEnabled` true, host is the brand domain (not `*.myshopify.com`).
- Every active market has a currency and language the customer expects. Published `shopLocales` have translated content (spot-check a product in each language).
- `shipsToCountries` matches what the store advertises (free-shipping bars, FAQs).

### Branding assets

| Asset | Good |
| --- | --- |
| Favicon | Set; square PNG or SVG, at least 48x48 (Google Search asks for a multiple of 48 px square); readable at 16 px |
| Logo | Set in header; SVG or PNG at least 2x displayed width; transparent background; alt text equals the store name |
| Social share image | `og:image` present on home, collection and product pages (check with `site-crawl.mjs`); 1200x630 |

### Navigation

- Main menu: 5 to 8 top-level items for most stores; every item resolves (no 404s: fetch each URL); no more than three levels.
- Footer menus: policies, contact, shipping, returns, about, FAQ.
- Search is reachable from every page on phones.
- `redirectLimitReached` false; redirects exist for deleted or renamed products and collections (spot-check 404s found by the crawl).

### Products

| Check | Good | Flag |
| --- | --- | --- |
| Image count | 4 to 8 images, at least one in context or in use | 0 or 1 image |
| Image resolution | Longest side at least 2048 px for zoom; at least 1024 px | Under 800 px |
| Image consistency | Same aspect ratio within a collection (usually square or 4:5) | Mixed ratios that make grids jump |
| Alt text | Present and describes the image | Missing, or the filename, or identical on every image |
| Title | Under about 70 characters, brand or key attribute first | All caps, keyword stuffing, supplier codes |
| Description | 150+ words of real information (use, materials, dimensions, care, what's in the box) | Empty, one line, or pasted supplier text with another brand's name |
| SEO title / description | Filled; title 50 to 60 characters; description 120 to 155 | Empty (Shopify falls back to title and description start) |
| Category | Set from Shopify's standard product taxonomy | Unset (weakens Shopping, Shopify Catalog and AI channels) |
| Price sanity | `compareAtPrice` empty or greater than `price` | `compareAtPrice` lower than or equal to price |
| Inventory | Sellable variants in stock or a back-in-stock path | Active products with every variant at 0 and no restock message |
| Vendor / type | Consistent spelling | Variants of the same vendor name |

### Collections

- Description of at least 50 to 150 words at the top or bottom of the page (supports SEO and AEO).
- Image set, with alt text, if the theme shows collection images (cards, banners).
- SEO title and description filled.
- Not empty (`productsCount` 0) unless intentionally hidden; not a catch-all with thousands of unsorted products as a main menu destination.
- Sort order deliberate (best selling or manual for key collections).

### Content

- Pages: no thin or placeholder pages published ("Lorem", "Coming soon", empty `bodySummary`).
- Blog: posting cadence, articles with images, alt text and internal links to collections and products.

## Turning results into findings

Compute counts and percentages with code, not by eye: for example "312 of 1,840 active products (17%) have only one image" with the query file and a list of handles saved to `audit/catalog-one-image.csv`. Give the merchant the list, not just the number.
