# Bloomy: operations

Last edited: 2026-12-23

Running it: database, seeds, accounts, start and stop, deploy facts. The plan gate and the hosting it refers to are in the homelab repo, not here.

## First owner account

Run `node create-admin.js` in a real terminal (inside the app container on a server), then sign in at `/admin-login.html`.

## Two-factor way back

**Way back in when phone and codes are both lost:** `node create-admin.js --reset-2fa` (shell only, on the server: `sudo docker exec -it bloomy_app node create-admin.js --reset-2fa`). **[user-confirmed]** it works. After a reset the owner logs in with the password alone and enrols again.

## Schema, seeds and runtime facts

- Schema: a fresh database ends with an empty `plan` after `apply` (what CI checks). An in-place upgrade of an old database is additive only (new tables and columns, changed defaults, no `DROP`), but it creates no campaigns, no coupons and no status changes: seeds are not re-run on a live database. **Enum values are only ever added, never removed or reordered:** `plan` cannot see a removal or a reorder, so neither the plan review nor the deploy gate would catch it.
- Seeds, in this order, for empty databases only: expected counts afterwards are products 105 (100 listable: five are discontinued), product_sizes 247, recipes 631, product_tags 479, campaigns 6, campaign_products 36, coupons 7 **[verified 2026-11-22 on the local database; that `seed-more.sh` on a database with only the first 51 products gives the same counts was verified 2026-11-20, before the four extra campaigns, and not re-checked]**. They reach the server inside the schema image: after a wipe and a schema `apply`, run `/seed.sh` from that image (the command is in the header of `seed.sh`). A second run refuses with "this database already has data… Nothing changed.". For a **live** shop that has only the first catalogue, run `/seed-more.sh` instead (same connection variables; run the schema `plan` and `apply` first, the occasion tags need the new `tag_kind` value): it refuses on an empty database and prints how many products it added (0 on a second run).
- `TOTP_ENCRYPTION_KEY` (32 random bytes, base64) is required: the app exits 1 without it. Keep a backup of the key; never put it in chat or git. `BLOOMY_CONTENT_DIR` and `BLOOMY_IMAGES_DIR` are for tests only. `ZALOPAY_ENDPOINT` is required too (the sandbox address, deliberately). `BLOOMY_BASE_URL` and `ZALOPAY_ENDPOINT` are checked at start (exit 1, the variable's name and the reason only): each must be a bare https origin, no path, no trailing slash, no query or user name (http is accepted only for localhost, for development and the CI smoke test). `BLOOMY_BASE_URL` must be the real https address: it feeds canonical URLs, Open Graph tags and the sitemap, and a trailing slash would make the ZaloPay callback `//api/orders/ipn`, a 404.
- **What the app does at start, at stop and on every response [verified in `server.ts` and `routes/` 2026-10-10]:** every response carries `X-Bloomy-Build`, the image tag (`BLOOMY_BUILD`, set from the CI build argument; `dev` outside CI). At start it logs `Bloomy: ZaloPay endpoint host: <host>` and, when a stored 2FA secret cannot be decrypted with the key, `Bloomy: ERROR: TOTP_ENCRYPTION_KEY cannot decrypt…` (`history.md`, owner 2FA). A missing variable or a bad URL exits 1 and prints names and reasons only, never values. On SIGTERM (`docker stop`, a compose swap) it stops taking connections, lets open requests finish, closes the database pool and exits 0 (`Bloomy: shut down cleanly`); if requests are still open after 8 s it exits 1. ZaloPay calls time out after 6 s. With no `settings` row the settings and flowers endpoints answer 503 `settings_missing` (`POST /api/orders/quote` still answers 500: known, unfixed); an impossible delivery date answers 400, not 500.
- **Deploy pipeline facts (verified on pgschema 1.13.1; the image is now 1.15.0 (Dependabot, 2026-12-22), and CI re-checks only the empty plan and the offline plan, so the JSON details below were not re-verified on 1.15.0) [verified locally unless tagged]:** `plan --output-json` has `groups[].steps[]{sql,type,operation,path,directive?}`; one group is one transaction; no changes is `"groups": null`; `apply --plan` refuses a stale plan (fingerprint mismatch, exit 1); a role that cannot see the tables yields a WRONG plan, so plan as the owner. Invisible to `plan`: removing or reordering an enum value, column order, equivalent CHECK rewrites, so enum values are only ever added. Almost all DDL takes ACCESS EXCLUSIVE briefly and queues readers and writers of that table behind a waiting DDL for up to the lock timeout per attempt; other tables are unaffected. `--lock-timeout` is not applied to `CREATE INDEX CONCURRENTLY`; a new index plans as that statement plus a `pgschema:wait` group (verified 2026-10-10). A trailing slash in `BLOOMY_BASE_URL` gives a callback that returns 404. `docker stop` exits 0 now (it was 143).
- Where a failed deploy stops decides what is left: before the swap the old container keeps serving; after it the site stays down until the rollback finishes. After a schema change a rollback is the image only; you fix forward.

## Rolling back

Start the previous app image again. The schema is not undone, so the previous app runs on the newer database; CI checks this before an image is published ([`ci.md`](ci.md)).

## Useful SQL

```sql
-- who can log in
select username, role, active from admin_users order by id;
-- which campaign is on
select s.active_campaign_id, c.name from settings s left join campaigns c on c.id = s.active_campaign_id;
-- put the seed's product statuses back (existing DBs)
UPDATE products SET status='available' WHERE status<>'available';
UPDATE products SET status='discontinued' WHERE id IN (4,14,19,38,45);
UPDATE products SET status='sold_out_today' WHERE id IN (2,13,20,23,29,30,34,35,42,50);
-- leftover test accounts
delete from admin_users where username like 'zz.test.%';
-- everything waiting for review approval
select r.id, p.name, r.name, r.stars, left(r.comment, 60) from reviews r join products p on p.id = r.product_id where not r.approved;
```
