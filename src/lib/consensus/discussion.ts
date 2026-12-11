/**
 * A consensus discussion (Strapi `Negotiation`) as an outside agent reads it,
 * and who may read or write it. Pure: the MCP consensus tools and their
 * actions share it, and it is tested on its own.
 *
 * The consensus site (consensus.1lev1.com) calls a discussion a Negotiation,
 * an opinion a Position, an issue to decide an Issue, and one opinion's
 * answer to one issue a Clause. The words here follow the site, not Strapi.
 *
 * Access mirrors what a registered member can do on the site:
 *  - `unlisted` / `local` discussions are open to any member;
 *  - a `private` one only to its creator, to someone who already wrote an
 *    opinion in it, or to whoever holds its share token (the link the
 *    creator hands out);
 *  - a bridged discussion — one that mediates a proposal of a rikma
 *    (`sourceType`/`sourceId`) — is never reached from here: it belongs to
 *    the parties of that proposal and is opened from its card;
 *  - a `completed` discussion has a signed resolution and takes no new
 *    opinions or issues.
 * "Not found" and "private and not yours" answer the same, so ids cannot be
 * probed.
 */

export const CONSENSUS_SITE = 'https://consensus.1lev1.com';

/* eslint-disable @typescript-eslint/no-explicit-any */
const text = (v: unknown): string => (typeof v === 'string' ? v : '');
const idOf = (rel: any): string | null => (rel?.data?.id != null ? String(rel.data.id) : null);
const rows = (rel: any): any[] => (Array.isArray(rel?.data) ? rel.data : []);
const numOr = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

export interface DiscussionOpinion {
  opinionId: string;
  heading: string;
  description: string;
  kind: 'opinion' | 'proposed_solution';
  /** 0..100 on the discussion's axis, derived on the site from the clauses. */
  location: number;
  votes: number;
  mine: boolean;
  clauses: { clauseId: string; issueId: string | null; body: string; stanceValue: number }[];
}

export interface DiscussionIssue {
  issueId: string;
  title: string;
  order: number;
  origin: 'ai' | 'human';
}

export interface Discussion {
  discussionId: string;
  topic: string;
  description: string;
  status: 'active' | 'paused' | 'completed';
  visibility: 'private' | 'unlisted' | 'local';
  round: number;
  maxRounds: number;
  bridged: boolean;
  creatorId: string | null;
  shareToken: string | null;
  opinions: DiscussionOpinion[];
  issues: DiscussionIssue[];
}

/** One Negotiation node (`data` of a single or one row of a collection) → Discussion. */
export function shapeDiscussion(node: any, callerId: string): Discussion | null {
  if (node?.id == null) return null;
  const a = node.attributes ?? {};
  const me = String(callerId);

  const clausesByPosition = new Map<string, DiscussionOpinion['clauses']>();
  for (const c of rows(a.clauses)) {
    const ca = c.attributes ?? {};
    const pid = idOf(ca.position);
    if (!pid) continue;
    const list = clausesByPosition.get(pid) ?? [];
    list.push({
      clauseId: String(c.id),
      issueId: idOf(ca.issue),
      body: text(ca.body),
      stanceValue: numOr(ca.stanceValue, 50)
    });
    clausesByPosition.set(pid, list);
  }

  const opinions: DiscussionOpinion[] = rows(a.positions).map((p) => {
    const pa = p.attributes ?? {};
    const authorId = pa.authorExternalId != null ? String(pa.authorExternalId) : idOf(pa.author);
    return {
      opinionId: String(p.id),
      heading: text(pa.heading),
      description: text(pa.description),
      kind: pa.kind === 'proposed_solution' ? 'proposed_solution' : 'opinion',
      location: numOr(pa.location, 50),
      votes: numOr(pa.votes, 0),
      mine: authorId === me,
      clauses: clausesByPosition.get(String(p.id)) ?? []
    };
  });

  const issues: DiscussionIssue[] = rows(a.issues)
    .map((i) => {
      const ia = i.attributes ?? {};
      return {
        issueId: String(i.id),
        title: text(ia.title),
        order: numOr(ia.order, 0),
        origin: ia.origin === 'human' ? 'human' : 'ai'
      } as DiscussionIssue;
    })
    .sort((x, y) => x.order - y.order);

  const status = a.status === 'completed' || a.status === 'paused' ? a.status : 'active';
  const visibility = a.visibility === 'unlisted' || a.visibility === 'local' ? a.visibility : 'private';

  return {
    discussionId: String(node.id),
    topic: text(a.topic),
    description: text(a.description),
    status,
    visibility,
    round: numOr(a.currentRound, 1),
    maxRounds: numOr(a.maxRounds, 3),
    bridged: Boolean(text(a.sourceType) && text(a.sourceId)),
    creatorId: idOf(a.creator),
    shareToken: text(a.shareToken) || null,
    opinions,
    issues
  };
}

export type DiscussionRefusal = 'notFound' | 'bridged' | 'closed';

/**
 * May `callerId` read (or add to) this discussion? `token` is the share token
 * the caller presented, if any.
 */
export function discussionAccess(
  d: Discussion | null,
  callerId: string,
  token: string | null | undefined,
  mode: 'read' | 'write'
): { ok: true; reason?: undefined } | { ok: false; reason: DiscussionRefusal } {
  if (!d) return { ok: false, reason: 'notFound' };
  if (d.bridged) return { ok: false, reason: 'bridged' };
  if (d.visibility === 'private') {
    const me = String(callerId);
    const holdsToken = Boolean(token && d.shareToken && token === d.shareToken);
    const isCreator = d.creatorId === me;
    const wrote = d.opinions.some((o) => o.mine);
    if (!holdsToken && !isCreator && !wrote) return { ok: false, reason: 'notFound' };
  }
  if (mode === 'write' && d.status === 'completed') return { ok: false, reason: 'closed' };
  return { ok: true };
}

export function refusalMessage(reason: DiscussionRefusal, ref: string): string {
  switch (reason) {
    case 'bridged':
      return (
        `Discussion ${ref} mediates a proposal inside a rikma, so it is reached only from that proposal's card ` +
        'on 1lev1.com, by its parties.'
      );
    case 'closed':
      return `Discussion ${ref} already has a signed resolution, so it takes no new opinions or issues.`;
    default:
      return (
        `Discussion ${ref} is not available. If it is private, pass the full share link ` +
        '(…/negotiation/<id>?token=…) that its creator handed out.'
      );
  }
}

/**
 * What the caller named the discussion by: its id, or its link — the link may
 * carry the share token of a private discussion.
 */
export function parseDiscussionRef(input: string): { id: string | null; token: string | null } {
  const raw = String(input ?? '').trim();
  if (/^\d+$/.test(raw)) return { id: raw, token: null };
  try {
    const url = new URL(raw);
    const m = url.pathname.match(/\/negotiation\/(\d+)/);
    const token = url.searchParams.get('token');
    return { id: m ? m[1] : null, token: token && token.trim() ? token.trim() : null };
  } catch {
    return { id: null, token: null };
  }
}

/** The page on the consensus site. With the token when the caller may hand it on. */
export function discussionUrl(d: Pick<Discussion, 'discussionId' | 'visibility' | 'shareToken'>, withToken: boolean): string {
  const base = `${CONSENSUS_SITE}/negotiation/${d.discussionId}`;
  if (withToken && d.visibility === 'private' && d.shareToken) {
    return `${base}?token=${encodeURIComponent(d.shareToken)}`;
  }
  return base;
}

/** For de-duplicating issue titles: case, spaces and punctuation at the ends don't make a new issue. */
export function normalizeIssueTitle(title: string): string {
  return String(title ?? '')
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^[\s"'“”«»\-–—.,:;!?]+|[\s"'“”«»\-–—.,:;!?]+$/g, '')
    .toLocaleLowerCase();
}

/** Where a new opinion sits until the site re-derives it from its clauses. */
export function initialLocation(selfPlacement: number | null | undefined, clauses: { stanceValue: number }[]): number {
  if (typeof selfPlacement === 'number' && Number.isFinite(selfPlacement)) return clamp(selfPlacement);
  if (clauses.length) return clamp(clauses.reduce((s, c) => s + c.stanceValue, 0) / clauses.length);
  return 50;
}

function clamp(v: number): number {
  return Math.min(100, Math.max(0, Math.round(v)));
}
/* eslint-enable @typescript-eslint/no-explicit-any */
