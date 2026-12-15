<script lang="ts">
  import { t } from '$lib/translations';
  import { errorKey, runGrowth } from '$lib/growth/client';
  import { CUSTOMER_STAGES } from '$lib/growth/customers';
  import { stageKey } from '$lib/growth/labels';
  import type { Stage } from '$lib/growth/stages';
  import type { Prospect } from '$lib/growth/types';
  import ActivityPanel from '$lib/components/growth/ActivityPanel.svelte';
  import ProspectForm from '$lib/components/growth/ProspectForm.svelte';
  import ResearchPanel from '$lib/components/growth/ResearchPanel.svelte';
  import SourceBadge from '$lib/components/growth/SourceBadge.svelte';
  import StageChip from '$lib/components/growth/StageChip.svelte';
  import AskClaude from '$lib/components/growth/customers/AskClaude.svelte';
  import LeadPanel from '$lib/components/growth/customers/LeadPanel.svelte';
  import MessagePanel from '$lib/components/growth/customers/MessagePanel.svelte';

  let { data } = $props();
  let p = $derived<Prospect | null>(data.prospect);
  let rikmaId = $derived(String(data.projectId));
  let projectName = $derived(data.projectBase?.projectName ?? `#${data.projectId}`);
  let editing = $state(false);
  let nextStage = $state<Stage | ''>('');
  let reason = $state('');
  let busy = $state(false);
  let err = $state<string | null>(null);

  const FIELDS = ['website', 'email', 'phone', 'category', 'city', 'region', 'country', 'size'] as const;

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
    <header class="sh-card gr-card">
      <div class="gr-between">
        <div>
          <a class="gr-small" href="/moach/{rikmaId}/prospects">
            <span class="inline-block rtl:-scale-x-100" aria-hidden="true">←</span>
            {$t('growth.customers.back')}
          </a>
          <h1 class="gr-title" dir="auto">{p.name}</h1>
        </div>
        <StageChip stage={p.stage} {rikmaId} />
      </div>
      <div class="gr-row">
        <select class="sh-input" bind:value={nextStage} aria-label={$t('growth.detail.changeStage')}>
          <option value="">{$t('growth.detail.changeStage')}</option>
          {#each CUSTOMER_STAGES.filter((s) => s !== p.stage) as s (s)}<option value={s}>{$t(stageKey(s, rikmaId))}</option>{/each}
        </select>
        {#if nextStage}
          <input
            class="sh-input"
            bind:value={reason}
            aria-label={$t('growth.common.noteOptional')}
            placeholder={p.stage === 'doNotContact' ? $t('growth.detail.reasonRequired') : $t('growth.common.noteOptional')}
          />
          <button class="sh-btn sh-btn-quiet" onclick={changeStage} disabled={busy}>{$t('growth.detail.apply')}</button>
        {/if}
      </div>
      {#if err}<p class="gr-error" role="alert">{$t(errorKey(err))}</p>{/if}
    </header>

    <div class="gr-cols">
      <div class="stack">
        {#if p.stage === 'interested' || p.stage === 'joined'}<LeadPanel prospect={p} projectId={rikmaId} />{/if}
        <MessagePanel prospect={p} phoneDigits={data.phoneDigits} {projectName} />
      </div>

      <div class="stack">
        <section class="sh-card gr-card" aria-labelledby="gr-record-h">
          <div class="gr-between">
            <h2 id="gr-record-h">{$t('growth.customers.record')}</h2>
            {#if !editing}<button class="sh-btn sh-btn-quiet" onclick={() => (editing = true)}>{$t('growth.profile.edit')}</button>{/if}
          </div>
          {#if editing}
            <ProspectForm prospect={p} {rikmaId} ondone={() => (editing = false)} />
          {:else}
            <ul class="gr-list">
              {#each FIELDS as f (f)}
                {#if p[f]}
                  <li>
                    <span class="gr-muted">{$t(`growth.form.${f}`)}:</span>
                    {#if f === 'website'}
                      <a class="gr-link" href={p.website} target="_blank" rel="noopener noreferrer nofollow" dir="ltr">{p.website}</a>
                    {:else}
                      <span dir={f === 'email' || f === 'phone' ? 'ltr' : 'auto'}>{p[f]}</span>
                    {/if}
                    <div><SourceBadge source={p.fieldSources[f]} /></div>
                  </li>
                {/if}
              {/each}
              {#if p.services.length}<li><span class="gr-muted">{$t('growth.form.services')}:</span> {p.services.join(', ')}</li>{/if}
              {#if p.notes}<li><span class="gr-muted">{$t('growth.form.notes')}:</span> <span dir="auto">{p.notes}</span></li>{/if}
            </ul>
          {/if}
        </section>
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
  .stack {
    display: grid;
    gap: 16px;
    align-content: start;
    min-width: 0;
  }
</style>
