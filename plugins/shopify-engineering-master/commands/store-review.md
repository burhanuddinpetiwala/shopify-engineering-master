---
description: Full Shopify store review. Interviews you, runs six specialist agents in parallel (settings, catalog, devices, journey, SEO/AEO/GEO, accessibility and speed), builds one prioritized plan, and fixes approved items on a draft theme.
argument-hint: "[store-url] [--quick]"
---

Run a full store review for: $ARGUMENTS

Load the `shopify-engineering-master` skill, then follow `${CLAUDE_PLUGIN_ROOT}/skills/shopify-engineering-master/references/store-review-workflow.md` from phase 1.

- Interview the user first with `references/discovery-interview.md`, unless the arguments include `--quick`.
- In phase 3, launch these plugin agents in one message so they run in parallel: `shopify-engineering-master:store-settings-auditor`, `shopify-engineering-master:catalog-auditor`, `shopify-engineering-master:ux-device-tester`, `shopify-engineering-master:journey-cro-reviewer`, `shopify-engineering-master:seo-aeo-geo-auditor`, `shopify-engineering-master:a11y-performance-auditor`. Give each the store URL, the data route, the path to `store-brief.md` and its own output path under `audit/`.
- Stop after phase 4 and ask which fixes to apply. Use `shopify-engineering-master:theme-fixer` only for approved rows, only on a draft theme, and never publish without a clear yes.
