<script lang="ts">
  import { t } from '$lib/translations';
  import AskClaude from './AskClaude.svelte';

  /** Who to look for, where and how many — turned into one request for the member's Claude. */
  let { projectId, projectName }: { projectId: string; projectName: string } = $props();

  const COUNTS = [10, 20, 30, 50];
  let who = $state('');
  let where = $state('');
  let count = $state(10);

  let prompt = $derived(
    $t('growth.customers.prompt.search', {
      name: projectName,
      projectId,
      who: who.trim() || $t('growth.customers.ask.anyone'),
      where: where.trim() || $t('growth.customers.ask.anywhere'),
      count
    })
  );
</script>

<section class="sh-card gr-card" aria-labelledby="gr-ask-h">
  <h2 id="gr-ask-h">{$t('growth.customers.ask.title')}</h2>
  <div class="gr-form">
    <label class="sh-field gr-wide">
      {$t('growth.customers.ask.who')}
      <input class="sh-input" bind:value={who} maxlength="300" placeholder={$t('growth.customers.ask.whoHint')} />
    </label>
    <label class="sh-field">
      {$t('growth.customers.ask.where')}
      <input class="sh-input" bind:value={where} maxlength="120" placeholder={$t('growth.customers.ask.whereHint')} />
    </label>
    <label class="sh-field">
      {$t('growth.customers.ask.count')}
      <select class="sh-input" bind:value={count}>
        {#each COUNTS as c (c)}<option value={c}>{c}</option>{/each}
      </select>
    </label>
  </div>
  <p class="gr-muted">{$t('growth.customers.ask.body')}</p>
  <AskClaude {prompt} primary />
</section>
