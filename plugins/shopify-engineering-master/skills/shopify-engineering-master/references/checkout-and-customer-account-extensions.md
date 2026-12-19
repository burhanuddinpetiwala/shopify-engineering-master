# Checkout and customer account UI extensions

`checkout.liquid` is gone. Checkout, the Thank you page and customer accounts are customised with UI extensions (plus branding settings and Functions), which keep checkout upgrade-safe and fast.

## Basics

- Scaffold: `shopify app generate extension --template checkout_ui --name my-checkout-extension` or `--template customer_account_ui`.
- Current API version `2026-10`. Extensions are built with Preact and Shopify's Polaris web components (`<s-banner>`, `<s-stack>`, `<s-text>`, `<s-button>`), rendered through remote-dom in a sandbox. They can't touch the checkout DOM or run arbitrary scripts on the page.
- Compiled bundle limit: 64 KB (128 KB for full-page customer account extensions).
- Plan limits: extensions in the information, shipping and payment steps need Shopify Plus. Thank you page and customer account targets are available more widely.
- `shopify app dev` previews extensions on a development store.

```tsx
import '@shopify/ui-extensions/preact';
import { render } from 'preact';

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const { lines } = shopify;
  const hasGift = lines.value.some((line) => line.attributes.some((a) => a.key === '_gift'));
  if (!hasGift) return null;
  return <s-banner tone="info" heading="Gift order">We'll include a gift receipt.</s-banner>;
}
```

The global `shopify` object exposes the APIs for the target (cart lines, buyer identity, delivery, discounts, attributes, metafields, localization, settings, storage, session token, Storefront API query). Check the target's API list before using one: APIs and components differ per target and per version.

Polaris web component rules: camelCase attribute names (`paddingBlock`, `alignItems`), string keyword attributes always as strings (`padding="base"`, never bare `padding`), boolean attributes as shorthand or `{expression}`. No HTML comments inside JSX.

## Checkout targets (selection)

Block (merchant places it in the checkout editor): `purchase.checkout.block.render`, `purchase.thank-you.block.render`.

Static placements, for example: `purchase.checkout.header.render-after`, `purchase.checkout.contact.render-after`, `purchase.checkout.delivery-address.render-before` / `-after`, `purchase.checkout.shipping-option-list.render-before` / `-after`, `purchase.checkout.shipping-option-item.render-after`, `purchase.checkout.payment-method-list.render-before` / `-after`, `purchase.checkout.reductions.render-before` / `-after`, `purchase.checkout.cart-line-item.render-after`, `purchase.checkout.cart-line-list.render-after`, `purchase.checkout.actions.render-before`, `purchase.checkout.footer.render-after`, pickup location and pickup point list targets, `purchase.thank-you.*` equivalents, and `purchase.address-autocomplete.suggest` / `format-suggestion`.

Targets change between versions. Confirm the exact list for the project's `api_version` in the docs or with the validator before using one.

## Customer account targets (selection)

`customer-account.order-status.block.render`, `customer-account.order-index.block.render`, `customer-account.profile.block.render`, announcement targets for each page, `customer-account.order-status.*.render-after` placements (cart lines, customer information, fulfilment details, payment details, return details, unfulfilled items), order action menu targets (`customer-account.order.action.menu-item.render`, `customer-account.order.action.render`), full pages (`customer-account.page.render`, `customer-account.order.page.render`), and B2B profile targets.

## Data and networking

- Read app metafields declared in `shopify.extension.toml` directly from the extension (no network call).
- Write cart attributes, notes and metafields through the extension APIs instead of a backend.
- Call your own backend only with `network_access` enabled, and authenticate with the session token, verified on the server with Shopify's official library (`@shopify/shopify-app-react-router` for Node, `shopify_app` for Rails, `shopify-app-php`, `shopify-app-python`).
- Merchant-configurable text and options go in extension `[settings]` in the TOML, edited in the checkout editor.

## Pairing with Functions

UI extensions show and collect information; Functions change prices, delivery and payment options, and block checkout. A typical feature uses both, for example a validation Function that blocks checkout plus a UI extension that explains why.

## Validate

Run the AI Toolkit / Dev MCP extension validator with the exact target, then `shopify app build` and a real preview with `shopify app dev`.
