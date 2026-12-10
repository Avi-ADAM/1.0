/**
 * The one door opportunities come in through (docs/inprogress/PLAN_DISCOVERY_NETWORK.md
 * §2.2 rule 1, §6.1–6.2). Every source lands here: a member's own agent over
 * MCP (`submitOpportunityTool`), the same agent or an automation over REST
 * (`POST /api/v1/opportunities`), and later the hub's paste field.
 *
 * What this door guarantees, whoever knocks:
 *  - the row belongs to the VERIFIED caller (`userId` comes from the key or the
 *    session, never from the body), and is private to them;
 *  - the text is cleaned and capped, the link checked (`normalizeOpportunity`);
 *  - the same text or the same page is stored once per member (dedupe keys);
 *  - at most `DAILY_CAP` new rows per member per 24 hours, so a runaway agent
 *    fills nothing but its own quota;
 *  - nothing is sent anywhere. An opportunity is a note in the member's box,
 *    not an outreach (§7: AI prepares, people approve).
 *
 * The text is stored as data. Nothing here passes it to a language model; the
 * chat agents screen tool results through `toolResultGuard` when they read it,
 * and the MCP tools label it as third-party text.
 *
 * Strapi is injected (`exec`) so the rules are tested without a backend.
 */

import {
  normalizeOpportunity,
  type OpportunityInput,
  type OpportunitySource
} from '../../opportunities/normalize';
import { byFit, type FitReasons } from '../../opportunities/fit';
import { fitFields, loadFitProfile, rescore } from './fit';

export const DAILY_CAP = 50;
export const BATCH_MAX = 20;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Matches no stored key: the url filter's stand-in when there is no link. */
const NO_KEY = '__none__';

export type Exec = (qid: string, variables: Record<string, unknown>) => Promise<any>;

export interface IngestMeta {
  source: OpportunitySource;
  /** The agent's own name for itself ("Stav", "my n8n flow") — shown, never trusted. */
  agentName?: string | null;
}

export type ItemResult =
  | { index: number; status: 'created'; id: string; title: string }
  | { index: number; status: 'duplicate'; id: string | null; title: string }
  | { index: number; status: 'invalid'; errors: string[] }
  | { index: number; status: 'overQuota' };

export type IngestResult =
  | { ok: true; results: ItemResult[]; created: number; remainingToday: number }
  | { ok: false; code: 'NOT_READY' | 'TOO_MANY' | 'EMPTY'; message: string };

// The collection ships in 1.0b; until it is deployed the door says so plainly
// instead of failing on every call. A "yes" is remembered; a "no" is re-asked
// after a minute, so the deploy takes effect without a restart.
let readyAt = 0;
let ready = false;
const RECHECK_MS = 60 * 1000;

export async function opportunitiesReady(exec: Exec, now = Date.now()): Promise<boolean> {
  if (ready) return true;
  if (now - readyAt < RECHECK_MS && readyAt !== 0) return false;
  readyAt = now;
  try {
    const res = await exec('opportunitiesSchema', {});
    ready = Array.isArray(res?.data?.opportunities?.data);
  } catch {
    ready = false;
  }
  return ready;
}

/** Tests only. */
export function resetReadiness(): void {
  ready = false;
  readyAt = 0;
}

export const NOT_READY_MESSAGE =
  'Opportunities are not switched on yet on this server (the backend update is still being deployed). Try again later.';

function isUniqueViolation(e: unknown): boolean {
  const msg = String((e as Error)?.message ?? e).toLowerCase();
  return msg.includes('unique') || msg.includes('already taken') || msg.includes('duplicate');
}

export async function ingestOpportunities(
  userId: string,
  items: OpportunityInput[],
  meta: IngestMeta,
  exec: Exec,
  now: number = Date.now()
): Promise<IngestResult> {
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, code: 'EMPTY', message: 'Send at least one opportunity.' };
  }
  if (items.length > BATCH_MAX) {
    return { ok: false, code: 'TOO_MANY', message: `At most ${BATCH_MAX} opportunities per request.` };
  }
  if (!(await opportunitiesReady(exec, now))) {
    return { ok: false, code: 'NOT_READY', message: NOT_READY_MESSAGE };
  }

  const uid = String(userId);
  const countRes = await exec('opportunityCountSince', {
    uid,
    since: new Date(now - DAY_MS).toISOString()
  });
  const already = Number(countRes?.data?.opportunities?.meta?.pagination?.total ?? 0);
  let remaining = Math.max(0, DAILY_CAP - (Number.isFinite(already) ? already : 0));

  // Scored as it arrives, so the box opens sorted. No profile = unscored, still stored.
  const profile = await loadFitProfile(uid, exec);

  const agentName = typeof meta.agentName === 'string' ? meta.agentName.trim().slice(0, 80) || null : null;
  const results: ItemResult[] = [];
  let created = 0;

  for (let index = 0; index < items.length; index++) {
    const norm = normalizeOpportunity(items[index], uid, now);
    if (norm.ok === false) {
      results.push({ index, status: 'invalid', errors: norm.errors });
      continue;
    }
    const v = norm.value;

    const dup = await exec('opportunityByKeys', { contentKey: v.contentKey, urlKey: v.urlKey ?? NO_KEY });
    const existing = dup?.data?.opportunities?.data?.[0];
    if (existing?.id) {
      results.push({ index, status: 'duplicate', id: String(existing.id), title: v.title });
      continue;
    }

    if (remaining <= 0) {
      results.push({ index, status: 'overQuota' });
      continue;
    }

    // Found by software on someone else's site: nobody vouched for it yet.
    // Only what the member typed in themselves counts as their own word.
    const trust = meta.source === 'paste' || meta.source === 'email' ? 'self' : 'unverified';
    const data = {
      ...v,
      source: meta.source,
      agentName,
      trust,
      ...(profile
        ? fitFields(
            { title: v.title, summary: v.summary, skills: v.skillWords, compensation: v.compensation, trust },
            profile,
            now
          )
        : {}),
      // Nobody behind an imported item agreed to be contacted by us (§2.2 rule 4).
      contactPolicy: 'via_source_only',
      visibility: 'private',
      status: 'new',
      importedBy: uid
    };
    try {
      const res = await exec('opportunityCreate', { data });
      const id = res?.data?.createOpportunity?.data?.id;
      if (!id) throw new Error('Strapi returned no id');
      results.push({ index, status: 'created', id: String(id), title: v.title });
      created++;
      remaining--;
    } catch (e) {
      // Two requests raced on the same text: the unique key kept one row.
      if (isUniqueViolation(e)) {
        results.push({ index, status: 'duplicate', id: null, title: v.title });
        continue;
      }
      throw e;
    }
  }

  return { ok: true, results, created, remainingToday: remaining };
}

/** One row of the member's box, as tools and pages read it. */
export interface OpportunityRow {
  id: string;
  kind: string;
  title: string;
  summary: string;
  url: string | null;
  sourceName: string | null;
  agentName: string | null;
  /** How it came in: paste / email / mcp / webhook… */
  source: string | null;
  /** `self` = the member typed it; `unverified` = software found it on someone else's site. */
  trust: string;
  compensation: string;
  budget: { min: number | null; max: number | null; currency: string | null } | null;
  location: string | null;
  remote: boolean | null;
  skills: string[];
  status: string;
  seenAt: string | null;
  expiresAt: string | null;
  createdAt: string | null;
  /** 0–100 against the member's skills and brief (stage 3); null until scored. */
  fitScore: number | null;
  /** The exact words that made the score. */
  fit: FitReasons | null;
  /** A one-sentence explanation in `reasonLang`, written by a model for the top few. */
  reason: string | null;
  reasonLang: string | null;
  /** The member's own "fits me / doesn't fit". */
  feedback: 'relevant' | 'notRelevant' | null;
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : null;
};

function shapeReasons(v: any): FitReasons | null {
  if (!v || typeof v !== 'object') return null;
  const list = (x: unknown) => (Array.isArray(x) ? x.filter((w) => typeof w === 'string').slice(0, 6) : []);
  return {
    skills: list(v.skills),
    words: list(v.words),
    compensation: v.compensation === 'match' || v.compensation === 'mismatch' ? v.compensation : null
  };
}

export function shapeOpportunities(data: any): OpportunityRow[] {
  const rows: any[] = Array.isArray(data?.opportunities?.data) ? data.opportunities.data : [];
  return rows.map((r) => {
    const a = r?.attributes ?? {};
    const min = num(a.budgetMin);
    const max = num(a.budgetMax);
    return {
      id: String(r.id),
      kind: str(a.kind) || 'need',
      title: str(a.title),
      summary: str(a.summary),
      url: str(a.sourceUrl) || null,
      sourceName: str(a.sourceName) || null,
      agentName: str(a.agentName) || null,
      source: str(a.source) || null,
      trust: str(a.trust) || 'unverified',
      compensation: str(a.compensation) || 'unknown',
      budget: min != null || max != null ? { min, max, currency: str(a.currency) || null } : null,
      location: str(a.locationText) || null,
      remote: typeof a.remote === 'boolean' ? a.remote : null,
      skills: Array.isArray(a.skillWords) ? a.skillWords.map(String) : [],
      status: str(a.status) || 'new',
      seenAt: str(a.seenAt) || null,
      expiresAt: str(a.expiresAt) || null,
      createdAt: str(a.createdAt) || null,
      fitScore: num(a.fitScore),
      fit: shapeReasons(a.fitReasons),
      reason: str(a.reasonText) || null,
      reasonLang: str(a.reasonLang) || null,
      feedback: a.feedback === 'relevant' || a.feedback === 'notRelevant' ? a.feedback : null
    };
  });
}

export async function listOpportunities(
  userId: string,
  limit: number,
  exec: Exec,
  now: number = Date.now()
): Promise<{ ok: true; rows: OpportunityRow[] } | { ok: false; code: 'NOT_READY'; message: string }> {
  if (!(await opportunitiesReady(exec, now))) return { ok: false, code: 'NOT_READY', message: NOT_READY_MESSAGE };
  const res = await exec('myOpportunities', {
    uid: String(userId),
    now: new Date(now).toISOString(),
    limit: Math.min(Math.max(1, Math.floor(limit) || 10), 50)
  });
  const rows = shapeOpportunities(res?.data);
  const profile = await loadFitProfile(String(userId), exec);
  return { ok: true, rows: byFit(profile ? await rescore(rows, profile, exec, now) : rows) };
}

/** What the member seeks and offers, as their own agent reads it. Null = not set yet. */
export interface DiscoveryPrefs {
  mode: 'off' | 'passive' | 'active';
  seeking: string;
  offering: string;
  compensationAccept: string[];
  maxPerWeek: number;
  allowDrafts: boolean;
  externalSearch: boolean;
}

export function shapeDiscoveryPrefs(data: any): DiscoveryPrefs | null {
  const a = data?.discoveryPrefs?.data?.[0]?.attributes;
  if (!a) return null;
  const mode = a.mode === 'passive' || a.mode === 'active' ? a.mode : 'off'; // null = off
  return {
    mode,
    seeking: str(a.seeking),
    offering: str(a.offering),
    compensationAccept: Array.isArray(a.compensationAccept) ? a.compensationAccept.map(String) : [],
    maxPerWeek: num(a.maxPerWeek) ?? 5,
    allowDrafts: a.allowDrafts === true,
    externalSearch: a.externalSearch === true
  };
}
