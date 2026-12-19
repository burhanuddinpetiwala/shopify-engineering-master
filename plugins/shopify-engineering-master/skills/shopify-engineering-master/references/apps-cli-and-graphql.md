# Apps, Admin GraphQL and the CLI

## Building an app

- Scaffold with `shopify app init` (React Router template recommended for Node; official libraries also exist for Rails, PHP and Python). Never hand-roll `shopify.app.toml`.
- `shopify app dev` runs it on a development store with a tunnel; `shopify app deploy` releases a version of the app's configuration and extensions. Don't deploy for the user unless asked.
- Validate configuration with `shopify app config validate --json` (use `--config <name>` for `shopify.app.<name>.toml`).
- Declare access scopes, webhooks, metafield and metaobject definitions, and app proxy settings in `shopify.app.toml`. Request the minimum scopes.
- Use Shopify's official libraries for OAuth, session tokens (embedded apps), webhook HMAC verification and the three mandatory compliance webhooks (`customers/data_request`, `customers/redact`, `shop/redact`).
- Embedded admin UI: App Home with App Bridge and Polaris web components, or a Shopify-hosted App Home extension (`admin.app.home.render`, API `2026-07`+). Admin UI extensions add blocks, actions and links inside admin pages.
- Security review: `shopify app security check --print-instructions --json`.
- Before App Store submission, review the App Store requirements (performance impact on storefronts, billing through the Billing API or managed pricing, GDPR webhooks, no theme code injection).

## Admin GraphQL API

- Endpoint `https://<store>.myshopify.com/admin/api/<version>/graphql.json`, header `X-Shopify-Access-Token`. The REST Admin API has been legacy since October 2024; new public apps must use GraphQL only.
- Rate limiting is by calculated query cost (a leaky bucket per app and store, sized by plan). Read `extensions.cost` in responses, request only the fields you need, and paginate with `first`/`after`/`pageInfo { hasNextPage endCursor }` (max 250 per page). For large exports and imports use bulk operations (`bulkOperationRunQuery`, `bulkOperationRunMutation`).
- IDs are global IDs: `gid://shopify/Product/123`.
- Always select `userErrors { field message }` (and `code` where offered) on mutations and check them; a 200 response can still contain errors.
- Products use the product model with options and variants: `productCreate`, `productUpdate`, `productVariantsBulkCreate` / `Update`, `productSet` for sync-style writes. Inventory with `inventorySetQuantities` / `inventoryAdjustQuantities`, quantities by location and name (`available`, `on_hand`).
- Metafields with `metafieldsSet` (up to 25 per call), metaobjects with `metaobjectUpsert`.
- Files with `stagedUploadsCreate` then `fileCreate`; poll `fileStatus` until `READY`.
- Theme files with `themeFilesUpsert` / `themeFilesCopy` / `themeFilesDelete`; read back after writing (see `theme-json-editing.md`), and never modify the live theme without the merchant's go-ahead.
- Analytics questions (sales, orders, sessions over time) are answered with ShopifyQL through the `shopifyqlQuery` field (scope `read_reports`), not by summing orders yourself.

```graphql
query ProductsPage($cursor: String) {
  products(first: 100, after: $cursor, query: "status:active") {
    nodes { id title handle totalInventory }
    pageInfo { hasNextPage endCursor }
  }
}
```

## Running operations against a store from the CLI

```bash
shopify store auth --store my-store.myshopify.com --scopes read_products --json
shopify store execute --store my-store.myshopify.com --query 'query { shop { name } }' --json
```

Mutations need `--allow-mutations`. Validate the operation first, use the narrowest scopes, show the user the exact command and data before running anything that writes, and never pass secrets or customer data you weren't given for that purpose.

## Webhooks

Prefer app-specific webhook subscriptions declared in `shopify.app.toml`. Verify HMAC, respond 200 quickly and process asynchronously, make handlers idempotent (webhooks can repeat or arrive out of order), and reconcile with periodic queries for critical data.
