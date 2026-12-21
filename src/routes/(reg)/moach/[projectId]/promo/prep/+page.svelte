<!-- What is on its way: idea, in the making, ready. One press moves an item a step. -->
<script lang="ts">
  import { toast } from 'svelte-sonner';
  import { locale, t } from '$lib/translations';
  import { isPluginOn } from '$lib/plugins/toolset';
  import { saveRecords } from '$lib/plugins/hosted/client';
  import type { Item, Status } from '$lib/plugins/hosted/promo/model';
  import { PROMO_KEY } from '$lib/plugins/hosted/promo/plugin';
  import { day } from '$lib/components/promo/format';

  let { data } = $props();
  let base = $derived(`/moach/${data.projectId}/promo`);
  let on = $derived(isPluginOn(data.toolset, PROMO_KEY));
  const STEPS = ['idea', 'prep', 'ready'] as const;
  let busy = $state('');

  const inStep = (s: Status) =>
    data.promo.items
      .filter((i) => i.status === s)
      .sort((a, b) => (a.plannedOn ?? '9').localeCompare(b.plannedOn ?? '9') || a.title.localeCompare(b.title));

  async function move(item: Item, status: Status) {
    busy = item.id;
    const res = await saveRecords(data.projectId, PROMO_KEY, [{ kind: 'item', data: { ...item, status } }]);
    busy = '';
    if (!res.success) toast.error($t('promo.saveFailed'));
  }
</script>

<svelte:head><title>{$t('promo.tab.prep')} · {$t('promo.title')}</title></svelte:head>

<div class="grid items-start gap-5 md:grid-cols-3">
  {#each STEPS as step, at (step)}
    {@const items = inStep(step)}
    <section class="rounded-2xl bg-surface2 p-4 sm:p-5">
      <h2 class="flex items-baseline justify-between text-xl font-extrabold">
        {$t(`promo.status.${step}`)} <span class="text-base font-bold tabular-nums text-surfaceMuted">{items.length}</span>
      </h2>
      <ul class="mt-2 divide-y divide-surfaceLine">
        {#each items as i (i.id)}
          <li class="py-3">
            <a class="font-bold hover:underline" dir="auto" href="{base}/item/{encodeURIComponent(i.id)}">{i.title}</a>
            {#if i.plannedOn || i.owner}
              <p class="text-surfaceMuted">{day(i.plannedOn, $locale)}{#if i.plannedOn && i.owner}{' · '}{/if}{#if i.owner}<bdi>{i.owner}</bdi>{/if}</p>
            {/if}
            {#if on}
              <div class="mt-1 flex gap-4">
                {#if at < STEPS.length - 1}
                  <button type="button" class="link" disabled={busy === i.id} onclick={() => move(i, STEPS[at + 1])}>{$t(`promo.moveTo.${STEPS[at + 1]}`)}</button>
                {:else}
                  <a class="link" href="{base}/item/{encodeURIComponent(i.id)}#posts">{$t('promo.moveTo.published')}</a>
                {/if}
                {#if at > 0}<button type="button" class="link text-surfaceMuted" disabled={busy === i.id} onclick={() => move(i, STEPS[at - 1])}>{$t('promo.moveTo.back')}</button>{/if}
              </div>
            {/if}
          </li>
        {:else}
          <li class="py-3 text-surfaceMuted">{$t('promo.noneHere')}</li>
        {/each}
      </ul>
    </section>
  {/each}
</div>
