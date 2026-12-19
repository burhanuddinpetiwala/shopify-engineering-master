---
description: Test a Shopify storefront or draft theme across phones, tablets, laptops and large desktops, review the screenshots, and optionally fix what fails on a draft theme.
argument-hint: "[store-url] [--theme <preview-id>] [--preset quick|full]"
---

Test the storefront UI/UX across devices for: $ARGUMENTS

Load the `shopify-engineering-master` skill and follow `${CLAUDE_PLUGIN_ROOT}/skills/shopify-engineering-master/references/ux-device-testing.md`. Delegate the run and the screenshot review to the `shopify-engineering-master:ux-device-tester` agent and, in parallel, the journey walk-through to `shopify-engineering-master:journey-cro-reviewer`. Merge their findings into one table grouped by root cause, then ask the user which to fix. Fixes go through `shopify-engineering-master:theme-fixer` on a draft theme only.
