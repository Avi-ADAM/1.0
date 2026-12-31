<script>
  import { nameOf } from '$lib/translation/memberName';
  import { t, locale, isRtl } from '$lib/translations';
  import { vocabLabel } from '$lib/translation/vocab.svelte';
  import { page } from '$app/state';

  /**
   * @typedef {Object} Props
   * @property {any} [act] - The act object (after reformatArray from onMount)
   * @property {boolean} open
   * @property {() => void} onClose
   */

  /** @type {Props} */
  let { act = null, open = false, onClose } = $props();
  // ─── helpers ───────────────────────────────────────────────────────────────

  function fmtDate(d) {
    if (!d) return null;
    const lc = { he: 'he-IL', ar: 'ar-SA', ru: 'ru-RU', es: 'es-ES', fr: 'fr-FR', zh: 'zh-CN', hi: 'hi-IN', ja: 'ja-JP', en: 'en-GB' }[$locale] ?? 'en-GB';
    return new Date(d).toLocaleDateString(lc, { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function closeOnBg(e) {
    if (e.target === e.currentTarget) onClose?.();
  }

  // ─── derived state ─────────────────────────────────────────────────────────

  const assignee = $derived(act?.my?.data?.[0]?.attributes ?? null);
  const assigneeId = $derived(act?.my?.data?.[0]?.id ?? null);
  const creatorId = $derived(act?.vali?.data?.id ?? null);
  // creator attributes only present if the GraphQL query fetches them
  const creator = $derived(act?.vali?.data?.attributes ?? null);
  const hasRole = $derived((act?.mesimabetahaliches?.data?.length ?? 0) > 0);
  const roles = $derived(
    act?.tafkidims?.data?.map((r) => vocabLabel(r, 'roleDescription', $locale)) ?? []
  );

  /**
   * stage:
   *  0 = open (no assignee, no role)
   *  1 = role_only (role defined, no person yet)
   *  2 = pending_my   (assigned but myIshur = false)
   *  3 = in_progress  (myIshur = true, naasa = false)
   *  4 = pending_vali (naasa = true, valiIshur = false)
   *  5 = completed    (naasa = true, valiIshur = true)
   */
  const stage = $derived(() => {
    if (!act) return -1;
    const hasAssignee = !!assigneeId;
    if (!hasAssignee && !hasRole) return 0;
    if (hasRole && !hasAssignee) return 1;
    if (hasAssignee && !act.myIshur) return 2;
    if (act.myIshur && !act.naasa) return 3;
    if (act.naasa && !act.valiIshur) return 4;
    if (act.naasa && act.valiIshur) return 5;
    return 0;
  });

  const BADGE_CLS = [
    'bg-sky-100 text-sky-700 border-sky-300',
    'bg-violet-100 text-violet-700 border-violet-300',
    'bg-amber-100 text-amber-700 border-amber-300',
    'bg-blue-100 text-blue-700 border-blue-300',
    'bg-orange-100 text-orange-700 border-orange-300',
    'bg-emerald-100 text-emerald-700 border-emerald-300'
  ];

  const URGENCY_CLS = {
    white:  'bg-slate-50 text-slate-600 border-slate-200',
    green:  'bg-emerald-50 text-emerald-600 border-emerald-200',
    yellow: 'bg-amber-50 text-amber-600 border-amber-200',
    red:    'bg-rose-50 text-rose-600 border-rose-200'
  };

  const ICONS = ['📋', '🎯', '🤝', '⚙️', '🏁', '✅'];

  const dir = $derived($isRtl ? 'rtl' : 'ltr');

  // The modal is mounted by the moach layout, so the rikma id is in the route.
  const actPageHref = $derived(
    act?.id && page.params.projectId ? `/moach/${page.params.projectId}/acts/${act.id}` : null
  );

  const progress = $derived(act?.status ?? 0);

  function avatarUrl(attributes) {
    return (
      attributes?.profilePic?.data?.attributes?.url ??
      'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png'
    );
  }
</script>

{#if open && act}
  {@const urgencyKey = act.hashivut && URGENCY_CLS[act.hashivut] ? act.hashivut : 'white'}
  <!-- backdrop -->
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
    onclick={closeOnBg}
  >
    <!-- modal card -->
    <div
      class="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl shadow-2xl
             bg-white dark:bg-zinc-900
             border border-zinc-200 dark:border-zinc-700"
      {dir}
    >
      <!-- ── header strip ─────────────────────────────────────── -->
      <div
        class="sticky top-0 z-10 flex items-center justify-between gap-3
                  bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm
                  border-b border-zinc-200 dark:border-zinc-700
                  px-6 py-4"
      >
        <div class="flex items-center gap-3 min-w-0">
          <span class="text-2xl">{ICONS[stage()]}</span>
          <h2
            class="font-bold text-lg text-zinc-900 dark:text-zinc-50 truncate leading-tight"
          >
            {act.shem ?? '—'}
          </h2>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <!-- status badge -->
          {#if stage() >= 0}
            <span
              class="text-xs font-semibold px-2.5 py-1 rounded-full border
                         {BADGE_CLS[stage()]}"
            >
              {$t('lev.taskModal.badge' + stage())}
            </span>
          {/if}
          <!-- urgency badge -->

          <span
            class="text-[10px] font-bold px-2 py-1 rounded-full border shadow-sm
                   {URGENCY_CLS[urgencyKey]}"
          >
            {$t('lev.taskModal.urgency_' + urgencyKey)}
          </span>
          <!-- open the task's own page -->
          {#if actPageHref}
            <a
              href={actPageHref}
              onclick={() => onClose?.()}
              class="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100
                     dark:hover:text-zinc-200 dark:hover:bg-zinc-800 transition"
              aria-label={$t('lev.taskModal.openPage')}
              title={$t('lev.taskModal.openPage')}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                />
              </svg>
            </a>
          {/if}
          <!-- close -->
          <button
            onclick={onClose}
            class="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100
                   dark:hover:text-zinc-200 dark:hover:bg-zinc-800 transition"
            aria-label={$t('common.close')}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      </div>

      <!-- ── body ─────────────────────────────────────────────── -->
      <div class="px-6 py-5 space-y-6">
        <!-- lifecycle timeline -->
        <div class="overflow-x-auto">
          <ol class="flex items-start justify-center gap-0 min-w-max" {dir}>
            {#each { length: 6 } as _, i}
              {@const done = i < stage()}
              {@const current = i === stage()}
              <li class="flex flex-col items-center" style="width:80px">
                <!-- connector line before -->
                <div class="flex items-center w-full">
                  <div
                    class="flex-1 h-0.5 {i === 0
                      ? 'invisible'
                      : ($isRtl ? i < stage() : i <= stage())
                        ? 'bg-amber-400'
                        : 'bg-zinc-200 dark:bg-zinc-700'}"
                  ></div>
                  <div
                    class="w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0 z-10
                              border-2 transition-all
                              {done
                      ? 'bg-amber-400 border-amber-400 text-white shadow-md shadow-amber-200'
                      : current
                        ? 'bg-white dark:bg-zinc-900 border-amber-500 text-amber-600 dark:text-amber-400 shadow-lg ring-2 ring-amber-200 dark:ring-amber-800'
                        : 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-600 text-zinc-400'}"
                  >
                    {#if done}
                      <svg
                        class="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        stroke-width="3"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    {:else}
                      {i + 1}
                    {/if}
                  </div>
                  <div
                    class="flex-1 h-0.5 {i === 5
                      ? 'invisible'
                      : ($isRtl ? i <= stage() - 1 : i < stage())
                        ? 'bg-amber-400'
                        : 'bg-zinc-200 dark:bg-zinc-700'}"
                  ></div>
                </div>
                <span
                  class="mt-1.5 text-center leading-tight text-[10px]
                             {done
                    ? 'text-amber-600 dark:text-amber-400 font-semibold'
                    : current
                      ? 'text-zinc-800 dark:text-zinc-100 font-bold'
                      : 'text-zinc-400 dark:text-zinc-500'}"
                >
                  {$t('lev.taskModal.stage' + i)}
                </span>
              </li>
            {/each}
          </ol>
        </div>

        <!-- progress bar (status) -->
        {#if stage() >= 3}
          <div class="space-y-1.5">
            <div
              class="flex justify-between text-xs text-zinc-500 dark:text-zinc-400"
            >
              <span>{$t('lev.taskModal.progress')}</span>
              <span
                class="font-mono font-semibold text-zinc-700 dark:text-zinc-300"
                >{progress}%</span
              >
            </div>
            <div
              class="h-2 w-full rounded-full bg-zinc-200 dark:bg-zinc-700 overflow-hidden"
            >
              <div
                class="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500 transition-all duration-700"
                style="width: {progress}%"
              ></div>
            </div>
          </div>
        {/if}

        <!-- two-column info grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <!-- creator card -->
          <div
            class="rounded-xl border border-zinc-200 dark:border-zinc-700 p-4 space-y-2"
          >
            <p
              class="text-xs font-semibold uppercase tracking-wider text-zinc-400"
            >
              {$t('lev.taskModal.createdBy')}
            </p>
            {#if creator}
              <div class="flex items-center gap-3">
                <img
                  src={avatarUrl(creator)}
                  alt={$nameOf(creator)}
                  class="w-9 h-9 rounded-full object-cover border-2 border-amber-300"
                />
                <span
                  class="font-semibold text-zinc-800 dark:text-zinc-100 text-sm"
                >
                  {$nameOf(creator)}
                </span>
              </div>
            {:else if creatorId}
              <p class="text-sm text-zinc-500">#{creatorId}</p>
            {:else}
              <p class="text-sm text-zinc-400 italic">
                {$t('lev.taskModal.unknown')}
              </p>
            {/if}
          </div>

          <!-- assignee card -->
          <div
            class="rounded-xl border border-zinc-200 dark:border-zinc-700 p-4 space-y-2"
          >
            <p
              class="text-xs font-semibold uppercase tracking-wider text-zinc-400"
            >
              {$t('lev.taskModal.assignedTo')}
            </p>

            {#if assignee}
              <div class="flex items-center gap-3">
                <img
                  src={avatarUrl(assignee)}
                  alt={$nameOf(assignee)}
                  class="w-9 h-9 rounded-full object-cover border-2 border-blue-300"
                />
                <div>
                  <p
                    class="font-semibold text-zinc-800 dark:text-zinc-100 text-sm"
                  >
                    {$nameOf(assignee)}
                  </p>
                  <!-- acceptance chip -->
                  {#if act.myIshur}
                    <span
                      class="inline-flex items-center gap-1 text-[10px] text-emerald-600 font-medium"
                    >
                      <svg
                        class="w-3 h-3"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fill-rule="evenodd"
                          d="M16.707 5.293a1 1 0 00-1.414 0L8 12.586l-3.293-3.293a1 1 0 00-1.414 1.414l4 4a1 1 0 001.414 0l8-8a1 1 0 000-1.414z"
                          clip-rule="evenodd"
                        />
                      </svg>
                      {$t('lev.taskModal.accepted')}
                    </span>
                  {:else}
                    <span
                      class="inline-flex items-center gap-1 text-[10px] text-amber-500 font-medium"
                    >
                      <svg
                        class="w-3 h-3"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        stroke-width="2"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      {$t('lev.taskModal.awaitingAccept')}
                    </span>
                  {/if}
                </div>
              </div>
            {:else if hasRole && roles.length > 0}
              <div class="space-y-1.5">
                <p class="text-xs text-zinc-500 dark:text-zinc-400">
                  {$t('lev.taskModal.openForRoles')}
                </p>
                <div class="flex flex-wrap gap-1.5">
                  {#each roles as role}
                    <span
                      class="px-2 py-0.5 rounded-md bg-violet-100 text-violet-700 text-xs font-medium border border-violet-200"
                    >
                      {role}
                    </span>
                  {/each}
                </div>
              </div>
            {:else}
              <div
                class="flex items-center gap-2 text-sky-600 dark:text-sky-400"
              >
                <svg
                  class="w-5 h-5 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="1.5"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
                  />
                </svg>
                <span class="text-sm font-medium">
                  {$t('lev.taskModal.openUnassigned')}
                </span>
              </div>
            {/if}
          </div>
        </div>

        <!-- dates row -->
        {#if act.dateS || act.dateF}
          <div class="flex flex-wrap gap-4">
            {#if act.dateS}
              <div
                class="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300"
              >
                <svg
                  class="w-4 h-4 text-zinc-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                <span class="text-zinc-400">{$t('lev.taskModal.start')}</span>
                <span class="font-medium">{fmtDate(act.dateS)}</span>
              </div>
            {/if}
            {#if act.dateF}
              <div
                class="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300"
              >
                <svg
                  class="w-4 h-4 text-zinc-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span class="text-zinc-400">{$t('lev.taskModal.due')}</span>
                <span class="font-medium">{fmtDate(act.dateF)}</span>
              </div>
            {/if}
          </div>
        {/if}

        <!-- description -->
        {#if act.des}
          <div class="space-y-2">
            <p
              class="text-xs font-semibold uppercase tracking-wider text-zinc-400"
            >
              {$t('lev.taskModal.description')}
            </p>
            <div
              class="prose prose-sm dark:prose-invert max-w-none
                     rounded-xl bg-zinc-50 dark:bg-zinc-800/60
                     border border-zinc-200 dark:border-zinc-700 p-4
                     text-zinc-700 dark:text-zinc-300 leading-relaxed"
            >
              <!-- eslint-disable-next-line svelte/no-at-html-tags -->
              {@html act.des}
            </div>
          </div>
        {/if}

        <!-- approval summary row -->
        <div
          class="rounded-xl border border-zinc-200 dark:border-zinc-700 divide-y divide-zinc-200 dark:divide-zinc-700 overflow-hidden"
        >
          <!-- row: assignee approved -->
          <div class="flex items-center justify-between px-4 py-3">
            <span class="text-sm text-zinc-600 dark:text-zinc-300">
              {$t('lev.taskModal.assigneeAccepted')}
            </span>
            {#if act.myIshur}
              <span
                class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400 px-2.5 py-1 rounded-full"
              >
                <svg
                  class="w-3.5 h-3.5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fill-rule="evenodd"
                    d="M16.707 5.293a1 1 0 00-1.414 0L8 12.586l-3.293-3.293a1 1 0 00-1.414 1.414l4 4a1 1 0 001.414 0l8-8a1 1 0 000-1.414z"
                    clip-rule="evenodd"
                  />
                </svg>
                {$t('lev.taskModal.yes')}
              </span>
            {:else}
              <span
                class="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 rounded-full"
              >
                <svg
                  class="w-3.5 h-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                {$t('lev.taskModal.pending')}
              </span>
            {/if}
          </div>

          <!-- row: marked as done -->
          <div class="flex items-center justify-between px-4 py-3">
            <span class="text-sm text-zinc-600 dark:text-zinc-300">
              {$t('lev.taskModal.markedDone')}
            </span>
            {#if act.naasa}
              <span
                class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400 px-2.5 py-1 rounded-full"
              >
                <svg
                  class="w-3.5 h-3.5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fill-rule="evenodd"
                    d="M16.707 5.293a1 1 0 00-1.414 0L8 12.586l-3.293-3.293a1 1 0 00-1.414 1.414l4 4a1 1 0 001.414 0l8-8a1 1 0 000-1.414z"
                    clip-rule="evenodd"
                  />
                </svg>
                {$t('lev.taskModal.yes')}
              </span>
            {:else}
              <span
                class="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 rounded-full"
              >
                -
              </span>
            {/if}
          </div>

          <!-- row: creator validated -->
          <div class="flex items-center justify-between px-4 py-3">
            <span class="text-sm text-zinc-600 dark:text-zinc-300">
              {$t('lev.taskModal.creatorValidated')}
            </span>
            {#if act.valiIshur}
              <span
                class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400 px-2.5 py-1 rounded-full"
              >
                <svg
                  class="w-3.5 h-3.5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fill-rule="evenodd"
                    d="M16.707 5.293a1 1 0 00-1.414 0L8 12.586l-3.293-3.293a1 1 0 00-1.414 1.414l4 4a1 1 0 001.414 0l8-8a1 1 0 000-1.414z"
                    clip-rule="evenodd"
                  />
                </svg>
                {$t('lev.taskModal.yes')}
              </span>
            {:else if act.naasa}
              <span
                class="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-500 bg-amber-50 dark:bg-amber-900/30 dark:text-amber-400 px-2.5 py-1 rounded-full"
              >
                <svg
                  class="w-3.5 h-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                {$t('lev.taskModal.pending')}
              </span>
            {:else}
              <span
                class="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 rounded-full"
              >
                -
              </span>
            {/if}
          </div>
        </div>
      </div>
      <!-- end body -->
    </div>
  </div>
{/if}
