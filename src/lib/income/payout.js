import { matbeaCode, rikmaCurrency } from '$lib/money/resolve.js';

/**
 * Flatten one Strapi haluka node (qid 307) into the shape buildIncomeSeries expects.
 * @param {any} node
 */
export function toPayout(node) {
  const a = node?.attributes ?? {};
  return {
    id: String(node?.id ?? ''),
    amount: a.amount,
    confirmed: a.confirmed,
    ushar: a.ushar,
    createdAt: a.createdAt,
    isSiteShare: a.isSiteShare,
    receiveProjectId: a.recive_project?.data?.id ? String(a.recive_project.data.id) : null,
    projectId: a.project?.data?.id ? String(a.project.data.id) : null,
    projectName: a.project?.data?.attributes?.projectName ?? null,
    // An ISO code (PLAN_MULTI_CURRENCY D-C1). A haluka's amount is in its
    // rikma's currency; the legacy `matbea` relation only ever said "shekel".
    currency: a.project?.data?.attributes?.currencyCode
      ? rikmaCurrency(a.project.data.attributes)
      : (matbeaCode(a.matbea) ?? rikmaCurrency(null)),
    currencyName: null
  };
}
