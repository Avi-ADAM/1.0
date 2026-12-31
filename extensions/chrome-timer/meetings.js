// The popup's meeting half: the availability switch, how long it lasts, and
// the member's meetings with who is available now. Joining, chat and video are
// on the meetings site; a click on a meeting opens it there.

const $ = (id) => document.getElementById(id);
const t = (key, subs) => chrome.i18n.getMessage(key, subs) || key;
const lang = chrome.i18n.getUILanguage();

/** Minutes to choose from. The site allows up to 20 hours. */
const TIMES = [30, 60, 120, 180, 240, 360, 480, 720];
const DEFAULT_TIME = 60;

let runMessage = () => {};
let current = null;

function timeLabel(minutes) {
  const [value, unit] = minutes < 60 ? [minutes, 'minute'] : [minutes / 60, 'hour'];
  return new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay: 'long' }).format(value);
}
const clock = (iso) => new Date(iso).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
// Each name keeps its own direction inside the sentence.
const names = (list) => list.map((n) => `\u2068${n}\u2069`).join(', ');

async function chosenTime() {
  const { availableMinutes } = await chrome.storage.local.get('availableMinutes');
  return TIMES.includes(availableMinutes) ? availableMinutes : DEFAULT_TIME;
}

const switchTo = (action, durationMinutes) => runMessage({ type: 'meet', action, durationMinutes });
const open = (url) => chrome.tabs.create({ url });

function statusLine(m) {
  switch (m.status) {
    case 'waiting': return t('meetWaiting');
    case 'live': return t('meetLive');
    case 'starting': return t('meetStarting');
    case 'ready': return t('meetReady');
    case 'some': return t('meetSome', [names(m.availableNow)]);
    case 'solo': return t('meetSolo');
    default: return t('meetNone');
  }
}

function meetingItem(m) {
  const li = document.createElement('li');
  const btn = document.createElement('button');
  const name = document.createElement('div');
  name.className = 'name';
  name.append(Object.assign(document.createElement('bdi'), { textContent: m.name }));
  const sub = document.createElement('div');
  sub.className = ['live', 'ready', 'some'].includes(m.status) ? 'sub good' : 'sub';
  sub.textContent = statusLine(m);
  btn.append(name, sub);
  btn.addEventListener('click', () => open(m.url));
  li.append(btn);
  return li;
}

/** Off: how long the next "on" lasts. On: moving its end, with nothing chosen yet. */
async function fillTimes(on) {
  const select = $('availTime');
  const options = TIMES.map((m) => new Option(timeLabel(m), String(m)));
  if (on) options.unshift(new Option(t('availChange'), ''));
  select.replaceChildren(...options);
  select.value = on ? '' : String(await chosenTime());
}

/**
 * @param {any} meet the last answer of /api/meeting-widget, or null to hide the section
 * @param {{ failed: boolean, run: (msg: any) => void }} opts
 */
export function renderMeetings(meet, { failed, run }) {
  runMessage = run;
  current = meet;
  $('meet').hidden = !meet;
  // Chrome cuts a popup at 600px: the two lists share it.
  document.body.classList.toggle('withMeetings', !!meet?.meetings.length);
  $('meetError').hidden = !failed;
  const waiting = meet?.meetings.find((m) => m.status === 'waiting');
  $('waiting').hidden = !waiting;
  if (!meet) return;
  if (waiting) {
    $('waitName').textContent = waiting.name;
    $('waitWho').textContent = names(waiting.availableNow);
  }

  const { on, count, total, until } = meet.availability;
  const none = total === 0;
  $('noMeetings').hidden = !none;
  $('avail').hidden = none;
  $('timeRow').hidden = none;
  $('avail').setAttribute('aria-checked', String(on));
  $('availInfo').textContent = !on ? t('availHint') : until ? t('availUntil', [clock(until)]) : '';
  $('partial').hidden = !on || count === total;
  $('partialInfo').textContent = t('availPartial', [String(count), String(total)]);
  fillTimes(on);
  $('meetList').replaceChildren(...meet.meetings.map(meetingItem));
}

$('avail').addEventListener('click', async () => {
  if (current?.availability.on) switchTo('off');
  else switchTo('on', Number($('availTime').value) || (await chosenTime()));
});
$('availTime').addEventListener('change', async () => {
  const minutes = Number($('availTime').value);
  if (!minutes) return;
  await chrome.storage.local.set({ availableMinutes: minutes });
  if (current?.availability.on) switchTo('extend', minutes);
});
$('availAll').addEventListener('click', async () => switchTo('on', await chosenTime()));
$('openMeeting').addEventListener('click', () => open(current.newUrl));
$('waitJoin').addEventListener('click', () => {
  const m = current?.meetings.find((x) => x.status === 'waiting');
  if (m) open(m.url);
});
