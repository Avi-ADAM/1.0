#!/usr/bin/env bash
# Makes our own tables and the role that writes, on the server:
#   bash data-writer.sh            (in ~/api, beside own-tables.sql, data-writer.sql and .env)
# Writes DATA_WRITE_URL to .env. By itself it turns nothing on: AUTH_ENGINE and
# DATA_WRITES do (docs/inprogress/PLAN_OWN_DATA_LAYER.md). Run it again after a release
# that changes own-tables.sql.
set -euo pipefail
umask 077   # .env and its copy hold secrets
cd "$(dirname "$0")"
DB="${DB:-tov}"; PG="${PG:-mastra-postgres}"; PGUSER_ADMIN="${PGUSER_ADMIN:-mastra_user}"
[ -f .env ] || { echo "no .env here"; exit 1; }
pass="$(openssl rand -hex 24)"
cat own-tables.sql data-writer.sql | docker exec -i "$PG" psql -q -v ON_ERROR_STOP=1 -v pass="'$pass'" -U "$PGUSER_ADMIN" -d "$DB"
cp -p .env ".env.before-data-writer"
grep -v '^DATA_WRITE_URL=' ".env.before-data-writer" > .env.new || true
[ -z "$(tail -c1 .env.new)" ] || echo >> .env.new
echo "DATA_WRITE_URL=postgresql://data_writer:${pass}@postgres:5432/${DB}" >> .env.new
cat .env.new > .env && rm .env.new
echo "data_writer is ready on ${DB}; DATA_WRITE_URL written to .env"
