#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
mkdir -p backups
file="nexus-enviro-$(date -u +%Y%m%dT%H%M%SZ)-$$.dump"
remote="/tmp/$file"
trap 'docker compose exec -T db rm -f "$remote" >/dev/null 2>&1 || true' EXIT
docker compose exec -T db pg_dump -U enviro -d enviro -Fc -f "$remote"
docker compose exec -T db pg_restore --list "$remote" >/dev/null
docker compose cp "db:$remote" "backups/$file"
test -s "backups/$file"
chmod 600 "backups/$file"
printf 'Native PostgreSQL archive: backups/%s\nKeep encrypted/offsite copies; restore-test separately.\n' "$file"
