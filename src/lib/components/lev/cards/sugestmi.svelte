<script>
  import ValueNotice from '$lib/components/valueNotice/ValueNotice.svelte';
  import Tile from '$lib/celim/tile.svelte';
  import Chaticon from '$lib/celim/chaticon.svelte';
  import { lang } from '$lib/stores/lang.js';
  import { t, isRtl } from '$lib/translations';
  import Lowbtn from '$lib/celim/lowbtn.svelte';
  import Lev from '$lib/celim/lev.svelte';
  import No from '$lib/celim/no.svelte';
  import RichText from '$lib/celim/ui/richText.svelte';
  import { isMobileOrTablet } from '$lib/utilities/device';

  // ייבוא רכיבים מודרניים חדשים
  import CardHeader from './CardHeader.svelte';
  import CandidacyStatus from './CandidacyStatus.svelte';
  import VoteStatusDisplay from './VoteStatusDisplay.svelte';
  import EquityPreview from '$lib/components/equity/EquityPreview.svelte';
  import MissionStipendOffer from '$lib/components/stipend/MissionStipendOffer.svelte';
  import Money from '$lib/components/money/Money.svelte';
  import RiskPart from '$lib/components/money/RiskPart.svelte';
  import { baseAfterRound } from '$lib/missions/riskRate';

  /**
   * @typedef {Object} Props
   * ... (כל ה-Props המקוריים שלך נשארים כאן)
   * @property {boolean} [selfNomination] - candidate-authored proposal (PLAN_SELF_NOMINATION)
   * @property {(() => void) | null} [onWithdraw] - withdraw my self-nomination entirely
   */

  let {
    low = false,
    projectId = null,
    projectName,
    timeToP,
    acts,
    src,
    perhour,
    baseRate = null,
    noOfHours,
    // A mission published with a stipend attached (PLAN_STIPEND §13). Shown as
    // its own block: what the work is worth and what someone will pay you to
    // live on while you do it are two different numbers.
    stipendRate = 0,
    stipendCostShare = 1,
    stipendMode = 'equity',
    stipendFunderName = '',
    missionDetails,
    missionName,
    skills = /** @type {any} */ ([]),
    role = /** @type {any} */ ([]),
    workways = /** @type {any} */ ([]),
    totalminyearone = 1000,
    totalmaxyearone = 30000,
    totalminyearsec = 2000,
    totalmaxyearsec = 60000,
    totalinyearone = 600,
    totalinyearsec = 1000,
    isMonthly = true,
    /** The customer's wish this is a part of (concierge), or null. */
    wishName = null,
    alreadyi = false,
    hearotMeyuchadot,
    already = $bindable(),
    allr = false,
    isVisible = false,
    sqadualed = null,
    sqadualedf = null,
    onHover,
    onAgree,
    onDecline,
    onNego,
    onAccept,
    myRoundProposedBy = null, // 'project' → rikma countered my application (B2)
    myRound = null, // latest round terms on my application (my own / rikma counter)
    onProject,
    onTochat,
    noOfusers,

    // Props חדשים לתמיכה במבנה המודרני
    glowColor = 'green', // מוגדר לירוק עבור משימה מוצעת
    onProj = null,
    offerHref = null,
    // Self-nomination (PLAN_SELF_NOMINATION §4.2): this is the candidate's own
    // authored proposal — they may withdraw it entirely.
    selfNomination = false,
    // Withdraw my application: the whole self-nomination, or — for an
    // ordinary candidacy — only my Ask (withdrawCandidacy). Null hides it.
    onWithdraw = null,
    /** where my candidacy stands (getMyApplications), or null */
    candidacy = null
  } = $props();

  // An ordinary candidacy asks once before withdrawing; the members are told.
  let confirmingWithdraw = $state(false);
  function askWithdraw() {
    if (selfNomination) onWithdraw?.();
    else confirmingWithdraw = true;
  }


  function hover(x) {
    onHover?.(x);
  }
  function agree() {
    already = true;
    onAgree?.();
  }
  function decline() {
    already = true;
    onDecline?.();
  }
  function nego(alr) {
    onNego?.(alr, 'n');
  }
  function project() {
    onProject?.();
    onProj?.(); // תמיכה גם בפרופ החדש במידה וקיים
  }
  function tochat() {
    onTochat?.();
  }


</script>

<!-- 1. Container מרכזי עם אפקטי Glow -->
<div
  dir={$isRtl ? 'rtl' : 'ltr'}
  class="{isMobileOrTablet()
    ? 'w-full h-full'
    : 'w-[90%] h-[90%]'} lg:w-[90%] {isVisible
    ? $isRtl
      ? 'boxleft'
      : 'boxright'
    : ''} 
  flex flex-col bg-white dark:bg-gray-800 rounded-2xl overflow-hidden transition-all duration-300 relative
  {isVisible
    ? 'shadow-glow border-glow'
    : 'shadow-lg border border-gray-100 dark:border-gray-700'}"
  style:--glow-rgb="2, 255, 187"
>
  <!-- 2. Header מודרני באמצעות CardHeader -->
  <CardHeader
    logoSrc={src}
    {projectName}
    cardType={$t('lev.cards.sugestmi.head')}
    cardTitle={missionName}
    memberCount={noOfusers}
    {glowColor}
    onProjectClick={project}
  />

  <!-- 3. אזור התוכן -->
  <div
    class="d bg-white dark:bg-slate-800 
    transition-all duration-300 p-5 flex-1 overflow-y-auto space-y-6 text-gray-800 dark:text-gray-100"
  >
    <!-- איפה המועמדות שלי עומדת: מי אישר, מי עוד לא ענה, מתי השתיקה תאשר -->
    {#if candidacy}
      <CandidacyStatus {candidacy} />
    {/if}
    <!-- ההצעה שלי — מוצגת כשהגשתי התאמה אישית (סבב מו"מ על המועמדות שלי) -->
    {#if myRound}
      {@const byCandidate = myRound.proposedBy !== 'project'}
      {@const roundDate = myRound.createdAt
        ? new Date(myRound.createdAt)
        : null}
      {@const descChanged =
        myRound.descrip && myRound.descrip !== missionDetails}
      {@const notesChanged =
        myRound.hearotMeyuchadot &&
        myRound.hearotMeyuchadot !== hearotMeyuchadot}
      {@const hoursChanged =
        (myRound.noofhours != null && myRound.noofhours !== noOfHours) ||
        (myRound.perhour != null && myRound.perhour !== perhour)}
      <div
        class="rounded-xl border-2 p-3 space-y-2 {byCandidate
          ? 'border-barbi bg-barbi/5'
          : 'border-gold bg-gold/5'}"
      >
        <div
          class="font-bold text-sm flex items-center gap-2 {byCandidate
            ? 'text-barbi'
            : 'text-yellow-700 dark:text-yellow-400'}"
        >
          <span
            class="px-2 py-0.5 rounded-full text-xs {byCandidate
              ? 'bg-barbi/20'
              : 'bg-gold/30'}"
          >
            {byCandidate
              ? $t('nego.candidateRound')
              : $t('nego.projectRound')}
          </span>
          {#if roundDate && !isNaN(roundDate.getTime())}
            <span class="text-xs font-normal text-gray-500 dark:text-gray-400">
              {roundDate.toLocaleDateString($lang)}
            </span>
          {/if}
        </div>
        {#if myRound.noofhours != null || myRound.perhour != null || myRound.baseRate != null}
          <div
            class="flex flex-wrap items-center gap-2 text-sm font-bold text-gray-800 dark:text-gray-100"
          >
            <img
              style="width:1.5rem;"
              src="https://res.cloudinary.com/love1/image/upload/v1653148344/Crashing-Money_n6qaqj.svg"
              alt=""
            />
            <span
              class={byCandidate
                ? 'text-barbi'
                : 'text-yellow-700 dark:text-yellow-400'}
            >
              {(myRound.noofhours ?? noOfHours).toLocaleString()}
              {$t('lev.cards.common.hours')}
              × <Money amount={myRound.perhour ?? perhour} {projectId} />
              = <Money amount={(myRound.noofhours ?? noOfHours) * (myRound.perhour ?? perhour)} {projectId} />
            </span>
            <RiskPart
              perhour={myRound.perhour ?? perhour}
              baseRate={baseAfterRound({ perhour, baseRate }, myRound)}
              {projectId}
              class="text-xs"
            />
            {#if hoursChanged}
              <span class="text-xs text-gray-500 dark:text-gray-400">
                ({$t('nego.rikmaReq')}: {noOfHours} × <Money amount={perhour} {projectId} /> = <Money amount={noOfHours * perhour} {projectId} />)
              </span>
            {/if}
          </div>
        {/if}
        {#if myRound.name && myRound.name !== missionName}
          <div class="text-xs text-gray-600 dark:text-gray-300">
            <span class="font-medium">{$t('common.nameLabel')}:</span>
            <span class="text-gray-400 line-through mx-1">{missionName}</span>
            → <span class="font-semibold">{myRound.name}</span>
          </div>
        {/if}
        {#if descChanged}
          <div class="rounded-lg bg-white/70 dark:bg-gray-900/40 p-2">
            <div
              class="font-semibold text-xs mb-1 {byCandidate
                ? 'text-barbi'
                : 'text-yellow-700 dark:text-yellow-400'}"
            >
              {$t('nego.updatedDescription')}
            </div>
            <div
              class="text-sm text-gray-800 dark:text-gray-100 leading-relaxed"
            >
              <RichText
                outpot={myRound.descrip}
                editable={false}
                trans={true}
              />
            </div>
          </div>
        {/if}
        {#if notesChanged}
          <div class="rounded-lg bg-white/70 dark:bg-gray-900/40 p-2">
            <div
              class="font-semibold text-xs mb-1 {byCandidate
                ? 'text-barbi'
                : 'text-yellow-700 dark:text-yellow-400'}"
            >
              {$t('nego.updatedNotes')}
            </div>
            <div
              class="text-sm text-gray-800 dark:text-gray-100 leading-relaxed"
            >
              <RichText
                outpot={myRound.hearotMeyuchadot}
                editable={false}
                trans={true}
              />
            </div>
          </div>
        {/if}
      </div>
    {/if}

    <!-- תאריכים -->
    {#if sqadualed || sqadualedf}
      <div
        class="flex items-center gap-3 bg-gray-100 dark:bg-slate-800 p-3 rounded-xl"
      >
        <img
          class="w-8 h-8 opacity-80"
          src="https://res.cloudinary.com/love1/image/upload/v1699831987/FX13_calendar2_jlxcn1.svg"
          alt="calendar"
        />
        <div class="text-sm md:text-base font-medium flex gap-2">
          {#if sqadualed}<span>{new Date(sqadualed).toLocaleDateString()}</span
            >{/if}
          {#if sqadualedf}<span
              >- {new Date(sqadualedf).toLocaleDateString()}</span
            >{/if}
        </div>
      </div>
    {/if}

    <!-- חישוב שכר -->
    <div
      class="flex flex-wrap items-center gap-2 text-lg md:text-xl font-semibold bg-gray-100 dark:bg-slate-800 p-4 rounded-xl border border-gray-200 dark:border-slate-600"
    >
      <img
        class="w-10 h-10 drop-shadow-sm"
        src="https://res.cloudinary.com/love1/image/upload/v1653148344/Crashing-Money_n6qaqj.svg"
        alt="money"
      />
      <span
        role="contentinfo"
        class="cursor-help"
        onmouseenter={() => hover($t('common.valph'))}
        onmouseleave={() => hover('0')}
      >
        <Money amount={perhour} {projectId} /> {$t('lev.cards.common.perHour')}
      </span>
      <RiskPart {perhour} {baseRate} {projectId} class="text-sm font-medium opacity-80" />
      <span class="text-gray-400 mx-1">*</span>
      <span
        role="contentinfo"
        class="cursor-help"
        onmouseenter={() => hover($t('common.noofhours'))}
        onmouseleave={() => hover('0')}
      >
        {noOfHours.toLocaleString('en-US', { maximumFractionDigits: 2 })}
        {$t('lev.cards.common.hours')}
      </span>
      <span class="text-gray-400 mx-1">=</span>
      <span
        role="contentinfo"
        class="text-green-600 dark:text-green-400 cursor-help"
        onmouseenter={() => hover($t('lev.cards.voteCard.inTotal'))}
        onmouseleave={() => hover('0')}
      >
        <Money amount={noOfHours * perhour} {projectId} />
        {isMonthly ? ' ' + $t('lev.cards.common.monthly') : ''}
      </span>
      {#if wishName == null}
        <span class="text-emerald-700 dark:text-emerald-400 font-bold text-base">
          {$t('lev.cards.sugestmi.rikmaValue')}
        </span>
      {/if}
    </div>

    <!-- מלגת קיום שמצורפת למשימה — ההשקעה בפרויקט והמלגה זו לצד זו, עם
         ההסתייגות שמדובר בשותפות ולא ביחסי עובד-מעביד. -->
    <MissionStipendOffer
      {projectId}
      hours={myRound?.noofhours ?? noOfHours}
      perhour={myRound?.perhour ?? perhour}
      {stipendRate}
      costShare={stipendCostShare}
      mode={stipendMode}
      funderName={stipendFunderName}
      monthly={isMonthly}
      compact={isMobileOrTablet()}
    />

    <!-- שווי צפוי ברקמה — כמה מהרקמה תהיה שווה המשימה אם תושלם היום.
         המשימה היא אחת מ-open_missions ⇒ alreadyCountedIn="pipeline". -->
    {#if projectId}
      <EquityPreview
        {projectId}
        missionValue={(myRound?.noofhours ?? noOfHours) *
          (myRound?.perhour ?? perhour)}
        monthlyValue={isMonthly
          ? (myRound?.noofhours ?? noOfHours) * (myRound?.perhour ?? perhour)
          : null}
        alreadyCountedIn="pipeline"
        compact={isMobileOrTablet()}
        onHover={hover}
      />
    {/if}

    <!-- חלק ממשאלה של לקוחה: היא משלמת על העבודה, אין "צפי רווח" של רקמה (QA C-10) -->
    {#if wishName != null}
      <div class="text-sm text-gray-700 dark:text-gray-300">
        <span class="font-semibold">{$t('lev.suggestor.partOfWish')}</span>
        {wishName}
      </div>
    {:else}
    <!-- תגית צפי רווח -->
    <div
      class="inline-block px-4 py-2 bg-gradient-to-r from-yellow-100 to-yellow-50 dark:from-yellow-900/40 dark:to-yellow-800/20 border border-yellow-300 dark:border-yellow-700 text-yellow-800 dark:text-yellow-400 rounded-full text-sm md:text-base font-bold shadow-sm"
    >
      {#if timeToP == 'alreadi'}{$t('lev.income.already')}
      {:else if timeToP == 'week'}{$t('lev.income.week')}
      {:else if timeToP == 'month'}{$t('lev.income.month')}
      {:else if timeToP == 'threeM'}{$t('lev.income.months3')}
      {:else if timeToP == 'sixM'}{$t('lev.income.months6')}
      {:else if timeToP == 'oneY'}{$t('lev.income.year1')}
      {:else if timeToP == 'twoY'}{$t('lev.income.years2')}
      {:else if timeToP == 'more'}{$t('lev.income.longTerm')}
      {:else if timeToP == 'never'}{$t('lev.income.none')}
      {/if}
    </div>
    {/if}

    <!-- פרטי משימה והערות (RichText) -->
    <div class="space-y-4 text-gray-700 dark:text-gray-300">
      {#if missionDetails !== null && missionDetails !== 'null'}
        <div class="prose dark:prose-invert max-w-none">
          <RichText outpot={missionDetails} editable={false} />
        </div>
      {/if}
      {#if hearotMeyuchadot && hearotMeyuchadot !== 'undefined' && hearotMeyuchadot !== 'null'}
        <div
          class="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border-e-4 border-blue-400 prose dark:prose-invert max-w-none"
        >
          <RichText outpot={hearotMeyuchadot} editable={false} />
        </div>
      {/if}
    </div>

    <!-- רשימת מטלות -->
    {#if (acts?.data ?? acts)?.length > 0}
      <div
        class="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600 rounded-xl p-4 shadow-sm"
      >
        <h4 class="text-sm font-bold text-gray-500 dark:text-gray-400 mb-3">
          {$t('lev.cards.common.todoList')}
        </h4>
        <ul class="space-y-2">
          {#each acts?.data ?? acts ?? [] as datai}
            <li
              class="flex items-center gap-3 py-2 border-b border-gray-100 dark:border-slate-700 last:border-0"
            >
              <span class="text-lg">✅</span>
              <span
                class="text-base md:text-lg font-medium text-gray-800 dark:text-gray-200"
              >
                {datai?.attributes?.shem ?? datai}
              </span>
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    <!-- תגיות: כישורים, תפקיד, דרכי עבודה -->
    <div class="space-y-4">
      {#if (skills?.data ?? skills)?.length > 0}
        <div>
          <h4 class="text-sm font-bold text-gray-500 dark:text-gray-400 mb-2">
            {$t('lev.cards.common.skneed')}
          </h4>
          <div class="flex flex-wrap gap-2">
            {#each skills?.data ?? skills ?? [] as skill}
              <Tile
                sm={true}
                big={true}
                bg="green"
                word={skill?.attributes?.skillName ?? skill}
              />
            {/each}
          </div>
        </div>
      {/if}

      {#if (role?.data ?? role)?.length > 0}
        <div>
          <h4 class="text-sm font-bold text-gray-500 dark:text-gray-400 mb-2">
            {$t('lev.cards.common.rneed')}
          </h4>
          <div class="flex flex-wrap gap-2">
            {#each role?.data ?? role ?? [] as rol}
              <Tile
                sm={true}
                big={true}
                bg="pink"
                word={rol?.attributes?.roleDescription ?? rol}
              />
            {/each}
          </div>
        </div>
      {/if}

      {#if (workways?.data ?? workways)?.length > 0}
        <div>
          <h4 class="text-sm font-bold text-gray-500 dark:text-gray-400 mb-2">
            {$t('lev.cards.common.wwneed')}
          </h4>
          <div class="flex flex-wrap gap-2">
            {#each workways?.data ?? workways ?? [] as wo}
              <Tile
                sm={true}
                big={true}
                bg="yellow"
                word={wo?.attributes?.workWayName ?? wo}
              />
            {/each}
          </div>
        </div>
      {/if}
    </div>
  </div>
  <!---
<div class="grow sm:pt-1 sm:p-14">
  <h3 class="text-center underline decoration-barbi">הערכת רווח חודשי:</h3>
  <svg width="100%" height="100%" viewBox="0 0 600.00001 600.00001" id="svg2" version="1.1" xmlns="http://www.w3.org/2000/svg">
  <defs id="defs4"></defs>
  <g id="layer1" transform="translate(0,-452.36216)">
    <path style="stroke-width: 8; stroke-miterlimit: 4; stroke-dasharray: none; stroke-opacity: 1; stroke: #EEE8AA; fill: rgb(2, 255, 187);" id="path4365" d="m 207.19797,508.70985 c -0.38253,9.73948 -0.0761,19.48663 0.0124,29.22711 0.043,4.73228 0.0186,9.46493 0.0278,14.1974 -0.26066,57.68856 -0.88526,115.37432 -1.74321,173.05691 -0.435,14.19182 -0.70789,28.38953 -1.305,42.57545 -1.36508,32.43096 -2.79483,53.91477 -5.83404,86.13381 -3.03991,32.2265 -7.25772,64.32232 -11.51934,96.40352 -0.94792,6.85734 -1.89583,13.71468 -2.84374,20.57202 -0.98831,6.45554 -2.81421,6.176 -1.82591,-0.27954 l 0,0 c 1.14652,-6.82329 2.29304,-13.64659 3.43956,-20.46988 3.03488,-19.5006 6.20076,-38.9502 8.60371,-58.5463 6.77003,-55.20965 10.12342,-110.79161 11.2054,-166.39002 0.11638,-13.21684 0.29028,-26.43331 0.34916,-39.65053 0.19804,-44.45883 -0.41605,-88.91846 -1.04647,-133.3715 -0.36252,-14.49096 -0.93813,-28.97218 -1.44009,-43.45845 0,-13.85843 3.91975,-13.85843 3.91975,0 z"></path>
    <path style="stroke-width: 8; stroke-miterlimit: 4; stroke-dasharray: none; stroke-opacity: 1; stroke: #EEE8AA; fill: rgb(2, 255, 187);" id="path4367" d="m 369.14328,508.13854 c 1.49857,13.11239 0.69557,26.3101 0.15416,39.4517 -1.13642,22.44626 -3.239,44.82601 -5.03737,67.22374 -2.65146,33.02251 -2.59291,36.4542 -5.91745,70.55424 -1.28431,13.17321 -2.76445,26.3266 -4.14668,39.48991 -1.62318,13.16627 -3.20614,26.33757 -4.86955,39.49882 -3.77015,29.83019 -5.69143,42.65961 -9.16727,72.15433 -3.42922,29.09923 -6.23534,58.24208 -8.77198,87.42962 -1.14086,16.84151 -2.6656,33.68218 -3.22445,50.56022 -0.10599,3.20115 -0.0667,6.40546 -0.10002,9.60819 -0.27465,10.53584 -3.25463,10.45816 -2.97998,-0.0777 l 0,0 c 0.13453,-3.23691 0.19146,-6.47798 0.40359,-9.71074 1.10667,-16.86595 3.20367,-33.66274 4.57097,-50.50553 2.97065,-29.14881 6.08368,-58.27764 9.73044,-87.35152 4.6683,-37.21811 10.09791,-74.34017 14.32932,-111.61392 1.35896,-13.16473 2.87372,-26.31431 4.07689,-39.4942 2.51766,-27.57928 3.31247,-43.41496 4.9877,-70.6199 1.379,-22.39433 2.81,-44.78858 3.51825,-67.21737 0.17981,-12.81265 0.72331,-25.72504 -1.36755,-38.42715 -3.36845,-13.47383 0.44252,-14.42658 3.81098,-0.95275 z"></path>
    <path style="stroke-width: 8; stroke-miterlimit: 4; stroke-dasharray: none; stroke-opacity: 1; stroke: #EEE8AA; fill: rgb(2, 255, 187);" id="path4371" d="m 77.099822,639.18983 c 2.445978,0.35048 4.882264,0.777 7.337936,1.05146 14.089834,1.57477 27.329852,2.49678 41.645522,3.19557 11.94425,0.58304 23.89463,1.07556 35.84987,1.35377 31.74377,0.73871 62.88626,0.48577 94.66145,0.44653 54.6798,-0.39174 109.36414,-0.95778 164.02451,-2.5548 33.34666,-0.9743 55.60145,-2.0434 88.278,-3.46204 0.28033,-0.0122 0.28377,0.0671 0.003,0.0793 l 0,0 c -32.67737,1.41868 -54.93202,2.48777 -88.27958,3.46209 -54.66096,1.59704 -109.34588,2.16308 -164.02627,2.55483 -55.57163,0.0686 -42.08342,0.1818 -94.66864,-0.22422 -28.48464,-0.21993 -57.01353,-0.25837 -85.449517,-2.16281 -13.221729,-2.20363 -12.598451,-5.9433 0.623279,-3.73967 z"></path>
    <path style="stroke-width: 8; stroke-miterlimit: 4; stroke-dasharray: none; stroke-opacity: 1; stroke: #EEE8AA; fill: rgb(2, 255, 187);" id="path4373" d="m 87.105643,797.60819 c 9.562746,0.37699 11.865295,0.49856 23.418947,0.72668 7.41238,0.14636 14.82648,0.19166 22.23916,0.32212 37.87921,0.66665 75.75468,1.36225 113.63626,1.9069 71.58979,1.78475 143.06439,6.41391 214.61012,9.28097 47.36049,1.89788 48.99458,1.68052 94.17594,2.44397 11.79504,-0.0543 23.59008,-0.10866 35.38512,-0.16299 1.24745,-9.3e-4 1.24772,0.3519 2.6e-4,0.35283 l 0,0 c -11.79557,-0.0368 -23.59115,-0.0737 -35.38672,-0.11048 -45.18261,-0.76349 -46.81662,-0.54612 -94.17824,-2.44405 -71.54491,-2.86702 -143.01867,-7.49612 -214.60762,-9.2809 -14.99054,-0.21552 -29.97982,-0.55417 -44.97162,-0.64658 -12.77975,-0.0788 -25.55993,0.0667 -38.33975,0.13307 -25.32836,0.13146 -50.67068,0.23292 -75.981857,1.27212 -13.412621,0 -13.412621,-3.79366 0,-3.79366 z"></path>
  </g>
  <text style="fill:  rgb(255, 0, 146); font-family: Gan,Powerr; font-size: 25.1px; white-space: pre;" text-anchor="center" x="345" y="129">מינימום</text>
  <text style="fill:  rgb(255, 0, 146); font-family: Gan,Powerr; font-size: 25.1px; white-space: pre;" text-anchor="center" x="197" y="129">מקסימום</text>
  <text style="fill:  rgb(255, 0, 146); font-family: Gan,Powerr; font-size: 25.1px; white-space: pre;" text-anchor="center" x="300" y="273">10</text>
  <text style="fill:  rgb(255, 0, 146); font-family: Gan,Powerr; font-size: 25.1px; white-space: pre;" text-anchor="center" x="177" y="273">100</text>
  <text style="fill:  rgb(255, 0, 146); font-family: Gan,Powerr; font-size: 25.1px; white-space: pre;" text-anchor="center" x="300" y="440">20</text>
  <text style="fill:  rgb(255, 0, 146); font-family: Gan,Powerr; font-size: 25.1px; white-space: pre;" text-anchor="center" x="177" y="440">200</text>
  <text style="fill:  rgb(255, 0, 146); font-family: Gan,Powerr; font-size: 25.1px; white-space: pre;" text-anchor="center" x="534.717" y="273"> שנה ראשונה</text>
  <text style="fill:  rgb(255, 0, 146); font-family: Gan,Powerr; font-size: 25.1px; white-space: pre;" text-anchor="center" x="497.547" y="440">שנה שניה</text>
</svg>
</div>-->

  <!-- A rate here is a value in the rikma, not a wage: said once, until the member dismisses it. -->
  <ValueNotice kind="mission" class="mx-3 mb-2" />

  <!-- 4. Footer פעולות מודרני -->
  <div
    class="p-4 bg-gray-50 dark:bg-gray-900/80 flex gap-3 border-t border-gray-100 dark:border-gray-800"
  >
    {#if low == false}
      {#if offerHref}
        <!-- מקור מאגד: ההצעה מוגשת בעמוד המאגד -->
        <button
          class="flex-1 py-3 bg-white dark:bg-gray-800 border-2 border-red-500 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 font-bold rounded-xl flex justify-center items-center gap-2 transition-all hover:scale-105"
          onmouseenter={() => hover($t('lev.suggestor.notForMe'))}
          onmouseleave={() => hover('0')}
          onclick={decline}
        >
          <div class="w-8 h-8"><No /></div>
          <span class="whitespace-nowrap">{$t('lev.cards.decline')}</span>
        </button>
        <a
          href={offerHref}
          class="flex-2 py-3 bg-gradient-to-r from-barbi to-mpink text-white font-extrabold rounded-xl shadow-md hover:shadow-lg flex justify-center items-center gap-2 transform hover:-translate-y-1 transition-all"
          style="flex: 2;"
          onmouseenter={() => hover($t('lev.cards.sugestmi.offerAtSource'))}
          onmouseleave={() => hover('0')}
        >
          <div class="w-8 h-8 text-white"><Lev /></div>
          <span class="whitespace-nowrap"
            >{$t('lev.cards.sugestmi.offerAtSource')}</span
          >
        </a>
      {:else if myRoundProposedBy === 'project'}
        <!-- B2: הרקמה הציעה הצעה נגדית — לאשר או להעלות סבב נגדי -->
        <button
          class="flex-2 py-3 bg-gradient-to-r from-barbi to-mpink text-white font-extrabold rounded-xl shadow-md hover:shadow-lg flex justify-center items-center gap-2 transform hover:-translate-y-1 transition-all"
          style="flex: 2;"
          onmouseenter={() => hover($t('lev.cards.acceptCounter'))}
          onmouseleave={() => hover('0')}
          onclick={() => onAccept?.()}
        >
          <div class="w-8 h-8 text-white"><Lev /></div>
          <span class="whitespace-nowrap">{$t('lev.cards.acceptCounter')}</span>
        </button>
        <button
          class="flex-1 py-3 bg-white dark:bg-gray-800 border-2 border-yellow-500 text-yellow-600 dark:text-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 font-bold rounded-xl flex justify-center items-center gap-2 transition-all hover:scale-105"
          onmouseenter={() => hover($t('lev.cards.proposeOther'))}
          onmouseleave={() => hover('0')}
          onclick={() => nego(null)}
        >
          <span class="whitespace-nowrap">{$t('lev.cards.proposeOther')}</span>
        </button>
      {:else if already === false && allr === false && alreadyi == false}
        <!-- כפתור דחייה -->
        <button
          class="flex-1 py-3 bg-white dark:bg-gray-800 border-2 border-red-500 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 font-bold rounded-xl flex justify-center items-center gap-2 transition-all hover:scale-105"
          onmouseenter={() => hover($t('lev.suggestor.notForMe'))}
          onmouseleave={() => hover('0')}
          onclick={decline}
        >
          <div class="w-8 h-8"><No /></div>
          <span class="whitespace-nowrap">{$t('lev.cards.decline')}</span>
        </button>

        <!-- כפתור הצעה מקבילה -->
        {#if onNego}
          <button
            class="flex-1 py-3 bg-white dark:bg-gray-800 border-2 border-yellow-500 text-yellow-600 dark:text-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 font-bold rounded-xl flex justify-center items-center gap-2 transition-all hover:scale-105"
            onmouseenter={() =>
              hover($t('lev.cards.common.counterProposal'))}
            onmouseleave={() => hover('0')}
            onclick={() => nego(null)}
          >
            <span class="whitespace-nowrap">{$t('lev.cards.nego')}</span>
          </button>
        {/if}

        <!-- כפתור הסכמה -->
        <button
          class="flex-2 py-3 bg-gradient-to-r from-barbi to-mpink text-white font-extrabold rounded-xl shadow-md hover:shadow-lg flex justify-center items-center gap-2 transform hover:-translate-y-1 transition-all"
          style="flex: 2;"
          onmouseenter={() => hover($t('lev.cards.approve'))}
          onmouseleave={() => hover('0')}
          onclick={agree}
        >
          <div class="w-8 h-8 text-white"><Lev /></div>
          <span class="whitespace-nowrap">{$t('lev.cards.approve')}</span>
        </button>
      {:else if alreadyi == true && confirmingWithdraw}
        <div class="w-full flex flex-col gap-2">
          <p class="text-sm font-bold text-gray-800 dark:text-gray-100">{$t('lev.myapp.confirm')}</p>
          <div class="flex gap-2">
            <button
              type="button"
              class="flex-1 py-3 rounded-xl border border-gray-300 dark:border-slate-600 text-sm text-gray-800 dark:text-gray-100"
              onclick={() => (confirmingWithdraw = false)}
            >
              {$t('lev.myapp.cancel')}
            </button>
            <button
              type="button"
              class="flex-2 py-3 rounded-xl bg-barbi text-gold text-sm font-bold"
              style="flex: 2;"
              onclick={() => {
                confirmingWithdraw = false;
                onWithdraw?.();
              }}
            >
              {$t('lev.myapp.confirmYes')}
            </button>
          </div>
        </div>
      {:else if alreadyi == true}
        <!-- מצב צ'אט -->
        <button
          class="{onWithdraw
            ? 'flex-2'
            : 'w-full'} py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white font-bold rounded-xl shadow-md flex justify-center items-center gap-2 hover:opacity-90 transition-all"
          style={onWithdraw ? 'flex: 2;' : ''}
          onmouseenter={() => hover($t('lev.rektom.chat'))}
          onmouseleave={() => hover('0')}
          onclick={() => tochat()}
        >
          <span>{$t('lev.cards.openChat')}</span>
          <div class="w-6 h-6"><Chaticon /></div>
        </button>
        {#if onWithdraw}
          <!-- משיכה: הצעה עצמית (PLAN_SELF_NOMINATION §3.3) מארכבת את המשימה
               כולה יחד עם הבקשה; מועמדות רגילה מארכבת רק את הבקשה שלי. -->
          <button
            class="flex-1 py-3 bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:border-gray-400 hover:text-gray-600 font-bold rounded-xl flex justify-center items-center gap-2 transition-all"
            onmouseenter={() =>
              hover(
                selfNomination
                  ? $t('lev.cards.sugestmi.withdrawSelfNomination')
                  : $t('lev.myapp.withdraw')
              )}
            onmouseleave={() => hover('0')}
            onclick={askWithdraw}
          >
            <span class="whitespace-nowrap"
              >{selfNomination ? `🌱 ${$t('lev.cards.withdraw')}` : $t('lev.myapp.withdraw')}</span
            >
          </button>
        {/if}
      {/if}
    {:else if low == true}
      <Lowbtn isCart={true} />
    {/if}
  </div>
</div>

<style>
  /* מחלקת עזר לכפתור הראשי שיתפוס כפליים מקום ב-Flex */
  .flex-2 {
    flex: 2;
  }

  /* הגדרות הארת ה-Glow לפי מסמך האפיון */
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
