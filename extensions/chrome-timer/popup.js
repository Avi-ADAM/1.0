import { getOrigin } from './api.js';
import { renderMeetings } from './meetings.js';
import { searchMissions } from './search.js';

const $ = (id) => document.getElementById(id);
const t = (key, subs) => chrome.i18n.getMessage(key, subs) || key;

document.documentElement.dir = chrome.i18n.getMessage('@@bidi_dir') || 'ltr';
document.documentElement.lang = chrome.i18n.getUILanguage();
for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
for (const el of document.querySelectorAll('[data-i18n-title]')) el.title = t(el.dataset.i18nTitle);
for (const el of document.querySelectorAll('[data-i18n-placeholder]')) {
  el.placeholder = t(el.dataset.i18nPlaceholder);
  el.setAttribute('aria-label', el.placeholder);
}
for (const el of document.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));

let clockTimer = null;
let pendingSwitch = null;
// What the list shows: the missions that can be started, and the one running.
let shown = { others: [], running: null };

/** From this many missions the list gets a search field; fewer are seen at a glance. */
const SEARCH_FROM = 6;

function send(msg) {
  return chrome.runtime.sendMessage(msg);
}

function hms(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function hoursLabel(h) {
  return t('unsavedHours', [String(Math.round(h * 100) / 100)]);
}

function setBusy(busy) {
  for (const b of document.querySelectorAll('button, select')) b.disabled = busy;
}

function render(snap) {
  $('loading').hidden = true;
  clearInterval(clockTimer);
  const err = snap?.message || (snap?.error && snap.error !== 'signedOut' ? t(snap.error === 'offline' ? 'offline' : 'unavailable') : '');
  $('error').textContent = err;
  // Signed out has its own panel; the server's line would only repeat it, in English.
  $('error').hidden = !err || snap?.error === 'otherRunning' || !!snap?.signedOut;

  const signedOut = !!snap?.signedOut;
  $('signedOut').hidden = !signedOut;
  renderMeetings(signedOut ? null : snap?.meet, { failed: !!snap?.meetError, run });
  const state = snap?.state;
  const running = state?.running ?? null;
  $('running').hidden = !running;
  $('idle').hidden = signedOut || !state || !!running;
  $('listWrap').hidden = signedOut || !state;
  if (!state) return;

  if (running) {
    $('runName').textContent = running.missionName;
    $('runRikma').textContent = running.projectName;
    // The clock shows this session; the hours already on the unsaved timer
    // before it are in the list line.
    const since = new Date(running.runningSince ?? Date.now()).getTime();
    const tickClock = () => ($('runClock').textContent = hms(Date.now() - since));
    tickClock();
    clockTimer = setInterval(tickClock, 1000);
  }

  $('empty').hidden = state.missions.length > 0;
  shown = { others: state.missions.filter((m) => !m.running), running };
  // Counted over all of them, so starting one does not take the field away.
  const long = state.missions.length >= SEARCH_FROM;
  const wasHidden = $('search').hidden;
  $('search').hidden = !long;
  $('listLabel').hidden = long;
  document.body.classList.toggle('longList', long);
  if (!long) $('search').value = '';
  else if (wasHidden) $('search').focus();
  renderList();
}

/** The missions that fit the search, or all of them. */
function renderList() {
  const { others, running } = shown;
  const found = searchMissions(others, $('search').value);
  $('noMatch').hidden = found.length > 0 || !others.length;
  const list = $('list');
  list.replaceChildren();
  list.scrollTop = 0;
  for (const m of found) {
    const li = document.createElement('li');
    const text = document.createElement('div');
    text.className = 'text';
    const name = document.createElement('div');
    name.className = 'name';
    // <bdi>: the name keeps its own direction, the line keeps the popup's side.
    name.append(Object.assign(document.createElement('bdi'), { textContent: m.missionName }));
    const sub = document.createElement('div');
    sub.className = 'sub';
    sub.textContent = m.unsavedHours > 0 ? `${m.projectName} · ${hoursLabel(m.unsavedHours)}` : m.projectName;
    text.append(name, sub);
    const btn = document.createElement('button');
    btn.className = 'start';
    btn.textContent = t('start');
    btn.addEventListener('click', () => start(m, running));
    li.append(text, btn);
    list.append(li);
  }
}

async function run(msg) {
  setBusy(true);
  try {
    render(await send(msg));
  } finally {
    setBusy(false);
  }
}

function start(mission, running) {
  if (running) {
    pendingSwitch = mission;
    $('confirmText').textContent = t('switchQuestion', [running.missionName, mission.missionName]);
    $('confirm').hidden = false;
    return;
  }
  startNow({ missionId: mission.missionId });
}

/** The search has done its work once a mission starts: the list is whole again. */
function startNow(params) {
  $('search').value = '';
  run({ type: 'act', action: 'start', ...params });
}

$('confirmYes').addEventListener('click', () => {
  const m = pendingSwitch;
  pendingSwitch = null;
  $('confirm').hidden = true;
  if (m) startNow({ missionId: m.missionId, allowSwitch: true });
});
$('confirmNo').addEventListener('click', () => {
  pendingSwitch = null;
  $('confirm').hidden = true;
});
$('search').addEventListener('input', renderList);
$('search').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing) return;
  // Hours are equity: Enter starts a mission only when the search left just one.
  const found = searchMissions(shown.others, $('search').value);
  if ($('search').value.trim() && found.length === 1 && !$('stop').disabled) start(found[0], shown.running);
});
$('stop').addEventListener('click', () => run({ type: 'act', action: 'stop' }));
$('refresh').addEventListener('click', () => run({ type: 'refresh' }));
$('signIn').addEventListener('click', async () => chrome.tabs.create({ url: `${await getOrigin()}/login` }));
$('openSite').addEventListener('click', async (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: `${await getOrigin()}/lev` });
});

run({ type: 'refresh' });
