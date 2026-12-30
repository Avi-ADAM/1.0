<script lang="ts">
  /**
   * Another version of a proposal to remove or change an object of the rikma
   * (PLAN_OBJECT_ARCHIVAL, phase 2). This is what exists instead of a "no": keeping
   * the object, as it is or with other terms, is a version like any other.
   */
  import { untrack } from 'svelte';
  import { fly } from 'svelte/transition';
  import { DialogOverlay, DialogContent } from 'svelte-accessible-dialog';
  import { toast } from 'svelte-sonner';
  import { locale, t } from '$lib/translations';
  import { intlOf } from '$lib/i18n/locales.js';
  import { executeAction } from '$lib/client/actionClient';
  import NegoSection from '$lib/components/nego/NegoSection.svelte';
  import NegoStudio from '$lib/components/nego/NegoStudio.svelte';
  import NegoTotal from '$lib/components/nego/NegoTotal.svelte';
  import DateNego from '$lib/components/conf/dateNego.svelte';
  import NumberField from '$lib/components/conf/number.svelte';
  import PickNego from '$lib/components/conf/pickNego.svelte';
  import Rich from '$lib/components/conf/rich.svelte';
  import Text from '$lib/components/conf/text.svelte';
  import type { ArchiveDecisionView } from '$lib/archive/decisionView';
  import { archiveFields, archiveVersions, outcomeText } from '$lib/nego/agreements';
  import { bidsOf, changesBetween, termTime, type Terms } from '$lib/nego/versions';

  type Props = {
    archive: ArchiveDecisionView;
    projectId: string;
    projectName?: string;
    deadline?: string | null;
    ontalk?: (() => void) | null;
    onClose: () => void;
    onSent?: () => void;
  };
  let { archive, projectId, projectName = '', deadline = null, ontalk = null, onClose, onSent }: Props = $props();

  const day = (iso: string) => new Date(iso).toLocaleDateString(intlOf($locale));
  const fields = $derived(archiveFields(archive, $t, day));
  const versions = $derived(archiveVersions(archive, fields));
  const table = $derived(versions[versions.length - 1].terms);

  const isMission = $derived(archive.targetKind === 'openMission' || archive.targetKind === 'missionInProgress');
  const isInProgress = $derived(archive.targetKind === 'missionInProgress' || archive.targetKind === 'resourceInProgress');
  const hasHours = $derived(archive.accruedHours > 0);
  // Anyone who opens this wants something else than what is on the table, and against a
  // removal that is first of all "it stays".
  let draft = $state<Terms>(untrack(() => begin(table, 'keep')));
  let why = $state('');
  let sending = $state(false);

  /** A version as the form starts from it: with hours to settle, a removal says what of them. */
  function begin(terms: Terms, mode = terms.mode): Terms {
    return {
      ...terms,
      mode,
      hoursOutcome: isInProgress ? (terms.hoursOutcome ?? (hasHours ? 'credit' : 'waive')) : terms.hoursOutcome,
      hoursToCredit: terms.hoursToCredit ?? archive.accruedHours
    };
  }

  const changes = $derived(changesBetween(fields, table, draft).filter((k) => k !== 'total').length);
  const field = (key: string) => fields.find((f) => f.key === key);
  const bids = (key: string) => bidsOf(field(key), versions);
  const worth = (v: Terms) => (Number(v.hm) || 0) * (Number(v.price) || 0);
  // The sentence of each answer without its hours, which have a question of their own.
  const outcomes = $derived(
    ['keep', 'archive'].map((value) => ({ value, label: outcomeText({ mode: value }, archive.scope, $t, day) }))
  );
  const hourAnswers = $derived(
    ['credit', 'waive', 'endOfCycle'].map((value) => ({ value, label: $t(`archive.hours.${value}`) }))
  );
  const isRich = (v: unknown) => /<\w/.test(String(v ?? ''));

  const iso = (v: unknown) => {
    const at = termTime(v);
    return at == null ? undefined : new Date(at).toISOString();
  };

  async function send() {
    if (sending) return;
    sending = true;
    const leaving = draft.mode === 'archive' && isInProgress;
    try {
      const res = await executeAction('counterObjectChange', {
        decisionId: archive.decisionId,
        projectId,
        mode: draft.mode,
        why: why.trim() || undefined,
        newValues: {
          name: draft.name ?? undefined,
          descrip: draft.descrip ?? undefined,
          hm: draft.hm ?? undefined,
          price: draft.price ?? undefined,
          kindOf: draft.kindOf ?? undefined,
          sqadualed: iso(draft.sqadualed),
          sqadualedf: iso(draft.sqadualedf)
        },
        // Only meaningful when the object is actually leaving.
        hoursOutcome: leaving ? draft.hoursOutcome : undefined,
        hoursToCredit: leaving && draft.hoursOutcome === 'credit' ? Number(draft.hoursToCredit) : undefined
      });
      if (res?.success === false) throw new Error(String(res?.error ?? 'failed'));
      toast.success($t('archive.toast.countered'));
      onClose();
      onSent?.();
    } catch (e) {
      console.error('[negoArchive] counter failed:', e);
      toast.error($t('archive.toast.error'));
    } finally {
      sending = false;
    }
  }
</script>

<DialogOverlay isOpen onDismiss={onClose} class="overlay">
  <div transition:fly={{ y: 40, opacity: 0, duration: 250 }}>
    <DialogContent class="nego-studio surface-dialog" aria-label={$t('archive.nego.title')}>
      <NegoStudio
        kicker={[projectName, $t('archive.nego.title')].filter(Boolean).join(' · ')}
        title={archive.targetName}
        {deadline}
        {versions}
        {fields}
        {draft}
        {projectId}
        {changes}
        note={$t('nego.v.noteRikma')}
        sendLabel={$t('nego.v.putOnTable')}
        needsChange
        {sending}
        onsend={send}
        onadopt={(terms) => (draft = begin(terms))}
        {ontalk}
        onDismiss={onClose}
      >
        <NegoSection title={$t('archive.nego.modeQuestion')}>
          <PickNego
            options={outcomes}
            table={[table.mode]}
            bind:picked={() => [draft.mode], ([v]) => (draft.mode = v)}
            lebel={$t('archive.nego.outcome')}
          />
        </NegoSection>

        {#if draft.mode === 'keep'}
          <NegoSection title={$t('nego.s.details')}>
            <Text text={table.name} bind:textb={draft.name} lebel={$t('archive.nego.name')} />
            {#if isRich(table.descrip)}
              <Rich text={table.descrip} bind:textb={draft.descrip} lebel={$t('archive.nego.descrip')} />
            {:else}
              <Text kind="long" text={table.descrip} bind:textb={draft.descrip} lebel={$t('archive.nego.descrip')} />
            {/if}
          </NegoSection>
          <NegoSection title={$t('nego.s.worth')}>
            <NumberField number={table.hm} bind:numberb={draft.hm} lebel={$t(field('hm')?.label ?? '')} bids={bids('hm')} {projectId} />
            <NumberField number={table.price} bind:numberb={draft.price} lebel={$t(field('price')?.label ?? '')} money bids={bids('price')} {projectId} />
            {#if isMission}
              <NegoTotal label={$t('nego.f.total')} was={worth(table)} now={worth(draft)} {projectId} />
            {/if}
          </NegoSection>
          <NegoSection title={$t('nego.s.days')}>
            <DateNego date={table.sqadualed} bind:dateb={draft.sqadualed} lebel={$t('archive.nego.startDate')} clearable={false} />
            <DateNego date={table.sqadualedf} bind:dateb={draft.sqadualedf} lebel={$t('archive.nego.endDate')} clearable={false} />
          </NegoSection>
        {:else if isInProgress && hasHours}
          <NegoSection title={$t('archive.nego.hoursQuestion')}>
            <PickNego
              options={hourAnswers}
              table={table.mode === 'archive' && table.hoursOutcome ? [table.hoursOutcome] : []}
              bind:picked={() => [draft.hoursOutcome], ([v]) => (draft.hoursOutcome = v ?? 'credit')}
              lebel={$t('archive.hours.accrued', { count: archive.accruedHours })}
            />
            {#if draft.hoursOutcome === 'credit'}
              <NumberField
                number={table.hoursToCredit ?? archive.accruedHours}
                bind:numberb={draft.hoursToCredit}
                max={archive.accruedHours}
                lebel={$t('archive.hours.credit')}
                unit={$t('nego.f.hoursUnit')}
              />
            {/if}
          </NegoSection>
        {/if}

        <NegoSection title={$t('archive.nego.why')}>
          <Text kind="long" text="" bind:textb={why} rows={2} lebel={$t('archive.nego.whyPlaceholder')} />
        </NegoSection>
      </NegoStudio>
    </DialogContent>
  </div>
</DialogOverlay>
