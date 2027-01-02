import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  findPages,
  GUEST_ROOMS,
  MEMBER_ROOMS,
  OUTSIDE,
  PAGES,
  pagesFor,
  placeOf,
  plainPath,
  SIDE_IDS,
  sidesFor
} from './siteMap';

const ROUTES = 'src/routes';
const nav = JSON.parse(readFileSync('src/lib/translations/en/nav.json', 'utf8')) as Record<string, Record<string, string>>;

/** Every address with a page behind it: groups dropped, a parameter read as `x`. */
function addresses(dir = ROUTES, at = ''): string[] {
  const out: string[] = [];
  const entries = readdirSync(dir, { withFileTypes: true });
  if (entries.some((e) => e.isFile() && e.name === '+page.svelte')) out.push(at || '/');
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const part = /^\(.*\)$/.test(e.name) || /^\[\[.*\]\]$/.test(e.name) ? '' : `/${e.name.replace(/\[.*?\]/g, 'x')}`;
    out.push(...addresses(join(dir, e.name), at + part));
  }
  return [...new Set(out)];
}

/** The file that answers an address: a page, or a redirect. */
function answers(href: string): boolean {
  const parts = href.split('?')[0].split('/').filter(Boolean);
  const walk = (dir: string, left: string[]): boolean => {
    const entries = readdirSync(dir, { withFileTypes: true });
    if (!left.length && entries.some((e) => /^\+(page|server)\b/.test(e.name))) return true;
    return entries.some(
      (e) =>
        e.isDirectory() &&
        (/^\(.*\)$/.test(e.name) || /^\[\[.*\]\]$/.test(e.name)
          ? walk(join(dir, e.name), left)
          : left.length > 0 && e.name === left[0] && walk(join(dir, e.name), left.slice(1)))
    );
  };
  return walk(ROUTES, parts);
}

const outside = (path: string) => OUTSIDE.some((o) => path === o || path.startsWith(`${o}/`));

describe('the map of the site', () => {
  it('gives every page a side, or says it has none', () => {
    const lost = addresses().filter((p) => !p.startsWith('/api') && !outside(p) && !placeOf(p, { member: true }));
    expect(lost, 'add a row to OWNERS in siteMap.ts (or to OUTSIDE, for a page with no menu)').toEqual([]);
  });

  it('points only at addresses that exist', () => {
    for (const { href } of [...MEMBER_ROOMS, ...GUEST_ROOMS, ...PAGES]) expect(answers(href), href).toBe(true);
    for (const p of OUTSIDE) expect(existsSync(ROUTES + p) || answers(p) || addresses().some((a) => a.startsWith(`${p}/`)), p).toBe(true);
  });

  it('has a name for every side, room and page', () => {
    for (const id of SIDE_IDS) expect(nav.side[id], id).toBeTruthy();
    for (const { id } of [...MEMBER_ROOMS, ...GUEST_ROOMS]) expect(nav.room[id], id).toBeTruthy();
    for (const { id } of PAGES) expect(nav.page[id], id).toBeTruthy();
    for (const id of Object.keys(nav.also)) {
      expect([...MEMBER_ROOMS, ...PAGES].some((r) => r.id === id), id).toBe(true);
    }
  });

  it('opens every room in the room it names, so what is marked is where you are', () => {
    for (const member of [true, false]) {
      for (const side of sidesFor(member)) {
        expect(side.rooms.length, side.id).toBeGreaterThan(0);
        for (const r of side.rooms) {
          if (outside(r.href)) continue;
          const [path, search = ''] = r.href.split('?');
          expect(placeOf(path, { member, search }), r.href).toEqual({ side: side.id, room: r.id });
        }
      }
    }
  });

  it('keeps every two personal pages two taps apart: the side, then the room', () => {
    // A side's first tap opens one of its rooms, and its row shows all of them.
    for (const r of MEMBER_ROOMS) expect(sidesFor(true).find((s) => s.id === r.side)?.rooms).toContain(r);
    expect(Math.max(...sidesFor(true).map((s) => s.rooms.length))).toBeLessThanOrEqual(6);
  });
});

describe('placeOf', () => {
  const member = { member: true };
  it('takes the nearest owner', () => {
    expect(placeOf('/me/calendar', member)).toEqual({ side: 'me', room: 'month' });
    expect(placeOf('/me/settings/mcp', member)).toEqual({ side: 'me', room: 'settings' });
    expect(placeOf('/me', member)).toEqual({ side: 'me', room: 'profile' });
    expect(placeOf('/meeting', member)).toBeNull();
    expect(placeOf('/moach/47/votes', member)).toEqual({ side: 'doing', room: 'rikmas' });
  });
  it('tells the two sides of /deals apart, and lets the page itself say', () => {
    expect(placeOf('/deals', { ...member, search: '?view=sold' })?.room).toBe('sold');
    expect(placeOf('/deals', member)?.room).toBe('bought');
    expect(placeOf('/deals/12', { ...member, said: 'sold' })).toEqual({ side: 'doing', room: 'sold' });
  });
  it('reads a language’s own home as the home', () => {
    expect(plainPath('/en')).toBe('/');
    expect(plainPath('/en/')).toBe('/');
    expect(placeOf('/ar', { member: false })?.room).toBe('front');
    expect(placeOf('/hub/', member)?.room).toBe('home');
  });
  it('has no place for a guest on a member’s page', () => {
    expect(placeOf('/moach/3', { member: false })).toBeNull();
    expect(placeOf('/gift/3', { member: false })?.side).toBe('buy');
  });
});

describe('findPages', () => {
  const items = [
    { name: 'My purchases', also: 'deals, orders' },
    { name: 'Sales', also: 'deals, orders, customers' },
    { name: 'My month', also: 'calendar, hours' },
    { name: 'משימות', also: 'ההיצע' },
    { name: 'צ׳אט עם הסוכן' }
  ];
  const names = (q: string) => findPages(q, items).map((i) => i.name);
  it('puts a name that starts with the words first, then one that holds them, then the older names', () => {
    expect(names('my')).toEqual(['My purchases', 'My month']);
    expect(names('deals')).toEqual(['My purchases', 'Sales']);
    expect(names('deals customers')).toEqual(['Sales']);
  });
  it('does not mind quotes, case or an empty search', () => {
    expect(names('צאט')).toEqual(['צ׳אט עם הסוכן']);
    expect(names('MONTH')).toEqual(['My month']);
    expect(names('  ')).toEqual([]);
    expect(names('nothing like it')).toEqual([]);
  });
});

describe('what a guest is shown', () => {
  it('has no member page among the pages', () => {
    for (const p of pagesFor(false)) expect(placeOf(p.href, { member: false }), p.href).not.toBeNull();
  });
});
