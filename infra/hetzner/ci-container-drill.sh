#!/usr/bin/env bash
set -euo pipefail
umask 077
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_ENVIRONMENT:-}" == github-hosted && "${OYLIK_CI_TLS_DRILL:-}" == 1 ]] || { echo "Disposable GitHub-hosted runner only"; exit 1; }
root="$(git rev-parse --show-toplevel)"
cd "$root/infra/hetzner"
for path in .env.device-compose .env.device-app .env.device-bootstrap; do [[ ! -e "$path" ]] || { echo "Refuse existing operator files"; exit 1; }; done
work="$(mktemp -d "$RUNNER_TEMP/oylik-tls.XXXXXX")"
restore="oylik-ci-restore-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
project="oylik-device-test"
compose=(docker compose --env-file .env.device-compose -f compose.device-test.yml -f "$work/override.yml")
cleanup() {
  status=$?
  trap - EXIT
  # No remote Docker context, production service, or operator volume is used.
  if [[ -f .env.device-compose ]]; then "${compose[@]}" down --volumes --remove-orphans >/dev/null 2>&1 || true; fi
  docker rm -f -v "$restore" >/dev/null 2>&1 || true
  rm -f .env.device-compose .env.device-app .env.device-bootstrap
  sudo rm -rf -- "$work"
  exit "$status"
}
trap cleanup EXIT
[[ "$(docker context show)" == default && -z "${DOCKER_HOST:-}" ]] || { echo "Unexpected Docker context"; exit 1; }
[[ -z "$(docker ps -aq --filter "label=com.docker.compose.project=$project")" && -z "$(docker volume ls -q --filter "label=com.docker.compose.project=$project")" ]] || { echo "Refuse existing project"; exit 1; }
# Resolve immutable digests on this disposable runner. Record versions, not credentials.
for image in node:22-bookworm postgres:16 nginx:stable; do docker pull "$image" >/dev/null; done
node_image="$(docker image inspect node:22-bookworm --format '{{index .RepoDigests 0}}')"
postgres_image="$(docker image inspect postgres:16 --format '{{index .RepoDigests 0}}')"
nginx_image="$(docker image inspect nginx:stable --format '{{index .RepoDigests 0}}')"
sha="$(git rev-parse HEAD)"
app="local/oylik-preview:$sha"
printf '%s\n' "$node_image" "$postgres_image" "$nginx_image" > "$root/i2-evidence/BASE-IMAGES.txt"
docker build -f "$root/Dockerfile.preview" --build-arg "NODE_IMAGE=$node_image" -t "$app" "$root"
docker image inspect "$app" --format '{{.Id}}' > "$root/i2-evidence/APP-IMAGE.txt"
echo "PASS container build from exact source"
mkdir -p "$work/db" "$work/web" "$work/trust" "$work/backups"
openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj '/CN=Disposable OYLIK CI Root' -addext 'basicConstraints=critical,CA:TRUE' -addext 'keyUsage=critical,keyCertSign,cRLSign' -keyout "$work/ca.key" -out "$work/ca.crt" >/dev/null 2>&1
cert() {
  local folder="$1" name="$2"
  openssl req -newkey rsa:2048 -nodes -subj "/CN=$name" -keyout "$folder/privkey.pem" -out "$folder/request.csr" >/dev/null 2>&1
  printf 'subjectAltName=DNS:%s\nbasicConstraints=critical,CA:FALSE\nextendedKeyUsage=serverAuth\nkeyUsage=critical,digitalSignature,keyEncipherment\n' "$name" > "$folder/extensions"
  openssl x509 -req -in "$folder/request.csr" -CA "$work/ca.crt" -CAkey "$work/ca.key" -CAcreateserial -days 2 -extfile "$folder/extensions" -out "$folder/fullchain.pem" >/dev/null 2>&1
  chmod 600 "$folder/privkey.pem"; chmod 644 "$folder/fullchain.pem"
}
cert "$work/db" db-preview.example.org
cert "$work/web" device-test.example.org
chmod 755 "$work/db" "$work/web"
pg_uid="$(docker run --rm --entrypoint id "$postgres_image" -u postgres)"
pg_gid="$(docker run --rm --entrypoint id "$postgres_image" -g postgres)"
sudo chown "$pg_uid:$pg_gid" "$work/db/privkey.pem"
# Extend trust only in a disposable CI derivative, never in the deployable image.
cp "$work/ca.crt" "$work/trust/ci-root.crt"
chmod 644 "$work/trust/ci-root.crt"
cat > "$work/trust/Dockerfile" <<EOF
FROM $app
USER root
COPY ci-root.crt /usr/local/share/ca-certificates/oylik-ci-root.crt
RUN update-ca-certificates
ENV NODE_EXTRA_CA_CERTS=/usr/local/share/ca-certificates/oylik-ci-root.crt
USER node
EOF
docker build -t "$app-ci-tls" "$work/trust"
secret="$(openssl rand -hex 32)"; invite="$(openssl rand -hex 32)"; proxy_token="$(openssl rand -hex 32)"
bootstrap="$(openssl rand -hex 24)"; runtime="$(openssl rand -hex 24)"
printf '%s' "$bootstrap" > "$work/bootstrap-password"
printf '%s' "$invite" > "$work/invite"
cat > .env.device-compose <<EOF
POSTGRES_IMAGE=$postgres_image
NGINX_IMAGE=$nginx_image
APP_IMAGE=$app
PREVIEW_HOST=device-test.example.org
DEVICE_PROXY_TOKEN=$proxy_token
DB_TLS_HOST=db-preview.example.org
DB_TLS_DIR=$work/db
WEB_TLS_DIR=$work/web
DB_BOOTSTRAP_PASSWORD_FILE=$work/bootstrap-password
EOF
# Compose override affects only CI. Never expose a test service beyond loopback.
cat > "$work/override.yml" <<EOF
services:
  app:
    image: $app-ci-tls
  bootstrap:
    image: $app-ci-tls
  proxy:
    ports: !override ["127.0.0.1:80:80","127.0.0.1:443:443"]
EOF
until_utc="$(date -u -d '+2 hours' +%Y-%m-%dT%H:%M:%SZ)"
for kind in app bootstrap; do
  if [[ "$kind" == app ]]; then db_user=oylik_app; db_password="$runtime"; else db_user=oylik_bootstrap; db_password="$bootstrap"; fi
  cat > ".env.device-$kind" <<EOF
OYLIK_RUNTIME_MODE=device-test
OYLIK_PREVIEW_ENABLED=0
OYLIK_DEVICE_TEST_ENABLED=1
OYLIK_DEVICE_TEST_ORIGIN=https://device-test.example.org
OYLIK_DEVICE_TEST_UNTIL=$until_utc
BETTER_AUTH_URL=https://device-test.example.org
BETTER_AUTH_SECRET=$secret
OYLIK_PREVIEW_INVITE=$invite
OYLIK_DEVICE_PROXY_TOKEN=$proxy_token
DATABASE_URL=postgresql://$db_user:$db_password@db-preview.example.org:5432/oylik_device_test?sslmode=require&sslaccept=strict
NEXT_TELEMETRY_DISABLED=1
EOF
done
"${compose[@]}" --profile operator config --quiet
"${compose[@]}" up -d --wait db
"${compose[@]}" run --rm bootstrap
# Only synthetic role credentials; never echo them to logs.
printf "CREATE ROLE oylik_app LOGIN PASSWORD '%s' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;\n" "$runtime" | "${compose[@]}" exec -T db psql -X -q -v ON_ERROR_STOP=1 -U oylik_bootstrap -d oylik_device_test
"${compose[@]}" exec -T db psql -X -q -v ON_ERROR_STOP=1 -U oylik_bootstrap -d oylik_device_test < device-runtime-grants.sql
test "$("${compose[@]}" exec -T db psql -X -At -U oylik_bootstrap -d oylik_device_test -c "SELECT NOT has_schema_privilege('oylik_app','public','CREATE') AND NOT has_database_privilege('oylik_app','oylik_device_test','CREATE') AND NOT rolsuper FROM pg_roles WHERE rolname='oylik_app'")" = t
"${compose[@]}" up -d --wait app proxy
# Verified certificate and redirect; no insecure curl flags or trust bypass.
test "$(curl --noproxy '*' -sS -o /dev/null -w '%{http_code}' --resolve device-test.example.org:80:127.0.0.1 http://device-test.example.org/api/health)" = 308
for attempt in $(seq 1 30); do if curl --noproxy '*' -fsS --cacert "$work/ca.crt" --resolve device-test.example.org:443:127.0.0.1 https://device-test.example.org/api/health >/dev/null; then break; fi; sleep 2; done
curl --noproxy '*' -fsS --cacert "$work/ca.crt" --resolve device-test.example.org:443:127.0.0.1 https://device-test.example.org/api/health >/dev/null
if curl --noproxy '*' -fsS --resolve device-test.example.org:443:127.0.0.1 https://device-test.example.org/api/health >/dev/null 2>&1; then echo "Unexpected trust of CI CA"; exit 1; fi
OYLIK_CI_CA="$work/ca.crt" OYLIK_CI_INVITE="$work/invite" node "$root/scripts/ci-device-https-smoke.mjs"
# Backup using the real script, then restore in a separate isolated container.
bash backup-device-test.sh "$work/backups"
mapfile -t dumps < <(find "$work/backups" -maxdepth 1 -type f -name '*.dump')
test "${#dumps[@]}" = 1
dump="${dumps[0]}"
sha256sum -c "$dump.sha256"
printf '%s\n' "$(sha256sum "$dump" | cut -d' ' -f1)" > "$root/i2-evidence/BACKUP-SHA256.txt"
docker run -d --name "$restore" --network none -e POSTGRES_USER=oylik_bootstrap -e POSTGRES_DB=oylik_device_test -e POSTGRES_HOST_AUTH_METHOD=trust "$postgres_image" >/dev/null
for attempt in $(seq 1 60); do if docker exec "$restore" pg_isready -h 127.0.0.1 -U oylik_bootstrap -d oylik_device_test >/dev/null 2>&1; then break; fi; sleep 2; done
docker exec "$restore" pg_isready -h 127.0.0.1 -U oylik_bootstrap -d oylik_device_test
docker exec -i "$restore" pg_restore --exit-on-error --no-owner --no-privileges -U oylik_bootstrap -d oylik_device_test < "$dump"
sql='SELECT json_build_object('\''users'\'',(SELECT count(*) FROM "User"),'\''workspaces'\'',(SELECT count(*) FROM "Workspace"),'\''entries'\'',(SELECT count(*) FROM "LedgerEntry"),'\''sum'\'',(SELECT coalesce(sum(amount),0) FROM "LedgerEntry"),'\''receipts'\'',(SELECT count(*) FROM "LegacyFinanceReceipt"),'\''consents'\'',(SELECT count(*) FROM "PreviewAcceptance"),'\''constraints'\'',(SELECT count(*) FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace WHERE n.nspname='\''public'\'' AND c.convalidated),'\''triggers'\'',(SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal AND tgenabled IN ('\''O'\'','\''A'\'')));'
before="$("${compose[@]}" exec -T db psql -X -At -v ON_ERROR_STOP=1 -U oylik_bootstrap -d oylik_device_test -c "$sql")"
after="$(docker exec "$restore" psql -X -At -v ON_ERROR_STOP=1 -U oylik_bootstrap -d oylik_device_test -c "$sql")"
test "$before" = "$after"
printf '%s\n' "$after" > "$root/i2-evidence/RESTORE-COUNTS.json"
echo "PASS separate-container backup restore; counts, receipt and invariant catalog counts match"
