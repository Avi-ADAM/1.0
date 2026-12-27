<script lang="ts">
  /**
   * Pointing at what a content report is about (PLAN_REPORTS §5.1). While it is up, a click
   * on a marked thing chooses it instead of opening it, and any other click does nothing.
   *
   * The list is the same choice for whoever does not point: by keyboard, with a screen
   * reader, or where the things are small and overlap.
   */
  import { onMount } from 'svelte';
  import { t } from '$lib/translations';
  import { beforeNavigate } from '$app/navigation';
  import { picked, stopPicking } from '$lib/report/state.svelte';
  import { targetAt } from '$lib/report/onPage';

  let bar = $state<HTMLElement>();
  let missed = $state(false);

  onMount(() => {
    const root = document.documentElement;
    root.classList.add('report-picking');
    bar?.focus();
    return () => root.classList.remove('report-picking');
  });
  beforeNavigate(() => stopPicking());

  function choose(e: MouseEvent) {
    if (bar?.contains(e.target as Node)) return;
    // Before the card, the link or the map underneath hears of it.
    e.preventDefault();
    e.stopImmediatePropagation();
    const target = targetAt(e.target);
    if (target) picked(target);
    else missed = true;
  }
</script>

<svelte:window onclickcapture={choose} onkeydown={(e) => e.key === 'Escape' && stopPicking()} />

<div class="bar" bind:this={bar} role="region" aria-label={$t('report.content.title')} tabindex="-1">
  <p role="status">{missed ? $t('report.content.missed') : $t('report.content.point')}</p>
  <div>
    <button type="button" class="list" onclick={() => picked(null)}>{$t('report.content.fromList')}</button>
    <button type="button" onclick={stopPicking}>{$t('report.content.cancel')}</button>
  </div>
</div>

<style>
  .bar {
    position: fixed;
    inset-block-start: 0.75rem;
    inset-inline: 0.75rem;
    z-index: 2147483000;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 1rem;
    max-width: 44rem;
    margin-inline: auto;
    padding: 0.75rem 1rem;
    color: var(--surface-ink, #f4ecd6);
    background: var(--surface, #171512);
    border: 2px solid #68b7ff;
    border-radius: 1rem;
    text-align: start;
  }
  p {
    margin: 0;
    font-weight: 700;
  }
  .bar div {
    display: flex;
    gap: 0.5rem;
  }
  button {
    min-height: 2.75rem;
    padding: 0.4rem 1rem;
    border: 1px solid var(--surface-muted, #a89a86);
    border-radius: 0.75rem;
  }
  .list {
    font-weight: 700;
  }
  button:focus-visible,
  .bar:focus-visible {
    outline: 3px solid #68b7ff;
    outline-offset: 2px;
  }
  /* Drawn over the thing, so nothing on the page moves when choosing starts. */
  :global(html.report-picking [data-report]) {
    outline: 3px dashed #68b7ff !important;
    outline-offset: -3px;
    cursor: pointer !important;
  }
  :global(html.report-picking [data-report]:hover) {
    outline-style: solid !important;
    background-color: rgb(104 183 255 / 14%);
  }
</style>
