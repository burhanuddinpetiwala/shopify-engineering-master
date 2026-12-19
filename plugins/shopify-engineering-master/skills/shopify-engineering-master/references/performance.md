# Performance and Core Web Vitals

Speed affects conversion and search ranking. Google's Core Web Vitals, measured at the 75th percentile of real users:

| Metric | Good | Needs improvement | Poor |
| --- | --- | --- | --- |
| LCP (Largest Contentful Paint) | ≤ 2.5 s | ≤ 4.0 s | > 4.0 s |
| INP (Interaction to Next Paint) | ≤ 200 ms | ≤ 500 ms | > 500 ms |
| CLS (Cumulative Layout Shift) | ≤ 0.1 | ≤ 0.25 | > 0.25 |

TTFB (mostly Liquid render time on Shopify) and FCP aren't Core Web Vitals but explain a slow LCP: slow TTFB means look at Liquid; fast TTFB with slow LCP means look at the browser side.

The Theme Store requires an average Lighthouse performance score of at least 60 and accessibility of at least 90 across home, product and collection pages, desktop and mobile.

Shopify's own index of practices, with a page for each: `https://shopify.dev/docs/storefronts/themes/best-practices/performance.md`.

## The essential practices (check these first)

1. **Never lazy-load the LCP image.** Anything visible in the first viewport loads eagerly.
2. **`fetchpriority="high"` on the LCP image.**
3. **Don't hide the LCP image behind animations** (fade-ins and reveal effects delay the LCP event).
4. **Render essential content in Liquid and HTML,** not client-side JavaScript.
5. **Avoid deeply nested Liquid loops** (products × variants × options grows quadratically).
6. **Load first-paint resources before `content_for_header`** (base CSS, font preloads, import map).
7. **Use `preload` sparingly:** one or two late-discovered critical resources at most.

```liquid
{%- liquid
  assign hero_loading = 'lazy'
  assign hero_priority = 'auto'
  if section.index == 1
    assign hero_loading = 'eager'
    assign hero_priority = 'high'
  endif
-%}
{{
  section.settings.image
  | image_url: width: 2400
  | image_tag:
    widths: '480, 750, 1100, 1500, 1800, 2400',
    sizes: '100vw',
    loading: hero_loading,
    fetchpriority: hero_priority,
    alt: section.settings.image.alt
}}
```

`section.index` is the section's 1-based position; `section.location` tells you the template or group it renders in.

## Liquid (TTFB)

- Don't access metafields inside loops when you can read them once outside.
- Don't iterate `product.variants` on collection pages; use `product.options_with_values` and fetch variant data on demand.
- Filter before looping (`where`, `limit:`) instead of `if` inside the loop.
- Move repeated `assign` and filter calls out of loops; cache repeated filter results in a variable.
- Flatten `render` calls inside loops; each nested snippet costs time.
- Paginate no deeper than 25,000 objects.
- Guard expensive drawer and dialog content so it only renders when needed, or fetch it with the Section Rendering API when opened.
- Profile with `shopify theme profile --url /products/<handle>` (or the Shopify Theme Inspector for Chrome).

## Images (LCP, CLS)

- `image_url` + `image_tag` always: they add `srcset`, `width` and `height`.
- Right-size with `widths` and an honest `sizes` attribute. A full-width hero is `100vw`; a 4-column grid card is about `(min-width: 990px) 25vw, 50vw`.
- `<img>` for hero content, not CSS `background-image` (the preload scanner can't see backgrounds).
- `<picture>` when desktop and mobile hero images differ, instead of two images toggled with CSS.
- Keep dialogs and pop-ups from becoming the LCP element.

## JavaScript (INP, LCP)

- `defer` non-critical scripts; `async` only for independent third-party scripts.
- Load component code on interaction (`import()` in the event handler).
- Audit and remove unused scripts, including leftovers from uninstalled apps in `theme.liquid` and app embeds.
- Remove A/B testing anti-flicker snippets when no test is running.
- Debounce or throttle scroll, resize and input handlers; use passive listeners; yield long tasks (`await scheduler.yield()` where supported, or `setTimeout`).
- Build hidden UI (filter drawers, cart drawers, mega menu panels) only when first opened.
- One responsive menu, not separate desktop and mobile menus that double the DOM.

## CSS and fonts (FCP, CLS)

- Fewer stylesheets: each `<link>` adds a style recalculation.
- Critical CSS loads synchronously; below-the-fold section CSS can load asynchronously.
- Self-host fonts on the Shopify CDN (the font picker does this) instead of Google Fonts.
- `font-display: swap` with metric-adjusted fallback fonts (`size-adjust`, `ascent-override`) to stop text reflow. Or use system fonts.
- Reserve space for app blocks and injected widgets (`min-height`) to prevent CLS.

## Resource hints and platform

- Serve every asset from `assets/` via the Shopify CDN.
- `preconnect` only to third-party origins needed early.
- The Speculation Rules API can prefetch or prerender likely next pages.
- Don't put the storefront behind a reverse proxy.
- Beware "speed" apps that fake Lighthouse scores (serving bots a different page, transparent overlays). They hide real problems.

## Measuring

- Lab: Lighthouse / PageSpeed Insights on a mobile profile, on home, a collection and a product page, three runs each, median. Shopify's Lighthouse CI GitHub action runs the Theme Store benchmark.
- Field: the Web Performance dashboard in Shopify admin and CrUX data in PageSpeed Insights. Field data decides rankings; lab data explains causes.
- Theme Check flags parser-blocking scripts, oversized assets and remote assets.
- Report each finding with the metric it moves, the cause, the specific fix and the expected impact. Lead with the biggest one (usually the LCP image or a render-blocking app).
