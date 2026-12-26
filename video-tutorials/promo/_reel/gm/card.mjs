// Films the 1lev1 card with the golden-meeting button (G6), in both languages. Nothing of the site
// runs but the component itself: no server, no backend, no network but fonts and the card's pictures.
import { dirname, join, resolve } from 'node:path';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { launch } from '../../../lib.mjs';
import { THIN } from './stage.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), REPO = resolve(HERE, '../../../..'), app = f => join(HERE, 'card/app', f);
export async function openCard() {
  process.chdir(REPO);                              // Tailwind looks for its config and content from here
  const vite = await createServer({ configFile: false, root: join(HERE, 'card'), logLevel: 'error', envFile: false, cacheDir: mkdtempSync(join(tmpdir(), 'gm-card-')),
    plugins: [tailwindcss(), svelte({ configFile: false })],
    css: { postcss: REPO },
    resolve: { alias: [{ find: '/@site', replacement: join(REPO, 'src') }, { find: '$lib', replacement: join(REPO, 'src/lib') }, { find: '$generated', replacement: join(REPO, 'src/generated') },
      { find: '$app/env', replacement: app('environment.js') },
      ...['state', 'environment', 'navigation', 'stores', 'paths'].map(n => ({ find: '$app/' + n, replacement: app(n + '.js') })), { find: /^\$env\/.*/, replacement: app('env.js') }] },
    server: { host: '127.0.0.1', port: 5563, strictPort: true, hmr: false, watch: null, fs: { allow: [REPO] } } });
  await vite.listen();
  const browser = await launch();
  return { async card(lang, [w, h]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: 'light', locale: lang === 'he' ? 'he-IL' : 'en-GB',
        userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36' });
      await ctx.route('**/*', r => { const u = new URL(r.request().url()); return /^(127\.0\.0\.1|fonts\.(googleapis|gstatic)\.com|res\.cloudinary\.com)$/.test(u.hostname) || u.protocol === 'data:' ? r.continue() : r.abort(); });
      const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
      await page.goto(`http://127.0.0.1:5563/index.html?lang=${lang}`);
      for (let i = 0; !(await page.locator('body[data-ready]').count()); i++) {
        if (i > 80 || errs.some(e => /500|SyntaxError|Failed to fetch|is not/.test(e))) throw new Error('the card did not open: ' + errs.slice(0, 5).join('\n'));
        await page.waitForTimeout(500);
      }
      if (lang === 'en') await page.addStyleTag({ content: THIN });
      await page.waitForTimeout(1200);
      return { page, errs, close: () => ctx.close() }; },
    async close() { await browser.close(); await vite.close(); } };
}
if (process.argv[2] === '--try') {
  const out = resolve(process.argv[3]);
  const c = await openCard(); try { for (const l of ['he', 'en']) { const p = await c.card(l, [360, 740]); await p.page.screenshot({ path: join(out, `card-${l}.png`) }); console.log(l, p.errs.slice(0, 5)); } } finally { await c.close(); } process.exit(0);
}
