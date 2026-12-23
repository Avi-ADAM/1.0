/**
 * The resources and stipend payments of a rikma that its clock closed: a month or a
 * stock receipt whose restime ran out (timegrama/maap), money sent that nobody
 * answered about (timegrama/stipendPayment). The site holds no member's key, so the
 * first member's device that syncs signs the silence (planSilentValueSigns).
 *
 * A one-off resource is not here: it has no clock, only everyone's yes closes it.
 */

import type { SilentValueRow } from '$lib/consent/specs/valueTerms';
import { allSigned, standingOrder } from '$lib/finiapruval/rounds';

const PAGE = 50;

type Row = { id?: unknown; attributes?: Record<string, any> };
const rowsOf = (body: unknown): Row[] => {
  const data = (body as { data?: unknown })?.data;
  return Array.isArray(data) ? data.filter((r) => r?.id != null && r.attributes) : [];
};
const ms = (x: unknown): number | null => {
  const t = typeof x === 'string' ? Date.parse(x) : NaN;
  return Number.isFinite(t) ? t : null;
};

export const silentResourcesQuery = (projectId: string): string =>
  `/api/maaps?${[
    `filters[project][id][$eq]=${projectId}`,
    'filters[archived][$eq]=true',
    'filters[mashabetahalich][id][$notNull]=true',
    'filters[rikmash][id][$notNull]=true', // settled: a withdrawn one is archived too
    'fields[0]=updatedAt',
    'populate[timegrama][fields][0]=date',
    'populate[vots][populate][users_permissions_user][fields][0]=username',
    'sort[0]=updatedAt:desc',
    `pagination[pageSize]=${PAGE}`
  ].join('&')}`;

export const silentStipendsQuery = (projectId: string): string =>
  `/api/stipend-payments?${[
    `filters[project][id][$eq]=${projectId}`,
    'filters[status][$eq]=confirmed',
    'filters[confirmedBy][$eq]=silence',
    'fields[0]=confirmedAt',
    'populate[timegrama][fields][0]=date',
    'sort[0]=confirmedAt:desc',
    `pagination[pageSize]=${PAGE}`
  ].join('&')}`;

export function silentValueRows(resources: unknown, stipends: unknown, members: string[]): SilentValueRow[] {
  const out: SilentValueRow[] = [];
  for (const row of rowsOf(resources)) {
    const a = row.attributes!;
    const vots = Array.isArray(a.vots) ? a.vots : [];
    const expectedEnd = ms(a.timegrama?.data?.attributes?.date);
    // Closed before its time, or by everyone: that was a vote, not silence.
    if (expectedEnd === null || (ms(a.updatedAt) ?? 0) < expectedEnd || allSigned(vots, members)) continue;
    out.push({ subjectType: 'maap', subjectId: String(row.id), order: standingOrder(vots), expectedEnd });
  }
  for (const row of rowsOf(stipends)) {
    const expectedEnd = ms(row.attributes!.timegrama?.data?.attributes?.date) ?? ms(row.attributes!.confirmedAt);
    if (expectedEnd !== null) out.push({ subjectType: 'stipend-payment', subjectId: String(row.id), order: 0, expectedEnd });
  }
  return out;
}
