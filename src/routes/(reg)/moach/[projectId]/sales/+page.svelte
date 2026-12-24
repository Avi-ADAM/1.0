<script>
  const moachStore = getMoachStore();
  import Hamatanot from '$lib/components/prPr/hamatanot.svelte';
  import SalesShortcuts from '$lib/components/shop/SalesShortcuts.svelte';
  import { getMoachStore } from '$lib/stores/moachStore.svelte.js';
  import { page } from '$app/state';
  import { sendToSer } from '$lib/send/sendToSer.js';
  import { onMount } from 'svelte';
  import Spinner from '$lib/celim/Spinner.svelte';
  import { t } from '$lib/translations';
  import { normalizeExternalUrl } from '$lib/links/externalUrl';

  let { data } = $props();

  let projectId = $derived(page.params.projectId);
  let projectData = $derived(moachStore.state.projects[projectId]);
  let financials = $derived(projectData?.financials);
  let base = $derived(projectData?.base);
  // The rikma's own site, for "view on site" beside each product (PLAN_RIKMA_VISIBILITY S0).
  let siteUrl = $derived(normalizeExternalUrl(page.data.projectBase?.linkToWebsite ?? base?.linkToWebsite));

  let loading = $state(false);

  // The orders banner arrives streamed (+page.server.ts) — the page never waits for it.
  /** @type {{ kind: 'short' | 'toShip', count: number } | null} */
  let banner = $state(null);
  $effect(() => {
    const p = data.shopBanner;
    let live = true;
    Promise.resolve(p).then((b) => {
      if (live) banner = b ?? null;
    });
    return () => {
      live = false;
    };
  });

  // Enquiries waiting for an answer (PLAN_LEADS §4.4), streamed the same way.
  /** @type {{ count: number } | null} */
  let leadsBanner = $state(null);
  $effect(() => {
    const p = data.leadsBanner;
    let live = true;
    Promise.resolve(p).then((b) => {
      if (live) leadsBanner = b ?? null;
    });
    return () => {
      live = false;
    };
  });

  // Today's promotion prices, also streamed: a sale report starts from them.
  /** @type {Record<string, { price: number, listPrice: number, promotion: { id: string, name: string | null } }>} */
  let salePrices = $state({});
  $effect(() => {
    const p = data.salePrices;
    let live = true;
    Promise.resolve(p).then((s) => {
      if (live) salePrices = s ?? {};
    });
    return () => {
      live = false;
    };
  });

  /** Read the rikma's books into the store. False when they did not arrive. */
  async function readFinancials() {
    const res = await sendToSer({ pid: projectId }, 'getProjectFinancials', null, null, false, fetch);
    const books = res?.data?.project?.data?.attributes;
    if (books) moachStore.updateProjectData(projectId, 'financials', books);
    return !!books;
  }

  onMount(async () => {
    if (!moachStore.isDataFresh(projectId, 'financials')) {
      loading = true;
      try {
        await readFinancials();
      } finally {
        loading = false;
      }
    }
  });
</script>

<svelte:head>
  <title>{page.data.projectBase?.projectName ? `${page.data.projectBase.projectName} · ` : ''}{$t('shop.page.title')} · 1lev1</title>
</svelte:head>

<!-- Site orders, and the way into "manage sales" (PLAN_SHOP_CUSTOMER_EXPERIENCE §7.3).
     The API panel, the support page and donations moved to its "connect" tab. -->
{#snippet shortcuts()}
  <SalesShortcuts {projectId} {banner} leads={leadsBanner} />
{/snippet}

<div class="sales-page">
  {#if loading && !financials}
    <div class="sales-wait">
      {@render shortcuts()}
      <div class="flex justify-center p-12">
        <Spinner />
      </div>
    </div>
  {:else if financials}
    <Hamatanot
      {projectId}
      trili={financials.tosplits?.data || []}
      fmiData={financials.finnished_missions?.data || []}
      rikmashes={financials.rikmashes?.data || []}
      salee={financials.sales?.data || []}
      stipendPayments={financials.stipend_payments?.data || []}
      refresh={readFinancials}
      restime={base?.restime}
      projectUsers={base?.user_1s?.data || []}
      bmiData={financials.matanotofs?.data || []}
      uid={page.data.uid ?? null}
      {salePrices}
      {siteUrl}
      projectName={page.data.projectBase?.projectName ?? base?.projectName ?? ''}
      top={shortcuts}
    />
  {:else}
    <div class="sales-wait">{@render shortcuts()}</div>
  {/if}
</div>

<style>
  .sales-wait {
    padding: 12px 0;
  }
</style>
