/**
 * The Amana's shared base, read from and written to Strapi
 * (docs/inprogress/PLAN_AMANA_BASE.md). Strapi holds rows; every rule is here.
 *
 * - Open unless `AMANA_BASE=off`. The two one-way ids below are made with a secret
 *   of its own, or with one made from `API_KEY_NONCE`, which every server has.
 * - A signature and an answer of one browser carry two different ids, so nobody
 *   who reads the tables can put a name beside a "no".
 * - It asks /api/send itself and not through `sendToSer`, which writes every
 *   answer it gets to the server's log.
 */
import { createHmac, randomUUID } from 'node:crypto';
import { env } from '$env/dynamic/private';
import {
  FIRST_HE,
  POINTS,
  POINT_NOTES,
  TALLY_MIN,
  plainText,
  wholeBecause,
  type No,
  type Offer,
  type Part,
  type Point
} from '$lib/amana/base';

type Fetch = typeof globalThis.fetch;

export class AmanaError extends Error {
  constructor(public code: 'down' | 'changed') {
    super(code);
  }
}

/** Changing either one parts every browser from what it signed and answered. */
const secret = (): string => {
  const own = (env.AMANA_SECRET ?? '').trim();
  const shared = (env.API_KEY_NONCE ?? '').trim();
  if (own || shared.length < 32) return own;
  return createHmac('sha256', shared).update('amana-base').digest('hex');
};
/** A short secret would let a reader of the tables try every id; then the page stays closed. */
export const amanaIsOpen = (): boolean => env.AMANA_BASE !== 'off' && secret().length >= 24;

export const newVisitor = (): string => randomUUID();
export const isVisitor = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v);
const idFor = (use: 'answer' | 'sign', visitor: string): string =>
  createHmac('sha256', secret()).update(`${use}:${visitor}`).digest('hex').slice(0, 40);

async function ask(fetch: Fetch, queId: string, arg: Record<string, unknown> = {}): Promise<any> {
  let body: any;
  try {
    const res = await fetch('/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isSer: true, data: { arg, queId } })
    });
    body = await res.json();
  } catch {
    throw new AmanaError('down');
  }
  if (body?.errors?.length || !body?.data) {
    if (body?.errors?.some((e: any) => e?.message === 'This attribute must be unique')) return null;
    throw new AmanaError('down');
  }
  return body.data;
}

const rows = (v: any): { id: string; attributes: any }[] => (Array.isArray(v?.data) ? v.data : []);
const total = (v: any): number => Number(v?.meta?.pagination?.total ?? 0);

// ── the text ──

export interface BaseText {
  id: string;
  lang: string;
  parts: Part[];
  version: { id: string; key: string; number: number };
  /** Strapi's id of each point. */
  points: Partial<Record<Point, string>>;
}

const TEXT_MS = 60_000;
const COUNT_MS = 30_000;
const texts = new Map<string, { at: number; text: BaseText | null }>();
const counted = new Map<string, { at: number; counts: Counts }>();
/** Tests only. */
export const forget = (): void => (texts.clear(), counted.clear());

async function readText(fetch: Fetch, lang: string): Promise<BaseText | null> {
  const row = rows((await ask(fetch, 'amanaCurrentText', { lang }))?.amanaTexts)[0];
  const v = row?.attributes?.version?.data;
  if (!v || !Array.isArray(row.attributes.parts)) return null;
  const points: BaseText['points'] = {};
  for (const p of rows(v.attributes.intentions)) points[p.attributes.key as Point] = p.id;
  return { id: row.id, lang, parts: row.attributes.parts, version: { id: v.id, key: v.attributes.key, number: v.attributes.number }, points };
}

/** Write version 1 in Hebrew, once. Two servers doing it together meet the unique keys and read the same rows. */
async function plant(fetch: Fetch): Promise<void> {
  const now = new Date().toISOString();
  for (const key of POINTS) await ask(fetch, 'amanaIntentionCreate', { data: { key, clause: 1, note: POINT_NOTES[key] } });
  const intentions = rows((await ask(fetch, 'amanaIntentions', { keys: POINTS })).amanaIntentions).map((r) => r.id);
  await ask(fetch, 'amanaVersionCreate', {
    data: { key: '1:1', clause: 1, number: 1, intentions, state: 'current', lockedAt: now }
  });
  const version = rows((await ask(fetch, 'amanaVersionByKey', { key: '1:1' })).amanaVersions)[0]?.id;
  if (!version) throw new AmanaError('down');
  const text = plainText(FIRST_HE);
  const hash = createHmac('sha256', 'amana-text').update(text).digest('hex').slice(0, 12);
  await ask(fetch, 'amanaTextCreate', {
    data: { key: `1:1:he:${hash}`, version, lang: 'he', parts: FIRST_HE, text, state: 'current', source: 'person', lockedAt: now }
  });
}

/** The current text in a language, or null when there is none in it yet. */
export async function currentText(fetch: Fetch, lang: string): Promise<BaseText | null> {
  const held = texts.get(lang);
  if (held && Date.now() - held.at < TEXT_MS) return held.text;
  let text = await readText(fetch, lang);
  if (!text && lang === 'he') {
    // Only an empty table is planted: a version that was taken down on purpose stays down.
    const there = rows((await ask(fetch, 'amanaVersionByKey', { key: '1:1' })).amanaVersions).length > 0;
    if (!there) {
      await plant(fetch);
      text = await readText(fetch, lang);
    }
  }
  texts.set(lang, { at: Date.now(), text });
  return text;
}

// ── counts ──

export interface Counts {
  signed: number;
  no: number;
  defence: number;
  points: Record<Point, { no: number; defence: number }>;
}

export async function countsOf(fetch: Fetch, version: string): Promise<Counts> {
  const held = counted.get(version);
  if (held && Date.now() - held.at < COUNT_MS) return held.counts;
  const [all, ...each] = await Promise.all([
    ask(fetch, 'amanaCounts', { version }),
    ...POINTS.map((point) => ask(fetch, 'amanaPointCounts', { version, point }))
  ]);
  const counts: Counts = {
    signed: total(all.signed),
    no: total(all.no),
    defence: total(all.defence),
    points: Object.fromEntries(POINTS.map((p, i) => [p, { no: total(each[i].no), defence: total(each[i].defence) }])) as Counts['points']
  };
  counted.set(version, { at: Date.now(), counts });
  return counts;
}

// ── one visitor ──

export interface Mine {
  signed: { name: string } | null;
  no: Partial<Record<Point, No['because']>>;
}

const signKey = (visitor: string, text: BaseText) => `${idFor('sign', visitor)}:${text.version.key}`;
const answerKeys = (visitor: string, text: BaseText) => {
  const whole = `${idFor('answer', visitor)}:t${text.id}`;
  return { whole, point: (p: Point) => `${whole}:${p}` };
};

export async function mineOf(fetch: Fetch, visitor: string | null, text: BaseText): Promise<Mine> {
  if (!visitor) return { signed: null, no: {} };
  const keys = answerKeys(visitor, text);
  const [s, a] = await Promise.all([
    ask(fetch, 'amanaSignatureByKey', { key: signKey(visitor, text) }),
    ask(fetch, 'amanaAnswersByKeys', { keys: POINTS.map(keys.point) })
  ]);
  const sig = rows(s.amanaSignatures)[0]?.attributes;
  const no: Mine['no'] = {};
  for (const r of rows(a.amanaAnswers)) {
    const p = POINTS.find((x) => keys.point(x) === r.attributes.key);
    if (p && r.attributes.say === false) no[p] = r.attributes.because === 'defence' ? 'defence' : 'other';
  }
  return { signed: sig && !sig.endedAt ? { name: sig.name } : null, no };
}

/** Create a row, or change the one that already has this key. */
async function put(fetch: Fetch, what: 'Answer' | 'Signature', key: string, data: Record<string, unknown>): Promise<void> {
  const find = async () =>
    what === 'Answer'
      ? rows((await ask(fetch, 'amanaAnswersByKeys', { keys: [key] })).amanaAnswers)[0]
      : rows((await ask(fetch, 'amanaSignatureByKey', { key })).amanaSignatures)[0];
  let row = await find();
  if (!row) {
    // Of two at the same moment the database refuses one, and Strapi calls that an internal error.
    if (await ask(fetch, `amana${what}Create`, { data: { ...data, key } }).catch(() => null)) return;
    row = await find(); // someone (the same visitor, twice) was faster
    if (!row) throw new AmanaError('down');
  }
  await ask(fetch, `amana${what}Update`, { id: row.id, data });
}

/** Take back every "no" of this visitor that is not in `keep`. */
async function clearNos(fetch: Fetch, visitor: string, text: BaseText, keep: Point[] = []): Promise<void> {
  const keys = answerKeys(visitor, text);
  const off = [...POINTS.filter((p) => !keep.includes(p)).map(keys.point), ...(keep.length ? [] : [keys.whole])];
  const found = rows((await ask(fetch, 'amanaAnswersByKeys', { keys: off })).amanaAnswers).filter((r) => r.attributes.say === false);
  await Promise.all(found.map((r) => ask(fetch, 'amanaAnswerUpdate', { id: r.id, data: { say: true, because: null, stop: null } })));
}

export async function sign(fetch: Fetch, visitor: string, text: BaseText, name: string): Promise<void> {
  await put(fetch, 'Signature', signKey(visitor, text), {
    name,
    signedBy: idFor('sign', visitor),
    text: text.id,
    signedAt: new Date().toISOString(),
    endedAt: null,
    endedBy: null
  });
  await clearNos(fetch, visitor, text);
  counted.delete(text.version.id);
}

/** The row stays, so a count of the past can be made again. The name goes: it was given to a signature that is no more. */
export async function withdraw(fetch: Fetch, visitor: string, text: BaseText): Promise<void> {
  const row = rows((await ask(fetch, 'amanaSignatureByKey', { key: signKey(visitor, text) })).amanaSignatures)[0];
  if (row && !row.attributes.endedAt) {
    await ask(fetch, 'amanaSignatureUpdate', { id: row.id, data: { endedAt: new Date().toISOString(), endedBy: 'withdrawn', name: '-' } });
  }
  counted.delete(text.version.id);
}

/** Not to every point. The signature, if there was one, ends: nobody is counted on both sides. */
export async function answerNo(fetch: Fetch, visitor: string, text: BaseText, nos: Partial<Record<Point, No>>): Promise<void> {
  const keys = answerKeys(visitor, text);
  const voter = idFor('answer', visitor);
  await withdraw(fetch, visitor, text);
  for (const p of POINTS) {
    const n = nos[p];
    if (!n) continue;
    await put(fetch, 'Answer', keys.point(p), {
      voter, text: text.id, intention: text.points[p], say: false, because: n.because, stop: n.stop || null, lang: text.lang
    });
  }
  await put(fetch, 'Answer', keys.whole, { voter, text: text.id, say: false, because: wholeBecause(nos), lang: text.lang });
  await clearNos(fetch, visitor, text, Object.keys(nos) as Point[]);
  counted.delete(text.version.id);
}

// ── changes people offer ──

export interface ShownOffer extends Offer {
  id: string;
  sameMeaning: boolean;
  /** From an earlier draft of the Amana, and not from a visitor: the page says so beside it. */
  draft: boolean;
}

export async function openOffers(fetch: Fetch, text: BaseText): Promise<ShownOffer[]> {
  const list = rows((await ask(fetch, 'amanaProposalsOpen', { version: text.version.id, lang: text.lang })).amanaProposals);
  return list.map(({ id, attributes: a }) => ({
    id, kind: a.kind, point: a.intention?.data?.attributes?.key, part: a.part ?? null, words: a.words ?? '', sameMeaning: a.sameMeaning === true,
    draft: a.origin === 'draft'
  }));
}

/** Kept as `waiting`: a person reads it in Strapi and turns it to `open` before anyone sees it. */
export async function offer(fetch: Fetch, visitor: string, text: BaseText, o: Offer): Promise<void> {
  await ask(fetch, 'amanaProposalCreate', {
    data: {
      kind: o.kind, base: text.version.id, intention: text.points[o.point], part: o.part, words: o.words || null,
      lang: text.lang, state: 'waiting', origin: 'visitor', author: idFor('answer', visitor)
    }
  });
}

export interface Tally {
  answers: number;
  /** Percent of yes, or null while there are fewer than TALLY_MIN answers. */
  say: number | null;
  hear: number | null;
}

/** Both questions, answered together. What others said comes back only now. */
export async function judge(fetch: Fetch, visitor: string, text: BaseText, id: string, say: boolean, hear: boolean): Promise<Tally | null> {
  if (!(await openOffers(fetch, text)).some((o) => o.id === id)) return null;
  const voter = idFor('answer', visitor);
  await put(fetch, 'Answer', `${voter}:p${id}`, { voter, proposal: id, say, hear, lang: text.lang });
  const t = await ask(fetch, 'amanaProposalTally', { id });
  const answers = total(t.all);
  const pct = (v: any) => (answers < TALLY_MIN ? null : Math.round((total(v) / answers) * 100));
  return { answers, say: pct(t.say), hear: pct(t.hear) };
}

// ── personal sentences (only where the AI part is open) ──

export async function shownSayings(fetch: Fetch, lang: string): Promise<{ id: string; words: string; no: Point[] }[]> {
  return rows((await ask(fetch, 'amanaSayingsShown', { lang })).amanaSayings).map(({ id, attributes: a }) => ({
    id, words: a.words, no: rows(a.disagrees).map((d) => d.attributes.key)
  }));
}

/** Asked to be shown: waits for a person. It holds no id of its writer at all. */
export async function keepSaying(fetch: Fetch, text: BaseText, words: string, no: Point[]): Promise<void> {
  await ask(fetch, 'amanaSayingCreate', {
    data: { key: randomUUID(), kind: 'personal', lang: text.lang, words, disagrees: no.map((p) => text.points[p]).filter(Boolean), state: 'waiting' }
  });
}
