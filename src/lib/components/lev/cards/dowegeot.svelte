<script>
  import CurrencySymbol from '$lib/components/money/CurrencySymbol.svelte';
  import Money from '$lib/components/money/Money.svelte';
  import { t, isRtl} from '$lib/translations';
  import Lowbtn from '$lib/celim/lowbtn.svelte';
  import Lev from '../../../celim/lev.svelte';
  import { isMobileOrTablet } from '$lib/utilities/device';

  // Modernization Imports
  import CardHeader from './CardHeader.svelte';
  import VoteStatusDisplay from './VoteStatusDisplay.svelte';
  import EquityPreview from '$lib/components/equity/EquityPreview.svelte';
  import { getProjectData } from '$lib/stores/projectStore';
  import OfferGap from '$lib/components/resource/OfferGap.svelte';
  import ResourcePhotos from '$lib/components/resource/ResourcePhotos.svelte';
  import { receiptValue } from '$lib/fulfillment/stock';
  import { resourceUnits } from '$lib/resources/value';

  /**
   * @typedef {Object} Props
   * @property {boolean} [low]
   * @property {boolean} [isVisible]
   * @property {any} [agprice]
   * @property {number | null} [asked] - what the giver first asked for it, when it is counted the same way
   * @property {any} [useraplyname]
   * @property {any} [src2]
   * @property {any} [missionBName]
   * @property {boolean} [already]
   * @property {number} [value] what a one-off resource is worth, as the rikma will file it ($lib/resources/value)
   * @property {number | null} [periods] how many days, months or years it is given for
   * @property {any} [pics] the pictures of the resource (`Sp.pics`)
   * @property {any} [projectName]
   * @property {any} [src]
   * @property {any} [kindOf]
   * @property {any} [noofusersWaiting]
   * @property {any} [noofusersOk]
   * @property {any} [noofusersNo]
   * @property {number} [hm]
   * @property {any} [spnot]
   * @property {boolean} [allr]
   * @property {(payload: { x: any }) => void} [onHover]
   * @property {(payload: { alr: any, y: string }) => void} [onAgree]
   * @property {(payload: { alr: any, y: string }) => void} [onNego]
   * @property {(payload: { amount: number }) => void} [onReport]
   * @property {() => void} [onTochat]
   * @property {string} [glowColor]
   * @property {Array} [user_1s]
   * @property {Array} [users]
   * @property {number} [activeOrder]
   * @property {Function} [onProj]
   * @property {number} [noOfusers]
   * @property {any} [projectId]
   * @property {boolean} [isRecurringCycle]
   * @property {boolean} [isStockReceipt]
   * @property {number} [receiptUnitPrice]
   * @property {boolean} [cycleReported]
   * @property {any} [cycleIndex]
   * @property {number} [quantityDelivered]
   * @property {number} [pricePerUnit]
   * @property {boolean} [isResponsible]
   * @property {boolean} [awaitingReport]
   * @property {number} [foldedCycles] how many more cycles of this resource wait behind this card (notices/fold.ts)
   * @property {string | null} [foldedCyclesHref] the page that signs them together
   * @property {import('$lib/resources/delivery').Delivery | null} [delivery] a one-off resource: where it stands on its way
   * @property {import('svelte').Snippet} [onItsWay] the talk and the answers of a one-off resource
   * @property {import('svelte').Snippet} [ending] how this member can end the resource itself
   */

  /** @type {Props} */
  let {
    low = false,
    isVisible = false,
    agprice,
    asked = null,
    useraplyname,
    src2,
    missionBName,
    already = $bindable(false),
    value = 0,
    periods = null,
    pics = null,
    projectName,
    src,
    kindOf,
    noofusersWaiting,
    noofusersOk,
    noofusersNo,
    hm = 1,
    spnot,
    allr = false,
    onHover,
    onAgree,
    onNego,
    onReport,
    onTochat,
    // Modern Props
    glowColor = 'teal',
    users = [],
    projectId,
    activeOrder = 0,
    onProj,
    noOfusers = 0,
    // Recurring monthly resource cycle (mashabetahalich engine)
    isRecurringCycle = false,
    // A supply portion on a stock resource (receiveStock, PLAN_SHOP_OPERATIONS A3)
    isStockReceipt = false,
    receiptUnitPrice = 0,
    cycleReported = false,
    cycleIndex,
    quantityDelivered = 0,
    pricePerUnit = 0,
    isResponsible = false,
    awaitingReport = false,
    foldedCycles = 0,
    foldedCyclesHref = null,
    delivery = null,
    onItsWay,
    ending
  } = $props();
  let user_1s = $derived.by(() => {
    return getProjectData(projectId, 'us') || [];
  });
  function hover(x) {
    onHover?.({ x: x });
  }
  // Accessible names for the two icon-only actions. They were reachable only by
  // hovering, which leaves a screen reader — and anyone on touch — with a pair
  // of unlabelled buttons on the one card that closes a resource receipt.
  let approveLabel = $derived(
    isStockReceipt
      ? $t('lev.cards.dowegeot.approveReceipt')
      : isRecurringCycle
        ? $t('lev.cards.dowegeot.approveMonthlyExpense')
        : $t('common.approve')
  );
  /** Inline bilingual helper for the recurring-cycle strings. */
  // The responsible owner types this month's actual spend right on the card.
  // `reportInput` is null until the owner edits it; until then we show the
  // reported/planned default, so no $effect-seeding is needed.
  let reportInput = $state(/** @type {number | null} */ (null));
  const plannedDefault = $derived(Number(quantityDelivered || pricePerUnit || 0));
  const effectiveAmount = $derived(reportInput ?? plannedDefault);
  // שווי המשאב עבור "החלק שלך ברקמה": מחזור מתחדש נמדד בסכום המדווח/מתוכנן
  // לחודש הזה, ואספקה חד-פעמית לפי אותו חישוב שמוצג בשורת הכסף שמעליה.
  const equityValue = $derived(
    isStockReceipt
      ? receiptValue(Number(quantityDelivered) || 0, receiptUnitPrice, null)
      : isRecurringCycle
        ? Number(effectiveAmount) || 0
        : (delivery?.value ?? value)
  );
  const unitCount = $derived(resourceUnits({ kindOf, units: hm }));
  /** The words of "price × how many", when the value is made of that. */
  const per = $derived(
    kindOf === 'perUnit'
      ? {
          count: Number(hm) || 0,
          price: $t('lev.cards.dowegeot.perUnit'),
          priceHint: $t('lev.cards.common.perUnitValue'),
          countHint: $t('deals.metaQuantity'),
          one: $t('lev.cards.dowegeot.oneUnit'),
          many: $t('lev.cards.dowegeot.units')
        }
      : periods === null
        ? null
        : kindOf === 'daily'
          ? {
              count: periods,
              price: $t('lev.cards.common.perDay'),
              priceHint: $t('lev.cards.common.dailyValue'),
              countHint: $t('lev.cards.common.numDays'),
              one: $t('lev.cards.common.oneDay'),
              many: $t('lev.cards.common.days')
            }
        : kindOf === 'monthly'
          ? {
              count: periods,
              price: $t('lev.cards.dowegeot.perMonth'),
              priceHint: $t('lev.cards.common.monthlyValue'),
              countHint: $t('lev.cards.common.numMonths'),
              one: $t('lev.cards.voteCard.oneMonth'),
              many: $t('lev.cards.dowegeot.months')
            }
          : {
              count: periods,
              price: $t('lev.cards.voteCard.perYear'),
              priceHint: $t('lev.cards.common.yearlyValue'),
              countHint: $t('lev.cards.common.numYears'),
              one: $t('lev.cards.voteCard.oneYear'),
              many: $t('lev.cards.voteCard.years')
            }
  );
  function report() {
    already = true;
    onReport?.({ amount: Number(effectiveAmount) || 0 });
  }
  function agree(alr) {
    onAgree?.({ alr: alr, y: 'a' });
  }
  function nego(alr) {
    onNego?.({ alr: alr, y: 'n' });
  }
  function tochat() {
    onTochat?.();
  }
  function handleProjectClick() {
    if (onProj) onProj();
  }

</script>

<div
  dir={$isRtl ? 'rtl' : 'ltr'}
  style="overflow-y:auto"
  class="{isMobileOrTablet()
    ? 'w-full h-full'
    : ' w-[90%] h-[90%]'} lg:w-[90%] {isVisible
    ? $isRtl
      ? 'boxleft'
      : 'boxright'
    : ''} flex d flex-col bg-white dark:bg-gray-800 rounded-2xl overflow-hidden {isVisible
    ? 'shadow-glow border-glow'
    : 'shadow-lg border border-gray-100 dark:border-gray-700'} transition-all duration-300 relative"
  style:--glow-rgb={glowColor === 'gold'
    ? '238, 232, 170'
    : glowColor === 'barbi'
      ? '255, 0, 146'
      : glowColor === 'blue'
        ? '116, 191, 255'
        : glowColor === 'green'
          ? '2, 255, 187'
          : glowColor === 'orange'
            ? '254, 172, 49'
            : glowColor === 'purple'
              ? '168, 85, 247'
              : glowColor === 'red'
                ? '239, 68, 68'
                : glowColor === 'teal'
                  ? '20, 184, 166'
                  : '2, 255, 187'}
>
  <!-- Header -->
  <CardHeader
    logoSrc={src2}
    {projectName}
    cardType={delivery
      ? $t(delivery.stage === 'waiting' ? 'lev.delivery.headWaiting' : 'lev.delivery.headOpen')
      : $t('lev.cards.dowegeot.head')}
    cardTitle={missionBName}
    memberCount={noOfusers}
    {glowColor}
    onProjectClick={handleProjectClick}
  >
    {#snippet voteSummary()}
      {#if !isMobileOrTablet() && user_1s && user_1s.length > 0}
        <div
          class="bg-white/70 dark:bg-gray-900/50 backdrop-blur-sm rounded-xl px-3 py-1.5 shadow-sm"
        >
          <VoteStatusDisplay
            compact
            votes={users || []}
            members={user_1s}
            {activeOrder}
          />
        </div>
      {/if}
    {/snippet}
  </CardHeader>

  <!-- Content Area -->
  <div
    class=" d bg-white dark:bg-slate-800 transition-all-300 p-4 flex-1 overflow-y-auto d space-y-4"
  >
    <div class="flex flex-col space-y-3">
      <div
        class="flex items-center mt-2 bg-gray-100 dark:bg-slate-800 p-3 rounded-xl border border-gray-200 dark:border-gray-600"
      >
        <img
          class="w-12 h-12 rounded-full mx-4 object-cover border-2 border-barbi/30"
          src={src.length > 0
            ? src
            : 'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png'}
          alt="user profile"
        />
        <div class="flex flex-col">
          <p class="text-gray-900 dark:text-gray-100 font-bold mb-1">
            {useraplyname}
          </p>
        </div>
      </div>
      <!-- Price Calculation -->
      <div
        class="text-base sm:text-lg text-gray-800 dark:text-gray-200 flex items-center space-x-2 rtl:space-x-reverse"
      >
        <img
          style="width:2.5rem;"
          src="https://res.cloudinary.com/love1/image/upload/v1653148344/Crashing-Money_n6qaqj.svg"
          alt="howmuch"
        />
        {#if isStockReceipt}
          <!-- A supply portion: the shelf grows by the units, the giver's share by their value. -->
          <div class="flex flex-col gap-1 w-full">
            <span class="font-bold text-base">📦 {$t('lev.cards.dowegeot.stockReceipt')}</span>
            <span style="color:var(--barbi-pink)" class="font-extrabold text-2xl">
              {$t('lev.cards.dowegeot.receiptUnits', { count: quantityDelivered })}
            </span>
            {#if receiptUnitPrice > 0}
              <span class="text-sm text-gray-700 dark:text-gray-300">
                {$t('lev.cards.dowegeot.receiptWorth')} <Money amount={equityValue} {projectId} fraction="full" />
              </span>
            {:else}
              <span class="text-sm text-gray-700 dark:text-gray-300">{$t('lev.cards.dowegeot.receiptOpening')}</span>
            {/if}
            <span class="text-xs text-gray-500">
              {isResponsible ? $t('lev.cards.dowegeot.receiptYouGive') : $t('lev.cards.dowegeot.receiptGiverSigns')}
            </span>
          </div>
        {:else if isRecurringCycle}
          <div class="flex flex-col gap-2 w-full">
            <span class="font-bold text-base">
              🔁 {$t('lev.cards.dowegeot.recurringMonthlyExpense')}
              {#if cycleIndex}<span style="color:var(--barbi-pink)"> · {$t('lev.cards.dowegeot.cycle')} #{cycleIndex}</span>{/if}
            </span>
            {#if foldedCycles > 0}
              <!-- The other open cycles of this resource are folded into this
                   card (notices/fold.ts); each is still its own vote, signed on the
                   cycles page. -->
              {#if foldedCyclesHref}
                <a
                  href={foldedCyclesHref}
                  class="self-start text-sm font-semibold underline underline-offset-2 text-blue-700 dark:text-blue-300"
                >
                  {$t('lev.cards.dowegeot.moreCycles', { count: foldedCycles })}
                </a>
              {:else}
                <span class="text-sm text-gray-600 dark:text-gray-300">
                  {$t('lev.cards.dowegeot.moreCycles', { count: foldedCycles })}
                </span>
              {/if}
            {/if}
            {#if isResponsible}
              <!-- The owner reports the actual spend right here. -->
              <label class="flex flex-col gap-1 text-sm text-gray-700 dark:text-gray-300">
                {$t('lev.cards.dowegeot.howMuchThisMonth')}
                <span class="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={effectiveAmount}
                    oninput={(e) => (reportInput = Number(e.currentTarget.value))}
                    class="w-32 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 py-1 text-base text-gray-900 dark:text-gray-100"
                    placeholder={`~${pricePerUnit}`}
                  />
                  <CurrencySymbol class="font-bold" />
                </span>
                <span class="text-xs text-gray-500">
                  {$t('lev.cards.dowegeot.planned')}: ~<Money amount={pricePerUnit} {projectId} />
                </span>
              </label>
            {:else if cycleReported}
              <!-- Members approve the spend the responsible owner reported. -->
              <div class="flex flex-col gap-0.5">
                <span class="text-sm text-gray-700 dark:text-gray-300">
                  {$t('lev.cards.dowegeot.toApproveReported')}
                  <span class="font-bold">{useraplyname}</span>:
                </span>
                <span style="color:var(--barbi-pink)" class="font-extrabold text-2xl">
                  <Money amount={quantityDelivered} {projectId} fraction="full" />
                </span>
                <span class="text-xs text-gray-500">
                  {$t('lev.cards.dowegeot.forLabel')} {missionBName}{#if cycleIndex} · {$t('lev.cards.dowegeot.cycle')} #{cycleIndex}{/if}
                </span>
              </div>
            {:else}
              <span style="color:#9aa0a6;">
                ~<Money amount={pricePerUnit} {projectId} />
                {$t('lev.cards.dowegeot.notYetReported')}
              </span>
            {/if}
          </div>
        {:else}
          <!-- One-off: what was agreed. What a yes signs is the version on the table, below. -->
          <p>
            <span class="block text-sm font-semibold">{$t(delivery ? 'lev.delivery.agreed' : 'lev.agreed.title')}</span>
            {#if per}
              <span
                onmouseenter={() => hover(per.priceHint)}
                onmouseleave={() => hover('0')}
                style="color:var(--barbi-pink)"
              >
                {agprice.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                {per.price}
              </span>
              *
              {#if kindOf !== 'perUnit' && unitCount !== 1}
                <span
                  onmouseenter={() => hover($t('deals.metaQuantity'))}
                  onmouseleave={() => hover('0')}
                  style="color:var(--barbi-pink)"
                >
                  {unitCount.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                  {$t('lev.cards.dowegeot.units')}
                </span>
                *
              {/if}
              <span
                onmouseenter={() => hover(per.countHint)}
                onmouseleave={() => hover('0')}
                style="color:var(--barbi-pink)"
              >
                {per.count === 1
                  ? per.one
                  : `${per.count.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${per.many}`}
              </span>
              =
            {/if}
            <span
              onmouseenter={() =>
                hover(per ? $t('lev.cards.voteCard.inTotal') : $t('lev.rektom.offeredValue'))}
              onmouseleave={() => hover('0')}
              class="font-bold"
              style={per ? undefined : 'color:var(--barbi-pink)'}
            >
              <Money amount={value} {projectId} fraction="full" />
              {#if per}{$t('lev.cards.voteCard.inTotal')}{/if}
            </span>
          </p>
        {/if}
      </div>
      {#if !isStockReceipt && !isRecurringCycle}
        <ResourcePhotos {pics} name={missionBName} />
        <OfferGap {asked} offered={agprice} per={per?.price ?? ''} giverName={useraplyname} {projectId} agreed />
      {/if}

      <!-- שווי צפוי ברקמה — מה החלק שהמשאב הזה מקנה ברקמה. מחזור של הוצאה
           מתחדשת כבר נמנה בזרימה החודשית של הרקמה (alreadyCountedIn="approved"),
           ואילו אספקה חד-פעמית עוד לא נמצאת באף דלי. -->
      {#if projectId && equityValue > 0}
        <EquityPreview
          {projectId}
          missionValue={equityValue}
          monthlyValue={isRecurringCycle && !isStockReceipt ? equityValue : null}
          alreadyCountedIn={isRecurringCycle && !isStockReceipt ? 'approved' : 'none'}
          subject="resource"
          titleKey="equity.yourShareIfGiven"
          compact={isMobileOrTablet()}
          onHover={(x) => hover(x)}
        />
      {/if}

      <!-- Notes -->
      {#if spnot !== null && spnot !== 'null' && spnot !== 'undefined' && spnot !== undefined}
        <p
          class="cd d max-h-16 text-gray-700 dark:text-gray-300 text-base sm:text-lg bg-gray-50 dark:bg-slate-800 p-3 rounded-lg border border-gray-100 dark:border-gray-600"
        >
          {spnot}
        </p>
      {/if}

      {#if low == false}{@render ending?.()}{/if}

      <!-- User and Vote summary -->
    </div>
  </div>

  <!-- Vote Status Display Details (if available) -->
  {#if user_1s && user_1s.length > 0 && isMobileOrTablet()}
    <div class="px-4 pb-4 bg-gray-200 dark:bg-slate-700 transition-all-300">
      <VoteStatusDisplay votes={users || []} members={user_1s} {activeOrder} />
    </div>
  {/if}

  <!-- Footer Actions -->
  <div
    class="p-4 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-100 dark:border-gray-700 {delivery
      ? 'max-h-[60%] shrink-0 overflow-y-auto d'
      : 'flex gap-3'}"
  >
    {#if low == false && delivery}
      {@render onItsWay?.()}
    {:else if low == false}
      <button
        type="button"
        class="py-2 px-4 border-2 border-sky-600 dark:border-sky-400 text-sky-800 dark:text-sky-200 hover:bg-sky-50 dark:hover:bg-sky-900/30 font-bold rounded-xl transition-all"
        onclick={tochat}
      >
        💬 {$t('lev.delivery.clarify')}
      </button>
      {#if awaitingReport}
        <p class="flex-1 text-center text-sm text-gray-500 dark:text-gray-400 py-2">
          ⏳ {$t('lev.cards.dowegeot.approveOnlyAfterReport')}
        </p>
      {:else if already === false && allr === false}
        {#if isRecurringCycle && isResponsible}
          <!-- The responsible owner reports the actual spend (counts as YES). -->
          <button
            class="flex-1 py-2 px-4 flex justify-center items-center gap-2 bg-gradient-to-r from-barbi to-mpink text-white font-extrabold rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all"
            onclick={report}
            aria-label={$t('lev.cards.dowegeot.reportApprove')}
            title={$t('lev.cards.dowegeot.reportApprove')}
            onmouseenter={() => hover($t('lev.cards.dowegeot.reportApprove'))}
            onmouseleave={() => hover('0')}
          >
            {isStockReceipt ? $t('lev.cards.dowegeot.approveReceipt') : $t('lev.cards.dowegeot.reportAndApprove')}
            <Lev />
          </button>
        {:else}
          <!-- Not this amount: a counter, with another amount and a reason. -->
          <button
            class="flex-1 py-2 flex justify-center items-center gap-2 bg-white dark:bg-gray-800 border-2 border-red-500 text-red-500 hover:bg-red-50 font-bold rounded-xl transition-all"
            onclick={() => nego('f')}
            onmouseenter={() => hover($t('lev.cards.dowegeot.counterOffer'))}
            onmouseleave={() => hover('0')}
          >
            {$t('lev.cards.dowegeot.counterOffer')}
          </button>
          <button
            class="flex-2 py-2 px-4 flex justify-center items-center gap-2 bg-gradient-to-r from-barbi to-mpink text-white font-extrabold rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all"
            onclick={() => agree('f')}
            aria-label={approveLabel}
            title={approveLabel}
            onmouseenter={() => hover(approveLabel)}
            onmouseleave={() => hover('0')}
          >
            {#if isStockReceipt}{$t('lev.cards.dowegeot.approveReceipt')}{:else if isRecurringCycle}{$t('lev.cards.dowegeot.approveExpense')}{/if}
            <Lev />
          </button>
        {/if}
      {/if}
    {:else if low == true}
      <Lowbtn isCart="true" />
    {/if}
  </div>
</div>

<style>
  .cd {
    overflow-y: auto;
  }

  .flex-2 {
    flex: 2;
  }

  .shadow-glow {
    box-shadow:
      0 4px 6px -1px rgba(0, 0, 0, 0.1),
      0 2px 4px -1px rgba(0, 0, 0, 0.06),
      0 0 20px rgba(var(--glow-rgb), 0.4),
      0 0 40px rgba(var(--glow-rgb), 0.3),
      0 0 60px rgba(var(--glow-rgb), 0.2),
      inset 0 0 20px rgba(var(--glow-rgb), 0.05);
  }

  .border-glow {
    border: 2px solid rgba(var(--glow-rgb), 0.5);
    box-shadow:
      0 4px 6px -1px rgba(0, 0, 0, 0.1),
      0 2px 4px -1px rgba(0, 0, 0, 0.06),
      0 0 20px rgba(var(--glow-rgb), 0.4),
      0 0 40px rgba(var(--glow-rgb), 0.3),
      0 0 60px rgba(var(--glow-rgb), 0.2),
      inset 0 0 20px rgba(var(--glow-rgb), 0.05),
      0 0 0 1px rgba(var(--glow-rgb), 0.3);
  }
</style>
