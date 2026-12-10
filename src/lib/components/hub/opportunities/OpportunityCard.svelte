<script lang="ts">
  /**
   * One item in the member's opportunity box (PLAN_DISCOVERY_NETWORK stage 2).
   * The text is third-party: it came from someone else's site, through the
   * member's paste or their agent. It renders as text (never HTML), with
   * `dir="auto"` because it may be in any language, and its link leaves with
   * no referrer. Nobody behind it agreed to be contacted by us, so the only way
   * to act is at the source.
   */
  import { t } from '$lib/translations';
  import type { OpportunityRow } from '$lib/server/opportunities/ingest';

  let {
    item,
    busy = false,
    onstatus
  }: { item: OpportunityRow; busy?: boolean; onstatus: (status: string) => void } = $props();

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

<article class="rounded-2xl bg-white/5 border border-white/10 p-4">
  <div class="flex items-start gap-2">
    <h3 dir="auto" class="flex-1 min-w-0 text-sm font-bold text-white leading-snug">{item.title}</h3>
    {#if item.status !== 'new'}
      <span class="shrink-0 text-[10px] font-bold rounded-full px-2 py-0.5 bg-white/10 text-white/80">
        {$t(`hub.opps.status.${item.status}`)}
      </span>
    {/if}
  </div>

  <p class="mt-1 text-[11px] text-white/50">
    {item.trust === 'self' ? $t('hub.opps.trustSelf') : $t('hub.opps.trustAgent')}
    {#if via}· <span dir="auto">{via}</span>{/if}
  </p>

  {#if item.summary}
    <p dir="auto" class="mt-2 text-xs text-white/75 leading-relaxed line-clamp-4 whitespace-pre-line">{item.summary}</p>
  {/if}

  <div class="mt-2 flex flex-wrap gap-1.5 text-[11px]">
    {#if item.compensation && item.compensation !== 'unknown'}
      <span class="rounded-full bg-white/10 px-2 py-0.5">{$t(`hub.opps.comp.${item.compensation}`)}</span>
    {/if}
    {#if budget}<span dir="ltr" class="rounded-full bg-white/10 px-2 py-0.5">{budget}</span>{/if}
    {#if item.remote}<span class="rounded-full bg-white/10 px-2 py-0.5">{$t('hub.opps.remote')}</span>{/if}
    {#if item.location}<span dir="auto" class="rounded-full bg-white/10 px-2 py-0.5">{item.location}</span>{/if}
    {#each item.skills.slice(0, 5) as s (s)}
      <span dir="auto" class="rounded-full bg-white/5 border border-white/10 px-2 py-0.5">{s}</span>
    {/each}
  </div>

  <div class="mt-3 flex flex-wrap items-center gap-2">
    {#if item.url}
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer nofollow"
        class="text-xs font-bold text-white bg-white/10 rounded-full px-3 py-1.5 no-underline"
      >{$t('hub.opps.open')} ↗</a>
    {/if}
    {#each moves as [s, icon] (s)}
      <button
        type="button"
        disabled={busy}
        class="text-xs text-white/80 rounded-full px-3 py-1.5 border border-white/15 disabled:opacity-40"
        onclick={() => onstatus(s)}
      >{icon} {$t(`hub.opps.move.${s}`)}</button>
    {/each}
  </div>
</article>
