// Films the real meetings site for the golden-meetings reels (G1-G6 in VIDEOS_TO_PREPARE.md):
//   node promo/_reel/gm/shoot.mjs             every reel, Hebrew and English
//   node promo/_reel/gm/shoot.mjs g3-forgot   only that one
// -> promo/<reel>/assets/screen/<lang>/<shot>.jpg + screens.js. Needs the magik-meetings repo next to this one.
import { openStage, roll as openRoll, face, W } from './stage.mjs';
import { openCard } from './card.mjs';

const only = process.argv.slice(2);
const L = (he, en) => ({ he, en });
const cast = (lang, list) => list.map(([name, emoji, color]) => ({ name: name[lang], pic: face(emoji, color) }));
const rows = p => p.page.locator('aside .space-y-3 > div');
const toast = p => p.page.locator('[data-sonner-toast]');
const quiet = async p => { await p.page.evaluate(() => document.querySelectorAll('[data-sonner-toast] [data-close-button]').forEach(b => b.click())); await p.page.waitForTimeout(500); };
// a press straight on the element: Playwright's own click waits for animation frames, and with ten phones
// open at once a page in the back may not get any
const press = async (l, wait = 0) => { await l.evaluate(e => e.click()); if (wait) await l.page().waitForTimeout(wait); };
const pill = '.gm-controls > .gm-pill', sw = '.gm-controls > .gm-pill .gm-switch';

// "each one switches on when free": shared by G1, G2, G4. turns = [shot, clock, [who, on]…]
async function lighting(s, roll, w, lang, me, start, turns) {
  const list = await s.phone(w, { lang, me, time: start });
  await list.open('/meeting');
  await roll.snap(list, 'list-off', { pill, sw });
  await press(list.page.locator(sw), 500); await quiet(list);
  await roll.snap(list, 'list-on', { pill, sw });
  await list.close();
  w.people.forEach(u => { u.on = false; u.until = null; });
  const p = await s.phone(w, { lang, me, time: start });
  await p.open('/meeting/' + w.meeting.id);
  const marks = () => Object.fromEntries(w.people.map((_, i) => ['r' + i, rows(p).nth(i)]));
  await roll.snap(p, 'room-0', marks(), { full: false });
  for (const [shot, clock, ...who] of turns) {
    await p.clock(clock);
    for (const [i, on] of who) await p.turns(i, on);
    const all = w.people.every(u => u.on);
    await roll.snap(p, shot, all ? { ...marks(), toast: toast(p) } : marks(), { full: false });
  }
  await p.close();
}

const REELS = {
  'g1-wednesday': async (s, roll, lang) => {
    const w = s.world({ meeting: { name: L('הפודקאסט שלנו', 'Our podcast')[lang] },
      people: cast(lang, [[L('דני', 'Dan'), '🧔', '#f59e0b'], [L('נועה', 'Noa'), '👩‍🦱', '#a78bfa'], [L('עומר', 'Omer'), '👨‍🦰', '#34d399']]) });
    await lighting(s, roll, w, lang, 1, '12:30', [['room-1', '08:10', [0, true]], ['room-2', '12:40', [0, false], [1, true]], ['room-3', '17:20', [1, false], [2, true]],
      ['room-4', '21:02', [2, false], [0, true]], ['room-5', '21:09', [1, true]], ['room-6', '21:14', [2, true]]]);
  },
  'g2-when': async (s, roll, lang) => {
    const w = s.world({ meeting: { name: L('ישיבת שותפים', 'Partners’ meeting')[lang] },
      people: cast(lang, [[L('גיא', 'Guy'), '🥵', '#f59e0b'], [L('מיכל', 'Michal'), '🥱', '#a78bfa'], [L('אלון', 'Alon'), '😎', '#34d399'], [L('רותם', 'Ruth'), '😊', '#60a5fa']]) });
    await lighting(s, roll, w, lang, 2, '23:10', [['room-1', '06:50', [0, true]], ['room-2', '08:40', [0, false], [1, true]], ['room-3', '23:10', [1, false], [2, true]],
      ['room-4', '20:31', [2, false], [3, true], [0, true]], ['room-5', '20:44', [1, true]], ['room-6', '20:52', [2, true]]]);
  },
  'g3-forgot': async (s, roll, lang) => {
    const w = s.world({ meeting: { name: L('ישיבת צוות', 'Team meeting')[lang] },
      people: cast(lang, [[L('איתי', 'Itai'), '😄', '#f59e0b'], [L('ליאת', 'Liat'), '👩‍💼', '#a78bfa'], [L('ברק', 'Barak'), '🧑‍💻', '#34d399']]) });
    const p = await s.phone(w, { lang, me: 0, time: '09:00' });
    const pick = '.gm-controls .gm-select', extend = p.page.locator('.gm-autooff .gm-btn');
    await p.open('/meeting');
    await roll.snap(p, 'off', { pill, sw, pick });
    await press(p.page.locator(sw), 500); await quiet(p);
    await roll.snap(p, 'on-60', { pill, sw, pick, extend });
    await p.pass(1); await roll.snap(p, 'on-59', { pill, pick, extend });
    await p.pass(29); await roll.snap(p, 'on-30', { pill, pick, extend });
    await p.pass(28); await roll.snap(p, 'on-2', { pill, pick, extend });
    await p.pass(2.3); await roll.snap(p, 'ended', { pill, pick, toast: toast(p) }, { full: false });
    await p.clock('10:30'); await quiet(p);
    await p.page.locator(pick).selectOption('120'); await p.page.waitForTimeout(200);
    await roll.snap(p, 'pick-120', { pill, sw, pick });
    await p.page.locator(pick).selectOption('60');
    await press(p.page.locator(sw), 500); await quiet(p);
    await p.pass(55); await roll.snap(p, 'again-5', { pill, pick, extend });
    await press(extend, 600);
    await roll.snap(p, 'extended', { pill, pick, extend, toast: toast(p) }, { full: false });
    await p.close();
  },
  'g4-2340': async (s, roll, lang) => {
    const w = s.world({ meeting: { name: L('הרעיון שלנו', 'Our idea')[lang] }, people: cast(lang, [[L('יעל', 'Yael'), '👩‍⚕️', '#f472b6'], [L('נדב', 'Nadav'), '🧔', '#60a5fa']]) });
    await lighting(s, roll, w, lang, 0, '14:00', [['room-1', '05:00', [1, true]], ['room-2', '14:00', [1, false], [0, true]], ['room-3', '23:32', [0, false], [1, true]], ['room-4', '23:40', [0, true]]]);
  },
  'g5-grandma': async (s, roll, lang) => {
    const gran = L('סבתא רחל', 'Grandma Rachel')[lang], ask = L('מי אוכל אצלי בשישי?', 'Who’s eating at my place on Friday?')[lang];
    const w = s.world({ meeting: { name: L('פגישה משפחתית', 'Family meeting')[lang] },
      people: cast(lang, [[L('עידו', 'Ido'), '👦', '#60a5fa'], [L('אמא', 'Mom'), '👩', '#f472b6'], [L('דוד משה', 'Uncle Moshe'), '👨‍🦳', '#34d399']]) });
    w.people.forEach(u => { u.on = true; }); const now = new Date(); now.setHours(18, 2, 0, 0);
    // the grandson invites her from the meeting's page: a personal link, by WhatsApp (she has no email)
    const host = await s.phone(w, { lang, me: 0, time: '18:05' });
    await host.open('/meeting/' + w.meeting.id);
    const panel = host.page.locator('aside .border-orange-500\\/25'), tel = panel.locator('input[type=tel]'), wa = panel.locator('button').nth(1), link = panel.locator('input[readonly]');
    const down = () => panel.evaluate(e => { const a = e.closest('aside'); a.scrollTop = e.getBoundingClientRect().top - a.getBoundingClientRect().top + a.scrollTop - 8; });
    await down(); await roll.snap(host, 'invite-0', { panel, tel, wa }, { full: false });
    await tel.fill(L('050-555-0123', '+1 415 555 0123')[lang]); await roll.snap(host, 'invite-1', { panel, tel, wa }, { full: false });
    await host.page.evaluate(() => { window.open = () => null; });       // WhatsApp itself is drawn in the reel
    await press(wa); await link.waitFor(); await host.page.waitForTimeout(400);
    const url = await link.inputValue(); await link.evaluate(e => { e.value = e.value.replace(location.origin, 'https://meetings.1lev1.com'); });
    await down(); await roll.snap(host, 'invite-2', { panel, link }, { full: false });
    // her tablet: no account, only a name
    w.meeting.isLive = true; w.meeting.videoLink = 'https://meet.google.com/abc-defg-hij';
    w.messages = [{ by: w.people[1].id, text: L('כולם פה?', 'Is everyone here?')[lang], at: now.toISOString() }];
    const her = await s.phone(w, { lang, time: '18:06', size: [600, 900] });
    await her.open(new URL(url).pathname);
    const name = her.page.locator('#displayName'), join = her.page.locator('form button[type=submit]');
    await roll.snap(her, 'join-0', { name, join }, { full: false });
    await name.fill(gran); await roll.snap(her, 'join-1', { name, join }, { full: false });
    await press(join); await her.page.waitForURL(/\/meeting\/\d+/); await her.page.waitForTimeout(1200); await quiet(her);
    const box = her.page.locator('section form input'), send = her.page.locator('section form button[type=submit]');
    const low = () => her.page.evaluate(() => scrollTo(0, 1e5)); await low();
    await roll.snap(her, 'inside-0', { box, send }, { full: false });
    await box.fill(ask); await low(); await roll.snap(her, 'inside-1', { box, send }, { full: false });
    await press(send, 700); await low();
    await roll.snap(her, 'inside-2', { msg: her.page.locator('section .rounded-2xl.p-3').last() }, { full: false });
    await her.close();
    // and what the family sees
    await host.notify({ type: 'guestJoined', guestName: gran, sessionId: 'g1', joinedAt: await host.page.evaluate(() => new Date().toISOString()) });
    await host.page.locator('aside').evaluate(a => { a.scrollTop = 0; });
    await roll.snap(host, 'host-1', { toast: toast(host) }, { full: false });
    await host.close();
  },
  'g6-candidate': async (s, roll, lang) => {
    const card = await s.card(lang, [W, 740]);
    await roll.snap(card, 'card', { link: 'a.gm-link', name: 'a.gm-link' }, { full: false });
    const href = new URL(await card.page.locator('a.gm-link').getAttribute('href')); await card.close();
    const w = s.world({ hideMeeting: true, meeting: { name: href.searchParams.get('title') },
      people: cast(lang, [[L('שירה', 'Shira'), '👩‍🦰', '#f472b6'], [L('אורי', 'Ori'), '😌', '#60a5fa']]) });
    const p = await s.phone(w, { lang, me: 0, time: '11:20' });
    // the link's own words, with the ids of this stage
    href.searchParams.set('with', String(w.people[1].id));
    await p.open(href.pathname + href.search); await p.page.waitForTimeout(900);
    const title = p.page.locator('.textinput').first(), who = p.page.locator('.multiselect').first(), create = p.page.locator('button[name=button]').last();
    await roll.snap(p, 'form', {}, { full: false });
    await create.evaluate(e => e.scrollIntoView({ block: 'end' })); await p.page.waitForTimeout(300);
    await roll.snap(p, 'form-2', { title, who, create }, { full: false });
    await press(create, 1500); await quiet(p);
    await p.open('/meeting'); await roll.snap(p, 'created', { pill });
    await p.close();
  },
};

const wants = n => !only.length || only.includes(n);
const t0 = Date.now(), [s, c] = await Promise.all([openStage(), wants('g6-candidate') ? openCard() : null]); let failed = 0; s.card = c?.card;
try {
  console.log(`site up after ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  await Promise.all(Object.entries(REELS).filter(([n]) => wants(n)).flatMap(([n, film]) => ['he', 'en'].map(async lang => {
    const roll = openRoll(n, lang);
    try { await film(s, roll, lang); roll.done(); } catch (e) { failed++; console.error(`${n} ${lang} FAILED:`, e.message.split('\n').slice(0, 6).join('\n')); }
  })));
} finally { await s.close(); await c?.close(); }
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)}s`); process.exit(failed ? 1 : 0);
