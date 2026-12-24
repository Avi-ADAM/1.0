<script>
  /**
   * The footer of a money-transfer card once the transfer clock is on
   * (docs/inprogress/PLAN_MONEY_TRANSFER_CONSENT.md §3). It renders exactly the acts the server's
   * state machine offers this side (`view.acts`) — there is no "reject" among them:
   * "nothing arrived" is a report of 0 and keeps the transfer open.
   */
  import { t, locale } from '$lib/translations';
  import { formatMoney } from '$lib/money/format';
  import Lev from '../../../celim/lev.svelte';
  import Chaticon from '../../../celim/chaticon.svelte';

  /**
   * @typedef {Object} Props
   * @property {any} [view] - TransferView from getTransfer / transferAct
   * @property {string | null} [currency]
   * @property {boolean} [busy]
   * @property {(act: string, input?: { amount?: number, evidence?: string[], dueAt?: string }) => void} onAct
   * @property {() => void} [onChat]
   */

  /** @type {Props} */
  let { view, currency = null, busy = false, onAct, onChat } = $props();

  let partialOpen = $state(false);
  let partialAmount = $state('');
  let reaffirmOpen = $state(false);
  let reference = $state('');
  let delayOpen = $state(false);
  let delayDate = $state('');
  /** Tomorrow, as the earliest date the picker offers — a new date must be ahead. */
  const minDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const money = (/** @type {number | null | undefined} */ n) =>
    formatMoney(n ?? 0, /** @type {any} */ (currency || 'ILS'), $locale);
  const when = $derived(
    view?.clockUntil
      ? new Date(view.clockUntil).toLocaleString($locale, { dateStyle: 'medium', timeStyle: 'short' })
      : ''
  );
  const acts = $derived(new Set(view?.acts ?? []));
  const day = (/** @type {string | null | undefined} */ iso) =>
    iso ? new Date(iso).toLocaleDateString($locale, { dateStyle: 'medium' }) : '';

  const status = $derived.by(() => {
    if (!view) return '';
    const got = money(view.receivedAmount);
    const total = money(view.amount);
    switch (view.status) {
      case 'settled':
        return $t('lev.cards.didiget.transfer.statusSettled');
      case 'disputed':
        return $t('lev.cards.didiget.transfer.statusDisputed');
      case 'short':
        return view.role === 'receiver'
          ? $t('lev.cards.didiget.transfer.statusShortMine', { got, total, date: when })
          : $t('lev.cards.didiget.transfer.statusShortTheirs', { got, total, date: when });
      case 'sent':
        return view.role === 'receiver'
          ? $t('lev.cards.didiget.transfer.statusSentToMe', { amount: money(view.sentAmount), date: when })
          : $t('lev.cards.didiget.transfer.statusSentByMe', { amount: money(view.sentAmount), date: when });
      default:
        if (view.pendingDelay) {
          const due = day(view.pendingDelay.dueAt);
          return view.pendingDelay.by === view.role
            ? $t('lev.cards.didiget.transfer.statusDelayMine', { due, date: when })
            : $t('lev.cards.didiget.transfer.statusDelayTheirs', { due, date: when });
        }
        return view.overdue
          ? $t('lev.cards.didiget.transfer.statusOverdue')
          : when
            ? $t('lev.cards.didiget.transfer.statusDue', { date: when })
            : '';
    }
  });

  function submitPartial() {
    const n = Number(partialAmount);
    if (!Number.isFinite(n) || n < 0 || n > view.amount) return;
    onAct('receivedPartial', { amount: n });
    partialOpen = false;
  }

  function submitReaffirm() {
    const ref = reference.trim();
    onAct('reaffirm', ref ? { evidence: [ref] } : {});
    reaffirmOpen = false;
  }

  function submitDelay() {
    if (!delayDate) return;
    // End of the chosen day, in the reader's own zone: "by the 10th" includes the 10th.
    const at = new Date(`${delayDate}T23:59:00`);
    if (Number.isNaN(at.getTime()) || at.getTime() <= Date.now()) return;
    onAct('proposeDelay', { dueAt: at.toISOString() });
    delayOpen = false;
  }

  const primary =
    'flex-1 py-2 px-2 bg-gradient-to-r from-barbi to-mpink text-white font-extrabold rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50';
  const secondary =
    'flex-1 py-2 px-2 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 font-bold rounded-xl transition-all text-sm disabled:opacity-50';
</script>

<div class="w-full flex flex-col gap-2">
  {#if status}
    <p
      class="text-xs text-center rounded-lg px-2 py-1 {view.status === 'disputed' || view.overdue
        ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100'
        : 'text-gray-600 dark:text-gray-300'}"
    >
      {status}
    </p>
  {/if}

  {#if partialOpen}
    <form
      class="flex gap-2 items-center"
      onsubmit={(e) => {
        e.preventDefault();
        submitPartial();
      }}
    >
      <input
        class="flex-1 rounded-xl border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm"
        type="number"
        min="0"
        max={view.amount}
        step="0.01"
        inputmode="decimal"
        bind:value={partialAmount}
        placeholder={$t('lev.cards.didiget.transfer.partialPlaceholder', { total: money(view.amount) })}
      />
      <button type="submit" class={primary} disabled={busy}>{$t('lev.cards.didiget.transfer.report')}</button>
      <button type="button" class={secondary} onclick={() => (partialOpen = false)}>
        {$t('lev.cards.didiget.transfer.back')}
      </button>
    </form>
  {:else if reaffirmOpen}
    <form
      class="flex gap-2 items-center"
      onsubmit={(e) => {
        e.preventDefault();
        submitReaffirm();
      }}
    >
      <input
        class="flex-1 rounded-xl border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm"
        type="text"
        dir="auto"
        bind:value={reference}
        placeholder={$t('lev.cards.didiget.transfer.referencePlaceholder')}
      />
      <button type="submit" class={primary} disabled={busy}>{$t('lev.cards.didiget.transfer.report')}</button>
      <button type="button" class={secondary} onclick={() => (reaffirmOpen = false)}>
        {$t('lev.cards.didiget.transfer.back')}
      </button>
    </form>
  {:else if delayOpen}
    <form
      class="flex gap-2 items-center"
      onsubmit={(e) => {
        e.preventDefault();
        submitDelay();
      }}
    >
      <label class="flex-1 flex flex-col text-xs text-gray-600 dark:text-gray-300">
        {$t('lev.cards.didiget.transfer.delayLabel')}
        <input
          class="rounded-xl border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm"
          type="date"
          min={minDate}
          required
          bind:value={delayDate}
        />
      </label>
      <button type="submit" class={primary} disabled={busy || !delayDate}>{$t('lev.cards.didiget.transfer.report')}</button>
      <button type="button" class={secondary} onclick={() => (delayOpen = false)}>
        {$t('lev.cards.didiget.transfer.back')}
      </button>
    </form>
  {:else}
    <div class="flex flex-wrap gap-2">
      {#if acts.has('sent')}
        <button class={primary} disabled={busy} onclick={(e) => { e.stopPropagation(); onAct('sent'); }}>
          <span class="w-6 h-6"><Lev /></span>
          <span class="text-sm">{$t('lev.cards.didiget.confirmTransferred')}</span>
        </button>
      {/if}
      {#if acts.has('receivedFull')}
        <button class={primary} disabled={busy} onclick={(e) => { e.stopPropagation(); onAct('receivedFull'); }}>
          <span class="w-6 h-6"><Lev /></span>
          <span class="text-sm">{$t('lev.cards.didiget.confirmReceived')}</span>
        </button>
      {/if}
      {#if acts.has('willTopUp')}
        <button class={primary} disabled={busy} onclick={(e) => { e.stopPropagation(); onAct('willTopUp'); }}>
          {$t('lev.cards.didiget.transfer.willTopUp', { amount: money(view.remaining) })}
        </button>
      {/if}
      {#if acts.has('notYet')}
        <button class={secondary} disabled={busy} onclick={(e) => { e.stopPropagation(); onAct('notYet'); }}>
          {$t('lev.cards.didiget.transfer.notYet')}
        </button>
      {/if}
      {#if acts.has('receivedPartial')}
        <button class={secondary} disabled={busy} onclick={(e) => { e.stopPropagation(); partialOpen = true; }}>
          {$t('lev.cards.didiget.transfer.partial')}
        </button>
      {/if}
      {#if acts.has('receivedNone')}
        <button class={secondary} disabled={busy} onclick={(e) => { e.stopPropagation(); onAct('receivedNone'); }}>
          {$t('lev.cards.didiget.transfer.none')}
        </button>
      {/if}
      {#if acts.has('approveDelay')}
        <button class={primary} disabled={busy} onclick={(e) => { e.stopPropagation(); onAct('approveDelay'); }}>
          {$t('lev.cards.didiget.transfer.approveDelay')}
        </button>
      {/if}
      {#if acts.has('proposeDelay')}
        <button class={secondary} disabled={busy} onclick={(e) => { e.stopPropagation(); delayOpen = true; }}>
          {$t(view.pendingDelay ? 'lev.cards.didiget.transfer.counterDelay' : 'lev.cards.didiget.transfer.proposeDelay')}
        </button>
      {/if}
      {#if acts.has('reaffirm')}
        <button class={secondary} disabled={busy} onclick={(e) => { e.stopPropagation(); reaffirmOpen = true; }}>
          {$t('lev.cards.didiget.transfer.reaffirm')}
        </button>
      {/if}
      {#if onChat}
        <button
          class={secondary + ' flex items-center justify-center gap-2'}
          onclick={(e) => {
            e.stopPropagation();
            onChat();
          }}
        >
          <span class="w-6 h-6"><Chaticon /></span>
          <span>{$t(view.status === 'settled' ? 'lev.cards.didiget.viewHistory' : 'lev.cards.didiget.openChatClarify')}</span>
        </button>
      {/if}
    </div>
  {/if}
</div>
