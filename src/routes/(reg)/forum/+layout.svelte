<script lang="ts">
  import { nameOf } from '$lib/translation/memberName';
  import { isRtl, t } from '$lib/translations';
  import { page } from '$app/state';
  import { afterNavigate } from '$app/navigation';
  import { onMount } from 'svelte';
  import { toast } from 'svelte-sonner';
  import ForumInboxList from '$lib/components/forum/ForumInboxList.svelte';
  import { forumStore } from '$lib/stores/forumStore';

  type ForumSummary = {
    id: string;
    kind: string;
    title: string;
    subtitle: string;
    projectName: string;
    projectPic: string | null;
    lastMessage: {
      message: string;
      username: string;
      timestamp: string | null;
    } | null;
    unreadCount: number;
    href: string;
    channel?: 'rikma' | null;
    projectId?: string | null;
    messages?: any[];
    md?: Record<string, any>;
  };

  let {
    data,
    children
  }: {
    data: {
      inbox: Promise<{ forums: ForumSummary[]; loadError: string | null }>;
      uid: string;
      un: string;
    };
    children: import('svelte').Snippet;
  } = $props();

  let query = $state('');

  // The inbox streams in after the page. A re-read (a new message) keeps the
  // list on screen until the new one is here.
  let forums = $state.raw<ForumSummary[]>([]);
  let loadError = $state<string | null>(null);
  let inboxReady = $state(false);
  $effect(() => {
    let current = true;
    data.inbox
      .catch(() => ({ forums: [] as ForumSummary[], loadError: 'Failed to load forums' }))
      .then((inbox) => {
        if (!current) return;
        loadError = inbox.loadError;
        if (!inbox.loadError || !inboxReady) forums = inbox.forums;
        inboxReady = true;
        seedForums();
      });
    return () => {
      current = false;
    };
  });
  let lastBlockedUrl = '';

  let selectedId = $derived(page.params.forumId ? String(page.params.forumId) : null);
  let isThreadRoute = $derived(Boolean(selectedId));
  // `?project=<id>` — the moach chat button's "all of the rikma's conversations".
  let projectFilter = $derived(page.url.searchParams.get('project'));
  let filteredForums = $derived(
    forums.filter((forum) => {
      if (projectFilter && String(forum.projectId ?? '') !== projectFilter) return false;
      const needle = query.trim().toLowerCase();
      if (!needle) return true;
      return [
        forum.title,
        forum.subtitle,
        forum.projectName,
        forum.kind,
        forum.lastMessage?.message,
        $nameOf(forum.lastMessage)
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(needle);
    })
  );

  /** The rikma's general conversation is named by the rikma, in the reader's language. */
  function forumTitle(forum: ForumSummary) {
    return forum.channel === 'rikma'
      ? $t('common.forumInbox.rikmaChannelTitle', { name: forum.projectName || forum.title })
      : forum.title;
  }

  function seedMessages(forum: ForumSummary) {
    if (forum.messages?.length) return forum.messages;
    if (!forum.lastMessage) return [];
    return [
      {
        id: `last-${forum.id}`,
        message: forum.lastMessage.message,
        username: $nameOf(forum.lastMessage),
        pic: forum.projectPic || '/favicon.ico',
        timestamp: forum.lastMessage.timestamp,
        sentByMe: false,
        pending: false,
        what: true
      }
    ];
  }

  function seedForums() {
    forumStore.update((current) => {
      const updates: Record<string, any> = {};
      for (const forum of forums) {
        const id = String(forum.id);
        const seeded = seedMessages(forum);
        const existing = current[id]?.messages || [];
        updates[id] = {
          id,
          subject: forumTitle(forum),
          messages: existing.length > seeded.length ? existing : seeded,
          loading: false,
          md: forum.md || {}
        };
      }
      return { ...current, ...updates };
    });
  }

  function showBlockedNotice() {
    const currentUrl = page.url.toString();
    if (page.url.searchParams.get('forum') === 'blocked' && lastBlockedUrl !== currentUrl) {
      lastBlockedUrl = currentUrl;
      toast.warning($t('common.forumLayout.blocked'));
    }
  }

  afterNavigate(() => {
    seedForums();
    showBlockedNotice();
  });

  onMount(() => {
    seedForums();
    showBlockedNotice();
    // A new message re-runs the inbox and the open thread through their
    // `depends(rt:forum:…)` (PLAN_REALTIME_MIGRATION R6) — nothing to listen to here.
  });
</script>

<svelte:head>
  <title>{$t('common.forumLayout.title')} | 1lev1</title>
</svelte:head>

<div
  dir={$isRtl ? 'rtl' : 'ltr'}
  class="relative h-screen overflow-hidden bg-[radial-gradient(circle_at_top,theme(colors.slate.700),theme(colors.slate.900)_44%,#140116)] text-night-ink business-day:bg-none business-day:bg-night"
>
  <div class="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.08),transparent_32%,rgba(236,72,153,0.12))] business:hidden"></div>

  <main class="relative mx-auto grid h-full w-full max-w-7xl grid-cols-1 gap-4 p-3 sm:p-5 lg:grid-cols-[390px_minmax(0,1fr)]">
    <aside
      class="{isThreadRoute ? 'hidden lg:flex' : 'flex'} min-h-0 flex-col rounded-md border border-gold/25 business-day:border-night-line bg-slate-950/62 business-day:bg-white p-3 shadow-2xl shadow-fuchsia-950/30 business:shadow-none backdrop-blur-xl sm:p-4"
    >
      <header class="mb-4">
        <div class="flex items-end justify-between gap-3">
          <div>
            <h1 class="text-2xl font-black text-night-gold sm:text-3xl">{$t('common.forumLayout.title')}</h1>
            <p class="mt-1 text-sm text-pink-100/70 business-day:text-slate-600">{$t('common.forumLayout.subtitle')}</p>
          </div>
          <span class="rounded-full border border-barbi/50 bg-barbi/15 px-3 py-1 text-xs font-bold text-pink-50 business-day:text-slate-800">
            {inboxReady ? forums.length : '…'}
          </span>
        </div>
        <label class="mt-4 block">
          <span class="sr-only">{$t('common.forumLayout.search')}</span>
          <input
            bind:value={query}
            placeholder={$t('common.forumLayout.search')}
            class="w-full rounded-md border border-night-line/10 bg-night-card/[0.065] px-4 py-3 text-sm text-night-ink placeholder:text-pink-100/45 business-day:placeholder:text-slate-600 outline-none transition focus:border-gold/70 focus:ring-2 focus:ring-gold/25"
          />
        </label>
        {#if projectFilter}
          <p class="mt-3 flex items-center justify-between gap-2 rounded-md border border-gold/30 bg-gold/10 px-3 py-2 text-xs text-night-gold">
            <span>{$t('common.forumInbox.filtered')}</span>
            <a href="/forum" class="font-bold underline">{$t('common.forumInbox.showAll')}</a>
          </p>
        {/if}
        {#if loadError}
          <p class="mt-3 rounded-md border border-red-300/30 bg-red-500/10 px-3 py-2 text-sm text-red-100">
            {$t('common.forumLayout.loadError')}
          </p>
        {/if}
      </header>

      <div class="min-h-0 flex-1 overflow-y-auto ps-1 d">
        {#if inboxReady}
          <ForumInboxList forums={filteredForums} {selectedId} />
        {:else}
          <p class="py-8 text-center text-sm text-pink-100/70 business-day:text-slate-600">{$t('common.loading')}</p>
        {/if}
      </div>
    </aside>

    <section
      class="{isThreadRoute ? 'flex' : 'hidden lg:flex'} min-h-0 flex-col overflow-hidden rounded-md border border-night-line/10 bg-slate-950/50 business-day:bg-white shadow-2xl shadow-black/30 business:shadow-none backdrop-blur-xl"
    >
      {@render children()}
    </section>
  </main>
</div>
