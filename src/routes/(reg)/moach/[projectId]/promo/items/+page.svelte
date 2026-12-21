<!-- Every item, with a search and a step filter. -->
<script lang="ts">
  import { locale, t } from '$lib/translations';
  import { STATUSES, viewsByItem, type Status } from '$lib/plugins/hosted/promo/model';
  import { bcp47, day } from '$lib/components/promo/format';

  let { data } = $props();
  let base = $derived(`/moach/${data.projectId}/promo`);
  let query = $state('');
  let status = $state<Status | ''>('');

  let views = $derived(viewsByItem(data.promo.pubs, data.promo.snaps));
  let nf = $derived(new Intl.NumberFormat(bcp47($locale)));
  let rows = $derived.by(() => {
    const q = query.trim().toLowerCase();
    return data.promo.items
      .filter((i) => (status ? i.status === status : i.status !== 'archived'))
      .filter((i) => !q || [i.title, i.hook, i.audience, i.campaign, i.owner].some((x) => x?.toLowerCase().includes(q)))
      .sort((a, b) => (views.get(b.id) ?? 0) - (views.get(a.id) ?? 0) || a.title.localeCompare(b.title));
  });
  const platformsOf = (id: string) => [...new Set(data.promo.pubs.filter((p) => p.item === id).map((p) => p.platform))];
</script>

<svelte:head><title>{$t('promo.tab.items')} · {$t('promo.title')}</title></svelte:head>

<div class="grid gap-4 sm:grid-cols-[1fr_14rem]">
  <label class="field">{$t('promo.search')}<input type="search" dir="auto" bind:value={query} /></label>
  <label class="field"
    >{$t('promo.field.status')}
    <select bind:value={status}>
      <option value="">{$t('promo.allSteps')}</option>
      {#each STATUSES as s (s)}<option value={s}>{$t(`promo.status.${s}`)}</option>{/each}
    </select>
  </label>
</div>

<ul class="mt-5 divide-y divide-surfaceLine">
  {#each rows as i (i.id)}
    <li>
      <a class="flex items-center justify-between gap-4 py-3.5 hover:bg-surface2" href="{base}/item/{encodeURIComponent(i.id)}">
        <span class="min-w-0">
          <b class="block break-words" dir="auto">{i.title}</b>
          <span class="text-surfaceMuted">
            {$t(`promo.status.${i.status}`)} · {$t(`promo.type.${i.type}`)}
            {#each platformsOf(i.id) as p (p)}{` · ${$t(`promo.platform.${p}`)}`}{/each}
            {#if i.plannedOn && i.status !== 'published'}· {day(i.plannedOn, $locale)}{/if}
          </span>
        </span>
        {#if views.get(i.id)}
          <span class="flex-none text-end"><b class="block tabular-nums">{nf.format(views.get(i.id)!)}</b><span class="text-surfaceMuted">{$t('promo.metric.views')}</span></span>
        {/if}
      </a>
    </li>
  {:else}
    <li class="py-6">{$t(data.promo.items.length ? 'promo.noMatch' : 'promo.empty.title')}</li>
  {/each}
</ul>
