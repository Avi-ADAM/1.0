/** How many reports one person, or one address, may send in an hour. */
import { RateLimiter } from '$lib/server/translation/rateLimit';

const PER_HOUR = 10;
let limiter = new RateLimiter();

export const takeReportSlot = (key: string) => limiter.take(key, PER_HOUR, 60 * 60_000);

/** Tests only. */
export function resetReportLimits(): void {
  limiter = new RateLimiter();
}
