import { env } from '$env/dynamic/private';
import { sendToSer } from '$lib/send/sendToSer.js';
import { emptyHubSummary, processHubSummary, wishesInMotion, type HubSummary, type HubTradeItem } from '$lib/digest/hubSummary.js';
import type { DigestPayload } from '$lib/digest/compose.js';
import { composeFromReads, startDigestReads } from '$lib/server/digest/collect.js';
import { loadWishNotices } from '$lib/server/concierge/notices';
import { loadDealNotices } from '$lib/server/deal/dealNotices';
import { EMPTY_PREFS, loadNoticePrefs, type NoticePrefs } from '$lib/server/notices/prefs';
import { loadMyShifts, type MyShift } from '$lib/server/shifts/mine';
import { shiftsMode } from '$lib/server/shifts/mode';
import type { Notice } from '$lib/notices';
import type { PageServerLoad } from './$types';
import { rtKey } from '$lib/realtime/scopes';
import { LEV_PATTERNS } from '$lib/realtime/routing';

const HUB_PATTERNS = [...LEV_PATTERNS, 'wish:*'];

// The vote calculation lives in $lib/digest/hubSummary.ts now — the daily
// digest reads the same function (PLAN_DAILY_DIGEST §1.1).
export type { HubFeedItem, HubKpi, HubSummary } from '$lib/digest/hubSummary.js';

/** What the page renders — the summary minus the digest-only fields. */
export type HubPageSummary = Omit<HubSummary, 'feed' | 'projectIds'>;

/**
 * The daily brief as the hub shows it: the same payload the morning digest is
 * composed from, read as the signed-in user. `failed` names the sections
 * whose read failed, so the page can say so instead of showing a zero.
 */
export interface HubBrief {
  payload: DigestPayload;
  failed: string[];
}

/**
 * What waits for the member outside the heart (docs/inprogress/PLAN_SMART_NOTICES.md
 * §6.3): the concierge's proposals, already as notices, plus her notice
 * preferences. The deals' notices stream on their own (`streamed.deals`), and the
 * heart's are built in the browser from the heart's data, which the hub warms
 * anyway. `null` for a list means it could not be read — the page then says
 * nothing about it rather than claiming it is empty.
 */
export interface HubNotices {
  wish: Notice[] | null;
  prefs: NoticePrefs;
}

/**
 * Aggregate demand-map totals for the hub teaser
 * (PLAN_HUB_LEV_DEMAND_SYNC direction 3): how much live demand & supply sits
 * on /demand right now — wishes, pools, threshold offers, rikma missions and
 * resources, products. Counts only, no items — one tap opens the map.
 */
export interface HubDemandSummary {
  wishes: number;
  maagadim: number;
  offers: number;
  missions: number;
  resources: number;
  products: number;
  total: number;
}

function totalOf(result: PromiseSettledResult<any>, key: string): number {
  if (result.status !== 'fulfilled') return 0;
  const n = result.value?.data?.[key]?.meta?.pagination?.total;
  return typeof n === 'number' && Number.isFinite(n) ? n : 0;
}

async function loadDemandSummary(
  fetch: typeof globalThis.fetch,
  svc: boolean
): Promise<HubDemandSummary> {
  // Two settled reads: 280 targets the maagad collections and degrades to
  // zeros on its own when they don't exist yet (same guard as qid 223).
  const [baseRes, maagadRes] = await Promise.allSettled([
    sendToSer({}, '279demandCounts', 0, 0, svc, fetch),
    sendToSer({}, '280maagadDemandCounts', 0, 0, svc, fetch)
  ]);

  const summary = {
    wishes: totalOf(baseRes, 'ratsons'),
    missions: totalOf(baseRes, 'openMissions'),
    resources: totalOf(baseRes, 'openMashaabims'),
    products: totalOf(baseRes, 'matanots'),
    maagadim: totalOf(maagadRes, 'maagads'),
    offers: totalOf(maagadRes, 'maagadOffers')
  };
  const total =
    summary.wishes +
    summary.missions +
    summary.resources +
    summary.products +
    summary.maagadim +
    summary.offers;
  return { ...summary, total };
}

function toPageSummary({ feed: _feed, projectIds: _pids, ...rest }: HubSummary): HubPageSummary {
  return rest;
}

export const load: PageServerLoad = async ({ locals, fetch, depends }) => {
  // The hub summarises the heart page plus the wish/deal bells. A change only
  // reaches the members it concerns, so any one of these is about this user.
  for (const p of HUB_PATTERNS) depends(rtKey(p));
  const uid = locals.uid ?? '';
  const demand: Promise<HubDemandSummary> = loadDemandSummary(fetch, !uid);

  if (!uid) {
    return {
      streamed: {
        summary: Promise.resolve(toPageSummary(emptyHubSummary())),
        demand,
        brief: Promise.resolve(null as HubBrief | null),
        notices: Promise.resolve(null as HubNotices | null),
        wishes: Promise.resolve([] as HubTradeItem[]),
        shift: Promise.resolve(null as MyShift | null),
        deals: Promise.resolve(null as Notice[] | null)
      }
    };
  }

  // One 85 read feeds both the summary and the brief.
  const hubRaw = sendToSer({ idL: uid }, '85levHubSummary', 0, 0, false, fetch);
  const summary: Promise<HubPageSummary> = hubRaw.then((raw: any) =>
    toPageSummary(processHubSummary(raw, uid))
  );

  // The brief sits below the fold, so its three reads wait for the summary's
  // instead of racing it: the hub's own numbers never compete with the brief
  // for a connection to Strapi, and the peak fan-out stays where it was.
  const brief: Promise<HubBrief | null> = hubRaw
    .catch(() => null)
    .then(() => composeFromReads(uid, startDigestReads(uid, { fetch, door: 'session' }, hubRaw)))
    .then((c) => ({ payload: c.payload, failed: Object.keys(c.failed) }));

  // Behind the summary too, for the same reason as the brief: the hub's own
  // numbers come first.
  const prefs: Promise<NoticePrefs> = hubRaw.catch(() => null).then(() => loadNoticePrefs(uid, fetch));
  const notices: Promise<HubNotices | null> = hubRaw
    .catch(() => null)
    .then(() => Promise.all([loadWishNotices(uid, fetch, prefs), prefs]))
    .then(([wish, p]) => ({ wish, prefs: p ?? EMPTY_PREFS }))
    .catch(() => null);

  // Only the home of the two sides lists them (PLAN_TWO_SIDES, stage 4), each one small read.
  // One that fails leaves its rows out: the section's link leads to all of them.
  const sections = env.TWO_SIDES !== 'off';
  const wishes: Promise<HubTradeItem[]> = hubRaw
    .catch(() => null)
    .then(() => (sections ? sendToSer({ idL: uid }, 'myWishesInMotion', 0, 0, false, fetch).then(wishesInMotion) : []))
    .catch(() => []);
  const shift: Promise<MyShift | null> = hubRaw
    .catch(() => null)
    .then(() => (sections && shiftsMode() === 'on' ? loadMyShifts(String(uid), locals.tok || undefined, fetch) : []))
    .then((mine) => mine.find((s) => s.rank === 1 && !s.draft) ?? null)
    .catch(() => null);

  // The deals come last and on their own (PLAN_ONE_HOME stage 1): several reads
  // for each deal, the slowest on the page. Together with the wishes they held
  // back a list that was ready long before them.
  const deals: Promise<Notice[] | null> = Promise.allSettled([hubRaw, demand, brief, notices, wishes, shift])
    .then(() => loadDealNotices(uid, fetch, prefs))
    .catch(() => null);

  return { streamed: { summary, demand, brief, notices, wishes, shift, deals } };
};
