<!--
  /ask-your-agent - for whoever needs something complex and already works with
  an AI agent (docs/inprogress/PLAN_CONCIERGE_AGENT_DISCOVERY.md A8). The page
  is read twice: by the person, who copies one text into their agent, and by
  the agent itself, which finds the link format here and needs nothing else.
-->
<script>
  import { t, locale } from '$lib/translations';
  import { toast } from 'svelte-sonner';
  import { track } from '$lib/analytics/track.js';
  import { stashPrefill } from '$lib/home/intentPrefill.js';
  import { WISH_PREFILL_KEY } from '$lib/concierge/wishDraft.js';
  import AgentLanding from '$lib/components/agentPages/AgentLanding.svelte';

  let need = $state('');

  const linkFormat = $derived(`https://www.1lev1.com/wish/new?lang=${$locale || 'he'}&via=agent#title=TITLE&text=TEXT`);
  const prompt = $derived(
    $t('agentPages.ask.prompt', { need: need.trim() || '…', link: linkFormat })
  );

  async function copy() {
    track('agent_prompt_copy', { filled: need.trim().length > 0 });
    try {
      await navigator.clipboard.writeText(prompt);
      toast.success($t('agentPages.ask.copied'));
    } catch {
      toast.error($t('agentPages.copyFail'));
    }
  }
</script>

<AgentLanding kind="ask" path="/ask-your-agent" other="/get-found-by-ai">
  {#snippet action()}
    <label class="ap-label" for="need">{$t('agentPages.ask.needLabel')}</label>
    <textarea
      id="need"
      class="ap-field"
      rows="3"
      maxlength="280"
      dir={need ? 'auto' : undefined}
      bind:value={need}
      placeholder={$t('agentPages.ask.needPh')}
    ></textarea>
    <p class="ap-pre">{prompt}</p>
    <div class="ap-row">
      <button type="button" class="ap-btn" onclick={copy}>{$t('agentPages.ask.copy')}</button>
      <a href="/wish/new" onclick={() => stashPrefill(WISH_PREFILL_KEY, need)}>{$t('agentPages.ask.write')}</a>
    </div>
  {/snippet}
  {#snippet extra()}
    <p><a href="/plan/new">{$t('agentPages.plan')}</a></p>
    <h2>{$t('agentPages.ask.botTitle')}</h2>
    <p>{$t('agentPages.ask.botBody')}</p>
    <p class="ap-pre ap-code" dir="ltr">{linkFormat}</p>
    <a href="/mcp">{$t('agentPages.ask.mcp')}</a>
  {/snippet}
</AgentLanding>
