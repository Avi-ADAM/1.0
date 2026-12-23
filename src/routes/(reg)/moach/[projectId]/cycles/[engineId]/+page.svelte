<script lang="ts">
  /**
   * Every open monthly cycle of one recurring resource that waits for this
   * member, signed in one click (docs/inprogress/PLAN_CONVERSION_FUNNEL.md C1.2).
   *
   * Each cycle stays its own vote: the button runs one `voteOnMaap` per row,
   * with the figure that row shows, and reports how many went through. The
   * responsible member's yes is their report of the month's amount, so for them
   * every row is an amount they can correct before signing. Countering one
   * month, or talking about it, stays on that month's card in the heart.
   */
  import { t, locale } from '$lib/translations';
  import { nameOf } from '$lib/translation/memberName';
  import Money from '$lib/components/money/Money.svelte';
  import { executeAction } from '$lib/client/actionClient';
  import { levFocusHref } from '$lib/notices/links';
  import { signParams, type CycleRow } from '$lib/recurring/cycleSign';

  let { data } = $props();

  type Status = 'idle' | 'signing' | 'signed' | 'failed';

  let view = $derived(data.view);
  let projectId = $derived(String(data.projectId ?? view.projectId ?? ''));

  // The responsible member's corrections, one per cycle; a row they did not
  // touch signs the figure it shows.
  let edits = $state<Record<string, number>>({});
  let status = $state<Record<string, Status>>({});
  let busy = $state(false);
  let result = $state<{ signed: number; failed: number } | null>(null);

  /** What signing this row records. */
  function figureOf(c: CycleRow): number {
    if (!view.isResponsible) return c.amount;
    const v = Number(edits[c.id] ?? c.amount);
    return Number.isFinite(v) && v >= 0 ? v : 0;
  }

  let open = $derived(view.cycles.filter((c: CycleRow) => c.state === 'sign' && status[c.id] !== 'signed'));
  let total = $derived(open.reduce((sum: number, c: CycleRow) => sum + figureOf(c), 0));

  function monthOf(c: CycleRow): string {
    if (!c.start) return '';
    const d = new Date(c.start);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat($locale || 'he', { month: 'long', year: 'numeric' }).format(d);
  }

  async function signAll() {
    if (busy || open.length === 0) return;
    busy = true;
    result = null;
    let signed = 0;
    let failed = 0;
    // One after another: each vote reads the cycle fresh, and the rikma's last
    // signature on a cycle settles it — never two of them racing on one row.
    for (const c of [...open]) {
      status[c.id] = 'signing';
      try {
        const res = await executeAction(
          'voteOnMaap',
          signParams(c, projectId, view.isResponsible, figureOf(c)),
          {
            showErrorToast: false,
            skipUpdateStrategy: true,
            shown: { holder: view.responsible?.id, value: figureOf(c) }
          }
        );
        if (res?.success) {
          status[c.id] = 'signed';
          signed++;
        } else {
          status[c.id] = 'failed';
          failed++;
        }
      } catch {
        status[c.id] = 'failed';
        failed++;
      }
    }
    result = { signed, failed };
    busy = false;
  }
</script>

<svelte:head>
  <title
    >{data.projectBase?.projectName ? `${data.projectBase.projectName} · ` : ''}{$t('resources.cycles.title', {
      name: view.name
    })} · 1lev1</title
  >
</svelte:head>

<div class="mx-auto max-w-xl px-3 py-4">
  <h1 class="mb-2 text-xl font-bold text-surfaceInk">
    {$t('resources.cycles.title', { name: view.name })}
  </h1>
  <p class="mb-4 text-sm text-surfaceMuted">
    {view.isResponsible ? $t('resources.cycles.introResponsible') : $t('resources.cycles.intro')}
  </p>

  {#if view.cycles.length === 0}
    <p class="rounded-xl border border-surfaceLine bg-surface p-4 text-center text-surfaceInk">
      {$t('resources.cycles.nothingToSign')}
    </p>
  {:else}
    <ul class="space-y-2">
      {#each view.cycles as c (c.id)}
        <li
          class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-surfaceLine bg-surface px-4 py-3 text-surfaceInk"
        >
          <span class="font-bold">
            {c.index != null ? $t('resources.cycles.cycle', { count: c.index }) : ''}
          </span>
          {#if monthOf(c)}<span class="text-sm text-surfaceMuted">{monthOf(c)}</span>{/if}

          <span class="ms-auto flex items-center gap-2">
            {#if c.state === 'awaitingReport'}
              <span class="text-sm text-surfaceMuted">
                {$t('resources.cycles.awaitingReport', { name: $nameOf(view.responsible) })}
              </span>
            {:else if status[c.id] === 'signed'}
              <Money amount={figureOf(c)} {projectId} />
              <span class="text-sm font-bold" aria-label={$t('resources.cycles.signedAlready')}>✓</span>
            {:else if view.isResponsible}
              <label class="flex items-center gap-1 text-sm">
                <span class="text-surfaceMuted">
                  {c.reported ? $t('resources.cycles.reported') : $t('resources.cycles.planned')}
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputmode="decimal"
                  class="w-28 rounded-lg border border-surfaceLine bg-surface2 px-2 py-1 text-surfaceInk"
                  bind:value={() => edits[c.id] ?? c.amount, (v) => (edits[c.id] = Number(v))}
                  disabled={busy}
                />
              </label>
            {:else}
              <Money amount={c.amount} {projectId} fraction="full" />
            {/if}
            {#if status[c.id] === 'failed'}<span class="text-sm font-bold" aria-hidden="true">!</span>{/if}
          </span>
        </li>
      {/each}
    </ul>

    {#if open.length > 0}
      <div class="mt-4 flex flex-wrap items-center gap-3">
        <span class="text-surfaceInk">
          {$t('resources.cycles.total')}: <strong><Money amount={total} {projectId} /></strong>
        </span>
        <button
          type="button"
          class="ms-auto rounded-xl bg-barbi px-5 py-2.5 font-bold text-gold disabled:opacity-60"
          disabled={busy}
          onclick={signAll}
        >
          {busy
            ? $t('resources.cycles.signing')
            : open.length === 1
              ? $t('resources.cycles.signOne')
              : $t('resources.cycles.signAll', { count: open.length })}
        </button>
      </div>
    {/if}

    {#if result}
      <p class="mt-3 text-sm text-surfaceInk" role="status">
        {#if result.signed > 0}{$t('resources.cycles.signedCount', { count: result.signed })}{/if}
        {#if result.failed > 0}{$t('resources.cycles.failedCount', { count: result.failed })}{/if}
      </p>
    {/if}
  {/if}

  <p class="mt-6 text-sm text-surfaceMuted">
    {$t('resources.cycles.otherWays')}
    <a class="underline" href={levFocusHref('wegets', projectId)}>{$t('resources.cycles.toLev')}</a>
  </p>
</div>
