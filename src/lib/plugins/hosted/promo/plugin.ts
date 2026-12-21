/**
 * The promo tracker as a hosted plugin: what its three kinds of record may hold.
 */
import type { HostedPlugin, HostedRecord } from '../types';
import { agreedItem } from './question';
import {
  ITEM_TYPES,
  METRICS,
  PLATFORMS,
  SOURCES,
  STATUSES,
  isDate,
  num,
  type Item,
  type PromoData,
  type Publication,
  type Snapshot
} from './model';

export const PROMO_KEY = 'promo';

const ID = /^[A-Za-z0-9_.:@~-]{1,120}$/;
const id = (v: unknown): string | null => (typeof v === 'string' && ID.test(v) ? v : null);
const oneOf = <T extends string>(list: readonly T[], v: unknown): T | null => ((list as readonly unknown[]).includes(v) ? (v as T) : null);
/** One line of text, or undefined. */
const line = (v: unknown, max: number): string | undefined =>
  typeof v === 'string' && v.trim() ? v.replace(/\s+/g, ' ').trim().slice(0, max) : undefined;
/** Text that keeps its line breaks. */
const text = (v: unknown, max: number): string | undefined => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);
const date = (v: unknown): string | undefined => (isDate(v) && !Number.isNaN(Date.parse(v)) ? v : undefined);
const LANG = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})?$/;
const lang = (v: unknown): string | undefined => {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return LANG.test(s) ? s : undefined;
};

/** An http(s) address a member can be sent to, or undefined. */
export function webUrl(v: unknown): string | undefined {
  if (typeof v !== 'string' || !v.trim() || v.length > 1000) return undefined;
  try {
    const u = new URL(v.trim());
    return (u.protocol === 'https:' || u.protocol === 'http:') && !u.username && !u.password ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** Without the fields that hold nothing, so a row says only what is known. */
const compact = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

export function normalizeItem(raw: Record<string, unknown>): Item | null {
  const key = id(raw.id);
  const title = line(raw.title, 200);
  if (!key || !title) return null;
  return compact<Item>({
    id: key,
    title,
    type: oneOf(ITEM_TYPES, raw.type) ?? 'short',
    status: oneOf(STATUSES, raw.status) ?? 'idea',
    lang: lang(raw.lang),
    campaign: line(raw.campaign, 80),
    owner: line(raw.owner, 80),
    plannedOn: date(raw.plannedOn),
    hook: line(raw.hook, 300),
    audience: line(raw.audience, 200),
    script: text(raw.script, 5000),
    notes: text(raw.notes, 1500),
    createdAt: typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt)) ? raw.createdAt.slice(0, 30) : undefined
  });
}

export function normalizePublication(raw: Record<string, unknown>): Publication | null {
  const key = id(raw.id);
  const item = id(raw.item);
  const platform = oneOf(PLATFORMS, raw.platform);
  if (!key || !item || !platform) return null;
  const budget = num(raw.budget);
  return compact<Publication>({
    id: key,
    item,
    platform,
    lang: lang(raw.lang) ?? 'he',
    url: webUrl(raw.url),
    externalId: line(raw.externalId, 100),
    account: line(raw.account, 100),
    publishedOn: date(raw.publishedOn),
    paid: raw.paid === true ? true : undefined,
    budget: budget !== null && budget >= 0 ? budget : undefined
  });
}

export function normalizeSnapshot(raw: Record<string, unknown>): Snapshot | null {
  const key = id(raw.id);
  const pub = id(raw.pub);
  const measuredOn = date(raw.measuredOn);
  if (!key || !pub || !measuredOn) return null;
  const numbers: Partial<Snapshot> = {};
  for (const m of METRICS) {
    const v = num(raw[m]);
    // Followers gained may be a loss; every other number counts up from 0.
    if (v !== null && (v >= 0 || m === 'followers')) numbers[m] = v;
  }
  if (Object.keys(numbers).length === 0) return null;
  return compact<Snapshot>({
    id: key,
    pub,
    measuredOn,
    ...numbers,
    source: oneOf(SOURCES, raw.source) ?? 'manual',
    notes: line(raw.notes, 300)
  });
}

const record = (r: object | null) => r as HostedRecord | null;

export const promoPlugin: HostedPlugin = {
  key: PROMO_KEY,
  kinds: {
    item: (r) => record(normalizeItem(r)),
    pub: (r) => record(normalizePublication(r)),
    snap: (r) => record(normalizeSnapshot(r))
  },
  // An item takes its publications with it, and a publication its measurements.
  dependents: (ref, all) => {
    const pubs = ref.kind === 'item' ? (all.pub ?? []).filter((p) => p.item === ref.id).map((p) => p.id) : ref.kind === 'pub' ? [ref.id] : [];
    const snaps = (all.snap ?? []).filter((s) => pubs.includes(String(s.pub)));
    return [
      ...snaps.map((s) => ({ kind: 'snap', id: s.id })),
      ...(ref.kind === 'item' ? pubs.map((p) => ({ kind: 'pub', id: p })) : [])
    ];
  },
  // An item was brought to the rikma under its own id (./question).
  onDecision: ({ externalId, go, values }, all) => {
    const item = promoData(all).items.find((i) => i.id === externalId);
    const agreed = go && item ? agreedItem(item, values) : null;
    const data = agreed && normalizeItem({ ...agreed });
    return data ? [{ kind: 'item', data: record(data)! }] : [];
  }
};

export const promoData = (all: Record<string, unknown[]>): PromoData => ({
  items: (all.item ?? []) as Item[],
  pubs: (all.pub ?? []) as Publication[],
  snaps: (all.snap ?? []) as Snapshot[]
});
