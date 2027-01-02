<!--
  The rikma's latest conversation, floating over any of its tools (personal
  theme, wide screen; on a phone the doors row above is always in reach). A
  click opens it in the site's chat panel, so the page underneath stays. It
  sits above the bot bubble, and folds to a small round button.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { executeAction } from '$lib/client/actionClient';
  import { messagePreview } from '$lib/acts/agentTasks';
  import { realtimeBus } from '$lib/realtime/bus.svelte';
  import { isChatOpen, openChatDock } from '$lib/stores/pendMisMes.js';
  import { nameOf } from '$lib/translation/memberName';
  import { t } from '$lib/translations';

  type Forum = {
    id: string;
    title: string;
    channel?: string | null;
    lastMessage: { message: string; username: string } | null;
  };

  let { projectId, projectName = '' }: { projectId: string; projectName?: string } = $props();

  const FOLD_KEY = 'moachChatPill';
  let innerWidth = $state(0);
  let folded = $state(false);
  let last = $state.raw<Forum | null>(null);
  let wide = $derived(innerWidth >= 1024);

  onMount(() => {
    folded = localStorage.getItem(FOLD_KEY) === 'folded';
  });
  function fold(value: boolean) {
    folded = value;
    localStorage.setItem(FOLD_KEY, value ? 'folded' : 'open');
  }

  // Read once per rikma, and again when a message lands in any conversation.
  $effect(() => {
    const pid = String(projectId);
    if (!wide) return;
    let alive = true;
    last = null;
    async function load() {
      const res: any = await executeAction('getUserForums', { projectId: pid }, { skipUpdateStrategy: true }).catch(
        () => null
      );
      // Newest first; a failed read keeps what was shown.
      if (alive && res?.success) last = res.data?.forums?.find((f: Forum) => f.lastMessage) ?? null;
    }
    load();
    const stop = realtimeBus.subscribe(['forum:*'], load);
    return () => {
      alive = false;
      stop();
    };
  });

  let title = $derived(
    last?.channel === 'rikma' ? $t('common.rikmaChats.general', { name: projectName }) : (last?.title ?? '')
  );
</script>

<svelte:window bind:innerWidth />

{#if wide && last && !$isChatOpen}
  {@const forum = last}
  <div class="pill" class:folded>
    <button
      type="button"
      class="open"
      onclick={() => openChatDock(forum.id, title)}
      title={title}
      aria-label="{$t('moach.nav.door.chats')}: {title}"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        <path d="M8 9h8M8 13h5" />
      </svg>
      {#if !folded}
        <span class="text">
          <b dir="auto">{title}</b>
          <span dir="auto">{$nameOf(forum.lastMessage)}: {messagePreview(forum.lastMessage?.message)}</span>
        </span>
      {/if}
    </button>
    <button
      type="button"
      class="fold"
      onclick={() => fold(!folded)}
      aria-expanded={!folded}
      title={$t(folded ? 'common.chat.expand' : 'common.chat.minimize')}
      aria-label={$t(folded ? 'common.chat.expand' : 'common.chat.minimize')}>{folded ? '+' : '−'}</button
    >
  </div>
{/if}

<style>
  .pill {
    position: fixed;
    z-index: 40;
    bottom: calc(var(--rail-bottom) + 2.5rem);
    inset-inline-end: 1rem;
  }
  .open {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    max-width: 16rem;
    min-height: 3rem;
    padding: 0.4rem 0.8rem;
    border-radius: 9999px;
    border: 2px solid #4aa8ff;
    background: #0e0d0c;
    color: #ede5d8;
    text-align: start;
    box-shadow: 0 0 18px rgb(74 168 255 / 0.35);
  }
  .open:hover {
    box-shadow: 0 0 26px rgb(74 168 255 / 0.6);
  }
  .folded .open {
    width: 3rem;
    justify-content: center;
    padding: 0;
  }
  .open svg {
    flex-shrink: 0;
    width: 1.25rem;
    height: 1.25rem;
    color: #4aa8ff;
  }
  .text {
    display: grid;
    min-width: 0;
    font-size: 0.75rem;
    line-height: 1.35;
  }
  .text > * {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .text b {
    color: #b6dcff;
  }
  .fold {
    position: absolute;
    top: -0.6rem;
    inset-inline-start: -0.3rem;
    display: grid;
    place-items: center;
    width: 1.5rem;
    height: 1.5rem;
    border-radius: 9999px;
    border: 1px solid #4aa8ff;
    background: #0e0d0c;
    color: #b6dcff;
    font-size: 0.85rem;
    line-height: 1;
  }
  .open:focus-visible,
  .fold:focus-visible {
    outline: 2px solid #eee8aa;
    outline-offset: 2px;
  }
</style>
