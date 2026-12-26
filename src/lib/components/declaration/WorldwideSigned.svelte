<script>
  /**
   * The other way round: this person already holds the worldwide agreement, so
   * there is nothing to tick. It stands at the top of the scroll as signed, and
   * what follows is the declaration, which is still theirs to confirm.
   */
  import { t, locale } from '$lib/translations';
  import { intlOf } from '$lib/i18n/locales.js';
  import WaxCheck from './WaxCheck.svelte';

  /**
   * `here`: added to the declaration on this site, not signed on the agreement's.
   * @type {{ at?: string | null, here?: boolean }}
   */
  let { at = null, here = false } = $props();

  // One time zone, so the server and the browser write the same day.
  let date = $derived(
    at && !Number.isNaN(Date.parse(at))
      ? new Intl.DateTimeFormat(intlOf($locale), { dateStyle: 'long', timeZone: 'Asia/Jerusalem' }).format(new Date(at))
      : ''
  );
</script>

<section class="signed">
  <WaxCheck />
  <div>
    <h2>{$t('declaration.worldwide.yours')}</h2>
    <p>{$t('declaration.worldwide.points')}</p>
    {#if date}
      <p class="when">{$t(`declaration.worldwide.${here ? 'addedAt' : 'signedAt'}`, { date })}</p>
    {/if}
  </div>
</section>
<p class="left">{$t('declaration.worldwide.left')}</p>

<style>
  .signed {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-top: 20px;
    padding: 14px;
    border: 1.5px solid #b3005a;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.45);
    text-align: start;
  }
  h2,
  p {
    margin: 0;
  }
  h2 {
    font-family: inherit;
    font-size: 1.2rem;
    line-height: 1.35;
    font-weight: 700;
    color: #8f0047;
  }
  p {
    font-size: 1.12rem;
    line-height: 1.5;
    text-wrap: balance;
  }
  .when {
    font-family: 'Heebo', 'Bellefair', sans-serif;
    font-size: 14px;
    color: #5d4526;
  }
  .left {
    margin-top: 16px;
    font-size: clamp(1.18rem, 4.6vw, 1.34rem);
    font-weight: 700;
    text-align: center;
    text-wrap: balance;
  }
</style>
