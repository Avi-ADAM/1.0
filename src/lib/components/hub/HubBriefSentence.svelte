<script lang="ts">
  /**
   * The hub's opening paragraph (docs/inprogress/PLAN_DISCOVERY_NETWORK.md §8.2):
   * "2 things are waiting for you. If nobody answers, the nearest is approved
   * by silence: Thursday. You hold 3 missions in progress…" — sentences, not
   * five counters.
   *
   * The clauses come from `briefClauses` (pure, tested); this only words them.
   * The summary gives the votes at once; the daily brief streams in after it
   * and the paragraph grows. The counters themselves stay one tap away under
   * "Details", for whoever still looks for them.
   */
  import { t, locale } from '$lib/translations';
  import type { Snippet } from 'svelte';
  import type { DigestPayload } from '$lib/digest/compose.js';
  import { briefClauses, type BriefClause, type BriefSummaryInput } from '$lib/digest/briefSentence.js';

  interface Props {
    summary: BriefSummaryInput;
    /** The streamed daily brief; null/failed leaves the paragraph at the votes. */
    brief?: Promise<{ payload: DigestPayload } | null>;
    /** The old counters, shown when the member opens "Details". */
    details?: Snippet;
  }

  let { summary, brief, details }: Props = $props();

  let payload = $state<DigestPayload | null>(null);

  $effect(() => {
    let live = true;
    payload = null;
    brief
      ?.then((b) => {
        if (live) payload = b?.payload ?? null;
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  });

  const clauses = $derived(briefClauses(summary, payload));

  const DAY_MS = 24 * 60 * 60 * 1000;

  /** "today" / "tomorrow" / a weekday within the week / a date after it. */
  function when(iso: string, loc: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    try {
      const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
      const days = Math.round((startOf(d) - startOf(new Date())) / DAY_MS);
      if (days === 0 || days === 1) {
        return new Intl.RelativeTimeFormat(loc, { numeric: 'auto' }).format(days, 'day');
      }
      if (days > 1 && days < 7) return d.toLocaleDateString(loc, { weekday: 'long' });
      return d.toLocaleDateString(loc, { day: 'numeric', month: 'long' });
    } catch {
      return '';
    }
  }

  function text(c: BriefClause): string {
    const key = `hub.sentence.${c.key}`;
    if (c.key === 'silence') return $t(key, { when: when(c.at ?? '', $locale || 'he') });
    if (c.key === 'backed') return $t(key, { count: c.count ?? 0, when: when(c.at ?? '', $locale || 'he') });
    return c.count != null ? $t(key, { count: c.count }) : $t(key);
  }
</script>

<section
  class="rounded-3xl border border-white/10 bg-white/[0.04] px-4 py-3.5"
  aria-label={$t('hub.sentence.aria')}
>
  <p class="text-[15px] leading-relaxed text-white/85">
    {#each clauses as c (c.key)}
      {#if c.href}
        <a href={c.href} class="clause text-white hover:text-gold">{text(c)}</a>
      {:else}
        <span class="clause">{text(c)}</span>
      {/if}
      {' '}
    {/each}
  </p>

  {#if details}
    <details class="mt-2 group">
      <summary class="cursor-pointer select-none text-xs text-white/45 hover:text-white/70 w-fit">
        {$t('hub.sentence.details')}
      </summary>
      <div class="mt-3">
        {@render details()}
      </div>
    </details>
  {/if}
</section>

<style>
  .clause:first-child {
    font-weight: 600;
  }
  a.clause {
    text-decoration: underline;
    text-decoration-color: rgba(255, 255, 255, 0.25);
    text-underline-offset: 3px;
  }
</style>
