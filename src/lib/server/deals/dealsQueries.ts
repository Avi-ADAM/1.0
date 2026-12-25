import { rikmaCurrency } from '$lib/money/resolve.js';
import type { SaleData } from '$lib/stores/levStores';
import { mapSaleData } from '$lib/utils/levDataExtractors';
import { stripHtml } from '$lib/utils/stripHtml';
import { sendViaProxy } from '$lib/server/sendViaProxy.js';
import { payerCounts } from '$lib/server/wish/payerShares.js';
import { negotiationView, type NegotiationView } from '$lib/server/wish/negotiationView.js';
import { normalizeRestime } from '$lib/wish/restime.js';
import { readWishPricing, type WishPricing } from '$lib/server/wish/pricingTrack';
import { pricingTracksEnabled } from '$lib/sheirut/pricingTracksFlag';
import type { PricingTrack } from '$lib/sheirut/pricingTrack';
import { nameFieldsOf } from '$lib/translation/displayName.js';

export interface PendingRequestData {
  id: string;
  productName: string;
  productId?: string;
  productKindOf?: string;
  productPic?: string;
  projectId: string;
  projectName: string;
  currency?: string | null;
  price: number;
  /** No price yet — priced by quote; the seller names it on the request. */
  openPrice?: boolean;
  quant: number;
  total: number;
  startDate?: string;
  finnishDate?: string;
  requesterId?: string;
  requesterName?: string;
  requesterPic?: string;
  createdAt?: string;
  /** Set when the Sheirutpend was opened from a Ratson (wish) — PLAN_CONCIERGE §5.1. */
  sourceRatsonId?: string;
  sourceRatsonName?: string;
  sourceProposalId?: string;
  sourceProposalKind?: string;
}

/**
 * A wish (Ratson) in which the current user was personally invited to provide a
 * task or resource — `requestSuggestion` Track B (PLAN_CONCIERGE §5). The wisher
 * picked this member directly, so the proposal carries them in `proposer_users`
 * rather than opening a Sheirutpend (which is what Track A / product requests do).
 */
export interface IncomingWishInvitation {
  proposalId: string;
  status: string;
  /** 'existing_project' | 'partial' — roughly person vs. resource invitation. */
  kind: string;
  createdAt?: string;
  ratsonId: string;
  ratsonName: string;
  ratsonDesc: string;
  ratsonStatus: string;
  startDate?: string;
  finnishDate?: string;
  totalBounti?: number | null;
  wishCurrency?: string | null;
  proposalCurrency?: string | null;
  wisherName: string;
  wisherPic?: string;
  /** Main wish forum — where the conversation with the wisher happens. */
  chatForumId?: string;
  /** The authored slot the provider would fill (from the proposal's covered_*). */
  slotHours?: number | null;
  slotPrice?: number | null;
  /** The terms negotiation, from the provider's side: whose move it is, and what was said (C-9). */
  negotiation?: NegotiationView | null;
  /**
   * How the money works on this proposal: its own track, or the wish's (PLAN_DEAL_PRICING_TRACKS
   * P2). Null when nobody chose, or while the switch is off.
   */
  pricingTrack?: PricingTrack | null;
  /**
   * A request for help (PLAN_DEAL_PRICING_TRACKS §5): on a wish she put on a fixed price,
   * what she can pay for all of it, when it is below this part alone. Part of the work is a
   * gift then, and only the provider's own yes gives it. Null otherwise.
   */
  helpAmount?: number | null;
  /** How many people pay for it together; each owes only their own part. Absent when one does. */
  payers?: number;
  values: string[];
  categories: string[];
}

function mapWishInvitation(
  node: any,
  viewerId?: string,
  restime?: string,
  pricing?: WishPricing | null
): IncomingWishInvitation | null {
  const pa = node?.attributes ?? {};
  const ratNode = pa.ratson?.data;
  if (!ratNode) return null;
  const ra = ratNode.attributes ?? {};
  const wisher = ra.users_permissions_users?.data?.[0];
  // A wish with nobody behind it yet is a direct offer still in its provider's hands
  // (PLAN_DIRECT_OFFER): their own signed parts, not an invitation to anyone.
  if (!wisher) return null;
  const slotM = (pa.covered_missions ?? [])[0];
  const slotR = (pa.covered_resources ?? [])[0];
  const slotPrice = typeof slotM?.price === 'number' ? slotM.price : typeof slotR?.price === 'number' ? slotR.price : null;
  const helpAmount =
    pricing?.wish === 'fixed' && ra.bounti === true && typeof ra.totalbounti === 'number' && slotPrice != null && ra.totalbounti < slotPrice
      ? ra.totalbounti
      : null;

  return {
    proposalId: String(node.id),
    status: pa.status_proposal || 'suggested',
    kind: pa.kind || 'partial',
    createdAt: pa.createdAt || undefined,
    ratsonId: String(ratNode.id),
    ratsonName: ra.name || '',
    ratsonDesc: stripHtml(ra.longDes || ra.desc || ''),
    ratsonStatus: ra.status_ratson || 'open',
    startDate: ra.startDate || undefined,
    finnishDate: ra.finnishDate || undefined,
    wishCurrency: ra.entryCurrency ?? null,
    proposalCurrency: pa.entryCurrency ?? (pa.project?.data ? rikmaCurrency(pa.project.data) : ra.entryCurrency ?? null),
    totalBounti: typeof ra.totalbounti === 'number' ? ra.totalbounti : null,
    wisherName: wisher?.attributes?.username || '',
    wisherPic: wisher?.attributes?.profilePic?.data?.attributes?.url || undefined,
    chatForumId: ra.chat_forum?.data?.id ? String(ra.chat_forum.data.id) : undefined,
    negotiation: negotiationView(
      pa,
      {
        wisherIds: (ra.users_permissions_users?.data ?? []).map((u: any) => String(u.id)),
        // the list is filtered to proposals the viewer is a proposer of
        proposerIds: viewerId ? [String(viewerId)] : []
      },
      'provider',
      restime,
      ra.terms_digest ?? null
    ),
    pricingTrack: pricing ? (pricing.proposals[String(node.id)]?.track ?? pricing.wish) : null,
    slotHours: typeof slotM?.hours === 'number' ? slotM.hours : null,
    slotPrice,
    helpAmount,
    values: (ra.vallues?.data ?? []).map((v: any) => v.attributes?.valueName).filter(Boolean),
    categories: (ra.categories?.data ?? []).map((c: any) => c.attributes?.name).filter(Boolean)
  };
}

function mapSheirutpend(node: any, projectId?: string, projectName?: string, currency?: string | null): PendingRequestData {
  const attrs = node?.attributes ?? {};
  const matanot = attrs.matanots?.data?.[0];
  const mAttrs = matanot?.attributes ?? {};
  const proj = attrs.project?.data;
  const user = attrs.users_permissions_user?.data;
  const rp = attrs.ratson_proposal?.data;
  const rpRatson = rp?.attributes?.ratson?.data;
  // Maagad-origin deals (PLAN_SHARED_PURCHASE §7.2) have no matanot — fall back
  // to the offer's title so the deal isn't nameless in /deals.
  const maagadOffer = attrs.maagad_offer?.data;

  return {
    id: String(node.id),
    productName: mAttrs.name || maagadOffer?.attributes?.title || '',
    productId: matanot?.id ? String(matanot.id) : undefined,
    productKindOf: mAttrs.kindOf || undefined,
    productPic: mAttrs.pic?.data?.attributes?.url || undefined,
    projectId: proj?.id ? String(proj.id) : (projectId ?? ''),
    currency: proj?.attributes?.currencyCode ?? currency ?? null,
    projectName: proj?.attributes?.projectName || projectName || '',
    price: Number(attrs.price) || 0,
    openPrice: attrs.price === null && !attrs.sheirut?.data,
    quant: Number(attrs.quant) || 0,
    total: Number(attrs.total) || 0,
    startDate: attrs.startDate || undefined,
    finnishDate: attrs.finnishDate || undefined,
    requesterId: user?.id ? String(user.id) : undefined,
    requesterName: user?.attributes?.username || undefined,
    requesterPic: user?.attributes?.profilePic?.data?.attributes?.url || undefined,
    createdAt: attrs.createdAt || undefined,
    sourceRatsonId: rpRatson?.id ? String(rpRatson.id) : undefined,
    sourceRatsonName: rpRatson?.attributes?.name || undefined,
    sourceProposalId: rp?.id ? String(rp.id) : undefined,
    sourceProposalKind: rp?.attributes?.kind || undefined
  };
}

/**
 * Every read here goes through the vetted /api/send proxy — the session comes
 * from the cookie the proxy already holds, so these functions never handle a
 * JWT and never address Strapi. See docs/done/PLAN_PROXY_SECURITY.md §11.
 */
async function gql<T = any>(
  fetchFn: typeof fetch,
  queId: string,
  variables: Record<string, unknown>
): Promise<T> {
  return (await sendViaProxy(fetchFn as any, queId, variables)) as T;
}

function isActiveSheirut(attrs: any): boolean {
  if (!attrs) return false;
  if (attrs.archived) return false;
  if (!attrs.isApruved) return false;
  if (attrs.moneyTransfered && attrs.productExepted) return false;
  return true;
}

/** A weave (project) the user belongs to — host options for a wish contribution. */
export interface UserWeave {
  id: string;
  name: string;
  src?: string;
  memberCount: number;
  restime?: string;
  memberIds: string[];
}

export async function fetchUserWeaves(
  fetchFn: typeof fetch,
  userId: string
): Promise<UserWeave[]> {
  try {
    const data = await gql(fetchFn, '141listMyWeavesDetailed', { uid: userId });
    const nodes = data?.usersPermissionsUser?.data?.attributes?.projects_1s?.data ?? [];
    return nodes.map((p: any) => {
      const a = p.attributes ?? {};
      const members = a.user_1s?.data ?? [];
      return {
        id: String(p.id),
        name: a.projectName || '',
        src: a.profilePic?.data?.attributes?.url || undefined,
        memberCount: members.length,
        restime: a.restime || undefined,
        memberIds: members.map((m: any) => String(m.id))
      };
    });
  } catch (e) {
    console.error('[deals] fetchUserWeaves failed (non-fatal):', e);
    return [];
  }
}

export interface DealsForUserResult {
  purchases: SaleData[];
  sales: SaleData[];
  pendingBuy: PendingRequestData[];
  pendingSell: PendingRequestData[];
  incomingWishes: IncomingWishInvitation[];
  weaves: UserWeave[];
  userId: string;
  username: string;
  profilePic?: string;
}

/**
 * Wish invitations addressed to me — `requestSuggestion` Track B. Best-effort:
 * a failure here (e.g. ratson-proposal not yet deployed) returns an empty list
 * rather than breaking the whole deals page.
 */
export async function fetchWishInvitationsForUser(
  fetchFn: typeof fetch,
  userId: string
): Promise<IncomingWishInvitation[]> {
  try {
    const data = await gql(fetchFn, '111listMyWishInvitations', { uid: userId, limit: 60 });
    const nodes = data?.ratsonProposals?.data ?? [];

    // The pace of each wish the viewer was invited to (48 h unless its owner chose otherwise).
    // One small read per wish, each allowed to fail: the field exists only once 1.0b is deployed.
    const wishIds: string[] = [
      ...new Set<string>(
        nodes.map((n: any) => n?.attributes?.ratson?.data?.id).filter(Boolean).map(String)
      )
    ];
    const paces = new Map<string, string>();
    // And how the money works on each — only while the switch is on (pricingTracksFlag).
    const pricings = new Map<string, WishPricing | null>();
    const tracks = pricingTracksEnabled();
    const counted = payerCounts(wishIds, fetchFn);
    await Promise.all(
      wishIds.map(async (id) => {
        try {
          const r = await gql(fetchFn, '388getRatsonRestime', { id });
          paces.set(id, normalizeRestime(r?.ratson?.data?.attributes?.restime));
        } catch {
          /* the default */
        }
        if (tracks) {
          pricings.set(id, await readWishPricing({ execute: (qid, vars) => gql(fetchFn, qid, vars).then((data) => ({ data })) }, {}, id));
        }
      })
    );

    const payers = await counted;
    return nodes
      .map((n: any) => {
        const rid = String(n?.attributes?.ratson?.data?.id);
        const wish = mapWishInvitation(n, userId, paces.get(rid), pricings.get(rid));
        return wish && payers.has(rid) ? { ...wish, payers: payers.get(rid) } : wish;
      })
      .filter((x: IncomingWishInvitation | null): x is IncomingWishInvitation => x !== null);
  } catch (e) {
    console.error('[deals] fetchWishInvitationsForUser failed (non-fatal):', e);
    return [];
  }
}

/** A deal as the bell needs it: which one, what it is, and which side the user is on. */
export interface ActiveDealRef {
  sheirutId: string;
  name: string;
  side: 'buy' | 'sale';
  createdAt: string | null;
}

/**
 * The user's active deals, both sides — the same `123dealsForUser` read and the same
 * "active" rule as `fetchDealsForUser`, without its wish-invitation and rikma reads.
 * For the deals bell (docs/inprogress/PLAN_SMART_NOTICES.md).
 */
export async function fetchActiveDealRefs(
  fetchFn: typeof fetch,
  userId: string,
  /** `service`: an external MCP key — the `$uid` twin on the service token (qid 431). */
  door: 'session' | 'service' = 'session'
): Promise<ActiveDealRef[]> {
  const data =
    door === 'service'
      ? await sendViaProxy(fetchFn as any, '431dealsForUserFor', { uid: userId }, { isSer: true })
      : await gql(fetchFn, '123dealsForUser', { idL: userId });
  const userData = data?.usersPermissionsUser?.data;
  const out: ActiveDealRef[] = [];
  const add = (sheirut: any, side: 'buy' | 'sale') => {
    const a = sheirut?.attributes;
    if (!sheirut?.id || !isActiveSheirut(a)) return;
    out.push({
      sheirutId: String(sheirut.id),
      name: a?.matanot?.data?.attributes?.name ?? a?.name ?? '',
      side,
      createdAt: a?.createdAt ?? null
    });
  };
  for (const s of userData?.attributes?.sheiruts?.data ?? []) add(s, 'buy');
  for (const project of userData?.attributes?.projects_1s?.data ?? []) {
    for (const s of project?.attributes?.sheiruts?.data ?? []) add(s, 'sale');
  }
  return out;
}

export async function fetchDealsForUser(
  fetchFn: typeof fetch,
  userId: string
): Promise<DealsForUserResult> {
  // Fetch the user's deal data, their personal wish invitations, and their
  // weaves (host options for contributing) together.
  const [data, incomingWishes, weaves] = await Promise.all([
    gql(fetchFn, '123dealsForUser', { idL: userId }),
    fetchWishInvitationsForUser(fetchFn, userId),
    fetchUserWeaves(fetchFn, userId)
  ]);
  const userData = data?.usersPermissionsUser?.data;
  if (!userData) {
    return {
      purchases: [],
      sales: [],
      pendingBuy: [],
      pendingSell: [],
      incomingWishes,
      weaves,
      userId,
      username: ''
    };
  }

  const purchases: SaleData[] = [];
  for (const sheirut of userData.attributes?.sheiruts?.data ?? []) {
    if (!isActiveSheirut(sheirut?.attributes)) continue;
    const projectId = sheirut?.attributes?.project?.data?.id || '';
    purchases.push(mapSaleData(sheirut, projectId, userData, 'buy'));
  }

  const pendingBuy: PendingRequestData[] = [];
  for (const sp of userData.attributes?.sheirutpends?.data ?? []) {
    pendingBuy.push(mapSheirutpend(sp));
  }

  const sales: SaleData[] = [];
  const pendingSell: PendingRequestData[] = [];
  for (const project of userData.attributes?.projects_1s?.data ?? []) {
    for (const sheirut of project?.attributes?.sheiruts?.data ?? []) {
      if (!isActiveSheirut(sheirut?.attributes)) continue;
      sales.push(mapSaleData(sheirut, project.id, userData, 'sale'));
    }
    for (const sp of project?.attributes?.sheirutpends?.data ?? []) {
      pendingSell.push(mapSheirutpend(sp, project.id, project?.attributes?.projectName, project?.attributes?.currencyCode));
    }
  }

  return {
    purchases,
    sales,
    pendingBuy,
    pendingSell,
    incomingWishes,
    weaves,
    userId,
    ...nameFieldsOf(userData.attributes), username: userData.attributes?.username || '',
    profilePic: userData.attributes?.profilePic?.data?.attributes?.url || ''
  };
}

export interface SingleDealResult {
  sale: SaleData | null;
  kind: 'sale' | 'purchase' | null;
}

export async function fetchSingleDeal(
  fetchFn: typeof fetch,
  userId: string,
  sheirutId: string,
  username?: string
): Promise<SingleDealResult> {
  const data = await gql(fetchFn, '124sheirutForDeal', { id: sheirutId });
  const sheirut = data?.sheirut?.data;
  if (!sheirut) return { sale: null, kind: null };

  const attrs = sheirut.attributes;
  const projectId = attrs?.project?.data?.id || '';
  const projectMembers: any[] = attrs?.project?.data?.attributes?.user_1s?.data ?? [];
  const customers: any[] = attrs?.users_permissions_users?.data ?? [];

  const isCustomer = customers.some((u: any) => String(u.id) === String(userId));
  const isProjectMember = projectMembers.some((u: any) => String(u.id) === String(userId));

  let kind: 'sale' | 'purchase' | null = null;
  if (isCustomer) kind = 'purchase';
  else if (isProjectMember) kind = 'sale';
  else return { sale: null, kind: null };

  const userData = { id: userId, attributes: { username: username || '' } };
  const sale = mapSaleData(sheirut, projectId, userData, kind === 'purchase' ? 'buy' : 'sale');

  return { sale, kind };
}
