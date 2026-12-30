<script lang="ts">
  /**
   * Other terms for a subsistence stipend (PLAN_STIPEND §5): the "no" that does not
   * exist. The form starts from the version on the table, so whoever only wants
   * another rate does not wipe the ceilings on the way.
   */
  import { untrack } from 'svelte';
  import { fly } from 'svelte/transition';
  import { DialogOverlay, DialogContent } from 'svelte-accessible-dialog';
  import { toast } from 'svelte-sonner';
  import { t } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import NegoField from '$lib/components/nego/NegoField.svelte';
  import NegoSection from '$lib/components/nego/NegoSection.svelte';
  import NegoStudio from '$lib/components/nego/NegoStudio.svelte';
  import NumberField from '$lib/components/conf/number.svelte';
  import PickNego from '$lib/components/conf/pickNego.svelte';
  import Text from '$lib/components/conf/text.svelte';
  import { stipendFields, stipendVersions } from '$lib/nego/agreements';
  import { bidsOf, changesBetween, type Terms } from '$lib/nego/versions';
  import { validateStipendTerms } from '$lib/stipend/computeStipendEquity.js';
  import type { StipendDecisionView } from '$lib/stipend/decisionView';

  type Props = {
    stipend: StipendDecisionView;
    projectId: string;
    projectName?: string;
    deadline?: string | null;
    ontalk?: (() => void) | null;
    onClose: () => void;
    onSent?: () => void;
  };
  let { stipend, projectId, projectName = '', deadline = null, ontalk = null, onClose, onSent }: Props = $props();

  const isProgram = $derived(stipend.kind === 'stipendProgram');
  const fields = $derived(stipendFields($t));
  const versions = $derived(stipendVersions(stipend, fields));
  const table = $derived(versions[versions.length - 1].terms);
  let draft = $state<Terms>(untrack(() => ({ ...table })));
  let why = $state('');
  let sending = $state(false);
  const changes = $derived(changesBetween(fields, table, draft).length);
  const bids = (key: string) => bidsOf(fields.find((f) => f.key === key), versions);

  // A program has one ceiling, a closed sum or so much a month, and never both.
  const shapeOf = (terms: Terms) => (Number(terms.totalCap) > 0 || !(Number(terms.monthlyCap) > 0) ? 'total' : 'monthly');
  let shape = $state(untrack(() => shapeOf(table)));
  function reshape(next: string) {
    shape = next as typeof shape;
    const [on, off] = shape === 'total' ? ['totalCap', 'monthlyCap'] : ['monthlyCap', 'totalCap'];
    draft[off] = null;
    // Going back to the shape on the table brings its number back too.
    draft[on] = table[on];
  }

  const check = $derived(validateStipendTerms({ terms: draft }));
  const errors = $derived([
    // A program is the vote that allows dilution, and a pledge inside one already has it.
    ...check.errors.filter((e) => e !== 'policyBilateralOnly' || !(isProgram || stipend.programId)),
    ...(isProgram && !(Number(draft.totalCap) > 0) && !(Number(draft.monthlyCap) > 0) ? ['budgetRequired'] : [])
  ]);
  const share = $derived(Math.round(Number(draft.costShare) * 100));
  const title = $derived(
    isProgram
      ? stipend.missions.map((m) => m.name).join(' · ') || $t('stipend.card.typeProgram')
      : [stipend.funderName, stipend.recipientName].filter(Boolean).join(' · ')
  );

  const orNull = (v: unknown) => (Number(v) > 0 ? Number(v) : null);

  async function send() {
    if (sending) return;
    if (errors.length) {
      toast.error($t(`stipend.error.${errors[0]}`));
      return;
    }
    sending = true;
    try {
      const res = await executeAction('counterStipendTerms', {
        decisionId: String(stipend.decisionId),
        newTerms: {
          mode: draft.mode,
          costShare: Number(draft.costShare),
          equityMultiplier: Number(draft.equityMultiplier),
          stipendRate: Number(draft.stipendRate),
          monthlyCap: orNull(draft.monthlyCap),
          totalCap: orNull(draft.totalCap),
          noticeCycles: Number(draft.noticeCycles) || 0,
          revenueTrigger: orNull(draft.revenueTrigger),
          recourse: draft.recourse
        },
        why: why.trim() || undefined
      });
      if (res?.success === false) throw new Error(actionError(res));
      toast.success($t('stipend.toast.countered'));
      onClose();
      onSent?.();
    } catch (e) {
      console.error('[StipendCounterDrawer] counter failed:', e);
      toast.error(e instanceof Error ? e.message : $t('stipend.toast.error'));
    } finally {
      sending = false;
    }
  }

  /**
   * The sentence the action actually threw. The action framework replaces `message`
   * with a generic one and keeps the real one in `details`, and for a stipend the
   * real one is the whole point ("the rate is above the mission's market rate").
   */
  function actionError(res: any): string {
    return String(res?.error?.details ?? res?.error?.message ?? res?.error ?? 'failed');
  }
</script>

{#snippet cap(key: string)}
  <NumberField number={table[key]} bind:numberb={draft[key]} lebel={$t(`stipend.terms.${key}`)} money bids={bids(key)} {projectId} />
{/snippet}

<DialogOverlay isOpen onDismiss={onClose} class="overlay">
  <div transition:fly={{ y: 40, opacity: 0, duration: 250 }}>
    <DialogContent class="nego-studio surface-dialog" aria-label={$t('stipend.counter.title')}>
      <NegoStudio
        kicker={[projectName, $t('stipend.counter.title')].filter(Boolean).join(' · ')}
        {title}
        {deadline}
        {versions}
        {fields}
        {draft}
        {projectId}
        {changes}
        note={$t(isProgram ? 'nego.v.noteRikma' : 'nego.v.noteOther')}
        sendLabel={$t('nego.v.putOnTable')}
        needsChange
        {sending}
        onsend={send}
        onadopt={(terms) => {
          draft = { ...terms };
          shape = shapeOf(terms);
        }}
        {ontalk}
        onDismiss={onClose}
      >
        <NegoSection title={$t('nego.s.worth')}>
          <NumberField number={table.stipendRate} bind:numberb={draft.stipendRate} lebel={$t('stipend.terms.rate')} money bids={bids('stipendRate')} {projectId} />
          {#if isProgram}
            <PickNego
              options={['total', 'monthly'].map((value) => ({ value, label: $t(`stipend.terms.budgetShape_${value}`) }))}
              table={[shapeOf(table)]}
              bind:picked={() => [shape], ([v]) => reshape(v ?? shapeOf(table))}
              lebel={$t('stipend.terms.budgetShape')}
            />
            {@render cap(shape === 'total' ? 'totalCap' : 'monthlyCap')}
            <p class="hint">{$t(shape === 'total' ? 'stipend.terms.totalCapExplain' : 'stipend.terms.openEndedExplain')}</p>
          {/if}
        </NegoSection>

        <NegoSection title={$t('stipend.terms.mode')}>
          <PickNego
            options={['equity', 'gift'].map((value) => ({ value, label: $t(`stipend.mode.${value}`) }))}
            table={[table.mode]}
            bind:picked={() => [draft.mode], ([v]) => (draft.mode = v ?? table.mode)}
            lebel={$t(`stipend.mode.${draft.mode}Explain`)}
          />
          {#if draft.mode === 'equity'}
            <NegoField
              label={$t('stipend.nego.share')}
              inputId="stipend-share"
              changed={Math.abs(Number(draft.costShare) - Number(table.costShare)) >= 0.005}
              onundo={() => (draft.costShare = table.costShare)}
            >
              <div class="share">
                <strong>{share}%</strong>
                <input id="stipend-share" type="range" min="0" max="1" step="0.05" bind:value={draft.costShare} aria-valuetext="{share}%" />
                <span>{$t('stipend.terms.costShareRikma')}</span>
                <span>{$t('stipend.terms.costShareRecipient')}</span>
              </div>
              <p class="hint">
                {$t(`stipend.terms.costShareExplain${share >= 100 ? 'Full' : share <= 0 ? 'None' : 'Mixed'}`)}
              </p>
            </NegoField>
          {/if}
          <p class="scope">{$t(check.scope === 'bilateral' ? 'stipend.terms.scopeBilateral' : 'stipend.terms.scopeRikma')}</p>
        </NegoSection>

        <NegoSection title={$t('stipend.terms.more')}>
          {#if !isProgram}
            {@render cap('monthlyCap')}
            {@render cap('totalCap')}
            <p class="hint">{$t('stipend.terms.totalCapExplain')}</p>
          {/if}
          <NumberField number={table.noticeCycles} bind:numberb={draft.noticeCycles} lebel={$t('stipend.terms.noticeCycles')} step={1} bids={bids('noticeCycles')} />
          {@render cap('revenueTrigger')}
          <p class="hint">{$t('stipend.terms.revenueTriggerExplain')}</p>
        </NegoSection>

        {#if errors.length}
          <ul class="errors" role="alert">
            {#each errors as e (e)}<li>{$t(`stipend.error.${e}`)}</li>{/each}
          </ul>
        {/if}

        <NegoSection title={$t('archive.nego.why')}>
          <Text kind="long" text="" bind:textb={why} rows={2} lebel={$t('stipend.counter.why')} />
        </NegoSection>
      </NegoStudio>
    </DialogContent>
  </div>
</DialogOverlay>

<style>
  .hint,
  .scope {
    margin: 0;
    font-size: 0.92rem;
    line-height: 1.5;
    color: var(--surface-muted, #6b6156);
  }
  .scope {
    font-weight: 500;
    color: var(--surface-ink, #2b2620);
  }
  .share {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px 12px;
    font-size: 0.9rem;
    color: var(--surface-muted, #6b6156);
  }
  .share strong,
  .share input {
    grid-column: 1 / -1;
  }
  .share strong {
    font-size: 1.35rem;
    font-weight: 700;
    color: var(--surface-ink, #2b2620);
  }
  .share input {
    width: 100%;
    height: 32px;
    margin: 0;
    accent-color: var(--surface-accent, #b80069);
  }
  .share span:last-child {
    text-align: end;
  }
  .errors {
    margin: 0;
    padding: 12px 16px;
    list-style: none;
    border-radius: 14px;
    border: 1px solid var(--surface-accent, #b80069);
    font-size: 0.95rem;
    line-height: 1.5;
  }
</style>
