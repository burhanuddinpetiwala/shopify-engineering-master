# Accessibility

Target WCAG 2.2 level AA. Shopify's theme guidance and the Theme Store add specific checkpoints (listed below). Accessibility is also a legal requirement for many merchants (for example the ADA in the US, and the European Accessibility Act, which has applied to e-commerce serving EU consumers since June 28, 2025) and an SEO and conversion benefit.

WCAG 2.2 criteria that storefronts often miss:

- **2.4.11 Focus not obscured:** sticky headers, sticky add-to-cart bars, cookie banners and chat widgets must not cover the focused element. Use `scroll-padding-top` / `scroll-padding-bottom` equal to the sticky bars' height.
- **2.5.7 Dragging movements:** sliders, swipe carousels and drag-to-zoom need a single-pointer alternative (buttons).
- **2.5.8 Target size (minimum):** 24 by 24 CSS px, or enough spacing.
- **3.2.6 Consistent help:** help links (contact, chat, FAQ) stay in the same place across pages.
- **3.3.7 Redundant entry:** don't make shoppers retype information they already gave in the same flow.
- **3.3.8 Accessible authentication:** no cognitive tests at login; allow paste and password managers.

## Thresholds

| Check | Requirement |
| --- | --- |
| Body text contrast | 4.5:1 (text under 24 px regular or under 18.5 px bold) |
| Large text contrast | 3:1 (24 px and up, or 18.5 px bold and up) |
| Icons, input borders, focus indicators | 3:1 against adjacent colors |
| Target size | At least 24 by 24 CSS px (WCAG 2.2 AA, Theme Store); 44 by 44 for primary controls (Shopify theme guidance) |
| Zoom | Pinch-zoom never disabled; content usable at 200% zoom and 320 px width |
| Motion | No content flashing more than 3 times a second; autoplay can be paused; `prefers-reduced-motion` respected |

## Foundations

- One `<h1>` per page, headings in order, landmarks: `<header>`, `<nav aria-label>`, `<main id="MainContent">`, `<footer>`. A "Skip to content" link as the first focusable element.
- `<html lang="{{ request.locale.iso_code }}">`.
- Native elements first: `<button>` for actions, `<a href>` for navigation, `<details>`/`<summary>` for disclosure, `<dialog>` with `showModal()` for modals, `popover` for simple popups. Add ARIA only when native semantics fall short.
- Visible focus on everything interactive (`:focus-visible`), never `outline: none` without a replacement. Focus order follows DOM order. Nothing depends on hover.
- Every `img` has `alt`: descriptive for product and content images (`image.alt`, falling back to the product title), `alt=""` for decorative images. Expose alt text as image settings or use the image's own alt from Files.
- Every form field has a programmatic label, `autocomplete` where it applies, `required` when required, errors tied with `aria-describedby`, `aria-invalid` on invalid fields, and error messages announced (`role="alert"` or an `aria-live` region) with focus moved to the error summary.
- Icon-only buttons get an accessible name (`aria-label` from a translation key, or visually hidden text).
- Never convey meaning by color alone (sale price, out of stock, errors).

## E-commerce components

**Product card:** one link to the product (the title link, or one link wrapping the card with the image `alt` empty to avoid duplicate announcements). Price with context ("Sale price", "Regular price" in visually hidden text). Quick-add buttons named with the product ("Add Linen Shirt to cart").

**Price:** read sale and original prices clearly:

```liquid
<div class="price">
  {%- if variant.compare_at_price > variant.price -%}
    <span class="visually-hidden">{{ 'products.product.price.sale_price' | t }}</span>
    <span>{{ variant.price | money }}</span>
    <span class="visually-hidden">{{ 'products.product.price.regular_price' | t }}</span>
    <s>{{ variant.compare_at_price | money }}</s>
  {%- else -%}
    <span>{{ variant.price | money }}</span>
  {%- endif -%}
</div>
```

**Variant picker:** a `<fieldset>` with `<legend>` per option, real radio inputs (styled as swatches or pills) or a labelled `<select>`. Unavailable values are announced ("sold out"), not just greyed. Announce price and availability changes in a polite live region.

**Carousel / slideshow:** previous and next buttons, a pause button for autoplay, no autoplay under reduced motion, slides as `role="group"` with `aria-roledescription="slide"` and a label like "Slide 2 of 5", inactive slides `inert` or hidden from the accessibility tree, no autoplaying video with sound.

**Cart drawer / modal:** opened by a button with `aria-expanded` / `aria-controls` (or `<dialog>`), focus moves into it, focus is trapped while open, Escape closes, focus returns to the trigger. Quantity inputs are labelled with the product name. Cart count updates are announced.

**Menus and mega menus:** disclosure buttons with `aria-expanded`, operable by keyboard, Escape closes, no hover-only opening.

**Filters:** each filter group is a `<fieldset>`/`<legend>` or a disclosure; the results count is announced after filtering; the "clear all" control is a real button.

**Tabs:** real tab pattern (`role="tablist"`, arrow-key navigation, `aria-selected`) or, simpler and usually better, stacked disclosures.

**Media:** captions for video, no autoplay with sound, `model-viewer` and video controls reachable by keyboard.

## Utility

```css
.visually-hidden {
  position: absolute !important;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
```

## Testing

- Keyboard only: Tab, Shift+Tab, Enter, Space, Escape, arrow keys through header, product form, cart and checkout entry.
- Screen reader smoke test (VoiceOver on Safari, NVDA on Firefox or Chrome).
- Automated: Lighthouse, axe DevTools, Accessibility Insights, WAVE. Automated tools find roughly a third of issues; manual checks find the rest.
- Zoom to 200% and test at 320 px width.
- Report each issue with the WCAG criterion, the component, who it affects, and the fix.
