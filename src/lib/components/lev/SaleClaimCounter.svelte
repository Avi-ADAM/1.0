<script lang="ts">
  /**
   * Another version of a sale report, between the one who reported it and the one
   * who holds its money (docs/done/PLAN_sale_holder_consent.md). "I received
   * nothing" is a quantity of 0 here, not a no.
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
  import { SALE_FIELDS, saleVersions, type SaleClaim } from '$lib/nego/claims';
  import { bidsOf, changesBetween, termTime, type Terms } from '$lib/nego/versions';

  type NewValues = {
    hm: number;
    price: number;
    kindOf: string | null;
    sqadualed: string | null;
    sqadualedf: string | null;
    notes: string | null;
  };
  type Props = {
    claim: SaleClaim & { productName?: string; standing?: { kindOf?: string | null } | null };
    projectId: string | number;
    projectName?: string;
    deadline?: string | null;
    /** Resolves when it was sent or refused; the parent closes it once it was sent. */
    onsend: (v: NewValues) => Promise<void>;
    ontalk?: (() => void) | null;
    onClose: () => void;
  };
  let { claim, projectId, projectName = '', deadline = null, onsend, ontalk = null, onClose }: Props = $props();

  const versions = $derived(saleVersions(claim));
  const table = $derived(versions[versions.length - 1].terms);
  let draft = $state<Terms>(untrack(() => ({ ...table })));
  let sending = $state(false);
  const changes = $derived(changesBetween(SALE_FIELDS, table, draft).filter((k) => k !== 'total').length);
  const field = (key: string) => SALE_FIELDS.find((f) => f.key === key);
  const worth = (v: Terms) => (Number(v.units) || 0) * (Number(v.price) || 0);

  const iso = (v: unknown) => {
    const at = termTime(v);
    return at == null ? null : new Date(at).toISOString();
  };

  async function send() {
    if (sending) return;
    sending = true;
    try {
      await onsend({
        hm: Number(draft.units) || 0,
        price: Number(draft.price) || 0,
        kindOf: claim.standing?.kindOf ?? null,
        sqadualed: iso(draft.start),
        sqadualedf: iso(draft.end),
        notes: draft.notes?.trim() || null
      });
    } finally {
      sending = false;
    }
  }
</script>

<DialogOverlay isOpen onDismiss={onClose} class="overlay">
  <div transition:fly={{ y: 40, opacity: 0, duration: 250 }}>
    <DialogContent class="nego-studio surface-dialog" aria-label={$t('lev.decisionMaking.refineSaleClaim')}>
      <NegoStudio
        kicker={[projectName, $t('lev.decisionMaking.refineSaleClaim')].filter(Boolean).join(' · ')}
        title={claim.productName || $t('lev.hachlata.theClaim')}
        {deadline}
        {versions}
        fields={SALE_FIELDS}
        {draft}
        {projectId}
        {changes}
        note={$t('nego.v.noteOther')}
        sendLabel={$t('nego.v.putOnTable')}
        needsChange
        {sending}
        onsend={send}
        onadopt={(terms) => (draft = { ...terms })}
        {ontalk}
        onDismiss={onClose}
      >
        <NegoSection title={$t('nego.s.worth')}>
          <NumberField number={table.units} bind:numberb={draft.units} lebel={$t('lev.hachlata.qty')} bids={bidsOf(field('units'), versions)} {projectId} />
          <NumberField number={table.price} bind:numberb={draft.price} lebel={$t('lev.hachlata.unitPrice')} money bids={bidsOf(field('price'), versions)} {projectId} />
          <NegoTotal label={$t('lev.hachlata.total')} was={worth(table)} now={worth(draft)} {projectId} />
        </NegoSection>
        <NegoSection title={$t('nego.s.details')}>
          <DateNego date={table.start} bind:dateb={draft.start} lebel={$t('common.startDate')} />
          <DateNego date={table.end} bind:dateb={draft.end} lebel={$t('common.finishDate')} />
          <Text kind="long" text={table.notes} bind:textb={draft.notes} lebel={$t('common.notes')} />
        </NegoSection>
      </NegoStudio>
    </DialogContent>
  </div>
</DialogOverlay>
