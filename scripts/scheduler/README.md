# 1lev1 scheduler

The clock the platform runs on. Two jobs here decide things on their own, and
until this existed both ran only when somebody remembered to call them:

| job | endpoint | default schedule | what it does |
|---|---|---|---|
| `timegrama` | `GET /api/timegrama` | every 10 minutes | matures every deadline that has arrived — "silence is consent" only happens if something looks at the clock |
| `monthi` | `GET /api/monthi` | once a calendar month, from the 1st at 03:00 | files each month's hours from the timers and resets the counter; opens recurring resource and standing-order cycles |
| `maagad` | `GET /api/cron/maagad` | every hour | clusters open wishes into demand pools, expires stale offers, re-prices live departures and lets lapsed price consents go |
| `translate-backfill` | `GET /api/cron/translate-backfill` | daily at 05:00 | fills the UGC translation cache out of a free quota, so a guest reads a translated page on their **first** load |
| `shifts` | `GET /api/cron/shifts` | every hour | materializes shifts, opens declaration cycles, publishes drafts, closes rosters — answers `skipped` while `SHIFTS=off` |
| `promotions` | `GET /api/cron/promotions` | every 15 minutes | starts scheduled promotions, ends them on time or cap, lifts a 24h pause |
| `availability` | `GET /api/cron/availability` | every 5 minutes | switches off meeting availability past its `availableUntil` (1h by default, up to 20h) and tells the member |
| `timers` | `GET /api/cron/timers` | every 5 minutes | a timer running 8 hours in a row: asks its member "still working?"; with no answer the `timegrama` stops it 2 hours later. Off: `FORGOTTEN_TIMERS=off`. Needs `CRON_SECRET` (fails closed) |
| `events` | `GET /api/cron/events` | every 5 minutes | rikma events: reminders (tomorrow, in an hour, we've started), thanks / you-missed-it after (marks no-shows), moved and cancelled dates, waiting list → seat, new date → who asked. Needs `CRON_SECRET` (fails closed) |
| `orders` | `GET /api/cron/orders` | every hour | cancels arranged-payment orders still `pendingPayment` past their `expiresAt` |
| `signup-nudge` | `GET /api/cron/signup-nudge` | every hour | one thank-you mail, with a signed link to continue, to whoever signed on the way into the site and stopped before an account. Reports only until `SIGNUP_NUDGE_SEND=true`. Needs `CRON_SECRET` (fails closed) |
| `assistant-cleanup` | `GET /api/cron/assistant-cleanup` | daily at 06:00 | deletes agent-prepared signups nobody claimed within 14 days |
| `reports` | `GET /api/cron/reports` | every 30 minutes | adds the server's log lines to new error reports and deletes what was attached to reports after 90 days; for content reports, hides what was not answered in time and brings back what was not decided on (PLAN_REPORTS). Needs `CRON_SECRET` (fails closed) |
| `opportunity-precision` | `GET /api/cron/opportunity-precision` | weekly, Monday from 08:00 | precision of the opportunity fit from members' "fits / doesn't fit" (PLAN_DISCOVERY_NETWORK §5.3). Counts only, writes nothing. Needs `CRON_SECRET` (fails closed) |
| `discovery-queue` | `GET /api/cron/discovery-queue` | every 6 hours | sends member invitations that waited for the recipient's weekly cap, after checking again that the recipient is open, the sender still in the rikma and the items still open; expires the rest (PLAN_DISCOVERY_NETWORK stage 4b). Needs `CRON_SECRET` (fails closed) |
| `growth-active` | `GET /api/cron/growth-active` | daily at 07:00 | Growth Agent: records each recruited rikma's totals, `joined` → `activeProvider` when it is active (PLAN_GROWTH_AGENT §10.4) |

Every job is safe to run more often than needed: `timegrama` skips clocks that
have not arrived, `monthi` writes only what actually changed, `maagad` refuses
to open a cycle that already exists, and `translate-backfill` skips every string
already in the cache before it consults its quota. The schedules therefore err
toward running rather than missing.

**`monthi` catches up.** Its window is "the 1st onwards", not "the 1st". A box
that was down on the 1st runs the moment it comes back on the 2nd — the miss
that used to cost a whole month of somebody's ledger.

## Two ways to run it — pick by what the box has

**Docker (what the 1lev1 VPS uses).** `docker-compose.api.yml` declares a
`scheduler` service beside the API, and `deploy-api.ps1` uploads `scheduler.mjs`
next to the compose file. Nothing to install: it arrives with the deploy.

```bash
cd /home/ubuntu/api
docker compose -f docker-compose.api.yml run --rm scheduler node /app/scheduler.mjs --status
docker compose -f docker-compose.api.yml run --rm scheduler node /app/scheduler.mjs --once --dry
docker compose -f docker-compose.api.yml up -d scheduler
# is the loop alive and is every job on time? (exit 1 if not) — deploy-api.ps1
# runs this after every API deploy via scripts/deploy/api-switch.sh
docker exec 1lev1-scheduler node /app/scheduler.mjs --check
docker logs -f 1lev1-scheduler
```

It reaches the API on the internal network (`http://sveltekit-api:3000`), takes
its secrets from the compose `env_file`, and keeps its state in the
`scheduler-state` volume. Changing a schedule is a re-upload of `scheduler.mjs`
and `docker compose restart scheduler` — there is no image to rebuild.

**systemd**, for a box that has Node 18+ on the host and no docker — below.

> ### The container's timezone is not a detail
>
> Every month boundary in the app is computed in **local time**, on purpose, so
> a member's month is the month they live in. A container with no `TZ` runs in
> UTC, and then every boundary sits three hours early: work logged late on the
> 1st is filed to the previous month, and a recurring cycle opened at 00:00
> Israel time reads as the *previous* month — so `hasOpenCycleFor` misses it and
> the monthly close opens a **second** cycle for a month that already has one.
> `docker-compose.api.yml` sets `TZ` on both the API and the scheduler. Change
> it in one place, for both.

## Install on a fresh server (systemd)

Ubuntu 20.04 / 22.04, Node 18+ (`node --version`; install with
`curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt install -y nodejs`).

```bash
sudo mkdir -p /opt/1lev1-scheduler
sudo cp scheduler.mjs /opt/1lev1-scheduler/
sudo cp README.md     /opt/1lev1-scheduler/
sudo cp 1lev1-scheduler.service /etc/systemd/system/

# Point SCHEDULER_ENV_FILE at the API's own .env and set TZ:
sudo systemctl edit --full 1lev1-scheduler   # or edit the unit directly

sudo systemctl daemon-reload
sudo systemctl enable --now 1lev1-scheduler
```

Check it:

```bash
sudo systemctl status 1lev1-scheduler
journalctl -u 1lev1-scheduler -f
```

## Before enabling it — prove it works, change nothing

```bash
cd /opt/1lev1-scheduler
node scheduler.mjs --status          # config, last runs, what is due
node scheduler.mjs --once --dry      # runs what is due; monthi in dry mode
node scheduler.mjs --run monthi --dry
```

`--dry` is dry for every job. `monthi` and `translate-backfill` run against
`?dry=1`; `timegrama`, `maagad`, `shifts`, `assistant-cleanup`, `timers`, `reports` and `growth-active` have no preview mode, so they are logged and
**not called** rather than quietly matured for real. And a dry run never marks a month closed, so previewing
the close cannot make the real one skip itself.

## Configuration

Environment variables win over the `.env` file; the `.env` file is found at
`SCHEDULER_ENV_FILE`, else `./.env`, else next to the script, else the repo root.

| variable | default | meaning |
|---|---|---|
| `SCHEDULER_BASE_URL` | `http://127.0.0.1:3000` | where the API answers — loopback, the same port Nginx proxies to |
| `SCHEDULER_ENV_FILE` | first `.env` found | where the secrets come from |
| `SCHEDULER_STATE_FILE` | next to the script | what ran and when |
| `SCHEDULER_TICK_SECONDS` | `60` | how often the loop looks at the clock |
| `SCHEDULER_DISABLE` | — | comma-separated job names to leave alone |
| `SCHEDULER_TIMEGRAMA_MINUTES` | `10` | maturation-clock interval |
| `SCHEDULER_MONTHI_DAY` / `_HOUR` | `1` / `3` | earliest the monthly close may run |
| `SCHEDULER_MAAGAD_MINUTES` | `60` | demand-pool batch interval |
| `SCHEDULER_BACKFILL_HOUR` | `5` | earliest the translation backfill may run |
| `SCHEDULER_BACKFILL_TIMEOUT_SECONDS` | `900` | it walks a corpus page and may wait on a rate-limited model |
| `SCHEDULER_SHIFTS_MINUTES` | `60` | shift-engine interval |
| `SCHEDULER_PROMOTIONS_MINUTES` | `15` | promotion-clock interval |
| `SCHEDULER_AVAILABILITY_MINUTES` | `5` | availability auto-off interval |
| `SCHEDULER_TIMERS_MINUTES` | `5` | forgotten-timer check interval |
| `SCHEDULER_EVENTS_MINUTES` | `5` | events reminder clock interval |
| `SCHEDULER_ORDERS_MINUTES` | `60` | order-expiry interval |
| `SCHEDULER_ASSISTANT_CLEANUP_HOUR` | `6` | earliest the signup cleanup may run |
| `SCHEDULER_FAILURE_BACKOFF_MINUTES` | `15` | how long a failed job waits before it is tried again |
| `SCHEDULER_ALERT_AFTER_FAILURES` | `3` | consecutive failures before a Telegram alert |
| `ADMINMONTHER` | — | **required by `monthi`** — sent as `x-monthi-key` |
| `CRON_SECRET` | — | sent to every `/api/cron/*` job when it asks for it |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | — | optional; without them, alerts are simply not sent |

`monthi` holds itself back rather than failing when `ADMINMONTHER` is missing —
`--status` says so in plain words.

## Timezone

Both the scheduler and the app do month arithmetic in **local time**, so the box
has to agree with the rikma about when a month ends. The unit sets
`TZ=Asia/Jerusalem`; change it there, not in the code.

## If you would rather not run a daemon

`--once` is a complete run of whatever is due, so a systemd timer or a plain
crontab works just as well and keeps the same state file and the same catch-up
behaviour:

```cron
*/10 * * * * cd /opt/1lev1-scheduler && /usr/bin/node scheduler.mjs --once >> /var/log/1lev1-scheduler.log 2>&1
```

## Adding a job

One entry in the `JOBS` array in `scheduler.mjs`: a `path`, a `due(now, state)`
that returns the reason it should run (or `null`), and optionally `onSuccess` to
record what it just covered. `due` returning a sentence rather than a boolean is
the point — the log then says *why* something ran.

Anything added here must be safe to run twice: the scheduler retries after a
failure, and a failure whose write already landed is indistinguishable from one
that did not.
