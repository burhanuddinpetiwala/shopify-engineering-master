# Reviewing Shopify code

Review in this order. For every issue give the file and line, why it is wrong, the corrected code, and a severity:

- **Blocker:** won't run, won't save, breaks checkout or cart, leaks a secret, or makes a page inaccessible to some shoppers.
- **Major:** wrong in production (prices, routes, translations, performance regressions, merchant can't edit it).
- **Minor:** style, naming, small improvements.

## 1. Run the tools first

- `shopify theme check` (or `scripts/validate-theme.mjs`), and `scripts/check-theme-json.mjs` for any JSON template change.
- Dev MCP / AI Toolkit validators for GraphQL and extension code.
- `shopify app config validate --json` for app TOML.

Tool errors are blockers. Then read for what tools can't catch.

## 2. Invented or deprecated APIs

- Every filter, tag, object property, setting type, GraphQL field, extension target and component must exist in the docs. Common fakes: `titleize`, `where_exp`, `number_with_delimiter`, `xml_escape`, metafields printed without `.value`, Rails or Jekyll helpers.
- Deprecated: `{% include %}`, `img_url`, `img_tag`, `*_img_url` filters, `checkout.liquid`, Shopify Scripts (Ruby), legacy discount Function APIs (`order_discounts`, `product_discounts`, `shipping_discounts`) for new work, REST Admin API for new app features.

## 3. Commerce correctness

- Prices through `money` filters; JSON-LD prices as decimals with currency.
- Routes from `routes`, URLs from `product.url` / `collection.url`.
- Variant logic uses Shopify's data (`options_with_values`, `selected_or_first_available_variant`), with a hidden `id` input in the product form.
- Cart updates through the Ajax Cart API with bundled section rendering, not a hand-built cart DOM or a localStorage cart.
- Product data from metafields, not parsed from titles, tags or descriptions.
- Real inventory and real reviews only.

## 4. Theme platform rules

- `{{ block.shopify_attributes }}` on every block wrapper.
- No theme blocks and local blocks in the same section.
- Settings exist for everything the merchant should change; no hardcoded copy, colors, URLs or product handles.
- Every customer-facing string uses `t` with a key that exists in `en.default.json`.
- Schema valid: correct types, legal defaults, `range` values on the step, `select` defaults in options, no `default` on resource pickers, presets that render well.
- `{% stylesheet %}` / `{% javascript %}` contain no Liquid; one of each per file.
- Snippets and statically rendered blocks start with LiquidDoc; `render` calls pass all required parameters.
- Loops: no `for` over more than 50 items without `paginate`; no metafield access or nested product/variant loops that grow with the catalogue.

## 5. Performance

- LCP image not lazy, has `fetchpriority="high"`, isn't a CSS background, isn't hidden by an animation.
- All images via `image_tag` with `widths` and `sizes`; width and height present.
- Scripts deferred; no parser-blocking scripts; no libraries for what CSS or the platform does; components load code on interaction.
- No new render-blocking third-party scripts in `theme.liquid`.

## 6. Accessibility

- Buttons are `<button>`, links are `<a href>`; no clickable `<div>`.
- Labels for every input, alt text for every image, visible focus, keyboard support for menus, drawers, carousels and dialogs, announcements for dynamic changes, sufficient contrast.

## 7. Security and privacy

- No Admin API tokens, private app passwords, API secrets or customer data in theme files or front-end JS.
- Escape untrusted values (`escape` in HTML attributes, `json` in scripts). Never put customer input into `_html` translations.
- App backends verify webhook HMACs and session tokens with Shopify's official libraries, request the minimum access scopes, and handle GDPR compliance webhooks.
- Tracking respects the Customer Privacy API and consent.

## 8. Merchant and maintainability

- Names merchants understand, sensible defaults, finished-looking presets.
- No duplicated code that a snippet or block should own.
- No commented-out dead code shipped.

## Writing the review

Start with a one-line verdict (ship, ship after fixes, don't ship). List blockers first, then major, then minor. Show corrected code for each blocker. End with what you verified with tools and what you could not verify.
