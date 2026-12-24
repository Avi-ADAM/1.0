<script>
  /**
   * A link's picture, or the first letter of its name when it has none (or when
   * the picture does not load). Decorative: whatever wraps it says the name.
   *
   * @type {{ src?: string, name?: string, class?: string }}
   */
  import { linkInitial } from '$lib/rikmaLinks/rikmaLinks';

  let { src = '', name = '', class: cls = 'h-6 w-6' } = $props();
  /** The address that failed, so a new one is tried. */
  let broken = $state('');
</script>

{#if src && src !== broken}
  <img
    {src}
    alt=""
    referrerpolicy="no-referrer"
    class="{cls} shrink-0 rounded-md bg-white object-cover"
    onerror={() => (broken = src)}
  />
{:else}
  <span
    class="{cls} inline-flex shrink-0 items-center justify-center rounded-md bg-gold text-sm font-black leading-none text-slate-900"
    aria-hidden="true">{linkInitial(name)}</span
  >
{/if}
