<script lang="ts">
  import { projectsStore } from '$lib/stores/levStores';
  import { provideProjectCurrencies } from '$lib/money/context.svelte';
  import { t } from '$lib/translations';
  import { onMount } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { page } from '$app/state';
  import { lang } from '$lib/stores/lang.js';
  import KpiBar from '$lib/components/hub/KpiBar.svelte';
  import HubHeader from '$lib/components/hub/HubHeader.svelte';
  import UrgentVotePill from '$lib/components/hub/UrgentVotePill.svelte';
  import KindShortcut from '$lib/components/hub/KindShortcut.svelte';
  import CustomPurchaseCta from '$lib/components/hub/CustomPurchaseCta.svelte';
  import DemandMapTeaser from '$lib/components/hub/DemandMapTeaser.svelte';
  import ActionFeed from '$lib/components/hub/ActionFeed.svelte';
  import HubNotices from '$lib/components/hub/HubNotices.svelte';
  import HubSkeleton from '$lib/components/hub/HubSkeleton.svelte';
  import FirstSteps from '$lib/components/hub/FirstSteps.svelte';
  import DailyBrief from '$lib/components/hub/DailyBrief.svelte';
  import HubBriefSentence from '$lib/components/hub/HubBriefSentence.svelte';
  import Home from '$lib/components/hub/home/Home.svelte';
  import { nav } from '$lib/nav/state.svelte';

  // The heart shows cards from every rikma the member belongs to, each keeping
  // its books in its own currency (PLAN_MULTI_CURRENCY). One lookup for all of
  // them; a card passes its own projectId to <Money>.
  provideProjectCurrencies((pid) =>
    $projectsStore.find((p) => String(p.id) === String(pid))?.attributes?.currencyCode ?? null
  );

  /** @type {{ data: import('./$types').PageData }} */
  let { data } = $props();

  // Feed item type (= lev `ani` value) → icon + localized label.
  // The type doubles as the ?focus= param for the quantum deep-link.
  const feedIcons: Record<string, string> = {
    pends: '🤝',
    fiapp: '✅',
    askedm: '📦',
    wegets: '🔧',
    hachla: '⚖️',
    haluk: '💸',
    sheirutp: '🛍️'
  };

  let dir = $derived(($lang === 'he' || $lang === 'ar' ? 'rtl' : 'ltr') as 'rtl' | 'ltr');

  // On a desktop the single phone column left most of the screen empty. From
  // lg up the hub splits: what's on the member's table (status) in the main
  // column, where to go next (actions) in a sticky side column. Below lg the
  // order is the phone's, unchanged.
  const wide = new MediaQuery('min-width: 1024px', false);

  function toFeedItems(topFive: any[]) {
    return topFive.map((f: any) => {
      const typeLabel = f.type ? $t(`common.feedTypes.${f.type}`) : '';
      return {
        id: `${f.type}-${f.id}`,
        type: f.type,
        title: f.title || typeLabel,
        subtitle: f.title && typeLabel ? `${typeLabel} · ${f.projectName}` : f.projectName,
        icon: feedIcons[f.type] ?? '🗳️',
        href: `/lev?focus=${f.type}&project=${f.projectId}`,
        urgent: f.urgent
      };
    });
  }

  const shortcuts = $derived([
    { icon: '💗', label: $t('hub.nav.lev'),   href: '/lev',   badge: 0 },
    { icon: '🧠', label: $t('hub.nav.moach'), href: '/moach', badge: 0 },
    { icon: '👤', label: $t('hub.nav.me'),    href: '/me',    badge: 0 },
    // The candidacies I sent and the rikma has not answered — each with a way to withdraw.
    { icon: '📨', label: $t('hub.nav.myRequests'), href: '/lev?focus=myapp', badge: 0 },
    // What the member pasted and what their own agent found (PLAN_DISCOVERY_NETWORK stage 2).
    { icon: '🛰️', label: $t('hub.nav.opportunities'), href: '/hub/opportunities', badge: 0 }
  ]);

  // The menu carries the number this page opens with.
  $effect(() => {
    let live = true;
    data.streamed.summary.then(
      (s: { kpi: { votes: number } }) => live && (nav.waiting = s.kpi.votes),
      () => {}
    );
    return () => {
      live = false;
    };
  });

  onMount(() => {
    // Warm the lev stores while the user reads the hub — /lev is the main
    // destination from here and its full query takes a long time cold.
    // It waits for the hub's own streamed reads and then for idle time: the
    // browser is idle long before Strapi is, and the heart's query — the
    // heaviest on the site — used to start beside the hub's own and hold them
    // all back. Dynamically imported so the lev data pipeline stays out of
    // the hub bundle. initializeLevData dedupes against the lev page's own
    // load, so navigating mid-prefetch never doubles query 83.
    const schedule = (cb: () => void) =>
      typeof window.requestIdleCallback === 'function'
        ? window.requestIdleCallback(cb, { timeout: 4000 })
        : window.setTimeout(cb, 1500);

    let gone = false;
    const warmHeart = async () => {
      if (gone || !page.data.uid) return;
      try {
        const { initializeLevData } = await import('$lib/utils/levDataLoader');
        // Fetched again even when warm from an earlier visit: the hub is where
        // she comes back to see what is new, and a store that stays 'full' from
        // the last visit would show yesterday's items until a hard reload.
        // initializeLevData shares one in-flight query 83 with the lev page.
        await initializeLevData(page.data.uid, '', page.data.lang ?? 'he');
      } catch (e) {
        console.warn('[hub] lev prefetch failed:', e?.message);
      }
    };

    void Promise.allSettled(Object.values(data.streamed)).then(() => {
      if (!gone) schedule(warmHeart);
    });

    // Left before it started: /lev loads itself, any other page does not need it.
    return () => {
      gone = true;
    };
  });
</script>

<svelte:head>
  <title>{$t('nav.room.home')} · 1lev1</title>
</svelte:head>

<div {dir} class="hub-shell relative min-h-[100dvh] bg-night text-night-ink font-rubik overflow-hidden">
  <!-- Atmospheric gold glow anchored to the header -->
  <div class="glow pointer-events-none absolute inset-x-0 top-0 h-72" aria-hidden="true"></div>

  <main
    class="relative mx-auto w-full max-w-md lg:max-w-6xl px-4 lg:px-10 space-y-5 lg:space-y-7
           pt-[calc(env(safe-area-inset-top)+1.5rem)] lg:pt-10
           pb-[calc(env(safe-area-inset-bottom)+6rem)]"
  >
    {#if page.data.twoSides}
      <Home streamed={data.streamed} />
    {:else}
      <!-- TWO_SIDES=off: the home as it was. -->
      {#await data.streamed.summary}
        <HubSkeleton />
      {:then summary}
        {@const isNewUser =
          summary.kpi.votes +
            summary.kpi.urgent +
            summary.kpi.suggestions +
            summary.kpi.activePurchases +
            summary.kpi.activeSales ===
            0 && summary.topFive.length === 0}

        {#snippet firstSteps()}
          <div class="stagger" style="--i:1">
            <FirstSteps username={summary.username} />
          </div>
        {/snippet}

        {#snippet urgent()}
          {#if summary.kpi.urgent > 0}
            <div class="stagger" style="--i:1">
              <UrgentVotePill count={summary.kpi.urgent} href="/lev?focus=votes" />
            </div>
          {/if}
        {/snippet}

        <!-- What the member needs to know today, as sentences
             (PLAN_DISCOVERY_NETWORK §8.1). The five counters it replaces stay
             one tap away under "Details". -->
        {#snippet kpi()}
          <div class="stagger" style="--i:2">
            <HubBriefSentence {summary} brief={data.streamed.brief}>
              {#snippet details()}
                <KpiBar
                  votes={summary.kpi.votes}
                  urgent={summary.kpi.urgent}
                  suggestions={summary.kpi.suggestions}
                  activePurchases={summary.kpi.activePurchases}
                  activeSales={summary.kpi.activeSales}
                />
              {/snippet}
            </HubBriefSentence>
          </div>
        {/snippet}

        <!-- The daily brief (PLAN_DAILY_DIGEST): the same payload the morning
             digest is composed from. Streams in after the summary. -->
        {#snippet dailyBrief(i: number)}
          {#await data.streamed.brief then brief}
            {#if brief}
              <div class="stagger" style="--i:{i}">
                <DailyBrief payload={brief.payload} failed={brief.failed} />
              </div>
            {/if}
          {/await}
        {/snippet}

        {#snippet cta()}
          <div class="stagger" style="--i:3">
            <CustomPurchaseCta />
          </div>
        {/snippet}

        <!-- The public demand map is the recruitment engine — a new user sees
             what the community seeks and offers right now -->
        {#snippet demandMap(i: number)}
          {#await data.streamed.demand then demand}
            <div class="stagger" style="--i:{i}">
              <DemandMapTeaser {demand} />
            </div>
          {/await}
        {/snippet}

        {#snippet shortcutRow()}
          <section class="stagger" style="--i:4">
            <h2 class="section-title">{$t('hub.nav.shortcuts')}</h2>
            <div class="flex gap-3">
              {#each shortcuts as s (s.href)}
                <KindShortcut icon={s.icon} label={s.label} href={s.href} badge={s.badge} />
              {/each}
            </div>
          </section>
        {/snippet}

        <!-- What waits for the member, said as sentences (PLAN_SMART_NOTICES §6.3):
             the heart, the concierge and the deals in one list. The old feed stands
             in until the heart's items have loaded. -->
        {#snippet feed(i: number)}
          <section class="stagger" style="--i:{i}">
            <HubNotices pending={data.streamed.notices} deals={data.streamed.deals}>
              {#snippet header()}
                <h2 class="section-title">{$t('hub.nav.feed')}</h2>
              {/snippet}
              {#snippet fallback()}
                {#if summary.topFive.length > 0}
                  <ActionFeed items={toFeedItems(summary.topFive)} />
                {/if}
              {/snippet}
            </HubNotices>
          </section>
        {/snippet}

        <HubHeader username={summary.username} profilePic={summary.profilePic} />

        {#if wide.current}
          <div class="hub-cols">
            <div class="space-y-6 min-w-0">
              {#if isNewUser}
                {@render firstSteps()}
                <!-- A concierge customer can be "new" here and still have offers waiting. -->
                {@render feed(2)}
              {:else}
                {@render urgent()}
                {@render kpi()}
                {@render feed(3)}
                {@render dailyBrief(4)}
              {/if}
            </div>
            <aside class="hub-side space-y-6 min-w-0">
              {#if isNewUser}
                {@render dailyBrief(2)}
              {:else}
                {@render cta()}
              {/if}
              {@render demandMap(isNewUser ? 2 : 4)}
              {#if !isNewUser}
                {@render shortcutRow()}
              {/if}
            </aside>
          </div>
        {:else if isNewUser}
          {@render firstSteps()}
          {@render feed(2)}
          <!-- No votes yet does not mean nothing to say: suggestions and
               what's new can already be waiting -->
          {@render dailyBrief(2)}
          {@render demandMap(2)}
        {:else}
          {@render urgent()}
          {@render kpi()}
          {@render feed(3)}
          {@render dailyBrief(4)}
          {@render cta()}
          {@render demandMap(4)}
          {@render shortcutRow()}
        {/if}
      {:catch err}
        <p class="text-red-400 business-day:text-red-700 text-center p-8">{$t('common.pageLoadError', { message: err.message })}</p>
      {/await}
    {/if}
  </main>
</div>

<style>
  /* Soft radial gold haze behind the greeting — gives the dark canvas depth */
  .glow {
    background: radial-gradient(
      120% 80% at 50% 0%,
      rgba(179, 135, 40, 0.22) 0%,
      rgba(179, 135, 40, 0.06) 38%,
      transparent 70%
    );
  }
  :global(html.business) .glow {
    display: none;
  }

  /* Desktop: status column + a narrower sticky actions column */
  .hub-cols {
    display: grid;
    grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
    gap: 2rem;
    align-items: start;
  }
  .hub-side {
    position: sticky;
    top: 1.5rem;
  }

  .section-title {
    margin: 0 0 0.5rem;
    padding-inline: 0.25rem;
    font-size: 0.7rem;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: rgb(var(--night-ink-rgb) / max(0.4, var(--night-ink-min)));
  }

  /* Staggered entrance — each section eases up in sequence on load */
  .stagger {
    animation: rise 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
    animation-delay: calc(var(--i, 0) * 70ms);
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .stagger {
      animation: none;
    }
  }
</style>
