/**
 * What a report about published posts adds to a rikma's tracker — pure.
 *
 * An agent, a screen and YouTube all speak in links and dates, not in record
 * ids. These turn what they say into records to save, matched to what is
 * already there, so reporting the same post twice never makes two of it.
 */
import {
  METRICS,
  idFrom,
  isDate,
  newId,
  num,
  safeId,
  today,
  youtubeId,
  type Item,
  type ItemType,
  type Metric,
  type Platform,
  type PromoData,
  type Publication,
  type Snapshot,
  type Source
} from './model';
import { webUrl } from './plugin';

/** The post's own id on its network, when the link says it. */
export const externalIdOf = (platform: Platform | undefined, url: string | undefined): string | undefined =>
  !platform || platform.startsWith('youtube') ? (youtubeId(url) ?? undefined) : undefined;

/** The same address however it was copied: no tracking words, no trailing slash. */
function sameAddress(a: string | undefined, b: string | undefined): boolean {
  const plain = (v: string | undefined) => {
    const url = webUrl(v);
    if (!url) return null;
    const u = new URL(url);
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|igsh|fbclid|si$|share_|_r$|_t$)/.test(k)) u.searchParams.delete(k);
    return `${u.hostname.replace(/^(www|m)\./, '')}${u.pathname.replace(/\/+$/, '')}${u.search}`;
  };
  const x = plain(a);
  return x !== null && x === plain(b);
}

/** The publication a link or a network id is about. */
export function findPublication(pubs: readonly Publication[], ref: { id?: string; url?: string; externalId?: string }): Publication | null {
  if (ref.id) return pubs.find((p) => p.id === ref.id) ?? null;
  const ext = ref.externalId ?? externalIdOf(undefined, ref.url);
  return pubs.find((p) => (ext && p.externalId === ext) || sameAddress(p.url, ref.url)) ?? null;
}

export interface PostReport {
  itemId?: string;
  /** Names the item when there is no id; a new item is made when no item has this title. */
  itemTitle?: string;
  platform: Platform;
  lang?: string;
  url?: string;
  externalId?: string;
  account?: string;
  publishedOn?: string;
  paid?: boolean;
  budget?: number;
}

export interface PostPlan {
  items: Item[];
  pubs: Publication[];
  /** What could not be placed, in the order it was given. */
  refused: { index: number; reason: 'unknownItem' | 'noItem' }[];
  /** One a report, null where it was refused. */
  saved: ({ publicationId: string; itemId: string; created: boolean } | null)[];
}

const typeFor = (p: Platform): ItemType =>
  p === 'youtube' ? 'video' : p === 'linkedin' || p === 'x' || p === 'whatsapp' || p === 'site' ? 'text' : 'short';

/** Posts that went up → the publications (and new items) to save. */
export function planPublications(posts: readonly PostReport[], have: PromoData, now = new Date()): PostPlan {
  const items = new Map<string, Item>();
  const pubs = new Map<string, Publication>();
  const refused: PostPlan['refused'] = [];
  const saved: PostPlan['saved'] = [];
  const allItems = () => [...have.items.filter((i) => !items.has(i.id)), ...items.values()];
  const allPubs = () => [...have.pubs.filter((p) => !pubs.has(p.id)), ...pubs.values()];

  posts.forEach((post, index) => {
    const url = webUrl(post.url);
    const externalId = post.externalId || externalIdOf(post.platform, url);
    const known = url || externalId ? findPublication(allPubs(), { url, externalId }) : null;
    const lang = post.lang?.trim().toLowerCase() || known?.lang || 'he';

    const wantedId = post.itemId ?? known?.item;
    const title = post.itemTitle?.replace(/\s+/g, ' ').trim();
    let item = wantedId ? allItems().find((i) => i.id === wantedId) : title ? allItems().find((i) => i.title === title) : undefined;
    if (!item && wantedId) {
      refused.push({ index, reason: 'unknownItem' });
      saved.push(null);
      return;
    }
    if (!item && !title) {
      refused.push({ index, reason: 'noItem' });
      saved.push(null);
      return;
    }
    item ??= { id: newId('i'), title: title!, type: typeFor(post.platform), status: 'published', lang, createdAt: now.toISOString() };
    // Something of it is up now, whatever step it stood at.
    items.set(item.id, item.status === 'published' ? item : { ...item, status: 'published' });

    // No link yet: the item's one post on this network in this language.
    const base = known ?? (url || externalId ? null : (allPubs().find((p) => p.item === item!.id && p.platform === post.platform && p.lang === lang) ?? null));
    const pub: Publication = {
      ...(base ?? { id: safeId(`${item.id}.${post.platform}.${lang}.${externalId ?? (url ? idFrom(url).slice(-40) : newId('p').slice(2))}`), item: item.id, platform: post.platform, lang }),
      platform: post.platform,
      lang,
      ...(url ? { url } : {}),
      ...(externalId ? { externalId } : {}),
      ...(post.account ? { account: post.account } : {}),
      ...(isDate(post.publishedOn) ? { publishedOn: post.publishedOn } : {}),
      ...(post.paid !== undefined ? { paid: post.paid } : {}),
      ...(post.budget !== undefined ? { budget: post.budget } : {})
    };
    pubs.set(pub.id, pub);
    saved.push({ publicationId: pub.id, itemId: item.id, created: !base });
  });

  // An item that was already published and not renamed needs no write.
  const changed = [...items.values()].filter((i) => have.items.find((h) => h.id === i.id) !== i);
  return { items: changed, pubs: [...pubs.values()], refused, saved };
}

export type StatsReport = { publicationId?: string; url?: string; externalId?: string; measuredOn?: string; notes?: string } & Partial<
  Record<Metric, number | null>
>;

export interface StatsPlan {
  snaps: Snapshot[];
  /** Reports about a post the tracker does not know. */
  unmatched: number[];
  /** Reports with no number in them. */
  empty: number[];
}

/**
 * Numbers read today → snapshots. One a publication a day: measuring again on
 * the same day corrects that day, and keeps the numbers the new report left out.
 */
export function planStats(reports: readonly StatsReport[], have: PromoData, source: Source, on: string = today()): StatsPlan {
  const snaps = new Map<string, Snapshot>();
  const unmatched: number[] = [];
  const empty: number[] = [];
  reports.forEach((r, index) => {
    const pub = findPublication(have.pubs, { id: r.publicationId, url: r.url, externalId: r.externalId });
    if (!pub) {
      unmatched.push(index);
      return;
    }
    const numbers = Object.fromEntries(METRICS.flatMap((m) => (num(r[m]) === null ? [] : [[m, num(r[m])]])));
    if (!Object.keys(numbers).length) {
      empty.push(index);
      return;
    }
    const measuredOn = isDate(r.measuredOn) ? r.measuredOn : on;
    const id = safeId(`${pub.id}.${measuredOn}`);
    const before = snaps.get(id) ?? have.snaps.find((s) => s.id === id);
    snaps.set(id, { ...before, id, pub: pub.id, measuredOn, ...numbers, source, ...(r.notes ? { notes: r.notes } : {}) });
  });
  return { snaps: [...snaps.values()], unmatched, empty };
}
