# Bloomy: configuration

Last edited: 2026-12-23

Environment variables, repository variables and where each constant lives. Read from `server.ts`, `db.ts` and `email.ts`.

## Required: the app exits 1 without them

| Variable | What |
|---|---|
| `DB_PASSWORD` | Database password |
| `SESSION_SECRET` | Signs the session cookie |
| `BLOOMY_BASE_URL` | The public https origin, no path and no trailing slash (http only for localhost). Feeds canonical links, the sitemap and the ZaloPay callback |
| `ZALOPAY_APP_ID`, `ZALOPAY_KEY1`, `ZALOPAY_KEY2` | ZaloPay sandbox credentials |
| `ZALOPAY_ENDPOINT` | ZaloPay address, same form as `BLOOMY_BASE_URL` |
| `TOTP_ENCRYPTION_KEY` | 32 random bytes, base64. Encrypts two-factor secrets: back it up |
| `RESEND_API_KEY`, `EMAIL_FROM`, `SHOP_NOTIFICATION_EMAIL` | Only when `EMAIL_MODE=send` |

## Optional

| Variable | Default | What |
|---|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_NAME` | `localhost`, `5432`, `quaint`, `bloomy` | Where the database is |
| `PORT` | `3000` | Listening port |
| `NODE_ENV` | the image sets `production` | `production` makes the session cookie `Secure` |
| `EMAIL_MODE` | `log` | `send` sends mail; `log` prints it |
| `SITE_REQUESTS_PER_15_MIN` | `3000` | Site-wide cap per address |
| `BLOOMY_BUILD` | `dev` | Set by the image build; sent as `X-Bloomy-Build` |
| `BLOOMY_CONTENT_DIR`, `BLOOMY_IMAGES_DIR` | | Tests only |

## GitHub repository variables

`PROD_TAG`, `PROD_APP_DIGEST`, `PROD_SCHEMA_DIGEST`: what production runs, for the upgrade test ([`ci.md`](ci.md)).

## Settings in the database

Shop address and contacts, VAT rate, delivery fees, style fees and the active campaign are rows of `settings`, edited by the owner in Cài đặt. Seeded phone and email are placeholders.

## Constants (single sources)

Custom bouquet limits/styles/name: `pricing.ts`. Review limits: `routes/reviews.ts` (+ DB CHECKs). Featured cap: `routes/admin-products.ts` (`FEATURED_LIMIT`). Coupon code pattern: `routes/admin-coupons.ts` (+ CHECK). Username/password rules and 2FA limits: `routes/admin-auth.ts` / `totp.ts`. Tag group labels: `routes/tags.ts`. Role ranks + landing pages: `routes/admin-auth.ts`. Admin nav list: `web/admin-nav.ts` (`ADMIN_PAGES`). Settings fields/validators: `routes/admin-settings.ts`. SEO field limits and rules: `seo.ts`. Campaign limits: `routes/admin-campaigns.ts` (`LIMITS`) + DB CHECKs. GA ID + allowed hostname: `web/main.ts` (`GA_MEASUREMENT_ID`, `GA_HOSTS`); Google CSP hosts: `server.ts` (`GA_SCRIPT`, `GA_IMG`, `GA_CONNECT`). Recently viewed key/size: `web/main.ts`. Toast/back-to-top constants: `web/main.ts`. POS poll and notice times: `web/admin-pos.ts`. Seeded settings (the phone and email are placeholders): `seed-reference.sql` and the defaults in `schema.sql`. Site URL `https://bloomy.quaintshomelabdomain.uk`; GA4 `G-SJ1XV11XC2`.
