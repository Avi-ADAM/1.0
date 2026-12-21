/**
 * The promo tracker's model: plain data and pure functions, so it is tested
 * directly and the screens only show what is computed here.
 *
 * Three layers, as professional tools build it (Buffer, Metricool, Sprout):
 * - an **item** is the idea or asset (a video, a reel, a post);
 * - a **publication** is that item on one platform, in one language;
 * - a **snapshot** is what a publication's numbers were on one day. Snapshots
 *   are only ever added, never overwritten, so growth over time stays visible.
 *
 * Every record is a row of plugin-record under a kind: `item`, `pub`, `snap`
 * (./plugin.ts says what each may hold). Ported from the 1lev1-promo-tracker repo.
 */

export const PLATFORMS = [
  'youtube',
  'youtube_shorts',
  'tiktok',
  'instagram',
  'facebook',
  'linkedin',
  'x',
  'whatsapp',
  'site'
] as const;
export type Platform = (typeof PLATFORMS)[number];

export const ITEM_TYPES = ['video', 'short', 'image', 'carousel', 'text'] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

export const STATUSES = ['idea', 'prep', 'ready', 'published', 'archived'] as const;
export type Status = (typeof STATUSES)[number];

/** The ages a publication is measured at, in days after it went up. */
export const CHECKPOINTS = [2, 7, 30] as const;

export interface Item {
  id: string;
  title: string;
  type: ItemType;
  status: Status;
  lang?: string;
  /** Free text; the same words on every item of a campaign, and in its tagged links. */
  campaign?: string;
  owner?: string;
  /** When it is planned to go up. */
  plannedOn?: string;
  hook?: string;
  audience?: string;
  script?: string;
  notes?: string;
  createdAt?: string;
}

export interface Publication {
  id: string;
  item: string;
  platform: Platform;
  lang: string;
  url?: string;
  externalId?: string;
  account?: string;
  publishedOn?: string;
  paid?: boolean;
  budget?: number;
}

/** Who measured: a member, a file, YouTube's own numbers, or a member's agent. */
export const SOURCES = ['manual', 'csv', 'api', 'agent', 'import'] as const;
export type Source = (typeof SOURCES)[number];

export interface Snapshot {
  id: string;
  pub: string;
  measuredOn: string;
  views?: number | null;
  reach?: number | null;
  likes?: number | null;
  comments?: number | null;
  shares?: number | null;
  saves?: number | null;
  watchMinutes?: number | null;
  avgViewPct?: number | null;
  linkClicks?: number | null;
  followers?: number | null;
  source: Source;
  notes?: string;
}

export interface PromoData {
  items: Item[];
  pubs: Publication[];
  snaps: Snapshot[];
}

export const METRICS = [
  'views',
  'reach',
  'likes',
  'comments',
  'shares',
  'saves',
  'watchMinutes',
  'avgViewPct',
  'linkClicks',
  'followers'
] as const;
export type Metric = (typeof METRICS)[number];

/* ---------------- ids and dates ---------------- */

const SAFE = /[^A-Za-z0-9_.:@~-]+/g;

/** An id 1lev1 accepts (1-120 letters, digits or _.:@~-). */
export function safeId(raw: string): string {
  const s = String(raw ?? '')
    .trim()
    .replace(SAFE, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
  return s || 'x';
}

/** A short stable hash (FNV-1a), base 36. */
function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/**
 * An id from words that may be Hebrew: what survives of them, plus a hash of
 * the whole, so two Hebrew titles never land on the same id.
 */
export function idFrom(raw: string): string {
  const s = safeId(raw);
  return /[^\x00-\x7f]/.test(String(raw ?? '')) ? safeId(`${s === 'x' ? 't' : s}-${hash(String(raw))}`) : s;
}

/** A new record's id. */
export function newId(prefix: string, random: () => number = Math.random): string {
  let s = '';
  while (s.length < 10) s += Math.floor(random() * 36).toString(36);
  return `${prefix}-${s}`;
}

export const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

export function today(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Whole days from a to b (both YYYY-MM-DD), or null. */
export function dayDiff(a?: string, b?: string): number | null {
  if (!isDate(a) || !isDate(b)) return null;
  const p = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((p(b) - p(a)) / 864e5);
}

/* ---------------- numbers ---------------- */

export const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(String(v).replace(/[,\s%]/g, ''));
  return Number.isFinite(n) ? n : null;
};

/** A publication's snapshots, oldest first. */
export function seriesOf(pubId: string, snaps: readonly Snapshot[]): Snapshot[] {
  return snaps
    .filter((s) => s.pub === pubId)
    .slice()
    .sort((a, b) => a.measuredOn.localeCompare(b.measuredOn) || a.id.localeCompare(b.id));
}

export function latest(pubId: string, snaps: readonly Snapshot[]): Snapshot | null {
  const s = seriesOf(pubId, snaps);
  return s.length ? s[s.length - 1] : null;
}

/**
 * The number at a checkpoint: the last snapshot taken no later than that age.
 * Null when nothing was measured by then.
 */
export function atAge(pub: Publication, snaps: readonly Snapshot[], day: number, metric: Metric = 'views'): number | null {
  let best: number | null = null;
  for (const s of seriesOf(pub.id, snaps)) {
    const age = dayDiff(pub.publishedOn, s.measuredOn);
    if (age === null || age > day) continue;
    const v = num(s[metric]);
    if (v !== null) best = v;
  }
  return best;
}

/**
 * Interactions per view, the same formula for every platform (as Sprout does,
 * because each network counts differently): likes + comments + shares + saves,
 * over views. Null without views.
 */
export function engagementRate(s: Snapshot | null): number | null {
  if (!s) return null;
  const views = num(s.views);
  if (!views) return null;
  const i = [s.likes, s.comments, s.shares, s.saves].reduce<number>((a, v) => a + (num(v) ?? 0), 0);
  return i / views;
}

/** Each item's views: the sum of the latest views of each of its publications. */
export function viewsByItem(pubs: readonly Publication[], snaps: readonly Snapshot[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const p of pubs) {
    const v = num(latest(p.id, snaps)?.views) ?? 0;
    out.set(p.item, (out.get(p.item) ?? 0) + v);
  }
  return out;
}

export interface Totals {
  items: number;
  published: number;
  inPrep: number;
  views: number;
  publications: number;
}

export function totals(items: readonly Item[], pubs: readonly Publication[], snaps: readonly Snapshot[]): Totals {
  let views = 0;
  for (const p of pubs) views += num(latest(p.id, snaps)?.views) ?? 0;
  return {
    items: items.filter((i) => i.status !== 'archived').length,
    published: items.filter((i) => i.status === 'published').length,
    inPrep: items.filter((i) => i.status === 'prep' || i.status === 'ready').length,
    views,
    publications: pubs.length
  };
}

/** The checkpoint a publication is due for today, if it has not been measured at or after it. */
export function dueCheckpoint(pub: Publication, snaps: readonly Snapshot[], on: string = today()): number | null {
  const age = dayDiff(pub.publishedOn, on);
  if (age === null) return null;
  const last = latest(pub.id, snaps);
  const lastAge = last ? dayDiff(pub.publishedOn, last.measuredOn) ?? -1 : -1;
  for (const c of CHECKPOINTS) if (age >= c && lastAge < c) return c;
  return null;
}

/* ---------------- links ---------------- */

/** A YouTube video id from a link or a bare id. */
export function youtubeId(raw: string | undefined | null): string | null {
  const s = String(raw ?? '').trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtu.be') return /^[A-Za-z0-9_-]{11}/.exec(u.pathname.slice(1))?.[0] ?? null;
    if (host === 'youtube.com' || host === 'music.youtube.com') {
      const v = u.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const m = /^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})/.exec(u.pathname);
      return m?.[1] ?? null;
    }
  } catch {
    /* not a link */
  }
  return null;
}

const HOSTS: readonly [RegExp, Platform][] = [
  [/(^|\.)youtube\.com$|^youtu\.be$/, 'youtube'],
  [/(^|\.)tiktok\.com$/, 'tiktok'],
  [/(^|\.)instagram\.com$/, 'instagram'],
  [/(^|\.)(facebook\.com|fb\.watch)$/, 'facebook'],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'linkedin'],
  [/(^|\.)(x|twitter)\.com$/, 'x'],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, 'whatsapp']
];

/** The network a link is on; null for an address of none of them. */
export function platformOfUrl(raw: string | undefined | null): Platform | null {
  try {
    const u = new URL(String(raw ?? '').trim());
    const found = HOSTS.find(([host]) => host.test(u.hostname))?.[1] ?? null;
    return found === 'youtube' && u.pathname.startsWith('/shorts/') ? 'youtube_shorts' : found;
  } catch {
    return null;
  }
}

const utmWord = (s: string) =>
  String(s ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_\-.]/g, '');

/**
 * A link tagged the way Hootsuite and Buffer do it: source = the platform,
 * medium = social, campaign = shared by every post of the campaign, content =
 * the item. Lowercase, so "Instagram" and "instagram" never split a report.
 */
export function utmUrl(
  base: string,
  t: { source: string; campaign: string; content?: string; medium?: string }
): string | null {
  let u: URL;
  try {
    u = new URL(base);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  u.searchParams.set('utm_source', utmWord(t.source));
  u.searchParams.set('utm_medium', utmWord(t.medium ?? 'social'));
  if (t.campaign) u.searchParams.set('utm_campaign', utmWord(t.campaign));
  if (t.content) u.searchParams.set('utm_content', utmWord(t.content));
  return u.toString();
}

/* ---------------- CSV ---------------- */

/** RFC 4180-ish: quotes, doubled quotes, commas and newlines inside quotes; tab-separated too. */
export function parseCsv(text: string): string[][] {
  const src = String(text ?? '').replace(/^\uFEFF/, '');
  const firstLine = src.split(/\r?\n/, 1)[0] ?? '';
  const sep = firstLine.includes('\t') && !firstLine.includes(',') ? '\t' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  return rows;
}

/**
 * Column names we understand, lowercased. The board's own export first, then
 * the names YouTube Studio, TikTok Studio and Meta use in theirs.
 */
const COLUMNS: Record<string, string[]> = {
  item: ['video_id', 'item', 'item_id'],
  title: ['title', 'video title', 'post title', 'video_title'],
  lang: ['lang', 'language'],
  platform: ['platform', 'network'],
  publishedOn: ['published_on', 'video publish time', 'publish time', 'post time', 'date posted', 'published'],
  url: ['url', 'link', 'permalink', 'video link'],
  externalId: ['content', 'video id', 'post id'],
  measuredOn: ['measured_on', 'date', 'measured'],
  views: ['views', 'video views', 'plays'],
  reach: ['reach', 'accounts reached'],
  likes: ['likes'],
  comments: ['comments', 'comments added'],
  shares: ['shares'],
  saves: ['saves', 'saved'],
  watchMinutes: ['watch_minutes', 'watch time (minutes)'],
  watchHours: ['watch time (hours)'],
  avgViewPct: ['avg_watch_pct', 'average percentage viewed (%)', 'average percentage viewed', 'watched full video (%)'],
  linkClicks: ['link_clicks', 'link clicks', 'clicks'],
  followers: ['followers', 'subscribers', 'subscribers gained', 'new followers'],
  notes: ['notes']
};

export type Row = Partial<Record<keyof typeof COLUMNS, string>>;

/** Rows with our field names, from a CSV whose first row is the header. */
export function readRows(text: string): { rows: Row[]; unknown: string[] } {
  const table = parseCsv(text);
  if (table.length < 2) return { rows: [], unknown: [] };
  const header = table[0].map((h) => h.trim().toLowerCase());
  const field = header.map((h) => (Object.keys(COLUMNS) as (keyof typeof COLUMNS)[]).find((k) => COLUMNS[k].includes(h)) ?? null);
  const unknown = header.filter((_, i) => !field[i]);
  const rows = table.slice(1).map((cells) => {
    const r: Row = {};
    field.forEach((f, i) => {
      if (f && cells[i] !== undefined && cells[i].trim() !== '') r[f] = cells[i].trim();
    });
    return r;
  });
  // A YouTube Studio export starts with a "Total" row.
  return { rows: rows.filter((r) => String(r.externalId ?? r.item ?? '').toLowerCase() !== 'total'), unknown };
}

const asDate = (v: string | undefined): string | undefined => {
  if (!v) return undefined;
  if (isDate(v)) return v;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : today(d);
};

export const asPlatform = (v: string | undefined, fallback: Platform): Platform => {
  const s = String(v ?? '').trim().toLowerCase().replace(/\s+/g, '_');
  return (PLATFORMS as readonly string[]).includes(s) ? (s as Platform) : fallback;
};

export interface ImportPlan {
  items: Item[];
  pubs: Publication[];
  snaps: Snapshot[];
  skipped: number;
}

/**
 * What a CSV adds: a snapshot per row, and the items and publications it names
 * that do not exist yet. A row is matched to a publication by its link or
 * platform id first, then by item + platform + language.
 */
export function planCsvImport(
  rows: readonly Row[],
  have: { items: readonly Item[]; pubs: readonly Publication[] },
  opts: { platform: Platform; lang: string; measuredOn: string; source?: Source }
): ImportPlan {
  const items: Item[] = [];
  const pubs: Publication[] = [];
  const snaps: Snapshot[] = [];
  const allItems = () => [...have.items, ...items];
  const allPubs = () => [...have.pubs, ...pubs];
  let skipped = 0;

  for (const r of rows) {
    const platform = asPlatform(r.platform, opts.platform);
    const lang = (r.lang || opts.lang || 'he').toLowerCase();
    const ext = r.externalId || youtubeId(r.url) || undefined;
    let pub =
      allPubs().find((p) => (ext && p.externalId === ext) || (r.url && p.url === r.url)) ??
      (r.item ? allPubs().find((p) => p.item === idFrom(r.item!) && p.platform === platform && p.lang === lang) : undefined);

    if (!pub) {
      const itemId = idFrom(r.item || (r.title ? r.title.slice(0, 60) : ext || '') || '');
      if (!r.item && !r.title && !ext) {
        skipped++;
        continue;
      }
      if (!allItems().some((i) => i.id === itemId)) {
        items.push({
          id: itemId,
          title: r.title || r.item || ext || itemId,
          type: platform === 'youtube_shorts' || platform === 'tiktok' ? 'short' : 'video',
          status: 'published',
          lang
        });
      }
      pub = {
        id: safeId(`${itemId}.${platform}.${lang}${ext ? '.' + ext : ''}`),
        item: itemId,
        platform,
        lang,
        url: r.url,
        externalId: ext,
        publishedOn: asDate(r.publishedOn)
      };
      pubs.push(pub);
    }

    const measuredOn = asDate(r.measuredOn) ?? opts.measuredOn;
    const watchMinutes = num(r.watchMinutes) ?? (num(r.watchHours) !== null ? num(r.watchHours)! * 60 : null);
    const snap: Snapshot = {
      id: safeId(`${pub.id}.${measuredOn}`),
      pub: pub.id,
      measuredOn,
      views: num(r.views),
      reach: num(r.reach),
      likes: num(r.likes),
      comments: num(r.comments),
      shares: num(r.shares),
      saves: num(r.saves),
      watchMinutes,
      avgViewPct: num(r.avgViewPct),
      linkClicks: num(r.linkClicks),
      followers: num(r.followers),
      source: opts.source ?? 'csv',
      notes: r.notes
    };
    if (METRICS.every((m) => snap[m] === null || snap[m] === undefined)) {
      skipped++;
      continue;
    }
    snaps.push(snap);
  }
  return { items, pubs, snaps, skipped };
}

/* ---------------- the board we started from ---------------- */

const STATUS_FROM_BOARD: Record<string, Status> = { todo: 'idea', doing: 'prep', ready: 'ready' };

/** YouTube ids written as `abc…` inside the board's "youtube" cell. */
const idsIn = (cell: unknown) => [...String(cell ?? '').matchAll(/`([A-Za-z0-9_-]{11})`/g)].map((m) => m[1]);

/**
 * The "לוח סרטוני 1lev1" board (its data.json: videos, prep, metrics) as
 * items, publications and snapshots. Run once, for the rikma that owns it.
 */
export function planBoardImport(board: any): ImportPlan {
  const items: Item[] = [];
  const pubs: Publication[] = [];
  const snaps: Snapshot[] = [];
  let skipped = 0;

  for (const v of Array.isArray(board?.videos) ? board.videos : []) {
    if (!v?.id) {
      skipped++;
      continue;
    }
    const id = safeId(v.id);
    const lang = String(v.lang || 'he');
    const published = String(v.youtube ?? '').includes('✅') || [v.instagram, v.tiktok, v.facebook].some((x: unknown) => String(x ?? '').includes('✅'));
    items.push({
      id,
      title: String(v.title || v.id),
      type: /^\d+:\d+$/.test(String(v.length)) && Number(String(v.length).split(':')[0]) >= 2 ? 'video' : 'short',
      status: published ? 'published' : 'idea',
      lang,
      hook: v.hook || undefined,
      audience: v.audience || undefined,
      notes: v.body || undefined
    });
    for (const yt of idsIn(v.youtube)) {
      pubs.push({ id: safeId(`${id}.youtube.${lang}.${yt}`), item: id, platform: 'youtube', lang, externalId: yt, url: `https://youtu.be/${yt}` });
    }
  }

  for (const p of Array.isArray(board?.prep) ? board.prep : []) {
    if (!p?.id || items.some((i) => i.id === safeId(p.id))) {
      skipped += p?.id ? 0 : 1;
      continue;
    }
    items.push({
      id: safeId(p.id),
      title: String(p.title || p.id),
      type: 'short',
      status: STATUS_FROM_BOARD[p.status] ?? 'idea',
      script: p.body || p.script || undefined,
      notes: p.notes || undefined
    });
  }

  for (const m of Array.isArray(board?.metrics) ? board.metrics : []) {
    if (!m?.video_id || !isDate(m.measured_on)) {
      skipped++;
      continue;
    }
    const item = safeId(m.video_id);
    const platform = asPlatform(m.platform, 'youtube');
    const lang = String(m.lang || 'he');
    const ext = youtubeId(m.url) ?? undefined;
    let pub = pubs.find((p) => (ext && p.externalId === ext) || (m.url && p.url === m.url));
    if (!pub) {
      if (!items.some((i) => i.id === item)) items.push({ id: item, title: item, type: 'video', status: 'published', lang });
      pub = { id: safeId(`${item}.${platform}.${lang}${ext ? '.' + ext : ''}`), item, platform, lang, url: m.url || undefined, externalId: ext };
      pubs.push(pub);
    }
    if (!pub.publishedOn && isDate(m.published_on)) pub.publishedOn = m.published_on;
    snaps.push({
      id: safeId(`${pub.id}.${m.measured_on}`),
      pub: pub.id,
      measuredOn: m.measured_on,
      views: num(m.views),
      likes: num(m.likes),
      comments: num(m.comments),
      shares: num(m.shares),
      saves: num(m.saves),
      avgViewPct: num(m.avg_watch_pct),
      linkClicks: num(m.link_clicks),
      source: 'import',
      notes: m.notes || undefined
    });
  }
  return { items, pubs, snaps, skipped };
}

/** Only what is not there yet: an import run twice adds nothing twice. */
export function onlyNew(plan: ImportPlan, have: Pick<PromoData, 'items' | 'pubs'>): ImportPlan {
  const items = new Set(have.items.map((i) => i.id));
  const pubs = new Set(have.pubs.map((p) => p.id));
  return { ...plan, items: plan.items.filter((i) => !items.has(i.id)), pubs: plan.pubs.filter((p) => !pubs.has(p.id)) };
}
