/**
 * What may leave the browser inside an error report (docs/inprogress/PLAN_REPORTS.md §4.4).
 *
 * Shared by the browser, which cleans before it shows and sends, and by the server, which
 * cleans again: the endpoint is open, so what arrives is not known to have passed here.
 *
 * It errs towards hiding. A technical error is told by its name, its code and where it
 * happened; whatever looks like a person's words, address, number or key is not part of it.
 */

/** Eight digits and up, however they are spaced: a phone, a card, an account. */
const LONG_NUMBER = /\+?\d[\d\s()-]{6,}\d/g;
const EMAIL = /[^\s"'<>()=:,;/]+@[^\s"'<>()=:,;/]+/g;
const ADDRESS = /(https?:\/\/[^\s\/"'<>)?#]+)?(\/[^\s"'<>),]+)/g;
const LONG_WORD = /[A-Za-z0-9_+/=.-]{20,}/g;
/** Letters outside ASCII are somebody's language, never a technical error's. */
const HUMAN_TEXT = /[^\x00-\x7F]+(?:[\s"'.,!?:;()-]*[^\x00-\x7F]+)*/g;

const digits = (s: string) => (s.match(/\d/g) ?? []).length;
/** A long run that mixes letters and digits is a key; a long word or a path is not. */
const looksLikeKey = (s: string) =>
  s.startsWith('eyJ') || s.split(/[/.]/).some((part) => part.length >= 16 && /\d/.test(part) && /[A-Za-z]/.test(part));

export function scrub(value: unknown, max = 200): string {
  if (value === null || value === undefined) return '';
  // Bounded before the patterns run: a megabyte of text is not an error message.
  const text = String(value).slice(0, 4000);
  const clean = text
    .replace(EMAIL, '[email]')
    .replace(ADDRESS, (_all, host = '', path) => host + pathPattern(path))
    .replace(HUMAN_TEXT, '…')
    .replace(LONG_WORD, (w) => (looksLikeKey(w) ? '[key]' : w))
    .replace(LONG_NUMBER, (n) => (digits(n) >= 8 ? '[number]' : n))
    .replace(/\s+/g, ' ')
    .trim();
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}

/**
 * An address as a pattern: `/api/plan/9f3ab27c11de` is `/api/plan/:key`. Short numbers stay,
 * since they say which rikma or product it was; the query never does.
 */
export function pathPattern(path: unknown): string {
  const bare = String(path ?? '').split(/[?#]/)[0].slice(0, 300);
  const parts = bare.split('/').map((part) => {
    if (part === '' || /^\d{1,7}$/.test(part)) return part;
    if (!/^[\w.\-[\]()=]+$/.test(part)) return ':key';
    if (part.length > 32 || digits(part) >= 4) return ':key';
    return part;
  });
  return parts.join('/').slice(0, 160);
}

/** `chunk.js:12:340` out of one line of a stack, or '' where it names none of our files. */
export function frameOf(line: unknown): string {
  const m = /([\w.@-]{1,80}\.(?:m?js|ts|svelte))(?:\?[^\s:)]*)?:(\d{1,7})(?::(\d{1,7}))?/.exec(String(line ?? '').slice(0, 1000));
  return m ? [m[1], m[2], m[3]].filter(Boolean).join(':') : '';
}

export function framesOf(stack: unknown, max = 5): string[] {
  return String(stack ?? '')
    .slice(0, 8000)
    .split('\n')
    .map(frameOf)
    .filter(Boolean)
    .slice(0, max);
}

/** Svelte says what went wrong as a link; the last part of it is the error's name. */
export function errorCode(message: unknown): string {
  return /svelte\.dev\/e\/([a-z_]{3,60})/.exec(String(message ?? '').slice(0, 2000))?.[1] ?? '';
}
