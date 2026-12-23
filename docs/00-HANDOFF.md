# Bloomy: documentation map

Last edited: 2026-12-23

**`../CLAUDE.md`** holds how to run things and the rules for every change. Where a doc and the code disagree, **the code wins**. Tags: **[verified]** = run or read in the repo on the date given, **[user-confirmed]** or **[stated]** = H said so, **[unverified]** = nobody checked, **[unknown]** = no record either way.

| To learn | Read | Old handoff section |
|---|---|---|
| How it fits together | [`architecture.md`](architecture.md) | 5 |
| Routes and pages | [`api.md`](api.md) | 5 |
| What was decided (do not reopen) | [`decisions.md`](decisions.md) | 6 |
| Environment variables and constants | [`configuration.md`](configuration.md) | 13.1 |
| Database, seeds, accounts, deploy facts | [`operations.md`](operations.md) | 9, 13.2 |
| CI, the scan, the upgrade test | [`ci.md`](ci.md) | 9 |
| Tests and how they are proven | [`testing.md`](testing.md) | 10, 12 |
| What was built, batch by batch | [`history.md`](history.md) | 4 |
| Where things stand, open items | [`next-session.md`](next-session.md) | |

## Things to know before touching anything

1. **Project:** Bloomy, a Vietnamese flower e-commerce site, a university course project. Live: https://bloomy.quaintshomelabdomain.uk.
2. **Language:** English with H; the site UI and all customer-facing text are Vietnamese.
3. **Stack:** Node 26 / Express 5 / PostgreSQL 18 / Docker / Cloudflare in front. Plain HTML + CSS and classic scripts bundled from TypeScript (no framework; the build steps are the **esbuild minify stage** (browser files) and the **tsc compile stage** (server), both in the Dockerfile, `architecture.md`). Schema is declarative with **pgschema** 1.15.0 (`schema.sql` is the desired state; never hand-ALTER production). Customer pages are not served as static files: `render.ts` reads each page, inserts the shared partials (`<!--include:header-->` …) and fills `{{tokens}}` from the database before sending it.
4. **Everything customer-typed is rendered with `textContent` / `escapeHtml`; the CSP is strict:** `script-src 'self' https://www.googletagmanager.com`, `style-src 'self'`, `img-src 'self' data: https://*.google-analytics.com https://*.googletagmanager.com`, `connect-src 'self'` + the three Google hosts. **No inline styles or scripts**, no hotlinked images.
5. **"No repeated hardcoded values"** is a hard rule from H. One place per value (settings table, one module, one constant). The GA Measurement ID lives only in `web/main.ts`; header/footer live only in `partials/`; footer categories come from the DB.
6. **jsdom cannot see CSS or layout.** This hid three real bugs (a `hidden` panel that never hid, an absolutely-positioned hint class used outside its container, a doubled scroll offset). Defence in place: a global `[hidden] { display: none !important }` rule, static CSS checks in `ui_polish_test`, and the rule **"say plainly what looks/feels cannot be verified"**. Never claim a visual result.
