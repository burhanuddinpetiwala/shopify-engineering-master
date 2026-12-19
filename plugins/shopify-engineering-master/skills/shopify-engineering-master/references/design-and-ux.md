# Theme design and merchant UX

A theme has two users: the shopper and the merchant. Good design serves both. The shopper must understand what is sold, what it costs and how to buy it within seconds; the merchant must be able to change it without code.

## Start from the store's system, not a blank page

1. Read `config/settings_schema.json` and `config/settings_data.json`: color schemes, fonts, type scale, button and input styles, radii, spacing. Build with those tokens.
2. Look at the theme's existing sections and blocks before creating new ones. Reuse a block with a new preset before writing a new file.
3. If the theme has a `DESIGN.md` or similar, follow it. If the change sets a new visual direction for the whole store, change global settings first, section settings second, block settings last.
4. Match the brand. Look at the logo, product photography and existing copy. A minimalist skincare brand and a power-tools store need different type, density and color.

## Visual direction

Commit to a clear direction instead of a generic template look:

- **Typography:** pair a characterful display face with a highly readable text face. Use the font picker (Shopify's font library loads from Shopify's CDN) and expose heading and body fonts as global settings. Avoid defaulting to the same sans everyone uses. Set a modular type scale with `clamp()` so headings scale smoothly.
- **Color:** define color schemes (background, foreground, accent, button, button label, border, overlay) and assign one per section. A dominant neutral plus one strong accent beats five equal colors. Check every scheme for 4.5:1 text contrast.
- **Space and rhythm:** a consistent spacing scale; generous whitespace around hero content and product information; tighter density in product grids.
- **Imagery:** product photography is the hero of a store. Use real aspect ratios, consistent crops (`image_url: crop:`), and art direction (`<picture>`) when mobile and desktop need different crops. Never stretch or letterbox product photos inconsistently in a grid; pick a ratio setting (square, portrait, natural) and apply it everywhere.
- **Motion:** subtle, purposeful, `transform`/`opacity` only, never on the LCP image, off under `prefers-reduced-motion`.
- **Details that signal quality:** aligned baselines, consistent radii, crisp focus states, real empty states, loading states that keep layout stable.

## Responsive and mobile-first

Most Shopify traffic is mobile. Design at 375 to 430 px first, then scale up.

- Breakpoints from content, not devices. Container queries for blocks that appear in different column widths.
- Tap targets at least 44 by 44 px for primary controls, at least 24 by 24 px for everything.
- No hover-only interactions or information. No horizontal page scroll.
- Text at least 16 px for body copy on mobile; inputs at least 16 px to avoid iOS zoom on focus.
- Sticky add-to-cart and sticky header only if they don't cover content, and only with reserved space.
- Test at 360, 390, 768, 1024, 1280 and 1440 px.

## Commerce page anatomy

**Home:** a hero that says what the store sells and gives one clear call to action; featured collections; proof (reviews, press, guarantees); clear navigation into categories. Keep the hero image the LCP and load it eagerly.

**Collection:** filters and sort that work on mobile (drawer), product count, cards with image, title, price (and compare-at), availability and a consistent ratio; pagination or "load more" via the Section Rendering API; a useful empty state.

**Product:** above the fold on mobile: title, price, key variant options, add to cart, and trust information next to the button (shipping, returns, payment options). Gallery with zoom and video support. Benefits before specs. Reviews near the price. Complementary products below.

**Cart:** a drawer for most stores, with line items, quantity controls, a free-shipping progress message if the store has a threshold, accelerated checkout buttons (`content_for_additional_checkout_buttons`) and one dominant checkout button.

**Search:** predictive search with products, collections and suggestions; a results page with filters.

## Merchant UX in the editor

- Every visible string, image, link and product choice is a setting or block. If the merchant would ever want to change it, don't hardcode it.
- Few, well-named settings beat many: group them with `header` settings, give helpful `info` text, hide irrelevant ones with `visible_if`.
- Presets that look finished the moment the section is added, with sensible defaults.
- Blocks for repeatable content (slides, features, FAQ items, columns) so merchants can add, remove and reorder.
- Placeholders when an image or product isn't chosen yet (`placeholder_svg_tag`), and nothing broken when optional settings are blank.
- Respect `request.design_mode`: show the selected slide, pause autoplay, never trap the editor.
- Name things the way merchants talk ("Image with text", "Columns", "Slideshow"), not developer jargon.

## Anti-patterns

- A different visual language in every section.
- Huge decorative animations, parallax and autoplay video on mobile.
- Icon-only buttons without labels.
- Product cards that hide price or availability.
- Design that depends on content the merchant won't have (perfectly cropped images, exactly three words in a heading).
- Hardcoded copy, colors or URLs in Liquid.
