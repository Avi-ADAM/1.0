/** How `/me/calendar` writes hours, money and dates in the reader's language. */

import { intlOf } from '$lib/i18n/locales.js';
import type { CurrencyCode } from '$lib/money/currencies.js';
import { formatMoney } from '$lib/money/format.js';
import { displayHours } from '$lib/timers/precision.js';
import { dayStart, monthStart } from '$lib/me/activity.js';

export function monthFormat(lang: string) {
  const loc = intlOf(lang);
  const whole = new Intl.NumberFormat(loc, { maximumFractionDigits: 1 });
  const fine = new Intl.NumberFormat(loc, { maximumFractionDigits: 2 });
  const date = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(loc, o);
  const month = date({ month: 'long', year: 'numeric' });
  const monthOnly = date({ month: 'long' });
  const monthNarrow = date({ month: 'short' });
  const day = date({ weekday: 'long', day: 'numeric', month: 'long' });
  const short = date({ day: 'numeric', month: 'short' });
  const shortYear = date({ day: 'numeric', month: 'short', year: 'numeric' });
  const time = date({ hour: '2-digit', minute: '2-digit', hour12: false });
  const weekday = date({ weekday: 'short' });
  return {
    /** Less than an hour keeps its minutes: ten of them are not "0.2". */
    hours: (h: number) => (h < 1 ? fine : whole).format(displayHours(h)),
    count: (n: number) => whole.format(n),
    money: (amount: number, currency: CurrencyCode) => formatMoney(amount, currency, lang, { fraction: 'whole' }),
    month: (key: string) => month.format(monthStart(key)),
    monthOnly: (key: string) => monthOnly.format(monthStart(key)),
    monthNarrow: (key: string) => monthNarrow.format(monthStart(key)),
    day: (key: string) => day.format(dayStart(key)),
    /** A date that may be in another year says so. */
    date: (iso: string | number, nowMs: number) => {
      const d = new Date(iso);
      return (d.getFullYear() === new Date(nowMs).getFullYear() ? short : shortYear).format(d);
    },
    time: (ms: number) => time.format(new Date(ms)),
    /** The seven names, from the day the reader's week opens on. */
    weekdays: (opensOn: number) =>
      Array.from({ length: 7 }, (_, i) => weekday.format(new Date(2026, 1, 1 + opensOn + i)))
  };
}

export type MonthFormat = ReturnType<typeof monthFormat>;
