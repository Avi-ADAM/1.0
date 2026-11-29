<script>
  /**
   * The line under a transfer card that came from a split that ran by itself
   * (docs/inprogress/PLAN_SPLIT_SCHEDULE.md §3.1–3.2). The split itself has
   * nothing left to approve or contest — the rikma agreed on the rule or the
   * date — so the only action is the transfer above it; this says why, and
   * where the split's details are.
   *
   * It also carries the partner's own giving to 1💗1 on this split: their share
   * in it, the suggestion (a percent of that share), and — on a tap — the same
   * SiteShareDecision every other gate uses. Deciding closes the pending row the
   * run seeded, so the standalone "giving" card leaves the heart with it.
   */
  import { t, locale } from '$lib/translations';
  import { toast } from 'svelte-sonner';
  import { getLevItem } from './levItemContext.js';
  import { executeAction } from '$lib/client/actionClient';
  import { openSiteShareDecisionsStore } from '$lib/stores/levStores';
  import { useFormatMoney } from '$lib/money/context.svelte';
  import { DEFAULT_SITE_SHARE_CONFIG } from '$lib/revenue/config';
  import SiteShareDecision from '$lib/components/revenue/SiteShareDecision.svelte';

  const levItem = getLevItem();
  const fmtMoney = useFormatMoney();
  let item = $derived(levItem?.item ?? null);
  let trigger = $derived(item?.splitTrigger ?? null);
  let auto = $derived(trigger === 'scheduled' || trigger === 'agreedDate');
  let day = $derived.by(() => {
    const d = item?.splitClosesAt ? new Date(item.splitClosesAt) : null;
    return d && !Number.isNaN(d.getTime())
      ? d.toLocaleDateString($locale === 'en' ? 'en-GB' : $locale, { day: 'numeric', month: 'short', year: 'numeric' })
      : '';
  });

  // My still-open giving decision on this split, if the run seeded one.
  let decision = $derived(
    item?.splitId ? ($openSiteShareDecisionsStore ?? []).find((d) => String(d.tosplitId) === String(item.splitId)) ?? null : null
  );
  const pct = Math.round(DEFAULT_SITE_SHARE_CONFIG.pctProvider * 100);

  let open = $state(false);
  let busy = $state(false);

  async function onDecide(payload) {
    if (busy || !decision) return;
    busy = true;
    try {
      const res = await executeAction('decideSiteShare', {
        tosplitId: String(decision.tosplitId),
        projectId: String(decision.projectId),
        recive_project: decision.reciveProjectId ? String(decision.reciveProjectId) : undefined,
        decision: payload.decision,
        amount: payload.amount,
        direction: payload.direction,
        reason: payload.reason,
        proposedAmount: decision.proposedAmount,
        basisAmount: decision.basisAmount
      });
      if (res?.success) {
        toast.success($t('lev.revenue.siteShareAutoApprovedCard.saved'));
        const id = decision.contributionId;
        openSiteShareDecisionsStore.update((list) => list.filter((d) => d.contributionId !== id));
        open = false;
      } else {
        toast.error($t('lev.revenue.siteShareAutoApprovedCard.errSave'));
      }
    } catch {
      toast.error($t('lev.revenue.siteShareAutoApprovedCard.errNet'));
    } finally {
      busy = false;
    }
  }
</script>

{#if auto}
  <div class="auto-split-note">
    <p class="m-0">
      <span class="font-semibold">
        {trigger === 'scheduled' ? $t('lev.autoSplit.scheduled') : $t('lev.autoSplit.agreedDate')}{day ? ` · ${day}` : ''}
      </span>
      <span class="block">{$t('lev.autoSplit.onlyTransfer')}</span>
      {#if item?.projectId}
        <!-- The split screen: its calendar, and the archive with every split's transfers. -->
        <a class="underline" href="/moach/{item.projectId}/split">{$t('lev.autoSplit.details')}</a>
      {/if}
    </p>

    {#if decision && Number(decision.basisAmount) > 0}
      <div class="auto-split-give">
        <p class="m-0">
          {$t('lev.autoSplit.giveLine', {
            share: fmtMoney(Number(decision.basisAmount)),
            percent: pct,
            amount: fmtMoney(Number(decision.proposedAmount))
          })}
        </p>
        {#if !open}
          <button type="button" class="auto-split-give-btn" onclick={() => (open = true)}>{$t('lev.autoSplit.giveCta')}</button>
        {:else}
          <SiteShareDecision
            proposed={decision.proposedAmount}
            basis={decision.basisAmount}
            projectId={decision.projectId}
            initial={null}
            {busy}
            onDecide={(payload) => onDecide(payload)}
          />
        {/if}
      </div>
    {/if}
  </div>
{/if}

<style>
  .auto-split-note {
    margin: 6px 0 0;
    padding: 6px 12px;
    border-radius: 12px;
    border: 1px solid var(--surface-line);
    background: rgb(var(--surface-2-rgb));
    color: rgb(var(--surface-ink-rgb));
    font-size: 12px;
    text-align: start;
    display: grid;
    gap: 6px;
  }
  .auto-split-give {
    display: grid;
    gap: 6px;
    padding-top: 6px;
    border-top: 1px dashed var(--surface-line);
  }
  .auto-split-give-btn {
    justify-self: start;
    padding: 4px 12px;
    border-radius: 999px;
    border: 0;
    background: var(--gold, #d4a017);
    color: var(--barbi-pink, #7a0e3f);
    font-weight: 700;
    cursor: pointer;
  }
</style>
