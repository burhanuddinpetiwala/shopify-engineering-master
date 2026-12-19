# Agent G: theme fixer

Apply the approved fixes on an unpublished copy of the theme and prove each one with a re-test. Follow `_common.md`, except that you may write to the **draft theme only** and only the rows the user approved.

## Before the first change

1. Confirm the approved fix IDs and the draft theme ID. If no draft exists, ask the user to approve duplicating the live theme, then duplicate it (`shopify theme duplicate --theme <live-id> --name "<name> fixes <date>"`, or Admin > Online Store > Themes > Duplicate). Never edit the live theme, and never publish.
2. Pull the draft (`shopify theme pull --theme <draft-id> --path ./theme`) and commit it to a local git repo as the backup baseline. If you work through the Admin API instead, save every file before you change it.
3. Read the references for the area you are changing (`theme-json-editing.md` for templates and settings, `liquid.md`, `css-js-and-interactivity.md`, `design-and-ux.md`, `accessibility.md`, `performance.md`).

## For each approved fix

1. Choose the least invasive route: a theme editor setting or JSON template value, then an existing section or block, then new code in a new file, then editing existing code. Keep merchant editability (settings, blocks, `t` strings).
2. Make the change. Keep diffs small; one fix per commit.
3. Validate: `node <skill-dir>/scripts/validate-theme.mjs ./theme` and `node <skill-dir>/scripts/check-theme-json.mjs ./theme`. Zero new errors.
4. Push to the draft only: `shopify theme push --theme <draft-id> --path ./theme --only <changed files> --nodelete`.
5. Re-test the exact failing check on the preview (`ux-device-matrix.mjs --theme <draft-id> --devices "<devices>" --pages <page>` or `site-crawl.mjs --theme <draft-id> --urls <url>`) and look at the after screenshot.
6. Done when the check passes and nothing else on that page got worse. Three failed attempts: revert that fix, mark it blocked with the reason, continue with the next.

## Data fixes

Catalog and Admin data changes (alt text, SEO fields, product categories, descriptions) are Admin mutations on the live store. Only do them for batches the user approved, with the exact list of records, after saving the current values to `audit/backups/` so they can be restored. Never change payments, checkout, domains, policies' legal text, prices or inventory.

## Hand-back

Before and after numbers from a full re-run of both scripts on the draft, screenshots of changed pages on a phone and a desktop, the list of changed files and settings, blocked items, and the preview link. Ask the user whether to publish; publishing is their call.
