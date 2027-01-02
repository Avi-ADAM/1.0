<script lang="ts">
  /**
   * HubNotices — everything that waits for the member, as one list of sentences
   * (docs/inprogress/PLAN_SMART_NOTICES.md §6.3), in place of the hub's five-item feed.
   *
   * Three sources, one list:
   *   - the concierge (`streamed.notices`) and, later, the deals (`streamed.deals`),
   *     both built on the server;
   *   - the heart, built here from the heart's own items (`finalSwiperArray`) —
   *     the hub already warms that data in idle time for /lev, so no extra query.
   * `mergeNotices(wish, deal, lev)` keeps one row per thing (a wish offer is both
   * a concierge proposal and a heart `wishoffer`; the concierge's knows the round).
   *
   * Until the heart's items arrive, the old feed (`fallback`) stands in for them
   * — it is computed from the hub's summary, which is already here.
   *
   * The server promises are read into state, not with {#await}: an approval reloads
   * the page data, which hands a new promise to the same place, and an {#await}
   * whose input changes late renders into a dead subtree.
   */
  import type { Snippet } from 'svelte';
  import { invalidateAll } from '$app/navigation';
  import { t } from '$lib/translations';
  // Tokens only (:root + html.* blocks) — the rows paint from them.
  import '$lib/styles/concierge.css';
  import NoticeRow from '$lib/components/notices/NoticeRow.svelte';
  import { finalSwiperArray } from '$lib/stores/levDerived';
  import { isCardVisible } from '$lib/components/lev/cards/cardKinds.js';
  import { applyDismissals, compareByBand, groupNotices, levQueue, mergeNotices, type Notice } from '$lib/notices';
  import type { HubNotices } from '../../../routes/(reg)/hub/+page.server';

  interface Props {
    pending: Promise<HubNotices | null>;
    /** The deals' notices: many reads, so they join the list when they arrive. */
    deals?: Promise<Notice[] | null>;
    /** The old feed, shown until the heart's items are here. */
    fallback?: Snippet;
    /** The section's heading — rendered only when there is something under it. */
    header?: Snippet;
    /** What holds the rows, when the page has its own sections. Like the heading, only when there are rows. */
    frame?: Snippet<[Snippet]>;
    /** How many rows before "N more". */
    limit?: number;
    /** Kinds of the heart (`ani`) this page lists in a place of their own. */
    leaveOut?: string[];
  }

  let { pending, deals, fallback, header, frame, limit = 6, leaveOut = [] }: Props = $props();

  let server: HubNotices | null | undefined = $state(undefined);
  $effect(() => {
    const p = pending;
    let live = true;
    p.then(
      (v) => live && (server = v),
      () => live && (server = null)
    );
    return () => {
      live = false;
    };
  });

  let dealRows: Notice[] = $state.raw([]);
  $effect(() => {
    const p = deals;
    let live = true;
    p?.then(
      (v) => live && (dealRows = v ?? []),
      () => live && (dealRows = [])
    );
    return () => {
      live = false;
    };
  });

  const levReady = $derived($finalSwiperArray.length > 0);

  const merged = $derived.by(() => {
    const prefs = server?.prefs;
    // The heart's own kind filter, as she saved it — a kind she filtered out of
    // the heart is not news on the hub either.
    const milon = prefs?.milon ?? {};
    const lev = applyDismissals(
      levQueue(
        $finalSwiperArray.filter((item: any) => !leaveOut.includes(item.ani) && isCardVisible(item, milon))
      ).notices,
      prefs?.dismissals ?? []
    );
    // "Only you can" before "closes without you" — the heart's list reads in the
    // same order (`compareByBand`, docs/inprogress/PLAN_INNER_PAGES.md P2). Then
    // identical rows (three cycles of one recurring expense) fold into one with a count.
    const all = mergeNotices(server?.wish ?? [], dealRows, levReady ? lev : []);
    return groupNotices(all.sort(compareByBand));
  });

  // What she hid or restored in this visit, by key. Kept apart from `merged`:
  // the heart's store updates often (timers, the socket), and an edit made on a
  // derived copy would be undone by the next recompute.
  let overrides = $state<Record<string, boolean>>({});
  let showAll = $state(false);
  let showHidden = $state(false);

  const list = $derived(merged.map((n) => (n.key in overrides ? { ...n, hidden: overrides[n.key] } : n)));
  const visible = $derived(list.filter((n) => !n.hidden));
  const hiddenOnes = $derived(list.filter((n) => n.hidden));
  const shown = $derived(showAll ? visible : visible.slice(0, limit));

  // A folded row stands for several notices: hiding it hides every one of them.
  function mark(n: Notice, hidden: boolean) {
    const next = { ...overrides };
    for (const key of n.groupKeys ?? [n.key]) next[key] = hidden;
    overrides = next;
  }

  let refresh: ReturnType<typeof setTimeout> | undefined;
  function afterApproved() {
    clearTimeout(refresh);
    refresh = setTimeout(() => invalidateAll(), 2500);
  }
</script>

{#snippet rows()}
  <div class="hn">
    {@render header?.()}
    {#if visible.length > 0}
      <ul class="hn-list">
        {#each shown as notice (notice.key)}
          <li>
            <NoticeRow
              {notice}
              onapproved={afterApproved}
              onhidden={(n) => mark(n, true)}
            />
          </li>
        {/each}
      </ul>
      {#if visible.length > shown.length}
        <button type="button" class="hn-link" onclick={() => (showAll = true)}>
          {$t('notices.ui.more', { count: visible.length - shown.length })}
        </button>
      {/if}
    {/if}

    {#if !levReady && fallback}
      {@render fallback()}
    {/if}

    {#if hiddenOnes.length > 0}
      <button type="button" class="hn-link" aria-expanded={showHidden} onclick={() => (showHidden = !showHidden)}>
        {$t('notices.ui.showHidden', { count: hiddenOnes.length })}
      </button>
      {#if showHidden}
        <ul class="hn-list">
          {#each hiddenOnes as notice (notice.key)}
            <li><NoticeRow {notice} onrestored={(n) => mark(n, false)} /></li>
          {/each}
        </ul>
      {/if}
    {/if}
  </div>
{/snippet}

{#if visible.length > 0 || hiddenOnes.length > 0 || (!levReady && fallback)}
  {#if frame}
    {@render frame(rows)}
  {:else}
    {@render rows()}
  {/if}
{/if}

<style>
  .hn {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .hn-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .hn-link {
    align-self: flex-start;
    min-height: 36px;
    padding: 4px 6px;
    border: 0;
    background: none;
    font: inherit;
    font-size: 13px;
    color: rgb(var(--night-ink-rgb) / max(0.72, var(--night-ink-min)));
    text-decoration: underline;
    cursor: pointer;
  }
  .hn-link:focus-visible {
    outline: 2px solid var(--cg-goldhi, #f59e0b);
    outline-offset: 2px;
  }
</style>
