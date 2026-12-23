#!/usr/bin/env bash
# Opens the read-only door our own data engine uses in shadow mode, on the server:
#   bash data-reader.sh            (in ~/api, beside data-reader.sql and .env)
# Creates the `data_reader` role with a fresh password and writes DATA_DB_URL to
# .env. Shadow mode starts with the next deploy (or container restart).
# To stop it: DATA_ENGINE=off in .env, or remove DATA_DB_URL.
set -euo pipefail
umask 077   # .env and its copy hold secrets
cd "$(dirname "$0")"
DB="${DB:-tov}"; PG="${PG:-mastra-postgres}"; PGUSER_ADMIN="${PGUSER_ADMIN:-mastra_user}"
[ -f .env ] || { echo "no .env here"; exit 1; }
pass="$(openssl rand -hex 24)"
docker exec -i "$PG" psql -q -v ON_ERROR_STOP=1 -v pass="'$pass'" -U "$PGUSER_ADMIN" -d "$DB" < data-reader.sql
cp -p .env ".env.before-data-reader"
grep -v '^DATA_DB_URL=' ".env.before-data-reader" > .env.new || true
[ -z "$(tail -c1 .env.new)" ] || echo >> .env.new
echo "DATA_DB_URL=postgresql://data_reader:${pass}@postgres:5432/${DB}" >> .env.new
cat .env.new > .env && rm .env.new
echo "data_reader is ready on ${DB}; DATA_DB_URL written to .env"
