<script>
  /**
   * The pictures of an offered resource, for whoever decides on it: small, in a row,
   * each opening in full. Nothing at all when the resource has none.
   */
  import { t } from '$lib/translations';
  import { readPictures } from '$lib/resources/pictures';

  /** @type {{ pics?: any, name?: string }} */
  let { pics = null, name = '' } = $props();
  const pictures = $derived(readPictures(pics));
</script>

{#if pictures.length}
  <ul class="m-0 flex list-none gap-2 overflow-x-auto p-0">
    {#each pictures as pic, i (pic.id)}
      <li class="flex-none">
        <a href={pic.url} target="_blank" rel="noopener" onclick={(e) => e.stopPropagation()}>
          <img
            src={pic.thumb}
            alt={$t('lev.cards.common.photoAlt', { name, number: i + 1 })}
            loading="lazy"
            class="h-20 w-20 rounded-lg object-cover"
          />
        </a>
      </li>
    {/each}
  </ul>
{/if}
