<script>
  /**
   * A one-off resource on its way, for everyone in the rikma (`$lib/resources/delivery`).
   *
   * From the moment it was agreed the card is on all their hearts, and the first thing on
   * it is the talk: where it is brought, when, what is needed. Whoever brings it says so
   * here (all, or a part) or steps back. Then everyone answers what was said: it arrived,
   * it arrived differently, or let's clarify. There is no "no".
   */
  import { t } from '$lib/translations';
  import { lang } from '$lib/stores/lang.js';
  import { toast } from 'svelte-sonner';
  import Money from '$lib/components/money/Money.svelte';
  import CurrencySymbol from '$lib/components/money/CurrencySymbol.svelte';
  import { executeAction } from '$lib/client/actionClient';
  import { resourceUnits } from '$lib/resources/value';
  import { MIN_NOTE, deliveredValue, isAll, missing, versionTerms } from '$lib/resources/delivery';

  /**
   * @typedef {Object} Props
   * @property {import('$lib/resources/delivery').Delivery} delivery
   * @property {import('$lib/resources/value').ResourceTerms} terms
   * @property {string} askId
   * @property {string} projectId
   * @property {string | null} giverId
   * @property {string} giverName
   * @property {string} myid
   * @property {boolean} already - I signed the version on the table
   * @property {string | null} [deadline]
   * @property {(id: string) => string} [nameOf] - a member's name by id
   * @property {string} [title] - what is being brought: the name of the talk
   * @property {(payload: { forumId: string, projectId: string, title: string }) => void} [onChat]
   * @property {(closed: boolean) => void} [onDone] - my answer was recorded; `closed`: this card is over
   */

  /** @type {Props} */
  let {
    delivery,
    terms,
    askId,
    projectId,
    giverId,
    giverName,
    myid,
    already,
    deadline = null,
    nameOf = () => '',
    title = '',
    onChat,
    onDone
  } = $props();

  const uid = $props.id();
  const mine = $derived(!!giverId && String(giverId) === String(myid));
  const waiting = $derived(delivery.stage === 'waiting');
  const kind = $derived(delivery.measure.kind);
  /** How many of it at once, when it is counted by time (three rooms a night). */
  const units = $derived(kind === 'time' ? resourceUnits(terms) : 1);
  const canStepBack = $derived(mine && (waiting || delivery.amount === 0));

  /** @type {'' | 'part' | 'counter' | 'other' | 'withdraw'} */
  let form = $state('');
  let arrived = $state(/** @type {'all' | 'part' | 'none'} */ ('part'));
  let count = $state(/** @type {number | null} */ (null));
  let unitCount = $state(/** @type {number | null} */ (null));
  let rest = $state(/** @type {'more' | 'other' | 'none'} */ ('more'));
  let note = $state('');
  let busy = $state(false);
  let chatOpening = $state(false);
  let endsMembership = $state(/** @type {boolean | null} */ (null));

  const amount = $derived(
    arrived === 'all'
      ? delivery.expected
      : arrived === 'none'
        ? 0
        : (Number(count) || 0) * (units > 1 ? Number(unitCount) || 0 : 1)
  );
  const partial = $derived(!isAll(delivery, amount));
  const problem = $derived(
    amount > delivery.expected + 1e-6
      ? 'tooMuch'
      : arrived === 'part' && (amount <= 0 || !partial)
        ? 'howMuch'
        : partial && note.trim().length < MIN_NOTE
          ? 'note'
          : !waiting && Math.abs(amount - (delivery.amount ?? 0)) < 1e-6 && (!partial || rest === delivery.rest)
            ? 'same'
            : ''
  );

  /** @param {number} n */
  const num = (n) => n.toLocaleString($lang, { maximumFractionDigits: 2 });
  /** @param {number} n */
  const counted = (n) => {
    const key =
      kind === 'units' ? 'units' : terms.kindOf === 'daily' ? 'days' : terms.kindOf === 'monthly' ? 'months' : 'years';
    return $t(`lev.delivery.count.${key}`, { count: num(n) });
  };

  /** @param {'part' | 'counter' | 'other' | 'withdraw'} which */
  function openForm(which) {
    form = which;
    note = '';
    count = null;
    unitCount = units > 1 ? units : null;
    arrived = kind === 'whole' ? 'none' : 'part';
    rest = 'more';
    endsMembership = null;
    if (which === 'withdraw') checkMembership();
  }

  async function checkMembership() {
    const res = await executeAction('withdrawDelivery', { askId, projectId, preview: true }, { showErrorToast: false }).catch(() => null);
    endsMembership = res?.success ? res.data?.endsMembership === true : null;
  }

  /**
   * @param {() => Promise<any>} send
   * @param {string} said
   */
  async function act(send, said) {
    if (busy) return;
    busy = true;
    try {
      const res = await send();
      if (!res?.success) {
        const moved = ['CONFLICT', 'ALREADY_RESOLVED'].includes(res?.error?.code ?? '');
        toast.error($t(moved ? 'lev.delivery.toast.moved' : 'lev.delivery.toast.failed'));
        return;
      }
      form = '';
      toast.success(res.data?.consensus ? $t('lev.delivery.toast.settled') : said);
      onDone?.(res.data?.consensus === true || res.data?.openMashaabimId != null);
    } catch (e) {
      console.error('[DeliveryPanel]', e);
      toast.error($t('lev.delivery.toast.failed'));
    } finally {
      busy = false;
    }
  }

  /**
   * @param {number} howMuch
   * @param {'more' | 'other' | 'none' | undefined} left
   */
  const propose = (howMuch, left) =>
    act(
      () =>
        executeAction(
          'proposeDelivery',
          {
            askId,
            projectId,
            amount: howMuch,
            order: delivery.order,
            ...(isAll(delivery, howMuch) ? {} : { rest: left }),
            ...(note.trim() ? { note: note.trim() } : {})
          },
          { shown: versionTerms(terms, howMuch, giverId), showErrorToast: false }
        ),
      $t('lev.delivery.toast.sent')
    );

  const approve = () =>
    act(
      () =>
        executeAction(
          'voteOnMaap',
          { askId, projectId, what: true, order: delivery.order },
          { shown: versionTerms(terms, delivery.amount ?? 0, giverId), showErrorToast: false }
        ),
      $t('lev.delivery.toast.signed')
    );

  const withdraw = () =>
    act(
      () => executeAction('withdrawDelivery', { askId, projectId, ...(note.trim() ? { note: note.trim() } : {}) }, { showErrorToast: false }),
      $t('lev.delivery.toast.withdrawn')
    );

  async function chat() {
    if (chatOpening) return;
    chatOpening = true;
    try {
      const res = await executeAction('ensureVoteForum', { entityType: 'maap', entityId: askId, projectId }, { showErrorToast: false });
      const forumId = res?.success ? res.data?.forumId : null;
      if (forumId) onChat?.({ forumId: String(forumId), projectId, title });
      else toast.error($t('lev.delivery.toast.failed'));
    } catch (e) {
      console.error('[DeliveryPanel] opening the chat failed:', e);
      toast.error($t('lev.delivery.toast.failed'));
    } finally {
      chatOpening = false;
    }
  }

  const until = $derived(
    deadline && !Number.isNaN(Date.parse(deadline))
      ? new Date(deadline).toLocaleString($lang, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
      : ''
  );

  const btn = 'rounded-xl px-4 py-3 text-sm font-semibold transition-colors disabled:opacity-60';
  const quiet = `${btn} border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700`;
  const main = `${btn} flex-1 bg-gradient-to-r from-barbi to-mpink text-white shadow-md hover:shadow-lg`;
  const field =
    'rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-base text-gray-900 dark:text-gray-100';
</script>

{#snippet quantity(/** @type {number} */ n)}
  {#if kind === 'value'}<Money amount={n} {projectId} fraction="full" />{:else if kind === 'whole'}{$t(
      n > 0 ? 'lev.delivery.count.all' : 'lev.delivery.count.nothing'
    )}{:else}{counted(n)}{/if}
{/snippet}

{#snippet chatButton(/** @type {string} */ label)}
  <button
    type="button"
    onclick={chat}
    disabled={chatOpening}
    class="{btn} flex-1 border-2 border-sky-600 dark:border-sky-400 text-sky-800 dark:text-sky-200 hover:bg-sky-50 dark:hover:bg-sky-900/30"
  >
    💬 {label}
  </button>
{/snippet}

<section class="flex flex-col gap-3 text-gray-800 dark:text-gray-100" aria-label={$t('lev.delivery.aria')}>
  {#if delivery.partial}
    <p class="text-sm">{$t('lev.delivery.leftToBring')} <strong>{@render quantity(delivery.expected)}</strong></p>
  {/if}

  {#if waiting}
    <div>
      <p class="font-bold">
        {mine ? $t('lev.delivery.waitingMine') : $t('lev.delivery.waitingFor', { name: giverName })}
      </p>
      <p class="text-sm text-gray-600 dark:text-gray-300">{$t('lev.delivery.coordinate')}</p>
    </div>
  {:else}
    <div class="rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-800 p-3">
      <p class="text-sm text-gray-600 dark:text-gray-300">
        {$t('lev.delivery.said', { name: nameOf(delivery.by ?? '') || giverName })}
      </p>
      <p class="text-lg font-bold">
        {#if delivery.amount === 0}
          {$t('lev.delivery.nothingArrived')}
        {:else if isAll(delivery, delivery.amount ?? 0)}
          {$t('lev.delivery.allArrived')} {#if kind !== 'whole'}<span class="font-normal">({@render quantity(delivery.amount ?? 0)})</span>{/if}
        {:else}
          {$t('lev.delivery.arrived')} {@render quantity(delivery.amount ?? 0)}
          <span class="font-normal">{$t('lev.delivery.outOf')} {@render quantity(delivery.expected)}</span>
        {/if}
      </p>
      {#if missing(delivery, delivery.amount ?? 0) > 0}
        <p class="text-sm">{$t(`lev.delivery.rest.${delivery.rest}`, { name: giverName })}</p>
      {/if}
      {#if delivery.note}<p class="mt-1 text-sm italic" dir="auto">"{delivery.note}"</p>{/if}
      <p class="mt-1 text-sm">
        {$t('lev.delivery.willBeFiled')} <Money amount={delivery.value} {projectId} fraction="full" />
      </p>
      {#if until}
        <p class="mt-1 text-xs text-gray-600 dark:text-gray-300">{$t('lev.delivery.silence', { when: until })}</p>
      {/if}
    </div>
  {/if}

  {#if delivery.history.length > (waiting ? 0 : 1)}
    <details class="text-sm">
      <summary class="cursor-pointer text-gray-600 dark:text-gray-300">{$t('lev.delivery.history')}</summary>
      <ul class="mt-1 flex flex-col gap-1">
        {#each waiting ? delivery.history : delivery.history.slice(0, -1) as v (v.round)}
          <li>
            <strong>{nameOf(v.by ?? '') || giverName}:</strong>
            {@render quantity(v.amount)}{#if v.note}<span dir="auto"> · "{v.note}"</span>{/if}
          </li>
        {/each}
      </ul>
    </details>
  {/if}

  {#if form === 'withdraw'}
    <div class="flex flex-col gap-2 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-800 p-3">
      <p class="font-bold">{$t('lev.delivery.withdraw.title')}</p>
      <p class="text-sm">{$t('lev.delivery.withdraw.what')}</p>
      {#if endsMembership}
        <p class="rounded-lg bg-amber-100 p-2 text-sm font-semibold text-amber-900">{$t('lev.delivery.withdraw.endsMembership')}</p>
      {/if}
      <label class="flex flex-col gap-1 text-sm" for="{uid}-why">
        {$t('lev.delivery.withdraw.why')}
        <textarea id="{uid}-why" class={field} rows="2" maxlength="500" dir="auto" bind:value={note}></textarea>
      </label>
      <div class="flex gap-2">
        <button type="button" class={quiet} onclick={() => (form = '')}>{$t('lev.delivery.back')}</button>
        <button type="button" class={main} disabled={busy} onclick={withdraw}>{$t('lev.delivery.withdraw.confirm')}</button>
      </div>
    </div>
  {:else if form === 'other'}
    <div class="flex flex-col gap-2 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-800 p-3">
      <p class="font-bold">{$t('lev.delivery.other.title')}</p>
      <p class="text-sm">{$t('lev.delivery.other.what', { name: giverName })}</p>
      <label class="flex flex-col gap-1 text-sm" for="{uid}-why">
        {$t('lev.delivery.why')}
        <textarea id="{uid}-why" class={field} rows="2" maxlength="1000" dir="auto" bind:value={note}></textarea>
      </label>
      <div class="flex gap-2">
        <button type="button" class={quiet} onclick={() => (form = '')}>{$t('lev.delivery.back')}</button>
        <button type="button" class={main} disabled={busy || note.trim().length < MIN_NOTE} onclick={() => propose(0, 'other')}>
          {$t('lev.delivery.send')}
        </button>
      </div>
    </div>
  {:else if form}
    <div class="flex flex-col gap-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-800 p-3">
      <p class="font-bold">{$t(form === 'part' ? 'lev.delivery.partTitle' : 'lev.delivery.counterTitle')}</p>
      {#if form === 'counter'}
        <fieldset class="flex flex-wrap gap-x-4 gap-y-2 text-sm">
          <legend class="sr-only">{$t('lev.delivery.counterTitle')}</legend>
          {#each kind === 'whole' ? ['all', 'none'] : ['all', 'part', 'none'] as option (option)}
            <label class="flex items-center gap-2">
              <input type="radio" name="{uid}-arrived" value={option} bind:group={arrived} />
              {$t(`lev.delivery.option.${option}`)}
            </label>
          {/each}
        </fieldset>
      {/if}
      {#if arrived === 'part' && kind !== 'whole'}
        <div class="flex flex-wrap items-end gap-3">
          {#if units > 1}
            <label class="flex flex-col gap-1 text-sm" for="{uid}-units">
              {$t('lev.delivery.howManyUnits')}
              <input id="{uid}-units" type="number" min="0" max={units} step="any" class="{field} w-28" bind:value={unitCount} />
            </label>
          {/if}
          <label class="flex flex-col gap-1 text-sm" for="{uid}-count">
            {kind === 'value' ? $t('lev.delivery.worth') : kind === 'units' ? $t('lev.delivery.howManyUnits') : $t('lev.delivery.howLong')}
            <span class="flex items-center gap-2">
              <input id="{uid}-count" type="number" min="0" step="any" class="{field} w-32" bind:value={count} />
              {#if kind === 'value'}<CurrencySymbol />{:else if kind === 'time'}{$t(`lev.delivery.period.${terms.kindOf}`)}{/if}
            </span>
          </label>
          <p class="py-2 text-sm text-gray-600 dark:text-gray-300">
            {$t('lev.delivery.outOf')} {@render quantity(delivery.expected)}
          </p>
        </div>
      {/if}
      {#if partial}
        <fieldset class="flex flex-col gap-2 text-sm">
          <legend class="mb-1 font-semibold">{$t('lev.delivery.whatOfRest')}</legend>
          {#each /** @type {const} */ (['more', 'other', 'none']) as option (option)}
            <label class="flex items-center gap-2">
              <input type="radio" name="{uid}-rest" value={option} bind:group={rest} />
              {$t(`lev.delivery.rest.${option}`, { name: giverName })}
            </label>
          {/each}
        </fieldset>
        <label class="flex flex-col gap-1 text-sm" for="{uid}-why">
          {$t('lev.delivery.why')}
          <textarea id="{uid}-why" class={field} rows="2" maxlength="1000" dir="auto" bind:value={note}></textarea>
        </label>
      {/if}
      <p class="text-sm">
        {$t('lev.delivery.willBeFiled')}
        <Money amount={deliveredValue(terms, Math.min(amount, delivery.expected))} {projectId} fraction="full" />
      </p>
      {#if problem}<p class="text-sm text-gray-600 dark:text-gray-300" role="status">{$t(`lev.delivery.problem.${problem}`)}</p>{/if}
      <div class="flex gap-2">
        <button type="button" class={quiet} onclick={() => (form = '')}>{$t('lev.delivery.back')}</button>
        <button type="button" class={main} disabled={busy || problem !== ''} onclick={() => propose(amount, rest)}>
          {$t('lev.delivery.send')}
        </button>
      </div>
    </div>
  {:else if waiting}
    <div class="flex flex-wrap gap-2">
      {@render chatButton($t('lev.delivery.chatCoordinate'))}
      {#if mine}
        <button type="button" class={main} disabled={busy} onclick={() => propose(delivery.expected, undefined)}>
          {$t('lev.delivery.gave')}
        </button>
      {/if}
    </div>
    <div class="flex flex-wrap gap-2">
      {#if mine}
        {#if kind !== 'whole'}
          <button type="button" class={quiet} onclick={() => openForm('part')}>{$t('lev.delivery.gavePart')}</button>
        {/if}
        <button type="button" class={quiet} onclick={() => openForm('withdraw')}>{$t('lev.delivery.cannot')}</button>
      {:else}
        <button type="button" class={quiet} onclick={() => openForm('other')}>{$t('lev.delivery.findOther')}</button>
      {/if}
    </div>
  {:else}
    {#if already}
      <p class="text-center text-sm text-gray-600 dark:text-gray-300">{$t('lev.delivery.signed')}</p>
    {/if}
    <div class="flex flex-wrap gap-2">
      {#if !already}
        <button type="button" class={main} disabled={busy} onclick={approve}>
          {$t(delivery.amount === 0 ? 'lev.delivery.agreeNothing' : 'lev.delivery.received')}
        </button>
      {/if}
      <button type="button" class="{quiet} flex-1" onclick={() => openForm('counter')}>{$t('lev.delivery.receivedOther')}</button>
      {@render chatButton($t('lev.delivery.clarify'))}
    </div>
    {#if canStepBack}
      <button type="button" class="{quiet} self-start" onclick={() => openForm('withdraw')}>{$t('lev.delivery.cannot')}</button>
    {/if}
  {/if}
</section>
