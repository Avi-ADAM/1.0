import { describe, expect, it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import coinDataUrl from './coin-128.png?inline';
import { join } from 'node:path';
import { pluginCard, rikmaCard, siteCard, type RikmaCardData } from './cards.js';
import { labelsFor, OG_LANGS } from './labels.js';
import { STORE_PLUGINS } from '$lib/plugins/builtin';
import { cleanForCard, pluginCopy, SITE_PAGES, SITE_PAGE_PATH, siteCopy } from './sitePages.js';
import { renderCardPng } from './render.js';

// OG_PREVIEW_DIR=/some/folder writes every card for a human to look at.
const PREVIEW_DIR = process.env.OG_PREVIEW_DIR;
function keep(name: string, png: Buffer) {
  if (!PREVIEW_DIR) return;
  mkdirSync(PREVIEW_DIR, { recursive: true });
  writeFileSync(join(PREVIEW_DIR, `${name}.png`), png);
}

function pngSize(buf: Buffer): { w: number; h: number } {
  expect(buf.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

const logo = coinDataUrl;

const rikma: RikmaCardData = {
  id: '12',
  path: '/r/ganim',
  name: 'גינה קהילתית בשכונה',
  tagline: '<p>מגדלים ירקות יחד, <b>מחלקים את היבול</b> לפי מה שכל אחד נתן.</p>',
  openMissions: 3,
  members: 5,
  values: ['קיימות', 'קהילה', 'שקיפות', 'רביעי'],
  logo
};

describe('rikma and site cards', () => {
  it('renders a 1200×630 rikma card in every language, with and without a logo or openings', async () => {
    for (const lang of OG_LANGS) {
      const png = await renderCardPng(rikmaCard(rikma, lang));
      keep(`rikma-${lang}`, png);
      expect(pngSize(png)).toEqual({ w: 1200, h: 630 });
    }
    const quiet = await renderCardPng(rikmaCard({ ...rikma, openMissions: 0, logo: null, values: [] }, 'en'));
    keep('rikma-quiet-en', quiet);
    expect(pngSize(quiet)).toEqual({ w: 1200, h: 630 });
    const bare = await renderCardPng(rikmaCard({ ...rikma, openMissions: 0, members: 0, tagline: '' }, 'he'));
    expect(pngSize(bare)).toEqual({ w: 1200, h: 630 });
  }, 120_000);

  it('renders every fixed page in every language, from the page’s own words', async () => {
    for (const page of SITE_PAGES) {
      for (const lang of OG_LANGS) {
        const copy = siteCopy(page, lang);
        expect(copy.title.length).toBeGreaterThan(0);
        expect(copy.title).not.toMatch(/💗|◈/);
        const png = await renderCardPng(siteCard(copy, SITE_PAGE_PATH[page], lang));
        keep(`site-${page}-${lang}`, png);
        expect(pngSize(png)).toEqual({ w: 1200, h: 630 });
      }
    }
  }, 180_000);

  it('renders a card for every store plugin in every language, from the words of its page', async () => {
    for (const { key, store } of STORE_PLUGINS) {
      for (const lang of OG_LANGS) {
        const copy = pluginCopy(key, lang)!;
        expect(copy).toMatchObject({ path: `/plugins/${key}`, hue: store!.shelf });
        expect(copy.adds).toHaveLength(store!.adds.length);
        const png = await renderCardPng(pluginCard(copy, lang));
        keep(`plugin-${key}-${lang}`, png);
        expect(pngSize(png)).toEqual({ w: 1200, h: 630 });
      }
    }
    // Not in the store: a tool that comes with every rikma, or nothing at all.
    expect(pluginCopy('kanban', 'en')).toBeNull();
    expect(pluginCopy('nope', 'en')).toBeNull();
  }, 120_000);

  it('the home kicker drops the brand the header already shows', () => {
    expect(siteCopy('home', 'he').kicker).not.toMatch(/^1/);
    expect(siteCopy('home', 'en').kicker).not.toMatch(/^1/);
  });

  it('cleanForCard keeps the brand as 1lev1 and drops emoji and ornaments', () => {
    expect(cleanForCard('בואו ל-1💗1 ✨')).toBe('בואו ל-1lev1');
    expect(cleanForCard('◈ יש לכם שותפות? ◈')).toBe('יש לכם שותפות?');
    expect(cleanForCard(undefined)).toBe('');
  });

  it('Russian counts take the right plural', () => {
    const L = labelsFor('ru');
    expect(L.openMissionsWord(1)).toBe('открытая задача');
    expect(L.openMissionsWord(3)).toBe('открытые задачи');
    expect(L.openMissionsWord(11)).toBe('открытых задач');
    expect(L.partnersN(22)).toBe('22 партнёра');
  });
});
