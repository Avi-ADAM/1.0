<script>
  import CurrencySymbol from '$lib/components/money/CurrencySymbol.svelte';
  import Money from '$lib/components/money/Money.svelte';
  import Chaticon from '../../../celim/chaticon.svelte';
  import { lang } from '$lib/stores/lang.js';
  import { t, isRtl} from '$lib/translations';
  import Lowbtn from '$lib/celim/lowbtn.svelte';
  import Lev from '../../../celim/lev.svelte';
  import { isMobileOrTablet } from '$lib/utilities/device';
  import RichText from '$lib/celim/ui/richText.svelte';
  import { secondsLeft } from '$lib/stores/clock.svelte';
  import { isTimed } from '$lib/resources/kinds';
  import { cycleValue, resourcePeriods, resourceUnits, resourceValue } from '$lib/resources/value';

  // רכיבים מודרניים
  import CardHeader from './CardHeader.svelte';
  import VoteStatusDisplay from './VoteStatusDisplay.svelte';
  import LocationView from '$lib/components/location/LocationView.svelte';
  import { getProjectData } from '$lib/stores/projectStore';

  /**
   * @typedef {Object} Props
   * @property {boolean} [low]
   * @property {boolean} [isVisible]
   * @property {any} [projectName]
   * @property {any} [src]
   * @property {any} [name]
   * @property {any} [descrip]
   * @property {any} [noofusersNo]
   * @property {any} [noofusersOk]
   * @property {any} [noofusersWaiting]
   * @property {any} [hearotMeyuchadot]
   * @property {any} [mypos]
   * @property {any} [kindOf]
   * @property {any} [easy]
   * @property {any} [price]
   * @property {any} [sqadualed]
   * @property {any} [sqadualedf]
   * @property {any} [hm]
   * @property {boolean} [already]
   * @property {boolean} [allr]
   * @property {any} [nego_mashes] - Counter offers array
   * @property {number} [timeGramaDate] - Time left for automatic approval in seconds
   * @property {(payload: { x: any }) => void} [onHover] - Callback for hover event
   * @property {(payload: { alr: any, y: string }) => void} [onAgree] - Callback for agree event
   * @property {(payload: { alr: any, y: string }) => void} [onDecline] - Callback for decline event
   * @property {(payload: { alr: any, y: string }) => void} [onNego] - Callback for nego event
   * @property {() => void} [onTochat] - Callback for tochat event
   *
   * // מאפיינים חדשים לסגנון המודרני
   * @property {string} [glowColor]
   * @property {Array} [user_1s]
   * @property {Array} [users]
   * @property {number} [activeOrder]
   * @property {() => void} [onProj]
   * @property {any} [recurring]
   * @property {any} [recurringNoEnd]
   * @property {any} [pricePerUnit]
   * @property {any} [cycleSize]
   * @property {any} [location]
   * @property {any} [projectId]
   */

  /** @type {Props} */
  let {
    low = false,
    isVisible = false,
    projectName,
    src,
    name,
    descrip,
    noofusersNo,
    noofusersOk,
    noofusersWaiting,
    hearotMeyuchadot,
    mypos,
    kindOf,
    easy,
    price,
    sqadualed = null,
    sqadualedf = null,
    hm,
    recurring = false,
    recurringNoEnd = false,
    pricePerUnit = 0,
    cycleSize = 1,
    already = $bindable(),
    allr = false,
    nego_mashes = [],
    timeGramaDate,
    location = null,
    onHover,
    onAgree,
    onDecline,
    onNego,
    onTochat,
    // פרופס מודרניים (ברירת מחדל ירוק לאישור משאב)
    glowColor = 'green',
    users = [],
    activeOrder = 0,
    projectId,
    onProj
  } = $props();
  console.log(recurring, recurringNoEnd, pricePerUnit, '1');
  let user_1s = $derived.by(() => {
    return getProjectData(projectId, 'us') || [];
  });
  $effect(() => {
    console.log('Nego Mashes:', timeGramaDate);
  });

  // Was a per-card setInterval(1000) restarted from an $effect; now it reads the
  // one shared clock. `secondsLeft` clamps at zero exactly as the old
  // `calculateTimeLeft` loop did once the timegrama passed.
  let timeLeft = $derived(secondsLeft(timeGramaDate));

  const previousOffer =
    nego_mashes && nego_mashes.length > 0
      ? nego_mashes[nego_mashes.length - 1]?.attributes
      : null;
  const hasUpdatedOffer = previousOffer !== null;

  function formatTimeLeft(seconds) {
    if (seconds <= 0) return '00:00:00';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  function getChanges() {
    if (!previousOffer) return [];
    const changes = [];
    if (name && previousOffer.name && previousOffer.name !== name) {
      changes.push({
        type: 'name',
        old: previousOffer.name,
        new: name,
        label: $t('common.name')
      });
    }
    if (descrip && previousOffer.descrip && previousOffer.descrip !== descrip) {
      changes.push({
        type: 'descrip',
        old: previousOffer.descrip,
        new: descrip,
        label: $t('common.description')
      });
    }
    if (price && previousOffer.price && previousOffer.price !== price) {
      changes.push({
        type: 'price',
        old: previousOffer.price,
        new: price,
        label: $t('lev.cards.pma.price')
      });
    }
    if (easy && previousOffer.easy && previousOffer.easy !== easy) {
      changes.push({
        type: 'easy',
        old: previousOffer.easy,
        new: easy,
        label: $t('lev.cards.pma.offeredValue')
      });
    }
    if (hm && previousOffer.hm && previousOffer.hm !== hm) {
      changes.push({
        type: 'hm',
        old: previousOffer.hm,
        new: hm,
        label: $t('mash.noof')
      });
    }
    const prevLoc = Array.isArray(previousOffer.location)
      ? previousOffer.location[0]
      : previousOffer.location;
    const prevLocSummary = locationSummary(prevLoc);
    const currLocSummary = locationSummary(location);
    if ((prevLoc || location) && prevLocSummary !== currLocSummary) {
      changes.push({
        type: 'location',
        old: prevLocSummary,
        new: currLocSummary,
        label: $t('common.labels.location')
      });
    }
    // Recurring expense toggled (one-time ↔ recurring). recurring is a boolean,
    // so it can't go through the truthy guards above — compare explicitly, and
    // only when the snapshot actually carried a recurring value.
    if (
      previousOffer.recurring != null &&
      Boolean(previousOffer.recurring) !== Boolean(recurring)
    ) {
      const recurLabel = $t('lev.cards.resourcePeriod.recurring');
      const oneTimeLabel = $t('lev.cards.hachlata.oneTime');
      changes.push({
        type: 'recurring',
        old: previousOffer.recurring ? recurLabel : oneTimeLabel,
        new: recurring ? recurLabel : oneTimeLabel,
        label: $t('lev.cards.pma.billingType')
      });
    }
    // Billing frequency (every N months/years) changed — only meaningful while
    // the resource is recurring.
    if (
      recurring &&
      previousOffer.cycleSize &&
      Number(previousOffer.cycleSize) !== Number(cycleSize)
    ) {
      changes.push({
        type: 'cycleSize',
        old: cycleLabel(previousOffer.cycleSize),
        new: cycleLabel(cycleSize),
        label: $t('lev.cards.pma.frequency')
      });
    }
    return changes;
  }

  // Human label for a billing frequency ("Every month" / "Every 3 months", or years).
  function cycleLabel(n) {
    const num = Number(n) || 1;
    if (kindOf === 'yearly') {
      return num === 1
        ? $t('lev.cards.pma.everyYear')
        : $t('lev.cards.pma.everyYears', { count: num });
    }
    return num === 1
      ? $t('lev.cards.pma.everyMonth')
      : $t('lev.cards.pma.everyMonths', { count: num });
  }

  function locationSummary(loc) {
    if (!loc) return '—';
    if (loc.location_mode === 'online') return $t('nego.conf.online');
    const hasPoint = Number.isFinite(loc.lat) && Number.isFinite(loc.lng);
    if (hasPoint) {
      const hint = loc.location_hint?.trim();
      const r = loc.radius || 15;
      return `${hint ? hint + ' · ' : ''}${r} ${$t('nego.conf.km')}`;
    }
    return loc.location_hint?.trim() || '—';
  }

  let changes = $derived(getChanges());

  function isValidDate(d) {
    if (d == null || d === 'undefined' || d === 'null' || d === '') return false;
    return !Number.isNaN(new Date(d).getTime());
  }

  function formatResourceDate(d) {
    const locale = $lang || 'he';
    return new Date(d).toLocaleDateString(locale);
  }

  let hasStartDate = $derived(isValidDate(sqadualed));
  let hasEndDate = $derived(isValidDate(sqadualedf));
  let hasDateRange = $derived(hasStartDate && hasEndDate);
  let isYearlyResource = $derived(kindOf === 'yearly');
  // The number the rikma would record on these terms, from the books' own function.
  let terms = $derived({
    kindOf,
    price: pricePerUnit > 0 ? pricePerUnit : easy > 0 ? easy : price,
    units: hm,
    start: hasDateRange ? sqadualed : null,
    end: hasDateRange ? sqadualedf : null
  });
  let units = $derived(resourceUnits(terms));
  let periods = $derived(resourcePeriods(terms));
  let total = $derived(resourceValue(terms));
  const count = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });

  let showResourcePeriod = $derived(
    hasStartDate ||
      hasEndDate ||
      recurring ||
      isTimed(kindOf)
  );

  function stripHtml(html) {
    if (!html) return '';
    return String(html).replace(/(<([^>]+)>)/gi, '');
  }

  function hover(x) {
    onHover?.({ x: x });
  }
  function agree(alr) {
    already = true;
    onAgree?.({ alr: alr, y: 'a' });
  }
  function decline(alr) {
    already = true;
    onDecline?.({ alr: alr, y: 'd' });
  }
  function nego(alr) {
    onNego?.({ alr: alr, y: 'n' });
  }
  function tochat() {
    onTochat?.();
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
    : ''} flex flex-col bg-white dark:bg-gray-800 rounded-2xl overflow-hidden {isVisible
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
          : '2, 255, 187'}
>
  {#snippet unitsPart()}
    {#if units !== 1}
      <span class="text-gray-400">×</span>
      <span
        onmouseenter={() => hover($t('mash.noof'))}
        onmouseleave={() => hover('0')}
        class="text-barbi dark:text-pink-400 font-bold"
      >
        {count(units)} {$t('lev.cards.dowegeot.units')}
      </span>
    {/if}
  {/snippet}

  <!-- Header המודרני -->
  <CardHeader
    logoSrc={src}
    {projectName}
    cardType={hasUpdatedOffer
      ? $t('lev.cards.pma.updatedOffer')
      : recurring
        ? $t('lev.cards.pma.recurringHead')
        : $t('lev.cards.pma.approveHead')}
    cardTitle={name}
    memberCount={noofusersOk + noofusersWaiting + noofusersNo}
    {glowColor}
    onProjectClick={onProj}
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

  <!-- אזור תוכן מרכזי נגלל -->
  <div
    class="d bg-white dark:bg-slate-800 transition-all duration-300 p-4 flex-1 overflow-y-auto space-y-4"
  >
    <!-- טיימר (מיקום מודרני מותאם) -->
    {#if timeLeft > 0}
      <div
        class="flex items-center justify-between px-4 py-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700/50 rounded-xl"
      >
        <span class="text-sm font-medium text-yellow-800 dark:text-yellow-400"
          >{$t('lev.cards.pma.autoApproveIn')}</span
        >
        <span
          class="text-lg font-bold text-red-600 dark:text-red-400 bg-white dark:bg-gray-800 px-3 py-1 rounded-lg shadow-sm"
        >
          {formatTimeLeft(timeLeft)}
        </span>
      </div>
    {/if}

    <!-- פרטי משאב ומחירים -->
    <div
      class="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700"
    >
      <div
        class="flex items-center gap-3 text-gray-700 dark:text-gray-300 font-medium text-sm sm:text-base flex-wrap"
      >
        <img
          style="width:2rem;"
          src="https://res.cloudinary.com/love1/image/upload/v1653148344/Crashing-Money_n6qaqj.svg"
          alt="howmuch"
        />

        {#if recurring}
          <span
            onmouseenter={() => hover($t('lev.cards.pma.estMonthlyCost'))}
            onmouseleave={() => hover('0')}
            class="text-barbi dark:text-pink-400 font-bold"
          >
            {count(cycleValue(terms))}
            <CurrencySymbol /> {kindOf === 'yearly'
              ? $t('lev.cards.common.perYear')
              : $t('lev.cards.common.perMonth')}
          </span>
          <span class="text-gray-400">·</span>
          <span
            onmouseenter={() =>
              hover($t('lev.cards.pma.monthlyChargeHint'))}
            onmouseleave={() => hover('0')}
            class="font-black text-gray-900 dark:text-white"
          >
            {recurringNoEnd
              ? `♾️ ${$t('lev.cards.resourcePeriod.noEndDate')}`
              : $t('lev.cards.resourcePeriod.recurring')}
          </span>
        {:else if kindOf === 'perUnit'}
          <span
            onmouseenter={() => hover($t('lev.cards.common.perUnitValue'))}
            onmouseleave={() => hover('0')}
            class="text-barbi dark:text-pink-400 font-bold"
          >
            {easy > 0 ? easy.toLocaleString() : price.toLocaleString()} {$t('lev.cards.dowegeot.perUnit')}
          </span>
          <span class="text-gray-400">×</span>
          <span
            onmouseenter={() => hover($t('mash.noof'))}
            onmouseleave={() => hover('0')}
            class="text-barbi dark:text-pink-400 font-bold"
          >
            {units === 1 ? $t('lev.cards.dowegeot.oneUnit') : `${count(units)} ${$t('lev.cards.dowegeot.units')}`}
          </span>
          <span class="text-gray-400">=</span>
          <span
            onmouseenter={() => hover($t('lev.cards.voteCard.inTotal'))}
            onmouseleave={() => hover('0')}
            class="font-black text-gray-900 dark:text-white"
          >
            <Money amount={total} {projectId} />
          </span>
        {:else if kindOf === 'total' || kindOf === 'rent'}
          <span
            onmouseenter={() => hover($t('lev.cards.pma.offeredValue'))}
            onmouseleave={() => hover('0')}
            class="text-barbi dark:text-pink-400 font-bold text-lg"
          >
            <Money amount={easy > 0 ? easy : price} {projectId} />
          </span>
        {:else if kindOf === 'daily'}
          <span
            onmouseenter={() => hover($t('lev.cards.common.dailyValue'))}
            onmouseleave={() => hover('0')}
            class="text-barbi dark:text-pink-400 font-bold"
          >
            <Money amount={easy > 0 ? easy : price} {projectId} /> {$t('lev.cards.common.perDay')}
          </span>
          {@render unitsPart()}
          {#if periods !== null}
            <span class="text-gray-400">×</span>
            <span
              onmouseenter={() => hover($t('lev.cards.common.numDays'))}
              onmouseleave={() => hover('0')}
              class="text-barbi dark:text-pink-400 font-bold"
            >
              {periods === 1 ? $t('lev.cards.common.oneDay') : `${count(periods)} ${$t('lev.cards.common.days')}`}
            </span>
          {/if}
          <span class="text-gray-400">=</span>
          <span
            onmouseenter={() => hover($t('lev.cards.voteCard.inTotal'))}
            onmouseleave={() => hover('0')}
            class="font-black text-gray-900 dark:text-white"
          >
            <Money amount={total} {projectId} />
          </span>
        {:else if kindOf === 'monthly'}
          <span
            onmouseenter={() => hover($t('lev.cards.common.monthlyValue'))}
            onmouseleave={() => hover('0')}
            class="text-barbi dark:text-pink-400 font-bold"
          >
            <Money amount={easy > 0 ? easy : price} {projectId} /> {$t('lev.cards.common.perMonth')}
          </span>
          {@render unitsPart()}
          {#if periods !== null}
            <span class="text-gray-400">×</span>
            <span
              onmouseenter={() => hover($t('lev.cards.common.numMonths'))}
              onmouseleave={() => hover('0')}
              class="text-barbi dark:text-pink-400 font-bold"
            >
              {periods === 1 ? $t('lev.cards.voteCard.oneMonth') : `${count(periods)} ${$t('lev.cards.common.months')}`}
            </span>
          {/if}
          <span class="text-gray-400">=</span>
          <span
            onmouseenter={() => hover($t('lev.cards.voteCard.inTotal'))}
            onmouseleave={() => hover('0')}
            class="font-black text-gray-900 dark:text-white"
          >
            <Money amount={total} {projectId} />
          </span>
        {:else if kindOf === 'yearly'}
          <span
            onmouseenter={() => hover($t('lev.cards.common.yearlyValue'))}
            onmouseleave={() => hover('0')}
            class="text-barbi dark:text-pink-400 font-bold"
          >
            <Money amount={easy > 0 ? easy : price} {projectId} /> {$t('lev.cards.common.perYear')}
          </span>
          {@render unitsPart()}
          {#if periods !== null}
            <span class="text-gray-400">×</span>
            <span
              onmouseenter={() => hover($t('lev.cards.common.numYears'))}
              onmouseleave={() => hover('0')}
              class="text-barbi dark:text-pink-400 font-bold"
            >
              {periods === 1 ? $t('lev.cards.voteCard.oneYear') : `${count(periods)} ${$t('lev.cards.voteCard.years')}`}
            </span>
          {/if}
          <span class="text-gray-400">=</span>
          <span
            onmouseenter={() => hover($t('lev.cards.voteCard.inTotal'))}
            onmouseleave={() => hover('0')}
            class="font-black text-gray-900 dark:text-white"
          >
            <Money amount={total} {projectId} />
          </span>
        {/if}
      </div>

      {#if showResourcePeriod}
        <div
          class="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 space-y-2"
        >
          {#if recurring || isTimed(kindOf)}
            <div
              class="flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-gray-300 flex-wrap"
            >
              <span
                class="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"
              >
                {isYearlyResource
                  ? $t('lev.cards.resourcePeriod.yearly')
                  : kindOf === 'daily'
                    ? $t('lev.cards.common.perDay')
                    : $t('lev.cards.resourcePeriod.monthly')}
              </span>
              {#if recurring}
                <span class="text-gray-500 dark:text-gray-400 text-xs"
                  >🔁 {$t('lev.cards.resourcePeriod.recurring')}</span
                >
              {/if}
            </div>
          {/if}

          {#if hasStartDate || hasEndDate || (recurring && recurringNoEnd)}
            <div
              class="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300"
            >
              <svg
                class="w-4 h-4 text-blue-500 shrink-0 mt-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
                ><path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                ></path></svg
              >
              <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                {#if hasStartDate}
                  <span
                    onmouseenter={() => hover($t('lev.cards.saleCard.startDate'))}
                    onmouseleave={() => hover('0')}
                  >
                    <span class="text-gray-400 dark:text-gray-500"
                      >{$t('lev.cards.saleCard.startDate')}</span
                    >
                    {formatResourceDate(sqadualed)}
                  </span>
                {/if}
                {#if hasEndDate}
                  {#if hasStartDate}<span class="text-gray-400">–</span>{/if}
                  <span
                    onmouseenter={() => hover($t('lev.cards.saleCard.endDate'))}
                    onmouseleave={() => hover('0')}
                  >
                    <span class="text-gray-400 dark:text-gray-500"
                      >{$t('lev.cards.saleCard.endDate')}</span
                    >
                    {formatResourceDate(sqadualedf)}
                  </span>
                {:else if recurring && recurringNoEnd}
                  {#if hasStartDate}<span class="text-gray-400">–</span>{/if}
                  <span
                    onmouseenter={() =>
                      hover($t('lev.cards.resourcePeriod.noEndDate'))}
                    onmouseleave={() => hover('0')}
                  >
                    ♾️ {$t('lev.cards.resourcePeriod.noEndDate')}
                  </span>
                {/if}
              </div>
            </div>
          {/if}

          {#if periods}
            <div
              class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-bold text-gray-900 dark:text-white"
            >
              <span
                class="text-gray-500 dark:text-gray-400 font-medium"
                onmouseenter={() => hover($t('lev.cards.voteCard.inTotal'))}
                onmouseleave={() => hover('0')}
              >
                {$t('lev.cards.voteCard.inTotal')}:
              </span>
              <span><Money amount={total} {projectId} /></span>
              <span class="text-gray-400 font-normal text-xs">
                (<Money amount={cycleValue(terms)} {projectId} /> × {count(periods)}
                {isYearlyResource
                  ? $t('lev.cards.voteCard.years')
                  : kindOf === 'daily'
                    ? $t('lev.cards.common.days')
                    : $t('lev.cards.resourcePeriod.months')})
              </span>
            </div>
          {/if}
        </div>
      {/if}

      <!-- תיאור והערות -->
      <div class="mt-4 space-y-3">
        {#if descrip !== null && descrip !== 'null'}
          <div class="text-gray-600 dark:text-gray-300">
            <RichText outpot={descrip} editable={false} />
          </div>
        {/if}

        {#if hearotMeyuchadot && hearotMeyuchadot !== 'undefined'}
          <div
            onmouseenter={() => hover($t('common.notes'))}
            onmouseleave={() => hover('0')}
            class="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-sm text-gray-700 dark:text-gray-300 italic border-e-4 border-gray-300 dark:border-gray-500 max-h-24 overflow-y-auto"
          >
            {hearotMeyuchadot}
          </div>
        {/if}

        {#if location}
          <LocationView {location} showMap mapHeight="190px" />
        {/if}
      </div>
    </div>

    <!-- תיבת שינויים - הצעות מתוקנות -->
    {#if hasUpdatedOffer}
      <div
        class="p-4 bg-blue-50 dark:bg-blue-900/20 border-s-4 border-blue-400 dark:border-blue-500 rounded-xl"
      >
        <h3
          class="text-base font-bold text-blue-800 dark:text-blue-300 mb-3 flex items-center gap-2"
        >
          <svg
            class="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            ><path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            ></path></svg
          >
          {$t('lev.cards.pma.activeUpdatedOffer')}
        </h3>
        {#if changes.length > 0}
          <div class="text-sm text-blue-800 dark:text-blue-200">
            <strong class="block mb-2 text-blue-900 dark:text-blue-100"
              >{$t('lev.cards.pma.changesMade')}</strong
            >
            <ul class="space-y-2 ms-1">
              {#each changes as change}
                {@const oldText =
                  change.type === 'descrip'
                    ? stripHtml(change.old)
                    : change.old?.toString()}
                {@const newText =
                  change.type === 'descrip'
                    ? stripHtml(change.new)
                    : (change.new?.toString() ?? '')}
                <li
                  class="flex items-center gap-3 bg-white/60 dark:bg-gray-800/60 p-2 rounded-lg"
                >
                  <span class="font-bold min-w-[60px]">{change.label}:</span>
                  <span
                    class="text-gray-500 dark:text-gray-400 line-through text-xs max-w-[120px] truncate"
                    title={oldText}
                  >
                    {oldText}
                  </span>
                  <span class="text-blue-500 dark:text-blue-400 font-bold"
                    >{$isRtl ? '←' : '→'}</span
                  >
                  <span
                    class="text-green-600 dark:text-green-400 font-bold max-w-[120px] truncate"
                    title={newText}
                  >
                    {newText}
                  </span>
                </li>
              {/each}
            </ul>
          </div>
        {:else}
          <div class="text-sm text-blue-700 dark:text-blue-300">
            {$t('lev.cards.pma.pleaseReview')}
          </div>
        {/if}
      </div>
    {/if}
  </div>

  <!-- סטטוס הצבעות -->
  {#if user_1s && user_1s.length > 0}
    {#if isMobileOrTablet()}
      <div class="pt-2">
        <VoteStatusDisplay
          votes={users || []}
          members={user_1s}
          {activeOrder}
        />
      </div>
    {/if}
  {:else}
    <!-- תצוגת רזרבה במקרה ואין members -->
    <div class="flex items-center gap-4 text-sm font-medium pt-2 pb-2">
      <span
        onmouseenter={() => hover($t('vots.totalin'))}
        onmouseleave={() => hover('0')}
        class="text-green-500 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-3 py-1 rounded-full"
      >
        {noofusersOk} {$t('lev.cards.voteCard.inFavor')}
      </span>
      <span
        onmouseenter={() => hover($t('lev.cards.voteCard.notVotedYet'))}
        onmouseleave={() => hover('0')}
        class="text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-3 py-1 rounded-full"
      >
        {noofusersWaiting} {$t('lev.cards.voteCard.notYet')}
      </span>
      {#if noofusersNo > 0}
        <span
          onmouseenter={() => hover($t('vots.votedOn'))}
          onmouseleave={() => hover('0')}
          class="text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20 px-3 py-1 rounded-full"
        >
          {noofusersNo} {$t('lev.cards.voteStatus.oldVersion')}
        </span>
      {/if}
    </div>
  {/if}

  <!-- Footer כפתורים מודרני -->
  {#if !low}
    <div
      class="p-4 bg-gray-50 dark:bg-gray-900/60 flex gap-3 border-t border-gray-100 dark:border-gray-800"
    >
      <!-- מצב 1: טרם הצביע -->
      {#if !already && !allr}
        <!-- כפתור שיח (אם יש תיקונים) -->
        <button
          onmouseenter={() => hover($t('lev.cards.viewChat'))}
          onmouseleave={() => hover('0')}
          onclick={() => tochat()}
          class="flex-1 py-2 bg-white dark:bg-gray-800 border-2 border-blue-400 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm"
        >
          <Chaticon />
          <span>{$t('lev.cards.viewChat')}</span>
        </button>

        <!-- משא ומתן -->
        <button
          onmouseenter={() => hover($t('lev.cards.negotiate'))}
          onmouseleave={() => hover('0')}
          onclick={() => nego('f')}
          class="flex-1 py-2 bg-white dark:bg-gray-800 border-2 border-orange-400 dark:border-orange-500 text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/30 font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm"
        >
          <svg class="w-6 h-6" viewBox="0 0 24 24"
            ><path
              fill="currentColor"
              d="M12.75,3.94C13.75,3.22 14.91,2.86 16.22,2.86C16.94,2.86 17.73,3.05 18.59,3.45C19.45,3.84 20.13,4.3 20.63,4.83C21.66,6.11 22.09,7.6 21.94,9.3C21.78,11 21.22,12.33 20.25,13.27L12.66,20.86C12.47,21.05 12.23,21.14 11.95,21.14C11.67,21.14 11.44,21.05 11.25,20.86C11.06,20.67 10.97,20.44 10.97,20.16C10.97,19.88 11.06,19.64 11.25,19.45L15.84,14.86C16.09,14.64 16.09,14.41 15.84,14.16C15.59,13.91 15.36,13.91 15.14,14.16L10.55,18.75C10.36,18.94 10.13,19.03 9.84,19.03C9.56,19.03 9.33,18.94 9.14,18.75C8.95,18.56 8.86,18.33 8.86,18.05C8.86,17.77 8.95,17.53 9.14,17.34L13.73,12.75C14,12.5 14,12.25 13.73,12C13.5,11.75 13.28,11.75 13.03,12L8.44,16.64C8.25,16.83 8,16.92 7.73,16.92C7.45,16.92 7.21,16.83 7,16.64C6.8,16.45 6.7,16.22 6.7,15.94C6.7,15.66 6.81,15.41 7.03,15.19L11.63,10.59C11.88,10.34 11.88,10.11 11.63,9.89C11.38,9.67 11.14,9.67 10.92,9.89L6.28,14.5C6.06,14.7 5.83,14.81 5.58,14.81C5.3,14.81 5.06,14.71 4.88,14.5C4.69,14.3 4.59,14.06 4.59,13.78C4.59,13.5 4.69,13.27 4.88,13.08C7.94,10 9.83,8.14 10.55,7.45L14.11,10.97C14.5,11.34 14.95,11.53 15.5,11.53C16.2,11.53 16.75,11.25 17.16,10.69C17.44,10.28 17.54,9.83 17.46,9.33C17.38,8.83 17.17,8.41 16.83,8.06L12.75,3.94M14.81,10.27L10.55,6L3.47,13.08C2.63,12.23 2.15,10.93 2.04,9.16C1.93,7.4 2.41,5.87 3.47,4.59C4.66,3.41 6.08,2.81 7.73,2.81C9.39,2.81 10.8,3.41 11.95,4.59L16.22,8.86C16.41,9.05 16.5,9.28 16.5,9.56C16.5,9.84 16.41,10.08 16.22,10.27C16.03,10.45 15.8,10.55 15.5,10.55C15.23,10.55 15,10.45 14.81,10.27V10.27Z"
            /></svg
          >
          <span>{$t('lev.cards.negotiate')}</span>
        </button>

        <!-- אישור הראשי -->
        <button
          onmouseenter={() => hover($t('lev.cards.confirmApprove'))}
          onmouseleave={() => hover('0')}
          onclick={() => agree('f')}
          class="flex-2 py-2 bg-gradient-to-r from-emerald-400 to-green-500 hover:from-emerald-500 hover:to-green-600 text-white font-extrabold rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
        >
          <Lev />
          <span>{$t('lev.cards.confirmApprove')}</span>
        </button>

        <!-- מצב 2: כבר הצביע חיובי, אבל יש מתנגדים -->
      {:else if already && mypos && noofusersNo > 0 && !allr}
        <button
          onmouseenter={() => hover($t('lev.cards.replyChat'))}
          onmouseleave={() => hover('0')}
          onclick={() => tochat()}
          class="flex-1 py-2 bg-white dark:bg-gray-800 border-2 border-blue-400 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm"
        >
          <Chaticon />
          <span>{$t('lev.cards.replyChat')}</span>
        </button>
        <button
          onmouseenter={() => hover($t('lev.cards.newNegotiation'))}
          onmouseleave={() => hover('0')}
          onclick={() => nego('alr')}
          class="flex-2 py-2 bg-white dark:bg-gray-800 border-2 border-orange-400 text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/30 font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
        >
          <span>{$t('lev.cards.toNegotiate')}</span>
          <svg class="w-5 h-5" viewBox="0 0 24 24"
            ><path
              fill="currentColor"
              d="M12.75,3.94C13.75,3.22 14.91,2.86 16.22,2.86C16.94,2.86 17.73,3.05 18.59,3.45C19.45,3.84 20.13,4.3 20.63,4.83C21.66,6.11 22.09,7.6 21.94,9.3C21.78,11 21.22,12.33 20.25,13.27L12.66,20.86..."
            ></path></svg
          >
        </button>

        <!-- מצב 3: התנגד, אבל יש תומכים -->
      {:else if already && !mypos && noofusersOk > 0 && !allr}
        <button
          onmouseenter={() => hover($t('lev.cards.replyChat'))}
          onmouseleave={() => hover('0')}
          onclick={() => tochat()}
          class="flex-1 py-2 bg-white dark:bg-gray-800 border-2 border-blue-400 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm"
        >
          <Chaticon />
          <span>{$t('lev.cards.replyChat')}</span>
        </button>
        <button
          onmouseenter={() => hover($t('lev.cards.negotiate'))}
          onmouseleave={() => hover('0')}
          onclick={() => nego('alr')}
          class="flex-1 py-2 bg-white dark:bg-gray-800 border-2 border-orange-400 text-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/30 font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm"
        >
          <svg class="w-5 h-5" viewBox="0 0 24 24"
            ><path fill="currentColor" d="M12.75,3.94C13.75,3.22 14.91,2.86..."
            ></path></svg
          >
          <span>{$t('lev.cards.negotiate')}</span>
        </button>
        <button
          onmouseenter={() => hover($t('lev.cards.confirmApprove'))}
          onmouseleave={() => hover('0')}
          onclick={() => agree('alr')}
          class="flex-2 py-2 bg-gradient-to-r from-emerald-400 to-green-500 hover:from-emerald-500 hover:to-green-600 text-white font-extrabold rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
        >
          <Lev className="w-6 h-6" />
          <span>{$t('lev.cards.confirmApprove')}</span>
        </button>

        <!-- מצב 4: כל שאר המצבים (כבר הוחלט סופית / הכל אושר) -->
      {:else}
        <button
          onmouseenter={() => hover($t('lev.cards.viewChat'))}
          onmouseleave={() => hover('0')}
          onclick={() => tochat()}
          class="flex-1 py-3 bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm"
        >
          <Chaticon className="w-5 h-5" />
          <span>{$t('lev.cards.viewChat')}</span>
        </button>
      {/if}
    </div>
  {:else}
    <div
      class="p-2 border-t dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-b-xl"
    >
      <Lowbtn isCart={true} />
    </div>
  {/if}
</div>

<style>
  .flex-2 {
    flex: 2;
  }
  .flex-1 {
    flex: 1;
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
