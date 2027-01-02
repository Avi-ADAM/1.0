<script lang="ts">
  /**
   * One item in the member's opportunity box (PLAN_DISCOVERY_NETWORK stage 2).
   * The text is third-party: it came from someone else's site, through the
   * member's paste or their agent. It renders as text (never HTML), with
   * `dir="auto"` because it may be in any language, and its link leaves with
   * no referrer. Nobody behind it agreed to be contacted by us, so the only way
   * to act is at the source.
   */
  import { t, locale } from '$lib/translations';
  import { vocabName } from '$lib/translation/vocab.svelte';
  import { fitBand } from '$lib/opportunities/fit';
  import type { OpportunityRow } from '$lib/server/opportunities/ingest';

  let {
    item,
    busy = false,
    onstatus,
    onfeedback
  }: {
    item: OpportunityRow;
    busy?: boolean;
    onstatus: (status: string) => void;
    onfeedback: (feedback: 'relevant' | 'notRelevant' | null) => void;
  } = $props();

  // Why it fits, from the words that made the score (stage 3) — always there,
  // no model needed. The model's sentence, when one was written, only in the
  // reader's own language.
  const band = $derived(fitBand(item.fitScore));
  const matched = $derived([...(item.fit?.skills ?? []), ...(item.fit?.words ?? [])].slice(0, 6));
  const reason = $derived(item.reason && item.reasonLang === $locale ? item.reason : '');

  function rate(f: 'relevant' | 'notRelevant') {
    onfeedback(item.feedback === f ? null : f);
  }

  const moves = $derived(
    (
      [
        ['saved', '🔖'],
        ['acting', '🚀'],
        ['new', '↩️'],
        ['archived', '🗂️']
      ] as const
    ).filter(([s]) => s !== item.status && !(s === 'new' && item.status === 'new'))
  );

  const budget = $derived.by(() => {
    const b = item.budget;
    if (!b) return '';
    const cur = b.currency ? ` ${b.currency}` : '';
    if (b.min != null && b.max != null && b.min !== b.max) return `${b.min}–${b.max}${cur}`;
    return `${b.min ?? b.max}${cur}`;
  });

  const via = $derived(item.agentName || item.sourceName || '');
</script>

<article class="rounded-2xl bg-night-card/5 border border-night-line/10 p-4">
  <div class="flex items-start gap-2">
    <h3 dir="auto" class="flex-1 min-w-0 text-sm font-bold text-night-ink leading-snug">{item.title}</h3>
    {#if item.status !== 'new'}
      <span class="shrink-0 text-[10px] font-bold rounded-full px-2 py-0.5 bg-night-wash/10 text-night-ink/80">
        {$t(`hub.opps.status.${item.status}`)}
      </span>
    {/if}
  </div>

  {#if band}
    <div class="mt-2 rounded-xl bg-night-card/5 px-3 py-2">
      <p class="text-[11px] font-bold text-night-ink/90">{$t(`hub.opps.fit.${band}`)}</p>
      {#if matched.length}
        <p class="mt-0.5 text-[11px] text-night-ink/70">
          {$t('hub.opps.fit.because')}
          {#each matched as w, i (w)}<span dir="auto" class="font-semibold">{w}</span>{i < matched.length - 1 ? ', ' : ''}{/each}
        </p>
      {/if}
      {#if item.fit?.compensation}
        <p class="mt-0.5 text-[11px] text-night-ink/70">{$t(`hub.opps.fit.comp_${item.fit.compensation}`)}</p>
      {/if}
      {#if reason}
        <p class="mt-1 text-[11px] text-night-ink/80"><span class="text-night-ink/50">✨ {$t('hub.opps.fit.ai')}</span> <span dir="auto">{reason}</span></p>
      {/if}
    </div>
  {/if}

  <p class="mt-1 text-[11px] text-night-ink/50">
    {item.trust === 'self' ? $t('hub.opps.trustSelf') : $t('hub.opps.trustAgent')}
    {#if via}· <span dir="auto">{via}</span>{/if}
  </p>

  {#if item.summary}
    <p dir="auto" class="mt-2 text-xs text-night-ink/75 leading-relaxed line-clamp-4 whitespace-pre-line">{item.summary}</p>
  {/if}

  <div class="mt-2 flex flex-wrap gap-1.5 text-[11px]">
    {#if item.compensation && item.compensation !== 'unknown'}
      <span class="rounded-full bg-night-wash/10 px-2 py-0.5">{$t(`hub.opps.comp.${item.compensation}`)}</span>
    {/if}
    {#if budget}<span dir="ltr" class="rounded-full bg-night-wash/10 px-2 py-0.5">{budget}</span>{/if}
    {#if item.remote}<span class="rounded-full bg-night-wash/10 px-2 py-0.5">{$t('hub.opps.remote')}</span>{/if}
    {#if item.location}<span dir="auto" class="rounded-full bg-night-wash/10 px-2 py-0.5">{item.location}</span>{/if}
    {#each item.skills.slice(0, 5) as s (s)}
      <span dir="auto" class="rounded-full bg-night-card/5 border border-night-line/10 px-2 py-0.5">{vocabName(s, $locale)}</span>
    {/each}
  </div>

  <div class="mt-3 flex flex-wrap items-center gap-2">
    {#if item.url}
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer nofollow"
        class="text-xs font-bold text-night-ink bg-night-wash/10 rounded-full px-3 py-1.5 no-underline"
      >{$t('hub.opps.open')} ↗</a>
    {/if}
    <span class="ms-auto flex items-center gap-1" role="group" aria-label={$t('hub.opps.feedback.label')}>
      <button
        type="button"
        disabled={busy}
        aria-pressed={item.feedback === 'relevant'}
        title={$t('hub.opps.feedback.relevant')}
        class="text-xs rounded-full px-2 py-1 border disabled:opacity-40 {item.feedback === 'relevant' ? 'bg-night-on text-night border-night-on' : 'border-night-line/15 text-night-ink/80'}"
        onclick={() => rate('relevant')}
      >👍 <span class="sr-only">{$t('hub.opps.feedback.relevant')}</span></button>
      <button
        type="button"
        disabled={busy}
        aria-pressed={item.feedback === 'notRelevant'}
        title={$t('hub.opps.feedback.notRelevant')}
        class="text-xs rounded-full px-2 py-1 border disabled:opacity-40 {item.feedback === 'notRelevant' ? 'bg-night-on text-night border-night-on' : 'border-night-line/15 text-night-ink/80'}"
        onclick={() => rate('notRelevant')}
      >👎 <span class="sr-only">{$t('hub.opps.feedback.notRelevant')}</span></button>
    </span>
    {#each moves as [s, icon] (s)}
      <button
        type="button"
        disabled={busy}
        class="text-xs text-night-ink/80 rounded-full px-3 py-1.5 border border-night-line/15 disabled:opacity-40"
        onclick={() => onstatus(s)}
      >{icon} {$t(`hub.opps.move.${s}`)}</button>
    {/each}
  </div>
</article>
