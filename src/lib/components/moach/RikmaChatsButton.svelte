<!--
  The rikma's conversations, one tap from anywhere in moach: its general
  conversation first (`ensureProjectForum`, created the first time someone
  opens it), then every thread of this rikma the member takes part in —
  missions, acts, decisions, profit splits, processes — newest first.

  The general conversation notifies on the socket only and reaches the absent
  through the daily digest (createChatMessage `intent`), so opening it here
  does not turn it into a source of email for thirty members.
-->
<script lang="ts">
  import { goto } from '$app/navigation';
  import { executeAction } from '$lib/client/actionClient';
  import { messagePreview } from '$lib/acts/agentTasks';
  import { nameOf } from '$lib/translation/memberName';
  import { t } from '$lib/translations';
  import { openChatDock } from '$lib/stores/pendMisMes.js';

  type ForumSummary = {
    id: string;
    kind: string;
    title: string;
    subtitle?: string;
    projectId: string | null;
    channel?: 'rikma' | null;
    updatedAt: string | null;
    lastMessage: { message: string; username: string; timestamp: string | null } | null;
  };

  // 'icon' is the round header button; 'door' is the labelled door in the moach nav row.
  let {
    projectId,
    projectName = '',
    variant = 'icon',
    triggerClass = '',
    inDock = false
  }: {
    projectId: string;
    projectName?: string;
    variant?: 'icon' | 'door';
    triggerClass?: string;
    /** On a wide screen, open a conversation in the floating panel and stay on this page. */
    inDock?: boolean;
  } = $props();

  let open = $state(false);
  let loading = $state(false);
  let failed = $state(false);
  let opening = $state(false);
  let forums = $state<ForumSummary[] | null>(null);
  let root = $state<HTMLElement | null>(null);

  let rikmaForum = $derived(forums?.find((f) => f.channel === 'rikma') ?? null);
  let threads = $derived((forums ?? []).filter((f) => f.channel !== 'rikma'));

  // The button outlives a move to another rikma: what it holds belongs to one.
  $effect(() => {
    void projectId;
    forums = null;
    failed = false;
    open = false;
  });

  async function load() {
    const pid = String(projectId);
    loading = true;
    failed = false;
    const res = await executeAction('getUserForums', { projectId: pid }, { skipUpdateStrategy: true }).catch(
      () => null
    );
    if (pid !== String(projectId)) return;
    loading = false;
    if (!res?.success) {
      failed = true;
      return;
    }
    forums = res.data?.forums ?? [];
  }

  // In the doors row the trigger sits inside a horizontally scrolling strip
  // that clips, and whose edges fade with a mask — which hides everything
  // outside the strip, a fixed panel included. The door variant therefore opens
  // its panel in the browser's top layer (popover), where no ancestor clips,
  // masks or re-anchors it, and places it under the trigger.
  let trigger = $state<HTMLElement | null>(null);
  let panelPos = $state('');
  function placePanel() {
    if (variant !== 'door' || !trigger) return;
    const r = trigger.getBoundingClientRect();
    const width = Math.min(352, window.innerWidth - 16);
    const left = Math.min(Math.max(8, r.left + r.width / 2 - width / 2), window.innerWidth - width - 8);
    panelPos = `position:fixed;top:${Math.round(r.bottom + 8)}px;left:${Math.round(left)}px;right:auto;bottom:auto;margin:0;width:${width}px`;
  }
  function topLayer(node: HTMLElement) {
    if (variant === 'door') node.showPopover?.();
  }

  function toggle() {
    open = !open;
    if (open) {
      placePanel();
      load();
    }
  }

  async function openRikmaForum() {
    if (rikmaForum) return go(rikmaForum.id);
    opening = true;
    const res = await executeAction('ensureProjectForum', { projectId: String(projectId) }).catch(() => null);
    opening = false;
    const id = res?.success ? (res.data?.forumId ?? null) : null;
    if (id) go(String(id));
    else failed = true;
  }

  const docks = () => inDock && window.innerWidth >= 1024;

  function go(id: string) {
    open = false;
    if (docks()) openChatDock(id, $t('common.rikmaChats.general', { name: projectName }));
    else goto(`/forum/${id}`);
  }

  function onThread(e: MouseEvent, forum: ForumSummary) {
    open = false;
    if (!docks() || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    openChatDock(forum.id, forum.title);
  }

  function onWindowClick(e: MouseEvent) {
    if (open && root && !root.contains(e.target as Node)) open = false;
  }

  function onKey(e: KeyboardEvent) {
    if (open && e.key === 'Escape') open = false;
  }

  function kindLabel(kind: string): string {
    return $t(`common.forumInbox.${kind}`) || kind;
  }
</script>

<svelte:window
  onclick={onWindowClick}
  onkeydown={onKey}
  onresize={() => open && placePanel()}
  onscroll={() => open && placePanel()}
/>

<div class="relative inline-flex" bind:this={root}>
  <button
    type="button"
    bind:this={trigger}
    onclick={toggle}
    class={variant === 'door' ? triggerClass : 'p-2 hover:bg-mturk rounded-full transition-colors text-gold'}
    title={$t('common.rikmaChats.button')}
    aria-label={$t('common.rikmaChats.button')}
    aria-expanded={open}
    aria-haspopup="dialog"
  >
    <svg class={variant === 'door' ? 'w-4 h-4' : 'w-6 h-6'} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      <path d="M8 9h8M8 13h5" />
    </svg>
    {#if variant === 'door'}<span>{$t('moach.nav.door.chats')}</span>{/if}
  </button>

  {#if open}
    <div
      use:topLayer
      popover={variant === 'door' ? 'manual' : undefined}
      style={variant === 'door' ? panelPos : undefined}
      class="{variant === 'door' ? 'z-50' : 'absolute top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] -translate-x-1/2 start-1/2 rtl:translate-x-1/2'} rounded-2xl border border-gold/40 bg-slate-950/95 p-3 text-start shadow-2xl shadow-black/50 backdrop-blur"
      role="dialog"
      aria-label={$t('common.rikmaChats.title')}
    >
      <p class="mb-2 text-sm font-black text-gold">{$t('common.rikmaChats.title')}</p>

      <button
        type="button"
        class="mb-2 flex w-full items-center gap-3 rounded-xl border border-barbi/50 bg-barbi/15 p-3 text-start transition-colors hover:bg-barbi/25 disabled:opacity-60"
        onclick={openRikmaForum}
        disabled={opening}
      >
        <span class="text-xl" aria-hidden="true">💬</span>
        <span class="min-w-0 flex-1">
          <span class="block truncate text-sm font-bold text-white">
            {$t('common.rikmaChats.general', { name: projectName })}
          </span>
          <span class="block truncate text-xs text-pink-100/70">
            {#if rikmaForum?.lastMessage}
              {$nameOf(rikmaForum.lastMessage)}: {messagePreview(rikmaForum.lastMessage.message)}
            {:else}
              {$t('common.rikmaChats.generalHint')}
            {/if}
          </span>
        </span>
      </button>

      {#if loading && !forums}
        <p class="py-3 text-center text-xs text-pink-100/70">{$t('common.loading')}</p>
      {:else if failed}
        <p class="py-3 text-center text-xs text-red-300">{$t('common.rikmaChats.failed')}</p>
      {:else if threads.length === 0}
        <p class="py-3 text-center text-xs text-pink-100/70">{$t('common.rikmaChats.empty')}</p>
      {:else}
        <ul class="max-h-80 space-y-1 overflow-y-auto">
          {#each threads as forum (forum.id)}
            <li>
              <a
                href="/forum/{forum.id}"
                onclick={(e) => onThread(e, forum)}
                class="flex items-start gap-2 rounded-xl p-2 transition-colors hover:bg-white/10"
              >
                <span class="min-w-0 flex-1">
                  <span class="flex items-center gap-2">
                    <span class="truncate text-sm font-bold text-white">{forum.title}</span>
                    <span class="shrink-0 rounded-full border border-barbi/40 bg-barbi/15 px-2 py-0.5 text-[10px] font-bold text-pink-100">
                      {kindLabel(forum.kind)}
                    </span>
                  </span>
                  {#if forum.lastMessage}
                    <span class="mt-0.5 block truncate text-xs text-pink-100/65">
                      {$nameOf(forum.lastMessage)}: {messagePreview(forum.lastMessage.message)}
                    </span>
                  {/if}
                </span>
              </a>
            </li>
          {/each}
        </ul>
      {/if}

      <a
        href="/forum?project={projectId}"
        onclick={() => (open = false)}
        class="mt-2 block rounded-xl border border-gold/30 p-2 text-center text-xs font-bold text-gold transition-colors hover:bg-gold/10"
      >
        {$t('common.rikmaChats.all')}
      </a>
    </div>
  {/if}
</div>
