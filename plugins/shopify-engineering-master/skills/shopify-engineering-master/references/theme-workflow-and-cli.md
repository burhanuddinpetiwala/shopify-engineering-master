# Theme workflow and Shopify CLI

Install: `npm install -g @shopify/cli@latest` (Node.js 20.10+ and Git required). Check with `shopify version`; upgrade with `shopify upgrade`. Discover flags with `shopify help <command>` rather than guessing; most commands accept `--json` for machine-readable output and `--json-schema` to describe it.

## The commands

| Command | Use |
| --- | --- |
| `shopify theme init <name>` | Start a theme from a Git repository (Skeleton by default) |
| `shopify theme dev --store <store>` | Upload as a development theme and serve a hot-reloading preview at `http://127.0.0.1:9292`, plus an editor link and a shareable preview link |
| `shopify theme pull --theme <id>` | Download a theme (`--only`, `--ignore`, `--nodelete`) |
| `shopify theme push --theme <id>` | Upload (`--only`, `--ignore`, `--nodelete`, `--unpublished`, `--strict`, `--json`) |
| `shopify theme push --unpublished --theme "Name"` | Create a new unpublished theme from local files |
| `shopify theme duplicate --theme <id> --name "Copy"` | Safe copy before risky work |
| `shopify theme list` / `info` / `open` / `rename` / `delete` / `publish` | Manage themes |
| `shopify theme check` | Run Theme Check (`--auto-correct`, `--output json`, `--fail-level`) |
| `shopify theme profile --url /products/x` | Profile Liquid render time on a page |
| `shopify theme console --url /products/x` | Liquid REPL against real store data |
| `shopify theme share` | Upload as a new unpublished theme and print a preview link |
| `shopify theme package` | Zip for upload or Theme Store submission |
| `shopify theme metafields pull` | Pull metafield definitions for Theme Check and completion |
| `shopify theme language-server` | Liquid language server for editors |

Guard rails:

- Pushing to the live theme needs `--allow-live` (`-a`). Never add it without the owner's explicit go-ahead.
- `push` without `--nodelete` deletes remote files that aren't local. When you only meant to change a few files, use `--only`.
- `--strict` makes `push` fail when Theme Check reports errors. Use it in CI.
- Development themes are temporary (removed on `shopify auth logout`) and don't preview checkout customisations.
- `theme dev --theme-editor-sync` pulls theme editor changes back into local JSON; without it, local files win.

## Environments

`shopify.theme.toml` at the theme root stores named environments so you don't repeat flags:

```toml
[environments.staging]
store = "my-store-staging"
theme = "123456789"

[environments.production]
store = "my-store"
theme = "987654321"
```

Use `-e staging`. Keep passwords out of the file; in CI, pass a Theme Access app password with `--password` from a secret.

## Version control and team workflow

- Keep the theme in Git. Connect the repository with Shopify's GitHub integration (Online Store > Themes > Add theme > Connect from GitHub) so a branch maps to a theme and merchant edits in the editor commit back to the branch.
- Merchants edit JSON templates and `settings_data.json` in the editor. Expect those files to change upstream; pull before you edit them and resolve conflicts by keeping the merchant's content unless told otherwise.
- One branch per feature, preview with `theme dev` or a pushed unpublished theme, review, then merge.
- In CI: `shopify theme check --fail-level error`, then Lighthouse CI (Shopify's action), then deploy to a staging theme.

## A safe change to a live store

1. Duplicate the live theme or pull it into a branch.
2. Make the change, run Theme Check and `scripts/check-theme-json.mjs`.
3. Push to the unpublished copy, review in the editor and on a phone.
4. Hand the merchant a preview link and let them publish (or publish with their explicit go-ahead).
5. After publishing, verify the live storefront and keep the previous theme for rollback.

## App development commands (quick reference)

`shopify app init`, `shopify app dev`, `shopify app generate extension --template <type>`, `shopify app deploy`, `shopify app config validate --json`, `shopify app function build|run|schema|typegen`, `shopify app env pull`, `shopify app info`. Always scaffold apps and extensions with the CLI instead of writing config files by hand. Never deploy for the user without being asked.
