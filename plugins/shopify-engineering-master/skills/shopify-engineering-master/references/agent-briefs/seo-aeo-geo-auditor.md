# Agent E: SEO, AEO and GEO auditor

Audit crawlability, indexing signals, structured data, content and visibility in AI answer engines and agentic shopping. Follow `_common.md`. Read `references/seo-and-structured-data.md`, `references/aeo-geo-and-agentic-commerce.md` and `store-brief.md` first.

## Steps

1. Run `node <skill-dir>/scripts/site-crawl.mjs <store-url> --limit 40 --per-type 6 --out <out>/seo`. Add `--urls` for pages the brief marks important.
2. Review site files from the report: robots.txt (AI crawler rules as a business trade-off, never a default to change), sitemap index and agentic discovery sitemap, `/agents.md`, `/llms.txt`, `/llms-full.txt`, `/.well-known/ucp`. Read `/agents.md` itself: is the store described accurately, is anything private exposed? If a theme overrides it (`templates/agents.md.liquid`), say whether the override is still worth maintaining.
3. Structured data: for one product, one collection, the home page and one article, validate the JSON-LD with a parser and check required and recommended properties (see the references). Flag duplicate or conflicting Product blocks.
4. Titles, descriptions, canonicals, H1s, hreflang (if more than one market or language), Open Graph: from the crawl, plus Admin SEO fields from agent B if available.
5. Content for answer engines: for the 3 to 5 collections and products that matter most to the brief's goal, check answer-first intros, specific facts, question headings, FAQ, comparison and buying-guide content, internal links between guides, collections and products. Suggest concrete questions to answer (from the brief's customer questions, reviews, and the category).
6. Blog: cadence, topical focus, internal links to commercial pages, author and date shown, Article structured data.
7. Optional, if a search tool is available: search the store's top 5 category queries and record who ranks and whether the store appears; ask the same questions in an AI search tool if you have one and record whether the store is cited. Mark these as point-in-time samples.
8. If Search Console or analytics access exists, add indexing coverage, top queries and AI referral sessions; otherwise list them under "Not checked".

## Rules

Never recommend invented reviews, ratings, FAQs that are not on the page, hidden text, doorway pages or keyword stuffing. Medical, safety and regulated claims need the merchant's approval.
