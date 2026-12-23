#!/usr/bin/env bash
# Upgrade test: would the version production runs still work if a deploy of this build were rolled back? A rollback
# puts the previous app image back and leaves the new schema in place, so the test is:
#   1. previous schema and seed data   2. this build's schema.sql (pgschema apply)
#   3. this build's app writes and deletes
#   4. the previous app image, on that database, reads what was written, then writes and deletes.
# The previous schema.sql is never applied a second time. On success it prints ONE line the homelab's promote step
# reads: `upgrade tested: <new tag> from: <previous tag>`.
#
# Needs in the environment: NEW_TAG NEW_APP NEW_SCHEMA OLD_TAG OLD_APP OLD_SCHEMA (the last four and NEW_APP,
# NEW_SCHEMA are image references Docker can already run) and CI_NAME (prefix for the container and network names).
set -euo pipefail

: "${NEW_TAG:?}" "${NEW_APP:?}" "${NEW_SCHEMA:?}" "${OLD_TAG:?}" "${OLD_APP:?}" "${OLD_SCHEMA:?}" "${CI_NAME:?}"

net="$CI_NAME-upgrade" pg="$CI_NAME-upgrade-pg" app="$CI_NAME-upgrade-app"
cleanup() {
  status=$?
  if [ "$status" -ne 0 ]; then docker logs "$app" 2>&1 | tail -40 || true; fi
  docker rm -f "$app" "$pg" >/dev/null 2>&1 || true
  docker network rm "$net" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker network create "$net" >/dev/null
docker run -d --name "$pg" --network "$net" --memory=512m --memory-swap=512m \
  -e POSTGRES_USER=quaint -e POSTGRES_PASSWORD=ci -e POSTGRES_DB=bloomy "$("$(dirname "$0")/../../.github/pin.sh" postgres)" >/dev/null
for _ in $(seq 1 60); do
  docker exec "$pg" pg_isready -h 127.0.0.1 -U quaint -d bloomy >/dev/null && break
  sleep 1
done

apply() {
  docker run --rm --network "$net" -e PGPASSWORD=ci "$1" apply --auto-approve \
    --file /schema.sql --host "$pg" --db bloomy --user quaint --schema public
}

echo "== schema and seed data of $OLD_TAG"
apply "$OLD_SCHEMA"
docker run --rm --network "$net" -e PGHOST="$pg" -e PGUSER=quaint -e PGDATABASE=bloomy -e PGPASSWORD=ci \
  --entrypoint /seed.sh "$OLD_SCHEMA"
echo "== schema of $NEW_TAG"
apply "$NEW_SCHEMA"

key=$(openssl rand -base64 32)
here=$(cd "$(dirname "$0")" && pwd)
start() { # image, expected build tag
  docker rm -f "$app" >/dev/null 2>&1 || true
  docker run -d --init --name "$app" --network "$net" --memory=512m --memory-swap=512m \
    -e DB_HOST="$pg" -e DB_PASSWORD=ci -e SESSION_SECRET=ci -e BLOOMY_BASE_URL=http://localhost:3000 \
    -e ZALOPAY_APP_ID=1 -e ZALOPAY_KEY1=ci -e ZALOPAY_KEY2=ci -e ZALOPAY_ENDPOINT=https://sb-openapi.zalopay.vn \
    -e TOTP_ENCRYPTION_KEY="$key" -e EMAIL_MODE=log "$1" >/dev/null
  for _ in $(seq 1 30); do
    docker exec "$app" node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" && break
    sleep 1
  done
  docker exec -e WANT="$2" "$app" node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>{const b=r.headers.get('x-bloomy-build');console.log('/healthz',r.status,'build',b,'expected',process.env.WANT);process.exit(r.ok&&b===process.env.WANT?0:1)})"
}
smoke() { docker exec -i -e PHASE="$1" -e STATE="${2:-}" "$app" node - < "$here/upgrade_smoke.js"; }

echo "== the new app writes and deletes"
start "$NEW_APP" "$NEW_TAG"
out=$(smoke new)
echo "$out"
state=$(tail -1 <<<"$out")

echo "== the previous app reads that, writes and deletes"
start "$OLD_APP" "$OLD_TAG"
smoke previous "$state"

echo "upgrade tested: $NEW_TAG from: $OLD_TAG"
