#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
umask 077
test "$#" = 1 || { echo "Usage: bash backup.sh /absolute/private/backup-directory" >&2; exit 1; }
case "$1" in /*) ;; *) exit 1;; esac
mkdir -p "$1"
target="$1/oylik_staging-$(date -u +%Y%m%dT%H%M%SZ).dump"
tmp=$(mktemp "$1/.oylik-backup.XXXXXX")
trap 'rm -f -- "$tmp"' EXIT
compose=(docker compose --env-file .env.preview-compose -f compose.yml)
"${compose[@]}" exec -T db pg_dump -U oylik_bootstrap -d oylik_staging --format=custom --no-owner --no-privileges > "$tmp"
test -s "$tmp"
"${compose[@]}" exec -T db pg_restore --list < "$tmp" > /dev/null
mv -- "$tmp" "$target"
sha256sum "$target" > "$target.sha256"
echo "Backup archive verified for readability: $target"
