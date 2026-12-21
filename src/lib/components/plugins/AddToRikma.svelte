<!--
  "Add to a rikma": the member's rikmas, and where the plugin stands in each.
  Adding is the same decision as any other change to a rikma's tools
  (`proposeRikmaTools`): at once in a rikma of one, a proposal otherwise.
-->
<script lang="ts">
  import { invalidateAll } from '$app/navigation';
  import { toast } from 'svelte-sonner';
  import { t } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import { voteHref } from '$lib/notices/links';
  import type { StoreRikma } from '$lib/server/plugins/store';

  let { plugin, tool, rikmas }: { plugin: string; tool: string; rikmas: StoreRikma[] | null } = $props();

  let busy = $state('');
  // The order never changes under the pointer: a row stays where it was after it is added.
  let list = $derived(rikmas ?? []);

  async function add(rikma: StoreRikma) {
    if (busy) return;
    busy = rikma.id;
    const res = await executeAction(
      'proposeRikmaTools',
      { projectId: rikma.id, changes: [{ op: 'on', key: plugin }] },
      { showErrorToast: false }
    ).catch(() => null);
    busy = '';
    if (res?.success) toast.success($t(res.data?.decisionId ? 'store.pick.proposed' : 'store.pick.added', { name: rikma.name }));
    else if (res?.error?.code === 'CONFLICT') toast.info($t('store.pick.already'));
    else toast.error($t(res?.error?.code === 'UNAVAILABLE' ? 'store.unavailable' : 'store.failed'));
    await invalidateAll();
  }
</script>

{#if rikmas === null}
  <p role="alert">{$t('store.unavailable')}</p>
{:else}
  <ul class="flex flex-col gap-1">
    {#each list as rikma (rikma.id)}
      <li class="flex min-h-[3.25rem] items-center justify-between gap-3">
        <span class="min-w-0 break-words font-bold" dir="auto">{rikma.name}</span>
        {#if rikma.on.includes(plugin)}
          <a class="flex-none font-bold text-goldink underline underline-offset-4" href="/moach/{rikma.id}/{tool}">{$t('store.pick.open')}</a>
        {:else if rikma.onTable[plugin]}
          <a class="flex-none font-bold text-goldink underline underline-offset-4" href={voteHref(rikma.id, 'decision', rikma.onTable[plugin])}
            >{$t('store.pick.onTable')}</a
          >
        {:else}
          <button
            type="button"
            class="min-h-[2.75rem] flex-none rounded-full bg-gold px-5 font-bold [font-family:inherit] text-slate-900 [.business_&]:bg-barbi [.business_&]:text-gold ring-1 ring-inset ring-black/10 transition hover:-translate-y-px hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-goldink disabled:opacity-60"
            disabled={!!busy}
            aria-label={$t('store.pick.addTo', { name: rikma.name })}
            onclick={() => add(rikma)}>{busy === rikma.id ? $t('store.pick.adding') : rikma.solo ? $t('store.pick.add') : $t('store.pick.propose')}</button
          >
        {/if}
      </li>
    {:else}
      <li class="text-surfaceMuted">
        {$t('store.pick.none')} <a class="font-bold text-goldink underline underline-offset-4" href="/moach">{$t('store.pick.create')}</a>
      </li>
    {/each}
  </ul>
  {#if list.some((r) => !r.solo)}<p class="mt-3 text-surfaceMuted">{$t('store.pick.explain')}</p>{/if}
{/if}
