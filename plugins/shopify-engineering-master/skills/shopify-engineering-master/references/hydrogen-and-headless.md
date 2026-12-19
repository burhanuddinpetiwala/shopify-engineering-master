# Hydrogen and headless storefronts

Go headless only when the Liquid theme genuinely can't do the job (a custom app-like experience, a content platform, multiple brands on one stack). A well-built theme is faster to ship, cheaper to run and keeps the theme editor, apps and Shopify's checkout integrations. Say so when it applies.

## Hydrogen has two lines. Pick the version first.

- **Hydrogen `2026-10`** is an SDK added to an app in the developer's own framework (Next.js, React Router, Nuxt, Astro, SvelteKit, SolidStart).
- **Hydrogen `2026-04` and earlier** is a full-stack framework: `2025-05` to `2026-04` on React Router, `2025-04` and earlier on Remix, usually deployed to Oxygen.

Never mix exports from the two lines in one project. Decide from the project:

1. The developer names a version (`2026-04`) or package version (`2026.4.7` maps to `2026-04`): use it.
2. `package.json` lists `@shopify/hydrogen`: use the installed version (read it from the lockfile or `node_modules/@shopify/hydrogen/package.json` when the range is loose). `2026.10.x` is `2026-10`.
3. Only `@shopify/hydrogen-react`: use its version and import only from it.
4. Imports from `@remix-run/react` with Hydrogen: `2025-04`. Imports from `@shopify/remix-oxygen`, or `CartForm` / `Image` from `@shopify/hydrogen`: `2026-04`.
5. A Next.js, Nuxt, Astro, SvelteKit or SolidStart project, or nothing else matches: `2026-10`.
6. Asked to upgrade without a target: migrate to `2026-10`.

State the version you chose in your answer.

## Hydrogen 2026-10 essentials

- Import core functions from `@shopify/hydrogen`, React components and hooks from `@shopify/hydrogen/react`, Vue from `@shopify/hydrogen/vue`, customer account features from `@shopify/hydrogen/customer-account`.
- Storefront API client: `createStorefrontClient({ type, requestContext, config })` with `requestContext` from `createShopifyRequestContext`; call `client.graphql(QUERY, { variables, cache })`, which returns `{ data, errors, headers }`. Check `errors` before reading data. There is no `context.storefront` in 2026-10.
- Serve Shopify's required routes (such as `/api/cart`) with `handleShopifyRoutes`.
- Analytics: render `ShopifyScripts` (React/Vue) in the root layout, or `renderShopifyScriptTags` on the server plus `initializeShopifyScripts` in the browser for other frameworks.
- Money with `formatMoney`; images with plain `<img>` or the framework's image component.
- Removed in 2026-10: `Image`, `Video`, `ExternalVideo`, `MediaFile`, `Money`, `RichText`, `Pagination`, `CartForm`, the `Analytics` components and `getSeoMeta`.
- Setup in an existing project: `npx @shopify/hydrogen@latest setup`, which also copies Hydrogen's own agent skills into `.claude/skills/` and `.agents/skills/`. Read the relevant Hydrogen skill (for example `hydrogen-cart-ui`) before building that feature; sync them with `npx @shopify/hydrogen skills sync`.
- Guides (each available as `.md`): data fetching and caching, products, cart and cart drawer, collections and search, customer accounts, analytics and consent, markets, Shop Pay, installed apps, deploy to Oxygen or other runtimes, production checklist, migrate. Index: `https://shopify.dev/docs/storefronts/hydrogen`. Skip pages under `/docs/storefronts/headless/legacy` for 2026-10 work.
- New storefronts: Shopify's React Router template (deploys to Oxygen) or Vercel Shop (Next.js, deploys to Vercel).

## Hydrogen 2026-04 and earlier essentials

Components `Image`, `Money`, `CartForm` and the `Analytics.*` components from `@shopify/hydrogen`; cart managed with `CartForm` (not `CartProvider`/`useCart`); routing from `react-router` (2025-05+) or Remix packages (2025-04 and earlier); docs under the legacy Hydrogen section and the Hydrogen Cookbook.

## Storefront API without Hydrogen

- Endpoint: `https://<store>.myshopify.com/api/<version>/graphql.json`, header `X-Shopify-Storefront-Access-Token` (public token in the browser; private token with `Shopify-Storefront-Private-Token` on servers). Keep tokens in secure configuration, never in examples or logs.
- Buyer traffic isn't rate-limited, but keep queries lean: request only the fields you render, paginate with cursors (`first`, `after`, `pageInfo`).
- Use `@inContext(country: CA, language: FR)` for Markets pricing and translations, and the `cart*` mutations for carts (`cartCreate`, `cartLinesAdd`, `cartLinesUpdate`, `cartLinesRemove`, `cartBuyerIdentityUpdate`), then send the buyer to `cart.checkoutUrl`.
- Build against **mock.shop** when there is no store yet: `POST https://<store>.mock.shop/api` with a JSON body, no token. Its checkout is mocked and it has no Customer Account API.

## Customer Account API

The modern way to sign customers in on headless storefronts: OAuth 2.0 with PKCE against Shopify's customer accounts, then GraphQL for orders, addresses and profile. Limits are cost points per store and customer plus 3,000 requests per minute per customer. Hydrogen wraps it in `@shopify/hydrogen/customer-account`. Local development needs HTTPS (Hydrogen ships a `localHttps` Vite plugin).

## Headless SEO and performance

Server-render product and collection pages, output canonical URLs, titles, descriptions, Open Graph tags, JSON-LD (Product/ProductGroup, BreadcrumbList, Organization), `sitemap.xml` and `robots.txt` yourself (a theme gets these from Shopify; a headless site doesn't), and cache Storefront API responses sensibly.
