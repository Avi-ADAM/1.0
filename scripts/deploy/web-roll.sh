#!/usr/bin/env bash
# web-roll.sh [image-tag]
#
# Rolling replacement of the page replicas, sveltekit-web-1 and -2
# (docs/inprogress/PLAN_VPS_ONLY.md V3). They are the standby for the day
# Vercel stops serving www.1lev1.com: nginx's `web_pool` upstream (1.0b
# default.conf.template) balances the two, so recreating one at a time never
# leaves the pool empty.
#
#   bash web-roll.sh            roll onto the tag the live API runs
#   bash web-roll.sh <tag>      roll onto that tag
#   bash web-roll.sh --off      stop and remove both, delete .web.on
#
# api-switch.sh calls it after every API deploy when .web.on exists, so the
# pages always run the exact build the API runs. Turning the standby on the
# first time is `touch .web.on && bash web-roll.sh`.
#
# A replica is skipped only when it already runs this tag AND was created from
# the current .env and docker-compose.api.yml. Compose reads env_file only when
# it creates a container, so a changed .env (a new secret, a new flag) reaches
# the pages only through a recreate — on the same tag too. The hash a replica
# was created from is kept in .web-<n>.cfg; a replica with no such file (or
# one from an older run) is recreated once.
#
# A replica that does not turn healthy is removed and the roll stops there:
# the other one (if it was up) keeps serving the old build. Exit 1.

set -euo pipefail
cd "$(dirname "$0")"

DC=(docker compose -f docker-compose.api.yml --profile web)
HEALTH_WAIT=120
RESOLVER_WAIT=12    # nginx: resolver 127.0.0.11 valid=10s

cfg_hash() { cat .env docker-compose.api.yml | sha256sum | cut -d' ' -f1; }

running() { [ "$(docker inspect -f '{{.State.Running}}' "$1" 2>/dev/null)" = "true" ]; }

if [ "${1:-}" = "--off" ]; then
    "${DC[@]}" rm -sf sveltekit-web-1 sveltekit-web-2 || true
    rm -f .web.on .web-1.cfg .web-2.cfg
    echo "page replicas stopped and removed; .web.on deleted"
    exit 0
fi

TAG="${1:-}"
if [ -z "$TAG" ]; then
    for c in sveltekit-api-a sveltekit-api-b sveltekit-api; do
        if running "$c"; then
            TAG=$(docker inspect -f '{{.Config.Image}}' "$c" | sed 's/.*://')
            break
        fi
    done
fi
[ -n "$TAG" ] || { echo "ERROR: no tag given and no running API to copy it from"; exit 1; }

export WEB_TAG="$TAG"
CFG=$(cfg_hash)
IMAGE="ghcr.io/avi-adam/1lev1-sveltekit-api:$TAG"
docker image inspect "$IMAGE" >/dev/null 2>&1 || docker pull "$IMAGE"
echo "rolling page replicas onto $IMAGE"

for n in 1 2; do
    c="sveltekit-web-$n"
    current=$(docker inspect -f '{{.Config.Image}}' "$c" 2>/dev/null || true)
    if [ "$current" = "$IMAGE" ] && running "$c" \
       && [ "$(docker inspect -f '{{.State.Health.Status}}' "$c")" = "healthy" ] \
       && [ "$(cat ".web-$n.cfg" 2>/dev/null)" = "$CFG" ]; then
        echo "$c already healthy on this tag and config"
        continue
    fi
    rm -f ".web-$n.cfg"

    "${DC[@]}" up -d --no-deps --force-recreate "$c"

    deadline=$(( $(date +%s) + HEALTH_WAIT ))
    status=starting
    while [ "$(date +%s)" -lt "$deadline" ]; do
        status=$(docker inspect -f '{{.State.Health.Status}}' "$c" 2>/dev/null || echo missing)
        [ "$status" = "healthy" ] && break
        if [ "$status" = "unhealthy" ] || [ "$status" = "missing" ]; then break; fi
        sleep 2
    done
    if [ "$status" != "healthy" ]; then
        echo "ERROR: $c is '$status' after ${HEALTH_WAIT}s — recent logs:"
        docker logs --tail 60 "$c" 2>&1 || true
        docker rm -f "$c" >/dev/null 2>&1 || true
        echo "removed $c; the roll stopped here."
        exit 1
    fi
    echo "$c is healthy"
    echo "$CFG" > ".web-$n.cfg"
    # Before touching the other replica, let nginx's resolver see this one's
    # new address — otherwise for a few seconds the pool holds two stale IPs.
    [ "$n" = 1 ] && sleep "$RESOLVER_WAIT"
done

# A page through the pool, the way nginx will serve it. Plain HTTP on the
# internal network: the TLS block only exists once the certificate does.
code=$(docker exec sveltekit-web-1 node -e "fetch('http://sveltekit-web-2:3000/hascama',{redirect:'manual'}).then(r=>{console.log(r.status)}).catch(()=>console.log(0))")
echo "  GET /hascama on sveltekit-web-2 -> $code"
case "$code" in
    2*|3*) ;;
    *) echo "ERROR: a page did not render"; exit 1 ;;
esac

# The SSR hop that replaces Vercel -> api.1lev1.com: web -> sveltekit-api.
docker exec sveltekit-web-1 node -e "fetch('http://sveltekit-api:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" \
    || { echo "ERROR: the page replicas cannot reach http://sveltekit-api:3000"; exit 1; }
echo "page replicas on $TAG, reaching the API"
