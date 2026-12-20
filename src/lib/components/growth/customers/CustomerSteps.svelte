<script lang="ts">
  import { t } from '$lib/translations';
  import { CUSTOMER_PATH, customerNextStep, type CustomerNextStep } from '$lib/growth/customers';
  import { stageKey } from '$lib/growth/labels';
  import type { Prospect } from '$lib/growth/types';

  /**
   * Where one business stands on the rikma's way, and the one thing to do now —
   * the line a member reads first, with a jump to the part of the page that does it.
   */
  let { prospect, rikmaId }: { prospect: Prospect; rikmaId: string } = $props();

  let at = $derived(CUSTOMER_PATH.indexOf(prospect.stage));
  let next = $derived(customerNextStep(prospect));

  const TARGET: Record<CustomerNextStep, string | null> = {
    research: '#research',
    write: '#message',
    approve: '#message',
    send: '#send',
    answer: '#send',
    lead: '#lead',
    customer: null
  };
</script>

{#if at >= 0}
  <ol class="steps" aria-label={$t('growth.customers.steps')}>
    {#each CUSTOMER_PATH as s, i (s)}
      <li class:done={i < at} class:now={i === at} aria-current={i === at ? 'step' : undefined}>
        <span class="bar" aria-hidden="true"></span>
        <span class="lbl">{$t(stageKey(s, rikmaId))}</span>
      </li>
    {/each}
  </ol>
{/if}

{#if next}
  <div class="next" role="status">
    <p><strong>{$t('growth.customers.next.label')}</strong> {$t(`growth.customers.next.${next}`)}</p>
    {#if TARGET[next]}<a class="sh-btn sh-btn-primary" href={TARGET[next]}>{$t('growth.customers.next.go')}</a>{/if}
  </div>
{/if}

<style>
  .steps {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(92px, 1fr));
    gap: 10px 6px;
  }
  .steps li {
    display: grid;
    gap: 6px;
    align-content: start;
  }
  .bar {
    height: 6px;
    border-radius: 9999px;
    background: var(--sh-line);
  }
  .done .bar {
    background: var(--sh-gold);
  }
  .now .bar {
    background: var(--sh-accent);
  }
  .lbl {
    font-size: 12px;
    color: var(--sh-muted);
    line-height: 1.3;
  }
  .done .lbl {
    color: var(--sh-ink);
  }
  .now .lbl {
    color: var(--sh-accent-ink);
    font-weight: 700;
  }
  .next {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 12px 14px;
    border-radius: var(--sh-radius);
    background: var(--sh-accent-tint);
  }
  .next p {
    margin: 0;
    font-size: 15px;
    color: var(--sh-ink);
    flex: 1 1 240px;
  }
  .next strong {
    color: var(--sh-accent-ink);
  }
</style>
