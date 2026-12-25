/**
 * A question a member, a tool or a site puts to the rikma: opened, read and
 * settled (docs/HOWTO_CONNECT_SITE.md, docs/HOWTO_ADD_PLUGIN.md "Decisions",
 * docs/inprogress/PLAN_BRING_TO_CONSENT.md).
 *
 * It is a Decision like any other — rounds, chat, the rikma's clock, silence is
 * consent — so nothing here counts votes on its own. What is new is the way
 * back: when it is settled, by the last signature or by silence alike, the
 * asker hears it (`settleQuestion`), and may read where it stands at any time
 * (`questionView`).
 *
 * Who signs. A member who brings a question from inside 1lev1 stands behind it,
 * so their yes is on it. Code outside 1lev1 — a site's server, a tool in its
 * frame — signs for nobody: its question waits for a first yes, and silence
 * completes it only from there (`standingVerdict`: unbacked).
 */
import { calcDeadlineMs } from '$lib/server/actions/configs/actionUtils.js';
import {
  externalIdOf,
  questionRef,
  readQuestion,
  type LinkCard,
  type Question,
  type QuestionDraft,
  type QuestionSource,
  type Values
} from '$lib/decision/question';
import { standingOrder, standingVotes, voterOf } from '$lib/decision/rounds';
import { hostedPlugin } from '$lib/plugins/hosted';
import { readHosted, saveHosted } from '$lib/server/plugins/hosted';
import { voteHref } from '$lib/notices/links';

/** Runs a qid as the service account. */
export type Run = (qid: string, vars: Record<string, unknown>) => Promise<any>;

export const SITE = 'https://www.1lev1.com';

export interface QuestionRow {
  id: string;
  question: Question;
  ref: string;
  projectIds: string[];
  archived: boolean;
  createdAt: string | null;
  vots: any[];
  clock: { date: string; done: boolean } | null;
}

/** What the asker is told. The same shape in an answer, in a list and in a webhook. */
export interface QuestionView {
  decisionId: string;
  /** The asker's own id of what is decided. */
  externalId: string | null;
  title: string;
  /** `open`: `go` and `values` are the version on the table. `decided`: they are what the rikma decided. */
  status: 'open' | 'decided';
  go: boolean;
  values: Values;
  /** 1 = as it was asked; each counter-proposal opens the next. */
  round: number;
  /** Of the version on the table. */
  votes: { yes: number; members: number };
  /** Has a member said yes to it yet? Until then silence completes nothing. */
  backed: boolean;
  /** When silence completes it, or null while nothing runs. */
  deadline: string | null;
  decidedBy: 'vote' | 'silence' | null;
  decidedAt: string | null;
  askedAt: string | null;
  /** Where the members answer. */
  url: string;
}

const rows = (rel: any): any[] => (Array.isArray(rel?.data) ? rel.data : []);

function toRow(d: any): QuestionRow | null {
  const a = d?.attributes;
  if (!d?.id || a?.kind !== 'question') return null;
  const question = readQuestion(a.question);
  if (!question) return null;
  const tg = a.timegrama?.data?.attributes;
  return {
    id: String(d.id),
    question,
    ref: String(a.questionRef ?? ''),
    projectIds: rows(a.projects).map((p) => String(p.id)),
    archived: a.archived === true,
    createdAt: a.createdAt ?? null,
    vots: a.vots ?? [],
    clock: tg?.date ? { date: String(tg.date), done: tg.done === true } : null
  };
}

export async function readQuestionRow(run: Run, decisionId: string): Promise<QuestionRow | null> {
  return toRow((await run('questionRead', { id: String(decisionId) }))?.data?.decision?.data);
}

/** The latest time this was asked, or null. Throws when the backend refuses. */
export async function findQuestion(
  run: Run,
  projectId: string,
  source: Pick<QuestionSource, 'kind' | 'key'>,
  externalId: string
): Promise<QuestionRow | null> {
  const list = (await run('questionFind', { pid: projectId, ref: questionRef(source, externalId) }))?.data?.decisions?.data;
  if (!Array.isArray(list)) throw new Error('questions unreadable');
  return toRow(list[0]);
}

export const PAGE = 100;

/** Everything one asker brought to the rikma, newest first. */
export async function listQuestions(
  run: Run,
  projectId: string,
  source: Pick<QuestionSource, 'kind' | 'key'>,
  start = 0
): Promise<{ rows: QuestionRow[]; total: number; next: number | null }> {
  const res = (await run('questionsOfAsker', { pid: projectId, prefix: questionRef(source, ''), start, limit: PAGE }))?.data?.decisions;
  if (!Array.isArray(res?.data)) throw new Error('questions unreadable');
  const total = Number(res.meta?.pagination?.total) || res.data.length;
  return {
    rows: res.data.map(toRow).filter((r: QuestionRow | null): r is QuestionRow => !!r),
    total,
    next: start + res.data.length < total && res.data.length > 0 ? start + res.data.length : null
  };
}

export function questionView(row: QuestionRow, memberIds: readonly string[], projectId: string): QuestionView {
  const members = new Set(memberIds.map(String));
  const yes = standingVotes(row.vots).filter((v) => v.what === true && members.has(voterOf(v))).length;
  const order = standingOrder(row.vots);
  const { answer, settled, title } = row.question;
  const running = !row.archived && !!row.clock && !row.clock.done;
  return {
    decisionId: row.id,
    externalId: externalIdOf(row.ref),
    title,
    status: row.archived ? 'decided' : 'open',
    go: answer.go,
    values: answer.values,
    round: order === 0 ? 1 : order,
    votes: { yes, members: members.size },
    backed: yes > 0,
    deadline: running && yes > 0 ? row.clock!.date : null,
    decidedBy: settled?.by ?? null,
    decidedAt: settled?.at ?? null,
    askedAt: row.createdAt,
    url: SITE + voteHref(projectId, 'decision', row.id)
  };
}

/** The rikma's members and its pace. */
export async function rikmaOf(run: Run, projectId: string): Promise<{ memberIds: string[]; restime: string } | null> {
  const a = (await run('pluginRikmaRead', { pid: String(projectId) }))?.data?.project?.data?.attributes;
  return a ? { memberIds: rows(a.user_1s).map((u) => String(u.id)), restime: String(a.restime ?? 'feh') } : null;
}

const yesOf = (userId: string, now: Date) => ({
  what: true,
  users_permissions_user: userId,
  ide: parseInt(userId, 10),
  zman: now.toISOString(),
  order: 0
});

/**
 * Put a question to the rikma. `signedBy` is the member whose yes is on it, or
 * null for code outside 1lev1. A signed question in a rikma of one is decided.
 */
export async function openQuestion(
  run: Run,
  p: {
    projectId: string;
    source: QuestionSource;
    externalId: string;
    draft: QuestionDraft;
    /** What our server read at `draft.link`. */
    preview?: LinkCard | null;
    signedBy: string | null;
    rikma: { memberIds: string[]; restime: string };
  },
  now = new Date()
): Promise<{ decisionId: string; decided: boolean }> {
  const alone = !!p.signedBy && p.rikma.memberIds.length <= 1;
  const res = await run('questionCreate', {
    projectIds: [p.projectId],
    publishedAt: now.toISOString(),
    name: p.draft.title,
    question: { ...p.draft, source: p.source, ...(p.preview ? { preview: p.preview } : {}) },
    ref: questionRef(p.source, p.externalId),
    archived: alone,
    vots: p.signedBy ? [yesOf(p.signedBy, now)] : []
  });
  const id = res?.data?.createDecision?.data?.id;
  if (!id) throw new Error('the question was not opened');
  const decisionId = String(id);
  if (!alone) {
    const deadline = new Date(now.getTime() + calcDeadlineMs(p.rikma.restime));
    await run('32createTimeGrama', { whatami: 'decision', decision: decisionId, date: deadline.toISOString() });
  }
  return { decisionId, decided: alone };
}

/**
 * The rikma has decided. Both consent paths call this, after the Decision was
 * closed: how it was decided is kept on it, a store plugin's own records follow,
 * and a site that asked is told (`$lib/server/webhooks/questionEvents`). A member
 * who asked hears it with the whole rikma ($lib/server/notifications/questionDecided).
 *
 * A second call changes nothing.
 */
export async function settleQuestion(
  run: Run,
  decisionId: string,
  projectId: string,
  by: 'vote' | 'silence',
  opts: { fetch?: typeof globalThis.fetch; memberIds?: string[] } = {},
  now = new Date()
): Promise<QuestionView> {
  const row = await readQuestionRow(run, decisionId);
  if (!row) throw new Error(`decision ${decisionId} is not a question`);
  if (!row.projectIds.includes(String(projectId))) throw new Error(`decision ${decisionId} is not of rikma ${projectId}`);
  const memberIds = opts.memberIds ?? (await rikmaOf(run, projectId))?.memberIds ?? [];
  const q = row.question;
  if (q.settled) return questionView({ ...row, archived: true }, memberIds, projectId);

  q.settled = { by, at: now.toISOString() };
  await run('questionSettle', { id: row.id, question: q });
  const view = questionView({ ...row, archived: true }, memberIds, projectId);

  if (q.source.kind === 'plugin') {
    const plugin = hostedPlugin(q.source.key);
    if (plugin?.onDecision && view.externalId) {
      const all = await readHosted(run, projectId, plugin);
      const records = plugin.onDecision({ externalId: view.externalId, go: view.go, values: view.values }, all);
      // Kept under the name of whoever stood behind the version that passed.
      const author = voterOf(standingVotes(row.vots).find((v) => v.what === true) ?? {}) || memberIds[0];
      if (records.length && author) await saveHosted(run, projectId, plugin, records, author);
    }
  } else if (q.source.kind === 'site') {
    const { tellSite } = await import('$lib/server/webhooks/questionEvents');
    void tellSite('decision.decided', projectId, view, run, opts.fetch);
  }
  return view;
}
