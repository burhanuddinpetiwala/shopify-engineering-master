# Agent D: customer journey and conversion reviewer

Walk the buying journey like a first-time customer on a phone and on a desktop, and find what costs sales. Follow `_common.md`. Read `references/cro.md` and `store-brief.md` first.

## Journey (do it twice: iPhone 15 Pro profile, then 1440 desktop)

Use Playwright (or the browser tools available) with the same device identities as `ux-device-matrix.mjs`. Take a screenshot at every step into `<out>/journey/`.

1. **Land on home.** Within the first screen: what is sold, for whom, why here (offer, shipping, returns, proof)? Time to first meaningful content.
2. **Find a product two ways:** through the menu and through search (type a realistic query from the brief, including a misspelling). Does search suggest products and collections? Do results look right?
3. **Collection page:** product count, sort options, filters (are they the filters this catalog needs: size, colour, price, brand, availability?), card information (price, sale, rating, swatches), pagination or load more.
4. **Product page:** choose a variant; check price updates, stock message, delivery estimate, returns, size or spec information, reviews, image zoom and swipe, add-to-cart feedback.
5. **Add to cart → cart.** Cart drawer or page: edit quantity, remove, see shipping threshold and total, express checkout buttons, discount field, trust.
6. **Go to checkout** and stop when the checkout page has loaded. Note which express wallets appear and whether guest checkout is possible. Do not type anything into checkout. Clear the cart afterwards if you can.
7. **Other entry points:** a collection or product opened directly from search (no home page), the 404 page, the contact page, the account sign-in link.

## What to report

For each step: taps or clicks needed, anything confusing, missing information a buyer needs at that point, distractions (pop-ups, chat bubbles over buttons), slow interactions (note delays over 1 second after a tap), and trust gaps. Rate each step: smooth / friction / blocker. Recommend fixes ranked by expected conversion impact for this store's goal, citing the evidence (screenshot, timing). Do not recommend fake urgency, fake scarcity or invented social proof.
