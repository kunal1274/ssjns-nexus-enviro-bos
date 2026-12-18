#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ $# -ne 2 ]]; then echo 'Usage: bash scripts/restore-db.sh backups/trusted.dump enviro_recovery_example' >&2; exit 2; fi
file="$1"; target="$2"
[[ -f "$file" && -s "$file" && "$file" == *.dump ]] || { echo 'Nonempty trusted .dump required' >&2; exit 2; }
[[ "$target" =~ ^enviro_recovery_[a-z0-9_]{1,38}$ ]] || { echo 'New enviro_recovery_* name required; live DB prohibited' >&2; exit 2; }
echo "Restore a TRUSTED native dump into NEW database $target. The live enviro DB is not modified."
read -r -p "Type $target to confirm: " confirm
[[ "$confirm" == "$target" ]] || exit 2
remote="/tmp/nexus-restore-$(date -u +%Y%m%dT%H%M%SZ)-$$.dump"
trap 'docker compose exec -T db rm -f "$remote" >/dev/null 2>&1 || true' EXIT
docker compose cp "$file" "db:$remote"
docker compose exec -T db pg_restore --list "$remote" >/dev/null
# createdb fails closed if target already exists. No --clean, no DROP DATABASE.
docker compose exec -T db createdb -U enviro "$target"
docker compose exec -T db pg_restore -U enviro -d "$target" --single-transaction --exit-on-error --no-owner --no-acl "$remote"
docker compose exec -T db psql -U enviro -d "$target" -v ON_ERROR_STOP=1 -c 'SELECT current_database(); SELECT count(*) AS tenants FROM "Tenant";'
echo "Restored $target. Verify migrated schema, counts and customer acceptance before any separate cutover."
