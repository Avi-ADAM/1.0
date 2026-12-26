/**
 * What to tell a person whose action did not go through, and whether to offer them a report
 * (docs/inprogress/PLAN_REPORTS.md §4.1). Words are chosen by key; nothing here renders.
 */
export type ActionFailure = { code?: string; message?: string; details?: unknown } | null | undefined;

export type Explained = {
  /** Under `report.error.` */
  key: 'missing' | 'invalid' | 'form' | 'server' | 'offline' | 'signedOut' | 'changed';
  /** The server's own words, where it wrote them for this reader. Shown instead of the key's. */
  text?: string;
  /** Under `report.fields.` */
  fields?: string[];
  /** Stays until it is closed: there is something to fix, or something to tell us. */
  stay: boolean;
  report: boolean;
};

/** What the form calls it. A parameter that is not here is told in general words. */
const FIELD: Record<string, string> = {
  name: 'name', shem: 'name', title: 'name', projectName: 'name', missionName: 'name',
  description: 'description', descrip: 'description', desc: 'description', publicDescription: 'description', longDes: 'description',
  price: 'price', amount: 'amount', totalCap: 'amount', monthlyCap: 'amount',
  hours: 'hours', nhours: 'hours', perhour: 'rate', valph: 'rate', stipendRate: 'rate',
  start: 'start', startDate: 'start', end: 'end', endDate: 'end', finnishDate: 'end',
  kindOf: 'kind', kind: 'kind', quantity: 'quantity', quant: 'quantity',
  location: 'place', lat: 'place', lng: 'place', restime: 'responseTime',
  why: 'reason', reason: 'reason', email: 'email', url: 'link', link: 'link',
  text: 'text', body: 'text', content: 'text', note: 'text'
};

const SIGNED_OUT = new Set(['SIGNED_OUT', 'SESSION_REQUIRED', 'NO_ACCOUNT']);
const OURS = new Set(['INTERNAL_ERROR', 'STRAPI_ERROR', 'BAD_ANSWER', 'UNKNOWN_ACTION']);

const isOurs = (code?: string) => !code || OURS.has(code) || (code.endsWith('_FAILED') && code !== 'VALIDATION_FAILED');

/**
 * Whether a message is a sentence in the reader's language. A server's answer is sometimes
 * one, and sometimes `TOO_LONG` or an English line meant for whoever wrote the call.
 */
export function readable(message: unknown, lang: string): string | undefined {
  const text = typeof message === 'string' ? message.trim() : '';
  if (!/\s/.test(text) || text.length > 300) return undefined;
  if (lang === 'en') return /^[\x00-\x7F’“”–—…]+$/.test(text) ? text : undefined;
  return /[^\x00-\x7F’“”–—…]/.test(text) ? text : undefined;
}

function named(details: unknown): { missing: string[]; invalid: string[] } {
  const missing = new Set<string>();
  const invalid = new Set<string>();
  for (const line of Array.isArray(details) ? details : []) {
    const m = /^(Missing required parameter:|Parameter) ([\w$]+)/.exec(String(line));
    const field = m && FIELD[m[2]];
    if (field) (m[1].startsWith('Missing') ? missing : invalid).add(field);
  }
  return { missing: [...missing], invalid: [...invalid].filter((f) => !missing.has(f)) };
}

export function explain(error: ActionFailure, lang: string): Explained {
  const code = error?.code;
  if (code === 'NETWORK_ERROR') return { key: 'offline', stay: false, report: false };
  if (code && SIGNED_OUT.has(code)) return { key: 'signedOut', stay: false, report: false };

  const text = code === 'INTERNAL_ERROR' || code === 'STRAPI_ERROR' ? undefined : readable(error?.message, lang);
  if (code === 'RATE_LIMITED') return { key: 'changed', text, stay: false, report: false };

  if (code === 'VALIDATION_FAILED') {
    // The engine's list of parameters; an action that refuses on its own writes a sentence.
    if (Array.isArray(error?.details) && error.details.length) {
      const { missing, invalid } = named(error.details);
      if (missing.length) return { key: 'missing', fields: missing, stay: true, report: true };
      if (invalid.length) return { key: 'invalid', fields: invalid, stay: true, report: true };
      return { key: 'form', stay: true, report: true };
    }
    return { key: 'form', text, stay: true, report: true };
  }
  if (isOurs(code)) return { key: 'server', text, stay: true, report: true };
  // The state it met: taken, answered by someone else, not theirs to do.
  return { key: 'changed', text, stay: false, report: true };
}
