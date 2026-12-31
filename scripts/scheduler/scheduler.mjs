#!/usr/bin/env node
/**
 * 1lev1 scheduler — the clock the platform did not have.
 *
 * Two jobs on this box actually decide things, and until now both ran only when
 * somebody remembered to call them:
 *
 *   · /api/timegrama — the maturation clock. "Silence is consent, at the
 *     rikma's pace" is only true if something checks the deadlines; a timegrama
 *     nobody looks at never matures, and the standing version never takes
 *     effect.
 *   · /api/monthi — the monthly close. A month that goes by without a run used
 *     to be lost for good; it self-heals now (reconcileMonter files every month
 *     the timers can account for), but only once it is actually called.
 *
 * Deliberately dependency-free and single-file: moving to another server is
 * copying this directory and enabling the unit. Node 18+ (built-in fetch).
 *
 *   node scheduler.mjs             run the loop (what the systemd unit does)
 *   node scheduler.mjs --once      run whatever is due right now, then exit
 *   node scheduler.mjs --run monthi   force one job, ignoring its schedule
 *   node scheduler.mjs --status    print state and what is due, change nothing
 *   node scheduler.mjs --check     is the loop alive and is every job on time? (exit 1 if not)
 *   node scheduler.mjs --dry       decide out loud, and ask monthi for a dry run
 *
 * `--once` exists so this can equally be driven by a systemd timer or plain
 * cron; the schedule and the state file behave identically either way.
 *
 * See README.md in this directory for installing it on a fresh box.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

// ── configuration ───────────────────────────────────────────────────────────

/**
 * Reads `.env` for the values the endpoints need, so the scheduler can sit
 * beside the compose file and share its secrets. A real environment variable
 * always wins — that is how the systemd unit overrides anything.
 */
function loadEnvFile(file) {
  const out = {};
  if (!file || !fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z_0-9]*)\s*=\s*(.*)$/.exec(line);
    if (!m) continue;
    let value = m[2].trim();
    // Strip one layer of matching quotes, the way a shell would.
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length > 1) ||
      (value.startsWith("'") && value.endsWith("'") && value.length > 1)
    ) {
      value = value.slice(1, -1);
    }
    out[m[1]] = value;
  }
  return out;
}

const ENV_FILE =
  process.env.SCHEDULER_ENV_FILE ||
  [path.join(process.cwd(), '.env'), path.join(HERE, '.env'), path.join(HERE, '../../.env')].find(
    (p) => fs.existsSync(p)
  ) ||
  '';

const fileEnv = loadEnvFile(ENV_FILE);
/** Environment first, `.env` second, default last. */
const cfg = (name, fallback = '') => process.env[name] ?? fileEnv[name] ?? fallback;
const num = (name, fallback) => {
  const raw = cfg(name, '');
  const n = Number(raw);
  return raw !== '' && Number.isFinite(n) ? n : fallback;
};

const BASE_URL = cfg('SCHEDULER_BASE_URL', 'http://127.0.0.1:3000').replace(/\/+$/, '');
const STATE_FILE = cfg('SCHEDULER_STATE_FILE', path.join(HERE, 'scheduler-state.json'));
const TICK_MS = num('SCHEDULER_TICK_SECONDS', 60) * 1000;
const DISABLED = new Set(
  cfg('SCHEDULER_DISABLE', '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
);

/** Wait this long before retrying a job that just failed. */
const FAILURE_BACKOFF_MS = num('SCHEDULER_FAILURE_BACKOFF_MINUTES', 15) * 60 * 1000;
/** Alert only once a job has failed this many times in a row. */
const ALERT_AFTER_FAILURES = num('SCHEDULER_ALERT_AFTER_FAILURES', 3);

const ADMINMONTHER = cfg('ADMINMONTHER', '');
const CRON_SECRET = cfg('CRON_SECRET', '');

// ── jobs ────────────────────────────────────────────────────────────────────

/**
 * `due(now, state)` answers whether the job should run, and returns the reason
 * so the log says *why* rather than just that something happened.
 *
 * Every job here is safe to run more often than needed — timegrama skips
 * clocks that have not arrived, monthi writes only what actually changed — so
 * the schedules err toward running rather than missing.
 */
const JOBS = [
  {
    name: 'timegrama',
    description: 'maturation clock — deadlines that have arrived',
    path: '/api/timegrama',
    timeoutMs: num('SCHEDULER_TIMEGRAMA_TIMEOUT_SECONDS', 300) * 1000,
    headers: () => (cfg('TIMEGRAMA_KEY', '') ? { 'x-timegrama-key': cfg('TIMEGRAMA_KEY') } : {}),
    due(now, state) {
      const every = num('SCHEDULER_TIMEGRAMA_MINUTES', 10) * 60 * 1000;
      if (!state.lastSuccess) return 'never run on this box';
      const since = now.getTime() - Date.parse(state.lastSuccess);
      return since >= every ? `${Math.round(since / 60000)}m since the last run` : null;
    }
  },
  {
    name: 'monthi',
    description: 'monthly close — file each month from the timers',
    path: '/api/monthi',
    dryPath: '/api/monthi?dry=1',
    timeoutMs: num('SCHEDULER_MONTHI_TIMEOUT_SECONDS', 900) * 1000,
    headers: () => (ADMINMONTHER ? { 'x-monthi-key': ADMINMONTHER } : {}),
    requires: [['ADMINMONTHER', ADMINMONTHER]],
    due(now, state) {
      const day = num('SCHEDULER_MONTHI_DAY', 1);
      const hour = num('SCHEDULER_MONTHI_HOUR', 3);
      const month = monthKey(now);
      if (state.lastMonth === month) return null;
      // Catch-up is the whole point: the window is "day D onwards", not "day D".
      // A box that was down on the 1st runs the moment it comes back on the 2nd,
      // which is exactly the miss that used to cost a whole month.
      if (now.getDate() < day) return null;
      if (now.getDate() === day && now.getHours() < hour) return null;
      const late = now.getDate() > day;
      return `${month} not closed yet${late ? ` (late — it is the ${now.getDate()}th)` : ''}`;
    },
    onSuccess(state, now) {
      state.lastMonth = monthKey(now);
    }
  },
  {
    name: 'maagad',
    description: 'demand pools — cluster open wishes, expire stale offers, settle departure prices',
    // Hourly, because a departure's price notices are merged per window and a
    // consent window that ran out waits for this run to let its silent
    // participants go (PLAN_POOL_PRODUCT §4.2). All three steps are idempotent:
    // pooled wishes are skipped, expired offers are no longer listed, and an
    // unmoved price announces nothing.
    path: CRON_SECRET ? `/api/cron/maagad?key=${encodeURIComponent(CRON_SECRET)}` : '/api/cron/maagad',
    timeoutMs: num('SCHEDULER_MAAGAD_TIMEOUT_SECONDS', 300) * 1000,
    due(now, state) {
      const every = num('SCHEDULER_MAAGAD_MINUTES', 60) * 60 * 1000;
      if (!state.lastSuccess) return 'never run on this box';
      const since = now.getTime() - Date.parse(state.lastSuccess);
      return since >= every ? `${Math.round(since / 60000)}m since the last run` : null;
    }
  },
  {
    name: 'translate-backfill',
    description: 'UGC translation cache — fill it before a guest arrives',
    // PLAN_UGC_TRANSLATION §8.3, §15. A guest cannot fill the translation
    // cache: no account means the `onDemand` default, and only `always`
    // readers warm — deliberately, because an anonymous public page is what a
    // crawler walks. So the cache has to be full before they get there, and
    // this is the clock that fills it.
    //
    // Safe to run more often than needed and cheap when there is nothing to
    // do: strings already cached are skipped before the governor is consulted,
    // so a covered corpus costs one corpus query and zero requests. The day's
    // budget is the governor's, not this file's — the run stops clean when it
    // is gone and resumes from its cursor tomorrow.
    path: CRON_SECRET
      ? `/api/cron/translate-backfill?key=${encodeURIComponent(CRON_SECRET)}`
      : '/api/cron/translate-backfill',
    dryPath: CRON_SECRET
      ? `/api/cron/translate-backfill?dry=1&key=${encodeURIComponent(CRON_SECRET)}`
      : '/api/cron/translate-backfill?dry=1',
    timeoutMs: num('SCHEDULER_BACKFILL_TIMEOUT_SECONDS', 900) * 1000,
    due(now, state) {
      const hour = num('SCHEDULER_BACKFILL_HOUR', 5);
      const day = dayKey(now);
      if (state.lastDay === day) return null;
      if (now.getHours() < hour) return null;
      return `${day} not run yet`;
    },
    onSuccess(state, now) {
      state.lastDay = dayKey(now);
    }
  },
  {
    name: 'shifts',
    description: 'shift engine — materialize shifts, open cycles, close rosters',
    // PLAN_SHIFTS §7, §8. Hourly, beside the timegrama; both close rosters and
    // both are idempotent. With SHIFTS=off the endpoint answers `skipped` and
    // touches nothing, so it is safe to schedule before the flag is on.
    path: CRON_SECRET ? `/api/cron/shifts?key=${encodeURIComponent(CRON_SECRET)}` : '/api/cron/shifts',
    timeoutMs: num('SCHEDULER_SHIFTS_TIMEOUT_SECONDS', 300) * 1000,
    due(now, state) {
      const every = num('SCHEDULER_SHIFTS_MINUTES', 60) * 60 * 1000;
      if (!state.lastSuccess) return 'never run on this box';
      const since = now.getTime() - Date.parse(state.lastSuccess);
      return since >= every ? `${Math.round(since / 60000)}m since the last run` : null;
    }
  },
  {
    name: 'promotions',
    description: 'promotion clock — start, end, cap out, resume paused promotions',
    // PLAN_SHOP_PROMOTIONS P3. A promotion's window is in hours, and a 24h
    // emergency pause must lift on time, so this runs every 15 minutes.
    // Idempotent: a row whose status already matches the clock is skipped.
    path: CRON_SECRET ? `/api/cron/promotions?key=${encodeURIComponent(CRON_SECRET)}` : '/api/cron/promotions',
    timeoutMs: num('SCHEDULER_PROMOTIONS_TIMEOUT_SECONDS', 300) * 1000,
    due(now, state) {
      const every = num('SCHEDULER_PROMOTIONS_MINUTES', 15) * 60 * 1000;
      if (!state.lastSuccess) return 'never run on this box';
      const since = now.getTime() - Date.parse(state.lastSuccess);
      return since >= every ? `${Math.round(since / 60000)}m since the last run` : null;
    }
  },
  {
    name: 'availability',
    description: 'meeting availability — switch off members past their availableUntil',
    // Someone who marked themselves free and forgot keeps meetings being set up
    // around them, so the switch-off has to land close to the time they chose.
    // Idempotent: a row already off is not in the query.
    path: CRON_SECRET
      ? `/api/cron/availability?key=${encodeURIComponent(CRON_SECRET)}`
      : '/api/cron/availability',
    timeoutMs: num('SCHEDULER_AVAILABILITY_TIMEOUT_SECONDS', 120) * 1000,
    due(now, state) {
      const every = num('SCHEDULER_AVAILABILITY_MINUTES', 5) * 60 * 1000;
      if (!state.lastSuccess) return 'never run on this box';
      const since = now.getTime() - Date.parse(state.lastSuccess);
      return since >= every ? `${Math.round(since / 60000)}m since the last run` : null;
    }
  },
  {
    name: 'timers',
    description: 'forgotten timers — ask "still working?" after 8 hours in a row',
    // $lib/server/timers/forgotten.ts. Only asks and sets the clock; the
    // timegrama stops the timer when nobody answers. Idempotent: a timer that
    // was asked about has a clock and is skipped.
    path: `/api/cron/timers?key=${encodeURIComponent(CRON_SECRET)}`,
    timeoutMs: num('SCHEDULER_TIMERS_TIMEOUT_SECONDS', 120) * 1000,
    due(now, state) {
      if (!CRON_SECRET) return null;
      const every = num('SCHEDULER_TIMERS_MINUTES', 5) * 60 * 1000;
      if (!state.lastSuccess) return 'never run on this box';
      const since = now.getTime() - Date.parse(state.lastSuccess);
      return since >= every ? `${Math.round(since / 60000)}m since the last run` : null;
    }
  },
  {
    name: 'events',
    description: 'rikma events — reminders, "we started", after mails, moved/cancelled dates, waiting list',
    // PLAN_EVENTS_WEBINARS §5.2 (W3). "We've started" has a 20-minute window
    // and "in an hour" 65 minutes, so this runs every 5. Idempotent: each mail
    // is claimed on its registration before it is sent.
    path: CRON_SECRET ? `/api/cron/events?key=${encodeURIComponent(CRON_SECRET)}` : '/api/cron/events',
    timeoutMs: num('SCHEDULER_EVENTS_TIMEOUT_SECONDS', 120) * 1000,
    due(now, state) {
      const every = num('SCHEDULER_EVENTS_MINUTES', 5) * 60 * 1000;
      if (!state.lastSuccess) return 'never run on this box';
      const since = now.getTime() - Date.parse(state.lastSuccess);
      return since >= every ? `${Math.round(since / 60000)}m since the last run` : null;
    }
  },
  {
    name: 'signup-nudge',
    description: 'one thank-you mail to who signed on the way in and stopped before an account',
    // Reports only until SIGNUP_NUDGE_SEND=true. Idempotent: each row is
    // claimed before its one mail goes out.
    path: CRON_SECRET ? `/api/cron/signup-nudge?key=${encodeURIComponent(CRON_SECRET)}` : '/api/cron/signup-nudge',
    timeoutMs: num('SCHEDULER_SIGNUP_NUDGE_TIMEOUT_SECONDS', 120) * 1000,
    due(now, state) {
      const every = num('SCHEDULER_SIGNUP_NUDGE_MINUTES', 60) * 60 * 1000;
      if (!state.lastSuccess) return 'never run on this box';
      const since = now.getTime() - Date.parse(state.lastSuccess);
      return since >= every ? `${Math.round(since / 60000)}m since the last run` : null;
    }
  },
  {
    name: 'orders',
    description: 'arranged-payment orders — cancel the ones past expiresAt',
    // PLAN_SHOP_OPERATIONS. A `pendingPayment` order past its `expiresAt` is
    // cancelled; one somebody already started confirming never lapses. Hourly
    // is enough — the deadline is in days.
    path: CRON_SECRET ? `/api/cron/orders?key=${encodeURIComponent(CRON_SECRET)}` : '/api/cron/orders',
    timeoutMs: num('SCHEDULER_ORDERS_TIMEOUT_SECONDS', 300) * 1000,
    due(now, state) {
      const every = num('SCHEDULER_ORDERS_MINUTES', 60) * 60 * 1000;
      if (!state.lastSuccess) return 'never run on this box';
      const since = now.getTime() - Date.parse(state.lastSuccess);
      return since >= every ? `${Math.round(since / 60000)}m since the last run` : null;
    }
  },
  {
    name: 'assistant-cleanup',
    description: 'agent-prepared signups nobody claimed — delete after 14 days',
    // PLAN_AI_SIGNUP_CONCIERGE §5.4 (M13). A pending session holds someone's
    // name, email and words and has no owner; only rows past `claimExpiresAt`
    // are deleted, never a claimed one.
    path: CRON_SECRET
      ? `/api/cron/assistant-cleanup?key=${encodeURIComponent(CRON_SECRET)}`
      : '/api/cron/assistant-cleanup',
    timeoutMs: num('SCHEDULER_ASSISTANT_CLEANUP_TIMEOUT_SECONDS', 300) * 1000,
    due(now, state) {
      const hour = num('SCHEDULER_ASSISTANT_CLEANUP_HOUR', 6);
      const day = dayKey(now);
      if (state.lastDay === day) return null;
      if (now.getHours() < hour) return null;
      return `${day} not run yet`;
    },
    onSuccess(state, now) {
      state.lastDay = dayKey(now);
    }
  },
  {
    name: 'reports',
    description: 'error reports — add the server lines, delete attachments after 90 days',
    // PLAN_REPORTS §4.3, D-R6. The lines reach the log store a little after the
    // report does, so a run finds what the previous one was too early for.
    path: `/api/cron/reports?key=${encodeURIComponent(CRON_SECRET)}`,
    timeoutMs: num('SCHEDULER_REPORTS_TIMEOUT_SECONDS', 120) * 1000,
    due(now, state) {
      if (!CRON_SECRET) return null;
      const every = num('SCHEDULER_REPORTS_MINUTES', 30) * 60 * 1000;
      if (!state.lastSuccess) return 'never run on this box';
      const since = now.getTime() - Date.parse(state.lastSuccess);
      return since >= every ? `${Math.round(since / 60000)}m since the last run` : null;
    }
  },
  {
    name: 'growth-active',
    description: 'Growth Agent — joined → activeProvider from the rikma’s own activity',
    // PLAN_GROWTH_AGENT §10.4. Reads three totals per business that created a
    // rikma and records them; contacts nobody, never demotes. Daily is the
    // pace the plan wants; the endpoint itself skips anything checked in the
    // last 20h, and answers 204 when the Growth module has no store.
    path: CRON_SECRET
      ? `/api/cron/growth-active?key=${encodeURIComponent(CRON_SECRET)}`
      : '/api/cron/growth-active',
    timeoutMs: num('SCHEDULER_GROWTH_ACTIVE_TIMEOUT_SECONDS', 300) * 1000,
    due(now, state) {
      const hour = num('SCHEDULER_GROWTH_ACTIVE_HOUR', 7);
      const day = dayKey(now);
      if (state.lastDay === day) return null;
      if (now.getHours() < hour) return null;
      return `${day} not run yet`;
    },
    onSuccess(state, now) {
      state.lastDay = dayKey(now);
    }
  },
  {
    name: 'opportunity-precision',
    description: 'weekly precision report of the opportunity fit — counts only, writes nothing',
    // PLAN_DISCOVERY_NETWORK §5.3. Mondays from 08:00; a box that was down on
    // Monday runs on its next day up, once per ISO week.
    path: CRON_SECRET
      ? `/api/cron/opportunity-precision?key=${encodeURIComponent(CRON_SECRET)}`
      : '/api/cron/opportunity-precision',
    timeoutMs: num('SCHEDULER_OPPORTUNITY_PRECISION_TIMEOUT_SECONDS', 120) * 1000,
    due(now, state) {
      const monday = new Date(now);
      monday.setHours(0, 0, 0, 0);
      monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
      const week = dayKey(monday);
      if (state.lastWeek === week) return null;
      if (now.getDay() === 1 && now.getHours() < num('SCHEDULER_OPPORTUNITY_PRECISION_HOUR', 8)) return null;
      return `week of ${week} not reported yet`;
    },
    onSuccess(state, now) {
      const monday = new Date(now);
      monday.setHours(0, 0, 0, 0);
      monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
      state.lastWeek = dayKey(monday);
    }
  },
  {
    name: 'discovery-queue',
    description: "deliver member invitations that waited for the recipient's weekly cap",
    // PLAN_DISCOVERY_NETWORK stage 4b. Every 6 hours: a week's window frees up
    // at any hour, and a queued invitation is re-checked before it goes.
    path: CRON_SECRET
      ? `/api/cron/discovery-queue?key=${encodeURIComponent(CRON_SECRET)}`
      : '/api/cron/discovery-queue',
    timeoutMs: num('SCHEDULER_DISCOVERY_QUEUE_TIMEOUT_SECONDS', 300) * 1000,
    due(now, state) {
      const every = num('SCHEDULER_DISCOVERY_QUEUE_MINUTES', 360) * 60 * 1000;
      if (!state.lastSuccess) return 'never run on this box';
      const since = now.getTime() - Date.parse(state.lastSuccess);
      return since >= every ? `${Math.round(since / 60000)}m since the last run` : null;
    }
  }
];

const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const dayKey = (d) => `${monthKey(d)}-${String(d.getDate()).padStart(2, '0')}`;

// ── state ───────────────────────────────────────────────────────────────────

function readState() {
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    // A missing or unreadable state file means "nothing has run yet", which is
    // the safe reading: every job is idempotent, so the worst case is one extra
    // run rather than a silently skipped month.
    return {};
  }
}

/** Written through a temp file so a kill mid-write cannot truncate the state. */
function writeState(state) {
  try {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    const tmp = `${STATE_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
    fs.renameSync(tmp, STATE_FILE);
  } catch (e) {
    log('error', 'scheduler', `could not write the state file (${STATE_FILE}): ${e.message}`);
  }
}

// ── logging & alerting ──────────────────────────────────────────────────────

function log(level, job, message) {
  const line = `${new Date().toISOString()} ${level.toUpperCase().padEnd(5)} ${String(job).padEnd(10)} ${message}`;
  if (level === 'error') console.error(line);
  else console.log(line);
}

/**
 * A monthly job that fails quietly is indistinguishable from one that never ran
 * — the failure mode this whole scheduler exists to end. Optional: it only
 * fires when a bot token and chat are configured.
 *
 * Retried, because an alert is sent once per failure streak and the connection
 * to Telegram does time out now and then. A refusal (dead token, wrong chat) is
 * not retried but is logged: a 401 went unnoticed here for a long time.
 */
async function alert(text) {
  const token = cfg('TELEGRAM_BOT_TOKEN', cfg('VITE_TELEGRAM_BOT_TOKEN', ''));
  const chatId = cfg('TELEGRAM_CHAT_ID', cfg('VITE_TELEGRAM_CHAT_ID', ''));
  if (!token || !chatId) return;
  let reason = '';
  for (const waitMs of [0, 2_000, 10_000]) {
    if (waitMs) await new Promise((resolve) => setTimeout(resolve, waitMs));
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text }),
        signal: AbortSignal.timeout(10_000)
      });
      if (res.ok) return;
      reason = `Telegram answered HTTP ${res.status}`;
      if (res.status < 500 && res.status !== 429) break;
    } catch (e) {
      reason = e.cause?.code ?? e.message;
    }
  }
  log('error', 'scheduler', `alert could not be sent: ${reason}`);
}

// ── running one job ─────────────────────────────────────────────────────────

async function runJob(job, state, { dry }) {
  const jobState = (state[job.name] ??= {});

  // "Dry" has to mean dry for every job, not just the one that happens to have
  // a preview mode. An endpoint with nothing to offer but the real thing is not
  // called at all — a dry run that quietly matured a deadline or opened a cycle
  // would be worse than no dry run, because it would be trusted.
  if (dry && !job.dryPath) {
    log('info', job.name, `dry run — would call ${job.path}, not calling it (this endpoint has no preview mode)`);
    return true;
  }

  const target = BASE_URL + (dry && job.dryPath ? job.dryPath : job.path);
  const started = Date.now();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), job.timeoutMs);
  try {
    const res = await fetch(target, {
      headers: { Accept: 'application/json', ...job.headers?.() },
      signal: controller.signal
    });
    const body = (await res.text()).slice(0, 800);
    const seconds = ((Date.now() - started) / 1000).toFixed(1);

    if (!res.ok) throw new Error(`HTTP ${res.status} — ${body}`);

    log('info', job.name, `ok in ${seconds}s — ${body || '(empty response)'}`);
    jobState.lastSuccess = new Date().toISOString();
    jobState.failures = 0;
    delete jobState.lastError;
    // Only a real run advances the calendar. A dry run must never let the month
    // be marked closed, or the close it was previewing would never happen.
    if (!dry) job.onSuccess?.(jobState, new Date());
    return true;
  } catch (e) {
    const reason = e.name === 'AbortError' ? `timed out after ${job.timeoutMs / 1000}s` : e.message;
    log('error', job.name, `FAILED — ${reason}`);
    jobState.failures = (jobState.failures ?? 0) + 1;
    jobState.lastFailure = new Date().toISOString();
    jobState.lastError = reason;
    if (jobState.failures === ALERT_AFTER_FAILURES) {
      await alert(`1lev1 scheduler: "${job.name}" has failed ${jobState.failures} times in a row.\n${reason}`);
    }
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Why a job is being held back, or null when nothing is holding it. */
function blockedReason(job, jobState, now) {
  if (DISABLED.has(job.name)) return 'disabled by SCHEDULER_DISABLE';
  for (const [name, value] of job.requires ?? []) {
    if (!value) return `${name} is not set`;
  }
  if (jobState.lastFailure && (jobState.failures ?? 0) > 0) {
    const wait = Date.parse(jobState.lastFailure) + FAILURE_BACKOFF_MS - now.getTime();
    if (wait > 0) {
      return `backing off after ${jobState.failures} failure(s), ${Math.ceil(wait / 60000)}m left`;
    }
  }
  return null;
}

/** One pass over every job. Sequential on purpose — these write to one Strapi. */
async function tick({ dry }) {
  const state = readState();
  const now = new Date();
  let ran = 0;

  for (const job of JOBS) {
    const jobState = (state[job.name] ??= {});
    const blocked = blockedReason(job, jobState, now);
    if (blocked) continue;

    const reason = job.due(now, jobState);
    if (!reason) continue;

    log('info', job.name, `due: ${reason}${dry ? ' (dry run)' : ''}`);
    await runJob(job, state, { dry });
    writeState(state);
    ran++;
  }

  if (ran === 0) writeState(state);
  return ran;
}

// ── entry points ────────────────────────────────────────────────────────────

function printStatus() {
  const state = readState();
  const now = new Date();
  console.log(`base url   : ${BASE_URL}`);
  console.log(`env file   : ${ENV_FILE || '(none found)'}`);
  console.log(`state file : ${STATE_FILE}`);
  console.log(`now        : ${now.toISOString()} (local ${now.toString()})`);
  console.log('');
  for (const job of JOBS) {
    const s = state[job.name] ?? {};
    const blocked = blockedReason(job, s, now);
    const reason = blocked ? null : job.due(now, s);
    console.log(`${job.name} — ${job.description}`);
    console.log(`   last success : ${s.lastSuccess ?? 'never'}`);
    if (s.lastMonth) console.log(`   last month   : ${s.lastMonth}`);
    if (s.lastDay) console.log(`   last day     : ${s.lastDay}`);
    if (s.lastError) console.log(`   last error   : ${s.lastError} (${s.failures} in a row)`);
    console.log(`   now          : ${blocked ? `held — ${blocked}` : reason ? `DUE — ${reason}` : 'not due'}`);
    console.log('');
  }
}

/**
 * Is the clock actually running? Exit 0 when it is, 1 when not, with a line per
 * job either way. deploy's api-switch.sh runs this inside the container after
 * every API deploy (docs/done/PLAN_VPS_ONLY.md V2), so a scheduler that
 * quietly stopped is found at the next deploy and not at the next missed month.
 *
 * Three ways to be broken, all read from the state file the loop writes:
 *   · the loop itself is dead — it rewrites the file every tick, so a file
 *     older than a few ticks means no pass has run;
 *   · a job is failing — its last attempt errored (failures > 0);
 *   · a job is overdue — it was already due GRACE ago and still has not run.
 *     Asking `due()` about `now - GRACE` reuses each job's own schedule, so
 *     interval, daily and monthly jobs need no separate rule here. GRACE has
 *     to cover a long job ahead of it in the sequential pass (monthi may take
 *     15 minutes).
 * A job held by configuration (SCHEDULER_DISABLE, a missing secret) is listed,
 * not counted as a failure: it is held on purpose.
 */
function checkHealth() {
  const now = new Date();
  const graceMs = num('SCHEDULER_CHECK_GRACE_MINUTES', 30) * 60 * 1000;
  const loopMaxAgeMs = Math.max(3 * TICK_MS, 5 * 60 * 1000);
  const problems = [];

  let mtime = null;
  try {
    mtime = fs.statSync(STATE_FILE).mtime;
  } catch {
    /* missing: reported below */
  }
  if (!mtime) {
    problems.push(`state file ${STATE_FILE} does not exist — the loop has never completed a pass`);
  } else if (now - mtime > loopMaxAgeMs) {
    problems.push(
      `state file last written ${Math.round((now - mtime) / 60000)}m ago (expected every ${TICK_MS / 1000}s) — the loop is not running`
    );
  }

  const state = readState();
  const earlier = new Date(now.getTime() - graceMs);
  for (const job of JOBS) {
    const s = state[job.name] ?? {};
    const missing = (job.requires ?? []).find(([, v]) => !v)?.[0];
    const configHold = DISABLED.has(job.name)
      ? 'disabled by SCHEDULER_DISABLE'
      : missing
        ? `${missing} is not set`
        : null;
    if (configHold) {
      console.log(`  held     ${job.name} — ${configHold}`);
      continue;
    }
    if ((s.failures ?? 0) > 0) {
      problems.push(`${job.name}: failing, ${s.failures} in a row — ${s.lastError ?? 'no error recorded'}`);
      console.log(`  FAILING  ${job.name} — ${s.lastError ?? '?'} (${s.failures} in a row)`);
      continue;
    }
    const overdue = job.due(earlier, s);
    if (overdue) {
      problems.push(`${job.name}: overdue by more than ${graceMs / 60000}m — ${overdue}`);
      console.log(`  OVERDUE  ${job.name} — ${overdue}`);
      continue;
    }
    console.log(`  ok       ${job.name} — last success ${s.lastSuccess ?? 'never'}`);
  }

  if (problems.length) {
    console.log(`\nscheduler check FAILED (${problems.length}):`);
    for (const p of problems) console.log(`  - ${p}`);
    return false;
  }
  console.log('\nscheduler check ok');
  return true;
}

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry');

  if (args.includes('--check')) {
    process.exitCode = checkHealth() ? 0 : 1;
    return;
  }

  if (args.includes('--help') || args.includes('-h')) {
    console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]);
    return;
  }
  if (args.includes('--status')) return printStatus();

  const forceIdx = args.indexOf('--run');
  if (forceIdx !== -1) {
    const name = args[forceIdx + 1];
    const job = JOBS.find((j) => j.name === name);
    if (!job) {
      console.error(`unknown job "${name}". known: ${JOBS.map((j) => j.name).join(', ')}`);
      process.exitCode = 1;
      return;
    }
    const state = readState();
    log('info', job.name, `forced${dry ? ' (dry run)' : ''}`);
    const ok = await runJob(job, state, { dry });
    writeState(state);
    process.exitCode = ok ? 0 : 1;
    return;
  }

  if (args.includes('--once')) {
    const ran = await tick({ dry });
    log('info', 'scheduler', `--once finished, ${ran} job(s) ran`);
    return;
  }

  log('info', 'scheduler', `starting — base ${BASE_URL}, tick ${TICK_MS / 1000}s, state ${STATE_FILE}`);
  log('info', 'scheduler', `jobs: ${JOBS.map((j) => j.name).join(', ')}${DISABLED.size ? ` (disabled: ${[...DISABLED].join(', ')})` : ''}`);

  let stopping = false;
  let sleeper = null;
  const stop = (signal) => {
    if (stopping) return;
    stopping = true;
    log('info', 'scheduler', `${signal} — stopping after the current pass`);
    if (sleeper) clearTimeout(sleeper);
  };
  process.on('SIGTERM', () => stop('SIGTERM'));
  process.on('SIGINT', () => stop('SIGINT'));

  while (!stopping) {
    try {
      await tick({ dry });
    } catch (e) {
      // A pass that throws must not take the loop down with it — a scheduler
      // that dies is the failure it is here to prevent.
      log('error', 'scheduler', `pass failed: ${e.stack || e.message}`);
    }
    if (stopping) break;
    await new Promise((resolve) => {
      sleeper = setTimeout(resolve, TICK_MS);
    });
  }
  log('info', 'scheduler', 'stopped');
}

main().catch((e) => {
  log('error', 'scheduler', `fatal: ${e.stack || e.message}`);
  process.exitCode = 1;
});
