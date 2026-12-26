import { vocabFor } from '$lib/server/translation/vocabMap.js';
import { sendToSer } from '$lib/send/sendToSer.js';
import { backendUnavailable, hasNoAnswer } from '$lib/server/sendReply.js';
import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { rtKey } from '$lib/realtime/scopes';
import { serverTranslator } from '$lib/server/notices/translate';
import { guestMayOpenWish } from '$lib/server/wish/guestView';
import { payerCounts } from '$lib/server/wish/payerShares';
import { planMark, rowKey } from '$lib/wishPlan/link';

function shortCode(id: string | number): string {
  const s = String(id).padStart(6, '0');
  return `R-${s.slice(-6)}`;
}

type Tr = ReturnType<typeof serverTranslator>;

function nameOf(user: any, tr: Tr): string {
  if (!user) return tr('common.someone');
  const a = user.attributes || user;
  return a.username || tr('common.someone');
}

function initials(name: string, tr: Tr): string {
  const parts = String(name || '').trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).slice(0, 2) || tr('common.someoneInitials');
}

export const load: PageServerLoad = async ({ params, locals, fetch, depends, url }) => {
  // Runs again when an action says this wish or its proposals changed.
  depends(rtKey(`wish:${params.id}`));
  const uid = (locals as any)?.uid ?? null;
  const tr = serverTranslator((locals as any)?.lang);

  // A member reads with their own session; a guest has none, so what they may
  // see is asked first and only then read, with the service token. Anything else
  // — members only, private, a draft, no such wish — gets one and the same
  // answer: sign in, and come back here.
  const guest = !(locals as any)?.tok;
  const guestOpen = guestMayOpenWish(params.id, fetch);
  if (guest && !(await guestOpen)) redirect(302, `/login?from=${url.pathname}`);

  let wish: any = null;
  let proposalsCount = 0;
  let myProposals: any[] = [];
  let loadOk = false;

  try {
    const res: any = await sendToSer(
      { id: params.id },
      '105queryRatsonWithProposals',
      0,
      0,
      guest,
      fetch
    );

    // No `data` at all means we could not ask — not that there is no such wish.
    if (hasNoAnswer(res)) backendUnavailable();

    const node = res?.data?.ratson?.data;
    if (!node) {
      throw error(404, tr('common.wishNotFound'));
    }

    const a = node.attributes || {};

    // A draft is not a wish yet: only its owner sees it, in the concierge.
    if (a.status_ratson === 'draft') {
      const owners = a.users_permissions_users?.data ?? [];
      if (owners.some((o: any) => String(o.id) === String(uid))) {
        throw redirect(302, `/concierge/${params.id}`);
      }
      throw error(404, tr('common.wishNotFound'));
    }

    // Public access guard — `personal` means private.
    if (a.access_mode === 'personal') {
      // If the owner is viewing their own private wish via the /wish URL, redirect them
      // to their management page rather than blocking.
      const owners = a.users_permissions_users?.data ?? [];
      const isOwnerHere = owners.some((o: any) => String(o.id) === String(uid));
      if (isOwnerHere) {
        throw redirect(302, `/concierge/${params.id}`);
      }
      // Private means "not public", not "not for the people working on it": a
      // supplier who offered on it, was invited to it, or holds a part of it sees
      // it (QA C-23). Everyone else is refused.
      const isParty =
        !!uid &&
        (res?.data?.ratsonProposals?.data ?? []).some((p: any) =>
          (p.attributes?.proposer_users?.data ?? []).some((u: any) => String(u.id) === String(uid))
        );
      if (!isParty) throw error(403, tr('common.wishNotPublic'));
    }

    const owners = a.users_permissions_users?.data ?? [];
    const ownerName = nameOf(owners[0], tr);

    // Owner always manages from the concierge view.
    const isOwner = owners.some((o: any) => String(o.id) === String(uid));
    if (isOwner) {
      throw redirect(302, `/concierge/${params.id}`);
    }

    // Rows someone from its plan already does, or that only hold a place: shown as such,
    // never by whom, and nobody is asked to offer on them.
    const mark = planMark(a.ai_meta);
    // Several people join a payment only from a plan, so a wish without one is not asked about.
    const payers = mark ? (await payerCounts([String(node.id)], fetch)).get(String(node.id)) : undefined;
    const standing = (kind: 'mission' | 'resource', i: number) => ({
      taken: !!mark?.taken.includes(rowKey(kind, i)),
      off: !!mark?.off.includes(rowKey(kind, i))
    });

    wish = {
      id: node.id,
      code: shortCode(node.id),
      name: a.name || tr('common.untitled'),
      longDes: a.longDes || a.desc || '',
      status: a.status_ratson || (a.fulfilled ? 'fulfilled' : 'open'),
      fulfilled: !!a.fulfilled,
      startDate: a.startDate ?? null,
      finnishDate: a.finnishDate ?? null,
      totalBounti: typeof a.totalbounti === 'number' ? a.totalbounti : null,
      accessMode: a.access_mode ?? 'public',
      // Who else can open this page — said at the bottom of it.
      audience: a.access_mode === 'personal' ? 'private' : (await guestOpen) ? 'everyone' : 'members',
      createdAt: a.createdAt ?? null,
      locationHint: a.location_hint ?? null,
      ownerName,
      ownerAvatar: initials(ownerName, tr),
      payers: payers ?? 1,
      values: (a.vallues?.data ?? []).map((v: any) => v.attributes?.valueName).filter(Boolean),
      categories: (a.categories?.data ?? []).map((c: any) => c.attributes?.name).filter(Boolean),
      extractedMissions: (a.extracted_missions ?? []).map((e: any, i: number) => ({
        ...standing('mission', i),
        id: e.id,
        name: e.name,
        hoursEst: e.hoursEst ?? null,
        importance: e.importance || 'nice',
      })),
      extractedResources: (a.extracted_resources ?? []).map((e: any, i: number) => ({
        ...standing('resource', i),
        id: e.id,
        name: e.name,
        quantityEst: e.quantityEst ?? null,
        importance: e.importance || 'nice',
      })),
    };

    const allProposals = res?.data?.ratsonProposals?.data ?? [];
    proposalsCount = allProposals.length;

    // Proposals where the current (logged-in) user is listed as proposer.
    if (uid) {
      myProposals = allProposals
        .filter((p: any) =>
          (p.attributes?.proposer_users?.data ?? []).some(
            (u: any) => String(u.id) === String(uid)
          )
        )
        .map((p: any) => {
          const pa = p.attributes || {};
          return {
            id: String(p.id),
            kind: pa.kind || 'custom_offer',
            status: pa.status_proposal || 'suggested',
            totalPrice: typeof pa.total_price === 'number' ? pa.total_price : null,
            coveredMissions: (pa.covered_missions ?? []).map((c: any) => ({
              id: String(c.id ?? ''),
              extractedMissionIdx: String(c.extracted_mission_idx ?? ''),
              hours: c.hours ?? null,
              price: c.price ?? null
            })),
            coveredResources: (pa.covered_resources ?? []).map((c: any) => ({
              id: String(c.id ?? ''),
              extractedResourceIdx: String(c.extracted_resource_idx ?? ''),
              quantity: c.quantity ?? null,
              price: c.price ?? null
            }))
          };
        });
    }

    loadOk = true;
  } catch (e: any) {
    if (e?.status) throw e;
    console.error('[wish/:id] 105queryRatsonWithProposals failed', e);
    // Never the demo wish in place of the one the link names.
    backendUnavailable();
  }

  // The values it was asked for with, in the reader's language, for the first render.
  const vocab = await vocabFor({ names: wish?.values ?? [] }, (locals as any)?.lang, fetch);
  return { wish, vocab, proposalsCount, myProposals, uid, isLoggedIn: !!uid, loadOk };
};
