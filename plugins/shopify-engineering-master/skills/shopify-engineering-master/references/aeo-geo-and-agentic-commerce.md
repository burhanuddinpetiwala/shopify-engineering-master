# AEO, GEO and agentic commerce on Shopify

- **AEO (answer engine optimization):** getting the store's pages quoted as the answer in Google AI Overviews and AI Mode, ChatGPT search, Perplexity, Copilot and Gemini.
- **GEO (generative engine optimization):** the same goal from the content side. Make the brand and products easy for a language model to understand, trust and recommend.
- **Agentic commerce:** AI agents that browse, build carts and check out for a shopper.

The foundations are the same as classic SEO: crawlable server-rendered pages, accurate structured data, clear factual content and a fast site. The Shopify-specific parts below are what changed in 2026. Verify the current state on the live store and on shopify.dev before advising; this area is changing month to month.

## What Shopify serves by default (verify per store)

On current Shopify storefronts these respond without any merchant work (checked on a live store, December 2026):

| URL | What it is | Control |
| --- | --- | --- |
| `/agents.md` | Shopify's canonical agent-discovery file (Markdown): how agents can shop the store through the Shop skill, the Universal Commerce Protocol (UCP) and WebMCP | Override with `templates/agents.md.liquid` |
| `/llms.txt` | Alternate URL for the same content | `templates/llms.txt.liquid`, else `agents.md.liquid`, else Shopify's default |
| `/llms-full.txt` | Alternate URL | `templates/llms-full.txt.liquid`, else `agents.md.liquid`, else Shopify's default |
| `/.well-known/ucp` | UCP discovery profile (JSON) | Managed by Shopify |
| `/sitemap.xml` | Sitemap index; includes `sitemap_agentic_discovery.xml` on current stores | Managed; cannot be edited |
| `/robots.txt` | Crawl rules | `templates/robots.txt.liquid` |

Facts about the agent templates, from shopify.dev (`templates/agents-md-liquid` and `templates/llms-txt-liquid`):

- A lone `agents.md.liquid` applies to all three URLs; a dedicated `llms.txt.liquid` or `llms-full.txt.liquid` overrides only its own URL.
- Only the `request` and `agents` objects are available. Global objects (`shop`, `collections`, `pages`, `articles`, `blogs`, `linklists`) render blank, so use `agents` properties or hard-coded text.
- `agents` properties: `store_name`, `store_url`, `ucp_discovery_url`, `mcp_endpoint_url`, `ucp_versions`, `currency`, `sitemap_url`.
- It must be a `.liquid` file, not a JSON template. Plain text or Markdown with Liquid.
- Served only at the bare primary domain, with no locale or Markets prefix and no localized version.
- Do not put private merchant data (contact emails, phone numbers) in it: the file is cached and served to every agent.
- A custom template replaces the managed one, so the merchant then maintains it, including future protocol changes. **Recommend the default** unless there is a concrete reason. Good reasons: the store needs to state policies agents get wrong (shipping regions, restricted products, B2B terms), or a separate `/llms.txt` with a curated map of the best content.

If you do write one, start from Shopify's sample on the `agents.md.liquid` page and keep the UCP and MCP sections intact, then add a short, factual "About this store" and "Key pages" section with hard-coded URLs:

```liquid
# {{ agents.store_name }}

{{ agents.store_name }} sells <one factual sentence: what, for whom, where it ships>.

## Shopping through agents
- UCP discovery: {{ agents.ucp_discovery_url }}
- MCP endpoint: {{ agents.mcp_endpoint_url }}
- Prices are in {{ agents.currency }}. Sitemap: {{ agents.sitemap_url }}

## Key pages
- [Shipping and delivery]({{ agents.store_url }}/policies/shipping-policy)
- [Returns]({{ agents.store_url }}/policies/refund-policy)
- [Size and fit guide]({{ agents.store_url }}/pages/size-guide)
```

`llms.txt` is not used by Google Search; Google's guidance for AI features is ordinary SEO advice. Treat the agent files as hygiene, not a ranking lever.

## Agentic Storefronts and Shopify Catalog

Shopify lists eligible products in **Shopify Catalog**, which feeds AI channels (ChatGPT, Microsoft Copilot, AI Mode in Google Search, the Gemini app and others). Agentic Storefronts is managed in the Shopify admin (its own Agentic page), where merchants can see channels and, for some channels, turn direct checkout on or off. Availability depends on country, plan and eligibility; check the Shopify Help Center before telling a merchant what applies to them.

What the merchant can do to be represented well in those channels, all of which is ordinary catalog quality:

- Set the **product category** (Shopify standard taxonomy) and category metafields (colour, size, material).
- Fill **GTIN / barcodes**, vendor/brand, and accurate variant options.
- Real **product descriptions** with specs, dimensions, materials, compatibility and care.
- Accurate **inventory and prices**; published **shipping and refund policies**.
- High-quality images with descriptive alt text.

## Robots.txt and AI crawlers

The crawl script reports, for each known crawler, whether robots.txt blocks the root. Before changing anything, separate the crawler types, because blocking them has different effects:

- **Search and answer crawlers** (Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, PerplexityBot): blocking them removes the store from those search and answer results.
- **User-triggered fetchers** (ChatGPT-User, Claude-User, Perplexity-User): they fetch a page because a person asked about it.
- **Training crawlers and opt-out tokens** (GPTBot, ClaudeBot, CCBot, Google-Extended, Applebot-Extended): blocking them limits use for model training. Google-Extended does not affect Google Search ranking.

Whether to block training crawlers is the merchant's business decision. Present the trade-off; do not change it unasked. Edits go in `templates/robots.txt.liquid`, keeping Shopify's default groups (loop over `robots.default_groups`) and adding rules outside the loop. Save the current `/robots.txt` before publishing and compare it with the rendered output.

## Content that answer engines quote

- **Answer first.** Open each product, collection and guide page with one or two sentences that directly answer the main question ("This 3-seat sofa bed seats three and sleeps two on a 140 x 190 cm mattress"). Then details.
- **Specific facts beat adjectives.** Dimensions, weights, capacities, materials, certifications, compatibility, warranty terms, delivery times by region.
- **Question headings** that mirror real customer questions (from support, reviews, Search Console, "People also ask"), each answered in 40 to 80 words.
- **Comparison and decision content**: "X vs Y", "how to choose", sizing guides, buying guides by use case. Link each to the relevant collections and products.
- **Tables** for specs and comparisons (HTML tables, not images of tables).
- **Consistent entity facts.** The same store name, address, policies and claims everywhere (site, Google Business Profile, marketplaces, social bios).
- **Trust signals** with substance: real reviews (with Review / AggregateRating structured data supplied by the review app), named authors on guides, updated dates, clear returns and shipping terms.
- **No invented claims.** Never fabricate reviews, ratings, awards, statistics, or medical, safety or environmental claims. Regulated categories (health, supplements, children's products, mobility aids) need wording the merchant has approved.

## Structured data that matters for AI and shopping

On product pages, one complete `Product` (or `ProductGroup` with `hasVariant`) block, normally from `{{ product | structured_data }}`, with: name, image, description, brand, sku, gtin, offers (price, priceCurrency, availability, url), and where possible `shippingDetails` and `hasMerchantReturnPolicy`. Review apps add `aggregateRating` and `review`; never hard-code them. Avoid duplicate Product blocks from the theme and an app that disagree with each other (the crawl script flags pages with more than one).

Also: `Organization` (or `OnlineStore`) with logo and `sameAs` on the home page, `BreadcrumbList` on collections, products and articles, `Article` on blog posts (the `structured_data` filter outputs it for articles), and `FAQPage` only where the page shows those questions and answers visibly.

Validate with Google's Rich Results Test and Schema.org validator for a sample page of each template.

## Measuring

- **Search Console:** indexing, queries, rich result reports. Google AI Overviews and AI Mode traffic is counted inside Search Console's web search totals.
- **Shopify Analytics:** sessions and orders by referrer; AI channels appear as referrers (for example chatgpt.com, perplexity.ai, copilot.microsoft.com, gemini.google.com). Orders placed through Agentic Storefronts are attributed in the admin.
- **Spot checks:** ask the main answer engines the store's top category questions and record whether and how the store is cited. Repeat monthly; results vary run to run.
