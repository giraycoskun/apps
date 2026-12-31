# Giray Coşkun · Apps

[Browse the catalog](https://giraycoskun.github.io/apps/) · [AltStore source](https://giraycoskun.github.io/apps/altstore.json)

Each app owns its source, releases, tags, issues, secrets and deployment configuration. This workspace owns the public catalog, snapshots, templates and automation.

<!-- status -->
| App | Platforms | Release | CI | Documentation |
| --- | --- | --- | --- | --- |
| [Tally](https://github.com/giraycoskun/Tally) | iOS, Web, Server | [v1.4.2](https://github.com/giraycoskun/Tally/releases/tag/v1.4.2) | [in_progress](https://github.com/giraycoskun/Tally/actions/runs/52963642135) | [Docs](https://giraycoskun.github.io/Tally/) |
| [Hubblarr](https://github.com/giraycoskun/hubblarr) | iOS, Web, Server | [ios-v0.5.4](https://github.com/giraycoskun/hubblarr/releases/tag/ios-v0.5.4) | [in_progress](https://github.com/giraycoskun/hubblarr/actions/runs/52963666869) | [Docs](https://giraycoskun.github.io/hubblarr/) |
| [Spotmark](https://github.com/giraycoskun/Spotmark) | iOS | [ios-v0.1.0](https://github.com/giraycoskun/Spotmark/releases/tag/ios-v0.1.0) | [queued](https://github.com/giraycoskun/Spotmark/actions/runs/52963702544) | [Docs](https://spotmark.vps.giraycoskun.dev/docs/) |


<!-- end -->

## Updating the catalog

Use Node 24. No install or runtime packages are required. With an authenticated GitHub CLI, run these commands from the repository root.

```sh
npm run validate
GH_TOKEN="$(gh auth token)" npm run fetch
npm run render
```

Edit apps.yaml (JSON syntax, valid YAML 1.2) to add a verified public, non-fork app. Copy an entry, give it a unique slug, list its workflow filenames and CI checks, and keep sync disabled. Review public image URLs, run the commands above and inspect the diff before opening a PR. Remove obsolete images from site/assets. The validator implements the schema keywords used here.

Fetch reads the latest published release, all tags and the latest default-branch run for each workflow. Reviewed public images are limited to 2 MiB each. Tally README images use the publisher's redirected host. See data/resources.json for sources and skipped items. Render uses the snapshot offline and replaces only the marked table and review section here.

Refresh runs daily at 05:27 UTC, manually or on app-updated. The built-in GITHUB_TOKEN needs contents and actions write access to commit changed outputs and dispatch Pages after a bot push. Use GitHub Actions as the Pages source. No custom secret is needed for normal refresh or deployment.

## Optional app notifications

Only after app-owner approval, install a GitHub App on selected app repositories with Contents, Workflows and Pull requests read/write. Store its ID and PEM key as Actions secrets WORKSPACE_APP_ID and WORKSPACE_APP_PRIVATE_KEY in this workspace. Set sync.enabled to true only for approved targets. Run Sync app workflows in preview mode first. Missing credentials disable writes.

With dry_run off, the automation updates only .github/workflows/app-repo-notify.yml from templates/app-repo-notify.yml on the reserved workspace/notify branch via the GitHub API. It opens or reuses a PR for review. It never merges or writes to the default branch.

The separate giraycoskun-catalog-notify GitHub App has Contents read/write only on giraycoskun/apps. Store its ID and PEM as CATALOG_NOTIFY_ID and CATALOG_NOTIFY_PRIVATE_KEY in each approved app repository. Pushes to the default branch and published releases mint a temporary installation token to dispatch app-updated. The daily refresh also covers events suppressed by GitHub Actions.
