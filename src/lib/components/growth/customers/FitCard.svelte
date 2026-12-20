<script lang="ts">
  import { t } from '$lib/translations';
  import type { Prospect } from '$lib/growth/types';

  /**
   * The point of the research, read first: why what the rikma sells could fit
   * this business, and what to offer it. It is the agent's reading, and says so.
   */
  let { prospect }: { prospect: Prospect } = $props();
  let r = $derived(prospect.research);
</script>

{#if r && (r.whyJoin || r.requestsFulfilled.length)}
  <section class="sh-card gr-card fit" aria-labelledby="gr-fit-h">
    <h2 id="gr-fit-h">{$t('growth.customers.research.fit')}</h2>
    {#if r.whyJoin}<p class="why" dir="auto">{r.whyJoin}</p>{/if}
    {#if r.requestsFulfilled.length}
      <h3>{$t('growth.customers.research.offers')}</h3>
      <ul>
        {#each r.requestsFulfilled as q (q)}<li dir="auto">{q}</li>{/each}
      </ul>
    {/if}
    <p class="gr-muted gr-small">{$t('growth.research.aiAnswers')}</p>
  </section>
{/if}

<style>
  .fit {
    border-color: var(--sh-gold-line);
  }
  .fit h2 {
    color: var(--sh-gold);
  }
  .why {
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--sh-ink);
  }
  ul {
    margin: 0;
    padding-inline-start: 18px;
    display: grid;
    gap: 4px;
    font-size: 14px;
    color: var(--sh-ink);
  }
</style>
