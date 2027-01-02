<!--
  "This amount is a value in the rikma, not a wage."

  Shown wherever an hourly rate or a total could be read as a promise of pay:
  a mission or resource offer, its public page, the rikma's open board. It is
  meant to be seen without scrolling, and goes away only on "I understood,
  don't show again", which is saved on the member (`User.valueNoticeSeen`) and
  hides it everywhere at once.

  placement:
    'sticky' (default) — sits just above the action buttons and sticks to the
       bottom of its scroll container. Right for a card or a plain page.
    'fixed' — pinned to the bottom of the screen, with a spacer of its own
       height left in the flow so nothing ends up hidden beneath it. For pages
       whose own wrappers scroll (overflow:auto), where sticky cannot hold.
  Either way it keeps 4rem off the bottom: the site's nav bar (h-14, fixed) is there.

  kind: 'mission' (time) | 'resource' (something brought).
-->
<script lang="ts">
  import { page } from '$app/state';
  import { t } from '$lib/translations';
  import {
    ensureValueNotice,
    valueNoticeVisible,
    dismissValueNotice
  } from '$lib/valueNotice/valueNotice.svelte';

  let {
    kind = 'mission',
    placement = 'sticky',
    class: extra = ''
  }: { kind?: 'mission' | 'resource'; placement?: 'sticky' | 'fixed'; class?: string } = $props();

  const uid = $derived(page.data?.uid ?? null);
  const loggedIn = $derived(!!page.data?.loggedIn);

  $effect(() => {
    ensureValueNotice(uid, loggedIn);
  });

  let busy = $state(false);
  async function understood() {
    busy = true;
    await dismissValueNotice(loggedIn);
    busy = false;
  }

  let height = $state(0);
</script>

{#snippet body()}
  <p class="font-bold">ⓘ {$t('common.valueNotice.title')}</p>
  <p class="mt-1">
    <span class="font-semibold">✓ {$t('common.valueNotice.yesLabel')}</span>
    {#if kind === 'resource'}{$t('common.valueNotice.yesResource')}{:else}{$t('common.valueNotice.yesMission')}{/if}
  </p>
  <p class="mt-1">
    <span class="font-semibold">✗ {$t('common.valueNotice.noLabel')}</span>
    {#if kind === 'resource'}{$t('common.valueNotice.noResource')}{:else}{$t('common.valueNotice.noMission')}{/if}
  </p>
  <div class="mt-2 flex justify-center">
    <button
      type="button"
      class="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
      disabled={busy}
      onclick={understood}
    >
      {$t('common.valueNotice.understood')}
    </button>
  </div>
{/snippet}

{#if valueNoticeVisible()}
  {#if placement === 'fixed'}
    <div class={extra} style="height: {height}px" aria-hidden="true"></div>
    <aside
      bind:offsetHeight={height}
      class="value-notice fixed start-[calc(.75rem+var(--nav-w))] end-3 bottom-[calc(var(--foot-now)+.5rem)] transition-[bottom] duration-300 motion-reduce:transition-none z-40 mx-auto max-w-xl rounded-xl border border-amber-300 bg-amber-50 p-3 text-start text-sm text-amber-950 shadow-lg dark:border-amber-700 dark:bg-amber-950 dark:text-amber-50"
      role="note"
      aria-label={$t('common.valueNotice.title')}
    >
      {@render body()}
    </aside>
  {:else}
    <aside
      class="value-notice sticky bottom-[calc(var(--foot-now)+.5rem)] transition-[bottom] duration-300 motion-reduce:transition-none z-40 {extra} rounded-xl border border-amber-300 bg-amber-50 p-3 text-start text-sm text-amber-950 shadow-md dark:border-amber-700 dark:bg-amber-950 dark:text-amber-50"
      role="note"
      aria-label={$t('common.valueNotice.title')}
    >
      {@render body()}
    </aside>
  {/if}
{/if}
