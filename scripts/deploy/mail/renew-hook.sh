#!/bin/bash
# /etc/letsencrypt/renewal-hooks/deploy/stalwart.sh on the VPS.
# Stalwart does not notice a renewed certificate file by itself: copy it to
# where its user can read it, and tell it to load it again.
[ "$(basename "$RENEWED_LINEAGE")" = mail.1lev1.com ] || exit 0
T=/home/ubuntu/mail/tls
install -o 2000 -g 2000 -m 444 "$RENEWED_LINEAGE/fullchain.pem" "$T/fullchain.pem" &&
install -o 2000 -g 2000 -m 400 "$RENEWED_LINEAGE/privkey.pem" "$T/privkey.pem" &&
docker kill -s HUP stalwart >/dev/null
