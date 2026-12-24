<script>
  import { nameOf } from '$lib/translation/memberName';
  import { t } from '$lib/translations';
  import Money from '$lib/components/money/Money.svelte';
  const moachStore = getMoachStore();
  import { page } from '$app/state';
  import { getMoachStore } from '$lib/stores/moachStore.svelte.js';
  import { sendToSer } from '$lib/send/sendToSer.js';
  import { onMount } from 'svelte';
  import Spinner from '$lib/celim/Spinner.svelte';
  import { useRealtime } from '$lib/realtime/bus.svelte';
  import { batchTouchesRikma } from '$lib/realtime/routing';

  let projectId = $derived(page.params.projectId);
  let splitId = $derived(page.params.splitId);

  let split = $state(null);
  let loading = $state(true);

  async function reload() {
    try {
      const res = await sendToSer({ pid: projectId }, 'getProjectFinancials', null, null, false, fetch);
      split = res?.data?.project?.data?.attributes?.tosplits?.data?.find(s => s.id === splitId);
      if (split) {
        moachStore.updateEntity(projectId, splitId, split);
      }
    } finally {
      loading = false;
    }
  }

  onMount(reload);

  // Another member changed something this tab shows (docs/done/PLAN_REALTIME_MIGRATION.md, R5).
  useRealtime(['split:*', 'decision:tosplit:*'], (b) => {
    if (batchTouchesRikma(b, projectId)) reload();
  });

  let jsonLd = $derived(split ? {
    "@context": "https://schema.org",
    "@type": "MoachEntity",
    "entityType": "tosplit",
    "id": splitId,
    "projectId": projectId,
    "title": split.attributes.name,
    "status": split.attributes.finished ? "finished" : "open",
    "availableActions": [
      { "id": "confirmSplit", "label": "Confirm", "actionKey": "confirmSplit" },
      { "id": "rejectSplit", "label": "Reject", "actionKey": "rejectSplit" }
    ]
  } : null);
</script>

<svelte:head>
  {#if split}
    <title>{split.attributes.name} - Split</title>
    <meta name="moach:entity-type" content="tosplit" />
    <meta name="moach:entity-id" content={splitId} />
    <meta name="moach:project-id" content={projectId} />
    <script type="application/ld+json">
      {JSON.stringify(jsonLd)}
    </script>
  {/if}
</svelte:head>

<div class="split-entity-page space-y-6">
  {#if loading}
    <div class="flex justify-center p-12"><Spinner /></div>
  {:else if split}
    <header id="header" class="bg-white p-6 rounded-xl shadow-sm">
      <nav class="text-sm text-gray-500 mb-2">
        Moach > {projectId} > Splits
      </nav>
      <h1 class="text-2xl font-bold text-gray-900">{split.attributes.name}</h1>
      <div class="mt-2 text-primary font-bold">{split.attributes.prectentage}% Split</div>
    </header>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="lg:col-span-2 space-y-6">
        <section id="description" class="bg-white p-6 rounded-xl shadow-sm">
          <h2 class="text-lg font-bold mb-4 border-b pb-2">Calculated Shares</h2>
          <div class="space-y-3">
            {#each split.attributes.halukas?.data || [] as haluka}
              <div class="flex justify-between p-3 bg-gray-50 rounded">
                <span dir="auto">{haluka.attributes.recive_project?.data?.attributes?.projectName || $nameOf(haluka.attributes.userrecive?.data?.attributes)}</span>
                <span class="font-bold"><Money amount={haluka.attributes.amount} /></span>
              </div>
            {/each}
          </div>
        </section>
      </div>

      <div class="space-y-6">
        <aside id="actions" aria-label="actions" class="bg-white p-6 rounded-xl shadow-sm">
          <h2 class="text-lg font-bold mb-4 border-b pb-2">{$t('moach.splitDetail.actions')}</h2>
          <div class="space-y-3">
            <button class="w-full py-2 px-4 bg-primary text-white rounded-lg font-bold hover:opacity-90 transition-opacity">
              {$t('moach.splitDetail.confirm')}
            </button>
            <button class="w-full py-2 px-4 border border-red-500 text-red-500 rounded-lg font-bold hover:bg-red-50 transition-colors">
              {$t('moach.splitDetail.reject')}
            </button>
          </div>
        </aside>
      </div>
    </div>
  {:else}
    <div class="p-12 text-center text-gray-500">Split not found.</div>
  {/if}
</div>
