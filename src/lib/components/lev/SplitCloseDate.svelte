<script>
  /**
   * When a split proposal's amounts close, and the counter "close later"
   * (docs/inprogress/PLAN_SPLIT_SCHEDULE.md §4).
   *
   * In a rikma with no schedule the negotiation on a proposal is about the
   * date: a member whose share grows with next week's sales may answer "a week
   * from now". That is a counter-proposal, not a veto — the votes restart from
   * the counter's yes and the rikma's clock restarts with it. Once agreed, a
   * split whose date is still ahead waits for it and runs on that day's numbers.
   */
  import { t, locale } from '$lib/translations';
  import { toast } from 'svelte-sonner';
  import { executeAction } from '$lib/client/actionClient';

  /** @type {{ tosplitId: string | number, projectId: string | number, closesAt?: string | null }} */
  let { tosplitId, projectId, closesAt = null } = $props();

  const DAY = 24 * 60 * 60 * 1000;
  const toInput = (/** @type {Date} */ d) => d.toISOString().slice(0, 10);

  let open = $state(false);
  let busy = $state(false);
  let picked = $state(toInput(new Date(Date.now() + 7 * DAY)));
  let minDate = toInput(new Date(Date.now() + DAY));

  let closes = $derived(closesAt ? new Date(closesAt) : null);
  let label = $derived(
    closes && !Number.isNaN(closes.getTime())
      ? closes.toLocaleDateString($locale === 'en' ? 'en-GB' : $locale, { day: 'numeric', month: 'short', year: 'numeric' })
      : null
  );

  function plus(/** @type {number} */ days) {
    picked = toInput(new Date(Date.now() + days * DAY));
  }

  async function send() {
    if (!picked || busy) return;
    busy = true;
    try {
      // End of the chosen day: the sales of that whole day are counted.
      const when = new Date(`${picked}T23:59:00`);
      const res = await executeAction('counterTosplitDate', {
        tosplitId: String(tosplitId),
        projectId: String(projectId),
        closesAt: when.toISOString()
      });
      if (res?.success) {
        toast.success($t('lev.splitDate.sent'));
        open = false;
      }
    } finally {
      busy = false;
    }
  }
</script>

<div class="split-date">
  <p class="split-date-line">
    {#if label}
      {$t('lev.splitDate.closesOn', { date: label })}
    {:else}
      {$t('lev.splitDate.closesNow')}
    {/if}
  </p>
  {#if !open}
    <button type="button" class="split-date-link" onclick={() => (open = true)}>
      {$t('lev.splitDate.counter')}
    </button>
  {:else}
    <div class="split-date-form">
      <p class="split-date-hint">{$t('lev.splitDate.hint')}</p>
      <div class="split-date-quick">
        <button type="button" onclick={() => plus(7)}>{$t('lev.splitDate.week')}</button>
        <button type="button" onclick={() => plus(14)}>{$t('lev.splitDate.twoWeeks')}</button>
        <button type="button" onclick={() => plus(30)}>{$t('lev.splitDate.month')}</button>
      </div>
      <input type="date" bind:value={picked} min={minDate} aria-label={$t('lev.splitDate.pick')} dir="ltr" />
      <div class="split-date-actions">
        <button type="button" class="split-date-send" disabled={busy} onclick={send}>{$t('lev.splitDate.send')}</button>
        <button type="button" class="split-date-link" onclick={() => (open = false)}>{$t('lev.splitDate.cancel')}</button>
      </div>
    </div>
  {/if}
</div>

<style>
  .split-date {
    margin-top: 8px;
    padding: 8px 12px;
    border-radius: 14px;
    border: 1px solid var(--surface-line);
    background: rgb(var(--surface-2-rgb));
    color: rgb(var(--surface-ink-rgb));
    text-align: start;
    font-size: 13px;
  }
  .split-date-line {
    margin: 0;
    font-weight: 600;
  }
  .split-date-hint {
    margin: 4px 0;
    color: rgb(var(--surface-muted-rgb));
  }
  .split-date-link {
    margin-top: 4px;
    background: none;
    border: 0;
    padding: 0;
    color: var(--barbi-pink, #e11d74);
    text-decoration: underline;
    cursor: pointer;
    font-size: 13px;
  }
  .split-date-form {
    display: grid;
    gap: 6px;
    margin-top: 6px;
  }
  .split-date-quick {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }
  .split-date-quick button {
    padding: 3px 10px;
    border-radius: 999px;
    border: 1px solid var(--surface-line);
    background: transparent;
    color: inherit;
    cursor: pointer;
  }
  .split-date-form input[type='date'] {
    padding: 4px 8px;
    border-radius: 10px;
    border: 1px solid var(--surface-line);
    background: transparent;
    color: inherit;
    max-width: 180px;
  }
  .split-date-actions {
    display: flex;
    gap: 12px;
    align-items: center;
  }
  .split-date-send {
    padding: 5px 14px;
    border-radius: 999px;
    border: 0;
    background: var(--gold, #d4a017);
    color: var(--barbi-pink, #7a0e3f);
    font-weight: 700;
    cursor: pointer;
  }
  .split-date-send:disabled {
    opacity: 0.6;
  }
</style>
