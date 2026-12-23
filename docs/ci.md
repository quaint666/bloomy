# Bloomy: CI

Last edited: 2026-12-23

What runs on a pull request and on `main`, and what to do when it fails.

## Workflows

```
pull request / push to main
  test.yml     all suites                                   (job `test`, required on main)
  images.yml   build -> scan -> checks -> upgrade test -> (main only) push both images to GHCR

afterwards, outside this repo (the homelab)
  staging takes the newest green images.yml run on main by itself; production is promoted by hand
```

**Tests** (`test.yml`). Runs on every pull request and every push to `main`, with no path filter, on the Node the `Dockerfile` pins. A ruleset on `main` requires `test`. Publishing does not wait for it, so two pull requests that each pass alone can still publish a `main` that fails.

**Images** (`images.yml`). Skips changes that only touch docs. Checks, among others: the schema applies to an empty database and `plan` is then empty; the seeds load once and only once; the app starts and answers. Images are tagged with the first 12 characters of the commit, never `latest`. The run prints one `Pin command:` line (tag and both digests), which the homelab reads, so its form must not change.

**Scan.** Trivy fails the build on a HIGH or CRITICAL finding that has a fix, in the app image, before the registry login. The schema image is only reported, and has findings inside the pgschema binary that need a newer pgschema.

**Weekly scan** (`scan.yml`, Mondays; also by hand). Scans `main` built fresh, and the image production runs (`PROD_APP_DIGEST`): the build takes Alpine's fixes, so a clean fresh build says nothing about the running image. A failed run is the notice, by GitHub's mail. A failing production scan stays red until a fixed build is promoted.

**Upgrade test** (`deploy/scripts/upgrade_test.sh`). A rollback puts the previous app image back and leaves the new schema in place. So: production's schema and seed data, then this build's `schema.sql`, the new app writes and deletes, and production's app reads that, writes and deletes. On success it prints `upgrade tested: <new tag> from: <production tag>`. If it fails, change the schema in two releases: add first, remove once nothing running needs the old shape. It does not cover ZaloPay, two-factor login or most admin pages.

**Production's version** comes from the repository variables `PROD_TAG`, `PROD_APP_DIGEST` and `PROD_SCHEMA_DIGEST`, which the homelab sets after a deploy or a rollback. If they are unset the test fails; if they are stale it tests the wrong version and says nothing. `upgrade.yml` runs the same test by hand against a published tag (`gh workflow run upgrade.yml -f tag=<12 hex>`) and builds or pushes nothing.

**When CI fails**

| Failed | Do |
|---|---|
| A download (`429`, timeout) while building | Re-run the failed jobs |
| The scan | Bump the package or base image. To accept a finding, add it to `.trivyignore.yaml` with a `statement` and an `expired_at` date |
| The upgrade test | Make the schema change additive, or check the `PROD_` variables |
| `test` on `main` | Fix it before promoting that build |

**By hand.** Dependabot opens minor and patch updates for actions, npm and images; major versions are ignored and nobody is told. The images CI only runs (the scanner and PostgreSQL) are pinned in `.github/pins/Dockerfile`, where Dependabot reads them; read Trivy's security advisories before merging its bump. It does not see the embedded PostgreSQL in `Dockerfile.schema`. It can lag a Node security release, so check the nodejs.org blog.

## Base images

- **Base images are pinned by tag and digest (2026-11-22):** the `node` FROM lines and `pgplex/pgschema`. To bump: pick the new tag, read its digest (`docker buildx imagetools inspect <tag>`), change both together and wait for the pull request's CI run. Dependabot does not notice a tag republished under the same version.
