/**
 * What a member's own agent (or the member) hands in as an opportunity, cleaned
 * into the one shape 1lev1 stores (docs/inprogress/PLAN_DISCOVERY_NETWORK.md
 * §3.2, §6.1–6.2).
 *
 * The agent does the searching, on the open web, with its own tools. 1lev1
 * never scrapes: it only receives what the agent chose to send, and keeps a
 * short excerpt and the link — never a copy of the page (§7, copyright).
 *
 * Pure and deterministic: no model, no network. The same input always gives
 * the same dedupe keys, so an agent that re-reports what it found yesterday
 * lands on the row it already made instead of a second one.
 */

import { hashSource } from '../translation/normalize';

export const OPPORTUNITY_KINDS = ['need', 'offer', 'project', 'person'] as const;
export type OpportunityKind = (typeof OPPORTUNITY_KINDS)[number];

export const COMPENSATIONS = ['cash', 'equity', 'mixed', 'barter', 'volunteer', 'unknown'] as const;
export type Compensation = (typeof COMPENSATIONS)[number];

export const OPPORTUNITY_SOURCES = ['paste', 'email', 'feed', 'webhook', 'mcp', 'agent', 'search'] as const;
export type OpportunitySource = (typeof OPPORTUNITY_SOURCES)[number];

export const LIMITS = {
  title: 200,
  excerpt: 1200,
  sourceName: 120,
  sourceRef: 200,
  agentName: 80,
  location: 120,
  currency: 8,
  skill: 60,
  skills: 20,
  url: 2048
} as const;

export const DEFAULT_TTL_DAYS = 30;
export const MAX_TTL_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;
/** A clock a few minutes ahead of ours is not "the future". */
const CLOCK_SKEW_MS = 5 * 60 * 1000;

/** What an agent may send. Every field is optional; at least a title or an excerpt is needed. */
export interface OpportunityInput {
  url?: unknown;
  title?: unknown;
  excerpt?: unknown;
  sourceName?: unknown;
  sourceRef?: unknown;
  seenAt?: unknown;
  kindHint?: unknown;
  compensation?: unknown;
  budgetMin?: unknown;
  budgetMax?: unknown;
  currency?: unknown;
  location?: unknown;
  remote?: unknown;
  skills?: unknown;
  expiresAt?: unknown;
}

export interface NormalizedOpportunity {
  kind: OpportunityKind;
  title: string;
  summary: string;
  sourceUrl: string | null;
  canonicalUrl: string | null;
  sourceName: string | null;
  sourceRef: string | null;
  seenAt: string;
  compensation: Compensation;
  budgetMin: number | null;
  budgetMax: number | null;
  currency: string | null;
  locationText: string | null;
  remote: boolean | null;
  skillWords: string[];
  expiresAt: string;
  contentHash: string;
  /** `<userId>:<contentHash>` — unique in Strapi, so one person never holds the same text twice. */
  contentKey: string;
  /** `<userId>:<hash of the canonical url>`, or null without a link. */
  urlKey: string | null;
}

export type NormalizeResult =
  | { ok: true; value: NormalizedOpportunity }
  | { ok: false; errors: string[] };

// C0 and C1 controls except tab/newline, plus the bidi overrides and
// zero-width characters that can hide text from the person reading it.
// eslint-disable-next-line no-control-regex
const HIDDEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F​-‏‪-‮⁦-⁩﻿]/g;

/** One line of plain text, hidden characters gone, capped. */
export function cleanLine(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  return v.replace(HIDDEN, '').replace(/\s+/g, ' ').trim().slice(0, max).trim();
}

/** Prose: paragraphs kept, runs of blank lines folded, capped. */
export function cleanText(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  return v
    .replace(HIDDEN, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max)
    .trim();
}

/** Query parameters that only say who sent the click, never what the page is. */
const TRACKING = /^(utm_[a-z]+|fbclid|gclid|dclid|msclkid|mc_[a-z]+|igshid|ref|ref_src|si|trk|_hs[a-z]+)$/i;

/**
 * The link as a dedupe key: http(s) only, no credentials, no fragment, no
 * tracking parameters, host lowercased, parameters sorted, no trailing slash.
 * Null when it is not a link we would show to a person.
 */
export function canonicalUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s || s.length > LIMITS.url) return null;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (u.username || u.password) return null;
  u.hash = '';
  u.hostname = u.hostname.toLowerCase();
  const kept = [...u.searchParams.entries()]
    .filter(([k]) => !TRACKING.test(k))
    .sort(([a, av], [b, bv]) => (a === b ? av.localeCompare(bv) : a.localeCompare(b)));
  u.search = '';
  for (const [k, v] of kept) u.searchParams.append(k, v);
  if (u.pathname.length > 1 && u.pathname.endsWith('/')) u.pathname = u.pathname.replace(/\/+$/, '');
  const out = u.toString();
  // A bare origin prints as `https://x.org/`; without its slash it matches `https://x.org`.
  return u.pathname === '/' && !u.search ? out.replace(/\/$/, '') : out;
}

/** The link as it will be shown and opened: the agent's own, when it is a safe http(s) link. */
function displayUrl(raw: unknown): string | null {
  if (canonicalUrl(raw) == null) return null;
  return String(raw).trim();
}

const EQUITY = /\b(equity|shares?|stake|co-?founder|partnership|revenue[- ]share)\b|אחוזים|אקוויטי|מניות|שותפות|שותף|שותפה|חלק ברווחים|حصة|شراكة|доля|партн[её]р|participación|socio|股权|合伙/i;
const CASH = /\b(paid|salary|budget|fee|per hour|hourly|rate|contract|freelance|invoice)\b|[₪$€£]|תקציב|תשלום|שכר|בתשלום|לשעה|פרילנס|راتب|ميزانية|оплата|бюджет|зарплата|presupuesto|pago|salario|预算|报酬|薪/i;
const VOLUNTEER = /\b(volunteer|unpaid|pro bono)\b|התנדבות|מתנדב|ללא תשלום|تطوع|волонт|voluntari|志愿/i;
const BARTER = /\b(barter|exchange of services|swap)\b|בארטר|החלפת שירותים|تبادل|бартер|trueque|易货/i;

/** What is offered in return, read from the text when the agent did not say. Only ranks, never filters (§5.1). */
export function inferCompensation(text: string): Compensation {
  const equity = EQUITY.test(text);
  const cash = CASH.test(text);
  if (equity && cash) return 'mixed';
  if (equity) return 'equity';
  if (VOLUNTEER.test(text)) return 'volunteer';
  if (BARTER.test(text)) return 'barter';
  if (cash) return 'cash';
  return 'unknown';
}

function oneOf<T extends readonly string[]>(list: T, v: unknown): T[number] | null {
  return typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T[number]) : null;
}

function amount(v: unknown): number | null {
  const n = typeof v === 'string' ? Number(v.replace(/[,\s]/g, '')) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) && n >= 0 && n < 1e12 ? n : null;
}

function time(v: unknown): number | null {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  const t = new Date(v).getTime();
  return Number.isFinite(t) ? t : null;
}

function skillList(v: unknown): string[] {
  const raw = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[,;\n]/) : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of raw) {
    const w = cleanLine(s, LIMITS.skill);
    const key = w.toLowerCase();
    if (!w || seen.has(key)) continue;
    seen.add(key);
    out.push(w);
    if (out.length >= LIMITS.skills) break;
  }
  return out;
}

/** The excerpt's opening words, as a title when the agent sent none. */
function titleFrom(text: string): string {
  const first = text.split('\n')[0] ?? '';
  if (first.length <= 80) return first;
  const cut = first.slice(0, 80);
  const space = cut.lastIndexOf(' ');
  return `${(space > 40 ? cut.slice(0, space) : cut).trim()}…`;
}

export function normalizeOpportunity(
  input: OpportunityInput,
  userId: string,
  now: number = Date.now()
): NormalizeResult {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') return { ok: false, errors: ['The opportunity must be an object.'] };
  if (!userId) return { ok: false, errors: ['No user to file the opportunity under.'] };

  const summary = cleanText(input.excerpt, LIMITS.excerpt);
  const title = cleanLine(input.title, LIMITS.title) || titleFrom(summary);
  if (!title && !summary) errors.push('Send at least a title or an excerpt.');

  const url = input.url == null || input.url === '' ? null : canonicalUrl(input.url);
  if (input.url != null && input.url !== '' && url == null) {
    errors.push('url must be an absolute http(s) link without credentials.');
  }

  const budgetMin = amount(input.budgetMin);
  const budgetMax = amount(input.budgetMax);
  if (budgetMin != null && budgetMax != null && budgetMin > budgetMax) {
    errors.push('budgetMin is larger than budgetMax.');
  }

  if (errors.length) return { ok: false, errors };

  const seenT = time(input.seenAt);
  const seenAt = new Date(seenT != null && seenT <= now + CLOCK_SKEW_MS ? seenT : now).toISOString();

  const expT = time(input.expiresAt);
  const minExp = now + DAY_MS;
  const maxExp = now + MAX_TTL_DAYS * DAY_MS;
  const expiresAt = new Date(
    expT == null ? now + DEFAULT_TTL_DAYS * DAY_MS : Math.min(Math.max(expT, minExp), maxExp)
  ).toISOString();

  const contentHash = hashSource(`${title}\n${summary}`);
  const uid = String(userId);

  return {
    ok: true,
    value: {
      kind: oneOf(OPPORTUNITY_KINDS, input.kindHint) ?? 'need',
      title,
      summary,
      sourceUrl: displayUrl(input.url),
      canonicalUrl: url,
      sourceName: cleanLine(input.sourceName, LIMITS.sourceName) || (url ? new URL(url).hostname : null),
      sourceRef: cleanLine(input.sourceRef, LIMITS.sourceRef) || null,
      seenAt,
      compensation: oneOf(COMPENSATIONS, input.compensation) ?? inferCompensation(`${title}\n${summary}`),
      budgetMin,
      budgetMax,
      currency: cleanLine(input.currency, LIMITS.currency).toUpperCase() || null,
      locationText: cleanLine(input.location, LIMITS.location) || null,
      remote: typeof input.remote === 'boolean' ? input.remote : null,
      skillWords: skillList(input.skills),
      expiresAt,
      contentHash,
      contentKey: `${uid}:${contentHash}`,
      urlKey: url ? `${uid}:${hashSource(url)}` : null
    }
  };
}
