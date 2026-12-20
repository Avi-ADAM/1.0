<script lang="ts">
  /**
   * Meta Muse in one step: copy a message, paste it into a Muse chat.
   *
   * Muse builds a custom connector, registers itself with our OAuth server and
   * sends the member to sign in and approve on 1lev1's own consent screen. No
   * key or password passes through the chat (src/lib/mcp/museMessage.ts).
   * Disconnecting is revoking its key under Settings, like any other agent.
   */
  import { t } from '$lib/translations';
  import { museMessage } from '$lib/mcp/museMessage';

  let readOnly = $state(false);
  const message = $derived(museMessage({ readOnly }));
  let status = $state<'' | 'copied' | 'manual'>('');

  async function copy() {
    status = (await navigator.clipboard?.writeText(message).then(
      () => true,
      () => false
    ))
      ? 'copied'
      : 'manual';
  }
</script>

<p class="text-sm leading-relaxed m-0">{$t('mcp.muse.body')}</p>

<label class="flex items-start gap-2 text-sm cursor-pointer">
  <input
    type="checkbox"
    bind:checked={readOnly}
    onchange={() => (status = '')}
    class="mt-1 shrink-0 accent-barbi"
  />
  <span>{$t('mcp.muse.readOnly')}</span>
</label>

<button
  type="button"
  class="self-start rounded-full bg-barbi px-5 py-2.5 text-base font-bold text-white"
  onclick={copy}
>
  {status ? $t('mcp.muse.textAgain') : $t('mcp.muse.textButton')}
</button>

<div aria-live="polite">
  {#if status === 'copied'}
    <p class="text-sm font-semibold m-0">
      ✅ {$t('mcp.muse.textCopied')}
      <a dir="ltr" class="underline text-goldink" href="https://muse.ai" target="_blank" rel="noopener noreferrer"
        >muse.ai</a
      >
    </p>
  {:else if status === 'manual'}
    <p class="text-sm font-semibold m-0">{$t('mcp.muse.textManual')}</p>
    <textarea
      dir="ltr"
      readonly
      rows="9"
      aria-label={$t('mcp.muse.textButton')}
      class="mt-2 w-full rounded border border-goldink/40 bg-transparent p-2 font-mono text-xs"
      onfocus={(e) => e.currentTarget.select()}
      value={message}
    ></textarea>
  {/if}
</div>

<p class="text-xs opacity-75 m-0">{$t('mcp.muse.note')}</p>
