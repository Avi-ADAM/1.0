// The toolbar button: its icon and badge say whether a timer runs, and the
// popup asks this worker for the state and to start/stop. The worker keeps
// the last state in session storage so the badge can tick between reads.
import { readState, act } from './api.js';

const TICK = 'tick';
// Read the server every minute while a clock runs (another device may stop
// it), every five minutes otherwise; the badge updates every minute anyway.
const READ_EVERY_MS_RUNNING = 60 * 1000;
const READ_EVERY_MS_IDLE = 5 * 60 * 1000;

const GOLD = '#C89B3C';
const GREY = '#9AA0A6';
const GREEN = '#2E7D32';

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

/** A heart: filled gold while a clock runs, a grey outline otherwise. */
function drawIcon(size, mode) {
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

async function paint(snapshot) {
  const mode = !snapshot || snapshot.signedOut ? 'signedOut' : snapshot.state?.running ? 'running' : 'idle';
  await chrome.action.setIcon({ imageData: { 16: drawIcon(16, mode), 32: drawIcon(32, mode) } });
  const running = snapshot?.state?.running;
  if (running?.runningSince) {
    await chrome.action.setBadgeBackgroundColor({ color: GREEN });
    await chrome.action.setBadgeText({ text: elapsedLabel(running.runningSince) });
    await chrome.action.setTitle({ title: `${running.missionName} · ${running.projectName}` });
  } else {
    await chrome.action.setBadgeText({ text: mode === 'signedOut' ? '!' : '' });
    if (mode === 'signedOut') await chrome.action.setBadgeBackgroundColor({ color: GREY });
    await chrome.action.setTitle({ title: chrome.i18n.getMessage(mode === 'signedOut' ? 'signedOut' : 'noTimer') });
  }
}

async function remember(result) {
  const snapshot = result.ok
    ? { state: result.state, readAt: Date.now() }
    : { signedOut: result.status === 401, error: result.error, readAt: Date.now(), state: null };
  // Keep the last good state on a passing network error, so the badge does not flicker.
  if (!result.ok && result.status !== 401) {
    const { snapshot: prev } = await chrome.storage.session.get('snapshot');
    if (prev?.state) {
      await paint(prev);
      return { ...prev, error: result.error, message: result.message };
    }
  }
  await chrome.storage.session.set({ snapshot });
  await paint(snapshot);
  return { ...snapshot, message: result.message };
}

async function refresh() {
  return remember(await readState());
}

async function tick() {
  const { snapshot } = await chrome.storage.session.get('snapshot');
  const due = snapshot?.state?.running ? READ_EVERY_MS_RUNNING : READ_EVERY_MS_IDLE;
  if (!snapshot || Date.now() - (snapshot.readAt ?? 0) >= due - 5000) return refresh();
  await paint(snapshot);
  return snapshot;
}

async function doAction({ action, missionId, allowSwitch }) {
  const res = await act(action, missionId, allowSwitch);
  if (res.ok) {
    if (action === 'start' && missionId) await chrome.storage.local.set({ lastMissionId: String(missionId) });
    return remember(res);
  }
  if (res.status === 401) return remember(res);
  // A refusal (409 another clock runs, 404 not yours) leaves the state as it was.
  const snap = await refresh();
  return { ...snap, error: res.error, message: res.message };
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
  const run = msg?.type === 'act' ? doAction(msg) : refresh();
  run.then(reply, (e) => reply({ error: 'unavailable', message: String(e?.message ?? e) }));
  return true; // reply asynchronously
});
