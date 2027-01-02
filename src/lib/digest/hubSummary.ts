/**
 * The hub's "what is waiting for me" calculation — shared by the hub page and
 * the daily digest (docs/inprogress/PLAN_DAILY_DIGEST.md §1.1, G4).
 *
 * It used to be a private function inside `hub/+page.server.ts`. The digest
 * needs exactly the same answer, and two copies of "which votes are still
 * mine to cast" is how TIMEGRAMA §1 describes its own drift — so there is one.
 *
 * Pure: raw qid `85levHubSummary` (or its service twin `320digestForUser`) in,
 * summary out. `now` is injectable for the tests.
 */

import { dealStatus } from '$lib/sheirut/dealStatus';

export interface HubKpi {
  votes: number;
  urgent: number;
  suggestions: number;
  activePurchases: number;
  activeSales: number;
}

/**
 * One vote-awaiting item, ready for the hub ActionFeed. `type` is the lev
 * `ani` value of the item's card type, so the client can deep-link into the
 * matching quantum slice (`/lev?focus=<type>&project=<projectId>`).
 * `title` may be empty (e.g. decisions have no name) — the client falls back
 * to a localized type label.
 */
export interface HubFeedItem {
  id: string;
  type: string;
  title: string;
  projectId: string;
  projectName: string;
  urgent: boolean;
  deadline: string | null;
  /**
   * Silence can still complete it (`clockStillRuns`). False once the deadline
   * has passed or the clock was closed without maturing it, and for a monthly
   * cycle whose responsible member has not signed (PLAN_TIMEGRAMA D1) — those
   * wait for a signature, and "approved automatically" would be a promise
   * nothing keeps (docs/inprogress/PLAN_CONVERSION_FUNNEL.md C1).
   */
  clockRuns: boolean;
  /**
   * Silence should have decided it more than a day ago (`clockStalled`): the
   * clock's deadline passed, nothing closed the clock, and nothing — an
   * unsigned cycle — held it back. The safety net logs these
   * (PLAN_CONVERSION_FUNNEL C1.4); a member is never shown the word.
   */
  clockStalled: boolean;
  /**
   * The recurring resource (`mashabetahalich`) a monthly cycle belongs to, so
   * the cycles of one expense lead to one page that signs them together
   * (C1.2). Null for every other kind.
   */
  groupId: string | null;
  createdAt: string | null;
}

/** The home shows a few of each and leads to the page that has them all. */
const MAX_HOME_ROWS = 3;

/** A deal or a wish on its way, as the home lists it. */
export interface HubTradeItem {
  id: string;
  kind: 'buy' | 'sale' | 'wish';
  name: string;
  /** Who makes it for her, or which of her rikmas sells it. Empty for a wish. */
  rikma: string;
  /** `dealStatus` of a deal, or the wish's own state. */
  stage: 'approval' | 'active' | 'pending' | 'open' | 'matching' | 'negotiating';
  createdAt: string | null;
}

export interface HubRikma {
  id: string;
  name: string;
  pic: string | null;
}

export interface HubSummary {
  kpi: HubKpi;
  topFive: HubFeedItem[];
  /** A few running deals of both sides: first what waits for her, then the newest. */
  trade: HubTradeItem[];
  /** A few of her rikmas: where something waits for her, then the newest. */
  rikmas: HubRikma[];
  username: string;
  profilePic?: string;
  /** Rikmot the user is a member of — the digest's "what's new" scope. */
  projectIds: string[];
  /**
   * Every vote-awaiting item, most pressing first. `topFive` is its head; the
   * digest needs the whole list to tell "a new item turned urgent" apart from
   * "the same count as yesterday".
   */
  feed: HubFeedItem[];
}

export const URGENT_THRESHOLD_MS = 24 * 60 * 60 * 1000; // 24h

export function emptyHubSummary(): HubSummary {
  return {
    kpi: { votes: 0, urgent: 0, suggestions: 0, activePurchases: 0, activeSales: 0 },
    topFive: [],
    trade: [],
    rikmas: [],
    username: '',
    projectIds: [],
    feed: []
  };
}

export function isUrgent(deadlineStr: string | null | undefined, now: number = Date.now()): boolean {
  if (!deadlineStr) return false;
  const t = new Date(deadlineStr).getTime();
  return t > now && t - now < URGENT_THRESHOLD_MS;
}

/**
 * Whether silence can still complete an item: it has a deadline, the deadline
 * is ahead, and its clock has not been closed.
 *
 * Past the deadline the clock has either matured the item — which then leaves
 * every list — or ended without maturing it: a monthly cycle its responsible
 * member never signed (PLAN_TIMEGRAMA D1), an objection the round closed on.
 * An item still waiting after its deadline is therefore waiting for a
 * signature, never for silence. The few minutes between a deadline and the
 * cron that matures it read "waiting" too, which is true for those minutes.
 */
export function clockStillRuns(
  deadlineStr: string | null | undefined,
  now: number = Date.now(),
  closed: boolean = false
): boolean {
  if (!deadlineStr || closed) return false;
  const t = new Date(deadlineStr).getTime();
  return Number.isFinite(t) && t > now;
}

/** How long past its deadline a clock may stay open before the safety net calls it stuck. */
export const STALL_GRACE_MS = 24 * 60 * 60 * 1000;

/**
 * Silence should already have decided this item and did not: its deadline is
 * more than `STALL_GRACE_MS` behind, its clock is still open, and silence
 * counts for it (`silenceCounts` false — a cycle its responsible member has not
 * signed — is waiting by design, not stuck). The hourly timegrama run matures
 * an item within the hour, so a day late means a clock that never fired, failed,
 * or was never armed (PLAN_TIMEGRAMA B3/B9) — the break in "silence is consent"
 * nobody would otherwise see until a member asks why it is still open.
 */
export function clockStalled(
  deadlineStr: string | null | undefined,
  now: number = Date.now(),
  closed: boolean = false,
  silenceCounts: boolean = true
): boolean {
  if (!deadlineStr || closed || !silenceCounts) return false;
  const t = new Date(deadlineStr).getTime();
  return Number.isFinite(t) && now - t > STALL_GRACE_MS;
}

/**
 * A monthly cycle (`maap`) matures on silence only once its responsible member
 * has signed the standing round themselves: nobody agrees to a figure by saying
 * nothing about it (PLAN_TIMEGRAMA D1, `api/timegrama/maap.svelte`). The same
 * test the handler runs, on the fields qid 85 reads.
 */
export function maapSilenceCounts(maapAttrs: any): boolean {
  // One-off: the clock runs only over a version somebody put on the table.
  if (!maapAttrs?.mashabetahalich?.data) return maapReported(maapAttrs);
  const responsibleId = maapAttrs?.mashabetahalich?.data?.attributes?.users_permissions_user?.data?.id;
  if (responsibleId == null) return false;
  const vots: any[] = Array.isArray(maapAttrs?.vots) ? maapAttrs.vots : [];
  const round = vots.reduce((max, v) => Math.max(max, Number(v?.order) || 0), 0);
  return vots.some(
    (v) =>
      (Number(v?.order) || 0) === round &&
      v?.what === true &&
      String(v?.users_permissions_user?.data?.id) === String(responsibleId)
  );
}

/** Somebody already said what arrived (`$lib/resources/delivery`); zero is an answer too. */
const maapReported = (a: any): boolean => a?.quantityDelivered !== null && a?.quantityDelivered !== undefined;

/**
 * Does this resource wait for me? A one-off one waits for whoever brings it until they
 * say so, and then for everyone who did not sign the version on the table.
 */
export function maapNeedsMe(a: any, uid: string): boolean {
  if (!a?.mashabetahalich?.data && !maapReported(a)) {
    return String(a?.sp?.data?.attributes?.users_permissions_user?.data?.id ?? '') === String(uid);
  }
  return needsOrderedVote(a?.vots ?? [], 0, uid);
}

/**
 * Items that use ordered voting rounds (pendms, tosplits, sheirutpends).
 * orderon = max(negoCount, max vote order).
 * User still needs to vote when they have no vote with order === orderon.
 */
export function needsOrderedVote(vots: any[], negoCount: number, uid: string): boolean {
  const maxVoteOrder = vots.reduce((max, v) => Math.max(max, v.order ?? 0), 0);
  const orderon = Math.max(negoCount, maxVoteOrder);
  return !vots.some(
    (v) => String(v.users_permissions_user?.data?.id) === String(uid) && (v.order ?? 0) === orderon
  );
}

/**
 * Items that use simple voting (finiapruvals, askms, maaps, decisions).
 * User still needs to vote when they have no vote entry at all.
 */
export function needsSimpleVote(vots: any[], uid: string): boolean {
  return !vots.some((v) => String(v.users_permissions_user?.data?.id) === String(uid));
}

/**
 * Most pressing first: urgent, then the nearest clock still running, then
 * longest-waiting. A deadline that already passed is not pressing — silence
 * will not decide it — so it sorts with the items that have none, instead of
 * ahead of every live clock because July is earlier than December.
 */
export function compareFeedItems(a: HubFeedItem, b: HubFeedItem): number {
  if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
  const ad = a.deadline && a.clockRuns !== false ? new Date(a.deadline).getTime() : Infinity;
  const bd = b.deadline && b.clockRuns !== false ? new Date(b.deadline).getTime() : Infinity;
  if (ad !== bd) return ad - bd;
  const ac = a.createdAt ? new Date(a.createdAt).getTime() : Infinity;
  const bc = b.createdAt ? new Date(b.createdAt).getTime() : Infinity;
  return ac - bc;
}

const runningDeals = (rows: any[] | undefined): any[] =>
  (rows ?? []).filter((s) => s?.attributes && !(s.attributes.moneyTransfered && s.attributes.productExepted));

/** Her move first, then the newest. */
function compareTrade(a: HubTradeItem, b: HubTradeItem): number {
  return (
    Number(b.stage === 'approval') - Number(a.stage === 'approval') ||
    (b.createdAt ?? '').localeCompare(a.createdAt ?? '')
  );
}

function dealItem(s: any, kind: 'buy' | 'sale', rikma: string, uid: string): HubTradeItem {
  const a = s.attributes;
  // Each of several customers follows their own transfer (PLAN_GROUP_BUYERS), as on the deals page.
  const transfers: any[] = a.halukas?.data ?? [];
  const mine =
    kind === 'buy' && (a.users_permissions_users?.data ?? []).length > 1
      ? transfers.filter((h) => String(h?.attributes?.usersend?.data?.id) === String(uid))
      : transfers;
  const stage = dealStatus(
    {
      ...a,
      iTransferMoney: a.iTransferMoney || mine.length > 0,
      weFinnish: (a.weFinnish?.data ?? []).map((v: any) => v.attributes),
      myid: uid
    },
    kind === 'buy' ? 'purchase' : 'sale'
  );
  return {
    id: String(s.id),
    kind,
    name: a.name || a.matanot?.data?.attributes?.name || '',
    rikma,
    // Received and paid, with one confirmation still missing: as good as on its way.
    stage: stage === 'done' ? 'active' : stage,
    createdAt: a.createdAt ?? null
  };
}

function nearestRikmas(projects: any[], feed: HubFeedItem[]): HubRikma[] {
  const waits = new Set(feed.map((f) => f.projectId));
  return [...projects]
    .sort((a, b) => Number(waits.has(String(b.id))) - Number(waits.has(String(a.id))) || Number(b.id) - Number(a.id))
    .slice(0, MAX_HOME_ROWS)
    .map((p) => {
      const pic = p.attributes?.profilePic?.data?.attributes;
      return {
        id: String(p.id),
        name: p.attributes?.projectName ?? '',
        pic: pic?.formats?.thumbnail?.url ?? pic?.url ?? null
      };
    });
}

/** Qid `myWishesInMotion` as rows of the same list. */
export function wishesInMotion(raw: any): HubTradeItem[] {
  return (raw?.data?.ratsons?.data ?? []).map((r: any) => ({
    id: String(r.id),
    kind: 'wish',
    name: r.attributes?.name ?? '',
    rikma: '',
    stage: r.attributes?.status_ratson ?? 'open',
    createdAt: r.attributes?.createdAt ?? null
  }));
}

/**
 * As many of these as there is room for, in the list's own order. Who both buys and sells always
 * sees one of each: a side with many deals does not push the other off the page.
 */
export function pickTrade(rows: HubTradeItem[], max: number): HubTradeItem[] {
  const sorted = [...rows].sort(compareTrade);
  const sides = [sorted.find((d) => d.kind === 'sale'), sorted.find((d) => d.kind !== 'sale')].filter((d) => !!d);
  let room = max - sides.length;
  return sorted.filter((d) => sides.includes(d) || room-- > 0);
}

export function processHubSummary(raw: any, uid: string, now: number = Date.now()): HubSummary {
  const userData = raw?.data?.usersPermissionsUser?.data;
  if (!userData) return emptyHubSummary();

  const attrs = userData.attributes ?? {};
  let votes = 0;
  let urgent = 0;
  const feed: HubFeedItem[] = [];
  const projects = attrs.projects_1s?.data ?? [];

  for (const project of projects) {
    const pa = project.attributes ?? {};
    const projectId = String(project.id);
    const projectName = pa.projectName ?? '';

    // Register one vote-awaiting item: bump the KPIs and add a feed candidate.
    // `silenceCounts` false: this kind cannot mature on silence right now, even
    // with time left on the clock (a maap its responsible member has not signed).
    const noteVote = (
      type: string,
      item: any,
      title: string,
      silenceCounts: boolean = true,
      groupId: string | null = null
    ) => {
      votes++;
      const clock = item.attributes?.timegrama?.data?.attributes;
      const deadline = clock?.date ?? null;
      const closed = clock?.done === true;
      const clockRuns = silenceCounts && clockStillRuns(deadline, now, closed);
      const isU = !closed && isUrgent(deadline, now);
      if (isU) urgent++;
      feed.push({
        id: String(item.id),
        type,
        title,
        projectId,
        projectName,
        urgent: isU,
        deadline,
        clockRuns,
        clockStalled: clockStalled(deadline, now, closed, silenceCounts),
        groupId,
        createdAt: item.attributes?.createdAt ?? null
      });
    };

    // pendms – ordered (negopendmissions count matters for orderon)
    for (const pend of pa.pendms?.data ?? []) {
      const a = pend.attributes;
      const negoCount = a.negopendmissions?.data?.length ?? 0;
      if (needsOrderedVote(a.users ?? [], negoCount, uid)) {
        noteVote('pends', pend, a.name ?? '');
      }
    }

    // finiapruvals – simple (no order)
    for (const fin of pa.finiapruvals?.data ?? []) {
      const a = fin.attributes;
      if (needsSimpleVote(a.vots ?? [], uid)) {
        noteVote('fiapp', fin, a.missname ?? '');
      }
    }

    // askms – simple (no order)
    for (const askm of pa.askms?.data ?? []) {
      const a = askm.attributes;
      if (needsSimpleVote(a.vots ?? [], uid)) {
        const title =
          a.open_mashaabim?.data?.attributes?.name ??
          a.pmash?.data?.attributes?.name ??
          a.sp?.data?.attributes?.name ??
          '';
        noteVote('askedm', askm, title);
      }
    }

    // maaps – by round (`maapNeedsMe`). A monthly cycle carries its recurring resource,
    // so its cycles lead to the one page that signs them together.
    for (const maap of pa.maaps?.data ?? []) {
      const a = maap.attributes;
      if (maapNeedsMe(a, uid)) {
        const engine = a.mashabetahalich?.data;
        noteVote(
          'wegets',
          maap,
          a.name || (engine?.attributes?.name ?? ''),
          maapSilenceCounts(a),
          engine?.id != null ? String(engine.id) : null
        );
      }
    }

    // decisions – simple (any vote counts); no name field → client shows a type label
    for (const dec of pa.decisions?.data ?? []) {
      if (needsSimpleVote(dec.attributes.vots ?? [], uid)) {
        noteVote('hachla', dec, '');
      }
    }

    // tosplits – ordered
    for (const ts of pa.tosplits?.data ?? []) {
      if (needsOrderedVote(ts.attributes.vots ?? [], 0, uid)) {
        noteVote('haluk', ts, ts.attributes.name ?? '');
      }
    }

    // sheirutpends – ordered, relational votes (Vote entity)
    for (const sp of pa.sheirutpends?.data ?? []) {
      const a = sp.attributes;
      const normalizedVots = (a.votes?.data ?? []).map((v: any) => ({
        order: v.attributes?.order,
        what: v.attributes?.what,
        users_permissions_user: v.attributes?.users_permissions_user
      }));
      if (needsOrderedVote(normalizedVots, 0, uid)) {
        noteVote('sheirutp', sp, a.sheirut?.data?.attributes?.name ?? '');
      }
    }
  }

  feed.sort(compareFeedItems);

  // Active purchases (user as buyer – sheiruts directly on user)
  const purchases = runningDeals(attrs.sheiruts?.data);
  const activePurchases = purchases.length;

  // Active sales (user as seller – sheiruts via projects_1s)
  const sales = projects.flatMap((project: any) =>
    runningDeals(project.attributes?.sheiruts?.data).map((s) => ({ s, rikma: project.attributes?.projectName ?? '' }))
  );
  const activeSales = sales.length;

  // Her own rikma can sell to her: one deal, listed once.
  const bought = new Set(purchases.map((s) => String(s.id)));
  const trade = pickTrade(
    [
      ...purchases.map((s) => dealItem(s, 'buy', s.attributes.project?.data?.attributes?.projectName ?? '', uid)),
      ...sales.filter(({ s }) => !bought.has(String(s.id))).map(({ s, rikma }) => dealItem(s, 'sale', rikma, uid))
    ],
    MAX_HOME_ROWS
  );

  // suggestions proxy: active missions the user is working in
  const suggestions = attrs.mesimabetahaliches?.data?.length ?? 0;

  return {
    kpi: { votes, urgent, suggestions, activePurchases, activeSales },
    topFive: feed.slice(0, 5),
    trade,
    rikmas: nearestRikmas(projects, feed),
    username: attrs.username ?? '',
    profilePic: attrs.profilePic?.data?.attributes?.url,
    projectIds: projects.map((p: any) => String(p.id)),
    feed
  };
}
