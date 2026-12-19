# Credits and sources

This skill was written new for this repository. Every source below was reviewed for coverage, conventions and known pitfalls; facts were then checked against Shopify's documentation (shopify.dev, retrieved December 2026) and, where relevant, Google Search Central and WCAG. Where sources disagreed with each other or with current documentation, the documentation was followed.

No text, code or examples were copied from sources without an open-source license. Ideas and facts (which aren't copyrightable) informed the structure and checklists. Sources under MIT or Apache-2.0 are credited here as their licenses ask.

## Shopify (official)

| # | Source | License found | How it was used |
| --- | --- | --- | --- |
| 1 | [Shopify/agent-skills: shopify-liquid](https://github.com/Shopify/agent-skills/tree/main/shopify-liquid) | none in repository | Theme architecture, LiquidDoc and validation workflow reviewed; facts re-verified |
| 2 | [Shopify/liquid-skills: shopify-liquid-themes](https://github.com/Shopify/liquid-skills/tree/main/plugins/liquid-skills/skills/shopify-liquid-themes) | none in repository | Schema, settings, translation conventions reviewed |
| 3 | [Shopify/liquid-skills: liquid-theme-standards](https://github.com/Shopify/liquid-skills/tree/main/plugins/liquid-skills/skills/liquid-theme-standards) | none in repository | CSS/JS standards reviewed |
| 4 | [Shopify/liquid-skills: liquid-theme-a11y](https://github.com/Shopify/liquid-skills/tree/main/plugins/liquid-skills/skills/liquid-theme-a11y) | none in repository | Component accessibility patterns reviewed; contrast and target-size thresholds corrected to WCAG and Shopify docs |
| 5 | [Shopify/Shopify-AI-Toolkit: skills/shopify](https://github.com/Shopify/Shopify-AI-Toolkit/tree/main/skills/shopify) | MIT | Current routing per surface, Functions, Hydrogen 2026-10 versioning rules, extension targets, CLI and custom data guidance adapted |
| 28 | [Shopify/agent-skills: shopify-custom-data](https://github.com/Shopify/agent-skills/tree/main/shopify-custom-data) | none in repository | Metafield/metaobject rules reviewed |
| 29 | [Shopify/agent-skills: shopify-storefront-graphql](https://github.com/Shopify/agent-skills/tree/main/shopify-storefront-graphql) | none in repository | Reviewed |
| 30 | [Shopify/agent-skills: shopify-dev](https://github.com/Shopify/agent-skills/tree/main/shopify-dev) | none in repository | Reviewed |
| 31 | [Shopify/agent-skills: shopify-polaris-checkout-extensions](https://github.com/Shopify/agent-skills/tree/main/shopify-polaris-checkout-extensions) | none in repository | Reviewed |
| 32 | [Shopify/agent-skills: shopify-hydrogen](https://github.com/Shopify/agent-skills/tree/main/shopify-hydrogen) | none in repository | Reviewed |
| 33 | [Shopify/agent-skills: shopify-polaris-customer-account-extensions](https://github.com/Shopify/agent-skills/tree/main/shopify-polaris-customer-account-extensions) | none in repository | Reviewed |
| 34 | [Shopify/agent-skills: shopify-functions](https://github.com/Shopify/agent-skills/tree/main/shopify-functions) | none in repository | Reviewed |
| - | [Shopify/skeleton-theme](https://github.com/Shopify/skeleton-theme) `AGENTS.md` | Shopify theme license | Block-first developer preview conventions; used as a test theme |
| - | [Shopify/horizon](https://github.com/Shopify/horizon), [Shopify/dawn](https://github.com/Shopify/dawn) | Shopify theme licenses | Used only as test themes for the scripts |
| - | [@shopify/theme-check-node](https://github.com/Shopify/theme-tools) | MIT | Runtime dependency of `validate-theme.mjs` (installed on demand, not bundled) |
| - | [Playwright](https://github.com/microsoft/playwright) | Apache-2.0 | Runtime dependency of `ux-device-matrix.mjs` (installed on demand, not bundled); its device descriptors define the phone and tablet profiles |
| - | [axe-core](https://github.com/dequelabs/axe-core) | MPL-2.0 | Optional runtime dependency of `ux-device-matrix.mjs --axe` (installed on demand, not bundled) |
| - | [Shopify CLI store commands](https://shopify.dev/docs/api/shopify-cli/store) and the Shopify AI Toolkit's store-execution guidance | MIT (toolkit) | Read-only Admin access route for store audits |

## Community Shopify skills

| # | Source | License found | How it was used |
| --- | --- | --- | --- |
| 6 | [baslefeber/shopify-skills: theme best practices](https://github.com/baslefeber/shopify-skills/tree/main/skills/shopify-theme-best-practices) | MIT | Rules for money, images, translations, metafields, schema gotchas (each re-tested with Theme Check) |
| 7 | [baslefeber: section builder](https://github.com/baslefeber/shopify-skills/tree/main/skills/shopify-section-builder) | MIT | Reviewed |
| 8 | [baslefeber: CRO audit](https://github.com/baslefeber/shopify-skills/tree/main/skills/shopify-cro-audit) | MIT | CRO audit order and honest urgency guidance adapted |
| 9 | [baslefeber: performance audit](https://github.com/baslefeber/shopify-skills/tree/main/skills/shopify-performance-audit) | MIT | Reviewed alongside Shopify's performance index |
| 10 | [baslefeber: SEO and structured data](https://github.com/baslefeber/shopify-skills/tree/main/skills/shopify-seo-structured-data) | MIT | Reviewed; extended with the `structured_data` filter and ProductGroup |
| 11 | [baslefeber: accessibility audit](https://github.com/baslefeber/shopify-skills/tree/main/skills/shopify-accessibility-audit) | MIT | Reviewed |
| 12 | [baslefeber: metafields architect](https://github.com/baslefeber/shopify-skills/tree/main/skills/shopify-metafields-architect) | MIT | Reviewed |
| 13 | [baslefeber: review AI Shopify Liquid](https://github.com/baslefeber/shopify-skills/tree/main/skills/review-ai-shopify-liquid) | MIT | Review categories adapted into `code-review.md` |
| 14 | [plazorax/shopify-theme-agent-kit: theme-conventions](https://github.com/plazorax/shopify-theme-agent-kit/tree/main/skills/theme-conventions) | MIT | Reviewed |
| 15 | [BrickspaceLab/theme-skill](https://github.com/BrickspaceLab/theme-skill) | none in repository | Ideas only (allow-lists per parent, settings ledger, static blocks and `block_order`); implemented independently in `check-theme-json.mjs` |
| 16 | [dragnoir/Shopify-agent-skills: theme-development](https://github.com/dragnoir/Shopify-agent-skills/tree/main/skills/theme-development) | MIT | Reviewed |
| 17 | [dragnoir: liquid-templating](https://github.com/dragnoir/Shopify-agent-skills/tree/main/skills/liquid-templating) | MIT | Reviewed |
| 18 | [dragnoir: cli-tools](https://github.com/dragnoir/Shopify-agent-skills/tree/main/skills/cli-tools) | MIT | Reviewed; CLI flags re-verified on shopify.dev |
| 19 | [Mindrally/skills: shopify-theme-development-guidelines](https://github.com/Mindrally/skills/tree/main/shopify-theme-development-guidelines) | Apache-2.0 | Reviewed |
| 20 | [Mindrally/skills: shopify](https://github.com/Mindrally/skills/tree/main/shopify) | Apache-2.0 | Reviewed |
| 21 | [Jeffallan/claude-skills: shopify-expert](https://github.com/Jeffallan/claude-skills) | MIT | Reviewed |
| 22 | [henkisdabro/wookstar-claude-plugins: shopify-developer](https://github.com/henkisdabro/wookstar-claude-plugins) | MIT | Retired-features list cross-checked |
| 23 | [sickn33/agentic-awesome-skills: shopify-development](https://github.com/sickn33/agentic-awesome-skills/tree/main/skills/shopify-development) | MIT | Reviewed |
| 24 | [tech-leads-club/agent-skills: shopify-developer](https://github.com/tech-leads-club/agent-skills) | MIT | Deprecation list cross-checked |
| 25 | [skomskiy/shopify-cursor-skills](https://github.com/skomskiy/shopify-cursor-skills) | MIT | Reviewed |
| 26 | [hamzabellouch/agent-skills: shopify-liquid-app-dev](https://github.com/hamzabellouch/agent-skills) | MIT | Reviewed |
| 27 | [Eli-yu-first/skillshub: Shopify-Theme-Customizer](https://github.com/Eli-yu-first/skillshub/tree/main/skills-repository/shopifyai/Shopify-Theme-Customizer) | MIT | Reviewed |

## Design, performance, accessibility, SEO and testing

| # | Source | License found | How it was used |
| --- | --- | --- | --- |
| 35 | [anthropics/skills: frontend-design](https://github.com/anthropics/skills/tree/main/skills/frontend-design) | Apache-2.0 | Design-direction principles informed `design-and-ux.md` |
| 36 | [anthropics/skills: webapp-testing](https://github.com/anthropics/skills/tree/main/skills/webapp-testing) | Apache-2.0 | Reconnaissance-then-action pattern informed `storefront-testing.md` |
| 37 | [vercel-labs/agent-skills: web-design-guidelines](https://github.com/vercel-labs/agent-skills) | none in repository | Reviewed |
| 38 | [wpank/ai: responsive-design](https://github.com/wpank/ai/tree/main/skills/frontend/responsive-design) | none in repository | Reviewed |
| 39 | [am-will/codex-skills: frontend-responsive-ui](https://github.com/am-will/codex-skills) | none in repository | Reviewed |
| 40 | [kreerc/accessibility.md](https://github.com/kreerc/accessibility.md) | MIT | European Accessibility Act context |
| 41 | [neha/check-fix-accessibility](https://github.com/neha/check-fix-accessibility) | MIT | Reviewed |
| 42 to 47 | [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills) (web quality audit, performance, Core Web Vitals, accessibility, SEO, best practices) | MIT | WCAG 2.2 additions and the note on `llms.txt` |
| 48 | [librefang/librefang-registry: css-expert](https://github.com/librefang/librefang-registry/tree/main/skills/css-expert) | MIT | Reviewed |
| 49 | [rknall/claude-skills: web-design-builder](https://github.com/rknall/claude-skills/tree/main/web-design-builder) | none in repository | Reviewed |
| 50 | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) (schema, CRO) | MIT | Reviewed |

"None in repository" means no license file was present when the repository was cloned in December 2026, so its content is treated as all rights reserved and nothing from it is reproduced here.

## Authoritative references

- Shopify developer documentation: https://shopify.dev (Liquid reference, theme architecture, `agents.md.liquid` and `llms.txt.liquid` templates, robots.txt customization, access scopes, Shopify CLI, performance best practices, accessibility, Theme Store requirements, Functions, UI extensions, Hydrogen, API versioning)
- Shopify Help Center: Agentic Storefronts
- Google Search Central structured data documentation: https://developers.google.com/search/docs/appearance/structured-data
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- web.dev Core Web Vitals: https://web.dev/articles/vitals
