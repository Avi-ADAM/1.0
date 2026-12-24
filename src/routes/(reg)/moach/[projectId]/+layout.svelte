<script>
  import { nameOf } from '$lib/translation/memberName';
  import { isRtl, t } from '$lib/translations';
  import { page, navigating } from '$app/state';
  import { goto, invalidate } from '$app/navigation';
  import { idPr } from '$lib/stores/idPr.js';
  import { moachBaseKey } from '$lib/stores/moachRealtime.js';
  import AuthorityBadge from '$lib/components/ui/AuthorityBadge.svelte';
  import RikmaRepoLink from '$lib/components/ui/RikmaRepoLink.svelte';
  import RikmaLinkRow from '$lib/components/rikmaLinks/RikmaLinkRow.svelte';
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
  import MoachDoors from '$lib/components/moach/MoachDoors.svelte';
  import AllToolsDrawer from '$lib/components/moach/AllToolsDrawer.svelte';
  import ToolOff from '$lib/components/moach/ToolOff.svelte';
  import { DOORS, toolFromPath } from '$lib/moach/nav';
  import { isToolOn, unreadToolset } from '$lib/plugins/toolset';
  import { isBusiness } from '$lib/stores/theme.js';
  import RikmaOrbit from '$lib/components/moach/RikmaOrbit.svelte';
  import RikmaChatPill from '$lib/components/moach/RikmaChatPill.svelte';
  import PresenceBar from '$lib/components/moach/PresenceBar.svelte';
  import GoldenMeetingMenu from '$lib/components/meetings/GoldenMeetingMenu.svelte';
  import RikmaKitchen from '$lib/components/moach/RikmaKitchen.svelte';
  import { RikmaPresence } from '$lib/realtime/presence.svelte';
  import { RikmaVoice } from '$lib/realtime/voice.svelte';
  import Dialog from '$lib/celim/ui/dialog.svelte';
  import { sendToSer } from '$lib/send/sendToSer.js';
  import { browser } from '$app/env';
  import { provideRikmaCurrency } from '$lib/money/context.svelte';
  import { acquireSpaceShadow } from '$lib/client/spaceShadow.svelte';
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
  /** The links the rikma named itself, without those kept in the library only. */
  let namedLinks = $derived((data.rikmaLinks ?? []).filter((l) => l.showTo !== 'library'));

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
  // it, not only on split. One session per rikma per tab.
  $effect(() => {
    const held = acquireSpaceShadow(projectId, { memberIds: () => data?.memberIds });
    return () => held?.release();
  });

  // What actions declare they changed (`realtime` scopes) about this rikma
  // re-reads what its tabs show. Re-subscribes when the layout moves to another
  // rikma (docs/done/PLAN_REALTIME_MIGRATION.md §3.4).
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
  // Derived, so a refreshed `data` with the same member in it changes nothing:
  // reading `data.uid` in the effects would leave and re-enter the rikma (and
  // cut a conversation) every time anything in it is re-read.
  let myUid = $derived(data.uid ? String(data.uid) : '');
  $effect(() => {
    const pid = projectId;
    const uid = myUid;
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

  // The rikma's kitchen: talking to whoever is here (PLAN_RIKMA_VOICE). Lives
  // in the layout, so a conversation goes on from tool to tool and ends when
  // the member leaves the rikma's pages.
  /** @type {RikmaVoice | null} */
  let voice = $state(null);
  $effect(() => {
    const pid = projectId;
    const uid = myUid;
    if (!browser || !pid || !uid) return;
    const v = new RikmaVoice(pid, uid);
    voice = v;
    const stop = untrack(() => v.start());
    return () => {
      stop();
      if (voice === v) voice = null;
    };
  });
  // It follows presence: whoever is seen sees who is in the kitchen; whoever
  // hides is out of it.
  $effect(() => {
    const v = voice;
    const status = presence?.status;
    if (!v) return;
    if (status === 'here') untrack(() => void v.look());
    else if (status === 'hidden') untrack(() => v.hide());
  });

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


  // Navigation (step 1 of the moach redesign, both themes): five doors plus
  // conversations, and an "all tools" drawer. Every tool keeps its route; the
  // model lives in $lib/moach/nav.ts.
  // The first-visit guide walks the header and then the doors — a new door
  // needs a `moach.tour.door.<id>` text in every locale.
  const tourSteps = [
    { id: 'badge', key: 'moach.tour.badge' },
    { id: 'tools', key: 'moach.tour.tools' },
    { id: 'members', key: 'moach.tour.members' },
    { id: 'create', key: 'moach.tour.create' },
    { id: 'nav', key: 'moach.tour.nav' },
    ...DOORS.map((d) => ({ id: `door-${d.id}`, key: `moach.tour.door.${d.id}` })),
    { id: 'allTools', key: 'moach.tour.allTools' },
    { id: 'help', key: 'moach.tour.help' }
  ];

  let activeTool = $derived(toolFromPath(currentPath));
  let pendingTool = $derived(
    navigating?.to?.url?.pathname ? toolFromPath(navigating.to.url.pathname) : null
  );
  // The personal theme's home page is the orbit: badge, members, doors as circles.
  let orbitHome = $derived(!$isBusiness && activeTool === 'main');
  /** Any other tool in the personal theme: the orbit docks into a strip. */
  let docked = $derived(!$isBusiness && !orbitHome);
  // The strip has room for seven faces; whoever is here now comes first.
  const DOCK_FACES = 7;
  let dockFaces = $derived.by(() => {
    const all = projectBase?.user_1s?.data ?? [];
    if (all.length <= DOCK_FACES) return { shown: all, more: 0 };
    /** @param {{ id: string | number }} u */
    const rank = (u) => (activeUserIds.has(String(u.id)) ? 0 : viewing.has(String(u.id)) ? 1 : 2);
    return {
      shown: [...all].sort((a, b) => rank(a) - rank(b)).slice(0, DOCK_FACES),
      more: all.length - DOCK_FACES
    };
  });
  /** How far face `i` of `n` drops from the top of the arc, in px. @param {number} i @param {number} n */
  const dockArc = (i, n) => (n < 3 ? 0 : Math.round(((2 * i) / (n - 1) - 1) ** 2 * 12));
  // Only what waits for the member gets a number, never a zero.
  let toolBadges = $derived({ votes: voteCount, wishes: wishCount });
  let toolsOpen = $state(false);

  // PLAN_PLUGINS: the tools this rikma has. A tool that was put away keeps its
  // route — what already runs in it must stay reachable — behind a card that
  // says so and offers to bring it back.
  let toolset = $derived(data.toolset ?? unreadToolset());
  /** The put-away tool the member chose to look at anyway. */
  let lookedInto = $state('');
  let toolIsOff = $derived(!isToolOn(toolset, activeTool) && lookedInto !== `${projectId}/${activeTool}`);

  // Who has a timer running now: the green ring on a face, and the business
  // header's "N working now".
  let activeUserIds = $derived(
    new Set(
      ($projectTimersStore[projectId]?.data?.timers?.data ?? [])
        .filter((tm) => tm.attributes?.isActive)
        .map((tm) => String(tm.attributes?.mesimabetahalich?.data?.attributes?.users_permissions_user?.data?.id ?? ''))
        .filter(Boolean)
    )
  );
  const RESTIME_KEYS = ['feh', 'sth', 'nsh', 'sevend'];
  /** The business header's phone menu: closes on a tap anywhere else. */
  /** @type {HTMLDetailsElement | null} */
  let moreMenu = $state(null);
  /** @param {MouseEvent} e */
  function closeMoreMenu(e) {
    if (moreMenu?.open && !moreMenu.contains(/** @type {Node} */ (e.target))) moreMenu.open = false;
  }

  const backToProjects = () => {
    idPr.set(null);
    goto('/moach');
  };
</script>


{#snippet rikmaLinks(/** @type {string} */ icon, /** @type {string} */ pad, /** @type {boolean} */ named = false)}
          {#if projectBase.discordlink}
            <a
              href={projectBase.discordlink}
              target="_blank"
              class="{pad} hover:bg-mturk rounded-full transition-colors"
              title="Discord"
            >
              <img
                src="https://res.cloudinary.com/love1/image/upload/v1662563246/discord-icon-svgrepo-com_d4vk6m.svg"
                class={icon}
                alt="Discord"
              />
            </a>
          {/if}
          {#if projectBase.linkToWebsite}
            <a
              href={projectBase.linkToWebsite}
              target="_blank"
              class="{pad} hover:bg-mturk rounded-full transition-colors text-barbi"
              title="Website"
            >
              <svg
                class={icon}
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
              class="{pad} hover:bg-mturk rounded-full transition-colors"
              title="Google Drive"
            >
              <img
                src="https://res.cloudinary.com/love1/image/upload/v1662560567/icon-google-drive-new_jxv2oz.avif"
                class={icon}
                alt="Google Drive"
              />
            </a>
          {/if}
          {#if projectBase.twiterlink}
            <a
              href={projectBase.twiterlink}
              target="_blank"
              class="{pad} hover:bg-white rounded-full transition-colors"
              title="Twitter"
            >
              <img
                src="https://visualpharm.com/assets/700/Twitter-595b40b65ba036ed117d4613.svg"
                class={icon}
                alt="Twitter"
              />
            </a>
          {/if}
          {#if projectBase.watsapplink}
            <a
              href={projectBase.watsapplink}
              target="_blank"
              class="{pad} hover:bg-white rounded-full transition-colors"
              title="WhatsApp"
            >
              <img
                src="https://tochat.be/whatsapp-icon-white.png"
                class={icon}
                alt="WhatsApp"
              />
            </a>
          {/if}
          {#if projectBase.fblink}
            <a
              href={projectBase.fblink}
              target="_blank"
              class="{pad} hover:bg-white rounded-full transition-colors"
              title="Facebook"
            >
              <img
                src="https://res.cloudinary.com/love1/image/upload/v1639258134/NicePng_oro-png_2336309_rkhbf8.png"
                class={icon}
                alt="Facebook"
              />
            </a>
          {/if}
          <RikmaLinkRow links={namedLinks} {icon} {pad} {named} />
          <button
            onclick={() => goto(`/project/${projectId}`)}
            class="{pad} hover:bg-white rounded-full transition-colors text-barbi"
            title={$t('moach.layout.publicProfile')}
          >
            <Pub />
          </button>
          <button
            onclick={() => goto(`/moach/${projectId}/look`)}
            class="{pad} hover:bg-white rounded-full transition-colors text-barbi"
            title={$t('rikmaLook.editor.title')}
            aria-label={$t('rikmaLook.editor.title')}
          >
            <!-- palette: the rikma's address & public look (PLAN_RIKMA_SUBDOMAINS) -->
            <svg class={icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 22a10 10 0 1 1 10-10c0 2.8-2.2 4-4 4h-2a2 2 0 0 0-1.5 3.3A1.6 1.6 0 0 1 12 22z" />
              <circle cx="7.5" cy="10.5" r="1.2" /><circle cx="12" cy="7.5" r="1.2" /><circle cx="16.5" cy="10.5" r="1.2" />
            </svg>
          </button>
          <button
            onclick={() => goto(`/moach/${projectId}/edit`)}
            class="{pad} hover:bg-mturk rounded-full transition-colors text-gold"
            title={$t('moach.layout.editDetails')}
          >
            <svg
              class={icon}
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
{/snippet}

{#snippet memberFaces(/** @type {string} */ size)}
          <div class="flex -space-x-2">
            {#each projectBase.user_1s?.data || [] as user (user.id)}
              {@const hasActiveTimer = activeUserIds.has(String(user.id))}
              {@const isViewing = viewing.has(String(user.id))}
              <button
                onclick={() => goto(`/user/${user.id}`)}
                class="relative transition-all duration-300 {hasActiveTimer
                  ? 'scale-110'
                  : ''}"
                title={`${$nameOf(user.attributes)}${hasActiveTimer ? ' ' + $t('moach.layout.activeNow') : ''}${isViewing ? ' · ' + $t('moach.presence.viewing') : ''}`}
              >
                <img
                  class="inline-block {size} rounded-full ring-2 transition-all duration-300 {hasActiveTimer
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
{/snippet}

<svelte:window onclick={closeMoreMenu} />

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

    <!-- `contents` keeps the doors sticky against the whole page; only the docked
         strip of a wide screen is a real row. -->
    <div class={docked ? 'contents lg:mx-auto lg:flex lg:max-w-7xl lg:items-center lg:gap-4 lg:px-4' : 'contents'}>
    {#if $isBusiness}
    <!-- Business: the whole header is one line (name, members, clock); the
         pulse below it carries what used to fill the screen above the fold. -->
    <!-- z-40: its "⋯" menu opens over the doors bar, which is z-30. -->
    <header class="relative z-40 px-4 pt-3">
      <div class="mx-auto flex max-w-7xl flex-col gap-2">
        <div class="flex items-center gap-3">
          <button
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold text-gold transition-colors hover:bg-white/10 hover:text-white"
            onclick={backToProjects}
            title={$t('moach.layout.back')}
            aria-label={$t('moach.layout.back')}
          >
            <svg class="h-5 w-5 rtl:-scale-x-100" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
            </svg>
          </button>
          <div class="flex min-w-0 items-center gap-3" data-moach-tour="badge">
            {#if projectBase.profilePic?.data?.attributes?.url}
              <img
                src={getImageUrl(projectBase.profilePic.data.attributes.url)}
                alt=""
                class="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-gold/40"
              />
            {:else}
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gold/15 text-lg font-black text-gold" aria-hidden="true">
                {(projectBase.projectName ?? '?').slice(0, 1)}
              </span>
            {/if}
            <div class="min-w-0 text-start">
              <h1 class="truncate text-lg font-black leading-tight text-gold" dir="auto">{projectBase.projectName}</h1>
              <p class="flex flex-wrap gap-x-2 text-xs text-slate-300">
                <span>{(projectBase.user_1s?.data?.length ?? 0) === 1
                  ? $t('moach.header.memberOne')
                  : $t('moach.header.members', { count: projectBase.user_1s?.data?.length ?? 0 })}</span>
                {#if activeUserIds.size}
                  <span class="text-green-400">· {$t('moach.header.workingNow', { count: activeUserIds.size })}</span>
                {/if}
                {#if RESTIME_KEYS.includes(projectBase.restime)}
                  <span>· {$t('moach.header.clock', { label: $t(`moach.header.restime.${projectBase.restime}`) })}</span>
                {/if}
              </p>
            </div>
          </div>
          <div class="ms-auto flex items-center gap-2">
            <div class="hidden items-center sm:flex" dir={$isRtl ? 'rtl' : 'ltr'} data-moach-tour="members">
              {@render memberFaces('h-7 w-7')}
            </div>
            <div class="hidden sm:block">
              <GoldenMeetingMenu
                {projectId}
                projectName={projectBase.projectName}
                memberIds={(projectBase.user_1s?.data ?? []).map((u) => u.id)}
              />
            </div>
            <div class="hidden items-center gap-0.5 sm:flex" data-moach-tour="tools">
              {@render rikmaLinks('w-5 h-5', 'p-1.5')}
            </div>
            <!-- Phone: the name keeps the line; links and the meeting fold into "⋯". -->
            <details class="relative sm:hidden" data-moach-tour="tools" bind:this={moreMenu}>
              <summary
                class="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-full border border-gold/60 text-lg leading-none text-gold [&::-webkit-details-marker]:hidden"
                aria-label={$t('moach.header.more')}
                title={$t('moach.header.more')}
              >⋯</summary>
              <div class="absolute end-0 top-full z-40 mt-2 flex w-max max-w-[80vw] flex-col items-center gap-3 rounded-2xl border border-gold/30 bg-slate-950/95 p-3 shadow-xl">
                <div class="flex flex-wrap items-center justify-center gap-1">
                  {@render rikmaLinks('w-6 h-6', 'p-2', true)}
                </div>
                <GoldenMeetingMenu
                  {projectId}
                  projectName={projectBase.projectName}
                  memberIds={(projectBase.user_1s?.data ?? []).map((u) => u.id)}
                />
              </div>
            </details>
            <button
              class="flex h-8 w-8 items-center justify-center rounded-full border border-gold text-sm font-bold text-gold transition-colors hover:bg-gold hover:text-barbi"
              onclick={startGuide}
              title={$t('moach.tour.helpBtn')}
              aria-label={$t('moach.tour.helpBtn')}
              data-moach-tour="help"
            >?</button>
          </div>
        </div>
      </div>
    </header>
    {:else if orbitHome}
    <!-- Personal home: the rikma is the badge with its members around it, and
         the doors are circles around or under them. -->
    <header class="relative z-10 px-4 pt-3">
      <div class="mx-auto flex max-w-7xl flex-col gap-3">
        <div class="relative z-20 flex items-start justify-between gap-2">
          <button
            class="flex h-10 w-10 shrink-0 items-center justify-center gap-1 rounded-full border border-gold text-gold transition-colors hover:bg-white/10 hover:text-white sm:w-auto sm:px-3"
            onclick={backToProjects}
            title={$t('moach.layout.back')}
            aria-label={$t('moach.layout.back')}
          >
            <svg class="h-5 w-5 rtl:-scale-x-100" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
            </svg>
            <span class="hidden text-sm font-medium sm:inline">{$t('moach.layout.back')}</span>
          </button>
          <div class="flex items-start gap-2">
            <div class="hidden lg:block">
              <GoldenMeetingMenu
                {projectId}
                projectName={projectBase.projectName}
                memberIds={(projectBase.user_1s?.data ?? []).map((u) => u.id)}
              />
            </div>
            <div class="hidden items-center gap-0.5 lg:flex" data-moach-tour="tools">
              {@render rikmaLinks('w-5 h-5', 'p-2')}
            </div>
            <button
              class="flex h-10 w-10 items-center justify-center rounded-full border border-gold text-sm font-bold text-gold transition-colors hover:bg-gold hover:text-barbi"
              onclick={startGuide}
              title={$t('moach.tour.helpBtn')}
              aria-label={$t('moach.tour.helpBtn')}
              data-moach-tour="help"
            >?</button>
          </div>
        </div>

        <!-- The corners of the ring are empty, so it rises between the buttons. -->
        <div class="-mt-10 lg:mt-0">
          <RikmaOrbit
            {projectId}
            projectName={projectBase.projectName ?? ''}
            logoSrc={getImageUrl(projectBase.profilePic?.data?.attributes?.url)}
            members={projectBase.user_1s?.data ?? []}
            uid={data.uid}
            {activeUserIds}
            {viewing}
            {toolBadges}
            pulse={page.data.pulse ?? null}
            imageUrl={getImageUrl}
            {toolset}
            onOpenTools={() => (toolsOpen = true)}
          />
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
        <div class="flex flex-wrap items-center justify-center gap-1 lg:hidden" data-moach-tour="tools">
          {@render rikmaLinks('w-6 h-6', 'p-2', true)}
        </div>
        {#if presence}
          <PresenceBar {presence} memberCount={projectBase.user_1s?.data?.length ?? 0} />
        {/if}
        <div class="lg:hidden">
          <GoldenMeetingMenu
            {projectId}
            projectName={projectBase.projectName}
            memberIds={(projectBase.user_1s?.data ?? []).map((u) => u.id)}
          />
        </div>
      </div>
    </header>
    {:else}
    <!-- Personal, inside a tool: the orbit docks. Small badge (back to the
         rikma's home) with the faces along it; what is not needed every day
         folds into "⋯". On a wide screen the doors stand on the same strip. -->
    <header class="relative z-40 px-4 pt-3 lg:shrink-0 lg:px-0 lg:pt-2">
      <div class="flex items-center gap-2 lg:gap-3">
        <button
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold text-gold transition-colors hover:bg-white/10 hover:text-white"
          onclick={backToProjects}
          title={$t('moach.layout.back')}
          aria-label={$t('moach.layout.back')}
        >
          <svg class="h-5 w-5 rtl:-scale-x-100" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
          </svg>
        </button>
        <a
          href="/moach/{projectId}/main"
          class="shrink-0 rounded-full max-lg:[zoom:0.6]"
          title={$t('moach.orbit.home')}
          aria-label={$t('moach.orbit.home')}
          data-moach-tour="badge"
        >
          <AuthorityBadge
            logoSrc={getImageUrl(projectBase.profilePic?.data?.attributes?.url)}
            projectName={projectBase.projectName}
            size={100}
          />
        </a>
        <div class="flex min-w-0 flex-1 flex-col gap-1.5">
          <div class="flex items-start" data-moach-tour="members">
            {#each dockFaces.shown as user, i (user.id)}
              {@const id = String(user.id)}
              {@const working = activeUserIds.has(id)}
              {@const here = viewing.has(id)}
              <a
                href="/user/{user.id}"
                class="relative -me-1.5 shrink-0 lg:mt-[var(--arc)]"
                style="--arc:{dockArc(i, dockFaces.shown.length)}px"
                title={`${$nameOf(user.attributes)}${working ? ' ' + $t('moach.layout.activeNow') : ''}${here ? ' · ' + $t('moach.presence.viewing') : ''}`}
              >
                <img
                  class="h-8 w-8 rounded-full object-cover {working ? 'ring-[3px] ring-green-400' : 'ring-2 ring-gold'}"
                  src={getImageUrl(user.attributes.profilePic?.data?.attributes?.url) ||
                    'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png'}
                  alt={$nameOf(user.attributes)}
                />
                {#if here}
                  <span
                    class="absolute -bottom-0.5 -end-0.5 h-3 w-3 rounded-full border-2 border-slate-900 bg-sky-400"
                    aria-hidden="true"
                  ></span>
                {/if}
              </a>
            {/each}
            {#if dockFaces.more}
              <a
                href="/project/{projectId}"
                class="ms-2.5 mt-2 text-xs font-bold text-gold hover:underline"
                title={$t('moach.orbit.allMembers')}
                aria-label={$t('moach.orbit.allMembers')}><span dir="ltr">+{dockFaces.more}</span></a
              >
            {/if}
          </div>
          <div class="flex items-center gap-1.5">
            <h1 class="min-w-0 max-w-40 truncate text-start text-sm font-black text-gold" dir="auto">{projectBase.projectName}</h1>
            <details class="relative shrink-0" data-moach-tour="tools" bind:this={moreMenu}>
              <summary
                class="flex h-7 w-7 cursor-pointer list-none items-center justify-center rounded-full border border-gold/60 text-base leading-none text-gold [&::-webkit-details-marker]:hidden"
                aria-label={$t('moach.header.more')}
                title={$t('moach.header.more')}
              >⋯</summary>
              <div class="absolute start-1/2 top-full z-40 mt-2 flex w-max max-w-[80vw] -translate-x-1/2 flex-col items-center gap-3 rounded-2xl border border-gold/30 bg-slate-950/95 p-3 shadow-xl rtl:translate-x-1/2">
                <div class="flex flex-wrap items-center justify-center gap-1">
                  {@render rikmaLinks('w-6 h-6', 'p-2', true)}
                </div>
                <GoldenMeetingMenu
                  {projectId}
                  projectName={projectBase.projectName}
                  memberIds={(projectBase.user_1s?.data ?? []).map((u) => u.id)}
                />
                {#if presence}
                  <PresenceBar {presence} memberCount={projectBase.user_1s?.data?.length ?? 0} />
                {/if}
              </div>
            </details>
            <button
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/60 text-xs font-bold text-gold transition-colors hover:bg-gold hover:text-barbi"
              onclick={startGuide}
              title={$t('moach.tour.helpBtn')}
              aria-label={$t('moach.tour.helpBtn')}
              data-moach-tour="help"
            >?</button>
          </div>
        </div>
      </div>
    </header>
    {/if}

    <!-- The doors live outside both headers so that on a phone they stay at the
         top of the screen while the header scrolls away; the bottom of the
         screen belongs to the site's own bar. On the orbit home the circles
         are the doors, so the row steps aside. -->
    <div class="moach-doors {orbitHome ? 'hidden' : ''} {docked ? 'lg:min-w-0 lg:flex-1' : ''} sticky top-0 z-30 border-b border-white/5 bg-slate-950/80 backdrop-blur-md sm:static sm:border-0 sm:bg-transparent sm:backdrop-blur-none">
      <div class="mx-auto max-w-7xl px-2 sm:px-4">
        <MoachDoors
          {projectId}
          projectName={projectBase.projectName ?? ''}
          {activeTool}
          {pendingTool}
          {toolBadges}
          orbs={docked}
          {toolset}
          onOpenTools={() => (toolsOpen = true)}
        />
      </div>
    </div>
    </div>

    <main class="max-w-7xl mx-auto p-4">
      {#if toolIsOff}
        {#key activeTool}
          <ToolOff
            {projectId}
            tool={activeTool}
            {toolset}
            onLook={() => (lookedInto = `${projectId}/${activeTool}`)}
          />
        {/key}
      {:else}
        {@render children()}
      {/if}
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
  {#if docked}
    <RikmaChatPill {projectId} projectName={projectBase.projectName ?? ''} />
  {/if}
  {#if voice && (presence?.status === 'here' || voice.status !== 'out')}
    <RikmaKitchen
      {voice}
      uid={myUid}
      members={projectBase.user_1s?.data ?? []}
      viewers={presence?.others.length ?? 0}
      imageUrl={getImageUrl}
    />
  {/if}
  <AllToolsDrawer {projectId} {activeTool} badges={toolBadges} {toolset} bind:open={toolsOpen} />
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
