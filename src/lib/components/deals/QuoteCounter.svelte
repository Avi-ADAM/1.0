<script lang="ts">
  /**
   * Another version of a request's price. A version is price, quantity and days
   * together (PLAN_NEGOTIATION_EVERYWHERE N5): "yes, but next week" is a counter.
   */
  import { untrack } from 'svelte';
  import { fly } from 'svelte/transition';
  import { DialogOverlay, DialogContent } from 'svelte-accessible-dialog';
  import { t } from '$lib/translations';
  import NegoSection from '$lib/components/nego/NegoSection.svelte';
  import NegoStudio from '$lib/components/nego/NegoStudio.svelte';
  import NegoTotal from '$lib/components/nego/NegoTotal.svelte';
  import DateNego from '$lib/components/conf/dateNego.svelte';
  import NumberField from '$lib/components/conf/number.svelte';
  import Text from '$lib/components/conf/text.svelte';
  import { dayOut, QUOTE_FIELDS } from '$lib/nego/agreements';
  import { bidsOf, changesBetween, termTime, type NegoVersion, type Terms } from '$lib/nego/versions';

  type NewQuote = { price: number; quant: number; startDate: string | null; finnishDate: string | null; note: string };
  type Props = {
    versions: NegoVersion[];
    title: string;
    kicker: string;
    /** When silence accepts the version on the table, if it does. */
    deadline?: string | null;
    sending?: boolean;
    onsend: (q: NewQuote) => void;
    onClose: () => void;
  };
  let { versions, title, kicker, deadline = null, sending = false, onsend, onClose }: Props = $props();

  const table = $derived(versions[versions.length - 1].terms);
  let draft = $state<Terms>(untrack(() => ({ ...table })));
  let note = $state('');
  const open = $derived(table.price == null);
  const changes = $derived(
    changesBetween(QUOTE_FIELDS, table, draft).filter((k) => k !== 'total' && k !== 'price').length +
      // Naming the first price is a change, a price of 0 as well.
      (open ? Number(draft.price != null) : Number(Number(draft.price) !== Number(table.price)))
  );
  const bids = (key: string) => bidsOf(QUOTE_FIELDS.find((f) => f.key === key), versions);
  const worth = (v: Terms) => (Number(v.price) || 0) * (Number(v.quant) || 1);
  const backwards = $derived.by(() => {
    const [from, to] = [termTime(draft.start), termTime(draft.end)];
    return from != null && to != null && to < from;
  });

  const send = () =>
    onsend({
      price: Number(draft.price),
      quant: Number(draft.quant) || 1,
      startDate: dayOut(termTime(draft.start)),
      finnishDate: dayOut(termTime(draft.end)),
      note: note.trim()
    });
</script>

<DialogOverlay isOpen onDismiss={onClose} class="overlay">
  <div transition:fly={{ y: 40, opacity: 0, duration: 250 }}>
    <DialogContent class="nego-studio surface-dialog" aria-label={kicker}>
      <NegoStudio
        {kicker}
        {title}
        {deadline}
        {versions}
        fields={QUOTE_FIELDS}
        {draft}
        {changes}
        note={$t('nego.v.noteOther')}
        sendLabel={$t('nego.v.putOnTable')}
        needsChange
        {sending}
        onsend={draft.price == null || backwards ? null : send}
        onadopt={(terms) => (draft = { ...terms })}
        onDismiss={onClose}
      >
        <NegoSection title={$t('nego.s.worth')}>
          <NumberField number={table.price} bind:numberb={draft.price} unsaid={open} lebel={$t('deals.quote.unitPrice')} money bids={open ? [] : bids('price')} />
          <NumberField number={table.quant} bind:numberb={draft.quant} min={1} step={1} lebel={$t('deals.quote.quantity')} bids={bids('quant')} />
          {#if draft.price != null}
            <NegoTotal label={$t('deals.quote.total')} was={open ? worth(draft) : worth(table)} now={worth(draft)} />
          {:else}
            <p class="hint">{$t('deals.quote.approveBlockedOpen')}</p>
          {/if}
        </NegoSection>
        <NegoSection title={$t('nego.s.days')}>
          <DateNego dayOnly date={table.start} bind:dateb={draft.start} lebel={$t('deals.quote.startDate')} />
          <DateNego dayOnly date={table.end} bind:dateb={draft.end} lebel={$t('deals.quote.finnishDate')} />
          {#if backwards}<p class="hint" role="alert">{$t('deals.quote.backwards')}</p>{/if}
        </NegoSection>
        <NegoSection title={$t('nego.s.details')}>
          <Text kind="long" text="" bind:textb={note} rows={2} lebel={$t('deals.quote.note')} placeholder={$t('deals.quote.notePlaceholder')} />
        </NegoSection>
      </NegoStudio>
    </DialogContent>
  </div>
</DialogOverlay>

<style>
  .hint {
    margin: 0;
    font-size: 0.92rem;
    line-height: 1.5;
    color: var(--surface-muted, #6b6156);
  }
  .hint[role='alert'] {
    font-weight: 500;
    color: var(--surface-accent, #b80069);
  }
</style>
