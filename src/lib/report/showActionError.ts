/**
 * The message that comes up by itself when an action fails.
 *
 * Loaded by `displayActionError` when it is needed, so a page that never fails does not carry it.
 */
import { get } from 'svelte/store';
import { toast } from 'svelte-sonner';
import { locale, t } from '$lib/translations';
import { explain, type ActionFailure } from './actionError.js';
import { openReport } from './state.svelte';

/** `$t` answers '' for words that did not load, and an empty message is worse than a plain one. */
const say = (key: string, values?: Record<string, unknown>) => get(t)(key, values as never) || get(t)('common.misc.genericError');

function listed(words: string[], lang: string): string {
  try {
    return new Intl.ListFormat(lang, { type: 'conjunction' }).format(words);
  } catch {
    return words.join(', ');
  }
}

const loginBackHere = () =>
  `/login?from=${encodeURIComponent(location.pathname.replace(/^\//, '') + location.search)}&expired=1`;

export function showActionError(error: ActionFailure): void {
  const lang = get(locale) || 'he';
  const what = explain(error, lang);
  const fields = what.fields?.map((f) => say(`report.fields.${f}`)) ?? [];
  const message = what.text ?? say(`report.error.${what.key}`, { fields: listed(fields, lang) });
  const action = what.report
    ? { label: say('report.open'), onClick: () => openReport('bug') }
    : what.key === 'signedOut'
      ? { label: say('auth.errorScreen.login'), onClick: () => location.assign(loginBackHere()) }
      : undefined;
  toast.error(message, {
    // Pressing again and failing again is one message, not a pile of them.
    id: `action-error:${message}`,
    duration: what.stay ? Number.POSITIVE_INFINITY : 8000,
    ...(action ? { action } : {})
  });
}
