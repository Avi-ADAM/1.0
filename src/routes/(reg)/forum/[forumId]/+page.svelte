<script lang="ts">
  import { t } from '$lib/translations';
  import { goto, invalidate } from '$app/navigation';
  import { ArrowLeft, Copy } from '@lucide/svelte';
  import { toast } from 'svelte-sonner';
  import Diun from '$lib/components/lev/diun.svelte';
  import TimelineThread from '$lib/components/timeline/TimelineThread.svelte';
  import { forumStore } from '$lib/stores/forumStore';
  import type { TimelineSubject } from '$lib/timeline/subject';
  import type { SubjectTimeline } from '$lib/timeline/types';

  type ForumThread = {
    id: string;
    title: string;
    subtitle: string;
    projectId: string | null;
    projectName: string;
    projectPic: string | null;
    timeline: TimelineSubject | null;
    messages: any[];
    md: Record<string, any>;
    channel?: 'rikma' | null;
  };

  let {
    data
  }: {
    data: {
      forum: ForumThread;
      /** The subject's story, when this reader may see one here; else the plain conversation. */
      timeline: SubjectTimeline | null;
      uid: string;
      un: string;
    };
  } = $props();

  let clicked = $state(false);
  // The rikma's general conversation is named by the rikma, in the reader's language.
  let forumTitle = $derived(
    data.forum.channel === 'rikma'
      ? $t('common.forumInbox.rikmaChannelTitle', { name: data.forum.projectName || data.forum.title })
      : data.forum.title
  );
  let liveForum = $derived($forumStore[data.forum.id]);
  let messages = $derived(
    (liveForum?.messages?.length ?? 0) >= (data.forum.messages?.length ?? 0)
      ? (liveForum?.messages ?? [])
      : (data.forum.messages ?? [])
  );


  $effect(() => {
    if (data.timeline) return;
    const { id, title, messages: serverMessages, md } = data.forum;
    forumStore.update((current) => {
      const existing = current[id]?.messages ?? [];
      return {
        ...current,
        [id]: {
          id,
          subject: title,
          messages:
            existing.length > serverMessages.length ? existing : serverMessages,
          loading: false,
          md
        }
      };
    });
  });

  async function sendMessage(event: { why: string }) {
    const message = event.why?.trim();
    if (!message) return;

    const response = await fetch(`/api/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        actionKey: 'createChatMessage',
        params: {
          forumId: data.forum.id,
          message
        }
      })
    });
    const result = await response.json();

    if (!response.ok || !result.success) {
      toast.warning(result.error?.message || $t('common.forumThread.error'));
      clicked = false;
      return;
    }

    await invalidate(`app:forum:${data.forum.id}`);
    await invalidate('app:forums');
  }

  async function copyLink() {
    const url = new URL(
      `/forum/${data.forum.id}`,
      window.location.origin
    ).toString();
    await navigator.clipboard.writeText(url);
    toast.success($t('common.forumThread.copied'));
  }
</script>

<svelte:head>
  <title>{forumTitle} | Forums | 1lev1</title>
</svelte:head>

<div class="flex h-full min-h-[calc(100vh-3.5rem)] flex-col">
  <header
    class="flex items-center justify-between gap-3 border-b border-white/10 bg-slate-950/45 px-3 py-3 sm:px-4"
  >
    <div class="flex min-w-0 items-center gap-3">
      <button
        type="button"
        class="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-gold/40 bg-gold/10 text-gold transition hover:border-barbi hover:text-pink-100 lg:hidden"
        title={$t('common.forumThread.back')}
        aria-label={$t('common.forumThread.back')}
        onclick={() => goto('/forum')}
      >
        <ArrowLeft size={20} />
      </button>

      <div class="min-w-0">
        <h1 class="truncate text-lg font-black text-gold sm:text-xl">
          {forumTitle}
        </h1>
        <p class="truncate text-xs text-pink-100/65 sm:text-sm">
          {data.forum.subtitle || data.forum.projectName}
        </p>
      </div>
    </div>

    <button
      type="button"
      class="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.055] text-pink-100 transition hover:border-gold hover:text-gold"
      title={$t('common.forumThread.copy')}
      aria-label={$t('common.forumThread.copy')}
      onclick={copyLink}
    >
      <Copy size={18} />
    </button>
  </header>

  <div class="min-h-0 flex-1 p-2 sm:p-4">
    {#if data.timeline && data.forum.timeline && data.forum.projectId}
      {#key data.forum.id}
        <TimelineThread
          forumId={String(data.forum.id)}
          projectId={String(data.forum.projectId)}
          subjectId={data.forum.timeline.id}
          uid={data.uid}
          timeline={data.timeline}
        />
      {/key}
    {:else}
      <Diun
        dont={true}
        ani="new-forum"
        rikmaName={data.forum.projectName || ''}
        smalldes={data.forum.subtitle || ''}
        nameChatPartner={forumTitle}
        mypos={true}
        bind:clicked
        pendId={data.forum.id}
        rect={true}
        profilePicChatPartner={data.forum.projectPic || '/favicon.ico'}
        nameMe={data.un || 'Me'}
        {messages}
        onRect={sendMessage}
      />
    {/if}
  </div>
</div>
