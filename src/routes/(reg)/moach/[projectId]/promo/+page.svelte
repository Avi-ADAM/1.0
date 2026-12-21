<!-- The overview: how the posts do, what is due to be measured, what is next, and the agent. -->
<script lang="ts">
  import { toast } from 'svelte-sonner';
  import { invalidate } from '$app/navigation';
  import { locale, t } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import { hostedKey } from '$lib/plugins/hosted/scope';
  import { PLATFORMS, dueCheckpoint, latest, num, totals, viewsByItem } from '$lib/plugins/hosted/promo/model';
  import { PROMO_KEY } from '$lib/plugins/hosted/promo/plugin';
  import CopyLine from '$lib/components/plugins/CopyLine.svelte';
  import Bars from '$lib/components/promo/Bars.svelte';
  import { bcp47, day } from '$lib/components/promo/format';

  let { data } = $props();

  let base = $derived(`/moach/${data.projectId}/promo`);
  let promo = $derived(data.promo);
  let sums = $derived(totals(promo.items, promo.pubs, promo.snaps));
  let nf = $derived(new Intl.NumberFormat(bcp47($locale), { notation: 'compact', maximumFractionDigits: 1 }));
  const TILES = ['views', 'publications', 'published', 'inPrep'] as const;

  let titles = $derived(new Map(promo.items.map((i) => [i.id, i.title])));
  let top = $derived(
    [...viewsByItem(promo.pubs, promo.snaps)]
      .filter(([, views]) => views > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([id, value]) => ({ key: id, label: titles.get(id) ?? id, value, member: true, href: `${base}/item/${encodeURIComponent(id)}` }))
  );
  let byPlatform = $derived(
    PLATFORMS.flatMap((p) => {
      const value = promo.pubs.filter((x) => x.platform === p).reduce((sum, x) => sum + (num(latest(x.id, promo.snaps)?.views) ?? 0), 0);
      return value ? [{ key: p, label: $t(`promo.platform.${p}`), value }] : [];
    }).sort((a, b) => b.value - a.value)
  );
  let due = $derived(
    promo.pubs.flatMap((p) => {
      const at = dueCheckpoint(p, promo.snaps);
      return at === null ? [] : [{ pub: p, at }];
    })
  );
  let next = $derived(
    promo.items
      .filter((i) => i.plannedOn && (i.status === 'prep' || i.status === 'ready' || i.status === 'idea'))
      .sort((a, b) => a.plannedOn!.localeCompare(b.plannedOn!))
      .slice(0, 5)
  );

  let pulling = $state(false);
  async function pullYoutube() {
    pulling = true;
    const res = await executeAction('refreshPromoYoutube', { projectId: String(data.projectId) }, { showErrorToast: false }).catch(() => null);
    pulling = false;
    if (res?.success) toast.success($t('promo.youtube.done', { count: res.data?.measured ?? 0 }));
    else toast.error($t('promo.youtube.failed'));
    await invalidate(hostedKey(data.projectId, PROMO_KEY));
  }
</script>

<svelte:head><title>{$t('promo.title')} · 1lev1</title></svelte:head>

{#snippet agent()}
  <section class="flex flex-col gap-3 rounded-2xl bg-surface2 p-5 sm:p-6">
    <h2 class="text-xl font-extrabold">{$t('promo.agent.title')}</h2>
    <p>{$t('promo.agent.text')}</p>
    <CopyLine text={$t('promo.agent.ask', { name: data.projectBase?.projectName ?? '' })} />
    <a class="link self-start" href="/me/settings/mcp">{$t('promo.agent.connect')}</a>
  </section>
{/snippet}

{#if !promo.items.length}
  <div class="flex flex-col gap-6">
    <section>
      <h2 class="text-xl font-extrabold">{$t('promo.empty.title')}</h2>
      <p class="mt-1 max-w-prose">{$t('promo.empty.text')}</p>
      <div class="mt-4 flex flex-wrap gap-3">
        <a class="btn gold" href="{base}/item/new">{$t('promo.empty.add')}</a>
        <a class="btn" href="{base}/import">{$t('promo.empty.import')}</a>
      </div>
    </section>
    {@render agent()}
  </div>
{:else}
  <div class="flex flex-col gap-7">
    <dl class="grid grid-cols-2 gap-5 lg:grid-cols-4">
      {#each TILES as tile (tile)}
        <div class="flex flex-col-reverse">
          <dt class="text-surfaceMuted">{$t(`promo.total.${tile}`)}</dt>
          <dd class="text-4xl font-extrabold tabular-nums">{nf.format(sums[tile])}</dd>
        </div>
      {/each}
    </dl>

    <div class="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
      <section class="rounded-2xl bg-surface2 p-5 sm:p-6">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 class="text-xl font-extrabold">{$t('promo.top')}</h2>
          {#if data.youtube && promo.pubs.some((p) => p.platform.startsWith('youtube'))}
            <button type="button" class="btn" disabled={pulling} onclick={pullYoutube}>{$t(pulling ? 'promo.youtube.pulling' : 'promo.youtube.pull')}</button>
          {/if}
        </div>
        {#if top.length}<Bars rows={top} />{:else}<p>{$t('promo.noNumbers')}</p>{/if}
        {#if byPlatform.length > 1}
          <h3 class="mb-3 mt-7 text-lg font-extrabold">{$t('promo.byPlatform')}</h3>
          <Bars rows={byPlatform} />
        {/if}
      </section>

      <div class="flex flex-col gap-5">
        <section class="rounded-2xl bg-surface2 p-5 sm:p-6">
          <h2 class="text-xl font-extrabold">{$t('promo.due.title')}</h2>
          {#if due.length}
            <ul class="mt-1 divide-y divide-surfaceLine">
              {#each due.slice(0, 8) as d (d.pub.id)}
                <li class="flex items-center justify-between gap-3 py-3">
                  <span class="min-w-0">
                    <b class="block break-words" dir="auto">{titles.get(d.pub.item) ?? d.pub.item}</b>
                    <span class="text-surfaceMuted">{$t(`promo.platform.${d.pub.platform}`)} · {$t('promo.due.day', { count: d.at })}</span>
                  </span>
                  <a class="link flex-none" href="{base}/item/{encodeURIComponent(d.pub.item)}#{encodeURIComponent(d.pub.id)}">{$t('promo.due.measure')}</a>
                </li>
              {/each}
            </ul>
            {#if due.length > 8}<p class="text-surfaceMuted">{$t('promo.due.more', { count: due.length - 8 })}</p>{/if}
          {:else}
            <p class="mt-2">{$t('promo.due.none')}</p>
          {/if}
        </section>
        {#if next.length}
          <section class="rounded-2xl bg-surface2 p-5 sm:p-6">
            <h2 class="text-xl font-extrabold">{$t('promo.next')}</h2>
            <ul class="mt-1 divide-y divide-surfaceLine">
              {#each next as i (i.id)}
                <li class="py-3">
                  <a class="font-bold hover:underline" dir="auto" href="{base}/item/{encodeURIComponent(i.id)}">{i.title}</a>
                  <span class="block text-surfaceMuted">{day(i.plannedOn, $locale)} · {$t(`promo.status.${i.status}`)}</span>
                </li>
              {/each}
            </ul>
          </section>
        {/if}
      </div>
    </div>
    {@render agent()}
  </div>
{/if}
