<script>
  /**
   * The split screen's calendar (docs/inprogress/PLAN_SPLIT_SCHEDULE.md §5):
   * when this rikma splits its profits, the next split and the ones after it,
   * the past splits as a timeline of cards — and the way to propose another
   * rule, or counter the one on the table.
   *
   * The rule is never set from here: it is put to the rikma (`proposeSplitRule`)
   * or answered with another version (`counterSplitRule`). A rikma of one sets
   * it directly — there is nobody else to ask.
   */
  import { onMount } from 'svelte';
  import { toast } from 'svelte-sonner';
  import { t, locale } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import { useFormatMoney } from '$lib/money/context.svelte';
  import { splitRuleText } from '$lib/haluka/splitRuleText';
  import { SPLIT_FREQS } from '$lib/haluka/splitRule';
  import Spinner from '$lib/celim/Spinner.svelte';

  /** @type {{ projectId: string, myId?: string | null }} */
  let { projectId, myId = null } = $props();

  const fmtMoney = useFormatMoney();
  let cal = $state(null);
  let loading = $state(true);
  let formOpen = $state(false);
  let busy = $state(false);

  // The form's draft.
  let freq = $state('monthly');
  let weekday = $state(0);
  let monthDay = $state(1);
  let month = $state(1);
  let yearDay = $state(1);

  let loc = $derived($locale === 'en' ? 'en-GB' : $locale);
  const dayLabel = (iso, withYear = true) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) });
  };
  const weekdayName = (i) => new Date(Date.UTC(2026, 10, 29 + i)).toLocaleDateString(loc, { weekday: 'long', timeZone: 'UTC' });
  const monthName = (m) => new Date(Date.UTC(2024, m - 1, 1)).toLocaleDateString(loc, { month: 'long', timeZone: 'UTC' });
  const daysInMonth = (m) => new Date(Date.UTC(2024, m, 0)).getUTCDate();

  let proposal = $derived(cal?.proposal ?? null);
  let iSigned = $derived(!!proposal && myId != null && proposal.yes.includes(String(myId)));
  let ruleText = $derived(cal ? splitRuleText($t, cal.rule, $locale) : '');
  let periodic = $derived(cal?.rule?.freq && cal.rule.freq !== 'onPropose');

  /** The draft as a rule object. */
  let draft = $derived(
    freq === 'weekly'
      ? { freq, weekday: Number(weekday) }
      : freq === 'monthly'
        ? { freq, day: Number(monthDay) }
        : freq === 'yearly'
          ? { freq, month: Number(month), day: Math.min(Number(yearDay), daysInMonth(Number(month))) }
          : { freq }
  );

  async function load() {
    try {
      const res = await executeAction('getSplitCalendar', { projectId: String(projectId) }, { showErrorToast: false });
      cal = res?.success ? res.data : null;
    } catch (e) {
      console.error('[SplitCalendar] load failed:', e);
    } finally {
      loading = false;
    }
  }
  onMount(load);

  /** Start the form from a rule — the current one, or the one on the table. */
  function openForm(from) {
    const r = from ?? cal?.rule ?? { freq: 'monthly', day: 1 };
    freq = r.freq === 'onPropose' && !from ? 'monthly' : r.freq;
    if (r.freq === 'weekly') weekday = r.weekday;
    if (r.freq === 'monthly') monthDay = r.day;
    if (r.freq === 'yearly') {
      month = r.month;
      yearDay = r.day;
    }
    formOpen = true;
  }

  async function submit() {
    if (busy) return;
    busy = true;
    try {
      const res = proposal
        ? await executeAction('counterSplitRule', { projectId: String(projectId), decisionId: proposal.decisionId, rule: draft })
        : await executeAction('proposeSplitRule', { projectId: String(projectId), rule: draft });
      if (res?.success) {
        const d = res.data ?? {};
        toast.success(
          d.unchanged ? $t('moach.splitRule.unchanged') : d.applied ? $t('moach.splitRule.applied') : $t('moach.splitRule.proposed')
        );
        formOpen = false;
        await load();
      }
    } finally {
      busy = false;
    }
  }

  async function approve() {
    if (busy || !proposal) return;
    busy = true;
    try {
      const res = await executeAction('voteOnDecision', {
        decisionId: proposal.decisionId,
        projectId: String(projectId),
        kind: 'splitRule'
      });
      if (res?.success) {
        toast.success($t('moach.splitRule.signed'));
        await load();
      }
    } finally {
      busy = false;
    }
  }

  const triggerLabel = (s) =>
    s.trigger === 'scheduled'
      ? $t('moach.splitRule.trigger.scheduled')
      : s.trigger === 'agreedDate'
        ? $t('moach.splitRule.trigger.agreedDate')
        : $t('moach.splitRule.trigger.manual');
</script>

{#if loading}
  <section class="rounded-2xl border border-surfaceLine bg-surface text-surfaceInk p-5 sm:p-6 shadow-sm">
    <div class="flex justify-center p-6"><Spinner /></div>
  </section>
{:else if cal?.available}
  <section id="split-rule" class="rounded-2xl border border-surfaceLine bg-surface text-surfaceInk text-start p-5 sm:p-6 shadow-sm">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="text-xl font-bold text-surfaceInk">{$t('moach.splitRule.title')}</h2>
        <p class="text-sm text-surfaceMuted">{$t('moach.splitRule.sub')}</p>
      </div>
      <span class="rule-chip" class:rule-chip-on={periodic}>{ruleText}</span>
    </div>

    {#if proposal}
      <div class="proposal mt-4">
        <p class="font-semibold">
          {$t('moach.splitRule.onTable', { rule: splitRuleText($t, proposal.rule, $locale) })}
        </p>
        <p class="text-sm text-surfaceMuted">
          {#if proposal.deadline}{$t('moach.splitRule.silenceBy', { date: dayLabel(proposal.deadline) })}{/if}
          {#if proposal.round > 0} · {$t('moach.splitRule.round', { count: proposal.round + 1 })}{/if}
        </p>
        <div class="flex flex-wrap gap-2 mt-3">
          {#if !iSigned}
            <button type="button" class="btn-primary" disabled={busy} onclick={approve}>{$t('moach.splitRule.approve')}</button>
          {:else}
            <span class="text-sm text-surfaceMuted self-center">{$t('moach.splitRule.youSigned')}</span>
          {/if}
          <button type="button" class="btn-ghost" onclick={() => openForm(proposal.rule)}>{$t('moach.splitRule.counter')}</button>
        </div>
      </div>
    {:else if !formOpen}
      <button type="button" class="btn-ghost mt-4" onclick={() => openForm(null)}>
        {cal.members > 1 ? $t('moach.splitRule.propose') : $t('moach.splitRule.set')}
      </button>
    {/if}

    {#if formOpen}
      <form
        class="rule-form mt-4"
        onsubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <fieldset class="grid gap-2">
          <legend class="font-semibold mb-1">{$t('moach.splitRule.whenLegend')}</legend>
          {#each SPLIT_FREQS as f (f)}
            <label class="flex items-center gap-2">
              <input type="radio" name="split-freq" value={f} bind:group={freq} />
              <span>{$t(`moach.splitRule.freq.${f}`)}</span>
            </label>
          {/each}
        </fieldset>

        {#if freq === 'weekly'}
          <label class="field">
            <span>{$t('moach.splitRule.onWeekday')}</span>
            <select bind:value={weekday}>
              {#each [0, 1, 2, 3, 4, 5, 6] as d (d)}<option value={d}>{weekdayName(d)}</option>{/each}
            </select>
          </label>
        {:else if freq === 'monthly'}
          <label class="field">
            <span>{$t('moach.splitRule.onMonthDay')}</span>
            <select bind:value={monthDay}>
              {#each Array.from({ length: 31 }, (_, i) => i + 1) as d (d)}<option value={d}>{d}</option>{/each}
            </select>
          </label>
          {#if Number(monthDay) > 28}<p class="text-xs text-surfaceMuted">{$t('moach.splitRule.shortMonth')}</p>{/if}
        {:else if freq === 'yearly'}
          <div class="flex flex-wrap gap-3">
            <label class="field">
              <span>{$t('moach.splitRule.onMonth')}</span>
              <select bind:value={month}>
                {#each Array.from({ length: 12 }, (_, i) => i + 1) as m (m)}<option value={m}>{monthName(m)}</option>{/each}
              </select>
            </label>
            <label class="field">
              <span>{$t('moach.splitRule.onMonthDay')}</span>
              <select bind:value={yearDay}>
                {#each Array.from({ length: daysInMonth(Number(month)) }, (_, i) => i + 1) as d (d)}<option value={d}>{d}</option>{/each}
              </select>
            </label>
          </div>
        {:else if freq === 'onPropose'}
          <p class="text-sm text-surfaceMuted">{$t('moach.splitRule.onProposeHint')}</p>
        {/if}

        <p class="text-sm">{$t('moach.splitRule.preview', { rule: splitRuleText($t, draft, $locale) })}</p>
        {#if cal.members > 1}<p class="text-xs text-surfaceMuted">{$t('moach.splitRule.consentHint')}</p>{/if}

        <div class="flex gap-2">
          <button type="submit" class="btn-primary" disabled={busy}>
            {proposal ? $t('moach.splitRule.sendCounter') : cal.members > 1 ? $t('moach.splitRule.send') : $t('moach.splitRule.save')}
          </button>
          <button type="button" class="btn-ghost" onclick={() => (formOpen = false)}>{$t('moach.splitRule.cancel')}</button>
        </div>
      </form>
    {/if}

    <h3 class="font-bold mt-6 mb-2">{$t('moach.splitRule.next')}</h3>
    {#if cal.upcoming.length === 0 && cal.projected.length === 0}
      <p class="text-sm text-surfaceMuted">{$t('moach.splitRule.noneNext')}</p>
    {:else}
      <ol class="timeline">
        {#each cal.upcoming as s (s.id)}
          <li class="tl-card tl-next">
            <span class="tl-date">{dayLabel(s.date)}</span>
            <span class="tl-what">
              {s.state === 'waiting' ? $t('moach.splitRule.waiting') : $t('moach.splitRule.openVote')}
              · {triggerLabel(s)}
            </span>
            {#if s.state === 'open' && s.clockAt}
              <span class="tl-meta">{$t('moach.splitRule.silenceBy', { date: dayLabel(s.clockAt) })}</span>
            {/if}
          </li>
        {/each}
        {#each cal.projected as iso (iso)}
          <li class="tl-card tl-projected">
            <span class="tl-date">{dayLabel(iso)}</span>
            <span class="tl-what">{$t('moach.splitRule.projected')}</span>
          </li>
        {/each}
      </ol>
    {/if}

    <h3 class="font-bold mt-6 mb-2">{$t('moach.splitRule.past')}</h3>
    {#if cal.past.length === 0}
      <p class="text-sm text-surfaceMuted">{$t('moach.splitRule.nonePast')}</p>
    {:else}
      <ol class="timeline">
        {#each cal.past.slice(0, 12) as s (s.id)}
          <li class="tl-card">
            <span class="tl-date">{dayLabel(s.date)}</span>
            {#if s.state === 'empty'}
              <span class="tl-what">{$t('moach.splitRule.emptyRun')}</span>
            {:else}
              <span class="tl-amount">{fmtMoney(s.total)}</span>
              <span class="tl-what">{triggerLabel(s)}</span>
              <span class="tl-meta">
                {s.transfers === 0
                  ? $t('moach.splitRule.noTransfers')
                  : $t('moach.splitRule.transfers', { confirmed: s.confirmed, total: s.transfers })}
              </span>
            {/if}
          </li>
        {/each}
      </ol>
    {/if}
  </section>
{/if}

<style>
  .rule-chip {
    padding: 4px 12px;
    border-radius: 999px;
    border: 1px solid var(--surface-line);
    font-size: 13px;
    font-weight: 600;
  }
  .rule-chip-on {
    border-color: var(--barbi-pink);
    color: var(--barbi-pink);
  }
  .proposal {
    padding: 12px 14px;
    border-radius: 14px;
    border: 1px dashed var(--barbi-pink);
    background: rgb(var(--surface-2-rgb));
  }
  .rule-form {
    display: grid;
    gap: 12px;
    padding: 14px;
    border-radius: 14px;
    border: 1px solid var(--surface-line);
    background: rgb(var(--surface-2-rgb));
  }
  .field {
    display: grid;
    gap: 4px;
    font-size: 14px;
  }
  .field select {
    padding: 6px 10px;
    border-radius: 10px;
    border: 1px solid var(--surface-line);
    background: rgb(var(--surface-rgb));
    color: inherit;
    min-width: 140px;
  }
  .btn-primary {
    padding: 7px 16px;
    border-radius: 999px;
    border: 0;
    background: var(--barbi-pink);
    color: #fff;
    font-weight: 700;
    cursor: pointer;
  }
  .btn-primary:disabled {
    opacity: 0.6;
  }
  .btn-ghost {
    padding: 7px 16px;
    border-radius: 999px;
    border: 1px solid var(--surface-line);
    background: transparent;
    color: inherit;
    cursor: pointer;
  }
  .timeline {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 10px;
    list-style: none;
    padding: 0;
    margin: 0;
  }
  .tl-card {
    display: grid;
    gap: 2px;
    padding: 10px 12px;
    border-radius: 14px;
    border: 1px solid var(--surface-line);
    background: rgb(var(--surface-2-rgb));
  }
  .tl-next {
    border-color: var(--barbi-pink);
  }
  .tl-projected {
    border-style: dashed;
    background: transparent;
  }
  .tl-date {
    font-weight: 700;
    font-size: 14px;
  }
  .tl-amount {
    font-size: 18px;
    font-weight: 800;
  }
  .tl-what {
    font-size: 13px;
  }
  .tl-meta {
    font-size: 12px;
    color: rgb(var(--surface-muted-rgb));
  }
</style>
