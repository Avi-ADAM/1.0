/**
 * A report about content, from the moment it is sent until it is settled (PLAN_REPORTS §5.3, §6.2).
 *
 * The first report of a thing is its *case*; later ones carry its id in `caseId` and change
 * nothing by their number. What can be done with a case is decided by the pure functions
 * below (`decide`, `answer`, `clock`), and written by the ones after them.
 *
 * Only the words of a thing can be hidden here. Hours, money, votes and signatures are not
 * content, and nothing in this file touches them.
 */
import type { ReportReason, ReportTarget } from '$lib/report/targets.js';
import { forgetHeldAge } from '$lib/server/discovery/held.js';
import { readItem, type ItemCopy, type Run } from './items.js';

/** D-R3. */
export const ANSWER_DAYS = 7;
export const HOLD_DAYS = 3;
const DAY = 86_400_000;

export type LogLine = { at: string; by: string; did: string; words?: string };
export type CaseFields = {
  itemType: string;
  itemId: string;
  caseId?: string | null;
  reason: ReportReason;
  words?: string | null;
  inImage?: boolean | null;
  page?: string | null;
  lang?: string | null;
  copy?: ItemCopy | null;
  authors?: string[] | null;
  reporterId?: string | null;
  wantsReply?: boolean | null;
  status: 'new' | 'talking' | 'answered' | 'closed';
  outcome?: 'fine' | 'changed' | 'hidden' | null;
  held?: boolean | null;
  heldUntil?: string | null;
  answerUntil?: string | null;
  log?: LogLine[] | null;
  createdAt?: string;
};
export type CaseRow = { id: string; attributes: CaseFields };
type Patch = Partial<CaseFields>;

export const DECISIONS = ['hold', 'talk', 'fine', 'changed', 'hide'] as const;
export type Decision = (typeof DECISIONS)[number];
/** What the people behind the content are told. */
export type AuthorNews = 'talk' | 'held' | 'hidden' | 'released';

const plus = (now: Date, days: number) => new Date(now.getTime() + days * DAY).toISOString();
const later = (a: string, b?: string | null) => (b && Date.parse(b) > Date.parse(a) ? b : a);
const logged = (c: CaseFields, line: LogLine) => [...(c.log ?? []), line];

/** A page somebody described in words has nothing to hide and nobody to write to. */
export const canHide = (c: CaseFields) => c.itemType !== 'page';
export const canTalk = (c: CaseFields) => canHide(c) && (c.authors ?? []).length > 0;

/** For good, only after it was hidden for a reason that could not wait, or after they answered. */
export const canKeepHidden = (c: CaseFields) => canHide(c) && c.outcome !== 'hidden' && (c.held === true || c.status === 'answered');

/**
 * Someone who handles reports does not decide about their own content while another person can.
 * A thing every handler stands behind, like the central rikma's own page, has no other person.
 */
export const mayDecide = (uid: string, c: CaseFields, handlers: string[]): boolean =>
  !(c.authors ?? []).includes(uid) || !handlers.some((h) => h !== uid && !(c.authors ?? []).includes(h));

/** The person's decision → what is written, and what the authors hear. null: not possible here. */
export function decide(c: CaseFields, did: Decision, by: string, words: string, now: Date): { patch: Patch; news: AuthorNews | null } | null {
  const log = logged(c, { at: now.toISOString(), by, did, ...(words ? { words } : {}) });
  const wasHeld = c.held === true;
  switch (did) {
    case 'hold':
      if (!canHide(c) || wasHeld) return null;
      // A conversation that is already open is a decision to wait for it.
      return { patch: { held: true, heldUntil: later(plus(now, HOLD_DAYS), c.answerUntil), ...(c.status === 'closed' ? { status: 'new', outcome: null } : {}), log }, news: 'held' };
    case 'talk': {
      if (!canTalk(c) || !words || c.status === 'closed') return null;
      const answerUntil = plus(now, ANSWER_DAYS);
      return { patch: { status: 'talking', answerUntil, ...(wasHeld ? { heldUntil: answerUntil } : {}), log }, news: 'talk' };
    }
    case 'fine':
    case 'changed':
      return {
        patch: { status: 'closed', outcome: did, held: false, heldUntil: null, answerUntil: null, log },
        // Someone who was never written to is not bothered with a report that led to nothing.
        news: wasHeld || c.status === 'talking' || c.status === 'answered' ? 'released' : null
      };
    case 'hide':
      if (!canKeepHidden(c)) return null;
      return { patch: { status: 'closed', outcome: 'hidden', held: true, heldUntil: null, answerUntil: null, log }, news: 'hidden' };
  }
}

/** The authors' answer. Also after it was hidden: hiding is not the end of the conversation. */
export function answer(c: CaseFields, by: string, words: string, now: Date): Patch | null {
  if (!words || !(c.authors ?? []).includes(by)) return null;
  const waiting = c.status === 'talking' || (c.status === 'new' && c.held) || (c.status === 'closed' && c.outcome === 'hidden');
  if (!waiting && c.status !== 'answered') return null;
  return {
    status: 'answered',
    answerUntil: null,
    ...(c.held && c.heldUntil ? { heldUntil: later(plus(now, HOLD_DAYS), c.heldUntil) } : {}),
    log: logged(c, { at: now.toISOString(), by, did: 'answer', words })
  };
}

/** What happens when a time ran out, or null while it has not. */
export function clock(c: CaseFields, now: Date): { patch: Patch; news: AuthorNews } | null {
  if (c.status === 'closed') return null;
  const past = (t?: string | null) => !!t && Date.parse(t) <= now.getTime();
  const line = (did: string) => logged(c, { at: now.toISOString(), by: 'clock', did });
  // Nobody answered: what was proposed takes effect, as with every proposal on the site.
  if (c.status === 'talking' && past(c.answerUntil)) {
    return { patch: { status: 'closed', outcome: 'hidden', held: true, heldUntil: null, answerUntil: null, log: line('silence') }, news: 'hidden' };
  }
  // Nobody decided: content is not kept hidden because a report was forgotten.
  if (c.held && past(c.heldUntil)) return { patch: { held: false, heldUntil: null, log: line('holdEnded') }, news: 'released' };
  return null;
}

// ── Reading and writing ────────────────────────────────────────────────────

const rowsOf = (res: any): CaseRow[] => (res?.data?.contentReports?.data ?? []).map((r: any) => ({ id: String(r.id), attributes: r.attributes }));

export async function readCase(id: string, run: Run): Promise<CaseRow | null> {
  const row = (await run('contentReportById', { id }))?.data?.contentReport?.data;
  return row && !row.attributes?.caseId ? { id: String(row.id), attributes: row.attributes } : null;
}
export const listCases = async (run: Run, limit = 100): Promise<CaseRow[]> => rowsOf(await run('contentReportCases', { limit }));
export const joinedTo = async (id: string, run: Run): Promise<CaseRow[]> => rowsOf(await run('contentReportJoined', { caseId: id }));

export async function save(id: string, patch: Patch, run: Run): Promise<void> {
  await run('contentReportUpdate', { id, data: patch });
  if ('held' in patch) forgetHeldAge();
}

export type NewContentReport = {
  target: ReportTarget | null;
  reason: ReportReason;
  words: string;
  inImage: boolean;
  page: string | null;
  lang: string;
  reporterId: string | null;
  wantsReply: boolean;
};

/** The number of the report, or why there is none. */
export async function submit(r: NewContentReport, run: Run, now = new Date()): Promise<{ id: string } | { refused: 'notThere' | 'needWords' }> {
  if (!r.target && !r.words) return { refused: 'needWords' };
  const item = r.target ? await readItem(r.target, r.reporterId, run, now) : null;
  if (r.target && !item) return { refused: 'notThere' };

  const open = r.target ? rowsOf(await run('contentReportOpenCase', { itemType: r.target.type, itemId: r.target.id }))[0] : undefined;
  const data: CaseFields = {
    itemType: r.target?.type ?? 'page',
    itemId: r.target?.id ?? (r.page ?? '/').slice(0, 200),
    caseId: open?.id ?? null,
    reason: r.reason,
    words: r.words || null,
    inImage: r.inImage,
    page: r.page,
    lang: r.lang,
    copy: item?.copy ?? null,
    authors: item?.authors ?? [],
    reporterId: r.reporterId,
    wantsReply: r.wantsReply && !!r.reporterId,
    status: 'new',
    held: false,
    log: []
  };
  const id = (await run('contentReportCreate', { data }))?.data?.createContentReport?.data?.id;
  if (id == null) throw new Error('the report was not saved');
  return { id: String(id) };
}

export type Tell = {
  authors: (row: CaseRow, news: AuthorNews) => Promise<void>;
  reporters: (row: CaseRow) => Promise<void>;
};

/** Decides, writes, and tells whoever should hear. false: this case does not allow it. */
export async function act(row: CaseRow, did: Decision, by: string, words: string, run: Run, tell: Tell, now = new Date()): Promise<boolean> {
  const next = decide(row.attributes, did, by, words, now);
  if (!next) return false;
  await save(row.id, next.patch, run);
  const after: CaseRow = { id: row.id, attributes: { ...row.attributes, ...next.patch } };
  if (next.news) await tell.authors(after, next.news);
  if (after.attributes.status === 'closed') await tell.reporters(after);
  return true;
}

export async function contentUpkeep(run: Run, tell: Tell, now = new Date()): Promise<{ hidden: number; released: number }> {
  const done = { hidden: 0, released: 0 };
  for (const row of rowsOf(await run('contentReportsDue', { now: now.toISOString() }))) {
    const next = clock(row.attributes, now);
    if (!next) continue;
    await save(row.id, next.patch, run);
    const after: CaseRow = { id: row.id, attributes: { ...row.attributes, ...next.patch } };
    await tell.authors(after, next.news);
    if (after.attributes.status === 'closed') await tell.reporters(after);
    done[next.news === 'hidden' ? 'hidden' : 'released']++;
  }
  return done;
}
