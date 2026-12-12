import type { Notice } from './types';

/**
 * Most pressing first: urgent, then the nearest deadline, then whatever has
 * waited longest — the hub feed's order (`compareFeedItems`), on notices.
 */
export function compareNotices(a: Notice, b: Notice): number {
  if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
  const ad = a.deadline ? Date.parse(a.deadline) : Infinity;
  const bd = b.deadline ? Date.parse(b.deadline) : Infinity;
  if (ad !== bd) return (Number.isFinite(ad) ? ad : Infinity) - (Number.isFinite(bd) ? bd : Infinity) || 0;
  const aa = a.at ? Date.parse(a.at) : Infinity;
  const ba = b.at ? Date.parse(b.at) : Infinity;
  return (Number.isFinite(aa) ? aa : Infinity) - (Number.isFinite(ba) ? ba : Infinity) || 0;
}
