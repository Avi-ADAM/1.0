#!/usr/bin/env node
/**
 * check-pages — does the built site start, and do its public pages open?
 *
 * Tests and lints never build the site or open a page, so a package update that
 * crashes the homepage passes them all. This runs `build/` the way the server
 * does, against an empty stand-in for Strapi, and fails when a page
 *   - does not answer 200, or is missing a head tag (or carries it twice);
 *   - throws in the browser, or never draws the 3D scene or list it should.
 *
 * Usage: npm run build && npm run check:pages
 *        npm run check:pages -- --shots=shots   # also save a picture of each page
 *
 * Needs `npx playwright install chromium` once.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import http from 'node:http';
import { chromium } from 'playwright';

const SITE = 'https://www.1lev1.com';
const shots = process.argv.find((a) => a.startsWith('--shots='))?.slice(8);

/**
 * `sees` is a selector that must be on the page once it has settled. `phone`: must
 * also fit a phone's width; with --shots, two more pictures, of the whole page and at that width.
 */
const PAGES = [
  { path: '/', sees: 'canvas' },
  { path: '/?lang=en', sees: 'canvas' },
  { path: '/project', sees: 'main, .directory' },
  { path: '/gift', sees: '.directory' },
  { path: '/availableMission', sees: '.directory' },
  { path: '/availiableResorce', sees: '.directory' },
  { path: '/plugins', sees: 'a[href*="/plugins/"]' },
  { path: '/grow', sees: '.grow-page' },
  { path: '/signup', sees: '#email' },
  { path: '/quorum', sees: 'canvas' },
  { path: '/about', sees: '.ab-links', phone: true },
  { path: '/what-stays-with-you', sees: '.wd-draft', phone: true }
];
// Still declares a tag both on the page and in the component it shows.
const TWICE = ['/grow'];
/** Addresses that moved: links to them are out there, so they must keep leading on. */
const MOVED = { '/hascama': '/signup' };
const CARDS = ['/api/og/site/home.png', '/api/og/site/plugins.png?lang=en'];

/** Tags every page must carry exactly once; hooks fill in what the page left out. */
const HEAD = {
  title: /<title\b[^>]*>([^<]*)<\/title>/gi,
  description: /<meta name="description" content="([^"]*)"/gi,
  canonical: /<link rel="canonical" href="([^"]*)"/gi,
  'og:title': /<meta property="og:title" content="([^"]*)"/gi,
  'og:description': /<meta property="og:description" content="([^"]*)"/gi,
  'og:image': /<meta property="og:image" content="([^"]*)"/gi,
  'twitter:title': /<meta name="twitter:title" content="([^"]*)"/gi,
  'twitter:image': /<meta name="twitter:image" content="([^"]*)"/gi
};

const listen = (server) => new Promise((done) => server.listen(0, '127.0.0.1', () => done(server.address().port)));

/** Strapi with nothing in it: every query finds no rows. */
const strapi = http.createServer((req, res) => {
  req.resume();
  res.writeHead(200, { 'content-type': 'application/json' }).end('{"data":{}}');
});
const strapiUrl = `http://127.0.0.1:${await listen(strapi)}`;

const probe = http.createServer();
const port = await listen(probe);
await new Promise((done) => probe.close(done));
const base = `http://localhost:${port}`;

const log = [];
const site = spawn(process.execPath, ['build'], {
  env: {
    PATH: process.env.PATH,
    NODE_ENV: 'production',
    PORT: String(port),
    ORIGIN: SITE,
    STRAPI_URL: strapiUrl,
    // Made-up values: these must exist for the server to start or answer.
    JWT_SECRET: 'check-pages',
    ADMINMONTHER: 'check-pages',
    API_KEY_NONCE: 'check-pages-check-pages-check-pages',
    TELEGRAM_BOT_TOKEN_NEW: '1:check-pages',
    GEMINI_API_KEY: 'check-pages'
  }
});
for (const stream of [site.stdout, site.stderr]) stream.on('data', (d) => log.push(String(d)));

async function started() {
  for (let i = 0; i < 60; i++) {
    if (site.exitCode !== null) break;
    if (await fetch(`${base}/api/health`).then((r) => r.ok, () => false)) return;
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error('the built server did not start');
}

const problems = [];
const fail = (path, what) => problems.push(`${path}: ${what}`);

async function checkHead(path) {
  const res = await fetch(base + path, { redirect: 'manual', headers: { 'accept-language': 'he' } });
  if (res.status !== 200) return fail(path, `answered ${res.status}`);
  const html = await res.text();
  const head = html.slice(0, html.indexOf('</head>'));
  for (const [name, re] of Object.entries(HEAD)) {
    const found = [...head.matchAll(re)].map((m) => m[1].trim());
    if (found.length !== 1 && !(found.length === 2 && TWICE.includes(path))) fail(path, `${found.length} ${name} tags`);
    else if (!found[0] || /undefined|null|\$t\(|\[object/.test(found[0])) fail(path, `${name} is "${found[0]}"`);
    else if (name === 'canonical' && found[0] !== SITE + path) fail(path, `canonical is ${found[0]}`);
  }
}

async function checkMoved([from, to]) {
  const res = await fetch(base + from, { redirect: 'manual' });
  const at = new URL(res.headers.get('location') ?? '/', base).pathname;
  if (res.status < 300 || res.status > 399 || at !== to) fail(from, `answered ${res.status} to ${at}, not ${to}`);
}

async function checkCard(path) {
  const res = await fetch(base + path);
  const size = (await res.arrayBuffer()).byteLength;
  if (res.status !== 200 || res.headers.get('content-type') !== 'image/png' || size < 10_000)
    fail(path, `share card: ${res.status}, ${res.headers.get('content-type')}, ${size} bytes`);
}

async function checkInBrowser(browser, { path, sees, phone }) {
  const context = await browser.newContext({ locale: 'he-IL', viewport: { width: 1280, height: 800 } });
  // Only our own server: a slow third party must not fail the check.
  await context.route((url) => url.hostname !== 'localhost', (route) => route.abort());
  const page = await context.newPage();
  page.on('pageerror', (e) => fail(path, `threw "${String(e.stack ?? e).split('\n').slice(0, 3).join(' | ')}"`));
  try {
    await page.goto(base + path, { waitUntil: 'load' });
    await page.waitForSelector(sees, { state: 'attached', timeout: 30_000 });
    await page.waitForTimeout(3000);
  } catch (e) {
    fail(path, e.message.split('\n')[0]);
  }
  const shot = (name = '') =>
    page
      .screenshot({ path: `${shots}/${path.replace(/\W+/g, '_') || 'page'}${name}.png`, fullPage: !!name })
      .catch(() => {});
  if (shots) {
    mkdirSync(shots, { recursive: true });
    await shot();
    if (phone) await shot('_whole');
  }
  if (phone) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    if (wide > 390) fail(path, `is ${wide}px wide on a 390px phone`);
    if (shots) await shot('_phone');
  }
  await context.close();
}

let browser;
try {
  await started();
  await Promise.all([...PAGES.map((p) => checkHead(p.path)), ...Object.entries(MOVED).map(checkMoved), ...CARDS.map(checkCard)]);
  // CI machines have no GPU, so WebGL is drawn in software.
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  // One at a time: a 3D scene takes all of a machine without a GPU.
  for (const p of PAGES) await checkInBrowser(browser, p);
} catch (e) {
  problems.push(e.message);
} finally {
  await browser?.close();
  site.kill();
  strapi.close();
}

if (problems.length) {
  console.error(`check:pages found ${problems.length} problem(s):\n  ${problems.join('\n  ')}`);
  console.error(`\nEnd of the server's log:\n${log.join('').slice(-4000)}`);
  process.exit(1);
}
console.log(`check:pages: ${PAGES.length} pages and ${CARDS.length} share cards open.`);
process.exit(0);
