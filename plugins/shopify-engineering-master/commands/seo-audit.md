---
description: SEO, AEO and GEO audit of a Shopify store, covering robots and AI crawlers, sitemaps, agents.md and llms.txt, structured data, metadata and content for answer engines, plus catalog SEO fields.
argument-hint: "[store-url]"
---

Audit search and AI visibility for: $ARGUMENTS

Load the `shopify-engineering-master` skill. Run the `shopify-engineering-master:seo-aeo-geo-auditor` agent and, if Admin access is available, the `shopify-engineering-master:catalog-auditor` agent in parallel. Merge into one prioritized plan using the report format in `${CLAUDE_PLUGIN_ROOT}/skills/shopify-engineering-master/references/store-review-workflow.md`. Do not change robots.txt, agent files or catalog data without the user's approval.
