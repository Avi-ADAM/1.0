<!-- One post on one network: its link, its latest numbers, its growth, and "add a measurement". -->
<script lang="ts">
  import { toast } from 'svelte-sonner';
  import { locale, t } from '$lib/translations';
  import { deleteRecord, saveRecords } from '$lib/plugins/hosted/client';
  import { PROMO_KEY } from '$lib/plugins/hosted/promo/plugin';
  import { planStats } from '$lib/plugins/hosted/promo/plan';
  import { METRICS, engagementRate, latest, num, seriesOf, today, type Metric, type Publication, type Snapshot } from '$lib/plugins/hosted/promo/model';
  import Growth from './Growth.svelte';
  import { bcp47, day, languageName } from './format';

  let { projectId, pub, snaps, canEdit }: { projectId: string; pub: Publication; snaps: readonly Snapshot[]; canEdit: boolean } = $props();

  const MAIN = ['views', 'likes', 'comments', 'shares', 'saves'] as const satisfies readonly Metric[];
  const MORE = METRICS.filter((m) => !(MAIN as readonly Metric[]).includes(m));

  let series = $derived(seriesOf(pub.id, snaps));
  let last = $derived(latest(pub.id, snaps));
  let rate = $derived(engagementRate(last));
  let nf = $derived(new Intl.NumberFormat(bcp47($locale)));
  let pct = $derived(new Intl.NumberFormat(bcp47($locale), { style: 'percent', maximumFractionDigits: 1 }));
  /** Only the numbers somebody measured have a column. */
  let columns = $derived(METRICS.filter((m) => series.some((s) => num(s[m]) !== null)));
  let video = $derived(pub.platform.startsWith('youtube') && /^[A-Za-z0-9_-]{11}$/.test(pub.externalId ?? '') ? pub.externalId : null);
  let name = $derived($t(`promo.platform.${pub.platform}`));

  let open = $state(false);
  let busy = $state(false);
  let measuredOn = $state(today());
  let values = $state<Partial<Record<Metric, number | null>>>({});

  async function measure(e: SubmitEvent) {
    e.preventDefault();
    const plan = planStats([{ publicationId: pub.id, measuredOn, ...values }], { items: [], pubs: [pub], snaps: [...snaps] }, 'manual');
    if (!plan.snaps.length) {
      toast.error($t('promo.post.needNumber'));
      return;
    }
    busy = true;
    const res = await saveRecords(projectId, PROMO_KEY, plan.snaps.map((data) => ({ kind: 'snap', data })));
    busy = false;
    if (!res.success) {
      toast.error($t('promo.saveFailed'));
      return;
    }
    toast.success($t('promo.saved'));
    values = {};
    open = false;
  }

  async function remove() {
    if (busy || !confirm($t('promo.post.confirmDelete'))) return;
    busy = true;
    const res = await deleteRecord(projectId, PROMO_KEY, 'pub', pub.id);
    busy = false;
    if (!res.success) toast.error($t('promo.saveFailed'));
  }
</script>

{#snippet number(m: Metric)}
  <label class="field">{$t(`promo.metric.${m}`)}<input type="number" min={m === 'followers' ? undefined : 0} step="any" inputmode="decimal" bind:value={values[m]} /></label>
{/snippet}

<article id={pub.id} class="scroll-mt-6 rounded-2xl bg-surface2 p-4 sm:p-5">
  <div class="flex items-start gap-4">
    {#if video}
      <img class="h-16 w-28 flex-none rounded-lg object-cover" src="https://i.ytimg.com/vi/{video}/mqdefault.jpg" alt="" width="112" height="64" loading="lazy" referrerpolicy="no-referrer" />
    {/if}
    <div class="min-w-0 flex-1">
      <h3 class="text-lg font-extrabold">{name} <span class="text-base font-normal text-surfaceMuted">{languageName(pub.lang, $locale)}</span></h3>
      <p class="text-surfaceMuted">
        {pub.publishedOn ? $t('promo.post.upOn', { date: day(pub.publishedOn, $locale) }) : $t('promo.post.noDate')}
        {#if pub.account}· <bdi>{pub.account}</bdi>{/if}
        {#if pub.paid}· {$t('promo.field.paid')}{/if}
      </p>
      {#if pub.url}<a class="link" href={pub.url} target="_blank" rel="noopener noreferrer">{$t('promo.post.open', { name })}</a>{/if}
    </div>
  </div>

  {#if last}
    <dl class="mt-4 flex flex-wrap gap-x-7 gap-y-3">
      {#each MAIN as m (m)}
        {#if num(last[m]) !== null}
          <div class="flex flex-col-reverse">
            <dt class="text-surfaceMuted">{$t(`promo.metric.${m}`)}</dt>
            <dd class="text-2xl font-extrabold tabular-nums">{nf.format(num(last[m])!)}</dd>
          </div>
        {/if}
      {/each}
      {#if rate !== null}
        <div class="flex flex-col-reverse">
          <dt class="text-surfaceMuted">{$t('promo.metric.engagement')}</dt>
          <dd class="text-2xl font-extrabold tabular-nums">{pct.format(rate)}</dd>
        </div>
      {/if}
    </dl>
    <p class="mt-1 text-surfaceMuted">{$t('promo.post.measuredOn', { date: day(last.measuredOn, $locale) })}</p>
    <div class="mt-3"><Growth snaps={series} label={name} /></div>
    <details class="mt-3">
      <summary class="cursor-pointer font-bold">{$t('promo.post.all', { count: series.length })}</summary>
      <div class="mt-2 overflow-x-auto">
        <table class="w-full tabular-nums">
          <thead>
            <tr class="text-surfaceMuted">
              <th class="py-1.5 pe-4 text-start font-bold" scope="col">{$t('promo.field.measuredOn')}</th>
              {#each columns as m (m)}<th class="py-1.5 pe-4 text-start font-bold" scope="col">{$t(`promo.metric.${m}`)}</th>{/each}
              <th class="py-1.5 text-start font-bold" scope="col">{$t('promo.field.source')}</th>
            </tr>
          </thead>
          <tbody>
            {#each series.toReversed() as s (s.id)}
              <tr class="border-t border-surfaceLine">
                <td class="whitespace-nowrap py-1.5 pe-4">{day(s.measuredOn, $locale)}</td>
                {#each columns as m (m)}<td class="py-1.5 pe-4">{num(s[m]) === null ? '' : nf.format(num(s[m])!)}</td>{/each}
                <td class="py-1.5">{$t(`promo.source.${s.source}`)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </details>
  {:else}
    <p class="mt-3">{$t('promo.post.noNumbers')}</p>
  {/if}

  {#if canEdit}
    {#if open}
      <form class="mt-4 flex flex-col gap-4 border-t border-surfaceLine pt-4" onsubmit={measure}>
        <p class="text-surfaceMuted">{$t('promo.post.totalsHint')}</p>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <label class="field">{$t('promo.field.measuredOn')}<input type="date" required max={today()} bind:value={measuredOn} /></label>
          {#each MAIN as m (m)}{@render number(m)}{/each}
        </div>
        <details>
          <summary class="cursor-pointer font-bold">{$t('promo.post.moreNumbers')}</summary>
          <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{#each MORE as m (m)}{@render number(m)}{/each}</div>
        </details>
        <div class="flex gap-4">
          <button type="submit" class="btn gold" disabled={busy}>{$t('promo.save')}</button>
          <button type="button" class="link" onclick={() => (open = false)}>{$t('promo.cancel')}</button>
        </div>
      </form>
    {:else}
      <div class="mt-4 flex flex-wrap items-center gap-4">
        <button type="button" class="btn" onclick={() => (open = true)}>{$t('promo.post.measure')}</button>
        <button type="button" class="link text-surfaceMuted" disabled={busy} onclick={remove}>{$t('promo.post.delete')}</button>
      </div>
    {/if}
  {/if}
</article>
