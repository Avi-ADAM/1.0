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
import { createHash } from 'node:crypto';
import { isCatalog, type CatalogType, type ContentTarget, type ReportReason, type ReportTarget } from '$lib/report/targets.js';
import { forgetHeldAge } from '$lib/server/discovery/held.js';
import { pageOf, readItem, type ItemCopy, type Run } from './items.js';
import type { Finding, Kind, Look, Scan, Severe } from './review.js';

/** D-R3. */
export const ANSWER_DAYS = 7;
export const HOLD_DAYS = 3;
const DAY = 86_400_000;

/**
 * `by`: a member's id, `clock`, or `ai`. A line of the AI says what it found, and in which words
 * (`seen`); one of the check at publishing says also why, as it is told to the authors.
 */
export type LogLine = { at: string; by: string; did: string; words?: string; found?: Severe | Kind; seen?: string; why?: string };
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
export type AuthorNews = 'talk' | 'held' | 'checked' | 'scanned' | 'hidden' | 'released';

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

/** The same words and the same picture. */
export const seenAs = (copy: ItemCopy): string => createHash('sha256').update(JSON.stringify([copy.name, copy.text, copy.image])).digest('hex').slice(0, 16);

/**
 * The AI does not look twice at the same words, nor at words a person has already found fine:
 * otherwise a second report would hide again what somebody has just brought back. Content that
 * was corrected or hidden, and is there again as it was, is new to it.
 */
export const alreadySeen = (c: CaseFields, seen: string): boolean =>
  c.outcome !== 'changed' &&
  c.outcome !== 'hidden' &&
  ((c.log ?? []).some((l) => l.by === 'ai' && l.seen === seen) || (c.outcome === 'fine' && !!c.copy && seenAs(c.copy) === seen));

/** What the AI found → what is written. Hidden with no date: only a person ends it. */
export function afterLook(c: CaseFields, found: Finding, seen: string, now: Date): { patch: Patch; news: AuthorNews | null } | null {
  if (!canHide(c) || c.held || c.status === 'closed') return null;
  const at = now.toISOString();
  if (found === 'clear') return { patch: { log: logged(c, { at, by: 'ai', did: 'aiClear', seen }) }, news: null };
  return { patch: { held: true, heldUntil: null, log: logged(c, { at, by: 'ai', did: 'aiHold', found, seen }) }, news: 'checked' };
}

/** Hidden by the AI, and nobody has decided yet. */
export const waitsForPerson = (c: CaseFields): boolean => c.held === true && !c.heldUntil && c.status !== 'closed';
/** The line of the AI that hid it: after a report (`aiHold`), or when it was published (`scanHold`). */
export const hiddenByAi = (c: CaseFields): LogLine | null => (c.log ?? []).findLast((l) => l.did === 'aiHold' || l.did === 'scanHold') ?? null;
export const foundBy = (c: CaseFields) => hiddenByAi(c)?.found ?? null;
/** Nobody reported it: the check at publishing opened the case. */
export const openedByScan = (c: CaseFields): boolean => /^scan/.test(c.log?.[0]?.did ?? '');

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

const SHOW: Record<CatalogType, string> = {
  mission: 'contentShowMission',
  mashaabim: 'contentShowMashaabim',
  skill: 'contentShowSkill',
  tafkidim: 'contentShowTafkidim',
  workWay: 'contentShowWorkWay',
  vallue: 'contentShowVallue'
};
/**
 * The catalog is read in many places, some of them straight from a browser, so its rows are
 * unpublished rather than left out of each list as everything else is.
 */
async function showInCatalog(type: string, id: string, shown: boolean, run: Run): Promise<void> {
  if (isCatalog(type)) await run(SHOW[type], { id, at: shown ? new Date().toISOString() : null });
}

export async function save({ id, attributes: c }: CaseRow, patch: Patch, run: Run): Promise<void> {
  await run('contentReportUpdate', { id, data: patch });
  if (!('held' in patch)) return;
  forgetHeldAge();
  if (patch.held !== (c.held === true)) await showInCatalog(c.itemType, c.itemId, !patch.held, run);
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
export async function submit(r: NewContentReport, run: Run, now = new Date()): Promise<{ id: string; caseId: string; copy: ItemCopy | null } | { refused: 'notThere' | 'needWords' }> {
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
  return { id: String(id), caseId: open?.id ?? String(id), copy: item?.copy ?? null };
}

export type Tell = {
  authors: (row: CaseRow, news: AuthorNews) => Promise<void>;
  reporters: (row: CaseRow) => Promise<void>;
};

/** Decides, writes, and tells whoever should hear. false: this case does not allow it. */
export async function act(row: CaseRow, did: Decision, by: string, words: string, run: Run, tell: Tell, now = new Date()): Promise<boolean> {
  const next = decide(row.attributes, did, by, words, now);
  if (!next) return false;
  await save(row, next.patch, run);
  const after: CaseRow = { id: row.id, attributes: { ...row.attributes, ...next.patch } };
  if (next.news) await tell.authors(after, next.news);
  if (after.attributes.status === 'closed') await tell.reporters(after);
  return true;
}

/** The AI's look at a new report. true: the content was hidden, and waits for a person. */
export async function firstLook(caseId: string, copy: ItemCopy, look: Look, run: Run, tell: Tell, now = () => new Date()): Promise<boolean> {
  const row = await readCase(caseId, run);
  if (!row || !canHide(row.attributes) || row.attributes.held) return false;
  const seen = seenAs(copy);
  const { itemType, itemId } = row.attributes;
  const cases = rowsOf(await run('contentReportItemCases', { itemType, itemId }));
  if (cases.some((c) => alreadySeen(c.attributes, seen))) return false;

  const found = await look(copy);
  // Read again: a person may have decided while it was being read.
  const fresh = found && (await readCase(caseId, run));
  const next = fresh && afterLook(fresh.attributes, found, seen, now());
  if (!next) return false;
  await save(fresh, next.patch, run);
  if (!next.news) return false;
  await tell.authors({ id: caseId, attributes: { ...fresh.attributes, ...next.patch } }, next.news);
  return true;
}

/** How a person would have put it, so that the desk sorts the two kinds of case together. */
const REASON_OF: Record<Kind, ReportReason> = {
  sexual: 'other',
  threat: 'danger',
  exposed: 'private',
  illegal: 'other',
  hate: 'hurtful',
  abuse: 'hurtful',
  scam: 'misleading',
  spam: 'spam',
  other: 'other'
};

const casesOf = async ({ type, id }: ContentTarget, run: Run) => rowsOf(await run('contentReportItemCases', { itemType: type, itemId: id }));

/** Already looked at, or hidden already: there a person decides, and not another look. */
export const settledBefore = async (target: ContentTarget, copy: ItemCopy, run: Run): Promise<boolean> =>
  (await casesOf(target, run)).some(({ attributes: c }) => c.held === true || alreadySeen(c, seenAs(copy)));

/**
 * What the check at publishing found → a case, or a line in the one that is open. Severe is hidden
 * until a person decides, and the authors are told why; a doubt stays shown, and only the team
 * hears of it. `hidden: false` beside something severe: it could not be hidden.
 */
export async function fileScan(
  target: ContentTarget,
  item: { copy: ItemCopy; authors: string[] },
  said: Scan,
  lang: string,
  run: Run,
  tell: Tell,
  now = new Date()
): Promise<{ id: string; hidden: boolean } | null> {
  if (said.verdict === 'clear' || !said.kind) return null;
  // Read again: a person may have reported it, or decided, while it was being read.
  const open = (await casesOf(target, run)).find(({ attributes: c }) => c.status !== 'closed' || c.held);
  if (open?.attributes.held) return null;
  const severe = said.verdict === 'severe';
  const line: LogLine = { at: now.toISOString(), by: 'ai', did: severe ? 'scanHold' : 'scanDoubt', found: said.kind, seen: seenAs(item.copy), ...(said.why ? { why: said.why } : {}) };

  let row: CaseRow;
  let hidden = severe;
  const hide = async (job: () => Promise<void>) => {
    try {
      await job();
    } catch (e) {
      console.error('[publish scan] found, and not hidden', e);
      hidden = false;
    }
  };
  if (open) {
    const patch: Patch = { ...(severe ? { held: true, heldUntil: null } : {}), log: logged(open.attributes, line) };
    row = { id: open.id, attributes: { ...open.attributes, ...patch } };
    await hide(() => save(open, patch, run));
  } else {
    const data: CaseFields = {
      itemType: target.type,
      itemId: target.id,
      caseId: null,
      reason: REASON_OF[said.kind],
      words: null,
      inImage: false,
      page: pageOf(target.type, target.id),
      lang,
      copy: item.copy,
      authors: item.authors,
      reporterId: null,
      wantsReply: false,
      status: 'new',
      held: severe,
      log: [line]
    };
    const id = (await run('contentReportCreate', { data }))?.data?.createContentReport?.data?.id;
    if (id == null) throw new Error('what was found was not saved');
    row = { id: String(id), attributes: data };
    if (severe) {
      forgetHeldAge();
      await hide(() => showInCatalog(target.type, target.id, false, run));
    }
  }
  if (hidden) await tell.authors(row, 'scanned');
  return { id: row.id, hidden };
}

/** What the AI hid and nobody has looked at for a day. Said once a day, so it is not forgotten there. */
let remindedAt = 0;
export async function remindOfWaiting(run: Run, tellTeam: (text: string) => Promise<void>, now = new Date()): Promise<number> {
  if (now.getTime() - remindedAt < DAY) return 0;
  const waiting = rowsOf(await run('contentReportsWaiting', {})).filter(({ attributes: c }) => {
    const hidden = hiddenByAi(c);
    return waitsForPerson(c) && !!hidden && now.getTime() - Date.parse(hidden.at) >= DAY;
  });
  if (!waiting.length) return 0;
  remindedAt = now.getTime();
  await tellTeam(`⏳ תוכן שהוסתר אוטומטית מחכה לבדיקה של אדם כבר יותר מיממה: ${waiting.map((w) => `#${w.id}`).join(', ')}\nhttps://www.1lev1.com/reports`);
  return waiting.length;
}
/** Tests only. */
export function forgetReminder(): void {
  remindedAt = 0;
}

export async function contentUpkeep(run: Run, tell: Tell, now = new Date()): Promise<{ hidden: number; released: number }> {
  const done = { hidden: 0, released: 0 };
  for (const row of rowsOf(await run('contentReportsDue', { now: now.toISOString() }))) {
    const next = clock(row.attributes, now);
    if (!next) continue;
    await save(row, next.patch, run);
    const after: CaseRow = { id: row.id, attributes: { ...row.attributes, ...next.patch } };
    await tell.authors(after, next.news);
    if (after.attributes.status === 'closed') await tell.reporters(after);
    done[next.news === 'hidden' ? 'hidden' : 'released']++;
  }
  return done;
}
