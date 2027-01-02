<script lang="ts">
  import { t } from '$lib/translations';
  import Money from '$lib/components/money/Money.svelte';
  import { stripHtml } from '$lib/utils/stripHtml';
  import type { TermDiff } from '$lib/timeline/types';
  import type { TimelineView } from './view';

  let { diff, view }: { diff: TermDiff[]; view: TimelineView } = $props();

  // Written in a rich-text editor: shown here as plain words, never as markup.
  const TEXT = new Set(['descrip', 'hearotMeyuchadot']);
  const DATE = new Set(['sqadualed', 'dates']);

  function plain(field: string, value: string | number): string {
    if (field === 'mode') return $t(value === 'archive' ? 'timeline.mode.archive' : 'timeline.mode.keep');
    if (DATE.has(field)) return view.date(String(value));
    return typeof value === 'number' ? view.number(value) : value;
  }
</script>

{#snippet value(field: string, v: string | number)}
  {#if field === 'perhour'}
    <Money amount={Number(v)} currency={view.currency} />
  {:else}
    <bdi>{plain(field, v)}</bdi>
  {/if}
{/snippet}

{#if diff.length}
  <dl class="mt-1.5 space-y-1 text-sm">
    {#each diff as d (d.field)}
      <div class={TEXT.has(d.field) ? '' : 'flex flex-wrap items-baseline gap-x-2'}>
        <dt class="text-pink-100/65 business-day:text-slate-600">{$t(`timeline.field.${d.field}`)}</dt>
        <dd class="text-night-ink">
          {#if TEXT.has(d.field)}
            <p class="line-clamp-4 whitespace-pre-line"><bdi>{stripHtml(String(d.to))}</bdi></p>
          {:else}
            {#if d.from !== null}
              <span class="text-pink-100/55 business-day:text-slate-600 line-through">{@render value(d.field, d.from)}</span>
              <span aria-hidden="true" class="inline-block ltr:-scale-x-100">←</span>
            {/if}
            <strong class="font-bold">{@render value(d.field, d.to ?? '')}</strong>
          {/if}
        </dd>
      </div>
    {/each}
  </dl>
{/if}
