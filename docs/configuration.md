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

Custom bouquet limits/styles/name: `pricing.ts`. Review limits: `routes/reviews.ts` (+ DB CHECKs). Featured cap 4: `routes/admin-products.ts` (`FEATURED_LIMIT`). Coupon code pattern: `routes/admin-coupons.ts` (+ CHECK). Username/password rules and 2FA limits (5-minute lockout after 3 wrong codes, 10 recovery codes): `routes/admin-auth.ts` / `totp.ts`. Tag group labels: `routes/tags.ts`. Role ranks + landing pages: `routes/admin-auth.ts`. Admin nav list: `web/admin-nav.ts` (`ADMIN_PAGES`). Settings fields/validators: `routes/admin-settings.ts`. SEO field limits (60/70/200) and rules: `seo.ts`. Campaign limits (name 80, headline 120, subheadline 200, 12 products): `routes/admin-campaigns.ts` (`LIMITS`) + DB CHECKs. GA ID + allowed hostname: `web/main.ts` (`GA_MEASUREMENT_ID`, `GA_HOSTS`); Google CSP hosts: `server.ts` (`GA_SCRIPT`, `GA_IMG`, `GA_CONNECT`). Recently viewed key/size: `web/main.ts`. Toast/back-to-top constants: `web/main.ts`. POS poll 20 s / notice 10 s: `web/admin-pos.ts`. Seeded settings: address `27 Nguyễn Huệ, phường Sài Gòn, TP.HCM`, VAT 10, fees 25.000/35.000/45.000, style fees 30.000/80.000/100.000, **phone `0900000000`, email `hello@bloomy.example` (placeholders)**. Site URL `https://bloomy.quaintshomelabdomain.uk`; GA4 `G-SJ1XV11XC2`.
