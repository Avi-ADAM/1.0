<!--
  /get-found-by-ai - for a business owner whose customers now ask an AI agent
  (docs/inprogress/PLAN_CONCIERGE_AGENT_DISCOVERY.md A8). One field, their
  website, handed to /join/supplier, which already does the whole job. The page
  promises readability, never a recommendation or a ranking.
-->
<script>
  import { goto } from '$app/navigation';
  import { t } from '$lib/translations';
  import { track } from '$lib/analytics/track.js';
  import { SUPPLIER_PREFILL_KEY, stashPrefill } from '$lib/home/intentPrefill.js';
  import AgentLanding from '$lib/components/agentPages/AgentLanding.svelte';

  let site = $state('');

  /** @param {SubmitEvent} e */
  function start(e) {
    e.preventDefault();
    track('supplier_entry', { entry: 'agents' });
    stashPrefill(SUPPLIER_PREFILL_KEY, site);
    goto('/join/supplier');
  }
</script>

<AgentLanding kind="found" path="/get-found-by-ai" other="/ask-your-agent">
  {#snippet action()}
    <form onsubmit={start}>
      <label class="ap-label" for="site">{$t('agentPages.found.siteLabel')}</label>
      <input
        id="site"
        class="ap-field"
        type="text"
        inputmode="url"
        autocomplete="url"
        dir="ltr"
        bind:value={site}
        placeholder={$t('agentPages.found.sitePh')}
      />
      <div class="ap-row">
        <button type="submit" class="ap-btn">{$t('agentPages.found.submit')}</button>
        <a href="/join/supplier">{$t('agentPages.found.noSite')}</a>
      </div>
    </form>
  {/snippet}
</AgentLanding>
