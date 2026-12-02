#!/usr/bin/env bash
# Disposable local synthetic backend + explicitly selected authorized USB phone.
# Does not install/uninstall applications, contact Hetzner, or deploy to Render.
set -Eeuo pipefail
umask 077
source_sha=04c07b675afe6754773e7fc425b05037b95851af
die(){ printf 'FAIL: %s\n' "$1" >&2; exit 1; }
[[ "$#" == 3 ]] || die 'Usage: bash scripts/i7-local-phone.sh ANDROID_USB_SERIAL REVIEWED_COMMIT APK_SHA256'
serial="$1"; reviewed="$2"; apk_sha="$3"
[[ "$reviewed" =~ ^[a-f0-9]{40}$ && "$apk_sha" =~ ^[a-f0-9]{64}$ ]] || die 'Use reviewed CI source and APK SHA256'
[[ "$serial" =~ ^[A-Za-z0-9_-]+$ && "$serial" != emulator-* ]] || die 'Select a physical USB device, not a network or emulator device'
for cmd in git node npm docker adb curl; do command -v "$cmd" >/dev/null || die "Missing tool: $cmd"; done
node -e 'if(process.versions.node.split(".")[0]!=="22")process.exit(1)' || die 'Node.js 22 required'
cd "$(git rev-parse --show-toplevel)"
git merge-base --is-ancestor "$source_sha" HEAD || die 'Unexpected source lineage'
[[ "$(git rev-parse HEAD)" == "$reviewed" ]] || die 'Checkout must match reviewed APK artifact commit'
[[ -z "$(git status --porcelain)" ]] || die 'Use a clean dedicated checkout'
for f in .env .env.local .env.production .env.production.local .env.development .env.development.local .env.test .env.test.local; do
  [[ ! -e "$f" && ! -L "$f" ]] || die 'Do not use an existing environment file'
done
[[ -z "$(printenv DOCKER_HOST || true)" && -z "$(printenv DOCKER_CONTEXT || true)" ]] || die 'Unset Docker host/context overrides; use local Docker only'
docker_endpoint="$(docker context inspect --format '{{.Endpoints.docker.Host}}')"
case "$docker_endpoint" in unix://*|npipe://*) ;; *) die 'Local Docker endpoint required';; esac
[[ -z "$(printenv ADB_SERVER_SOCKET || true)" && -z "$(printenv ANDROID_ADB_SERVER_ADDRESS || true)" ]] || die 'Local ADB server required'
[[ "$(adb -s "$serial" get-state)" == device ]] || die 'Connect and authorize the USB phone'
api="$(adb -s "$serial" shell getprop ro.build.version.sdk | tr -d '\r')"
[[ "$api" =~ ^[0-9]+$ && "$api" -ge 30 ]] || die 'Android API 30 or newer required'
apk_path="$(adb -s "$serial" shell pm path uz.oylikplus.connectedtest | tr -d '\r')"
[[ "$apk_path" =~ ^package:/data/app/[^[:space:]]+/base\.apk$ ]] || die 'Install verified Fintak 0.4 local test APK first'
installed_sha="$(MSYS_NO_PATHCONV=1 adb -s "$serial" shell sha256sum "${apk_path#package:}" | tr -d '\r' | cut -d' ' -f1)"
[[ "$installed_sha" == "$apk_sha" ]] || die 'Installed APK does not match reviewed CI artifact digest'
node -e 'const s=require("node:net").createServer();s.on("error",()=>process.exit(1));s.listen(3000,"127.0.0.1",()=>s.close());' || die 'Port 3000 already occupied; do not stop unrelated services'
db="fintak-i7-$(node -p 'require("node:crypto").randomBytes(8).toString("hex")')"
db_started=0; bridge_started=0; server_pid=""
cleanup(){
  if [[ "$bridge_started" == 1 ]]; then adb -s "$serial" reverse --remove tcp:3000 >/dev/null 2>&1 || true; fi
  if [[ -n "$server_pid" ]]; then kill "$server_pid" 2>/dev/null || true; wait "$server_pid" 2>/dev/null || true; fi
  if [[ "$db_started" == 1 ]]; then docker rm -f "$db" >/dev/null 2>&1 || true; fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
export POSTGRES_PASSWORD="$(node -p 'require("node:crypto").randomBytes(32).toString("hex")')"
docker run --rm -d --name "$db" --label oylik.scope=disposable-phone-test \
  -e POSTGRES_USER=oylik_test -e POSTGRES_DB=oylik_test -e POSTGRES_PASSWORD \
  -p 127.0.0.1::5432 postgres:16 >/dev/null
db_started=1
ready=0
for ((i=0;i<60;i++)); do
  if docker exec "$db" pg_isready -U oylik_test -d oylik_test >/dev/null 2>&1; then ready=1; break; fi
  sleep 2
done
[[ "$ready" == 1 ]] || die 'Disposable database did not start'
binding="$(docker port "$db" 5432/tcp)"
[[ "$binding" =~ ^127\.0\.0\.1:[0-9]+$ ]] || die 'Database is not bound exclusively to loopback'
port="$(printf '%s' "$binding" | cut -d: -f2)"
export DATABASE_URL="postgresql://oylik_test:$POSTGRES_PASSWORD@127.0.0.1:$port/oylik_test"
unset POSTGRES_PASSWORD RENDER RENDER_EXTERNAL_URL OYLIK_TEST_READ_ONLY OYLIK_MOBILE_PROTOCOL_TEST OYLIK_PREVIEW_ENABLED OYLIK_DEVICE_TEST_ENABLED
export OYLIK_RUNTIME_MODE=test BETTER_AUTH_URL=http://127.0.0.1:3000 NEXT_TELEMETRY_DISABLED=1
export BETTER_AUTH_SECRET="$(node -p 'require("node:crypto").randomBytes(32).toString("hex")')"
npm ci --no-audit --no-fund
npm run build
npm run db:push
npx --no-install prisma db execute --schema prisma/schema.prisma --file infra/ledger-invariants.sql
npx --no-install prisma db execute --schema prisma/schema.prisma --file infra/payment-invariants.sql
node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3000 &
server_pid=$!
ready=0
for ((i=0;i<60;i++)); do
  kill -0 "$server_pid" 2>/dev/null || die 'Backend exited'
  if curl -fsS http://127.0.0.1:3000/api/health | node -e 'let s="";process.stdin.on("data",c=>s+=c);process.stdin.on("end",()=>{try{if(JSON.parse(s).status!=="ok")process.exit(1)}catch{process.exit(1)}})' ; then ready=1; break; fi
  sleep 2
done
[[ "$ready" == 1 ]] || die 'Backend health check failed'
node scripts/i7-demo-accounts.mjs --show-credentials
adb -s "$serial" reverse --no-rebind tcp:3000 tcp:3000
bridge_started=1
printf '%s\n' 'PASS: local backend healthy; USB reverse configured. Open installed Fintak 0.4 test APK. Web: http://127.0.0.1:3000/website and /login.' 'Four generated synthetic accounts shown above. Do not share passwords or use real data. Keep USB attached. Ctrl+C stops the test and discards its database.'
wait "$server_pid"
