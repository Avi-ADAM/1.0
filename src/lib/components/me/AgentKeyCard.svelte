<script lang="ts">
  /**
   * "A key for my agent" (docs/inprogress/PLAN_DISCOVERY_NETWORK.md §6.2): one
   * key an outside AI agent with web access can hold to scout for the member.
   * It reads what the member seeks and hands in what it found — into the
   * member's own private box, and nothing else: no rikma, no wishes, no
   * conversations, no writing to anyone. The key is shown once.
   */
  import { t } from '$lib/translations';
  import SettingsRow from '$lib/components/settings/SettingsRow.svelte';

  const MCP_URL = 'https://api.1lev1.com/api/mcp';
  const REST_URL = 'https://www.1lev1.com/api/v1/opportunities';

  let raw = $state('');
  let busy = $state(false);
  let failed = $state(false);
  let copied = $state('');

  async function mint() {
    busy = true;
    failed = false;
    try {
      const res = await fetch('/api/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purpose: 'opportunities' })
      });
      if (!res.ok) throw new Error(String(res.status));
      raw = (await res.json()).raw ?? '';
      if (!raw) throw new Error('no key');
    } catch {
      failed = true;
    } finally {
      busy = false;
    }
  }

  async function copy(text: string, which: string) {
    try {
      await navigator.clipboard.writeText(text);
      copied = which;
      setTimeout(() => (copied = ''), 1500);
    } catch {
      copied = '';
    }
  }
</script>

<SettingsRow title="🛰️ {$t('mcp.agentKey.title')}" desc={$t('mcp.agentKey.desc')}>
  <ul class="text-xs text-surfaceMuted space-y-1 list-disc ps-5">
    <li>{$t('mcp.agentKey.can')}</li>
    <li>{$t('mcp.agentKey.cannot')}</li>
  </ul>

  {#if raw}
    <p class="text-sm font-semibold text-surfaceInk mt-3">{$t('mcp.agentKey.once')}</p>
    <div class="mt-2 flex items-center gap-2">
      <code dir="ltr" class="flex-1 min-w-0 truncate rounded bg-black/5 px-2 py-1 text-xs">{raw}</code>
      <button type="button" class="text-xs underline text-goldink" onclick={() => copy(raw, 'key')}>
        {copied === 'key' ? $t('mcp.agentKey.copied') : $t('mcp.agentKey.copy')}
      </button>
    </div>
    <p class="text-xs text-surfaceMuted mt-3">{$t('mcp.agentKey.whereMcp')}</p>
    <div class="mt-1 flex items-center gap-2">
      <code dir="ltr" class="flex-1 min-w-0 truncate rounded bg-black/5 px-2 py-1 text-xs">{MCP_URL}</code>
      <button type="button" class="text-xs underline text-goldink" onclick={() => copy(MCP_URL, 'mcp')}>
        {copied === 'mcp' ? $t('mcp.agentKey.copied') : $t('mcp.agentKey.copy')}
      </button>
    </div>
    <p class="text-xs text-surfaceMuted mt-3">{$t('mcp.agentKey.whereRest')}</p>
    <div class="mt-1 flex items-center gap-2">
      <code dir="ltr" class="flex-1 min-w-0 truncate rounded bg-black/5 px-2 py-1 text-xs">{REST_URL}</code>
      <button type="button" class="text-xs underline text-goldink" onclick={() => copy(REST_URL, 'rest')}>
        {copied === 'rest' ? $t('mcp.agentKey.copied') : $t('mcp.agentKey.copy')}
      </button>
    </div>
    <p class="text-xs text-surfaceMuted mt-3">{$t('mcp.agentKey.prompt')}</p>
  {:else}
    <button
      type="button"
      class="mt-3 rounded-full bg-barbi px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
      disabled={busy}
      onclick={mint}
    >
      {busy ? $t('mcp.agentKey.making') : $t('mcp.agentKey.make')}
    </button>
    <p class="text-xs text-surfaceMuted mt-2">{$t('mcp.agentKey.replaces')}</p>
  {/if}

  {#if failed}
    <p class="text-sm mt-2 text-red-600" role="alert">{$t('mcp.agentKey.failed')}</p>
  {/if}
</SettingsRow>
