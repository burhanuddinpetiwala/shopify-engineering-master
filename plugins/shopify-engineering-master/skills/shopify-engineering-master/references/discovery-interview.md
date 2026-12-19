# Discovery: learn the store first, then ask only what it cannot tell you

Audits measure the store against best practice. Discovery measures it against **what this merchant is trying to do**, which decides priorities. It has two steps, always in this order:

1. **Build the Store profile from data, without asking anything.** Everything the Shopify connection and the public storefront can answer is collected here.
2. **Ask the merchant only about the gaps:** goals, audience, references, constraints, proof and anything the data leaves unclear.

## The rule

**Never ask the merchant for something the store can tell you.** That includes the store or business name, logo, favicon, brand colours and fonts, contact details, address or country, domain, currency, markets and languages, what they sell, products, collections, vendors, product types, price range, policies (shipping, returns, privacy, terms), payment wallets, theme, installed app embeds, social links, blog topics, About page content, and, when analytics access exists, device split and best sellers.

If a fact is in the data, use it. If the data is ambiguous or contradictory (two logos, prices that suggest two different audiences, an About page that disagrees with the catalog), do not ask an open question. State what you found and ask the merchant to confirm or correct it in one line ("Your About page says you serve clinics, but 90% of sales are home furniture. Which audience comes first?").

## Step 1: build the Store profile (no questions)

Collect in parallel, then write it into `store-brief.md` (template below), marking each fact with its source.

| Fact | Where to get it |
| --- | --- |
| Name, description, contact email, country and city, domain, plan, currency | Admin `shop { name description url contactEmail currencyCode shopAddress { city provinceCode countryCodeV2 } primaryDomain { host } plan { publicDisplayName } }` |
| Markets, languages, currencies, shipping countries | `markets`, `shopLocales`, `shop.enabledPresentmentCurrencies`, `shop.shipsToCountries` (see `store-audit-admin.md`, Query 1) |
| Policies (shipping, returns, privacy, terms, contact) | `shop.shopPolicies`; read the shipping and refund text for delivery times, free-shipping threshold and return window |
| Payment wallets | `shop.paymentSettings.supportedDigitalWallets` |
| What they sell | `productTypes(first: 100) { nodes }`, `productVendors(first: 100) { nodes }`, collections with product counts, `productsCount` |
| Price range and typical price | Compute from the catalog sample (Query 3): min, median, 90th percentile |
| Best sellers and device split | With `read_reports`: ShopifyQL through `shopifyqlQuery`, for example `FROM sales SHOW net_sales, orders GROUP BY product_title SINCE -90d UNTIL today ORDER BY net_sales DESC LIMIT 20` and `FROM sessions SHOW sessions GROUP BY session_device_type SINCE -30d UNTIL today` |
| Logo, favicon, brand colours, fonts, social links | Live theme files (Query 2): `settings_data.json` (colour schemes, `type_*_font`, `favicon`, social link settings) and the header section in `sections/header-group.json` |
| Theme and apps | Live theme name, `themeStoreId`, theme version; app embeds in `settings_data.json`; app blocks in templates |
| Reviews and proof | Review app embed or blocks; `aggregateRating` in product JSON-LD (crawl); badges, guarantees and press on the home page and PDP |
| Story, positioning, audience hints | Published pages (About, FAQ, Contact), home page hero and headings, blog titles and categories |
| Customer questions | FAQ page, product FAQ blocks or metafields, blog topics, policy pages |
| Current SEO and UX state | `site-crawl.mjs` and `ux-device-matrix.mjs` baselines |

Without Admin access, get what the storefront shows (home page, About and FAQ pages, policies at `/policies/*`, a product, a collection, `/agents.md`, the sitemap and JSON-LD) and note which facts are missing.

Then **show the profile to the merchant** as a short summary (8 to 12 lines), so they can correct it in one reply instead of answering questions you could have answered yourself.

## Step 2: find the gaps

Go through this list. Ask about an item only if the profile does not answer it, or answers it ambiguously.

| Topic | Usually needs asking? | Why |
| --- | --- | --- |
| Goal for the next 90 days and how success is measured | Yes | Not in any data |
| Target customer (who they want, not only who buys today) | Usually | Sales data shows today's buyers, not the intended audience |
| Scope of change (fix only, refresh, redesign, new build) and whether code can change | Yes | A decision |
| Constraints: brand rules that must stay, apps they depend on, deadlines, budget for apps, regulated claims | Yes, but only the parts the data cannot show | Brand rules and deadlines are not stored anywhere |
| Brand personality and references they like or dislike | Only for redesigns or brand work | Taste is not in the data |
| Hero products or collections to push | Only if best sellers, margins or seasonality are unknown or the merchant's priority may differ from sales | Margins are rarely in Shopify |
| Proof they have but don't show (reviews elsewhere, certifications, warranties, press) | Only if the store shows little proof | You can only see what is published |
| Customer journey specifics (comparison, compatibility, bundles, subscriptions, B2B, booking) | Only if the catalog suggests it and the store doesn't handle it | |
| Operations limits (shipping regions, lead times, pre-orders, stock depth) | Only where policies and data are silent or contradictory | |
| Content capacity (who writes, photographs, blogs) | Only if the plan depends on new content | |

## Step 3: ask

- **One round is normal; two at most.** A second round only for a redesign or new build, or when the first answers open new questions.
- **Use the host's structured question tool** when there is one (`AskUserQuestion` in Claude Code and the Claude apps): up to 4 questions per round, 2 to 4 options each, multi-select where answers are not exclusive, the recommended option first. The merchant can always type their own answer. Otherwise ask in plain text, numbered.
- **Build options from the data**, so each question is quick to answer and clearly about their store: "Your best sellers are wheelchairs and carports, and your collections span 40 departments. Which should the homepage lead with: (a) health and mobility, (b) outdoor and garage, (c) seasonal deals, (d) keep it broad?" Name other stores only as references for feel, never to copy.
- **Show, then ask** for visual choices: a screenshot of their page with the issue marked, or two small mockups.
- **Never ask for credentials,** payment details, or personal data about customers.
- **Stop when answers stop changing the plan.** If the merchant wants no questions at all, proceed from the profile and mark goal-dependent recommendations as assumptions.

## Store brief (save this; every agent reads it)

Write `store-brief.md` in the working folder (and to the user's project docs if the host has them). Tag each line with its source: `[store]` for Admin data, `[site]` for the storefront, `[analytics]`, `[merchant]` for answers, `[assumed]` for anything inferred and not confirmed.

```markdown
# Store brief: <store name> (<url>)
Updated: <date>. Admin access: <connector | CLI | none>. Analytics: <yes | no>.

## Profile (from the store)
- Sells: <types and top collections> [store]   Price: <min / median / p90> [store]
- Currency, markets, languages: … [store]   Ships to: … [store]   Plan: … [store]
- Policies: free shipping over …, returns … days, delivery … [store]
- Wallets: … [store]   Theme: <name, version> [store]   App embeds: … [store]
- Brand: logo …, colours …, fonts … [store]   Social: … [store]
- Proof shown: reviews <app, count, average> [site], guarantees … [site]
- Best sellers (90 days): … [analytics]   Devices (30 days): desktop …%, mobile …% [analytics]

## Goals (from the merchant)
- Primary goal (90 days): … [merchant]   Success measure: … [merchant]
- Target customer: … [merchant]
## Scope and constraints
- Change level: …   Code allowed: …   Must keep: …   Deadlines: …   Regulated claims: … [merchant]
## Taste (redesigns only)
- Personality: …   References: likes …, dislikes … [merchant]
## Open questions and assumptions
- … [assumed]
```
