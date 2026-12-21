<!-- Numbers from a file: a network's own export, or the old video board. Shown before it is saved. -->
<script lang="ts">
  import { toast } from 'svelte-sonner';
  import { locale, t } from '$lib/translations';
  import { isPluginOn } from '$lib/plugins/toolset';
  import { saveRecords } from '$lib/plugins/hosted/client';
  import { PLATFORMS, onlyNew, planBoardImport, planCsvImport, readRows, today, type ImportPlan, type Platform } from '$lib/plugins/hosted/promo/model';
  import { PROMO_KEY } from '$lib/plugins/hosted/promo/plugin';

  let { data } = $props();
  let on = $derived(isPluginOn(data.toolset, PROMO_KEY));

  let source = $state('');
  let platform = $state<Platform>('youtube');
  let measuredOn = $state(today());
  let plan = $state.raw<ImportPlan | null>(null);
  let unknown = $state.raw<string[]>([]);
  let problem = $state('');
  let saved = $state(-1);
  let saving = $derived(saved >= 0);

  let total = $derived(plan ? plan.items.length + plan.pubs.length + plan.snaps.length : 0);

  async function pick(e: Event & { currentTarget: HTMLInputElement }) {
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    source = await file.text();
    preview();
  }

  function preview() {
    plan = null;
    problem = '';
    unknown = [];
    const have = { items: data.promo.items, pubs: data.promo.pubs };
    if (/^\s*[{[]/.test(source)) {
      try {
        plan = onlyNew(planBoardImport(JSON.parse(source)), have);
      } catch {
        problem = $t('promo.import.badJson');
        return;
      }
    } else {
      const read = readRows(source);
      unknown = read.unknown;
      plan = onlyNew(planCsvImport(read.rows, have, { platform, lang: $locale, measuredOn }), have);
    }
    if (!plan.items.length && !plan.pubs.length && !plan.snaps.length) {
      plan = null;
      problem = $t('promo.import.nothing');
    }
  }

  async function save() {
    if (!plan || saving) return;
    saved = 0;
    const records = [
      ...plan.items.map((d) => ({ kind: 'item', data: d })),
      ...plan.pubs.map((d) => ({ kind: 'pub', data: d })),
      ...plan.snaps.map((d) => ({ kind: 'snap', data: d }))
    ];
    const res = await saveRecords(data.projectId, PROMO_KEY, records, (done) => (saved = done));
    saved = -1;
    if (!res.success) {
      toast.error($t('promo.saveFailed'));
      return;
    }
    toast.success($t('promo.import.done', { count: records.length }));
    plan = null;
    source = '';
  }
</script>

<svelte:head><title>{$t('promo.tab.import')} · {$t('promo.title')}</title></svelte:head>

<div class="flex max-w-3xl flex-col gap-5">
  <div>
    <h2 class="text-xl font-extrabold">{$t('promo.import.title')}</h2>
    <p class="mt-1">{$t('promo.import.text')}</p>
  </div>
  <div class="grid gap-4 sm:grid-cols-2">
    <label class="field"
      >{$t('promo.import.platform')}
      <select bind:value={platform}>{#each PLATFORMS as p (p)}<option value={p}>{$t(`promo.platform.${p}`)}</option>{/each}</select>
    </label>
    <label class="field">{$t('promo.import.measuredOn')}<input type="date" bind:value={measuredOn} /></label>
  </div>
  <label class="field">{$t('promo.import.file')}<input type="file" accept=".csv,.tsv,.txt,.json,text/csv,application/json" onchange={pick} /></label>
  <label class="field">{$t('promo.import.paste')}<textarea dir="ltr" rows="7" spellcheck="false" bind:value={source}></textarea></label>
  <button type="button" class="btn self-start" disabled={!source.trim() || !on} onclick={preview}>{$t('promo.import.preview')}</button>

  {#if problem}<p role="alert" class="rounded-xl bg-surface2 p-4">{problem}</p>{/if}
  {#if plan}
    <section class="flex flex-col items-start gap-3 rounded-2xl bg-surface2 p-5" aria-live="polite">
      <p class="font-bold">{$t('promo.import.plan', { items: plan.items.length, posts: plan.pubs.length, numbers: plan.snaps.length })}</p>
      {#if plan.skipped}<p>{$t('promo.import.skipped', { count: plan.skipped })}</p>{/if}
      {#if unknown.length}<p>{$t('promo.import.unknown')} <bdi dir="ltr">{unknown.join(', ')}</bdi></p>{/if}
      <button type="button" class="btn gold" disabled={saving} onclick={save}>
        {saving ? $t('promo.import.saving', { done: saved, total }) : $t('promo.import.save')}
      </button>
    </section>
  {/if}
</div>
