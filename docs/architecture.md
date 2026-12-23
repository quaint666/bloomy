# Bloomy: how it works

Last edited: 2026-12-23

How the pieces fit. Where this page and the code disagree, the code wins. Related: [API](api.md), [decisions](decisions.md), [CI](ci.md).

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

**Request flow for a customer page.** `server.ts` mounts helmet (CSP), sessions (`connect-pg-simple`, 1 h cookie, `secure` only when `NODE_ENV=production`), `trust proxy 2`, then **`app.use(pageRenderer())`** (handles `/`, `/landing`, `/blog`, `/blog/<slug>` and every `/<name>.html` except `admin-*.html`), then `express.static` (fonts immutable 1 y, images 1 week, everything else revalidated), then `sitemap.xml`, `/healthz`, the API routers and the error handler (the order in `server.ts`). Admin pages are plain static files (their header is built by `web/admin-nav.ts`).

## 3. Server and browser

| | Server | Browser |
|---|---|---|
| Prices, coupons, shipping, totals | All of it (`pricing.ts`, via `POST /api/orders/quote`) | Shows the answer |
| Order writing | `placeOrder()`, the one writer (web checkout and POS) | Sends the form |
| Page shell, SEO tags, campaign card | `render.ts` | Never builds them |
| Cart, lists, small behaviour | Serves the data | `web/*.ts` (one bundle per page) |

Money is never computed in the browser. Customer text goes through `textContent` or `escapeHtml`.

**Frontend scripts.** `web/main.ts` (bundled to `public/js/main.js`) = cart, `quote`, project notice, GA loader, toast, `copyText`, recently-viewed storage, back-to-top, nav search, `data-copy` handler; exports `window.Bloomy.*` (`cart`, `escapeHtml`, `quote`, `toast`, `copyText`, `recent`, `track`, …). Per-page scripts, one bundle each: `home.ts`, `listing.ts`, `product.ts` (+ `lib/product-extras.ts`, imported by it), `cart.ts`, `checkout.ts`, `confirmation.ts`, `landing.ts`, `custom-bouquet.ts`, `blog.ts` (reading bar), admin pages `admin-*.ts`.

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

**Server modules**
- `render.ts` — the page renderer: reads `public/<page>.html`, replaces `<!--include:name-->` with `partials/name.html` (nesting up to 5 deep), replaces `{{token}}` (escaped unless the token is in `RAW_TOKENS`, whose HTML render.ts built itself). Checks `partials/` at startup. Product pages get server-written SEO tokens; `/landing` and the homepage campaign card come from `getActiveCampaign()`; blog pages from `blog.ts`. Files are read from disk on every request. It also fingerprints `css/` and `js/` URLs (`versionAssets`, `history.md`).
- `blog.ts` — builds `/blog` and `/blog/<slug>` from `content/` (`posts.json` is the source of the index **and** the sitemap), `[[product:N]]` → live product cards, `checkContent()` at startup. `BLOOMY_CONTENT_DIR` overrides the folder (tests only).
- `seo.ts` — `effective()`, `checks()`, `snippet()`, `health()`, `cleanFields()` (one implementation for the panel and the page).
- `pricing.ts` — **the only place money, coupons, shipping and custom-bouquet rules are computed** (`quote()`).
- `routes/orders.ts` — `placeOrder()` (the ONE order writer; web checkout and POS both use it), ZaloPay start/IPN/verify/retry, `returnOrderStock()`, `markOrderPaid()`.
- `routes/admin-auth.ts` — login (with the optional 2FA code)/logout/me/password, the owner-only 2FA endpoints (`/api/admin/me/2fa…`), `requireRole(level)`, `requireAdmin` (= manager+), `LANDING` per role.
- `totp.ts` — TOTP/HOTP on `node:crypto`, AES-256-GCM secret encryption, recovery-code helpers; `loadKey()` reads and checks `TOTP_ENCRYPTION_KEY`.
- `routes/campaigns.ts` — `GET /api/campaigns/active` and `getActiveCampaign({ includeProducts })`.
- `routes/admin-campaigns.ts` — campaign editor API (picture list = real files in `public/images`, `BLOOMY_IMAGES_DIR` overrides for tests; validation; transaction for the product list).
- `routes/admin-seo.ts` — SEO panel API (list with health, one, patch, live preview).
- other routes: products, categories, tags, flowers (builder data), reviews, settings, admin-* (users, settings, coupons, pos, orders, products, flowers, stats, cutoffs, reviews), `csv.ts`, `events.ts` (funnel).
- `email.ts` — customer + shop emails (`EMAIL_MODE=log` prints instead of sending).
- `create-admin.ts` — bootstrap/emergency CLI (also how the first owner is made after a wipe); `--reset-2fa` clears an owner's 2FA.

**Folders:** `partials/` (header, nav-links, footer, floating-contact, checkout-form, checkout-payment) · `content/` (blog) · `public/` (pages, `css/`, `js/`, `images/`, `fonts/`) · `routes/` · `tests/` (not in the image).

## 5. Data

PostgreSQL holds 23 tables. In short: the catalogue and flowers, campaigns and coupons, orders and their lines, admin users and recovery codes, settings, cut-off overrides, funnel events and the session store. `schema.sql` is the only schema source; nothing is altered by hand. Seeds run in a fixed order, and a live shop gets new catalogue rows through `seed-products-2.sql`.

| Group | Tables |
|---|---|
| Catalogue | `categories`, `products`, `product_sizes`, `product_images`, `recipes`, `flowers`, `tags`, `product_tags`, `reviews` |
| Selling | `orders`, `order_items`, `order_item_flowers`, `coupons`, `campaigns`, `campaign_products`, `wards`, `cutoff_overrides` |
| Staff and settings | `admin_users`, `recovery_codes`, `settings`, `session` |
| Measuring | `funnel_events`, `availability_checks` |

## 6. Build

`Dockerfile` has three stages (browser bundle and minify, server compile, runtime), base images pinned by tag and digest. The runtime image takes Alpine's security fixes (`apk upgrade`) and has no npm. `Dockerfile.schema` holds pgschema and the seeds. `npm test` builds a throwaway database, starts its own server and runs every suite.

**Dockerfile** (three stages: assets, compile, runtime; `history.md`) copies the compiled output of: `server.js db.js email.js pricing.js render.js blog.js seo.js totp.js create-admin.js`, `routes/`, `shared/` (runtime values: `rules.js`, `vn-time.js`, `escape.js`), `public/` (the minified copy from stage 1), `partials/`, `content/`. **A new root-level `.ts` file or folder needs a COPY edit (`types.ts` excepted: types only)** (CI's start-up check catches a forgotten one). New files under `routes/`, `public/`, `partials/`, `content/` need nothing. Verified here: with no environment the app exits 1 with "missing required environment variables" (CI's fail-fast step), and with a missing `content/` it stops with a clear `ContentError`.

**Seeds, in load order:** `seed-categories.sql`, `seed-flowers.sql`, `seed-products.sql`, **`seed-gallery.sql`**, `seed-reviews.sql`, `seed-reference.sql`, **`seed-products-2.sql`**. `seed-reference.sql` must come **after** products (campaigns pick products by SKU; it raises an exception if it does not insert exactly 12 `campaign_products` rows), and `seed-products-2.sql` comes **last** because it also adds four campaigns (Tết, Valentine, Trung thu, Giáng sinh, each with a 20% coupon, six products and a picture) after the two campaigns of `seed-reference.sql`, which have fixed ids. `gen_products.py` generates `seed-products.sql` (statuses live there); `gen_products2.py` generates `seed-products-2.sql`: 54 more products for Peekbox's six occasions (BLM-0052 to BLM-0105, prices from stem cost like the first seed), the six `occasion` tags in calendar order, the occasion links of the first 50 products, and the four campaigns above (the coupon windows are a draft for the owner; a picture is set on the two older campaigns only where they have none). That file is **additive and idempotent** (no fixed ids, SKU and (kind, name) lookups, `ON CONFLICT DO NOTHING`), because it also has to reach a live shop, which never re-runs the first seed: `seed-more.sh` (schema image) runs just that file in one transaction against a database that already has the first catalogue, and a second run changes nothing. Seeds are for empty databases only: `seed.sh` (in the schema image, next to the seven files) loads them in this order in **one transaction, all or nothing**, and refuses, changing nothing, when `products` or `settings` already hold rows.

How a change is tested and published: [`ci.md`](ci.md).

## 7. Four journeys

**A customer page.** `pageRenderer()` reads `public/<page>.html`, inserts the partials, fills the `{{tokens}}` from the database, adds `?v=<hash>` to its CSS and script links and sends it. The page's one script then calls the JSON API.

**A web order.**

```
browser                         server                                   database
  cart ── POST /quote ────────► pricing.ts: every amount
  form ── POST /orders ───────► placeOrder(): one transaction ─────────► stock taken, order and lines written
                                after COMMIT: funnel event, email
                                ZaloPay chosen: start the payment ─────► QR shown, page polls GET /orders/:token
ZaloPay ─ POST /orders/ipn ───► signature and amount checked ──────────► order marked paid
```

The "Tôi đã thanh toán" button does not trust the click: it asks ZaloPay again (`verify-payment`).

**A counter sale.** Staff price and place a pickup order for today through the same `placeOrder()`. Cash is recorded as paid and delivered at once; ZaloPay shows a QR and waits.

**An owner signing in.** One request carries username, password and, when asked, the code. A right password on a 2FA account without a code answers `needs_code` and creates no session. Three wrong codes lock the account for five minutes.

## 8. What this design does not give

One process, one VM. The rate limiters and the 2FA lockout live in memory, so a restart clears them and a second instance would not share them. Pages are read from disk on every request. There are no metrics and no structured logs. None of this has been load-tested.
