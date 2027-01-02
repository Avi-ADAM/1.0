<script>
  import { nameOf } from '$lib/translation/memberName';
  import { t } from '$lib/translations';
  import { getMoachStore } from '$lib/stores/moachStore.svelte.js';
  import { page } from '$app/state';
  import { sendToSer } from '$lib/send/sendToSer.js';
  import { onMount, untrack } from 'svelte';
  import Spinner from '$lib/celim/Spinner.svelte';
  import { lang } from '$lib/stores/lang.js';
  import pic from '$lib/celim/pic.js';
  import { memberShares, partnersIn, rikmaKey } from '$lib/revenue/memberShares';
  import { coverKeyOf, coverLine } from '$lib/revenue/coverView';
  import { executeAction } from '$lib/client/actionClient';
  import ContributionMap from '$lib/components/split/ContributionMap.svelte';
  import { useFormatMoney } from '$lib/money/context.svelte';
  import { isBusiness } from '$lib/stores/theme.js';
  import SharesPie from '$lib/components/split/SharesPie.svelte';
  import ShareCalculator from '$lib/components/split/ShareCalculator.svelte';
  import ValueBreakdown from '$lib/components/split/ValueBreakdown.svelte';
  import SplitsArchive from '$lib/components/prPr/SplitsArchive.svelte';
  import SplitCalendar from '$lib/components/split/SplitCalendar.svelte';
  import SpaceProjectionShadow from '$lib/components/consent/SpaceProjectionShadow.svelte';

  const moachStore = getMoachStore();
  const fmt = useFormatMoney();

  let projectId = $derived(page.params.projectId);
  let projectData = $derived(moachStore.state.projects[projectId]);
  let financials = $derived(projectData?.financials);
  let base = $derived(projectData?.base);

  let loading = $state(false);

  // Distinct in both themes and both modes; the slice, its rim, the legend
  // row and the breakdown rows all carry the same one.
  const COLORS = [
    'rgb(var(--no-pink-e11d74, 225 29 116))',
    '#2563eb',
    '#f59e0b',
    '#10b981',
    '#8b5cf6',
    '#ef4444',
    '#06b6d4',
    '#84cc16',
    '#f97316',
    '#a855f7'
  ];

  let users = $derived(base?.user_1s?.data || []);
  let fmiData = $derived(financials?.finnished_missions?.data || []);
  let rikmashes = $derived(financials?.rikmashes?.data || []);
  let stipendPayments = $derived(financials?.stipend_payments?.data || []);

  let shares = $derived(memberShares({ users, fmiData, rikmashes, stipendPayments, partners: partnersIn(rikmashes) }));

  /**
   * What earlier splits covered, by `user:<id>` / `rikma:<id>`. `null` where the
   * money goes by the shares alone; `undefined` until it is read, and when it
   * could not be: no amount is computed without it.
   * @type {Record<string, number> | null | undefined}
   */
  let covered = $state.raw(undefined);
  let coverFailed = $state(false);
  $effect(() => {
    const pid = String(projectId);
    let live = true;
    covered = undefined;
    coverFailed = false;
    executeAction('getSplitCover', { projectId: pid }, { showErrorToast: false, skipUpdateStrategy: true }).then((res) => {
      if (!live) return;
      if (res?.success) covered = res.data?.covered ?? null;
      else coverFailed = true;
    });
    return () => (live = false);
  });

  /** The rikma's members and the rikmas holding a share in it, largest share first, each with a colour and a face. */
  let members = $derived.by(() => {
    const urls = users.map((u) => {
      const p = u.attributes?.profilePic?.data?.attributes;
      return [u.id, p?.formats?.small?.url || p?.formats?.thumbnail?.url || p?.url || null];
    });
    // A picture two members share is a default silhouette, not a face — it
    // tells nobody apart, so those members get their initial instead.
    const seen = new Map();
    for (const [, url] of urls) if (url) seen.set(url, (seen.get(url) ?? 0) + 1);
    const picOf = new Map(
      urls.map(([id, url]) => [id, url && url !== pic && seen.get(url) === 1 ? url : null])
    );
    const partners = shares.partnerRows
      .filter((r) => r.total > 0)
      .map((r) => ({ uid: rikmaKey(r.pid), username: r.projectName, total: r.total, p: r.p, rikmaId: String(r.pid) }));
    return [...shares.rows, ...partners]
      .sort((a, b) => b.total - a.total)
      .map((r, i) => ({
        ...r,
        /** Brought, covered before and still missing; null where that is not known or not the rule. */
        line: covered ? coverLine(r.total, covered[coverKeyOf(r)]) : null,
        color: COLORS[i % COLORS.length],
        photo: picOf.get(r.uid) ?? null,
        initial: ($nameOf(r) || '?').trim().charAt(0).toUpperCase()
      }));
  });

  let hasValue = $derived(shares.net > 0);
  let active = $state(null);
  let selected = $state(null);

  // The personal theme shows the same shares as a map of who brought what; the
  // pie stays one tap away. The business theme keeps the pie.
  let wantPie = $state(false);
  let showMap = $derived(!$isBusiness && !wantPie);
  /** Whose card is open: the link that led here, else the reader. */
  let focus = $state(
    untrack(() => page.url.searchParams.get('member') ?? (page.data.uid ? String(page.data.uid) : null))
  );
  let running = $derived(projectData?.missions?.mesimabetahaliches?.data || []);
  /** @type {HTMLElement | null} */
  let breakdownEl = $state(null);
  // Missions in progress, drawn hollow: read once, through the tools' cache.
  $effect(() => {
    const pid = projectId;
    if (!showMap) return;
    untrack(() => {
      if (moachStore.isDataFresh(pid, 'missions')) return;
      sendToSer({ pid }, 'getProjectMissions', null, null, false, fetch)
        .then((res) => {
          const attrs = res?.data?.project?.data?.attributes;
          if (attrs) moachStore.updateProjectData(pid, 'missions', attrs);
        })
        .catch((e) => console.error('[split] missions failed', e));
    });
  });
  let logoSrc = $derived.by(() => {
    const url = page.data.projectBase?.profilePic?.data?.attributes?.url || '';
    if (!url || /^(https?:|data:)/.test(url)) return url;
    return `${(import.meta.env.VITE_URL || '').replace(/\/$/, '')}/${url.replace(/^\//, '')}`;
  });

  onMount(async () => {
    if (!moachStore.isDataFresh(projectId, 'financials')) {
      loading = true;
      try {
        const res = await sendToSer(
          { pid: projectId },
          'getProjectFinancials',
          null,
          null,
          false,
          fetch
        );
        if (res?.data?.project?.data?.attributes) {
          moachStore.updateProjectData(
            projectId,
            'financials',
            res.data.project.data.attributes
          );
        }
      } finally {
        loading = false;
      }
    }
  });
</script>

<svelte:head>
  <title>{page.data.projectBase?.projectName ? `${page.data.projectBase.projectName} · ` : ''}{$t('moach.layout.split')} · 1lev1</title>
</svelte:head>

<div class="split-page space-y-6">
  {#if loading && !financials}
    <div class="flex justify-center p-12">
      <Spinner />
    </div>
  {:else if financials}
    <!-- T2 (HANDOFF_DISTRIBUTED_DB): local projection beside the GraphQL data,
         shadow-only — renders nothing unless SPACE_SYNC_ENABLED. -->
    {#key projectId}
      <SpaceProjectionShadow {projectId} />
    {/key}

    {#if hasValue}
      {#snippet viewSwitch()}
        <div class="view-switch" role="group" aria-label={$t('moach.give.view')}>
          <button type="button" class:on={!wantPie} aria-pressed={!wantPie} onclick={() => (wantPie = false)}
            >{$t('moach.give.map')}</button
          >
          <button type="button" class:on={wantPie} aria-pressed={wantPie} onclick={() => (wantPie = true)}
            >{$t('moach.give.pie')}</button
          >
        </div>
      {/snippet}
      {#if showMap}
      <section class="give-map rounded-2xl p-3 shadow-sm sm:p-6">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2 text-start">
          <div>
            <h2 class="text-xl font-bold text-gold">{$t('moach.give.title')}</h2>
            <p class="text-sm text-slate-300">{$t('moach.split.totalValue')}: <b>{fmt(shares.net)}</b></p>
            {#if covered}<p class="mt-1 text-sm text-slate-300">{$t('moach.cover.rule')} {$t('moach.split.surplusShare')}</p>{/if}
          </div>
          {@render viewSwitch()}
        </div>
        <ContributionMap
          {projectId}
          projectName={page.data.projectBase?.projectName ?? ''}
          {logoSrc}
          {members}
          net={shares.net}
          others={shares.others}
          {fmiData}
          {rikmashes}
          {stipendPayments}
          {running}
          bind:focus
          onDetails={(uid) => {
            selected = uid;
            breakdownEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />
      </section>
      {:else}
      <section class="rounded-2xl border border-surfaceLine bg-surface text-surfaceInk text-start p-5 sm:p-6 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-xl font-bold text-surfaceInk">{$t('moach.split.shares')}</h2>
          {#if !$isBusiness}{@render viewSwitch()}{/if}
        </div>
        <p class="text-sm text-surfaceMuted mb-5">
          {$t('moach.split.sharesSub')}
          {#if covered}{$t('moach.cover.rule')} {$t('moach.split.surplusShare')}{/if}
        </p>
        <SharesPie {members} net={shares.net} others={shares.others} bind:active bind:selected />
      </section>
      {/if}

      <section class="rounded-2xl border border-surfaceLine bg-surface text-surfaceInk text-start p-5 sm:p-6 shadow-sm">
        <h2 class="text-xl font-bold text-surfaceInk mb-4">{$t('moach.split.calc')}</h2>
        <ShareCalculator {members} {shares} {covered} failed={coverFailed} salesHref="/moach/{projectId}/sales" />
      </section>

      <section
        bind:this={breakdownEl}
        class="scroll-mt-28 rounded-2xl border border-surfaceLine bg-surface text-surfaceInk text-start p-5 sm:p-6 shadow-sm"
      >
        <ValueBreakdown {members} {fmiData} {rikmashes} {stipendPayments} bind:selected />
      </section>
    {:else}
      <section class="rounded-2xl border border-dashed border-surfaceLine bg-surface text-surfaceInk p-8 text-center shadow-sm">
        <div class="empty-pie" aria-hidden="true"></div>
        <h2 class="text-xl font-bold text-surfaceInk mt-4">{$t('moach.split.emptyTitle')}</h2>
        <p class="text-sm text-surfaceMuted mt-2 max-w-md mx-auto">{$t('moach.split.emptyBody')}</p>
        <a href="/moach/{projectId}/open" class="empty-cta">{$t('moach.split.emptyCta')}</a>
      </section>
    {/if}

    <!-- When the rikma splits: its rule, the next split, the past ones (PLAN_SPLIT_SCHEDULE §5). -->
    {#key projectId}
      <SplitCalendar {projectId} myId={page.data.uid ?? null} />
    {/key}

    <SplitsArchive {projectId} />
  {/if}
</div>

<style>
  /* Dark in both modes, like the rikma's home it continues. */
  .give-map {
    border: 1px solid rgb(200 150 12 / 0.25);
    background: radial-gradient(circle at 50% 45%, rgb(255 0 146 / 0.13), rgb(200 150 12 / 0.05) 30%, transparent 62%), #0a0809;
  }
  .view-switch {
    display: inline-flex;
    padding: 3px;
    border-radius: 999px;
    background: #201d19;
    font-size: 0.85rem;
  }
  .view-switch button {
    min-height: 2rem;
    padding: 0.2rem 0.9rem;
    border-radius: 999px;
    color: #cfc6b6;
  }
  .view-switch .on {
    background: #eee8aa;
    color: #171512;
    font-weight: 700;
  }
  .empty-pie {
    width: 88px;
    height: 88px;
    margin: 0 auto;
    border-radius: 999px;
    border: 3px dashed var(--surface-line);
    background: conic-gradient(var(--surface-2) 0 100%);
  }
  .empty-cta {
    display: inline-block;
    margin-top: 1.25rem;
    padding: 0.55rem 1.1rem;
    border-radius: 999px;
    border: 1px solid var(--surface-accent);
    color: var(--surface-accent);
    font-weight: 700;
    font-size: 0.9rem;
  }
</style>
