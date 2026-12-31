#!/bin/bash
# On the VPS: /home/ubuntu/mail/pack.sh <out.tar.gz>
# A fresh backup of Stalwart's store plus everything a new server needs to run
# it: settings, passwords, the DKIM key. Called every night by ../db-backups
# (target "stalwart-mail"), which encrypts it and takes it off this server.
set -euo pipefail
OUT=${1:?where to write}
cd /home/ubuntu/mail
umask 077
newest() { ls -1d backups/backup-* 2>/dev/null | sort | tail -1; }
before=$(newest || true)
./cli.sh create Task/StoreMaintenance --field maintenanceType=backup </dev/null >/dev/null
for _ in $(seq 60); do
  now=$(newest || true)
  [ -n "$now" ] && [ "$now" != "$before" ] && [ -s "$now/manifest.json" ] && break
  now=; sleep 1
done
[ -n "$now" ] || { echo "Stalwart made no new backup in a minute" >&2; exit 1; }
# The certificate is left out: certbot issues a new one on a new server.
sudo -n tar -czf - "$now" etc .env .cli.env .site.env dkim-s1.pem docker-compose.yml \
  cli.sh pack.sh renew-hook.sh backup-prune.cron > "$OUT"
