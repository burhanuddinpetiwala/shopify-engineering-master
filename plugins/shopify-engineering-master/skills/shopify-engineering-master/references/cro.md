# Conversion rate optimisation (CRO)

CRO removes the reasons a ready-to-buy shopper hesitates. Audit in the order money leaks out: product page, cart, collection, home, then the run-up to checkout. Always look at mobile first.

## Product page

- **Above the fold on a phone:** product title, a real product image, the price (with compare-at when discounted), the main variant options and an add-to-cart button. If the shopper has to scroll to find the price or the button, that is the first fix.
- **Buy box trust next to the button:** shipping time and cost, the returns promise, accepted payment methods and accelerated checkout (`{{ form | payment_button }}` inside the product form). Answer "what if" at the moment it arises.
- **Variants:** show unavailable values as sold out, not hidden; update price, image, availability and the URL immediately; never preselect a sold-out variant and leave a dead button without explanation; use swatches for color.
- **Media:** several angles, scale or in-use shots, zoom, video where it helps. Group variant images so choosing a color shows that color.
- **Copy:** lead with benefits and who it's for; specifications in a scannable list or accordion; size guides and FAQs close to the options they help with.
- **Social proof:** real reviews and ratings near the title or price (from a reviews app, via its app block), user photos, review count.
- **Sticky add-to-cart** on long mobile pages, with reserved space so it doesn't cover content.
- **Cross-sell honestly:** complementary products (`intent=complementary` recommendations or a metafield list), bundles where they make sense.

## Cart

- A cart drawer for most stores keeps shoppers in context; update it with bundled section rendering.
- One dominant checkout button; "continue shopping" is a quiet link.
- Show a free-shipping progress message only when the store has a threshold, calculated from real cart totals and shipping settings provided by the merchant.
- Accelerated checkout buttons (`content_for_additional_checkout_buttons` / `additional_checkout_buttons`).
- Editable quantities, clear remove buttons, line item properties shown (except `_` private ones), discounts visible, no surprise costs.
- Cart notes and gift options only if the merchant uses them.

## Collection and search

- Filters from `collection.filters` that work well on mobile, visible sort, product count, active filter chips with clear removal.
- Product cards show price, compare-at, availability and a consistent image ratio; swatches or "more colors" where it helps; quick add only when it doesn't hide required choices.
- Fast pagination or "load more" without losing scroll position; real links for crawlers.
- Search: predictive search, typo-tolerant suggestions, a helpful no-results state with popular collections.

## Home and navigation

- The hero says what the store sells and offers one clear next step.
- Navigation mirrors how shoppers think (by need, category or collection), with a mega menu only when the catalogue needs it.
- Promotions in an announcement bar with a real end date if time-limited.

## Checkout run-up

Checkout is controlled by Shopify (customisable through checkout UI extensions and branding on supported plans). Before it:

- Keep accelerated checkouts (Shop Pay and other wallets) enabled.
- Don't force account creation.
- Make promises on the product page match what checkout shows (shipping, taxes, duties, delivery dates).

## Honest urgency and scarcity

- "Only 3 left" only from real inventory (`variant.inventory_quantity` with Shopify-managed inventory), and only if the merchant wants it.
- Countdown timers only for real offers with a real end time. Never reset on reload.
- Fake scarcity and fake reviews break consumer protection rules in many countries and destroy trust.

## Delivering a CRO audit

For each finding: what is wrong (with a screenshot or the exact element), why it costs conversions (the mechanism), the specific change, and an expected impact tier (high, medium, low). Lead with the two or three biggest. Recommend A/B testing for changes whose effect is uncertain, and point to analytics (conversion funnel, add-to-cart rate, checkout reached) to measure them.
