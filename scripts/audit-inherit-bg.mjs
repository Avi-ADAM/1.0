#!/usr/bin/env node
// Which h1, h2, h3, a, li, ul on a page get a background ONLY from the global
// `.tiptap p, h1, h2, h3, a, li, ul { background-color: inherit }` rule in
// src/app.postcss — and what removing that rule would do to each of them.
// See docs/tbd/PLAN_TIPTAP_GLOBAL_CSS.md.
//
//   node scripts/audit-inherit-bg.mjs / /vision /partnership
//   node scripts/audit-inherit-bg.mjs --base=http://localhost:5173 --lang=en --dark /lev
//   node scripts/audit-inherit-bg.mjs --cookie=jwt=<value> /lev /moach/1   (a logged-in screen)
//
// Method: read every element's computed background, inject a stylesheet that
// turns the rule off outside `.tiptap` at the SAME specificity (so any class
// that gives an element its own fill still wins), read again. An element whose
// background went from a colour to transparent was painted by the rule alone.
// Each is sorted into:
//   POSITIONED      absolute/fixed/sticky: it looks opaque only thanks to the
//                   rule, so the fix would make it see-through. Regression risk.
//   flat box        its parent has a gradient or an image; the rule paints the
//                   parent's flat colour over it. The fix repairs it.
//   tint twice      the inherited colour is translucent, so it is painted a
//                   second (third, …) time. The fix repairs it.
//   same as parent  invisible either way.
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const a = args.find((x) => x.startsWith(`--${name}=`));
  return a ? a.slice(name.length + 3) : dflt;
};
const base = opt('base', 'http://localhost:5173');
const lang = opt('lang', 'he');
const cookie = opt('cookie', '');
const dark = args.includes('--dark');
const routes = args.filter((x) => !x.startsWith('--'));
if (!routes.length) routes.push('/');

const TAGS = ['h1', 'h2', 'h3', 'a', 'li', 'ul'];
const OFF = TAGS.map((t) => `${t}:where(:not(.tiptap *))`).join(',') + '{background-color:transparent}';

const browser = await chromium.launch();
let risky = 0;
for (const route of routes) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: dark ? 'dark' : 'light' });
  const cookies = [{ name: 'lang', value: lang, url: base }];
  if (cookie.includes('=')) {
    const [name, ...rest] = cookie.split('=');
    cookies.push({ name, value: rest.join('='), url: base });
  }
  await ctx.addCookies(cookies);
  const page = await ctx.newPage();
  try {
    await page.goto(base + route, { waitUntil: 'networkidle', timeout: 60000 });
  } catch {
    console.log(`\n## ${route}: did not load`);
    await ctx.close();
    continue;
  }
  if (dark) await page.evaluate(() => document.documentElement.classList.add('dark'));
  await page.waitForTimeout(1500);

  const read = (sel) =>
    [...document.querySelectorAll(sel)].map((el) => {
      if (el.closest('.tiptap')) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width < 2 || r.height < 2 || cs.visibility === 'hidden') return null;
      return cs.backgroundColor;
    });
  const sel = TAGS.join(',');
  const before = await page.evaluate(read, sel);
  const tag = await page.addStyleTag({ content: OFF });
  const after = await page.evaluate(read, sel);
  await tag.evaluate((n) => n.remove());
  const ids = before
    .map((bg, i) => (bg && bg !== 'rgba(0, 0, 0, 0)' && after[i] === 'rgba(0, 0, 0, 0)' ? i : -1))
    .filter((i) => i >= 0);

  const found = await page.evaluate(
    ([sel, ids]) => {
      const all = document.querySelectorAll(sel);
      const name = (el) => {
        const cls = (el.getAttribute('class') || '')
          .split(/\s+/)
          .filter((c) => c && !/^(s|svelte)-/.test(c))
          .slice(0, 3);
        return el.tagName.toLowerCase() + (cls.length ? '.' + cls.join('.') : '');
      };
      return ids.map((i) => {
        const el = all[i];
        const cs = getComputedStyle(el);
        const pcs = getComputedStyle(el.parentElement);
        const m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
        const parts = m ? m[1].split(',') : [];
        const alpha = parts.length === 4 ? +parts[3] : 1;
        let kind = 'same as parent';
        if (['absolute', 'fixed', 'sticky'].includes(cs.position)) kind = 'POSITIONED';
        else if (pcs.backgroundImage !== 'none') kind = 'flat box';
        else if (alpha < 1) kind = 'tint twice';
        return { kind, el: name(el), parent: name(el.parentElement), bg: cs.backgroundColor, text: (el.textContent || '').trim().slice(0, 40) };
      });
    },
    [sel, ids]
  );

  const counts = {};
  for (const f of found) counts[f.kind] = (counts[f.kind] || 0) + 1;
  risky += counts.POSITIONED || 0;
  console.log(`\n## ${route} → ${page.url().replace(base, '')}  painted by the rule: ${found.length}`, JSON.stringify(counts));
  for (const f of found.filter((x) => x.kind !== 'same as parent')) {
    console.log(`  - ${f.kind.padEnd(10)} ${f.el}  in ${f.parent}  ${f.bg}  "${f.text}"`);
  }
  await ctx.close();
}
await browser.close();
console.log(risky ? `\n${risky} positioned element(s) would turn see-through: give each its own background before scoping the rule.` : '\nNo positioned element depends on the rule on these routes.');
