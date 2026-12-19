# Shopify Functions

Functions customise Shopify's backend logic (discounts, delivery and payment options, cart validation, bundles, fulfilment) by running WebAssembly that Shopify executes at checkout. They replace Shopify Scripts, which stopped running on June 30, 2026.

## Pick the API

| Need | Function API |
| --- | --- |
| Any discount (product, order, shipping), including code validation | **Discount** (targets `cart.lines.discounts.generate.run`, `cart.delivery-options.discounts.generate.run`, optional `.fetch` targets with network access) |
| Rename, reorder or hide delivery options | Delivery Customization |
| Rename, reorder or hide payment methods, set payment terms | Payment Customization |
| Block checkout or show errors for invalid carts | Cart and Checkout Validation |
| Bundles: expand, merge or update cart lines | Cart Transform |
| Constrain how orders are fulfilled | Fulfillment Constraints |
| Choose the fulfilment location | Order Routing Location Rule |
| Custom local pickup or pickup point options | Pickup option generators (some are `unstable` only) |

The older Order Discount, Product Discount and Shipping Discount APIs are deprecated; use Discount unless the user names one of them.

If no API can do it, say so and why. Functions can't remove items from the cart, read the current time or random numbers, call the network (except `fetch` targets that allow it), or read data not in their input query.

## Rules of the runtime

- Pure functions: input JSON in, output JSON out. All data comes from the GraphQL input query.
- Limits: compiled module 256 KiB, 10 MiB linear memory, 512 kB stack, 1 kB of logs. For carts up to 200 lines: 11 million instructions, 128 kB input, 40 kB output (higher for bigger carts).
- Languages: anything that compiles to Wasm; Rust is recommended for performance, JavaScript/TypeScript (compiled with Javy) is supported.
- Plan availability: custom apps containing Functions only run on Shopify Plus stores; public App Store apps with Functions work on any plan.
- `api_version` in `shopify.extension.toml`: latest stable `2026-10` unless the project pins another.

## Workflow

1. Scaffold: `shopify app generate extension --template <function_template> --flavor <rust|vanilla-js|typescript> --name <name>`. Never hand-write the TOML or `schema.graphql`.
2. Choose targets. Write one input query and one implementation per target (`src/<target>.graphql`, `src/<target>.rs` or `.js`). Don't name the query file `input.graphql`.
3. Write the input query: select only what the logic needs. Request `__typename` before inline fragments on unions (`merchandise { __typename ... on ProductVariant { id } }`). Tags can't be fetched directly; use `hasAnyTag(tags: [...])` or `hasTags(tags: [...])`. Customer history is at `cart.buyerIdentity.customer` (`numberOfOrders`, `amountSpent`).
4. Return exactly the result type the target expects (for example `CartLinesDiscountsGenerateRunResult`). Use only enum values and fields from the schema; run `shopify app function schema` to refresh it.
5. Make it configurable: store settings as a `json` metafield on the discount or customization (`discount { metafield(namespace: "$app", key: "config") { jsonValue } }`) instead of hardcoding IDs or thresholds.
6. Build: `shopify app function build`. Test with fixtures: `shopify app function run --input=input.json --export=<export-name>` (the export name is in the TOML). Write unit tests for each target with realistic input JSON.
7. Try it on a dev store with `shopify app dev`. Don't deploy for the user unless asked.

JavaScript notes: export camelCase functions (`cartLinesDiscountsGenerateRun`); the TOML `export` is kebab-case (`cart-lines-discounts-generate-run`); `src/index.js` re-exports every target.

Rust notes: only the `shopify_function` crate (no `serde`, `chrono`, etc.); a `src/main.rs` with a `#[typegen("./schema.graphql")]` module and one `#[query]` per target; handle every `Option` from nullable fields; build for `wasm32-unknown-unknown`.

## Making the function actually run

A deployed function does nothing until it is connected to the store:

- Discounts: create the discount (automatic or code) with `discountAutomaticAppCreate` / `discountCodeAppCreate` pointing at the function, or give merchants a UI extension to do it. Check it's active and its start date is in the past.
- Delivery and payment customisations: `deliveryCustomizationCreate` / `paymentCustomizationCreate`.
- Validation: `validationCreate`, or enable it in Settings > Checkout.
- Cart transform: `cartTransformCreate`.

Fields you didn't request in the input query arrive as `null` silently, which is a common cause of "the discount doesn't apply".

## Debugging

Development store runs appear in `shopify app dev` output and can be replayed with `shopify app function replay`. Production runs are in the Dev Dashboard logs (30 days); copy a failing input into `shopify app function run` to reproduce it.
