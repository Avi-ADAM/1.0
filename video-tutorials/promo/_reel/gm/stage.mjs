// The filming stage of the golden-meetings reels (part D): the real meetings site (magik-meetings),
// running locally against an in-memory stand-in for its backend. Nothing leaves this computer.
//   const s = await openStage(); const w = s.world({ people: [{ name, pic }], meeting: { name } });
//   const p = await s.phone(w, { lang, me: 0, time: '21:14' }); … ; await s.close();
import { createServer } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch } from '../../../lib.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PROMO = resolve(HERE, '../..');
const SITE = process.env.GM_SITE || resolve(PROMO, '../../../magik-meetings');
const PORT = +(process.env.GM_PORT || 5561);
const SECRET = 'filming-only';
export const W = 360, H = 740;                       // the phone's screen, in CSS px

// Bellefair has no bold, and the bold the browser makes up for it leaves Latin letters hollow
export const THIN = '*{font-synthesis-weight:none!important}';

/** A character's face as a profile picture: the same emoji-in-a-ring the reel draws. */
export const face = (emoji, color) => 'data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${color}"/>` +
  `<text x="50" y="54" font-size="66" text-anchor="middle" dominant-baseline="central" font-family="Segoe UI Emoji">${emoji}</text></svg>`);

const jwt = () => { const b = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${b({ alg: 'HS256', typ: 'JWT' })}.${b({ id: 1, exp: Math.floor(Date.now() / 1000) + 86400 * 30 })}.x`; };

export async function openStage() {
  // A world is one meeting and its people. Ids tell the stand-in which world a call is about, so the
  // reels and languages are filmed side by side on one server: meeting n, people n0, n1, n2…
  const worlds = new Map(); const stage = {};
  const world = w => { const n = 11 + worlds.size; w.people.forEach((u, i) => { u.id = n * 10 + i; }); w.meeting.id = n; w.now ??= Date.now; worlds.set(n, w); return w; };
  const user = u => ({ data: { id: String(u.id), attributes: { username: u.name, email: `${u.id}@example.com`,
    profilePic: { data: u.pic ? { attributes: { url: u.pic } } : null } } } });
  const members = w => w.people.filter(u => u.member !== false);
  const meeting = w => ({ id: String(w.meeting.id), attributes: { desc: null, set: false, isLive: false, pendingStart: false, videoLink: null, ...w.meeting,
    available: members(w).every(u => u.on),
    pgishausers: { data: members(w).map(u => ({ id: `r${u.id}`, attributes: { available: !!u.on, readyForStart: !!u.ready, users_permissions_user: user(u) } })) },
    pgishauserpends: { data: [] },
    startedBy: { data: w.meeting.isLive ? user(members(w)[0]).data : null },
    forum: { data: w.meeting.isLive ? { id: '900', attributes: { messages: { data: (w.messages || []).map((m, i) => ({ id: String(i + 1), attributes: {
      content: m.text, createdAt: m.at, guestName: m.guest || null, users_permissions_user: m.by ? user(w.people.find(u => u.id === m.by)) : { data: null } } })) } } } : null } } });
  const read = (q, arg, w) => {
    const me = w.people.find(u => String(u.id) === String(arg.id ?? arg.uid ?? arg.userId));
    switch (q) {
      case '53GetPendingMeetings': return { pgishauserpends: { data: [] } };
      case '23myUserMeeting': return { pgishausers: { data: [{ id: `r${me.id}`, attributes: { available: !!me.on, availableUntil: me.until || null, readyForStart: false, uid: null,
        users_permissions_user: user(me), pgishas: { data: w.hideMeeting ? [] : [meeting(w)] } } }] } };
      case '59GetMeetingDetails': case '55CheckMeetingStatus': case '172getMeetingMemberIds': return { pgisha: { data: meeting(w) } };
      case '491meetingGuests': return { pgisha: { data: { id: String(w.meeting.id), attributes: { guests: w.guests || [] } } } };
      case '170getMyCoMembers': return { usersPermissionsUser: { data: { id: String(me.id), attributes: { username: me.name, projects_1s: { data: [] } } } } };
      case '465meetingInviteesByIds': return { usersPermissionsUsers: { data: w.people.filter(u => arg.ids.map(String).includes(String(u.id))).map(u => user(u).data) } };
      case '171findUserByExact': return { usersPermissionsUsers: { data: [] } };
      default: console.warn('stage: unanswered query', q); return {};
    }
  };
  const act = (key, params, w, uid) => {
    const me = w.people.find(u => String(u.id) === String(uid));
    if (key === 'toggleOnline') { me.on = params.status; me.until = params.status ? new Date(w.now() + (params.durationMinutes || 60) * 60000).toISOString() : null;
      return { status: params.status, availableUntil: me.until, toast: null }; }
    if (key === 'createNewMeeting') { w.hideMeeting = false; return { meetingId: String(w.meeting.id) }; }
    if (key === 'sendMeetingMessage') return { messageId: '77' };
    return {};
  };
  const fake = createServer((req, res) => {
    let raw = ''; req.on('data', c => raw += c); req.on('end', () => {
      const body = raw ? JSON.parse(raw) : {};
      const uid = /(?:^|;\s*)id=(\d+)/.exec(req.headers.cookie || '')?.[1];
      const w = worlds.get(uid ? Math.floor(uid / 10) : Number(body.data?.arg?.id)) || [...worlds.values()][0];
      let out = { success: true };
      if (req.url === '/api/send') out = { data: read(body.data.queId, body.data.arg || {}, w) };
      else if (req.url === '/api/action') out = { success: true, data: act(body.actionKey, body.params || {}, w, uid) };
      else if (req.url === '/api/guest/message') out = { success: true, messageId: '78', content: body.content };
      res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(out));
    });
  });
  await new Promise(r => fake.listen(0, '127.0.0.1', r));

  const site = spawn(process.execPath, ['--import', pathToFileURL(join(HERE, 'seal.mjs')).href, join(SITE, 'node_modules/vite/bin/vite.js'), 'dev', '--port', String(PORT), '--strictPort'], {
    cwd: SITE, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, NODE_ENV: 'development', TZ: 'Asia/Jerusalem', GM_FAKE: `http://127.0.0.1:${fake.address().port}`,
      VITE_SOCKET_URL: `http://localhost:${PORT}`, MEETINGS_PROXY_SECRET: SECRET, GUEST_INVITE_SECRET: SECRET } });
  let log = ''; site.stdout.on('data', d => log += d); site.stderr.on('data', d => log += d);
  const base = `http://localhost:${PORT}`;
  for (let i = 0; ; i++) {
    try { if ((await fetch(base + '/')).status < 500) break; } catch {}
    if (site.exitCode !== null || i > 120) throw new Error('the meetings site did not start:\n' + log.slice(-3000));
    await new Promise(r => setTimeout(r, 500));
  }
  const browser = await launch();

  /** A phone in someone's hand (or a tablet, by size). me = a person's place in the list, or null for a visitor with no account. */
  async function phone(w, { lang, me = null, time, size = [W, H] }) {
    const mine = me == null ? null : w.people[me];
    const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: size[0] > 500 ? 2 : 3, isMobile: true, hasTouch: true,
      locale: lang === 'he' ? 'he-IL' : 'en-GB', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark' });
    const cookies = [{ name: 'lang', value: lang, url: base }];
    if (mine) cookies.push(...Object.entries({ jwt: jwt(), id: String(mine.id), un: encodeURIComponent(mine.name) }).map(([name, value]) => ({ name, value, url: base })));
    await ctx.addCookies(cookies);
    await ctx.route('**/*', r => { const h = new URL(r.request().url()).hostname; return /^(localhost|127\.0\.0\.1|fonts\.(googleapis|gstatic)\.com)$/.test(h) ? r.continue() : r.abort(); });
    const page = await ctx.newPage();
    let wire = null;
    await page.routeWebSocket(/socket\.io/, ws => {      // the notification server, by hand (engine.io v4 text frames)
      ws.send('0' + JSON.stringify({ sid: 'film', upgrades: [], pingInterval: 9e6, pingTimeout: 9e6, maxPayload: 1e6 }));
      ws.onMessage(m => { if (String(m).startsWith('40')) { ws.send('40{"sid":"film"}'); ws.send('42' + JSON.stringify(['auth_success', { userId: String(mine?.id ?? 'guest'), userType: mine ? 'registered' : 'guest' }])); wire = ws; } });
    });
    const at = hhmm => { const d = new Date(); const [h, m] = hhmm.split(':'); d.setHours(+h, +m, 0, 0); return d; };
    await page.clock.install({ time: at(time) });
    let clock = at(time).getTime(); w.now = () => clock;
    const p = { page, base,
      async open(path) { await page.goto(base + path, { waitUntil: 'networkidle' }); if (lang === 'en') await page.addStyleTag({ content: THIN });
        await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300); },
      /** a notification from the server, exactly as the main site's toggleOnline sends it */
      notify: async metadata => { for (let i = 0; !wire && i < 40; i++) await page.waitForTimeout(150); if (!wire) throw new Error('the page has no socket'); wire.send('42' + JSON.stringify(['notification', { title: {}, body: {}, metadata: { meetingId: String(w.meeting.id), ...metadata } }])); return page.waitForTimeout(450); },
      /** someone switches "available" on or off */
      async turns(i, on) { w.people[i].on = on;
        await p.notify({ type: 'userAvailability', userId: String(w.people[i].id), status: on ? 'online' : 'offline', allOnline: members(w).every(u => u.on) }); },
      async clock(hhmm) { clock = at(hhmm).getTime(); await page.clock.setSystemTime(at(hhmm)); },
      /** let minutes pass, with the page's own timers firing on the way */
      async pass(minutes) { clock += minutes * 60000; await page.clock.fastForward(minutes * 60000); await page.waitForTimeout(350); },
      close: () => ctx.close() };
    return p;
  }

  return Object.assign(stage, { world, phone, roll, base, log: () => log,
    async close() { await browser.close(); fake.close(); if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(site.pid), '/t', '/f']); else site.kill(); } });
}

/** Collects the shots of one reel in one language, with the places the reel will zoom and tap. */
export function roll(reel, lang) {
  const dir = join(PROMO, reel, 'assets/screen', lang); mkdirSync(dir, { recursive: true });
  const boxes = {};
  return {
    async snap(p, name, marks = {}, { full = true } = {}) {
      const y = await p.page.evaluate(() => scrollY); const b = {};
      for (const [k, loc] of Object.entries(marks)) { const r = await (typeof loc === 'string' ? p.page.locator(loc) : loc).first().boundingBox(); if (!r) throw new Error(`${reel}/${lang}/${name}: no "${k}" on screen`);
        b[k] = [r.x, r.y + (full ? y : 0), r.width, r.height].map(v => Math.round(v * 10) / 10); }
      await p.page.screenshot({ path: join(dir, name + '.jpg'), type: 'jpeg', quality: 84, fullPage: full, animations: 'disabled' });
      b.size = await p.page.evaluate(full => [innerWidth, full ? document.documentElement.scrollHeight : innerHeight], full);
      boxes[name] = b;
    },
    done() { writeFileSync(join(dir, 'screens.js'), `// written by promo/_reel/gm/shoot.mjs: the real site's screens, places in CSS px\nwindow.SCREENS = ${JSON.stringify(boxes, null, 1)};\n`); console.log(`${reel} ${lang}: ${Object.keys(boxes).length} screens`); }
  };
}
