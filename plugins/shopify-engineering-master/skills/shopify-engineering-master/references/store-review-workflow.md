# Full store review: interview, parallel audits, fix loop

Use this when the user wants their store reviewed, improved, "made better", launched, redesigned, or tested across devices. It runs in six phases. Phases 3 and 5 use several specialist agents in parallel.

```
1 Connect, profile & ask only the gaps ──► 2 Baseline ──► 3 Parallel audits ──► 4 Plan & approve ──► 5 Fix loop (draft theme) ──► 6 Verify & report
                                              ▲                                            │
                                              └──────────── re-test after every fix ───────┘
```

## Ground rules (apply to every phase and every agent)

- **Read-only until approved.** Audits never change the store. No Admin API mutations, no theme writes, no app installs, no setting changes until the user has approved the plan in phase 4.
- **Never touch the live theme.** Fixes go on a duplicate (unpublished) theme. Publishing is the user's decision, asked for separately.
- **Back up before you write.** Pull or save every file before you change it, so any change can be rolled back.
- **No credentials.** Never ask for, type, store or echo passwords, API tokens or payment details. Authentication happens through the user's own Shopify sign-in (Shopify MCP connector, `shopify store auth`, `shopify theme dev`). A password-protected storefront is tested through a theme preview link, not by entering the storefront password.
- **Evidence or it didn't happen.** Every finding carries evidence: a measured number, a screenshot path, a query result, a URL. No generic advice that could apply to any store.
- **Facts from tools, not memory.** Shopify settings, catalog data, rendered pages and Shopify docs are checked live. If a check cannot be done (missing scope, no store connection), say so in the report instead of guessing.

## Phase 1: connect, build the Store profile, then ask only the gaps

1. **Find the store.** If a Shopify connector is already connected, it tells you the store (name, domain, `*.myshopify.com`): do not ask. Ask for the storefront URL only when no connection exists and the conversation does not name it.
2. **Choose a data route** (below) and connect.
3. **Build the Store profile from data** with `discovery-interview.md` step 1: name, logo, brand colours, contact, markets, policies, products, collections, price range, best sellers and device split (with analytics access), theme, apps, proof. **Never ask the merchant for anything the store can tell you.**
4. **Show the profile** in a short summary so the merchant can correct it in one reply.
5. **Ask only about the gaps** (`discovery-interview.md` steps 2 and 3): goals, target customer, scope, constraints, references, proof they don't show, and anything ambiguous. One round, two at most. Skip anything already answered in the conversation.
6. Save everything as the **Store brief** (`store-brief.md`), with each line tagged by source, because every agent reads it.

If the user wants a quick audit with no questions, build the profile, skip step 5, and mark goal-dependent recommendations as assumptions.

**Data routes** for Admin data, in this order:
   - A connected **Shopify MCP / connector** with Admin GraphQL query tools (for example the claude.ai Shopify connector). Read-only queries only.
   - **Shopify CLI** 3.x: `shopify store auth --store <shop>.myshopify.com --scopes read_products,read_inventory,read_content,read_online_store_pages,read_themes,read_online_store_navigation,read_markets,read_locales,read_legal_policies,read_files,read_reports --json`, then `shopify store execute --store <shop>.myshopify.com --query '…' --json`. `store execute` refuses mutations unless `--allow-mutations` is passed; never pass it during an audit.
   - **No Admin access:** build the profile from the storefront, run the storefront-only audits (C to F, and A and B where the storefront shows the data) and list the Admin checks you could not run.

Add `read_reports` to the CLI scopes when you want best sellers and device split from ShopifyQL.

## Phase 2: take a baseline

1. **Baseline the storefront** with the two scripts (they need only the public URL):
   - `node <skill-dir>/scripts/site-crawl.mjs <store-url> --out ./audit/seo` (no dependencies)
   - `node <skill-dir>/scripts/ux-device-matrix.mjs <store-url> --preset quick --axe --out ./audit/ux` (installs Playwright and axe-core on first run)
   Add `--theme <id>` to test an unpublished theme through its preview.
2. Record the theme name, theme ID and whether it is a Theme Store theme (`themeStoreId`) or custom code. That decides what can be fixed through settings versus code.

## Phase 3: parallel audits

Run these as separate agents at the same time. Each gets: the store URL, the Store brief, the data route from phase 2, its brief file, and an output path. Each writes `audit/<agent>.md` in the format at the end of this file.

| Agent | Brief | Covers |
| --- | --- | --- |
| A. Store settings | `agent-briefs/store-settings-auditor.md` | Payments and wallets, checkout settings you can read, domains, policies, contact info, markets, languages, currencies, navigation, redirects, favicon, logo, brand, theme version and app embeds |
| B. Catalog | `agent-briefs/catalog-auditor.md` | Product and collection data quality: images (count, resolution, aspect, alt), titles, descriptions, SEO fields, category, variants, pricing sanity, inventory, empty or thin collections |
| C. Devices UI | `agent-briefs/ux-device-tester.md` | Rendering on 6 to 16 real device profiles: layout, overflow, tap targets, text, images, sticky bars, overlays, screenshots reviewed by eye |
| D. Journey and CRO | `agent-briefs/journey-cro-reviewer.md` | Home to collection to product to cart to checkout start, on phone and desktop; search, filters, navigation, trust, friction |
| E. SEO, AEO, GEO | `agent-briefs/seo-aeo-geo-auditor.md` | Crawlability, sitemaps, robots and AI crawlers, `/agents.md` and `/llms.txt`, structured data, content for answer engines, internal linking |
| F. Accessibility and performance | `agent-briefs/a11y-performance-auditor.md` | WCAG 2.2 AA (axe plus manual), Core Web Vitals (lab plus field data where available), third-party script weight |

**How to run them in parallel**

- **Claude Code with this plugin installed:** the agents are installed as `shopify-engineering-master:<name>` (for example `shopify-engineering-master:ux-device-tester`). Launch all six in one message so they run concurrently.
- **Any other agent host with a subagent or task tool:** start one subagent per row, giving it the brief file's full text as its instructions plus the inputs above.
- **No subagents available:** run the briefs one after another yourself, in the order A, B, E, C, D, F, writing each output before starting the next.

Agents B and C are the heaviest. For catalogs over about 2,000 products, agent B samples (newest, best-selling and a random slice) unless the user asks for a full pass, which uses a bulk operation.

## Phase 4: one prioritized plan, then approval

Merge the six reports into `audit/REPORT.md`:

1. **Summary** in five lines: the three biggest problems for this merchant's goals (from the Store brief) and the expected effect of fixing them.
2. **Fix plan** as a table: ID, finding, evidence, fix, where it is fixed (Admin setting / theme setting / theme code / catalog data / app / content), effort (S, M, L), impact (high, medium, low), and who does it (agent can do it on a draft theme / needs the merchant / needs an app or developer).
3. **Merchant-only actions**: things only the owner can do (payments onboarding, legal policy wording, domain purchase, app billing).
4. **Not checked**: what could not be verified and why.
5. **Questions for the merchant**: the agents' merchant questions, deduplicated, minus anything the Store brief or another agent's data already answers. Ask them together with the fix selection, in one round.

Deduplicate: the same root cause found by several agents is one row (for example, a 2 MB hero image is a performance, UX and SEO finding at once).

Order by impact on the merchant's stated goal, then by effort. Then ask the user which rows to fix (AskUserQuestion with multi-select when available). Do not start phase 5 without that answer.

## Phase 5: fix loop on a draft theme

Use `agent-briefs/theme-fixer.md`. In short:

1. Duplicate the live theme (`shopify theme duplicate` or Admin: Online Store > Themes > Duplicate). Never edit the live theme.
2. Fix in this order of preference: theme editor settings and JSON templates, then theme blocks or sections the theme already has, then new or edited Liquid, CSS and JS. Catalog and Admin data fixes (alt text, SEO fields, descriptions) are Admin mutations and need their own explicit approval per batch.
3. After each fix, validate (`validate-theme.mjs`, `check-theme-json.mjs`) and re-run the specific failing check on the preview (`ux-device-matrix.mjs --theme <id> --pages <page>` or `site-crawl.mjs --theme <id> --urls <url>`).
4. A fix is done only when the check that found it passes and nothing else got worse (compare with the phase 2 baseline). Three failed attempts on one finding: stop, record it as blocked, move on.

Independent fixes can run as parallel fixer agents only when they touch different files. Two agents never edit the same file at the same time.

## Phase 6: verify and report

1. Re-run both scripts on the draft theme preview with the same options as the baseline and put before and after numbers side by side.
2. Look at the before and after screenshots for every changed page on a phone and a desktop.
3. Report: what changed (files, settings, data), before and after evidence, what is still open, merchant-only actions, and the preview link. Ask whether to publish; never publish without a clear yes.

## Report format every agent uses

```markdown
# <Agent name>: <store>
Data route: <MCP connector | Shopify CLI | storefront only>. Scope: <pages, devices, product sample>.

## Findings
| ID | Severity | Area | Finding | Evidence | Recommended fix | Fix location | Effort |
|----|----------|------|---------|----------|-----------------|--------------|--------|
| A1 | high | payments | Shop Pay not offered at checkout | paymentSettings.supportedDigitalWallets = [APPLE_PAY] | Turn on Shop Pay in Settings > Payments | Admin (merchant) | S |

## What is good (keep it)
## Not checked, and why
## Questions for the merchant (only what the data cannot answer)
```

Severity: **high** = loses sales, blocks indexing, breaks a device, fails WCAG A/AA on a core flow, or is a legal/compliance gap; **medium** = measurable friction or ranking loss; **low** = polish.
