/**
 * Reading a mission's timeline (PLAN_RIKMA_TIMELINE_CHAT §5.2, §7).
 *
 * First page: the subject's rows, then the newest messages of its conversations
 * — two reads. Every earlier page is messages only — one read.
 *
 * All of it runs with the service token, so this file is where access is held,
 * on top of the action's membership rule:
 *  1. the anchor must belong to the rikma the reader is a member of, and so must
 *     every other stage met from it;
 *  2. every conversation is checked against the reader with the same
 *     `userCanAccessForum` that guards the conversation's own page. Merging
 *     threads is the feature, and also the one way it could leak.
 */
import { nameFieldsOf } from '$lib/translation/displayName.js';
import { buildMissionTimeline, type MissionGraph } from '$lib/timeline/buildMission';
import { parseMissionRef, type MissionStage } from '$lib/timeline/subject';
import { mergeItems } from '$lib/timeline/stream';
import type { MessageItem, MessageSource, SubjectTimeline, TimelinePerson } from '$lib/timeline/types';
import { userCanAccessForum } from '../actions/forumAccess.js';

/** Runs a qid with the service token. */
export type ServiceExec = (qid: string, variables: Record<string, unknown>) => Promise<any>;

export const PAGE_SIZE = 40;
const MAX_FORUMS = 300;

const QID: Record<MissionStage, string> = {
  bm: 'timelineMissionByProgress',
  om: 'timelineMissionByOpen',
  pendm: 'timelineMissionByProposal'
};

const rows = (relation: any): any[] =>
  Array.isArray(relation?.data) ? relation.data.filter((r: any) => r?.id) : [];
const projectOf = (entity: any): string => String(entity?.attributes?.project?.data?.id ?? '');

/** The chain's stages out of the answer, whichever of them it was asked by. */
function graphOf(stage: MissionStage, data: any): { anchor: any; graph: MissionGraph } {
  if (stage === 'bm') {
    const anchor = data?.mesimabetahalich?.data ?? null;
    const openMissions = rows(anchor?.attributes?.open_missions);
    const pendm = openMissions.map((o) => o.attributes?.pendm?.data).find((p) => p?.id) ?? null;
    return { anchor, graph: { pendm, openMissions, missions: anchor ? [anchor] : [] } };
  }
  if (stage === 'om') {
    const anchor = data?.openMission?.data ?? null;
    return {
      anchor,
      graph: {
        pendm: anchor?.attributes?.pendm?.data ?? null,
        openMissions: anchor ? [anchor] : [],
        missions: rows(anchor?.attributes?.mesimabetahaliches)
      }
    };
  }
  const anchor = data?.pendm?.data ?? null;
  const open = anchor?.attributes?.open_mission?.data ?? null;
  return {
    anchor,
    graph: {
      pendm: anchor,
      openMissions: open?.id ? [open] : [],
      missions: rows(open?.attributes?.mesimabetahaliches)
    }
  };
}

/** Everyone the cards name, once each: the members, the candidates, whoever holds or did something. */
function peopleOf(project: any, graph: MissionGraph): TimelinePerson[] {
  const found = new Map<string, TimelinePerson>();
  const add = (user: any) => {
    const a = user?.attributes;
    if (!user?.id || !a || found.has(String(user.id))) return;
    const pic = a.profilePic?.data?.attributes;
    found.set(String(user.id), {
      ...nameFieldsOf(a),
      id: String(user.id),
      username: a.username ?? '',
      pic: pic?.formats?.thumbnail?.url ?? pic?.url ?? null
    });
  };
  rows(project?.attributes?.user_1s).forEach(add);
  add(graph.pendm?.attributes?.rishon?.data);
  for (const om of graph.openMissions) {
    for (const ask of rows(om.attributes?.asks)) add(ask.attributes?.users_permissions_user?.data);
  }
  for (const m of graph.missions) add(m.attributes?.users_permissions_user?.data);
  for (const stage of [graph.pendm, ...graph.openMissions, ...graph.missions]) {
    for (const act of rows(stage?.attributes?.acts)) rows(act.attributes?.my).forEach(add);
    for (const d of rows(stage?.attributes?.archive_decisions)) add(d.attributes?.archMember?.data);
  }
  return [...found.values()];
}

/** `<when>|<id>` — the id settles messages of the same moment, so none is skipped or repeated. */
export function parseCursor(cursor: unknown): { at: string; id: string } | null {
  const m = /^([^|]+)\|([1-9]\d*)$/.exec(String(cursor ?? ''));
  if (!m || Number.isNaN(Date.parse(m[1]))) return null;
  return { at: new Date(m[1]).toISOString(), id: m[2] };
}

interface MessagePage {
  messages: MessageItem[];
  nextBefore: string | null;
  /** The conversations this reader may read. */
  allowed: string[];
}

async function readMessages(
  exec: ServiceExec,
  {
    projectId,
    readerId,
    forumIds,
    before,
    limit
  }: { projectId: string; readerId: string; forumIds: string[]; before: string | null; limit: number }
): Promise<MessagePage> {
  if (!forumIds.length) return { messages: [], nextBefore: null, allowed: [] };

  const page = async (ids: string[]) => {
    const cursor = parseCursor(before);
    const res = await exec('timelineForumMessages', {
      pid: projectId,
      fids: ids,
      limit,
      filters: {
        and: [
          { forum: { id: { in: ids } } },
          // A bare `ne` drops the rows where the flag was never written.
          { or: [{ archived: { null: true } }, { archived: { ne: true } }] },
          ...(cursor
            ? [{ or: [{ when: { lt: cursor.at } }, { and: [{ when: { eq: cursor.at } }, { id: { lt: cursor.id } }] }] }]
            : [{ when: { notNull: true } }])
        ]
      }
    });
    if (!res?.data?.forums) throw new Error('Could not read the conversations of this mission');
    const own = res.data.project?.data;
    const allowed = new Set<string>();
    for (const forum of rows(res.data.forums)) {
      if (userCanAccessForum(withMembers(forum, own), readerId)) allowed.add(String(forum.id));
    }
    return { allowed, messages: rows(res.data.messages) };
  };

  let read = await page(forumIds);
  // A conversation closed to this reader took places in the page: read it again
  // without it, so the page is full and its cursor points at a message they saw.
  if (read.allowed.size < forumIds.length) {
    const open = forumIds.filter((id) => read.allowed.has(id));
    if (!open.length) return { messages: [], nextBefore: null, allowed: [] };
    read = await page(open);
  }

  const visible = read.messages.filter((m) => read.allowed.has(String(m.attributes?.forum?.data?.id ?? '')));
  const last = visible[visible.length - 1];
  return {
    allowed: [...read.allowed],
    nextBefore: last && read.messages.length >= limit ? `${last.attributes.when}|${last.id}` : null,
    messages: mergeItems(visible.map(messageItem))
  };
}

/**
 * The rikma's members are read once, beside the conversations, and put back on
 * each one that is of this rikma. One of another rikma gets none, so nobody
 * reads it here.
 */
function withMembers(forum: any, project: any): any {
  const put = (relation: any) =>
    project?.id && String(relation?.data?.id ?? '') === String(project.id) ? { data: project } : relation;
  const inside = (relation: any) =>
    Array.isArray(relation?.data)
      ? {
          data: relation.data.map((r: any) => ({ ...r, attributes: { ...r.attributes, project: put(r.attributes?.project) } }))
        }
      : relation;
  const a = forum?.attributes ?? {};
  return {
    ...forum,
    attributes: {
      ...a,
      project: put(a.project),
      asks: inside(a.asks),
      sheiruts: inside(a.sheiruts),
      mesimabetahaliches: inside(a.mesimabetahaliches)
    }
  };
}

function messageItem(m: any): MessageItem {
  const a = m.attributes ?? {};
  const author = a.users_permissions_user?.data;
  const forumId = String(a.forum?.data?.id ?? '');
  const username = author?.attributes?.username ?? a.guestName ?? '';
  return {
    key: `message:${m.id}`,
    at: a.when,
    type: 'message',
    subject: { kind: 'forum', id: forumId },
    ...(author?.id ? { actorId: String(author.id) } : {}),
    // The source is a fact about the subject, so the page adds it from `forums`.
    data: {
      text: a.content ?? '',
      author: username ? { ...nameFieldsOf(author?.attributes), username } : null,
      forumId,
      source: null
    }
  };
}

export async function readMissionTimeline(
  exec: ServiceExec,
  params: { projectId: string; readerId: string; id: string; limit?: number }
): Promise<SubjectTimeline> {
  const ref = parseMissionRef(params.id);
  if (!ref) throw new Error('Unknown subject');

  const res = await exec(QID[ref.stage], { id: ref.id, pid: params.projectId });
  const { anchor, graph } = graphOf(ref.stage, res?.data);
  const project = res?.data?.project?.data;
  const memberIds = rows(project?.attributes?.user_1s).map((u) => String(u.id));
  // One answer for "no such mission" and "not of this rikma": the difference is
  // not the reader's to know.
  if (!anchor?.id || projectOf(anchor) !== params.projectId || !memberIds.includes(params.readerId)) {
    throw new Error('Subject not found in this rikma');
  }
  const ours = (entity: any) => projectOf(entity) === params.projectId;
  const own: MissionGraph = {
    pendm: graph.pendm && ours(graph.pendm) ? graph.pendm : null,
    openMissions: graph.openMissions.filter(ours),
    missions: graph.missions.filter(ours)
  };

  const built = buildMissionTimeline(own, { memberIds, readerId: params.readerId });
  const page = await readMessages(exec, {
    projectId: params.projectId,
    readerId: params.readerId,
    forumIds: Object.keys(built.forums).slice(0, MAX_FORUMS),
    before: null,
    limit: params.limit ?? PAGE_SIZE
  });
  const forums: Record<string, MessageSource> = {};
  for (const id of page.allowed) forums[id] = built.forums[id];

  return {
    // The candidacy's inline chat is all in hand already, so it travels with the cards.
    cards: mergeItems(built.cards, built.inlineMessages),
    messages: page.messages,
    nextBefore: page.nextBefore,
    forums,
    people: peopleOf(project, own),
    currency: project.attributes.currencyCode ?? null
  };
}

/**
 * An earlier page. The browser names the conversations it got with the first
 * one; each is checked again here, so naming another one gains nothing.
 */
export async function readEarlierMessages(
  exec: ServiceExec,
  params: { projectId: string; readerId: string; forumIds: string[]; before: string; limit?: number }
): Promise<Pick<SubjectTimeline, 'messages' | 'nextBefore'>> {
  if (!parseCursor(params.before)) throw new Error('Invalid cursor');
  const forumIds = [...new Set(params.forumIds.map(String))].filter((id) => /^[1-9]\d*$/.test(id)).slice(0, MAX_FORUMS);
  const { messages, nextBefore } = await readMessages(exec, { ...params, forumIds, limit: params.limit ?? PAGE_SIZE });
  return { messages, nextBefore };
}
