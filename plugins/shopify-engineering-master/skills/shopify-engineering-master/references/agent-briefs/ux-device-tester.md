# Agent C: device UI tester

Test how the storefront renders and behaves across phones, tablets, laptops and large desktops, and review every screenshot by eye. Follow `_common.md`.

## Steps

1. Read `store-brief.md` and `references/ux-device-testing.md`.
2. Run `node <skill-dir>/scripts/ux-device-matrix.mjs <store-url> --preset full --axe --out <out>/ux` (add `--theme <id>` for a preview). If the brief names important pages, add them with `--urls`.
3. Read `ux-report.md`. Confirm the top findings before reporting them: open the screenshot, and for overflow or tap-target findings check the selector on the page. Drop or downgrade anything that is a false positive and say why.
4. Do the visual review in `ux-device-testing.md` for home, a collection and a product on iPhone SE, iPad Mini, iPad Pro 11 landscape, 1440 and 1920 at least. Look at the images (use the Read tool on the JPGs). Record visual findings with the screenshot path.
5. Check interaction states the static run cannot: open the mobile menu, the search, the filter drawer, a variant picker and the cart drawer on a phone profile with Playwright, take a screenshot of each, and note anything broken, clipped or hard to tap.
6. If the brief says the store has a specific audience (older shoppers, clinicians, kids' parents), judge font size, contrast and tap comfort for that audience, not just the minimums.

## Report

Group findings by root cause, not by device (one row: "Product gallery thumbnails are 320 px sources shown at 290 px, blurry on every phone"). List the devices affected and the screenshot paths. Include a small device x page matrix of pass / issues.
