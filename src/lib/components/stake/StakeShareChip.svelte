<script lang="ts">
  /**
   * One line in the heart when a rikma of mine is owed its share of a partner's
   * profits and it waits for me (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md K4): nobody holds
   * it yet, or I do and what arrived is mine to say. It opens the rikma's
   * partnerships tab, where both are done; the full heart card is K6.
   */
  import { onMount } from 'svelte';
  import { t } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import type { StakeShare } from '$lib/server/actions/configs/stakeShare';

  let share = $state<StakeShare | null>(null);

  onMount(async () => {
    try {
      const res = await executeAction('getStakeIncome', {}, { showErrorToast: false });
      const shares: StakeShare[] = res?.success ? (res.data?.shares ?? []) : [];
      share = shares.find((s) => !s.holder || s.iHold) ?? null;
    } catch (e) {
      console.warn('[lev] partner shares failed:', e);
    }
  });
</script>

{#if share}
  <a class="chip" href="/moach/{share.partner.id}/stakes">
    {$t(share.holder ? 'lev.page.shareMine' : 'lev.page.shareWaits', { partner: share.partner.name, host: share.host.name })}
  </a>
{/if}

<style>
  .chip {
    pointer-events: auto;
    padding: 0.3rem 0.9rem;
    border-radius: 9999px;
    background: rgba(15, 23, 42, 0.85);
    border: 1px solid rgba(179, 135, 40, 0.6);
    color: #fff;
    font-size: 0.75rem;
    text-align: center;
    backdrop-filter: blur(6px);
  }
  .chip:hover,
  .chip:focus-visible {
    border-color: #b38728;
    text-decoration: underline;
  }
</style>
