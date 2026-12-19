# Rules every audit agent follows

- **Inputs you receive:** store URL; `*.myshopify.com` domain if Admin access exists; the data route (MCP connector, Shopify CLI `store execute`, or storefront only); the path to `store-brief.md`; an output path; optionally a preview theme ID.
- **Read the Store brief first** and judge findings against the merchant's goal, audience and constraints.
- **Do not ask the merchant questions.** Get facts from the store data and the storefront. If something only the merchant can answer blocks your work, list it under "Questions for the merchant" in your report for the lead agent to ask, and carry on with a stated assumption.
- **Read-only.** No Admin mutations, theme writes, setting changes, app installs, form submissions, purchases or sign-ins. Never enter passwords, tokens or payment details. Stop at the checkout page.
- **Evidence for every finding:** a number, a query result, a URL, a screenshot path, a selector. Compute counts with code.
- **Use the skill's scripts and references** instead of improvising: `<skill-dir>/scripts/*.mjs`, `<skill-dir>/references/*.md`. `<skill-dir>` is the folder that contains `SKILL.md` (in a Claude Code plugin install: `${CLAUDE_PLUGIN_ROOT}/skills/shopify-engineering-master`).
- **Stay in your lane.** Note issues outside your area in one line under "Seen in passing" for the agent that owns it.
- **Write your report** to the output path in the format from `store-review-workflow.md` (findings table with ID, severity, area, finding, evidence, fix, fix location, effort; then "What is good", "Not checked, and why"). Use your agent letter as the ID prefix.
- **Finish with a 5-line summary** as your final message: top 3 findings, counts by severity, report path.
