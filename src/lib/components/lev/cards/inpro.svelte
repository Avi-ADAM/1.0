<script>
  import { formatTime } from './../utils.js';
  import { lang } from '$lib/stores/lang.js';
  import { t, isRtl} from '$lib/translations';
  import {
    nowChatId,
    isChatOpen,
    forum,
    newChat
  } from '$lib/stores/pendMisMes.js';
  import { initialForum } from '$lib/stores/pendMisMes.js';
  import { idPr } from '$lib/stores/idPr.js';

  import Lowbtn from '$lib/celim/lowbtn.svelte';
  // import Chaticon from '../../../celim/chaticon.svelte'
  import RichText from '$lib/celim/ui/richText.svelte';
  import { isMobileOrTablet } from '$lib/utilities/device.js';
  import CardHeader from './CardHeader.svelte';
  import ArchiveObjectButton from '$lib/components/archive/ArchiveObjectButton.svelte';
  import ProposeEditButton from '$lib/components/archive/ProposeEditButton.svelte';
  import StipendButton from '$lib/components/stipend/StipendButton.svelte';
  import { stipendPutAwayStore } from '$lib/stores/levStores';
  /**
   * @typedef {Object} Props
   * @property {number} [x]
   * @property {any} [tasks]
   * @property {any} [src]
   * @property {any} [projectName]
   * @property {any} [already]
   * @property {any} [zman]
   * @property {any} [hearotMeyuchadot]
   * @property {number} [status]
   * @property {any} [dueDateOrCountToDedline]
   * @property {any} [missionName]
   * @property {any} [missionId] - mesimabetahalich id (archive/edit proposal target)
   * @property {any} [projectId] - the rikma, for the subsistence-stipend proposal
   * @property {any} [myId] - the signed-in member, who would receive the stipend
   * @property {any} [link]
   * @property {any} [missionDetails]
   * @property {any} [hoursdon]
   * @property {any} [hourstotal]
   * @property {any} [perhour]
   * @property {any} [show]
   * @property {any} [running]
   * @property {any} [linkDescription]
   * @property {number} [lapse]
   * @property {boolean} [low]
   * @property {boolean} [iskvua]
   * @property {any} [storeTimer]
   * @property {boolean} [isVisible]
   * @property {any} [startDate]
   * @property {number} [noOfusers]
   * @property {() => void} [onStart] - Callback for start event
   * @property {() => void} [onDone] - Callback for done event
   * @property {() => void} [onSave] - Callback for save event
   * @property {() => void} [onAzor] - Callback for azor event
   * @property {() => void} [onClear] - Callback for clear event
   * @property {() => void} [onEditTimer] - Open the timer menu (the parent owns
   *   the edit lock and picks save-vs-times, exactly as MissionControls does)
   * @property {(payload: { x: any }) => void} [onHover] - Callback for hover event
   * @property {() => void} [onStatusi] - Callback for statusi event
   * @property {() => void} [onTask] - Callback for task event
   * @property {any} [glowColor]
   * @property {any} [forumId]
   */

  /** @type {Props} */
  let {
    x = 0,
    glowColor = 'blue',
    tasks = [],
    src,
    projectName,
    already = $bindable(),
    zman,
    hearotMeyuchadot,
    status = 0,
    dueDateOrCountToDedline,
    missionName,
    missionId = null,
    projectId = null,
    myId = '',
    link,
    missionDetails,
    hoursdon,
    hourstotal,
    perhour = null,
    show,
    running,
    linkDescription,
    lapse = 0,
    low = false,
    iskvua = false,
    forumId,
    storeTimer,
    isVisible = false,
    startDate = null,
    noOfusers = 0,
    onStart,
    onDone,
    onSave,
    onAzor,
    onClear,
    onEditTimer,
    onHover,
    onStatusi,
    onTask
  } = $props();
  $effect(() => {
    console.log(forumId);
  });
  function start() {
    onStart?.();
  }
  function done() {
    already = true;
    onDone?.();
  }
  function save() {
    onSave?.();
  }
  function azor() {
    onAzor?.();
  }
  function clear() {
    onClear?.();
  }
  function editTimer() {
    onEditTimer?.();
  }
  function hover(x) {
    onHover?.({ x: x });
  }
  function statusi() {
    onStatusi?.();
  }
  function opentask() {
    onTask?.();
  }

  // פונקציה לפתיחת צ'אט
  function openChat() {
    if (forumId > 0) {
      // פורום קיים - פותחים אותו
      nowChatId.set(forumId);
      isChatOpen.set(true);
    } else {
      // אין פורום - יוצרים זמני
      newChat.set({
        started: true,
        created: false,
        id: 0,
        // The real mission: its chat is created on it (ensureMissionForum checks
        // the mission belongs to the rikma). mbId 0 left the forum unlinked.
        md: { mbId: missionId ?? 0, pid: projectId ?? $idPr }
      });
      let tempF = $forum;
      tempF[-1] = {
        loading: false,
        messages: [],
        md: {
          pid: $idPr,
          projectName: projectName,
          projectPic: src,
          mesimaName: missionName
        }
      };
      forum.set(tempF);
      nowChatId.set(-1);
      isChatOpen.set(true);
    }
  }
  // import { textfit } from 'svelte-textfit';
  // let parent;
  // The timer menu used to be gated on `activeTimer.data.attributes`, i.e. on
  // there being an *unsaved* timer row. That is only true between a start and
  // a save, so the button vanished for the rest of the mission's life and a
  // member who wanted to correct an interval they had already saved had no way
  // in from the card. The gate is now the same one MissionControls uses: the
  // mission has an entry in the timers store at all. What changes with the
  // unsaved state is the label, not the button's existence.
  let activeTimerData = $derived(
    storeTimer?.attributes?.activeTimer?.data?.attributes
  );
  let hasUnsavedTime = $derived(
    !activeTimerData?.saved &&
      ((activeTimerData?.timers?.length ?? 0) > 0 ||
        (activeTimerData?.totalHours ?? 0) > 0)
  );

  let std = $derived(startDate != null ? new Date(startDate) : null);
  let eve = $derived(
    dueDateOrCountToDedline != 'undefined' &&
      dueDateOrCountToDedline != undefined &&
      dueDateOrCountToDedline != null
      ? new Date(dueDateOrCountToDedline)
      : null
  );
  /** @type {Intl.DateTimeFormatOptions} */
  const options = {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  };
  console.log(hearotMeyuchadot);
</script>

<div
  dir={$isRtl ? 'rtl' : 'ltr'}
  style="overflow-y:auto"
  class="{isMobileOrTablet()
    ? 'w-full h-full'
    : ' w-[90%] h-[90%]'}  lg:w-[90%] {isVisible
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
          : '2, 255, 187'}
>
  <!-- Header -->
  <CardHeader
    logoSrc={src}
    {projectName}
    cardType={$t('lev.cards.inpro.missionInProgress')}
    cardTitle={missionName}
    memberCount={noOfusers}
    {glowColor}
  >
    {#snippet actions()}
      <button
        onclick={openChat}
        onkeypress={openChat}
        tabindex="0"
        class="hover:bg-blue-500/20 dark:hover:bg-blue-400/20 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors p-2 rounded-full"
        aria-label={forumId > 0 ? $t('lev.hoverHint.openChat') : $t('lev.hoverHint.newChat')}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          style="width:24px;height:24px"
          viewBox="0 0 24 24"
        >
          <path
            fill="currentColor"
            d="M12,3C6.5,3 2,6.6 2,11C2,13.2 3.1,15.2 5,16.5V22L10.3,18.8C10.9,18.9 11.4,19 12,19C17.5,19 22,15.4 22,11C22,6.6 17.5,3 12,3M12,17C11.5,17 11,17 10.5,16.9L7,19V16.3C5.2,15.2 4,13.2 4,11C4,7.7 7.6,5 12,5C16.4,5 20,7.7 20,11C20,14.3 16.4,17 12,17Z"
          />
        </svg>
      </button>
      {#key isVisible}
        {#if tasks.length > 0}
          <div
            onclick={opentask}
            onkeypress={opentask}
            role="button"
            tabindex="0"
            class="inline-flex items-center justify-center w-8 h-8 text-sm font-bold text-white bg-blue-600 dark:bg-blue-500 border-2 border-white dark:border-gray-700 rounded-full p-2 hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors cursor-pointer"
          >
            {tasks.length}
          </div>
        {/if}
      {/key}
    {/snippet}
  </CardHeader>

  <!-- Content -->
  <div
    class="bg-white dark:bg-slate-800 d transition-all-300 p-4 flex-1 overflow-y-auto space-y-4"
  >
    <!-- Timer Display -->
    <div class="flex items-center justify-center">
      <span
        class="bg-goldGrad bg-[length:200%_auto] animate-gradientx text-center text-wow p-3 sm:text-3xl text-2xl rounded-xl"
        style:font-family="Digital"
        role="contentinfo"
        onmouseenter={() => hover($t('lev.cards.inpro.timer'))}
        onmouseleave={() => hover('0')}
        style="font-weight: 300; letter-spacing: 2px; text-shadow: 2px 2px rgba(0,0,0,0.3);"
      >
        {formatTime(zman)}
      </span>
    </div>

    <!-- Progress Bar -->
    <div
      role="button"
      tabindex="0"
      onmouseenter={() => hover($t('lev.cards.inpro.progressStatus'))}
      onmouseleave={() => hover('0')}
      class="border-2 rounded-2xl border-blue-500 dark:border-blue-400 hover:border-purple-500 dark:hover:border-purple-400 overflow-hidden transition-colors cursor-pointer"
      onclick={() => statusi()}
      onkeypress={() => statusi()}
    >
      <div
        class="rounded-2xl bg-goldGrad bg-[length:200%_auto] animate-gradientx transition-all duration-300"
        style="width: {status == null ? 0 : status[0]}%"
      >
        <div
          style="font-weight: 300; letter-spacing: 1px; text-shadow: 1px 1px black;"
          class="text-center text-white text-xl py-1"
        >
          {status != null ? status[0] : '0'}%
        </div>
      </div>
    </div>
    <!-- Hours Info -->
    <div
      class="flex items-center gap-3 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/30 dark:to-blue-900/30 p-3 rounded-xl border border-purple-200 dark:border-purple-700"
    >
      <img
        style="width:2.5rem;"
        src="https://res.cloudinary.com/love1/image/upload/v1653148344/Crashing-Money_n6qaqj.svg"
        alt="hours"
        class="flex-shrink-0"
      />
      <div
        class="flex flex-col sm:flex-row sm:items-center gap-1 text-sm sm:text-base"
      >
        <span
          class="font-bold text-gray-800 dark:text-gray-200"
          onmouseenter={() => hover($t('lev.cards.inpro.hoursCount'))}
          onmouseleave={() => hover('0')}
          role="contentinfo"
        >
          {`${hoursdon ? Math.round((hoursdon + Number.EPSILON) * 100) / 100 : 0} ${$t('lev.cards.inpro.hoursDone')}`}
        </span>
        <span class="text-gray-600 dark:text-gray-400">{$t('lev.cards.inpro.from')}</span>
        <span
          class="font-bold text-gray-800 dark:text-gray-200"
          role="contentinfo"
          onmouseenter={() => hover($t('lev.cards.inpro.totalHours'))}
          onmouseleave={() => hover('0')}
        >
          {hourstotal}
          {iskvua == true ? $t('lev.cards.common.monthlyHours') : $t('lev.cards.common.totalHours')}
        </span>
      </div>
    </div>

    <!-- Dates -->
    {#if std || dueDateOrCountToDedline}
      <div
        class="flex gap-4 text-xs sm:text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-700/30 p-3 rounded-lg border border-gray-200 dark:border-gray-600"
      >
        <div class="flex items-center gap-2">
          <img
            class="w-5 h-5"
            src="https://res.cloudinary.com/love1/image/upload/v1699831987/FX13_calendar2_jlxcn1.svg"
            alt="calendar"
          />
          <div class="flex items-center gap-1">
            {#if std}
              <span>{new Date(std).toLocaleDateString($lang, options)}</span>
            {/if}
            {#if std && dueDateOrCountToDedline}
              <span>-</span>
            {/if}
            {#if dueDateOrCountToDedline}
              <span>{eve.toLocaleDateString($lang, options)}</span>
            {/if}
          </div>
        </div>
      </div>
    {/if}

    <!-- Mission Details -->
    {#if missionDetails !== null && missionDetails !== 'null' && missionDetails !== 'undefined' && missionDetails.length > 0}
      <div
        class="text-sm text-gray-600 dark:text-gray-400 bg-gray-50/50 dark:bg-gray-900/20 p-3 rounded-lg"
        onmouseenter={() => hover($t('lev.cards.inpro.missionDetails'))}
        onmouseleave={() => hover('0')}
      >
        <RichText outpot={missionDetails} editable={false} />
      </div>
    {/if}

    <!-- Notes -->
    {#if hearotMeyuchadot !== undefined && hearotMeyuchadot !== null && hearotMeyuchadot !== 'undefined' && hearotMeyuchadot !== 'null' && hearotMeyuchadot.length > 0}
      <div
        class="text-sm text-gray-600 dark:text-gray-400 bg-yellow-50/50 dark:bg-yellow-900/20 p-3 rounded-lg border border-yellow-200 dark:border-yellow-700"
        role="contentinfo"
        onmouseenter={() => hover($t('lev.cards.inpro.notes'))}
        onmouseleave={() => hover('0')}
      >
        <RichText editable={false} outpot={hearotMeyuchadot} />
      </div>
    {/if}
  </div>

  <!-- Actions Footer -->
  <div
    class="px-3 py-2 bg-gray-50 dark:bg-gray-900/50 flex flex-wrap gap-2 border-t border-gray-100 dark:border-gray-700"
  >
    {#if low == false}
      <!-- Edit Timer Button -->
      {#if storeTimer}
        <button
          type="button"
          onmouseenter={() => hover($t('lev.cards.inpro.hintEditTimer'))}
          onmouseleave={() => hover('0')}
          class="flex-1 py-1.5 px-3 bg-white dark:bg-gray-800 border-2 font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 {hasUnsavedTime
            ? 'border-yellow-500 dark:border-yellow-400 text-yellow-600 dark:text-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-900/20'
            : 'border-gray-400 dark:border-gray-500 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/40'}"
          onclick={editTimer}
        >
          <span aria-hidden="true">✏</span>
          <span
            >{hasUnsavedTime
              ? $t('moach.progress.saveTimer')
              : $t('lev.cards.inpro.editTimer')}</span
          >
        </button>
      {/if}

      <!-- Done Button -->
      {#if already === false}
        <button
          onmouseenter={() => hover($t('lev.cards.inpro.hintComplete'))}
          onmouseleave={() => hover('0')}
          onclick={done}
          class="flex-1 py-1.5 px-3 bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white font-extrabold rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all flex items-center justify-center gap-1.5"
          name="done"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="w-4 h-4"
            viewBox="0 0 24 24"
          >
            <path
              fill="currentColor"
              d="M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M12 20C7.59 20 4 16.41 4 12S7.59 4 12 4 20 7.59 20 12 16.41 20 12 20M16.59 7.58L10 14.17L7.41 11.59L6 13L10 17L18 9L16.59 7.58Z"
            />
          </svg>
          <span>{$t('lev.cards.inpro.completeTask')}</span>
        </button>
      {/if}

      <!-- Timer Button -->
      {#if show === true}
        <button
          onmouseenter={() =>
            hover(
              running
                ? $t('lev.cards.inpro.hintStopTimer')
                : $t('lev.cards.inpro.hintStartTimer')
            )}
          onmouseleave={() => hover('0')}
          onclick={running ? azor : start}
          class="flex-1 py-1.5 px-3 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-extrabold rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all flex items-center justify-center gap-1.5"
          name="start timer"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="w-4 h-4"
            viewBox="0 0 24 24"
          >
            <path
              fill="currentColor"
              d="M6,2H18V8H18V8L14,12L18,16V16H18V22H6V16H6V16L10,12L6,8V8H6V2M16,16.5L12,12.5L8,16.5V20H16V16.5M12,11.5L16,7.5V4H8V7.5L12,11.5M10,6H14V6.75L12,8.75L10,6.75V6Z"
            />
          </svg>
          <span
            >{running
              ? $t('lev.cards.inpro.pause')
              : $t('lev.cards.inpro.start')}</span
          >
        </button>
      {/if}

      <!-- Link Button -->
      {#if link && link != 'undefined' && link != 'null'}
        <a
          onmouseenter={() => hover(linkDescription)}
          onmouseleave={() => hover('0')}
          class="flex-1 py-1.5 px-3 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-bold rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all flex items-center justify-center gap-1.5"
          href={link}
        >
          <svg
            width="18"
            height="18"
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            fill-rule="evenodd"
            clip-rule="evenodd"
          >
            <path
              d="M14.851 11.923c-.179-.641-.521-1.246-1.025-1.749-1.562-1.562-4.095-1.563-5.657 0l-4.998 4.998c-1.562 1.563-1.563 4.095 0 5.657 1.562 1.563 4.096 1.561 5.656 0l3.842-3.841.333.009c.404 0 .802-.04 1.189-.117l-4.657 4.656c-.975.976-2.255 1.464-3.535 1.464-1.28 0-2.56-.488-3.535-1.464-1.952-1.951-1.952-5.12 0-7.071l4.998-4.998c.975-.976 2.256-1.464 3.536-1.464 1.279 0 2.56.488 3.535 1.464.493.493.861 1.063 1.105 1.672l-.787.784zm-5.703.147c.178.643.521 1.25 1.026 1.756 1.562 1.563 4.096 1.561 5.656 0l4.999-4.998c1.563-1.562 1.563-4.095 0-5.657-1.562-1.562-4.095-1.563-5.657 0l-3.841 3.841-.333-.009c-.404 0-.802.04-1.189.117l4.656-4.656c.975-.976 2.256-1.464 3.536-1.464 1.279 0 2.56.488 3.535 1.464 1.951 1.951 1.951 5.119 0 7.071l-4.999 4.998c-.975.976-2.255 1.464-3.535 1.464-1.28 0-2.56-.488-3.535-1.464-.494-.495-.863-1.067-1.107-1.678l.788-.785z"
            />
          </svg>
          <span>{$t('lev.cards.inpro.taskLink')}</span>
        </a>
      {/if}

      {#if missionId != null}
        <ProposeEditButton
          targetKind="missionInProgress"
          targetId={missionId}
          targetName={missionName}
          currentHm={hourstotal}
          currentPrice={perhour}
          icon="✎"
          className="flex-1 py-1.5 px-3 bg-white dark:bg-gray-800 border-2 border-indigo-500 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 font-bold rounded-xl transition-all flex items-center justify-center gap-1.5"
        />
        <ArchiveObjectButton
          targetKind="missionInProgress"
          targetId={missionId}
          targetName={missionName}
          accruedHours={hoursdon}
          isMine={true}
          icon="📦"
          className="flex-1 py-1.5 px-3 bg-white dark:bg-gray-800 border-2 border-rose-400 dark:border-rose-400 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 font-bold rounded-xl transition-all flex items-center justify-center gap-1.5"
        />
        <!--
          Subsistence stipend (PLAN_STIPEND). This is the mission I am actually
          doing, so from here the question is "can someone carry me while I do
          it" — the pledge is scoped to this mission and priced against its own
          market rate, which is also the ceiling the stipend rate may not cross.
        -->
        {#if projectId != null}
          <StipendButton
            intent="request"
            projectId={String(projectId)}
            {projectName}
            {myId}
            recipientId={String(myId ?? '')}
            missionId={String(missionId)}
            {missionName}
            marketRate={perhour ?? null}
            missionValue={perhour != null && hourstotal != null ? Number(perhour) * Number(hourstotal) : null}
            putAway={$stipendPutAwayStore.includes(String(projectId))}
            icon="💗"
            className="flex-1 py-1.5 px-3 bg-white dark:bg-gray-800 border-2 border-teal-500 dark:border-teal-400 text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/20 font-bold rounded-xl transition-all flex items-center justify-center gap-1.5"
          />
        {/if}
      {/if}
    {:else if low == true}
      <Lowbtn isCart="true" />
    {/if}
  </div>
</div>

<style>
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
