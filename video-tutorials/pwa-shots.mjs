// npm run pwa:shots [-- --lang he] [--only rikma,lev] [--icons]   (from the repo root)
//
// Retakes the pictures the installed app shows: the install dialog's
// screenshots and the shortcut icons. What to photograph is
// src/lib/pwa/registry.js; this file only knows how. Needs the dev server on
// 5173 and the test accounts signed in (npm run login -- sup1 sup2).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { launch, sessionInfo, parseArgs, ROOT } from './lib.mjs';
import {
  DEMO_RIKMA, SCREENSHOTS, SHORTCUTS, SHORTCUT_ICON_SIZES, SHOT_LOCALES, SHOT_VIEWPORT,
  shortcutIconPath, shotPath
} from '../src/lib/pwa/registry.js';

const REPO = join(ROOT, '..');
const { opt } = parseArgs(process.argv.slice(2));
const PARALLEL = 3;
const LOCALE = { he: 'he-IL', en: 'en-US' };

/** `/pwa/…` → a file under static/, with its folder made. */
function target(urlPath) {
  const file = join(REPO, 'static', urlPath);
  mkdirSync(dirname(file), { recursive: true });
  return file;
}

// ── demo texts ──────────────────────────────────────────────────────────────
// The demo rikma was recorded in Hebrew under a dated name, by accounts called
// "Claude Tester" that also belong to rikmas made by automated tests. The
// pictures tell the bakery's story, so those texts are swapped in what the
// server answers — before the page draws, so initials and the coin's curved
// name come out right too. Nothing is written back.
const flow = JSON.parse(readFileSync(join(ROOT, 'flows/rikma-tour.json'), 'utf8')).vars;
const plain = s => s.replace(/\s*\([^)]*\$\{RUN\}\)/, '');
const PEOPLE = { 'קלוד בודק 2': { he: 'נועה', en: 'Noa' }, 'קלוד בודק': { he: 'דניאל', en: 'Daniel' } };
// The public pages show what members wrote in Hebrew. The English pictures give
// what is in view its English; a line that appears later stays in Hebrew until
// it is added here. The left side is a pattern.
const REST = '(?:[^"\\\\<]|\\\\.)*'; // to the end of the text, in JSON as in HTML
const PUBLIC_EN = [
  ['קרטון פירות וירקות מהחקלאי אליי', 'A crate of fruit and vegetables, straight from the farmer'],
  ['כרכום, נוף כנרת, טבריה', 'Karkom, Nof Kinneret, Tiberias'],
  ['קנייה ואיסוף בחנות', 'Buy online, collect at the shop'],
  ['משלוח מכולת עד הבית בלילה', 'Groceries to your door at night'],
  ['"טבריה"', '"Tiberias"'],
  ['>\\s*טבריה\\s*<', '>Tiberias<'],
  ['הדרכת הורים', 'Guidance for parents'],
  ['טיפול פסיכולוגי למבוגרים', 'Therapy for adults'],
  ['טיפול פסיכולוגי לבני נוער', 'Therapy for teenagers'],
  ['שדרוג אחסון ל-5GB', 'Storage upgrade to 5GB'],
  ['חבילת (\\d+) קרדיטים', '$1 credits'],
  ['ספר: נושכת שפה', 'Book: Biting Her Lip'],
  ['נושכת שפה', 'Biting Her Lip'],
  ['ספרים', 'Books'],
  ['תרבות', 'Culture'],
  ['חולצה לבנה BARVIS סלים פיט – 100% כותנה', 'White shirt BARVIS, slim fit, 100% cotton'],
  ['חולצה לבנה', 'White shirt'], // the other shirts: the same word again, so they are left out
  ['קרדיגן LORENS מכופתר', 'Cardigan LORENS, buttoned'],
  ['סריג LORENS צווארון עגול', 'Sweater LORENS, crew neck'],
  ['חליפה LOUIS', 'Suit LOUIS'],
  ['חנות בגדי גברים – חולצות לבנות ואביזרים', 'Men’s clothing: white shirts and accessories'],
  ['להאיר את האור - קליפ', 'Light Up the Light, a music video'],
  ['הסכמה עולמית על שלום וביטחון', 'A worldwide agreement on peace and security'],
  ['לבסס הסכמה בסיסית בין כל בני האדם שלא לפעול בכוח ואלימות', 'A basic agreement between all people not to act with force or violence'],
  [`1💗1 — הרקמה שבונה את האתר${REST}`, '1💗1, the rikma that builds the site. The first rikma here, and the one that builds and maintains 1lev1.com itself.'],
  [`Event by Click מוכרת${REST}`, 'Event by Click sells designed landing pages and subscriptions to businesses and event organisers, and already has paying customers. We are looking for a partner who will bring new ones.'],
  ['גיבוש סילבוס ותכני הכשרה', 'Syllabus and training content'],
  ['"שיווק"', '"Marketing"'],
  ['>\\s*שיווק\\s*<', '>Marketing<'],
  ['שימור לקוחות', 'Customer retention'],
  ['פסיכואנליטיקאי', 'Psychoanalyst'],
  ['כתיבה טכנית', 'Technical writing'],
  ['משאבי אנוש', 'Human resources'],
  ['חשבונאות', 'Accounting']
];
/** @returns {[RegExp, string][]} longest first, so a name never eats part of a longer one */
function demoTexts(lang) {
  const say = key => plain(flow[key][lang]);
  const literal = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stamp = '\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}';
  const swaps = [
    [`(?:בדיקה אוטומטית|בדיקת שניים) ${stamp}`, say('rikmaName')],
    [`משימה (?:שתישאר פתוחה|לארכוב) ${stamp}`, say('missionName')],
    ['משאב בדיקה|תנור אבן \\(בדיקה\\)', say('resourceName')],
    [' ?\\(הדגמה [\\d ]+\\)', ''],
    ...Object.entries(PEOPLE).map(([from, to]) => [literal(from), to[lang]])
  ];
  if (lang !== 'he') {
    for (const v of Object.values(flow)) if (v?.he && v?.[lang]) swaps.push([literal(plain(v.he)), plain(v[lang])]);
    swaps.push(...PUBLIC_EN);
  }
  return swaps.sort((a, b) => b[0].length - a[0].length).map(([from, to]) => [new RegExp(from, 'g'), to]);
}

/** Every page, `__data.json` and API answer of this context passes through the swaps. */
async function swapTexts(ctx, lang) {
  const rules = demoTexts(lang);
  await ctx.route(
    url => !/^\/(?:src|node_modules|@|\.svelte-kit|_app)/.test(url.pathname) && url.hostname.endsWith('localhost'),
    async route => {
      if (!['document', 'fetch', 'xhr'].includes(route.request().resourceType())) return route.fallback();
      try {
        // Only browsers resolve `sup1.localhost`; node asks localhost under that name.
        const url = new URL(route.request().url());
        const headers = { ...(await route.request().allHeaders()), host: url.host };
        url.hostname = 'localhost';
        const response = await route.fetch({ url: url.href, headers, maxRedirects: 0 });
        if (response.status() >= 300 || !/json|html|text/.test(response.headers()['content-type'] ?? '')) {
          return await route.fulfill({ response });
        }
        const body = rules.reduce((t, [re, to]) => t.replace(re, to), await response.text());
        await route.fulfill({ response, body });
      } catch {
        await route.abort().catch(() => {}); // the page closed under it
      }
    }
  );
}

// The heart also suggests open missions of other rikmas, written in Hebrew. In
// another language those coins get a title from the bakery's world.
const COIN_TITLES = ['Morning deliveries', 'Photos for the shop', 'Flyer design', 'Baking workshop', 'Market stall'];
/** Runs in the page; answers how many were still in Hebrew. */
function retitleCoins(titles) {
  const hebrew = [...document.querySelectorAll('.coin .title')].filter(e => /[\u0590-\u05FF]/.test(e.textContent));
  hebrew.forEach((el, i) => (el.textContent = titles[i % titles.length]));
  return hebrew.length;
}

// ── screenshots ─────────────────────────────────────────────────────────────
/** Loaded = no spinner or placeholder in view, and every picture in view has arrived. */
async function settled(page, shot, name) {
  await page
    .waitForFunction(ready => {
      const seen = e => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
      };
      return (
        (!ready || document.querySelector(ready)) &&
        ![...document.querySelectorAll('.spinner, .loading-dot, .animate-pulse.rounded-xl, .map-overlay')].some(seen) &&
        [...document.images].filter(seen).every(i => i.complete)
      );
    }, shot.ready ?? null, { timeout: 40000 })
    .catch(() => console.warn(`! ${name}: still loading after 40s, taken as it is`));
}

/** Runs in the page: a shop with ten white shirts is one card in the picture. */
function keepOneOfEach(titles) {
  const kinds = new Set();
  for (const title of document.querySelectorAll(titles)) {
    const card = title.closest('.card');
    if (getComputedStyle(card).display === 'none') continue;
    const kind = title.textContent.trim().split(/\s+/)[0];
    if (kinds.has(kind)) card.style.display = 'none';
    kinds.add(kind);
  }
}

async function shoot(browser, shot, lang) {
  const s = sessionInfo(shot.session);
  const { width, height, scale } = SHOT_VIEWPORT[shot.form];
  const phone = shot.form === 'narrow';
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    isMobile: phone,
    hasTouch: phone,
    locale: LOCALE[lang],
    timezoneId: 'Asia/Jerusalem',
    colorScheme: 'light',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    ...(s.anonymous ? {} : { storageState: s.statePath })
  });
  await ctx.addCookies([{ name: 'lang', value: lang, domain: s.host, path: '/' }]);
  await ctx.addInitScript(id => {
    try {
      localStorage.setItem(`moachGuide_${id}`, 'done');
      localStorage.setItem('valueNoticeSeen:guest', '1');
    } catch {}
  }, DEMO_RIKMA);
  await swapTexts(ctx, lang);
  const page = await ctx.newPage();
  const name = `${lang} ${shot.form} ${shot.key}`;
  try {
    const address = `${s.base}${shot.path}${shot.path.includes('?') ? '&' : '?'}lang=${lang}`;
    const open = () => page.goto(address, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await open().catch(open); // the dev server drops the first request of a page it has just compiled
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    if (new URL(page.url()).pathname.startsWith('/login')) {
      throw new Error(`signed out — run: npm run login -- ${shot.session}`);
    }
    await settled(page, shot, name);
    await page.waitForTimeout(2500);
    // The floating helpers sit on top of the content in a still picture.
    await page.addStyleTag({ content: '.a11y-root,[style*="--rail-step"],[class*="--rail-bottom"]{display:none!important}' });
    const staged = shot.leaveOut || shot.oneOfEach || (phone && shot.phoneTop);
    if (shot.leaveOut) await page.addStyleTag({ content: `${shot.leaveOut}{display:none!important}` });
    if (shot.oneOfEach) await page.evaluate(keepOneOfEach, shot.oneOfEach);
    // On a phone the page's own heading fills the screen; the picture starts at its content.
    if (phone && shot.phoneTop) {
      await page.locator(shot.phoneTop).first().evaluate(e => {
        e.style.scrollMarginTop = '20px';
        e.scrollIntoView({ block: 'start' });
      });
    }
    if (staged) {
      await page.waitForTimeout(500); // the pictures that came into view start loading
      await settled(page, shot, name);
      await page.waitForTimeout(700);
    }
    // Coins that scroll into being after the first pass bring their own titles.
    for (let i = 0; lang !== 'he' && i < 8 && (await page.evaluate(retitleCoins, COIN_TITLES)); i++) {
      await page.waitForTimeout(500);
    }
    await page.waitForTimeout(150);
    await page.screenshot({ path: target(shotPath(lang, shot.form, shot.key)), type: 'jpeg', quality: 85 });
    console.log(`✓ ${name}`);
  } finally {
    await ctx.close();
  }
}

// ── shortcut icons: a Lucide stroke in the coin's gold on the coin's black ───
function lucideSvg(icon) {
  const src = readFileSync(join(REPO, `node_modules/@lucide/svelte/dist/icons/${icon}.svelte`), 'utf8');
  const b64 = src.match(/data:image\/svg\+xml;base64,([A-Za-z0-9+/=]+)/)?.[1];
  if (!b64) throw new Error(`no picture in lucide's ${icon}.svelte`);
  const inner = Buffer.from(b64, 'base64').toString('utf8').replace(/^[\s\S]*?<svg[\s\S]*?>|<\/svg>\s*$/g, '');
  // Full-bleed background, glyph inside the middle 50%: survives a round mask.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="100%" height="100%">
    <defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="22"><stop offset="0" stop-color="#F7CF4A"/><stop offset="1" stop-color="#D09018"/></linearGradient></defs>
    <rect width="48" height="48" fill="#000"/>
    <g transform="translate(12 12)" fill="none" stroke="url(#g)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;
}

async function drawIcons(browser) {
  for (const size of SHORTCUT_ICON_SIZES) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    for (const s of SHORTCUTS) {
      await page.setContent(`<body style="margin:0">${lucideSvg(s.icon)}</body>`);
      writeFileSync(target(shortcutIconPath(s.key, size)), await page.screenshot());
    }
    await page.close();
  }
  console.log(`✓ ${SHORTCUTS.length} shortcut icons`);
}

const only = typeof opt.only === 'string' ? opt.only.split(',') : null;
const langs = typeof opt.lang === 'string' ? opt.lang.split(',') : SHOT_LOCALES;
const browser = await launch();
let failed = 0;
try {
  if (!only || opt.icons) await drawIcons(browser);
  if (!opt.icons) {
    const jobs = langs.flatMap(l => SCREENSHOTS.filter(s => !only || only.includes(s.key)).map(s => [s, l]));
    // A few pages at a time: the dev server compiles as it goes, and one failed
    // picture must not lose the others.
    await Promise.all(
      Array.from({ length: PARALLEL }, async () => {
        for (let job = jobs.shift(); job; job = jobs.shift()) {
          await shoot(browser, ...job).catch(e => {
            failed++;
            console.error(`✗ ${job[1]} ${job[0].form} ${job[0].key}: ${e.message.split('\n')[0]}`);
          });
        }
      })
    );
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
