import type { DealStatus } from '$lib/types';

/** What tells where a running deal stands. Two readers of one deal may get two answers. */
export interface DealFlags {
  moneyTransfered?: boolean | null;
  productExepted?: boolean | null;
  iGotIt?: boolean | null;
  iTransferMoney?: boolean | null;
  /** The votes that it was delivered. */
  weFinnish?: any[] | null;
  /** The reader. */
  myid?: string | number | null;
}

/** The word on a deal's card, on the deals page and on the home alike. */
export function dealStatus(s: DealFlags, kind: 'sale' | 'purchase'): DealStatus {
  if (s.moneyTransfered && (s.productExepted || s.iGotIt)) return 'done';

  const delivered = Array.isArray(s.weFinnish) ? s.weFinnish : [];
  if (kind === 'purchase') {
    if (!s.iGotIt && delivered.length > 0) return 'approval';
    if (s.iTransferMoney && !s.moneyTransfered) return 'pending';
  } else if (!delivered.some((v) => String(v?.users_permissions_user?.data?.id) === String(s.myid))) {
    return 'approval';
  }

  return s.iGotIt || s.iTransferMoney ? 'active' : 'pending';
}
