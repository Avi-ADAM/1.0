<script lang="ts">
  /**
   * What people offered on one row, or proposed to add, as the owner reads it. Nothing
   * is refused here: an offer goes into the plan or waits aside, and nobody is told.
   */
  import { t, locale } from '$lib/translations';
  import { formatMoney } from '$lib/money/format.js';
  import type { OfferView } from '$lib/wishPlan/view.js';

  interface Props {
    offers: OfferView[];
    label: string;
    currency: string;
    busy: boolean;
    onsettle: (o: OfferView, to: 'in' | 'aside' | 'new') => void;
  }
  let { offers, label, currency, busy, onsettle }: Props = $props();

  const money = (n: number) => formatMoney(n, currency, $locale, { fraction: 'whole' });
  const edits = (o: OfferView) => o.kind === 'change' || o.kind === 'drop' || o.kind === 'add';
  function price(o: OfferView): string {
    const low = o.propose?.low ?? o.propose?.high;
    const high = o.propose?.high ?? low;
    if (low === undefined || high === undefined) return '';
    return low === high ? money(low) : `${money(low)}\u00a0–\u00a0${money(high)}`;
  }
</script>

<ul class="offers" aria-label={label}>
  {#each offers as o (o.id)}
    <li class={{ dim: o.status === 'aside' }}>
      <p>
        <strong dir="auto">{o.name}</strong>
        {#if o.kind !== 'answer'}<span class="meta">{$t(`wishPlan.offer.${o.kind}`)}</span>{/if}
      </p>
      {#if o.propose?.label}<p class="new" dir="auto">{o.propose.label}</p>{/if}
      {#if price(o)}<p class="new"><bdi>{price(o)}</bdi></p>{/if}
      {#if o.text}<p dir="auto">{o.text}</p>{/if}
      {#if o.contact}<p class="contact"><bdi>{o.contact}</bdi></p>{/if}
      <div class="row">
        {#if o.status === 'in'}
          <span class="meta">{$t('wishPlan.owner.inPlan')}</span>
          <!-- What a change did is changed on the row itself. -->
          {#if !edits(o)}<button type="button" class="link-btn" disabled={busy} onclick={() => onsettle(o, 'new')}>{$t('wishPlan.owner.takeOut')}</button>{/if}
        {:else}
          <button type="button" class="btn small" disabled={busy} onclick={() => onsettle(o, 'in')}>
            {$t(o.kind === 'change' ? 'wishPlan.offer.doChange' : o.kind === 'drop' ? 'wishPlan.owner.remove' : 'wishPlan.owner.putIn')}
          </button>
          <button type="button" class="link-btn" disabled={busy} onclick={() => onsettle(o, o.status === 'aside' ? 'new' : 'aside')}>
            {o.status === 'aside' ? $t('wishPlan.owner.back') : $t('wishPlan.owner.aside')}
          </button>
        {/if}
      </div>
    </li>
  {/each}
</ul>

<style>
  ul {
    display: grid;
    gap: 0.6rem;
    margin: 0.45rem 0 0;
    padding: 0;
    list-style: none;
    font-size: 0.95rem;
  }
  li {
    padding: 0.75rem 0.9rem;
    border-radius: 12px;
    background: var(--wash);
  }
  .dim {
    opacity: 0.75;
  }
  p {
    margin: 0;
  }
  .new {
    font-weight: 700;
  }
  .meta {
    font-size: 0.92rem;
    color: var(--ink-soft);
  }
  .contact {
    overflow-wrap: anywhere;
    user-select: all;
  }
</style>
