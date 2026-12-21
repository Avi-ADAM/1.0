<!-- A link that says where a visitor came from, for the site's own statistics. -->
<script lang="ts">
  import { t } from '$lib/translations';
  import { PLATFORMS, utmUrl, type Item, type Platform } from '$lib/plugins/hosted/promo/model';
  import CopyLine from '$lib/components/plugins/CopyLine.svelte';

  let { item }: { item: Item } = $props();
  let target = $state('');
  let platform = $state<Platform>('instagram');
  let link = $derived(target.trim() ? utmUrl(target.trim(), { source: platform, campaign: item.campaign ?? '', content: item.id }) : null);
</script>

<details class="rounded-2xl bg-surface2 p-4 sm:p-5">
  <summary class="cursor-pointer text-lg font-extrabold">{$t('promo.tagged.title')}</summary>
  <p class="mt-2">{$t('promo.tagged.text')}</p>
  <div class="mt-3 grid gap-4 sm:grid-cols-[1fr_12rem]">
    <label class="field">{$t('promo.tagged.target')}<input type="url" dir="ltr" placeholder="https://" bind:value={target} /></label>
    <label class="field"
      >{$t('promo.field.platform')}
      <select bind:value={platform}>{#each PLATFORMS as p (p)}<option value={p}>{$t(`promo.platform.${p}`)}</option>{/each}</select>
    </label>
  </div>
  {#if link}<div class="mt-3 break-all"><CopyLine text={link} ltr /></div>{/if}
</details>
