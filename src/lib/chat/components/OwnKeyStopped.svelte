<script lang="ts">
  /**
   * The member's own AI key did not answer, so the chat stopped. Sending this one
   * message through the site's model is the member's own click, never automatic.
   */
  import { t } from '$lib/translations';
  import type { ChatSendOptions } from '$lib/types/chat';

  let {
    text,
    onAction
  }: { text: string; onAction: (text: string, options?: ChatSendOptions) => void } = $props();

  let sent = $state(false);

  function sendOnce() {
    sent = true;
    onAction(text, { platformOnce: true });
  }
</script>

<div class="mt-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-gray-800">
  <p>{$t('bot.ownKey.notSent')}</p>
  <div class="mt-2 flex flex-wrap items-center gap-3">
    <a href="/me/settings/ai" class="rounded-full bg-barbi px-3 py-1.5 font-semibold text-white">
      {$t('bot.ownKey.toSettings')}
    </a>
    {#if text}
      <button
        type="button"
        class="rounded-full border border-gray-400 bg-white px-3 py-1.5 font-semibold text-gray-800 disabled:opacity-60"
        disabled={sent}
        onclick={sendOnce}
      >
        {$t('bot.ownKey.sendOnce')}
      </button>
    {/if}
  </div>
  {#if text}<p class="mt-2 text-xs text-gray-600">{$t('bot.ownKey.sendOnceNote')}</p>{/if}
</div>
