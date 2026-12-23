/**
 * Two answers to the same query: do they say the same thing, and if not, where.
 *
 * What comes out goes to the server log and from there to a log service, so it
 * names places and kinds only — never a value. Members' text, names, amounts
 * and emails stay out of it.
 */
export type Verdict =
  | { is: 'same' }
  /** The same rows in another order. Strapi gives none to a list with no `sort`. */
  | { is: 'order'; at: string }
  /** Strapi hid something the engine returned: what this caller may not read. */
  | { is: 'withheld'; at: string }
  | { is: 'different'; at: string; how: string };

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => !!x && typeof x === 'object' && !Array.isArray(x);

/** Key order does not matter; a missing key and an explicit null do. */
function canonical(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(canonical).join(',')}]`;
  if (isObj(x)) return `{${Object.keys(x).sort().map((k) => `${JSON.stringify(k)}:${canonical(x[k])}`).join(',')}}`;
  return JSON.stringify(x) ?? 'null';
}

/** The same, with every list read as a set. */
function unordered(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(unordered).sort().join(',')}]`;
  if (isObj(x)) return `{${Object.keys(x).sort().map((k) => `${JSON.stringify(k)}:${unordered(x[k])}`).join(',')}}`;
  return JSON.stringify(x) ?? 'null';
}

const INSTANT = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/;

function kind(strapi: unknown, ours: unknown): string {
  if (strapi === undefined || ours === undefined) return strapi === undefined ? 'only ours' : 'only strapi';
  if (strapi === null || ours === null) return strapi === null ? 'strapi null' : 'ours null';
  if (typeof strapi === 'string' && typeof ours === 'string' && INSTANT.test(strapi) && INSTANT.test(ours)) {
    // The one value worth a number: a clock that is hours off, not a wrong row.
    return `time ${((Date.parse(ours) - Date.parse(strapi)) / 3_600_000).toFixed(2)}h`;
  }
  return typeof strapi === typeof ours ? `another ${typeof ours}` : `${typeof strapi} / ${typeof ours}`;
}

/** The first place two answers part, list positions written as `[]`. */
function firstGap(a: unknown, b: unknown, at = ''): { at: string; how: string } | null {
  if (canonical(a) === canonical(b)) return null;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return { at, how: `rows ${a.length} / ${b.length}` };
    for (let i = 0; i < a.length; i++) {
      const g = firstGap(a[i], b[i], `${at}[]`);
      if (g) return g;
    }
  } else if (isObj(a) && isObj(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const g = firstGap(a[k], b[k], at ? `${at}.${k}` : k);
      if (g) return g;
    }
  }
  return { at, how: kind(a, b) };
}

/** Our answer with a null wherever Strapi put one beside its "Forbidden access". */
function masked(strapi: unknown, ours: unknown): unknown {
  if (strapi === null) return null;
  if (Array.isArray(strapi) && Array.isArray(ours) && strapi.length === ours.length) return ours.map((o, i) => masked(strapi[i], o));
  if (isObj(strapi) && isObj(ours)) return Object.fromEntries(Object.entries(ours).map(([k, v]) => [k, k in strapi ? masked(strapi[k], v) : v]));
  return ours;
}

/** Every place Strapi left a null and we have something, each once. */
function hidden(strapi: unknown, ours: unknown, at = '', out = new Set<string>()): Set<string> {
  if (strapi === null && ours !== null && ours !== undefined) out.add(at);
  else if (Array.isArray(strapi) && Array.isArray(ours)) strapi.forEach((x, i) => hidden(x, ours[i], `${at}[]`, out));
  else if (isObj(strapi) && isObj(ours)) for (const k of Object.keys(strapi)) hidden(strapi[k], ours[k], at ? `${at}.${k}` : k, out);
  return out;
}

/** @param refused Strapi said "Forbidden access" about part of the answer. */
export function compareAnswers(strapi: unknown, ours: unknown, refused = false): Verdict {
  if (canonical(strapi) === canonical(ours)) return { is: 'same' };
  const gap = firstGap(strapi, ours) ?? { at: '', how: 'unknown' };
  if (unordered(strapi) === unordered(ours)) return { is: 'order', at: gap.at };
  // All of them, not the first: together they are the list of permissions to decide on.
  if (refused && unordered(strapi) === unordered(masked(strapi, ours))) return { is: 'withheld', at: [...hidden(strapi, ours)].join(' ') };
  return { is: 'different', ...gap };
}
