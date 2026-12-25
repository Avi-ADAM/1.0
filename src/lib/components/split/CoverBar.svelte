<script lang="ts">
  /**
   * One income as the two steps of a split: how much of it covers what everyone
   * brought, how much is left beyond that, and one sentence saying what it means
   * (docs/inprogress/PLAN_COVER_THEN_SURPLUS.md §7.1). On the sales page only the
   * sentence (`compact`): a bar of its own already stands right above it there.
   * Outside the shop's screens (`--sh-*`) it takes the page's own colours.
   */
  import { t } from '$lib/translations';
  import { coverPercent, coverStage, type CoverSteps } from '$lib/revenue/coverView';

  let { steps, format, compact = false }: { steps: CoverSteps; format: (amount: number) => string; compact?: boolean } =
    $props();

  let income = $derived(steps.cover + steps.surplus);
  let stage = $derived(coverStage(steps));
</script>

<div class={['cb', compact && 'cb-compact']}>
  {#if !compact}<p class="cb-rule">{$t('moach.cover.rule')}</p>{/if}
  {#if income > 0}
    {#if !compact}
      <div class="cb-bar" aria-hidden="true">
        {#if steps.cover > 0}<span class="cb-cover" style:flex-grow={steps.cover}></span>{/if}
        {#if steps.surplus > 0}<span class="cb-surplus" style:flex-grow={steps.surplus}></span>{/if}
      </div>
      <div class="cb-legend">
        <span><i class="cb-dot cb-cover"></i>{$t('moach.cover.cover')} <strong><bdi>{format(steps.cover)}</bdi></strong></span>
        <span><i class="cb-dot cb-surplus"></i>{$t('moach.cover.surplus')} <strong><bdi>{format(steps.surplus)}</bdi></strong></span>
      </div>
    {/if}
    <p class="cb-say">
      {#if stage === 'short'}{$t('moach.cover.short', { percent: coverPercent(steps) })}
      {:else if stage === 'exact'}{$t('moach.cover.exact')}
      {:else if stage === 'over'}{$t('moach.cover.over', { amount: format(steps.surplus) })}
      {:else}{$t('moach.cover.covered')}{/if}
    </p>
  {/if}
</div>

<style>
  .cb {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
    text-align: start;
  }
  .cb p {
    margin: 0;
  }
  .cb-rule {
    font-size: 14px;
    font-weight: 600;
    line-height: 1.5;
  }
  .cb-bar {
    display: flex;
    gap: 2px;
    height: 12px;
    border-radius: 9999px;
    overflow: hidden;
  }
  .cb-bar > span {
    flex: 0 1 0;
    min-width: 4px;
  }
  .cb-cover {
    background: var(--sh-gold, var(--goldink));
  }
  /* The same family as the cover: both are the partner's share of the income. */
  .cb-surplus {
    background: color-mix(in srgb, var(--sh-gold, var(--goldink)) 38%, var(--sh-card, var(--surface)));
  }
  .cb-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    font-size: 12px;
    color: var(--sh-muted, var(--surface-muted));
  }
  .cb-legend > span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .cb-legend strong {
    color: var(--sh-ink, var(--surface-ink));
  }
  .cb-dot {
    width: 8px;
    height: 8px;
    border-radius: 2px;
    flex-shrink: 0;
  }
  .cb-say {
    font-size: 13px;
    line-height: 1.5;
  }
  .cb-compact .cb-say {
    font-size: 12px;
  }
</style>
