<script lang="ts">
  /**
   * A rikma's shares of the profits of the rikmas it is a partner in
   * (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §1.3, K4).
   *
   * The money goes to the rikma, so nobody is named on it until a member takes
   * it on; until then it waits, and that is what the button here is for. Whoever
   * holds it answers what arrived, with the same acts as any transfer, and what
   * they confirm becomes the rikma's income. Draws nothing when no share is open.
   */
  import { onMount } from 'svelte';
  import { toast } from 'svelte-sonner';
  import { t, locale } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import { nameOf } from '$lib/translation/memberName';
  import { formatMoney } from '$lib/money/format';
  import { useRealtime } from '$lib/realtime/bus.svelte';
  import TransferActions from '$lib/components/lev/cards/TransferActions.svelte';
  import { SURFACE, WELL, TITLE, BODY, MUTED, BTN_PRIMARY, BTN_GHOST } from '$lib/components/stipend/ui.js';
  import type { StakeShare, StakeShareLeg } from '$lib/server/actions/configs/stakeShare';

  let { projectId }: { projectId: string } = $props();

  let shares = $state<StakeShare[]>([]);
  let busy = $state(false);

  async function load() {
    try {
      const res = await executeAction('getStakeIncome', { projectId }, { showErrorToast: false });
      if (res?.success) shares = res.data?.shares ?? [];
      else console.error('[stake shares] load failed:', res?.error);
    } catch (e) {
      console.error('[stake shares] load failed:', e);
    }
  }
  onMount(load);
  // Someone else took the share, the giver sent it, or it settled by silence.
  useRealtime(['project:*', 'split:*'], () => {
    if (!busy) load();
  });

  const settled = (leg: StakeShareLeg) => leg.status === 'settled';
  const money = (s: StakeShare, amount: number) => formatMoney(amount, (s.currency ?? 'ILS') as never, $locale);

  function errorText(res: { error?: { message?: string } } | null | undefined) {
    const msg = res?.error?.message ?? '';
    return msg.startsWith('stake.errors.') ? $t(msg) : $t('stake.errors.generic');
  }

  async function hold(s: StakeShare, release = false) {
    if (busy || !s.tosplitId) return;
    busy = true;
    try {
      const res = await executeAction(
        'holdStakeTransfer',
        { projectId: s.partner.id, tosplitId: s.tosplitId, ...(release ? { release } : {}) },
        { showErrorToast: false }
      );
      if (res?.success) toast.success($t(release ? 'stake.shares.releasedToast' : 'stake.shares.heldToast'));
      else toast.error(errorText(res));
      await load();
    } finally {
      busy = false;
    }
  }

  async function answer(leg: StakeShareLeg, act?: string, input: { amount?: number; dueAt?: string } = {}) {
    if (busy) return;
    busy = true;
    try {
      const res = await executeAction(
        'confirmStakeIncome',
        { halukaId: leg.halukaId, ...(act ? { act } : {}), ...input },
        { showErrorToast: false }
      );
      if (!res?.success) toast.error(errorText(res));
      else if (res.data?.stakeIncome) toast.success($t('stake.shares.recordedToast'));
      // The money is received either way; only its line in the rikma's books is missing.
      else if (settled(leg) || res.data?.view?.status === 'settled') toast.warning($t('stake.shares.notRecordedToast'));
      else toast.success($t('stake.shares.savedToast'));
      await load();
    } finally {
      busy = false;
    }
  }
</script>

{#if shares.length > 0}
  <section class="{SURFACE} space-y-3 p-5" aria-labelledby="stake-shares-title">
    <h2 id="stake-shares-title" class={TITLE}>{$t('stake.shares.title')}</h2>
    <p class={MUTED}>{$t('stake.shares.intro')}</p>
    <ul class="space-y-3">
      {#each shares as s (s.key)}
        <li class="{WELL} space-y-3 px-4 py-3">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <p class="{BODY} text-sm">{$t('stake.shares.from', { host: s.host.name })}</p>
            <strong class={TITLE}><bdi>{money(s, s.amount)}</bdi></strong>
          </div>

          {#if !s.holder}
            <p class={MUTED}>{$t('stake.shares.waiting')}</p>
            <button type="button" class="{BTN_PRIMARY} px-4 py-2" disabled={busy} onclick={() => hold(s)}>{$t('stake.shares.hold')}</button>
          {:else if !s.iHold}
            <p class={MUTED}>{$t('stake.shares.heldBy', { name: $nameOf(s.holder) })}</p>
          {:else}
            <p class={MUTED}>{$t('stake.shares.iHold')}</p>
            {#each s.legs as leg (leg.halukaId)}
              <div class="space-y-2 border-t border-gray-200 pt-3 dark:border-slate-700">
                <p class="{BODY} text-sm">
                  {$t('stake.shares.leg', { name: $nameOf(leg.giver), amount: money(s, leg.amount) })}
                </p>
                {#if settled(leg)}
                  <p class={MUTED}>{$t('stake.shares.notRecorded')}</p>
                  <button type="button" class="{BTN_PRIMARY} px-4 py-2" disabled={busy} onclick={() => answer(leg)}>{$t('stake.shares.record')}</button>
                {:else if leg.view}
                  <TransferActions view={leg.view} currency={s.currency} {busy} onAct={(act, input) => answer(leg, act, input)} />
                {/if}
              </div>
            {/each}
            {#if s.canRelease}
              <button type="button" class="{BTN_GHOST} px-4 py-2" disabled={busy} onclick={() => hold(s, true)}>{$t('stake.shares.release')}</button>
            {/if}
          {/if}
        </li>
      {/each}
    </ul>
  </section>
{/if}
