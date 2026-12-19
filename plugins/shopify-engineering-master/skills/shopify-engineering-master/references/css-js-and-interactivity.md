# CSS, JavaScript and interactivity

## Where code lives

| Location | Liquid inside? | Use for |
| --- | --- | --- |
| `{% stylesheet %}` in a section, block or snippet | No | That component's CSS. One per file. Shopify bundles it and only loads what the page's render tree uses (stylesheet subsetting), so keep each file's classes unique to that component. |
| `{% javascript %}` in a section, block or snippet | No | That component's script. One per file. |
| `{% style %}` | Yes | CSS that depends on settings and must live-update in the editor, scoped by `#shopify-section-{{ section.id }}` or a section class. |
| `style="--x: {{ setting }}"` attribute | Yes | A single setting-driven value, consumed by component CSS as a custom property. |
| `assets/*.css`, `assets/*.js` | No (unless `.liquid` suffix) | Shared base styles, the design system, shared modules. Load with `stylesheet_tag` / `<script src="{{ 'x.js' | asset_url }}" defer>`. |

Put base CSS, font preloads and the import map above `{{ content_for_header }}` in the layout so they arrive first when Shopify streams the response.

## CSS standards

- BEM-style class names (`.product-card`, `.product-card__title`, `.product-card--featured`). One element level. Low specificity: single classes, no IDs, no `!important`.
- Design tokens as custom properties on `:root` from global settings (colors from color schemes, type scale, spacing scale, radii). Component tokens are namespaced (`--card-padding`, not `--padding`).
- Setting to CSS: one property, a custom property; several properties, a modifier class from a `select`.
- Logical properties (`margin-inline`, `padding-block`, `inset-inline-start`, `text-align: start`) so right-to-left languages work.
- Modern layout: Grid, Flexbox, `gap`, `aspect-ratio`, `clamp()`, container queries for components that live in different column widths, `:has()` where it simplifies state.
- Defensive defaults: `min-width: 0` on flex children, `overflow-wrap: anywhere` for long product titles, `max-width: 100%` on media, `aspect-ratio` on media frames to prevent layout shift.
- Animate only `transform` and `opacity`. Respect `prefers-reduced-motion`.
- Use `dvh`/`svh` rather than `vh` for full-height mobile layouts.
- Don't use Sass (Theme Store themes must not contain `.scss` files) and don't ship minified first-party CSS or JS (third-party libraries and ES module builds excepted).

## JavaScript standards

- No framework for a theme. Use native custom elements (Web Components) for interactive components; they upgrade server-rendered HTML, survive Section Rendering API swaps, and work with the theme editor.
- `defer` every script that isn't needed for first paint. `async` only for independent third-party scripts. Never add a parser-blocking `<script src>` in the head.
- Load code on interaction with dynamic `import()` (a quick-view module loads when the button is first clicked).
- Use import maps for bare module specifiers. Shopify already injects `es-module-shims`; don't add your own copy.
- `const` by default, `async`/`await`, early returns, `AbortController` to cancel superseded fetches, event delegation, `CustomEvent` with `bubbles: true` for component-to-component messages.
- Never put Admin API tokens or secrets in theme JS. The storefront only gets public data (Ajax APIs, Storefront API with a public token).

```javascript
class QuantityInput extends HTMLElement {
  connectedCallback() {
    this.input = this.querySelector('input');
    this.addEventListener('click', this.#onClick);
  }

  disconnectedCallback() {
    this.removeEventListener('click', this.#onClick);
  }

  #onClick = (event) => {
    const button = event.target.closest('button[name]');
    if (!button) return;
    event.preventDefault();
    const step = Number(this.input.step) || 1;
    const next = Number(this.input.value) + (button.name === 'plus' ? step : -step);
    this.input.value = Math.max(Number(this.input.min) || 0, next);
    this.input.dispatchEvent(new Event('change', { bubbles: true }));
  };
}

if (!customElements.get('quantity-input')) customElements.define('quantity-input', QuantityInput);
```

Guard `customElements.define` because the same section can load twice in the theme editor.

## Theme editor events

Sections re-render in place in the editor. Re-initialise or clean up on these `document` events: `shopify:section:load`, `shopify:section:unload`, `shopify:section:select`, `shopify:section:deselect`, `shopify:section:reorder`, `shopify:block:select`, `shopify:block:deselect`, `shopify:inspector:activate`, `shopify:inspector:deactivate`. `event.detail.sectionId` / `blockId` identify the target. `window.Shopify.designMode` (JS) and `request.design_mode` (Liquid) tell you that you are in the editor; use them to pause carousels and open the selected slide.

Custom elements that do their work in `connectedCallback` / `disconnectedCallback` usually need no extra editor code.

## Cart: the Ajax Cart API

All endpoints accept a locale prefix, so build URLs from `routes` (`window.routes` set from Liquid) rather than hardcoding `/cart`.

- `POST {{ routes.cart_add_url }}.js` with `items: [{ id, quantity, properties, selling_plan }]`. Repeated failures for one cart are throttled with `429`.
- `POST {{ routes.cart_change_url }}.js` changes one line: send `line` (1-based) or `id` (the line item key), and an integer `quantity` (0 removes it). Use `line` when several lines share a variant.
- `POST {{ routes.cart_update_url }}.js` sets several quantities, cart `attributes` and `note`.
- `GET /cart.js` returns the cart.
- Line item properties beginning with `_` are hidden by convention (your theme must hide them); cart attributes beginning with `__` are private and never reach Liquid or the Ajax API.

**Bundled section rendering:** add `sections` (comma list or array, up to 5) and optionally `sections_url` (starting with `/`) to add, change, update or clear requests. The JSON response includes freshly rendered HTML for those sections, so the cart drawer and header count update in one request without rebuilding markup in JS. Sections that fail come back as `null`.

```javascript
const response = await fetch(`${window.routes.cart_add_url}.js`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  body: JSON.stringify({
    items: [{ id: variantId, quantity: 1 }],
    sections: ['cart-drawer', 'cart-icon-bubble'],
    sections_url: window.location.pathname,
  }),
});
if (!response.ok) {
  const error = await response.json();
  throw new Error(error.description || error.message);
}
const result = await response.json();
// result.sections['cart-drawer'] is HTML; swap only the inner part you need.
```

## Section Rendering API

`GET <any storefront URL>?sections=id1,id2` (up to 5) returns `{ id: html }`; `?section_id=id` returns the HTML alone. Use it for filtered and sorted collections, infinite scroll, quick add, variant changes that update the price, media and buy buttons, and anywhere you would otherwise reload the page. Section IDs for sections in JSON templates are the generated IDs (`template--123__main`), available as `section.id` in Liquid; pass them to JS via a data attribute.

Related endpoints:

- Product recommendations: `{{ routes.product_recommendations_url }}?product_id=<id>&limit=4&intent=related` (or `complementary`), with `&section_id=<section>` to get rendered HTML.
- Predictive search: `{{ routes.predictive_search_url }}?q=<term>&resources[type]=product,collection,query&section_id=predictive-search`.
- Storefront filtering: collection and search pages accept `filter.*` URL parameters generated from `collection.filters` / `search.filters`. Build filter forms from those objects; never hardcode filter names.

## Variant selection

Render the option picker from `product.options_with_values` in Liquid. On change, either navigate to the selected value's URL or fetch the product section with `?variant=<id>&section_id=<id>` and swap price, media, inventory message and the buy button from the returned HTML. Update the URL with `history.replaceState`. Keep a hidden `name="id"` input with the selected variant ID inside the product form so the form works without JS.

## Analytics and third-party scripts

- Install tracking through Shopify's Customer Events (web pixels) and the merchant's apps rather than pasting scripts into the theme. Pixels run sandboxed and respect consent.
- Load third-party widgets only where they're used, after interaction or when visible, and reserve their space to avoid layout shift.
- Respect the Customer Privacy API: don't fire marketing scripts before consent where it's required.
