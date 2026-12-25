/**
 * A question a member, a tool or a site puts to the rikma — pure
 * (docs/HOWTO_ADD_PLUGIN.md, docs/HOWTO_CONNECT_SITE.md,
 * docs/inprogress/PLAN_BRING_TO_CONSENT.md).
 *
 * 1lev1 does not know what a plugin keeps, or what somebody's site decides about.
 * It knows how a rikma agrees. So the asker brings a question with parameters,
 * and gets back what the rikma decided — or where the vote stands.
 *
 * The version on the table is an `Answer`: `go` (do it, or leave it as it is) and
 * a value for every parameter. A member who wants it otherwise puts another
 * answer on the table; "leave it as it is" is one of those, not a veto. With no
 * parameters there is nothing to negotiate but `go`, so a question with
 * parameters is always the better one to bring.
 *
 * Everything here was written by somebody else's code: `normalizeDraft` and
 * `normalizeAnswer` are the only way in, and they accept their own output.
 */

export const FIELD_TYPES = ['text', 'longText', 'number', 'choice', 'choices', 'yesNo', 'date', 'url'] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

export type Value = string | number | boolean | string[] | null;
export type Values = Record<string, Value>;

export interface QuestionField {
  key: string;
  label: string;
  type: FieldType;
  /** `choice` / `choices` only. */
  options?: { value: string; label: string }[];
  /** `number` only. */
  min?: number;
  max?: number;
  unit?: string;
  /** What it is today, shown beside what is proposed. */
  today?: Value;
}

/** The version on the table. */
export interface Answer {
  go: boolean;
  values: Values;
}

/** What an asker brings. */
export interface QuestionDraft {
  title: string;
  text?: string;
  /** Where the thing itself can be seen. */
  link?: string;
  fields: QuestionField[];
  answer: Answer;
}

/**
 * Who asked. `member` — somebody of the rikma, by choice (`key` is their user id);
 * `plugin` — a store plugin, about one of its records; `tool` — a tool in a
 * frame, by its token; `site` — a server, by the rikma's API key.
 */
export interface QuestionSource {
  kind: 'member' | 'plugin' | 'tool' | 'site';
  key: string;
  name: string;
}

export interface Settled {
  by: 'vote' | 'silence';
  at: string;
}

/**
 * What the linked page says about itself. Read by our server when the question
 * was opened, never taken from the asker (`normalizeDraft` drops it).
 */
export interface LinkCard {
  name: string;
  /** In our own media library, so a reader never loads it from that site. */
  picture?: string;
}

/** As it is kept on the Decision (`question`). */
export interface Question extends QuestionDraft {
  source: QuestionSource;
  preview?: LinkCard;
  settled?: Settled;
}

export const MAX_FIELDS = 12;
export const MAX_OPTIONS = 30;
const MAX = { title: 150, text: 3000, label: 80, unit: 20, line: 300, long: 5000, url: 1000 };

const KEY = /^[A-Za-z][A-Za-z0-9_]{0,39}$/;
/** The asker's own id of what is decided. */
export const EXTERNAL_ID = /^[A-Za-z0-9_.:@~-]{1,120}$/;

const line = (v: unknown, max: number): string =>
  typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim().slice(0, max) : '';
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** An http(s) address a member may click, or null. */
export function webAddress(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > MAX.url) return null;
  try {
    const u = new URL(v.trim());
    return (u.protocol === 'https:' || u.protocol === 'http:') && !u.username && !u.password ? u.toString() : null;
  } catch {
    return null;
  }
}

const isDay = (v: unknown): v is string => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

export class QuestionError extends Error {
  constructor(
    message: string,
    /** Which part of what was sent, e.g. `fields.price`. */
    readonly field: string
  ) {
    super(message);
  }
}

/** One value of one field. `null` is "not said"; anything that does not fit throws. */
export function normalizeValue(f: QuestionField, raw: unknown): Value {
  if (raw === null || raw === undefined || raw === '') return null;
  const bad = (why: string): never => {
    throw new QuestionError(`${f.key}: ${why}`, `values.${f.key}`);
  };
  switch (f.type) {
    case 'text':
      if (typeof raw !== 'string') return bad('text expected');
      if (raw.trim().length > MAX.line) return bad(`at most ${MAX.line} characters`);
      return line(raw, MAX.line) || null;
    case 'longText':
      if (typeof raw !== 'string') return bad('text expected');
      if (raw.trim().length > MAX.long) return bad(`at most ${MAX.long} characters`);
      return raw.trim() || null;
    case 'number': {
      const n = typeof raw === 'string' ? Number(raw.trim()) : raw;
      if (typeof n !== 'number' || !Number.isFinite(n)) return bad('a number expected');
      if (f.min !== undefined && n < f.min) return bad(`at least ${f.min}`);
      if (f.max !== undefined && n > f.max) return bad(`at most ${f.max}`);
      return n;
    }
    case 'yesNo':
      return typeof raw === 'boolean' ? raw : bad('true or false expected');
    case 'date':
      return isDay(raw) ? raw : bad('a date expected, YYYY-MM-DD');
    case 'url':
      return webAddress(raw) ?? bad('an http(s) address expected');
    case 'choice':
      return f.options!.some((o) => o.value === raw) ? (raw as string) : bad('not one of its options');
    case 'choices': {
      if (!Array.isArray(raw)) return bad('a list expected');
      if (!raw.every((v) => f.options!.some((o) => o.value === v))) return bad('not one of its options');
      // In the order the options are listed, so two members' same choice is the same version.
      return f.options!.map((o) => o.value).filter((v) => raw.includes(v));
    }
  }
}

function normalizeField(raw: unknown, i: number): QuestionField {
  const at = `fields[${i}]`;
  if (!isObject(raw)) throw new QuestionError(`${at}: an object expected`, at);
  const key = raw.key;
  if (typeof key !== 'string' || !KEY.test(key)) {
    throw new QuestionError(`${at}.key: letters, digits and _, starting with a letter`, `${at}.key`);
  }
  const label = line(raw.label, MAX.label);
  if (!label) throw new QuestionError(`${at}.label: say in words what ${key} is`, `${at}.label`);
  if (!(FIELD_TYPES as readonly unknown[]).includes(raw.type)) {
    throw new QuestionError(`${at}.type: one of ${FIELD_TYPES.join(', ')}`, `${at}.type`);
  }
  const f: QuestionField = { key, label, type: raw.type as FieldType };
  if (f.type === 'choice' || f.type === 'choices') {
    const options = (Array.isArray(raw.options) ? raw.options : []).map((o) =>
      isObject(o) ? { value: line(o.value, 80), label: line(o.label, MAX.label) || line(o.value, 80) } : { value: line(o, 80), label: line(o, MAX.label) }
    );
    if (options.length < 2 || options.length > MAX_OPTIONS || options.some((o) => !o.value) || new Set(options.map((o) => o.value)).size !== options.length) {
      throw new QuestionError(`${at}.options: 2 to ${MAX_OPTIONS} different options`, `${at}.options`);
    }
    f.options = options;
  }
  if (f.type === 'number') {
    for (const edge of ['min', 'max'] as const) {
      const n = raw[edge];
      if (n === undefined || n === null) continue;
      if (typeof n !== 'number' || !Number.isFinite(n)) throw new QuestionError(`${at}.${edge}: a number expected`, `${at}.${edge}`);
      f[edge] = n;
    }
    if (f.min !== undefined && f.max !== undefined && f.min > f.max) throw new QuestionError(`${at}: min is above max`, at);
    const unit = line(raw.unit, MAX.unit);
    if (unit) f.unit = unit;
  }
  if (raw.today !== undefined && raw.today !== null) f.today = normalizeValue(f, raw.today);
  return f;
}

/** The version a member or an asker puts on the table, held to the question's own fields. */
export function normalizeAnswer(fields: readonly QuestionField[], raw: unknown): Answer {
  const r = isObject(raw) ? raw : {};
  const go = r.go !== false;
  // Left as it is: there is nothing to say about the parameters.
  if (!go) return { go: false, values: {} };
  const given = isObject(r.values) ? r.values : {};
  const unknown = Object.keys(given).find((k) => !fields.some((f) => f.key === k));
  if (unknown !== undefined) throw new QuestionError(`values.${unknown}: the question has no such field`, `values.${unknown}`);
  return { go: true, values: Object.fromEntries(fields.map((f) => [f.key, normalizeValue(f, given[f.key])])) };
}

/**
 * What an asker sent → a question that may be put to the rikma. The proposed
 * values may come in each field (`value`) or in `values`. Throws `QuestionError`.
 */
export function normalizeDraft(raw: unknown): QuestionDraft {
  if (!isObject(raw)) throw new QuestionError('A question is an object: { title, fields, … }', 'title');
  const title = line(raw.title, MAX.title);
  if (!title) throw new QuestionError('title: say in one line what is to be decided', 'title');
  const list = raw.fields ?? [];
  if (!Array.isArray(list) || list.length > MAX_FIELDS) throw new QuestionError(`fields: a list of at most ${MAX_FIELDS}`, 'fields');
  const fields = list.map(normalizeField);
  if (new Set(fields.map((f) => f.key)).size !== fields.length) throw new QuestionError('fields: every key once', 'fields');

  const inline = Object.fromEntries(
    list.filter((f): f is Record<string, unknown> => isObject(f) && f.value !== undefined).map((f) => [String(f.key), f.value])
  );
  const answer = isObject(raw.answer) ? raw.answer : { go: true, values: { ...inline, ...(isObject(raw.values) ? raw.values : {}) } };
  const draft: QuestionDraft = { title, fields, answer: normalizeAnswer(fields, answer) };
  const text = typeof raw.text === 'string' ? raw.text.trim() : '';
  if (text.length > MAX.text) throw new QuestionError(`text: at most ${MAX.text} characters`, 'text');
  if (text) draft.text = text;
  if (raw.link !== undefined && raw.link !== null && raw.link !== '') {
    const link = webAddress(raw.link);
    if (!link) throw new QuestionError('link: an http(s) address expected', 'link');
    draft.link = link;
  }
  return draft;
}

/** A picture's address as the media library gives it: absolute, or a path on it. */
const pictureAddress = (v: unknown): string | null =>
  typeof v === 'string' && /^\/(?![/\\])/.test(v) && v.length <= MAX.url ? v : webAddress(v);

function readLinkCard(raw: unknown): LinkCard | null {
  const r = isObject(raw) ? raw : {};
  const name = line(r.name, MAX.label);
  const picture = pictureAddress(r.picture);
  return name ? { name, ...(picture ? { picture } : {}) } : null;
}

/** A stored question, or null. Read leniently: a Decision row is JSON somebody once wrote. */
export function readQuestion(raw: unknown): Question | null {
  try {
    const r = isObject(raw) ? raw : {};
    const draft = normalizeDraft(r);
    const s = isObject(r.source) ? r.source : {};
    const kind = s.kind === 'member' || s.kind === 'plugin' || s.kind === 'tool' ? s.kind : 'site';
    const settled = isObject(r.settled) ? r.settled : null;
    const preview = draft.link ? readLinkCard(r.preview) : null;
    return {
      ...draft,
      source: { kind, key: line(s.key, 60), name: line(s.name, 80) },
      ...(preview ? { preview } : {}),
      ...(settled ? { settled: { by: settled.by === 'silence' ? ('silence' as const) : ('vote' as const), at: String(settled.at ?? '') } } : {})
    };
  } catch {
    return null;
  }
}

/** The id a Decision is found by: who asked, and their own id of it. */
export const questionRef = (source: Pick<QuestionSource, 'kind' | 'key'>, externalId: string): string =>
  `${source.kind === 'site' || source.kind === 'member' ? source.kind : source.key}:${externalId}`;

/** The asker's own id, out of a stored ref. */
export const externalIdOf = (ref: unknown): string | null => {
  const s = typeof ref === 'string' ? ref : '';
  const at = s.indexOf(':');
  return at > 0 && at < s.length - 1 ? s.slice(at + 1) : null;
};
