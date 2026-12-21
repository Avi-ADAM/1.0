import { describe, expect, it } from 'vitest';
import {
  atAge,
  dayDiff,
  dueCheckpoint,
  engagementRate,
  parseCsv,
  planBoardImport,
  planCsvImport,
  readRows,
  safeId,
  idFrom,
  totals,
  utmUrl,
  viewsByItem,
  youtubeId,
  type Publication,
  type Snapshot
} from './model';

const pub: Publication = { id: 'p1', item: 'drill', platform: 'youtube_shorts', lang: 'he', publishedOn: '2026-12-01' };
const snap = (measuredOn: string, views: number, extra: Partial<Snapshot> = {}): Snapshot => ({
  id: `p1.${measuredOn}`,
  pub: 'p1',
  measuredOn,
  views,
  source: 'manual',
  ...extra
});

describe('dates and ids', () => {
  it('counts days', () => {
    expect(dayDiff('2026-12-01', '2026-12-08')).toBe(7);
    expect(dayDiff('bad', '2026-12-08')).toBeNull();
  });
  it('makes ids 1lev1 accepts', () => {
    expect(safeId('מקדחה / he')).toBe('he');
    expect(safeId('drill he.yt')).toBe('drill-he.yt');
    expect(safeId('')).toBe('x');
    expect(idFrom('מקדחה')).not.toBe(idFrom('חצי-חצי'));
    expect(idFrom('drill')).toBe('drill');
  });
});

describe('checkpoints', () => {
  const snaps = [snap('2026-12-02', 50), snap('2026-12-03', 90), snap('2026-12-09', 140)];
  it('takes the last number measured by that age', () => {
    expect(atAge(pub, snaps, 2)).toBe(90);
    expect(atAge(pub, snaps, 7)).toBe(90);
    expect(atAge(pub, snaps, 30)).toBe(140);
  });
  it('says which checkpoint is due', () => {
    expect(dueCheckpoint(pub, [], '2026-12-03')).toBe(2);
    expect(dueCheckpoint(pub, [snap('2026-12-03', 90)], '2026-12-05')).toBeNull();
    expect(dueCheckpoint(pub, [snap('2026-12-03', 90)], '2026-12-08')).toBe(7);
    expect(dueCheckpoint({ ...pub, publishedOn: undefined }, [], '2026-12-08')).toBeNull();
  });
});

describe('numbers', () => {
  it('rates engagement per view, the same way on every platform', () => {
    expect(engagementRate(snap('2026-12-02', 200, { likes: 10, comments: 4, shares: 4, saves: 2 }))).toBe(0.1);
    expect(engagementRate(snap('2026-12-02', 0))).toBeNull();
  });
  it('sums the latest views per item', () => {
    const pubs: Publication[] = [pub, { ...pub, id: 'p2', platform: 'tiktok' }];
    const snaps = [snap('2026-12-02', 50), snap('2026-12-05', 80), { ...snap('2026-12-03', 140), id: 'x', pub: 'p2' }];
    expect(viewsByItem(pubs, snaps).get('drill')).toBe(220);
    expect(totals([{ id: 'drill', title: 'd', type: 'short', status: 'published' }], pubs, snaps)).toMatchObject({ views: 220, published: 1 });
  });
});

describe('links', () => {
  it('finds YouTube ids', () => {
    expect(youtubeId('https://youtube.com/shorts/_r-pC9ld-SI')).toBe('_r-pC9ld-SI');
    expect(youtubeId('https://youtu.be/FqzccJ4lqTc?t=3')).toBe('FqzccJ4lqTc');
    expect(youtubeId('https://www.youtube.com/watch?v=L2NDGpyIOqc')).toBe('L2NDGpyIOqc');
    expect(youtubeId('https://example.com')).toBeNull();
  });
  it('tags links in lowercase', () => {
    expect(utmUrl('https://www.1lev1.com/', { source: 'Instagram', campaign: 'Winter Launch', content: 'drill' })).toBe(
      'https://www.1lev1.com/?utm_source=instagram&utm_medium=social&utm_campaign=winter_launch&utm_content=drill'
    );
    expect(utmUrl('javascript:alert(1)', { source: 'x', campaign: 'y' })).toBeNull();
  });
});

describe('CSV', () => {
  it('reads quotes, commas and tabs', () => {
    expect(parseCsv('a,b\n"x, y","say ""hi"""\n')).toEqual([['a', 'b'], ['x, y', 'say "hi"']]);
    expect(parseCsv('a\tb\n1\t2')).toEqual([['a', 'b'], ['1', '2']]);
  });

  it('imports the board’s own export', () => {
    const { rows } = readRows(
      'video_id,lang,platform,published_on,url,measured_on,views,likes\n' +
        'drill,he,youtube_shorts,2026-11-15,https://youtube.com/shorts/_r-pC9ld-SI,2026-12-14,278,3\n' +
        'drill,he,youtube_shorts,2026-11-15,https://youtube.com/shorts/_r-pC9ld-SI,2026-12-20,301,4\n'
    );
    const plan = planCsvImport(rows, { items: [], pubs: [] }, { platform: 'youtube', lang: 'he', measuredOn: '2026-12-21' });
    expect(plan.items).toHaveLength(1);
    expect(plan.pubs).toHaveLength(1);
    expect(plan.pubs[0]).toMatchObject({ externalId: '_r-pC9ld-SI', publishedOn: '2026-11-15' });
    expect(plan.snaps.map((s) => s.views)).toEqual([278, 301]);
  });

  it('imports a YouTube Studio export, skipping its Total row and using the default date', () => {
    const { rows } = readRows(
      'Content,Video title,Video publish time,Views,Watch time (hours)\nTotal,,,96,1.5\nabcdefghijk,Drill EN,"Nov 20, 2026",94,1.2\n'
    );
    const plan = planCsvImport(rows, { items: [], pubs: [] }, { platform: 'youtube', lang: 'en', measuredOn: '2026-12-13' });
    expect(plan.snaps).toHaveLength(1);
    expect(plan.snaps[0]).toMatchObject({ measuredOn: '2026-12-13', views: 94, watchMinutes: 72 });
    expect(plan.items[0].title).toBe('Drill EN');
  });

  it('adds snapshots to a publication that already exists', () => {
    const { rows } = readRows('url,views\nhttps://youtu.be/FqzccJ4lqTc,12\n');
    const have = { items: [], pubs: [{ ...pub, id: 'p9', externalId: 'FqzccJ4lqTc' }] };
    const plan = planCsvImport(rows, have, { platform: 'youtube', lang: 'he', measuredOn: '2026-12-21' });
    expect(plan.pubs).toHaveLength(0);
    expect(plan.snaps[0].pub).toBe('p9');
  });
});

describe('the old board', () => {
  it('turns videos, ideas and measurements into items, publications and snapshots', () => {
    const plan = planBoardImport({
      videos: [
        { id: 'how-it-works', title: 'איך זה עובד', lang: 'he', length: '', youtube: '✅ `FqzccJ4lqTc` + `l0d1yv6Qtz4`' },
        { id: 'idea-to-rikma-en', title: 'From Idea', lang: 'en', length: '7:24', youtube: '⬜' }
      ],
      prep: [{ id: 'R2', title: 'רעיון', status: 'doing' }],
      metrics: [
        { video_id: 'how-it-works', lang: 'he', platform: 'youtube', published_on: '2026-07-03', url: 'https://youtu.be/FqzccJ4lqTc', measured_on: '2026-12-04', views: 8 }
      ]
    });
    expect(plan.items.map((i) => [i.id, i.status])).toEqual([
      ['how-it-works', 'published'],
      ['idea-to-rikma-en', 'idea'],
      ['R2', 'prep']
    ]);
    expect(plan.pubs).toHaveLength(2);
    expect(plan.pubs[0].publishedOn).toBe('2026-07-03');
    expect(plan.snaps).toHaveLength(1);
    expect(plan.snaps[0].pub).toBe(plan.pubs[0].id);
  });
});
