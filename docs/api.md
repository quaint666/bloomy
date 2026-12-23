# Bloomy: API and pages

Last edited: 2026-12-23

Every route and page. `tests/docs_routes_test.mjs` and `tests/admin_auth_test.mjs` read the table below and fail when it and the code disagree.

## API table (generated from the code on 2026-10-06, then kept by hand; `tests/docs_routes_test.mjs` fails when a route is missing from it, a row is not a route, a row names the wrong file, or any doc names a `routes/*.js` that is not a `.ts`)

| Method | Path | Who | File |
|---|---|---|---|
| GET | `/api/admin/campaigns` | manager+ | routes/admin-campaigns.ts |
| POST | `/api/admin/campaigns` | manager+ | routes/admin-campaigns.ts |
| DELETE | `/api/admin/campaigns/:id` | manager+ | routes/admin-campaigns.ts |
| GET | `/api/admin/campaigns/:id` | manager+ | routes/admin-campaigns.ts |
| PATCH | `/api/admin/campaigns/:id` | manager+ | routes/admin-campaigns.ts |
| GET | `/api/admin/campaigns/options` | manager+ | routes/admin-campaigns.ts |
| GET | `/api/admin/coupons` | manager+ | routes/admin-coupons.ts |
| POST | `/api/admin/coupons` | manager+ | routes/admin-coupons.ts |
| PATCH | `/api/admin/coupons/:id` | manager+ | routes/admin-coupons.ts |
| GET | `/api/admin/cutoffs` | manager+ | routes/admin-cutoffs.ts |
| POST | `/api/admin/cutoffs` | manager+ | routes/admin-cutoffs.ts |
| DELETE | `/api/admin/cutoffs/:id` | manager+ | routes/admin-cutoffs.ts |
| GET | `/api/admin/flowers` | manager+ | routes/admin-flowers.ts |
| PATCH | `/api/admin/flowers/:id/stock` | manager+ | routes/admin-flowers.ts |
| POST | `/api/admin/login` | public (rate-limited; optional `code`; may answer `needs_code`) | routes/admin-auth.ts |
| POST | `/api/admin/logout` | session | routes/admin-auth.ts |
| GET | `/api/admin/me` | employee+ | routes/admin-auth.ts |
| POST | `/api/admin/me/password` | employee+ | routes/admin-auth.ts |
| GET | `/api/admin/me/2fa` | owner | routes/admin-auth.ts |
| POST | `/api/admin/me/2fa/setup` | owner (2FA limiter) | routes/admin-auth.ts |
| POST | `/api/admin/me/2fa/enable` | owner (2FA limiter) | routes/admin-auth.ts |
| POST | `/api/admin/me/2fa/recovery-codes` | owner (2FA limiter) | routes/admin-auth.ts |
| POST | `/api/admin/me/2fa/disable` | owner (2FA limiter) | routes/admin-auth.ts |
| GET | `/api/admin/orders` | manager+ | routes/admin-orders.ts |
| PATCH | `/api/admin/orders/:id` | manager+ | routes/admin-orders.ts |
| PATCH | `/api/admin/orders/:id/fulfillment` | manager+ | routes/admin-orders.ts |
| PATCH | `/api/admin/orders/:id/mark-paid` | manager+ | routes/admin-orders.ts |
| PATCH | `/api/admin/orders/:id/refund` | manager+ | routes/admin-orders.ts |
| POST | `/api/admin/orders/:id/reverify` | manager+ | routes/admin-orders.ts |
| GET | `/api/admin/orders/delivery-sheet` | manager+ | routes/admin-orders.ts |
| GET | `/api/admin/orders/orders.csv` | manager+ | routes/admin-orders.ts |
| POST | `/api/admin/pos/orders` | employee+ | routes/admin-pos.ts |
| POST | `/api/admin/pos/orders/:id/cancel` | employee+ | routes/admin-pos.ts |
| GET | `/api/admin/pos/pickups` | employee+ | routes/admin-pos.ts |
| POST | `/api/admin/pos/pickups/:id/handover` | employee+ | routes/admin-pos.ts |
| GET | `/api/admin/products` | manager+ | routes/admin-products.ts |
| PATCH | `/api/admin/products/:id/featured` | manager+ | routes/admin-products.ts |
| PATCH | `/api/admin/products/:id/status` | manager+ | routes/admin-products.ts |
| GET | `/api/admin/products/products.csv` | manager+ | routes/admin-products.ts |
| GET | `/api/admin/reviews` | manager+ | routes/admin-reviews.ts |
| DELETE | `/api/admin/reviews/:id` | manager+ | routes/admin-reviews.ts |
| PATCH | `/api/admin/reviews/:id` | manager+ | routes/admin-reviews.ts |
| GET | `/api/admin/seo` | manager+ | routes/admin-seo.ts |
| GET | `/api/admin/seo/:id` | manager+ | routes/admin-seo.ts |
| PATCH | `/api/admin/seo/:id` | manager+ | routes/admin-seo.ts |
| POST | `/api/admin/seo/:id/preview` | manager+ | routes/admin-seo.ts |
| GET | `/api/admin/settings` | owner | routes/admin-settings.ts |
| PATCH | `/api/admin/settings` | owner | routes/admin-settings.ts |
| GET | `/api/admin/stats` | manager+ | routes/admin-stats.ts |
| GET | `/api/admin/users` | owner | routes/admin-users.ts |
| POST | `/api/admin/users` | owner | routes/admin-users.ts |
| PATCH | `/api/admin/users/:id` | owner | routes/admin-users.ts |
| POST | `/api/admin/users/:id/password` | owner | routes/admin-users.ts |
| GET | `/api/campaigns/active` | public | routes/campaigns.ts |
| GET | `/api/categories` | public | routes/categories.ts |
| POST | `/api/events` | public | routes/events.ts |
| GET | `/api/flowers` | public | routes/flowers.ts |
| POST | `/api/orders` | public | routes/orders.ts |
| GET | `/api/orders/:token` | public | routes/orders.ts |
| POST | `/api/orders/:token/retry-zalopay-payment` | public | routes/orders.ts |
| POST | `/api/orders/:token/verify-payment` | public | routes/orders.ts |
| GET | `/api/orders/deadline` | public | routes/orders.ts |
| POST | `/api/orders/ipn` | public | routes/orders.ts |
| POST | `/api/orders/quote` | public | routes/orders.ts |
| GET | `/api/orders/upcoming-cutoffs` | public | routes/orders.ts |
| GET | `/api/products` (`?page=N`: 20 per page, answered as `{ items, total, page, pages }`) | public | routes/products.ts |
| GET | `/api/products/:id` | public | routes/products.ts |
| GET | `/api/products/:id/reviews` | public | routes/reviews.ts |
| POST | `/api/products/:id/reviews` | public | routes/reviews.ts |
| GET | `/api/products/status` | public | routes/products.ts |
| GET | `/api/reviews/latest` | public | routes/reviews.ts |
| GET | `/api/settings` | public | routes/settings.ts |
| GET | `/api/settings/wards` | public | routes/settings.ts |
| GET | `/api/tags` | public | routes/tags.ts |
| GET | `/healthz` | public | server.ts |
| GET | `/sitemap.xml` | public | server.ts |

## Pages (customer, server-rendered) and tokens
`index`, `products`, `product`, `cart`, `checkout`, `order-confirmation`, `custom-bouquet`, `about`, `story`, `commitment`, `terms`, `privacy`, `landing` (alias), `blog` (+ posts). Tokens in use: `zalo_url`, `vat_rate`, `contact_phone_display`, `contact_phone`, `contact_email`, `tel_url`, `maps_url`, `shop_address`, `site_base`, `min_fee`, `max_fee`, `footer_categories`, `campaign_*` (name, headline, subheadline, coupon, coupon_code, hero_image, card), `product_*` (title, description, canonical, robots, og_images), `post_*`/`blog_*`.

## Admin pages (13 + login)
`admin-pos` (employee+), `admin-products`, `admin-seo`, `admin-campaigns`, `admin-flowers`, `admin-orders`, `admin-coupons`, `admin-reviews`, `admin-stats`, `admin-cutoffs` (manager+), `admin-settings`, `admin-users` (owner), `admin-account` (everyone), `admin-login`. The link list and minimum roles are `ADMIN_PAGES` in `web/admin-nav.ts`; **the server's `requireRole` is the real protection**.
