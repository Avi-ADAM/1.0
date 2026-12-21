<!-- "It went up": a link is enough; the network is read from it. -->
<script lang="ts">
  import { toast } from 'svelte-sonner';
  import { t } from '$lib/translations';
  import { saveRecords } from '$lib/plugins/hosted/client';
  import { PROMO_KEY, webUrl } from '$lib/plugins/hosted/promo/plugin';
  import { planPublications } from '$lib/plugins/hosted/promo/plan';
  import { PLATFORMS, platformOfUrl, today, type Item, type Platform, type PromoData } from '$lib/plugins/hosted/promo/model';

  let { projectId, item, have }: { projectId: string; item: Item; have: PromoData } = $props();

  let open = $state(false);
  let busy = $state(false);
  let url = $state('');
  let account = $state('');
  let publishedOn = $state(today());
  let paid = $state(false);
  // Follows the link until the member picks another.
  let platform = $derived<Platform>(platformOfUrl(url) ?? 'youtube');

  async function add(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    if (url.trim() && !webUrl(url)) {
      toast.error($t('promo.post.badLink'));
      return;
    }
    busy = true;
    const plan = planPublications([{ itemId: item.id, platform, lang: item.lang, url, account, publishedOn, paid }], have);
    const res = await saveRecords(projectId, PROMO_KEY, [
      ...plan.items.map((data) => ({ kind: 'item', data })),
      ...plan.pubs.map((data) => ({ kind: 'pub', data }))
    ]);
    busy = false;
    if (!res.success) {
      toast.error($t('promo.saveFailed'));
      return;
    }
    toast.success($t('promo.saved'));
    url = '';
    account = '';
    paid = false;
    open = false;
  }
</script>

{#if open}
  <form class="flex flex-col gap-4 rounded-2xl bg-surface2 p-4 sm:p-5" onsubmit={add}>
    <h3 class="text-lg font-extrabold">{$t('promo.post.add')}</h3>
    <label class="field">{$t('promo.field.url')}<input type="url" dir="ltr" placeholder="https://" maxlength="1000" bind:value={url} /></label>
    <div class="grid grid-cols-2 gap-4">
      <label class="field"
        >{$t('promo.field.platform')}
        <select bind:value={platform}>{#each PLATFORMS as p (p)}<option value={p}>{$t(`promo.platform.${p}`)}</option>{/each}</select>
      </label>
      <label class="field">{$t('promo.field.publishedOn')}<input type="date" bind:value={publishedOn} /></label>
    </div>
    <label class="field">{$t('promo.field.account')}<input dir="auto" maxlength="100" bind:value={account} /></label>
    <label class="flex min-h-[2.75rem] items-center gap-3"><input class="h-5 w-5" type="checkbox" bind:checked={paid} />{$t('promo.field.paid')}</label>
    <div class="flex gap-4">
      <button type="submit" class="btn gold" disabled={busy}>{$t('promo.save')}</button>
      <button type="button" class="link" onclick={() => (open = false)}>{$t('promo.cancel')}</button>
    </div>
  </form>
{:else}
  <button type="button" class="btn self-start" onclick={() => (open = true)}>{$t('promo.post.add')}</button>
{/if}
