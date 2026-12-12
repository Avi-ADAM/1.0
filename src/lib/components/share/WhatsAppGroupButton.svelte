<script>
  import { t } from '$lib/translations';
  import { lang } from '$lib/stores/lang.js';
  import { SITE } from '$lib/seo/shareMeta.js';
  import { track } from '$lib/analytics/track.js';

  /**
   * One tap to a WhatsApp group (growth plan idea 4): opens WhatsApp's own
   * chat picker with the message already written, the link last so WhatsApp
   * draws its preview from the page's share card.
   *
   * `ShareLink` keeps the full menu (WhatsApp is in it too, two taps and a
   * popup); this is the shortcut for the app a link actually travels in here.
   * `wa.me/?text=` with no number is the picker on a phone and WhatsApp Web
   * on a computer.
   *
   * The address is the canonical public one (never page.url), with the
   * reader's language as `?lang=xx` (Hebrew is the bare address) and a utm
   * marker so Pulse can count the visits it brings.
   *
   * @typedef {Object} Props
   * @property {string} path - app-relative path ('/r/garden' or '/project/12').
   * @property {string} message - the words before the link.
   * @property {string} from - analytics marker, a short enum (`rikma`).
   * @property {number} [size] - icon size in px.
   */

  /** @type {Props} */
  let { path, message, from, size = 24 } = $props();

  const url = $derived.by(() => {
    const clean = `/${String(path ?? '').replace(/^\/+/, '')}`;
    const q = new URLSearchParams();
    if ($lang && $lang !== 'he') q.set('lang', $lang);
    q.set('utm_source', 'whatsapp');
    q.set('utm_medium', 'share');
    return `${SITE}${clean}?${q}`;
  });
  const href = $derived(`https://wa.me/?text=${encodeURIComponent(`${message}\n${url}`)}`);
</script>

<a
  {href}
  target="_blank"
  rel="noopener noreferrer"
  class="wa-group"
  title={$t('ui.share.whatsappGroup')}
  aria-label={$t('ui.share.whatsappGroup')}
  onclick={() => track('share_whatsapp', { from })}
>
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"
    ><path
      fill="currentColor"
      d="M20.5 3.5A11 11 0 0 0 3.2 16.8L2 22l5.3-1.4A11 11 0 1 0 20.5 3.5Zm-8.5 17a9 9 0 0 1-4.6-1.3l-.3-.2-3.1.8.8-3-.2-.3A9 9 0 1 1 12 20.5Zm5-6.7c-.3-.1-1.6-.8-1.9-.9s-.4-.1-.6.1-.7.9-.9 1.1-.3.2-.6.1a7.4 7.4 0 0 1-3.6-3.2c-.3-.5.3-.4.8-1.5.1-.2 0-.3 0-.5l-.9-2c-.2-.5-.4-.5-.6-.5h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-1 2.3c0 1.4 1 2.7 1.1 2.9s2 3.1 4.9 4.3c1.8.8 2.5.8 3.4.7.6-.1 1.6-.7 1.9-1.3s.3-1.2.2-1.3-.3-.2-.6-.3Z"
    /></svg
  >
</a>

<style>
  .wa-group {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    color: #25d366;
  }
  .wa-group:hover {
    color: #1ebe5b;
  }
</style>
