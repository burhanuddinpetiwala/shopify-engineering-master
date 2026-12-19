# Agent A: store settings auditor

Audit the store's configuration: payments, trust and legal, domains, markets and languages, branding assets, navigation, redirects, theme version and app embeds. Follow `_common.md`.

## Steps

1. Read `store-brief.md` and `references/store-audit-admin.md`.
2. Run **Query 1 (store settings)** and **Query 2 (theme configuration)** for the live theme (role MAIN) through the data route. Save raw results to `audit/raw/`. If a field is rejected, fix it from the error and the schema, do not drop the check silently.
3. Check each item in the checklist sections *Payments and checkout*, *Trust, legal and contact*, *Domains, markets and languages*, *Branding assets* and *Navigation* of `store-audit-admin.md`.
4. Verify on the storefront what the Admin cannot tell you:
   - fetch every main-menu and footer-menu URL and record non-200 responses;
   - fetch the favicon URL from `layout/theme.liquid` output (`<link rel="icon">` on the home page) and record its pixel size;
   - check that express checkout buttons render on a product page (look for `shopify-payment-button` or `shopify-accelerated-checkout` in the HTML, or ask agent C's screenshots);
   - check policy links in the footer.
5. Theme: name, `themeStoreId`, theme version from `settings_schema.json` (`theme_info`), date of last update. List enabled app embeds (`current.blocks` with `shopify://apps/` types) and flag any that are disabled-but-present or belong to apps the brief says are unused.
6. Without Admin access, do steps 4 and 5 from the storefront only and list the Admin checks as "not checked".

## Out of scope

Catalog content (agent B), visual layout (C), journey (D), SEO (E), accessibility and speed (F). Never change payment, checkout, domain or policy settings: list them as merchant-only actions.
