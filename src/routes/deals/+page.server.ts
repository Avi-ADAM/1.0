import { redirect, error } from '@sveltejs/kit';
import { fetchDealsForUser } from '$lib/server/deals/dealsQueries';
import { sendViaProxy } from '$lib/server/sendViaProxy.js';
import type { PageServerLoad } from './$types';
import { rtKey } from '$lib/realtime/scopes.js';

export const load: PageServerLoad = async ({ locals, fetch, depends }) => {
  depends(rtKey('deal:*'));
  const tok = (locals as any).tok as string | undefined;
  const uid = (locals as any).uid as string | undefined;

  if (!tok || !uid) {
    throw redirect(302, '/login?from=deals');
  }

  // PLAN_RECURRING_SALES: my open monthly cycles as the paying customer of a
  // standing order — each asks "how much did you transfer this month?".
  const readCycles = async (): Promise<any[]> => {
    const data = await sendViaProxy(fetch, 'dealsCustomerPendingCycles', { uid: String(uid) });
    return (data?.sales?.data ?? []).map((s: any) => {
      const at = s.attributes ?? {};
      return {
        id: s.id,
        cycleStart: at.cycleStart,
        cycleEnd: at.cycleEnd,
        note: at.note ?? '',
        customerAmount: at.customerAmount ?? null,
        customerReportedAt: at.customerReportedAt ?? null,
        sellerName: at.users_permissions_user?.data?.attributes?.username ?? '',
        productName: at.matanot?.data?.attributes?.name ?? '',
        currency: at.project?.data?.attributes?.currencyCode ?? null,
        projectName: at.project?.data?.attributes?.projectName ?? '',
        expectedAmount: at.recurringSource?.data?.attributes?.in ?? null
      };
    });
  };

  try {
    const [customerCycles, result] = await Promise.all([
      readCycles().catch((e) => {
        console.error('[deals/+page.server] Failed to load customer cycles:', e);
        return [];
      }),
      fetchDealsForUser(fetch, String(uid))
    ]);
    return {
      purchases: result.purchases,
      sales: result.sales,
      pendingBuy: result.pendingBuy,
      pendingSell: result.pendingSell,
      incomingWishes: result.incomingWishes,
      weaves: result.weaves,
      customerCycles,
      user: {
        username: result.username,
        profilePic: result.profilePic
      }
    };
  } catch (e: any) {
    console.error('[deals/+page.server] Failed to load deals:', e);
    throw error(500, e?.message || 'Failed to load deals');
  }
};
