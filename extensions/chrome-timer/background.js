// The toolbar button: the heart and its badge say whether a timer runs, a dot
// in the heart's corner says the member is available for a meeting (green) or
// that a meeting is waiting for them (red). The popup asks this worker for the
// state and for every click. The worker keeps the last state in session storage
// so the badge can tick between reads: `state` is the timer's, `meet` the
// meetings' (null when the site has no such endpoint or it never answered).
import { readState, act, readMeetings, actMeetings } from './api.js';

const TICK = 'tick';
// Read the server every minute while a clock runs (another device may stop
// it) or the member is available (someone may start the meeting), every five
// minutes otherwise; the badge updates every minute anyway.
const READ_EVERY_MS_ACTIVE = 60 * 1000;
const READ_EVERY_MS_IDLE = 5 * 60 * 1000;

const GOLD = '#C89B3C';
const GREY = '#9AA0A6';
const GREEN = '#2E7D32';
const DOT_GREEN = '#22B14C';
const RED = '#D93025';

const waitingMeeting = (meet) => meet?.meetings.find((m) => m.status === 'waiting') ?? null;
const isAvailable = (meet) => !!meet?.availability.on;
/** The time the availability was switched on for has passed: only the server knows what is left. */
const hasExpired = (meet) => isAvailable(meet) && !!meet.availability.until && Date.parse(meet.availability.until) <= Date.now();

function heartPath(ctx, s) {
  const p = new Path2D();
  const w = s;
  const h = s;
  p.moveTo(w / 2, h * 0.9);
  p.bezierCurveTo(w * 0.05, h * 0.6, w * 0.02, h * 0.28, w * 0.25, h * 0.16);
  p.bezierCurveTo(w * 0.38, h * 0.09, w * 0.47, h * 0.17, w / 2, h * 0.27);
  p.bezierCurveTo(w * 0.53, h * 0.17, w * 0.62, h * 0.09, w * 0.75, h * 0.16);
  p.bezierCurveTo(w * 0.98, h * 0.28, w * 0.95, h * 0.6, w / 2, h * 0.9);
  p.closePath();
  return p;
}

/** A dot in the top corner, away from the badge, with a gap cut around it so it reads on the heart. */
function drawDot(ctx, size, dot) {
  const r = size * (dot === 'waiting' ? 0.27 : 0.21);
  const x = size - r;
  const disc = (radius) => {
    ctx.beginPath();
    ctx.arc(x, r, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  ctx.globalCompositeOperation = 'destination-out';
  disc(r + size * 0.08);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = dot === 'waiting' ? RED : DOT_GREEN;
  disc(r);
}

/** A heart: filled gold while a clock runs, a grey outline otherwise. `dot`: null, 'available' or 'waiting'. */
function drawIcon(size, mode, dot) {
  const c = new OffscreenCanvas(size, size);
  const ctx = c.getContext('2d');
  const p = heartPath(ctx, size);
  if (mode === 'running') {
    ctx.fillStyle = GOLD;
    ctx.fill(p);
  } else {
    ctx.lineWidth = Math.max(1.5, size / 10);
    ctx.strokeStyle = GREY;
    ctx.stroke(p);
    if (mode === 'signedOut') {
      ctx.fillStyle = GREY;
      ctx.globalAlpha = 0.35;
      ctx.fill(p);
    }
  }
  if (dot) drawDot(ctx, size, dot);
  return ctx.getImageData(0, 0, size, size);
}

function elapsedLabel(since, now = Date.now()) {
  const ms = Math.max(0, now - new Date(since).getTime());
  const min = Math.floor(ms / 60000);
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  if (h < 10) return `${h}:${String(min % 60).padStart(2, '0')}`;
  return `${h}h`;
}

const clockTime = (iso) => new Date(iso).toLocaleTimeString(chrome.i18n.getUILanguage(), { hour: '2-digit', minute: '2-digit' });

async function paint(snapshot) {
  const mode = !snapshot || snapshot.signedOut ? 'signedOut' : snapshot.state?.running ? 'running' : 'idle';
  const meet = mode === 'signedOut' ? null : snapshot.meet;
  const waiting = waitingMeeting(meet);
  const available = isAvailable(meet) && !hasExpired(meet);
  const dot = waiting ? 'waiting' : available ? 'available' : null;
  await chrome.action.setIcon({ imageData: { 16: drawIcon(16, mode, dot), 32: drawIcon(32, mode, dot) } });

  // The badge belongs to the clock. A meeting that waits turns it red, and
  // takes it over only when no clock runs.
  const running = snapshot?.state?.running;
  const lines = [];
  let badge = '';
  if (running?.runningSince) {
    badge = elapsedLabel(running.runningSince);
    lines.push(`${running.missionName} · ${running.projectName}`);
  } else {
    if (waiting || mode === 'signedOut') badge = '!';
    lines.push(chrome.i18n.getMessage(mode === 'signedOut' ? 'signedOut' : 'noTimer'));
  }
  if (waiting) lines.unshift(chrome.i18n.getMessage('titleWaiting', [waiting.name]));
  else if (available) {
    const { until } = meet.availability;
    lines.push(until ? chrome.i18n.getMessage('titleAvailable', [clockTime(until)]) : chrome.i18n.getMessage('avail'));
  }
  if (badge) await chrome.action.setBadgeBackgroundColor({ color: waiting ? RED : mode === 'signedOut' ? GREY : GREEN });
  await chrome.action.setBadgeText({ text: badge });
  await chrome.action.setTitle({ title: lines.join('\n') });
}

const lastSnapshot = async () => (await chrome.storage.session.get('snapshot')).snapshot ?? null;

/** What the meetings read says now, or what it said last when it did not answer. */
function meetFrom(result, prev) {
  if (result?.ok) return result.state;
  // The site has no meeting endpoint (an older deploy): no meeting section at all.
  if (result?.status === 404) return null;
  return prev?.meet ?? null;
}

/** Store and paint. `meetResult` is left out when only the timer was asked. */
async function remember(result, meetResult) {
  const prev = await lastSnapshot();
  const meet = meetFrom(meetResult, prev);
  // Keep the last good state on a passing network error, so the badge does not flicker.
  if (!result.ok && result.status !== 401 && prev?.state) {
    const kept = { ...prev, meet };
    await chrome.storage.session.set({ snapshot: kept });
    await paint(kept);
    return { ...kept, error: result.error, message: result.message };
  }
  const snapshot = result.ok
    ? { state: result.state, meet, readAt: Date.now() }
    : { signedOut: result.status === 401, error: result.error, readAt: Date.now(), state: null, meet: result.status === 401 ? null : meet };
  await chrome.storage.session.set({ snapshot });
  await paint(snapshot);
  return { ...snapshot, message: result.message };
}

// A read that began before a click, or before a newer read, may come back after
// it and would put the old state back on the button. Each read takes a number
// when it begins and each click when it is answered; a lower one is dropped.
let lastTurn = 0;
let shownTurn = 0;
const clickAnswered = () => (shownTurn = ++lastTurn);

async function refresh() {
  const turn = ++lastTurn;
  const [timer, meetings] = await Promise.all([readState(), readMeetings()]);
  if (turn < shownTurn) return (await lastSnapshot()) ?? { state: null };
  shownTurn = turn;
  return remember(timer, meetings);
}

async function tick() {
  const snapshot = await lastSnapshot();
  const active = snapshot?.state?.running || isAvailable(snapshot?.meet) || waitingMeeting(snapshot?.meet);
  const due = active ? READ_EVERY_MS_ACTIVE : READ_EVERY_MS_IDLE;
  if (!snapshot || hasExpired(snapshot.meet) || Date.now() - (snapshot.readAt ?? 0) >= due - 5000) return refresh();
  await paint(snapshot);
  return snapshot;
}

async function doAction({ action, missionId, allowSwitch }) {
  const res = await act(action, missionId, allowSwitch);
  clickAnswered();
  if (res.ok) {
    if (action === 'start' && missionId) await chrome.storage.local.set({ lastMissionId: String(missionId) });
    return remember(res);
  }
  if (res.status === 401) return remember(res);
  // A refusal (409 another clock runs, 404 not yours) leaves the state as it was.
  const snap = await refresh();
  return { ...snap, error: res.error, message: res.message };
}

/** The availability switch. A failure is told beside the switch, and the timer is not touched. */
async function doMeetAction({ action, durationMinutes }) {
  const res = await actMeetings(action, durationMinutes);
  clickAnswered();
  if (!res.ok) return { ...(await refresh()), meetError: true };
  const snapshot = { ...((await lastSnapshot()) ?? { state: null, readAt: 0 }), meet: res.state };
  await chrome.storage.session.set({ snapshot });
  await paint(snapshot);
  return snapshot;
}

/** The keyboard shortcut: stop what runs, or start the mission used last. */
async function toggle() {
  const snap = await refresh();
  if (!snap.state) return;
  if (snap.state.running) return doAction({ action: 'stop' });
  const { lastMissionId } = await chrome.storage.local.get('lastMissionId');
  const target = snap.state.missions.find((m) => m.missionId === lastMissionId) ?? (snap.state.missions.length === 1 ? snap.state.missions[0] : null);
  if (target) return doAction({ action: 'start', missionId: target.missionId });
  // Nothing obvious to start: let the member pick.
  chrome.action.openPopup?.().catch(() => {});
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(TICK, { periodInMinutes: 1 });
  refresh();
});
chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create(TICK, { periodInMinutes: 1 });
  refresh();
});
chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === TICK) tick();
});
chrome.commands.onCommand.addListener((cmd) => {
  if (cmd === 'toggle-timer') toggle();
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && changes.origin) refresh();
});

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  const run = msg?.type === 'act' ? doAction(msg) : msg?.type === 'meet' ? doMeetAction(msg) : refresh();
  run.then(reply, (e) => reply({ error: 'unavailable', message: String(e?.message ?? e) }));
  return true; // reply asynchronously
});
