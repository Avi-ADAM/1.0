/**
 * Whether `uid` is a customer of a deal, from qid 65: whoever sent the request it came
 * from, or anyone on its list of customers (several pay for one deal,
 * docs/inprogress/PLAN_GROUP_BUYERS.md). The list is compared here and not filtered in the
 * query: a filter the backend dropped would make everyone a customer.
 */
export function isSheirutCustomer(res: any, uid: string): boolean {
  const data = res?.data ?? res;
  const customers: any[] = data?.sheirut?.data?.attributes?.users_permissions_users?.data ?? [];
  return !!data?.sheirutpends?.data?.length || customers.some((u) => String(u?.id) === String(uid));
}
