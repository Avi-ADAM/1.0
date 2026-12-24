<script>
  /**
   * The links a rikma named itself, on the dark ground of its header and its
   * public page. As icons beside the fixed ones (`named` off): the first few,
   * and the rest by name behind "+N", so a one-line header stays one line. With
   * `named`, every one with its name.
   */
  import { t } from '$lib/translations';
  import { EXTERNAL_LINK_REL } from '$lib/links/externalUrl';
  import LinkPicture from './LinkPicture.svelte';

  /** @typedef {import('$lib/rikmaLinks/rikmaLinks').RikmaLink} RikmaLink */
  /** @type {{ links?: RikmaLink[], named?: boolean, icon?: string, pad?: string, max?: number }} */
  let { links = [], named = false, icon = 'h-6 w-6', pad = 'p-2', max = 4 } = $props();

  let direct = $derived(named || links.length <= max ? links : links.slice(0, max));
  let rest = $derived(links.slice(direct.length));

  /** @type {HTMLDetailsElement | null} */
  let menu = $state(null);
  /** @param {MouseEvent} e */
  function closeOutside(e) {
    if (menu?.open && !menu.contains(/** @type {Node} */ (e.target))) menu.open = false;
  }
  /** @param {KeyboardEvent} e */
  function closeOnEscape(e) {
    if (e.key === 'Escape' && menu?.open) menu.open = false;
  }
</script>

<svelte:window onclick={closeOutside} onkeydown={closeOnEscape} />

{#snippet chip(/** @type {RikmaLink} */ link)}
  <a
    href={link.url}
    target="_blank"
    rel={EXTERNAL_LINK_REL}
    class="inline-flex max-w-56 items-center gap-2 rounded-full border border-white/15 bg-white/10 py-1 ps-1.5 pe-3 text-sm font-semibold text-white transition-colors hover:border-gold hover:bg-white/20"
  >
    <LinkPicture src={link.picture} name={link.name} class="h-6 w-6" />
    <span class="truncate" dir="auto">{link.name}</span>
  </a>
{/snippet}

{#each direct as link (link.id)}
  {#if named}
    {@render chip(link)}
  {:else}
    <a
      href={link.url}
      target="_blank"
      rel={EXTERNAL_LINK_REL}
      class="{pad} rounded-full transition-colors hover:bg-mturk"
      title={link.name}
      aria-label={link.name}
    >
      <LinkPicture src={link.picture} name={link.name} class={icon} />
    </a>
  {/if}
{/each}

{#if rest.length}
  <details class="relative" bind:this={menu}>
    <summary
      class="flex h-8 cursor-pointer list-none items-center rounded-full border border-gold/60 px-2 text-xs font-bold text-gold [&::-webkit-details-marker]:hidden"
      aria-label={$t('rikmaLinks.more')}
      title={$t('rikmaLinks.more')}
    >
      <span dir="ltr">+{rest.length}</span>
    </summary>
    <div
      class="absolute end-0 top-full z-50 mt-2 flex max-h-80 w-max max-w-[80vw] flex-col items-start gap-2 overflow-y-auto rounded-2xl border border-gold/30 bg-slate-950/95 p-3 shadow-xl"
    >
      {#each rest as link (link.id)}
        {@render chip(link)}
      {/each}
    </div>
  </details>
{/if}
