// Renders the Chrome Web Store images from the real popup, fed sample data
// through a stand-in `chrome` API: screenshots (1280x800), the small promo
// tile (440x280) and the marquee (1400x560). Output: store/assets/.
//
//   node extensions/chrome-timer/store/build-assets.mjs
//
// Needs the repo's Playwright Chromium (`npx playwright install chromium`).
import { chromium } from 'playwright';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const STORE = path.dirname(fileURLToPath(import.meta.url));
const EXT = path.dirname(STORE);
const OUT = path.join(STORE, 'assets');
const HOST = 'http://ext.local';

const ago = (min) => new Date(Date.now() - min * 60000).toISOString();

/** Sample missions per locale: plausible, invented, no real member's data. */
const SAMPLE = {
  en: {
    running: { missionName: 'Landing page redesign', projectName: 'Olive Grove Co-op', runningSince: ago(47) },
    others: [
      { missionName: 'Weekly supplier calls', projectName: 'Olive Grove Co-op', unsavedHours: 1.5 },
      { missionName: 'Product photos for the shop', projectName: 'Clay & Kiln Studio', unsavedHours: 0 },
      { missionName: 'Bookkeeping - November', projectName: 'Neighbourhood Bike Repair', unsavedHours: 0.75 }
    ]
  },
  he: {
    running: { missionName: 'עיצוב מחדש של דף הנחיתה', projectName: 'קואופרטיב כרם הזיתים', runningSince: ago(47) },
    others: [
      { missionName: 'שיחות שבועיות עם ספקים', projectName: 'קואופרטיב כרם הזיתים', unsavedHours: 1.5 },
      { missionName: 'צילומי מוצרים לחנות', projectName: 'סטודיו חומר ותנור', unsavedHours: 0 },
      { missionName: 'הנהלת חשבונות - נובמבר', projectName: 'תיקון אופניים שכונתי', unsavedHours: 0.75 }
    ]
  }
};

function snapshotFor(scene, lang) {
  const s = SAMPLE[lang];
  const missions = s.others.map((m, i) => ({ ...m, missionId: String(i + 2), running: false }));
  if (scene === 'idle') return { state: { running: null, missions }, readAt: Date.now() };
  if (scene === 'signedOut') return { signedOut: true, state: null, readAt: Date.now() };
  const running = { ...s.running, missionId: '1', running: true, unsavedHours: 0 };
  return { state: { running, missions: [running, ...missions] }, readAt: Date.now() };
}

/** A stand-in for the parts of `chrome.*` the popup touches. */
function chromeStub({ messages, lang, dir, snapshot }) {
  const fill = (key, subs = []) => {
    const e = messages[key];
    if (!e) return '';
    let msg = e.message;
    for (const [name, p] of Object.entries(e.placeholders ?? {})) {
      const v = p.content.replace(/\$(\d)/g, (_, n) => subs[Number(n) - 1] ?? '');
      msg = msg.replace(new RegExp(`\\$${name}\\$`, 'gi'), v);
    }
    return msg;
  };
  window.chrome = {
    i18n: {
      getMessage: (k, subs) => (k === '@@bidi_dir' ? dir : fill(k, [].concat(subs ?? []))),
      getUILanguage: () => lang
    },
    runtime: { sendMessage: async () => snapshot },
    storage: { sync: { get: async () => ({}) } },
    tabs: { create: () => {} }
  };
}

async function shootPopup(browser, { scene, lang, confirm = false }) {
  const messages = JSON.parse(await readFile(path.join(EXT, '_locales', lang, 'messages.json'), 'utf8'));
  const dir = lang === 'he' || lang === 'ar' ? 'rtl' : 'ltr';
  const page = await browser.newPage({ viewport: { width: 320, height: 600 }, deviceScaleFactor: 2, colorScheme: 'light' });
  await page.route(`${HOST}/**`, async (route) => {
    const rel = decodeURIComponent(new URL(route.request().url()).pathname).slice(1);
    const type = rel.endsWith('.js') ? 'text/javascript' : rel.endsWith('.css') ? 'text/css' : 'text/html';
    route.fulfill({ body: await readFile(path.join(EXT, rel)), contentType: type });
  });
  await page.addInitScript(chromeStub, { messages, lang, dir, snapshot: snapshotFor(scene, lang) });
  await page.goto(`${HOST}/popup.html`);
  await page.waitForSelector('#loading[hidden]', { state: 'attached' });
  if (confirm) {
    await page.locator('#list button.start').first().click();
    await page.waitForSelector('#confirm:not([hidden])');
  }
  await page.addStyleTag({ content: 'html,body{background:#fff}' });
  const buf = await page.locator('body').screenshot();
  await page.close();
  return `data:image/png;base64,${buf.toString('base64')}`;
}

const png = async (file) => `data:image/png;base64,${(await readFile(file)).toString('base64')}`;
const coin = () => png(path.join(EXT, 'icons', 'icon128.png'));
// The promo tiles draw the coin larger than 128px: the site's 512px logo.
const coinLarge = () => png(path.join(EXT, '..', '..', 'static', 'coin-logo.png'));

const FRAME_CSS = `
  *{box-sizing:border-box;margin:0}
  body{font-family:'Segoe UI',system-ui,Arial,sans-serif;color:#1f2328;
    background:radial-gradient(circle at 80% 20%,#fff7df 0,#f3e2b3 45%,#d8b765 100%);overflow:hidden}
  .gold{color:#a8781a}
`;

function shotHtml({ popup, title, sub, coinSrc, dir = 'ltr' }) {
  return `<!doctype html><html dir="${dir}"><head><meta charset="utf-8"><style>${FRAME_CSS}
    .wrap{width:1280px;height:800px;display:flex;align-items:center;gap:72px;padding:0 96px}
    .copy{flex:1}
    .brand{display:flex;align-items:center;gap:14px;font-size:24px;font-weight:700;margin-bottom:36px}
    .brand img{width:56px;height:56px}
    h1{font-size:52px;line-height:1.12;font-weight:800;letter-spacing:-.5px;margin-bottom:22px}
    p{font-size:24px;line-height:1.45;color:#4b4f56;max-width:520px}
    .win{width:fit-content;border-radius:14px;background:#fff;box-shadow:0 30px 60px rgba(80,55,0,.28),0 0 0 1px rgba(0,0,0,.06);overflow:hidden}
    .bar{height:44px;background:#eceef1;display:flex;align-items:center;justify-content:flex-end;gap:10px;padding:0 14px;border-bottom:1px solid #dcdfe3}
    .bar .pill{flex:1;height:26px;border-radius:13px;background:#fff}
    .bar img{width:24px;height:24px}
    .win>img.p{display:block;width:auto;height:auto;max-width:420px;max-height:690px}
  </style></head><body><div class="wrap">
    <div class="copy">
      <div class="brand" dir="ltr"><img src="${coinSrc}">1lev1 <span class="gold">Timer</span></div>
      <h1>${title}</h1><p>${sub}</p>
    </div>
    <div class="win"><div class="bar"><div class="pill"></div><img src="${coinSrc}"></div><img class="p" src="${popup}"></div>
  </div></body></html>`;
}

function promoHtml({ w, h, coinSrc, big }) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${FRAME_CSS}
    .wrap{width:${w}px;height:${h}px;display:flex;align-items:center;gap:${big ? 56 : 22}px;padding:0 ${big ? 110 : 30}px}
    img{width:${big ? 300 : 132}px;height:${big ? 300 : 132}px}
    h1{font-size:${big ? 76 : 38}px;font-weight:800;line-height:1.05;letter-spacing:-.5px}
    p{font-size:${big ? 32 : 17}px;line-height:1.35;color:#4b4f56;margin-top:${big ? 18 : 10}px}
  </style></head><body><div class="wrap"><img src="${coinSrc}"><div>
    <h1>1lev1 <span class="gold">Timer</span></h1>
    <p>Start and stop your<br>mission timer in one click.</p>
  </div></div></body></html>`;
}

async function render(browser, html, w, h, file) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  // The store wants 24-bit images: no alpha channel.
  await page.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 92 });
  await page.close();
  console.log('wrote', file);
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const coinSrc = await coin();
const coinBig = await coinLarge();

const SHOTS = [
  { file: 'screenshot-1-running.jpg', scene: 'running', lang: 'en',
    title: 'See at a glance that your clock is running', sub: 'A gold heart and the session length on the toolbar while a mission timer runs.' },
  { file: 'screenshot-2-start.jpg', scene: 'idle', lang: 'en',
    title: 'Start any mission in one click', sub: 'Every mission you hold in your rikmas, with the hours not saved yet. Alt+Shift+T starts the last one.' },
  { file: 'screenshot-3-switch.jpg', scene: 'running', lang: 'en', confirm: true,
    title: 'Switch missions without losing time', sub: 'One timer at a time: switching stops the running clock first, after you confirm.' },
  { file: 'screenshot-4-hebrew.jpg', scene: 'running', lang: 'he', dir: 'rtl',
    title: 'מדבר את השפה שלך', sub: 'עברית, אנגלית, ערבית, רוסית, ספרדית, צרפתית וסינית - לפי שפת הדפדפן.' }
];
for (const s of SHOTS) {
  const popup = await shootPopup(browser, s);
  await render(browser, shotHtml({ ...s, popup, coinSrc }), 1280, 800, s.file);
}
await render(browser, promoHtml({ w: 440, h: 280, coinSrc: coinBig, big: false }), 440, 280, 'promo-small-440x280.jpg');
await render(browser, promoHtml({ w: 1400, h: 560, coinSrc: coinBig, big: true }), 1400, 560, 'promo-marquee-1400x560.jpg');
await browser.close();
