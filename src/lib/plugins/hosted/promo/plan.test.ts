import { describe, expect, it } from 'vitest';
import { findPublication, planPublications, planStats } from './plan';
import { normalizeItem, normalizePublication, normalizeSnapshot, promoPlugin } from './plugin';
import { onlyNew, planBoardImport, platformOfUrl, type PromoData } from './model';

const have = (): PromoData => ({
  items: [{ id: 'drill', title: 'המקדחה', type: 'short', status: 'ready', lang: 'he' }],
  pubs: [{ id: 'drill.instagram.he.1', item: 'drill', platform: 'instagram', lang: 'he', url: 'https://www.instagram.com/reel/AbC/' }],
  snaps: [{ id: 'drill.instagram.he.1.2026-12-20', pub: 'drill.instagram.he.1', measuredOn: '2026-12-20', views: 90, likes: 7, source: 'manual' }]
});

describe('findPublication', () => {
  it('knows a post by its link however it was copied, and by the YouTube id inside it', () => {
    const { pubs } = have();
    expect(findPublication(pubs, { url: 'https://instagram.com/reel/AbC?igsh=xyz&utm_source=share' })?.id).toBe('drill.instagram.he.1');
    expect(findPublication(pubs, { url: 'https://instagram.com/reel/Other' })).toBeNull();
    const yt = [{ ...pubs[0], id: 'y', platform: 'youtube' as const, url: undefined, externalId: 'FqzccJ4lqTc' }];
    expect(findPublication(yt, { url: 'https://youtu.be/FqzccJ4lqTc?si=1' })?.id).toBe('y');
    // A report with nothing to go by is about no post, even next to one with no link.
    expect(findPublication(yt, {})).toBeNull();
  });
});

describe('planPublications', () => {
  it('updates a known post instead of doubling it', () => {
    const plan = planPublications([{ platform: 'instagram', url: 'https://instagram.com/reel/AbC', publishedOn: '2026-12-18' }], have());
    expect(plan.pubs).toHaveLength(1);
    expect(plan.pubs[0]).toMatchObject({ id: 'drill.instagram.he.1', item: 'drill', publishedOn: '2026-12-18' });
    expect(plan.saved[0]).toMatchObject({ created: false, itemId: 'drill' });
    // It is up, so the item is published now.
    expect(plan.items).toMatchObject([{ id: 'drill', status: 'published' }]);
  });

  it('makes one item for one title, across networks', () => {
    const plan = planPublications(
      [
        { itemTitle: 'סרטון חדש', platform: 'youtube', url: 'https://youtu.be/FqzccJ4lqTc' },
        { itemTitle: 'סרטון חדש', platform: 'tiktok', url: 'https://www.tiktok.com/@a/video/1' }
      ],
      have()
    );
    expect(plan.items).toHaveLength(1);
    expect(new Set(plan.pubs.map((p) => p.item)).size).toBe(1);
    expect(plan.pubs).toHaveLength(2);
    expect(plan.pubs[0].externalId).toBe('FqzccJ4lqTc');
  });

  it('refuses an item that is not there and a post of no item, and keeps the rest', () => {
    const plan = planPublications(
      [{ itemId: 'nope', platform: 'x' }, { platform: 'x', url: 'https://x.com/a/1' }, { itemTitle: 'המקדחה', platform: 'x', url: 'https://x.com/a/2' }],
      have()
    );
    expect(plan.refused).toEqual([{ index: 0, reason: 'unknownItem' }, { index: 1, reason: 'noItem' }]);
    expect(plan.saved.map((s) => s?.itemId ?? null)).toEqual([null, null, 'drill']);
  });

  it('gives every record an id and a shape the store accepts', () => {
    const plan = planPublications([{ itemTitle: 'כותרת', platform: 'facebook', url: 'https://www.facebook.com/watch/?v=123&x=שלום' }], have());
    for (const i of plan.items) expect(normalizeItem({ ...i })).toEqual(i);
    for (const p of plan.pubs) expect(normalizePublication({ ...p })).toEqual(p);
  });
});

describe('planStats', () => {
  it('corrects the same day and keeps what the new report left out', () => {
    const plan = planStats([{ url: 'https://instagram.com/reel/AbC/', measuredOn: '2026-12-20', views: 120 }], have(), 'agent');
    expect(plan.snaps).toEqual([
      { id: 'drill.instagram.he.1.2026-12-20', pub: 'drill.instagram.he.1', measuredOn: '2026-12-20', views: 120, likes: 7, source: 'agent' }
    ]);
  });
  it('adds a day, and says which reports it could not place or had no number', () => {
    const plan = planStats(
      [{ publicationId: 'drill.instagram.he.1', views: 130 }, { url: 'https://x.com/none', views: 1 }, { publicationId: 'drill.instagram.he.1' }],
      have(),
      'agent',
      '2026-12-21'
    );
    expect(plan.snaps.map((s) => s.measuredOn)).toEqual(['2026-12-21']);
    expect(plan.unmatched).toEqual([1]);
    expect(plan.empty).toEqual([2]);
  });
});

describe('what a record may hold', () => {
  it('drops what it does not know and refuses what is not a record', () => {
    expect(normalizeItem({ id: 'a', title: ' x \n y ', status: 'zzz', evil: 1, lang: 'HE' })).toEqual({ id: 'a', title: 'x y', type: 'short', status: 'idea', lang: 'he' });
    expect(normalizeItem({ id: 'a b', title: 'x' })).toBeNull();
    expect(normalizeItem({ id: 'a' })).toBeNull();
    expect(normalizePublication({ id: 'p', item: 'a', platform: 'myspace' })).toBeNull();
    expect(normalizePublication({ id: 'p', item: 'a', platform: 'x', url: 'javascript:alert(1)' })).toEqual({ id: 'p', item: 'a', platform: 'x', lang: 'he' });
    expect(normalizeSnapshot({ id: 's', pub: 'p', measuredOn: '2026-12-01' })).toBeNull();
    expect(normalizeSnapshot({ id: 's', pub: 'p', measuredOn: '2026-13-45', views: 1 })).toBeNull();
    expect(normalizeSnapshot({ id: 's', pub: 'p', measuredOn: '2026-12-01', views: -4, followers: -2 })).toMatchObject({ followers: -2 });
  });

  it('an item takes its publications and their measurements with it', () => {
    const d = have();
    const all = { item: d.items, pub: d.pubs, snap: d.snaps } as any;
    expect(promoPlugin.dependents!({ kind: 'item', id: 'drill' }, all)).toEqual([
      { kind: 'snap', id: 'drill.instagram.he.1.2026-12-20' },
      { kind: 'pub', id: 'drill.instagram.he.1' }
    ]);
    expect(promoPlugin.dependents!({ kind: 'pub', id: 'drill.instagram.he.1' }, all)).toEqual([{ kind: 'snap', id: 'drill.instagram.he.1.2026-12-20' }]);
    expect(promoPlugin.dependents!({ kind: 'snap', id: 'drill.instagram.he.1.2026-12-20' }, all)).toEqual([]);
  });
});

describe('the screens’ helpers', () => {
  it('reads the network from a link', () => {
    expect(platformOfUrl('https://www.youtube.com/shorts/FqzccJ4lqTc')).toBe('youtube_shorts');
    expect(platformOfUrl('https://youtu.be/FqzccJ4lqTc')).toBe('youtube');
    expect(platformOfUrl('https://vm.tiktok.com/x')).toBe('tiktok');
    expect(platformOfUrl('https://netflix.com/x')).toBeNull();
    expect(platformOfUrl('youtube')).toBeNull();
  });

  it('an import run twice adds no item or post twice', () => {
    const board = { videos: [{ id: 'v1', title: 'סרטון', youtube: '✅ `FqzccJ4lqTc`' }], metrics: [{ video_id: 'v1', platform: 'youtube', url: 'https://youtu.be/FqzccJ4lqTc', measured_on: '2026-07-01', views: 5 }] };
    const first = onlyNew(planBoardImport(board), have());
    expect([first.items.length, first.pubs.length, first.snaps.length]).toEqual([1, 1, 1]);
    const again = onlyNew(planBoardImport(board), first);
    expect([again.items.length, again.pubs.length, again.snaps.length]).toEqual([0, 0, 1]);
  });
});
