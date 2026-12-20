<script lang="ts">
  import { t } from '$lib/translations';
  import { errorKey, runGrowth } from '$lib/growth/client';
  import { CUSTOMER_STAGES } from '$lib/growth/customers';
  import { stageKey } from '$lib/growth/labels';
  import type { Stage } from '$lib/growth/stages';
  import type { Prospect } from '$lib/growth/types';
  import ActivityPanel from '$lib/components/growth/ActivityPanel.svelte';
  import ResearchPanel from '$lib/components/growth/ResearchPanel.svelte';
  import StageChip from '$lib/components/growth/StageChip.svelte';
  import AskClaude from '$lib/components/growth/customers/AskClaude.svelte';
  import BusinessFacts from '$lib/components/growth/customers/BusinessFacts.svelte';
  import CustomerSteps from '$lib/components/growth/customers/CustomerSteps.svelte';
  import FitCard from '$lib/components/growth/customers/FitCard.svelte';
  import LeadPanel from '$lib/components/growth/customers/LeadPanel.svelte';
  import MessagePanel from '$lib/components/growth/customers/MessagePanel.svelte';

  let { data } = $props();
  let p = $derived<Prospect | null>(data.prospect);
  let rikmaId = $derived(String(data.projectId));
  let projectName = $derived(data.projectBase?.projectName ?? `#${data.projectId}`);
  let nextStage = $state<Stage | ''>('');
  let reason = $state('');
  let busy = $state(false);
  let err = $state<string | null>(null);

  /** The line under the name: what they do, where, how big. */
  let facts = $derived(p ? [p.category, p.city, p.size].filter(Boolean).join(' · ') : '');

  async function changeStage() {
    if (!nextStage || !p) return;
    if (nextStage === 'doNotContact' && !confirm($t('growth.response.dncConfirm'))) return;
    busy = true;
    err = null;
    const r = await runGrowth('growthSetStage', { projectId: rikmaId, id: p.id, stage: nextStage, reason });
    busy = false;
    if (r.ok) {
      nextStage = '';
      reason = '';
    } else err = (r as Extract<typeof r, { ok: false }>).code;
  }
</script>

{#if p}
  {#key p.id}
    <a class="gr-small back" href="/moach/{rikmaId}/prospects">
      <span class="inline-block rtl:-scale-x-100" aria-hidden="true">←</span>
      {$t('growth.customers.back')}
    </a>

    <!-- Who they are, where they stand, and the one thing to do now. -->
    <header class="sh-card gr-card">
      <div class="gr-between head">
        <div class="who">
          <h1 class="gr-title" dir="auto">{p.name}</h1>
          {#if facts}<p class="gr-muted" dir="auto">{facts}</p>{/if}
        </div>
        <div class="gr-row">
          <StageChip stage={p.stage} {rikmaId} />
          <select class="sh-input" bind:value={nextStage} aria-label={$t('growth.detail.changeStage')}>
            <option value="">{$t('growth.detail.changeStage')}</option>
            {#each CUSTOMER_STAGES.filter((s) => s !== p.stage) as s (s)}<option value={s}>{$t(stageKey(s, rikmaId))}</option>{/each}
          </select>
        </div>
      </div>
      {#if nextStage}
        <div class="gr-row">
          <input
            class="sh-input"
            bind:value={reason}
            aria-label={$t('growth.common.noteOptional')}
            placeholder={p.stage === 'doNotContact' ? $t('growth.detail.reasonRequired') : $t('growth.common.noteOptional')}
          />
          <button class="sh-btn sh-btn-quiet" onclick={changeStage} disabled={busy}>{$t('growth.detail.apply')}</button>
        </div>
      {/if}
      {#if err}<p class="gr-error" role="alert">{$t(errorKey(err))}</p>{/if}
      <CustomerSteps prospect={p} {rikmaId} />
    </header>

    <BusinessFacts prospect={p} {rikmaId} />

    <div class="cols">
      <div class="stack main">
        {#if p.stage === 'interested' || p.stage === 'joined'}<div id="lead"><LeadPanel prospect={p} projectId={rikmaId} /></div>{/if}
        <MessagePanel prospect={p} phoneDigits={data.phoneDigits} {projectName} />
      </div>

      <div class="stack side">
        <FitCard prospect={p} />
        <ResearchPanel prospect={p}>
          {#snippet ask()}
            {#if p.stage !== 'doNotContact'}
              <AskClaude
                primary
                prompt={$t('growth.customers.prompt.research', { business: p.name, prospectId: p.id, name: projectName, projectId: rikmaId })}
              />
            {/if}
          {/snippet}
        </ResearchPanel>
        <ActivityPanel prospect={p} uid={data.uid} />
      </div>
    </div>
  {/key}
{/if}

<style>
  .back {
    color: var(--sh-muted);
    text-decoration: none;
    justify-self: start;
  }
  .head {
    align-items: flex-start;
  }
  .who {
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  .who p {
    margin: 0;
    font-size: 15px;
  }
  /* The message is the work; the side explains it. On a phone they stack, message first. */
  .cols {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    align-items: flex-start;
  }
  .main {
    flex: 999 1 520px;
  }
  .side {
    flex: 1 1 320px;
  }
  .stack {
    display: grid;
    gap: 16px;
    align-content: start;
    min-width: 0;
  }
</style>
