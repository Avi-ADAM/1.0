<script>
  /**
   * The pictures of one's own resource: a main one and up to four more. A picture is
   * uploaded the moment it is chosen, so the field works before the resource is saved.
   */
  import { ImagePlus, Star, X } from '@lucide/svelte';
  import { t } from '$lib/translations';
  import { EXTRA_PICTURES, MAX_PICTURES, readPicture } from '$lib/resources/pictures';

  /**
   * @typedef {Object} Props
   * @property {import('$lib/resources/pictures').ResourcePicture[]} [pictures]
   * @property {boolean} [uploading] - saving waits while this is true
   */
  /** @type {Props} */
  let { pictures = $bindable([]), uploading = $bindable(false) } = $props();

  const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  let problem = $state('');
  /** @type {HTMLInputElement | undefined} */
  let input = $state();

  /** @param {Event & { currentTarget: HTMLInputElement }} e */
  async function add(e) {
    const files = [...(e.currentTarget.files ?? [])];
    e.currentTarget.value = '';
    if (!files.length || uploading) return;
    problem = '';
    uploading = true;
    for (const file of files) {
      if (pictures.length >= MAX_PICTURES) {
        problem = $t('offerings.pictures.full', { count: EXTRA_PICTURES });
        break;
      }
      if (!TYPES.includes(file.type)) {
        problem = $t('offerings.pictures.badType');
        continue;
      }
      try {
        const body = new FormData();
        body.append('files', file);
        const res = await fetch('/api/upload', { method: 'POST', body });
        const saved = res.ok ? readPicture((await res.json())?.[0]) : null;
        if (!saved) throw new Error(String(res.status));
        pictures = [...pictures, saved];
      } catch {
        problem = $t('offerings.pictures.failed');
      }
    }
    uploading = false;
  }

  /** @param {string} id */
  function makeMain(id) {
    pictures = [...pictures.filter((p) => p.id === id), ...pictures.filter((p) => p.id !== id)];
  }
  /** @param {string} id */
  function remove(id) {
    pictures = pictures.filter((p) => p.id !== id);
    problem = '';
  }

  const tool =
    'flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#2a1420] shadow transition hover:text-[#c8155f]';
</script>

<div>
  <ul class="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-5">
    {#each pictures as pic, i (pic.id)}
      <li class="relative aspect-square overflow-hidden rounded-xl border-2 {i === 0 ? 'border-[#c8155f]' : 'border-transparent'}">
        <img src={pic.thumb} alt={$t('offerings.pictures.alt', { number: i + 1 })} class="h-full w-full object-cover" />
        {#if i === 0}
          <span class="absolute start-1 top-1 rounded-full bg-[#c8155f] px-2 py-0.5 text-[11px] font-bold text-white">
            {$t('offerings.pictures.main')}
          </span>
        {/if}
        <div class="absolute inset-x-0 bottom-1 flex justify-center gap-1.5">
          {#if i > 0}
            <button
              type="button"
              class={tool}
              onclick={() => makeMain(pic.id)}
              title={$t('offerings.pictures.makeMain')}
              aria-label={$t('offerings.pictures.makeMain')}><Star size={16} aria-hidden="true" /></button
            >
          {/if}
          <button
            type="button"
            class={tool}
            onclick={() => remove(pic.id)}
            title={$t('offerings.pictures.remove')}
            aria-label={$t('offerings.pictures.remove')}><X size={16} aria-hidden="true" /></button
          >
        </div>
      </li>
    {/each}
    {#if pictures.length < MAX_PICTURES}
      <li class="aspect-square">
        <button
          type="button"
          onclick={() => input?.click()}
          disabled={uploading}
          class="flex h-full w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#d9a5bb] bg-transparent p-1 text-center text-[13px] font-semibold text-[#c8155f] transition hover:border-[#c8155f] disabled:opacity-60 dark:text-pink-300"
        >
          <ImagePlus size={20} aria-hidden="true" />
          {uploading
            ? $t('offerings.pictures.uploading')
            : pictures.length
              ? $t('offerings.pictures.addMore')
              : $t('offerings.pictures.addMain')}
        </button>
      </li>
    {/if}
  </ul>
  <p class="m-0 mt-1.5 text-[13px] text-[#6b5560] dark:text-gray-400">
    {$t('offerings.pictures.hint', { count: EXTRA_PICTURES })}
  </p>
  {#if problem}
    <p class="m-0 mt-1 text-sm font-semibold text-[#a3124e] dark:text-pink-300" role="alert">{problem}</p>
  {/if}
  <input bind:this={input} type="file" accept={TYPES.join(',')} multiple hidden onchange={add} />
</div>
