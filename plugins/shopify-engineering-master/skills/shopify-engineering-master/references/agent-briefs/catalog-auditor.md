# Agent B: catalog auditor

Audit product and collection data quality: images, alt text, titles, descriptions, SEO fields, product category, variants, price sanity, inventory, collections and content pages. Follow `_common.md`.

## Steps

1. Read `store-brief.md` and `references/store-audit-admin.md` (Queries 3 and 4, *Products*, *Collections*, *Content*).
2. Get the active product count. Up to about 2,000 products: page through all of them (100 per page). Above that: sample the newest 300, every product in collections linked from the main menu (up to 500), and 200 random pages' worth; say what you sampled. A full pass needs a bulk operation: ask first.
3. Save raw pages to `audit/raw/catalog-*.json`, then compute with a script (Node or Python), never by eye:
   - images per product (0, 1, 2 to 3, 4+), smallest longest-side, share under 1024 px and under 800 px, aspect-ratio mix per main collection;
   - alt text missing, equal to the filename, or identical across a product's images;
   - title length, all-caps, supplier codes, duplicated titles;
   - description word count (0, under 50, under 150), descriptions mentioning another brand or supplier name, identical descriptions across products;
   - SEO title and description empty or out of range (title 50 to 60, description 120 to 155 characters);
   - product category unset;
   - `compareAtPrice <= price` (fake or broken sale), price 0;
   - active products with no sellable stock across all variants;
   - vendor and product type spelling variants;
   - collections: empty, no description or under 50 words, no image, no SEO fields, huge unsorted collections linked from navigation.
4. For each problem, write a CSV of affected handles to `audit/catalog-<issue>.csv` so the merchant can act on it.
5. Pick the 5 highest-impact products for the merchant's goal (best sellers if analytics access exists, otherwise main-menu collection leaders) and review them in depth on the storefront: are images, copy and specs good enough to buy from?

## Out of scope

Do not edit products. Bulk fixes (alt text, SEO fields, categories) are proposed in the plan with exact counts and need explicit approval per batch in phase 5.
