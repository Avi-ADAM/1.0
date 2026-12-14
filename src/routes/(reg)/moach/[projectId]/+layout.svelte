<script>
  import { nameOf } from '$lib/translation/memberName';
  import { isRtl, t } from '$lib/translations';
  import { page, navigating } from '$app/state';
  import { goto, invalidate } from '$app/navigation';
  import { idPr } from '$lib/stores/idPr.js';
  import { moachBaseKey } from '$lib/stores/moachRealtime.js';
  import AuthorityBadge from '$lib/components/ui/AuthorityBadge.svelte';
  import RikmaRepoLink from '$lib/components/ui/RikmaRepoLink.svelte';
  import RikmaLicenseBadge from '$lib/components/ui/RikmaLicenseBadge.svelte';
  import Pub from '$lib/celim/icons/pub.svelte';
  import {
    projectTimersStore,
    fetchProjectTimers
  } from '$lib/stores/projectTimers.js';
  import { onMount } from 'svelte';
  import { setMoachStore } from '$lib/stores/moachStore.svelte.js';
  import MissionModal from '$lib/components/prPr/MissionModal.svelte';
  import TaskModal from '$lib/components/prPr/tasks/taskModal.svelte';
  import { untrack } from 'svelte';
  import { realtimeBus } from '$lib/realtime/bus.svelte';
  import { connectMoachRealtime } from '$lib/realtime/adapters/moach';
  import MoachTour from '$lib/components/moach/MoachTour.svelte';
  import RikmaChatsButton from '$lib/components/moach/RikmaChatsButton.svelte';
  import PresenceBar from '$lib/components/moach/PresenceBar.svelte';
  import GoldenMeetingMenu from '$lib/components/meetings/GoldenMeetingMenu.svelte';
  import { RikmaPresence } from '$lib/realtime/presence.svelte';
  import Dialog from '$lib/celim/ui/dialog.svelte';
  import { sendToSer } from '$lib/send/sendToSer.js';
  import { browser } from '$app/environment';
  import { provideRikmaCurrency } from '$lib/money/context.svelte';
  import { acquireSpaceShadow } from '$lib/client/spaceShadow.svelte';
  import { genesisStatus } from '$lib/space/genesis';
  import { refreshBundle } from '$lib/offline/bundle/refreshBundle';
  import { BundleRoom } from '$lib/offline/bundle/bundleRoom';

  let { children, data } = $props();
  const moachStore = setMoachStore();
  // Every amount on this rikma's pages is stored in its currency (PLAN_MULTI_CURRENCY D-C2).
  provideRikmaCurrency(() => data?.projectBase?.currencyCode);
  let projectId = $derived(page.params.projectId);

  function getImageUrl(url) {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
      return url;
    }
    const base = import.meta.env.VITE_URL || '';
    const cleanBase = base.endsWith('/') ? base.slice(0, -1) : base;
    const cleanUrl = url.startsWith('/') ? url : `/${url}`;
    return `${cleanBase}${cleanUrl}`;
  }

  // Count of open items awaiting a vote — drives the badge on the "votes" tab.
  // Count-only query (pagination meta), loaded after mount and refreshed on
  // vote socket events, so it never blocks the moach base load.
  let voteCount = $state(0);
  async function loadVoteCount() {
    if (!projectId) return;
    try {
      const res = await sendToSer({ pid: projectId }, 'getOpenVoteCounts', null, null, false, fetch);
      const a = res?.data?.project?.data?.attributes;
      // asks are nested per open_mission → sum across them.
      const askCount = (a?.open_missions?.data ?? []).reduce(
        (s, m) => s + (m?.attributes?.asks?.data?.length ?? 0),
        0
      );
      voteCount =
        (a?.pmashes?.data?.length ?? 0) +
        (a?.pendms?.data?.length ?? 0) +
        (a?.tosplits?.data?.length ?? 0) +
        (a?.decisions?.data?.length ?? 0) +
        (a?.askms?.data?.length ?? 0) +
        (a?.finiapruvals?.data?.length ?? 0) +
        askCount;
    } catch (e) {
      console.error('[MoachLayout] vote count failed', e);
    }
  }

  // Active incoming wishes (suggested/viewed, per the wishes page's "active"
  // filter) — drives the badge on the opportunities group.
  let wishCount = $state(0);
  async function loadWishCount() {
    if (!projectId) return;
    try {
      const res = await sendToSer(
        { projectId, limit: 100 },
        'getOpenWishCounts',
        null,
        null,
        false,
        fetch
      );
      const nodes = res?.data?.ratsonProposals?.data ?? [];
      wishCount = nodes.filter((n) => {
        const s = n?.attributes?.status_proposal || 'suggested';
        return s === 'suggested' || s === 'viewed';
      }).length;
    } catch (e) {
      console.error('[MoachLayout] wish count failed', e);
    }
  }

  let showGuideDialog = $state(false);
  let tourOpen = $state(false);

  function startGuide() {
    tourOpen = true;
  }
  let projectBase = $derived(data.projectBase);
  let currentPath = $derived(page.url.pathname);

  // Sync legacy store and seed cache whenever projectId changes.
  // untrack prevents updateProjectData's internal $state reads from becoming
  // effect dependencies, which would cause an infinite loop.
  $effect(() => {
    if (projectId) {
      idPr.set(projectId);
      if (data.projectBase) {
        untrack(() =>
          moachStore.updateProjectData(projectId, 'base', data.projectBase)
        );
      }
      fetchProjectTimers(projectId, fetch);
    }
  });
  // F1 (PLAN_S2_SUPPORTED_SERVER): the rikma's Space syncs on every page of
  // it, not only on split. One session per rikma per tab; null (and no
  // request at all) unless the Space is on for this rikma.
  let spaceShadow = $state(null);
  $effect(() => {
    const held = acquireSpaceShadow(projectId, { memberIds: () => data?.memberIds });
    spaceShadow = held?.session ?? null;
    return () => held?.release();
  });
  // The chain is in and has no opening snapshot yet: point at the panel on split.
  let spaceNeedsGenesis = $derived(
    !!spaceShadow &&
      spaceShadow.replica.state.status === 'synced' &&
      !genesisStatus(spaceShadow.projection) &&
      !currentPath.startsWith(`/moach/${projectId}/split`)
  );

  // What actions declare they changed (`realtime` scopes) about this rikma
  // re-reads what its tabs show. Re-subscribes when the layout moves to another
  // rikma (docs/inprogress/PLAN_REALTIME_MIGRATION.md §3.4).
  $effect(() => {
    const pid = projectId;
    if (!browser || !pid) return;
    return connectMoachRealtime(realtimeBus, pid, {
      refresh: (id, section) => moachStore.refresh(id, section),
      refreshBase: (id) => invalidate(moachBaseKey(id)),
      onVotes: () => loadVoteCount()
    });
  });

  // The green "working now" ring follows timers started and stopped by other
  // members: every timer action publishes `timer:<uid>` + `project:<pid>`.
  $effect(() => {
    const pid = projectId;
    if (!browser || !pid) return;
    return realtimeBus.subscribe(['timer:*'], (batch) => {
      if (batch.resync || batch.scopes.includes(`project:${pid}`)) fetchProjectTimers(pid, fetch);
    });
  });

  // Who is viewing this rikma right now — one presence per rikma, re-made when
  // the layout moves to another one. Shown as a mark on the member row below.
  /** @type {RikmaPresence | null} */
  let presence = $state(null);
  $effect(() => {
    const pid = projectId;
    const uid = data.uid;
    if (!browser || !pid || !uid) return;
    const p = new RikmaPresence(pid, uid);
    presence = p;
    const stop = p.start();
    return () => {
      stop();
      if (presence === p) presence = null;
    };
  });
  let viewing = $derived(new Set(presence?.others ?? []));

  // G2/G3 (PLAN_DISTRIBUTED_EXECUTION track G): keep this rikma's signed
  // bundle on the device, and hand it to another member's device that asks
  // while the server cannot give it. In the background, never in the way.
  $effect(() => {
    const pid = projectId;
    if (!browser || !pid) return;
    const room = new BundleRoom(String(pid));
    let alive = true;
    (async () => {
      await refreshBundle(String(pid));
      if (alive) await room.start();
    })();
    return () => {
      alive = false;
      room.stop();
    };
  });

  onMount(() => {
    const guideKey = `moachGuide_${projectId}`;
    if (!localStorage.getItem(guideKey)) {
      showGuideDialog = true;
    }

    loadVoteCount();
    loadWishCount();
  });


  // Two-tier navigation: 6 groups holding the original tab routes. URLs are
  // unchanged — only the nav is regrouped. 'edit' moved to the header pencil,
  // 'create' is the gold action pill at the start of the nav row.
  const groups = [
    // 'docs' = the rikma's shared library (PLAN_RIKMA_SHARED_INFO). It sits
    // beside 'main' because it is the rikma's own material — what it holds and
    // refers to — rather than work moving through it.
    // 'context' = what agents are handed about this rikma: the playbooks members
    // wrote and the door to connect one (PLAN_AGENT_WORK AW2) — the rikma's own
    // material too, read by machines.
    { id: 'main', label: 'main', tabs: ['main', 'docs', 'context'] },
    { id: 'work', label: 'work', tabs: ['progress', 'acts', 'kanban', 'gantt', 'timers', 'shifts'] },
    // 'api' = how work reaches this rikma from systems outside it — the same
    // group as the flows work moves along once it is here.
    // 'code' = the rikma's connected repositories (PLAN_CODE_RIKMA) — another
    // way work reaches it from outside, so it sits next to 'api'.
    { id: 'flows', label: 'flows', tabs: ['processes', 'chains', 'api', 'code'] },
    { id: 'money', label: 'money', tabs: ['sales', 'split', 'stipend', 'stakes'] },
    // 'open' = the rikma's own open missions/resources looking for partners.
    // It sits after 'wishes' so the group keeps its landing page (and its
    // incoming-wishes badge) unchanged.
    // 'resources' sits next to 'open' on purpose: one is what the rikma is
    // still looking for, the other is what it already holds and until when.
    // 'events' = webinars and open meetings the rikma runs to meet the people it
    // is looking for (PLAN_EVENTS_WEBINARS) — the same outward reach as 'demand'.
    { id: 'opps', label: 'opps', tabs: ['wishes', 'open', 'resources', 'demand', 'events'] },
    { id: 'votes', label: 'votes', tabs: ['votes', 'archive'] }
  ];

  // The first-visit guide walks the header and then the menu above, group by
  // group — a new group needs a `moach.tour.group.<id>` text in every locale.
  const tourSteps = [
    { id: 'badge', key: 'moach.tour.badge' },
    { id: 'tools', key: 'moach.tour.tools' },
    { id: 'members', key: 'moach.tour.members' },
    { id: 'create', key: 'moach.tour.create' },
    { id: 'nav', key: 'moach.tour.nav' },
    ...groups.map((g) => ({ id: `group-${g.id}`, key: `moach.tour.group.${g.id}` })),
    { id: 'help', key: 'moach.tour.help' }
  ];

  // /moach/{projectId}/{tab}[/...] — 'splits/[splitId]' belongs to the split tab
  function tabFromPath(path) {
    const seg = path?.split('/')[3];
    return seg === 'splits' ? 'split' : seg || 'main';
  }

  let activeTabId = $derived(tabFromPath(currentPath));
  let activeGroup = $derived(groups.find((g) => g.tabs.includes(activeTabId)) ?? null);

  let pendingTabId = $derived(
    navigating?.to?.url?.pathname ? tabFromPath(navigating.to.url.pathname) : null
  );
  let pendingGroupId = $derived(
    pendingTabId ? (groups.find((g) => g.tabs.includes(pendingTabId))?.id ?? null) : null
  );

  // Remember the last visited sub-tab per group (per project) so clicking a
  // group returns you where you were, not to its first tab.
  let lastTabs = $state({});
  $effect(() => {
    if (!browser || !projectId) return;
    try {
      lastTabs = JSON.parse(localStorage.getItem(`moachLastTabs_${projectId}`) || '{}');
    } catch {
      lastTabs = {};
    }
  });
  $effect(() => {
    if (!browser || !projectId || !activeGroup) return;
    const gid = activeGroup.id;
    const tid = activeTabId;
    untrack(() => {
      if (lastTabs[gid] !== tid) {
        lastTabs = { ...lastTabs, [gid]: tid };
        localStorage.setItem(`moachLastTabs_${projectId}`, JSON.stringify(lastTabs));
      }
    });
  });

  function groupHref(group) {
    const remembered = lastTabs[group.id];
    const tab = group.tabs.includes(remembered) ? remembered : group.tabs[0];
    return `/moach/${projectId}/${tab}`;
  }

  const backToProjects = () => {
    idPr.set(null);
    goto('/moach');
  };
</script>

{#if projectBase}
  <Dialog
    bind:showSaveDialog={showGuideDialog}
    dialogHeader={$t('moach.guide.header')}
    innerText={$t('moach.guide.text')}
    innerDialogButton={$t('moach.guide.yes')}
    clearButton={$t('moach.guide.no')}
    onSaveTimer={() => {
      showGuideDialog = false;
      localStorage.setItem(`moachGuide_${projectId}`, 'done');
      startGuide();
    }}
    onClearTimer={() => {
      showGuideDialog = false;
      localStorage.setItem(`moachGuide_${projectId}`, 'done');
    }}
  />
  <MoachTour steps={tourSteps} bind:open={tourOpen} />
  <div
    class="moach-layout min-h-screen text-barbi text-center overflow-x-clip scroll-smooth"
  >
    <div
      class="alli bg-[radial-gradient(circle_at_50%,theme(colors.slate.400),theme(colors.slate.500)_10%,theme(colors.slate.600)_20%,theme(colors.slate.800),theme(colors.slate.900),#19031d)]"
    ></div>

    <header class="p-4 relative z-10">
      <div class="max-w-7xl mx-auto flex flex-col gap-4">
        <div class="flex justify-center items-center w-full relative">
          <!-- Back button - positioned at top left -->
          <button
            class="absolute end-0 sm:end-4 top-0 flex items-center border border-gold gap-1 text-gold hover:text-white hover:bg-white/10 rounded-full p-2 transition-colors rtl:flex-row-reverse"
            onclick={backToProjects}
            title={$t('moach.layout.back')}
          >
            <svg class="w-5 h-5 rtl:-scale-x-100" viewBox="0 0 24 24" fill="currentColor">
              <path
                d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"
              />
            </svg>
            <span class="text-sm font-medium hidden sm:inline">{$t('moach.layout.back')}</span>
          </button>

          <div data-moach-tour="badge">
            <AuthorityBadge
              logoSrc={getImageUrl(projectBase.profilePic?.data?.attributes?.url)}
              projectName={projectBase.projectName}
              memberCount={projectBase.user_1s?.data?.length || 0}
              size={200}
            />
          </div>

          <!-- Help button - top right -->
          <button
            class="absolute start-0 sm:start-4 top-0 flex items-center justify-center w-8 h-8 rounded-full border border-gold text-gold hover:bg-gold hover:text-barbi transition-colors font-bold text-sm"
            onclick={startGuide}
            title={$t('moach.tour.helpBtn')}
            aria-label={$t('moach.tour.helpBtn')}
            data-moach-tour="help"
          >?</button>
        </div>

        {#if projectBase.githublink || projectBase.codeLicense}
          <div class="flex flex-col items-center gap-2">
            {#if projectBase.githublink}<RikmaRepoLink href={projectBase.githublink} />{/if}
            <RikmaLicenseBadge
              license={projectBase.codeLicense}
              openYears={projectBase.codeLicenseOpenYears}
              since={projectBase.codeLicenseSince}
            />
          </div>
        {/if}

        <div class="flex flex-row items-center justify-center gap-2" data-moach-tour="tools">
          {#if projectBase.discordlink}
            <a
              href={projectBase.discordlink}
              target="_blank"
              class="p-2 hover:bg-mturk rounded-full transition-colors"
              title="Discord"
            >
              <img
                src="https://res.cloudinary.com/love1/image/upload/v1662563246/discord-icon-svgrepo-com_d4vk6m.svg"
                class="w-6 h-6"
                alt="Discord"
              />
            </a>
          {/if}
          {#if projectBase.linkToWebsite}
            <a
              href={projectBase.linkToWebsite}
              target="_blank"
              class="p-2 hover:bg-mturk rounded-full transition-colors text-barbi"
              title="Website"
            >
              <svg
                class="w-6 h-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path
                  d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"
                />
              </svg>
            </a>
          {/if}
          {#if projectBase.drivelink}
            <a
              href={projectBase.drivelink}
              target="_blank"
              class="p-2 hover:bg-mturk rounded-full transition-colors"
              title="Google Drive"
            >
              <img
                src="https://res.cloudinary.com/love1/image/upload/v1662560567/icon-google-drive-new_jxv2oz.avif"
                class="w-6 h-6"
                alt="Google Drive"
              />
            </a>
          {/if}
          {#if projectBase.twiterlink}
            <a
              href={projectBase.twiterlink}
              target="_blank"
              class="p-2 hover:bg-white rounded-full transition-colors"
              title="Twitter"
            >
              <img
                src="https://visualpharm.com/assets/700/Twitter-595b40b65ba036ed117d4613.svg"
                class="w-6 h-6"
                alt="Twitter"
              />
            </a>
          {/if}
          {#if projectBase.watsapplink}
            <a
              href={projectBase.watsapplink}
              target="_blank"
              class="p-2 hover:bg-white rounded-full transition-colors"
              title="WhatsApp"
            >
              <img
                src="https://tochat.be/whatsapp-icon-white.png"
                class="w-6 h-6"
                alt="WhatsApp"
              />
            </a>
          {/if}
          {#if projectBase.fblink}
            <a
              href={projectBase.fblink}
              target="_blank"
              class="p-2 hover:bg-white rounded-full transition-colors"
              title="Facebook"
            >
              <img
                src="https://res.cloudinary.com/love1/image/upload/v1639258134/NicePng_oro-png_2336309_rkhbf8.png"
                class="w-6 h-6"
                alt="Facebook"
              />
            </a>
          {/if}
          <RikmaChatsButton {projectId} projectName={projectBase.projectName ?? ''} />
          <button
            onclick={() => goto(`/project/${projectId}`)}
            class="p-2 hover:bg-white rounded-full transition-colors text-barbi"
            title={$t('moach.layout.publicProfile')}
          >
            <Pub />
          </button>
          <button
            onclick={() => goto(`/moach/${projectId}/look`)}
            class="p-2 hover:bg-white rounded-full transition-colors text-barbi"
            title={$t('rikmaLook.editor.title')}
            aria-label={$t('rikmaLook.editor.title')}
          >
            <!-- palette: the rikma's address & public look (PLAN_RIKMA_SUBDOMAINS) -->
            <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 22a10 10 0 1 1 10-10c0 2.8-2.2 4-4 4h-2a2 2 0 0 0-1.5 3.3A1.6 1.6 0 0 1 12 22z" />
              <circle cx="7.5" cy="10.5" r="1.2" /><circle cx="12" cy="7.5" r="1.2" /><circle cx="16.5" cy="10.5" r="1.2" />
            </svg>
          </button>
          <button
            onclick={() => goto(`/moach/${projectId}/edit`)}
            class="p-2 hover:bg-mturk rounded-full transition-colors text-gold"
            title={$t('moach.layout.editDetails')}
          >
            <svg
              class="w-6 h-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
            </svg>
          </button>
        </div>

        <!-- Member Avatars with Timer Indicators -->
        <div
          class="flex items-center justify-center py-2"
          dir={$isRtl ? 'rtl' : 'ltr'}
          data-moach-tour="members"
        >
          <div class="flex -space-x-2">
            {#each projectBase.user_1s?.data || [] as user (user.id)}
              {@const projectTimerData = $projectTimersStore[projectId]?.data}
              {@const timers = projectTimerData?.timers?.data || []}
              {@const hasActiveTimer = timers.some(
                (t) =>
                  t.attributes?.mesimabetahalich?.data?.attributes
                    ?.users_permissions_user?.data?.id == user.id &&
                  t.attributes?.isActive
              )}
              {@const isViewing = viewing.has(String(user.id))}
              <button
                onclick={() => goto(`/user/${user.id}`)}
                class="relative transition-all duration-300 {hasActiveTimer
                  ? 'scale-110'
                  : ''}"
                title={`${$nameOf(user.attributes)}${hasActiveTimer ? ' ' + $t('moach.layout.activeNow') : ''}${isViewing ? ' · ' + $t('moach.presence.viewing') : ''}`}
              >
                <img
                  class="inline-block h-10 w-10 rounded-full ring-2 transition-all duration-300 {hasActiveTimer
                    ? 'ring-green-400 ring-4 shadow-lg shadow-green-400/50'
                    : 'ring-gold'}"
                  src={getImageUrl(user.attributes.profilePic?.data?.attributes?.url) ||
                    'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png'}
                  alt={$nameOf(user.attributes)}
                />
                {#if isViewing}
                  <!-- Viewing now (presence) — deliberately not green: green is a running timer. -->
                  <span
                    class="absolute -bottom-0.5 -end-0.5 h-3 w-3 rounded-full bg-sky-400 border-2 border-slate-900"
                    aria-hidden="true"
                  ></span>
                {/if}
                {#if hasActiveTimer}
                  <span class="absolute -top-1 -start-1 flex h-4 w-4">
                    <span
                      class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"
                    ></span>
                    <span
                      class="relative inline-flex rounded-full h-4 w-4 bg-green-500 border-2 border-white shadow-lg"
                    ></span>
                  </span>
                {/if}
              </button>
            {/each}
          </div>
        </div>
        {#if presence}
          <PresenceBar {presence} memberCount={projectBase.user_1s?.data?.length ?? 0} />
        {/if}
        <GoldenMeetingMenu
          {projectId}
          projectName={projectBase.projectName}
          memberIds={(projectBase.user_1s?.data ?? []).map((u) => u.id)}
        />

        <!-- Navigation: primary groups row + contextual sub-tabs row -->
        <div class="overflow-x-auto pt-2" dir={$isRtl ? 'rtl' : 'ltr'}>
          <nav
            class="flex w-max mx-auto items-center gap-1 sm:gap-2 border-b border-slate-500/60 px-2"
            data-moach-tour="nav"
          >
            <a
              data-moach-tour="create"
              href="/moach/{projectId}/create"
              class="flex items-center gap-1 my-1 px-4 py-1.5 rounded-full bg-gold text-slate-900 font-bold text-sm sm:text-base hover:bg-barbi hover:text-gold transition-colors whitespace-nowrap
              {activeTabId === 'create' ? 'ring-2 ring-white' : ''}
              {pendingTabId === 'create' ? 'animate-pulse opacity-70' : ''}"
            >
              <span class="text-lg leading-none">+</span>
              {$t('moach.layout.create')}
            </a>
            {#each groups as group (group.id)}
              {@const isGroupActive = activeGroup?.id === group.id}
              {@const badge =
                group.id === 'votes' ? voteCount : group.id === 'opps' ? wishCount : 0}
              <a
                data-moach-tour="group-{group.id}"
                href={groupHref(group)}
                class="relative px-3 sm:px-4 py-2 text-sm sm:text-lg font-bold whitespace-nowrap border-b-2 transition-colors
                {isGroupActive
                  ? 'text-gold border-gold'
                  : 'text-slate-300 border-transparent hover:text-gold'}
                {pendingGroupId === group.id ? 'animate-pulse opacity-70' : ''}"
              >
                {$t(`moach.layout.${group.label}`)}
                {#if badge > 0}
                  <span
                    class="absolute -top-1 -start-1 min-w-5 h-5 px-1 flex items-center justify-center rounded-full bg-barbi text-gold text-xs font-bold ring-2 ring-white shadow-lg animate-pulse"
                    title={$t(`moach.layout.${group.label}`)}
                  >
                    {badge}
                  </span>
                {/if}
              </a>
            {/each}
          </nav>
        </div>

        {#if activeGroup && activeGroup.tabs.length > 1}
          <div class="overflow-x-auto" dir={$isRtl ? 'rtl' : 'ltr'}>
            <div class="flex w-max mx-auto gap-2 py-1 px-2">
              {#each activeGroup.tabs as tabId (tabId)}
                <a
                  href="/moach/{projectId}/{tabId}"
                  class="px-3 py-1 rounded-full text-xs sm:text-sm border whitespace-nowrap transition-colors
                  {activeTabId === tabId
                    ? 'border-gold text-gold font-bold'
                    : 'border-slate-500 text-slate-300 hover:text-gold hover:border-gold'}
                  {pendingTabId === tabId ? 'animate-pulse opacity-70' : ''}"
                >
                  {$t(`moach.layout.${tabId}`)}
                </a>
              {/each}
            </div>
          </div>
        {/if}
      </div>
    </header>

    <main class="max-w-7xl mx-auto p-4">
      {#if spaceNeedsGenesis}
        <a
          href="/moach/{projectId}/split#space-genesis"
          class="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-surfaceLine bg-surface2 px-4 py-2 text-sm text-surfaceMuted"
        >
          <span>{$t('moach.space.genesisNotice')}</span>
          <span class="font-semibold text-surfaceInk">{$t('moach.space.genesisCta')}</span>
        </a>
      {/if}
      {@render children()}
    </main>
  </div>

  <MissionModal
    modal={moachStore.state.modal}
    {projectId}
    projectName={projectBase?.projectName ?? ''}
    missions={moachStore.state.projects[projectId]?.missions}
    onClose={() => moachStore.closeModal()}
    onMissionsLoaded={(data) => moachStore.updateProjectData(projectId, 'missions', data)}
  />
  <TaskModal
    act={moachStore.state.actModal.actData}
    open={moachStore.state.actModal.open}
    onClose={() => moachStore.closeActModal()}
  />
{:else}
  <div class="flex items-center justify-center h-screen">
    <div
      class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"
    ></div>
  </div>
{/if}

<style>
  .alli {
    z-index: -1;
    min-width: 100vw;
    min-height: 100vh;
    position: fixed;
    top: 0;
    inset-inline-end: 0;
  }

  .moach-layout :global(.sv) {
    width: 24px;
    height: 24px;
  }

</style>
