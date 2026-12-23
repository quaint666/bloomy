# Bloomy: how it works

Last edited: 2026-12-23

Short and current. Detail, the API table and the locked decisions are in `00-HANDOFF.md`; where this page and the code disagree, the code wins.

## 1. What it is

One Node process (Express 5, TypeScript) in front of one PostgreSQL 18 database. Customer pages are HTML files that the server fills with values from the database; each page then loads one small script that calls the JSON API. UI text is Vietnamese. There is no front-end framework.

```
                 Cloudflare
                     │
browser ───────► Express (server.ts)
  ▲   ▲               │
  │   │ HTML          ├─ pageRenderer ─ render.ts: public/*.html + partials/ + {{tokens}} from the database
  │   └───────────────┤
  │ JSON              ├─ express.static: css, js, images, fonts, admin pages
  └───────────────────┤
                      └─ /api/* routers ─ pricing.ts / db.ts ─► PostgreSQL
```

## 2. A request, in the order `server.ts` mounts things

1. Security headers (helmet, strict CSP), sessions (stored in Postgres), JSON body, a cross-site `Origin` check on state-changing requests, site rate limit.
2. `pageRenderer()`: `/`, `/landing`, `/blog`, `/blog/<slug>` and every `/<name>.html` except `admin-*.html`.
3. `express.static`: fonts, images, the bundled scripts and styles, and the admin pages.
4. `/sitemap.xml`, `/healthz`, then the `/api/...` routers, then one error handler.

The URL of a page is its file name, so there is no route table for pages. Admin pages are static files; the real protection is the role guard on every `/api/admin` route (`requireEmployee`, `requireAdmin` = manager, `requireOwner`).

## 3. Server and browser

| | Server | Browser |
|---|---|---|
| Prices, coupons, shipping, totals | All of it (`pricing.ts`, via `POST /api/orders/quote`) | Shows the answer |
| Order writing | `placeOrder()`, the one writer (web checkout and POS) | Sends the form |
| Page shell, SEO tags, campaign card | `render.ts` | Never builds them |
| Cart, lists, small behaviour | Serves the data | `web/*.ts` (one bundle per page) |

Money is never computed in the browser. Customer text goes through `textContent` or `escapeHtml`.

## 4. Where things live

| Folder or file | What |
|---|---|
| `server.ts`, `db.ts`, `render.ts`, `pricing.ts`, `blog.ts`, `seo.ts`, `email.ts`, `totp.ts` | Server modules at the root |
| `routes/` | One file per API area (customer and `admin-*`) |
| `web/` and `web/lib/` | Browser TypeScript, bundled by esbuild into `public/js/` |
| `shared/` | Types and the few values both sides use (`rules.ts`, `vn-time.ts`, `escape.ts`) |
| `public/`, `partials/`, `content/` | Pages, shared header and footer, blog |
| `schema.sql`, `seed-*.sql` | The schema (applied by pgschema) and the catalogue |
| `tests/` | The suites, against a real server and database |

## 5. Data

PostgreSQL holds 23 tables: the catalogue and flowers, campaigns and coupons, orders and their lines, admin users and recovery codes, settings, cut-off overrides, funnel events and the session store. `schema.sql` is the only schema source; nothing is altered by hand. Seeds run in a fixed order, and a live shop gets new catalogue rows through `seed-products-2.sql`.

## 6. Build, test, ship

`Dockerfile` has three stages (browser bundle and minify, server compile, runtime), base images pinned by tag and digest. The runtime image takes Alpine's security fixes (`apk upgrade`) and has no npm. `Dockerfile.schema` holds pgschema and the seeds. `npm test` builds a throwaway database, starts its own server and runs every suite.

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

**Upgrade test** (`deploy/scripts/upgrade_test.sh`). A rollback puts the previous app image back and leaves the new schema in place. So: production's schema and seed data, then this build's `schema.sql`, the new app writes and deletes, and production's app reads that, writes and deletes. On success it prints `upgrade tested: <new tag> from: <production tag>`. If it fails, change the schema in two releases: add first, remove once nothing running needs the old shape. It does not cover ZaloPay, two-factor login or most admin pages.

**Production's version** comes from the repository variables `PROD_TAG`, `PROD_APP_DIGEST` and `PROD_SCHEMA_DIGEST`, which the homelab sets after a deploy or a rollback. If they are unset the test fails; if they are stale it tests the wrong version and says nothing. `upgrade.yml` runs the same test by hand against a published tag (`gh workflow run upgrade.yml -f tag=<12 hex>`) and builds or pushes nothing.

**When CI fails**

| Failed | Do |
|---|---|
| A download (`429`, timeout) while building | Re-run the failed jobs |
| The scan | Bump the package or base image. To accept a finding, add it to `.trivyignore.yaml` with a `statement` and an `expired_at` date |
| The upgrade test | Make the schema change additive, or check the `PROD_` variables |
| `test` on `main` | Fix it before promoting that build |

**By hand.** Dependabot opens minor and patch updates for actions, npm and images; major versions are ignored and nobody is told. It does not see the scanner pin (`TRIVY_IMAGE` in `images.yml`; read Trivy's security advisories before a bump), the `postgres:` images in the workflows and `upgrade_test.sh`, or the embedded PostgreSQL in `Dockerfile.schema`. It can lag a Node security release, so check the nodejs.org blog.

## 7. Limits to know about

One process, one VM. The rate limiters and the 2FA lockout live in memory, so a restart clears them and a second instance would not share them. Pages are read from disk on every request. There are no metrics and no structured logs. None of this has been load-tested.
