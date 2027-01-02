<script>
  import { provideRikmaCurrency } from '$lib/money/context.svelte';
  import { rikmaCurrency } from '$lib/money/resolve.js';
  import CurrencySymbol from '$lib/components/money/CurrencySymbol.svelte';
  import Money from '$lib/components/money/Money.svelte';
  import { t, locale } from '$lib/translations';
  import Header from '$lib/components/header/header.svelte';
  import { registerHref } from '$lib/nav/registerHref.js';
  import Translated from '$lib/components/ui/Translated.svelte';
  import TranslatedNote from '$lib/components/ui/TranslatedNote.svelte';
  import { pageTranslations } from '$lib/translation/pageTranslations.svelte';
  import { lang } from '$lib/stores/lang.js';
  import Spinner from '$lib/celim/Spinner.svelte';
  import { executeAction } from '$lib/client/actionClient';
  import { isTimed, kindChoices } from '$lib/resources/kinds';
  import { promptOpening } from '$lib/candidacy/openingPrompt';
  import RikmaSkin from '$lib/components/rikmaPublic/RikmaSkin.svelte';
  import { lookFrame, shownLook } from '$lib/rikmaLook/frame.svelte';
  import { primeVocab, vocabLabel } from '$lib/translation/vocab.svelte';
  import { isHiddenRow } from '$lib/translation/vocabHidden';

  let { data } = $props();
  primeVocab(() => data.vocab);
  provideRikmaCurrency(() => rikmaCurrency(data.projectData));

  let projectId = $derived(data.projectId);
  // Inside the look editor's preview the page shows what a guest sees.
  let isRegisteredUser = $derived(data.isRegisteredUser && !lookFrame.active);
  /** @type {import('$lib/rikmaLook/look').RikmaLook | null} */
  let look = $derived(shownLook(data.look ?? null));
  let project = $derived(data.projectData);
  let attrs = $derived(project?.attributes);

  /** @type {'rtl' | 'ltr'} */
  let dir = $derived($lang === 'he' ? 'rtl' : 'ltr');

  let logoSrc = $derived(
    attrs?.profilePic?.data
      ? attrs.profilePic.data.attributes.formats?.thumbnail?.url ||
          attrs.profilePic.data.attributes.url
      : null
  );

  let isMember = $derived(
    Boolean(
      !lookFrame.active &&
      data.uid &&
      (attrs?.user_1s?.data || []).some(
        (u) => String(u.id) === String(data.uid)
      )
    )
  );

  // Each name once: two rows can read the same in a language, and the list is keyed by it.
  let vallues = $derived([
    ...new Set((attrs?.vallues?.data || []).filter((v) => !isHiddenRow(v, 'valueName')).map((v) => vocabLabel(v, 'valueName', $lang)).filter(Boolean))
  ]);
  let restimeLabel = $derived($t(`pages.restime.${attrs?.restime ?? 'feh'}`));

  /**
   * sveltekit-i18n *flattens* a JSON array into `key.0`, `key.1`, … (the same
   * shape `onboard.tracks.provider.chips.0` and `pages.editBasic.days.${i}`
   * are already read with). `$t('…howSteps')` therefore resolves to nothing
   * and falls back to echoing the key — and `{#each}` over that string
   * iterated its *characters*, which threw `each_key_duplicate` ('p' at 0 and
   * 6 of "pages.projectJoin.howSteps") and killed hydration for the whole
   * page. Read the steps by index, stopping at the first missing one so
   * adding a step to the JSON needs no change here.
   */
  let howSteps = $derived.by(() => {
    const out = [];
    for (let i = 0; i < 12; i++) {
      const key = `pages.projectJoin.howSteps.${i}`;
      const step = $t(key);
      if (!step || step === key) break;
      out.push(step);
    }
    return out;
  });

  // What the rikma is already looking for. Loaded best-effort by the server
  // load — an empty board just hides the section, it never blocks the form.
  let openMissions = $derived(data.openMissions ?? []);
  let openResources = $derived(data.openResources ?? []);
  let hasBoard = $derived(openMissions.length > 0 || openResources.length > 0);
  let hasSupportPage = $derived(data.hasSupportPage === true);

  // The board is what members typed, shown in the reader's language when the
  // cache has it, with one line under the list that says it was translated.
  const tr = pageTranslations(() => data, () => $locale);
  let boardHit = $derived(
    tr.firstReal(
      ...[...openMissions, ...openResources].flatMap((o) => [
        o.attributes.name,
        o.attributes.descrip
      ])
    )
  );

  /** @param {any} sk */
  function skillName(sk) {
    return vocabLabel(sk, 'skillName', $lang);
  }

  /** @type {'mission' | 'resource'} */
  let kind = $state('mission');

  // Mission form
  let mName = $state('');
  let mDescrip = $state('');
  let mHours = $state('');
  let mPerhour = $state('');

  // Resource form
  let rName = $state('');
  let rDescrip = $state('');
  let rPrice = $state('');
  let rKindOf = $state('total');
  let rHm = $state('1');
  let rStart = $state('');
  let rEnd = $state('');
  let rRecurring = $state(false);

  let sending = $state(false);
  let sent = $state(false);
  let errorMsg = $state('');

  async function submit() {
    errorMsg = '';
    if (kind === 'mission' && !mName.trim()) return;
    if (kind === 'resource' && !rName.trim()) return;
    sending = true;
    try {
      const result =
        kind === 'mission'
          ? await executeAction('nominateSelfMission', {
              projectId,
              name: mName.trim(),
              descrip: mDescrip.trim() || undefined,
              noofhours: mHours !== '' ? Number(mHours) : undefined,
              perhour: mPerhour !== '' ? Number(mPerhour) : undefined
            })
          : await executeAction('nominateSelfResource', {
              projectId,
              name: rName.trim(),
              descrip: rDescrip.trim() || undefined,
              price: rPrice !== '' ? Number(rPrice) : undefined,
              hm: rHm !== '' ? Number(rHm) : undefined,
              kindOf: rKindOf,
              startDate: isTimed(rKindOf) && rStart ? new Date(rStart).toISOString() : undefined,
              endDate: isTimed(rKindOf) && rEnd ? new Date(rEnd).toISOString() : undefined,
              recurring: rRecurring
            });
      if (result.success) {
        sent = true;
        promptOpening(result, {
          name: kind === 'mission' ? mName.trim() : rName.trim(),
          projectName: attrs?.projectName ?? ''
        });
      } else {
        errorMsg = result.error?.message || $t('common.sendFailed');
      }
    } catch (e) {
      errorMsg = e?.message || $t('common.sendFailed');
    } finally {
      sending = false;
    }
  }

  let pageTitle = $derived(
    attrs?.projectName
      ? $t('common.joinPage.title', { name: attrs.projectName })
      : '1💗1'
  );
</script>

<svelte:head>
  <title>{pageTitle}</title>
  <meta
    name="description"
    content={$t('common.joinPage.description', {
      name: attrs?.projectName ?? ''
    })}
  />
</svelte:head>

{#if isRegisteredUser}
  <Header />
{/if}

<RikmaSkin {look}>
  {#if project}
    <div class="join-page min-h-screen text-white font-sans overflow-x-hidden">
      <div {dir} class="max-w-3xl mx-auto px-4 pb-24 pt-6 sm:pt-8">
        <!-- Top back navigation -->
        <div class="flex items-center justify-between mb-6">
          <a
            href="/project/{projectId}"
            class="btn-back inline-flex items-center gap-2 text-sm"
          >
            <svg
              class="w-4 h-4 {dir === 'rtl' ? '' : 'rotate-180'}"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
            <span>{$t('pages.projectJoin.backToProject')}</span>
          </a>
        </div>

        <!-- Hero -->
        <div class="text-center mb-8">
          {#if logoSrc}
            <img
              src={logoSrc}
              alt={attrs.projectName}
              class="w-20 h-20 rounded-full object-cover mx-auto mb-4 ring-2 ring-gold/70 shadow-[0_0_25px_rgba(255,215,0,0.25)]"
            />
          {/if}
          <p class="text-white/50 text-sm mb-1">{attrs.projectName}</p>
          <h1
            class="text-3xl sm:text-5xl font-black mb-4 bg-clip-text text-transparent bg-gradient-to-l from-gold via-white to-barbi leading-tight"
          >
            {$t('pages.projectJoin.title')}
          </h1>
          <p class="text-white/75 max-w-xl mx-auto">
            {$t('pages.projectJoin.sub')}
          </p>
          {#if hasSupportPage}
            <p class="mt-3">
              <a
                href="/project/{projectId}/support"
                class="inline-block px-5 py-2 rounded-full border border-gold/50 text-gold text-sm font-semibold hover:bg-gold/10 transition-colors"
              >
                {$t('pages.projectJoin.supportInstead')}
              </a>
            </p>
          {/if}
        </div>

        <!-- Values as context -->
        {#if vallues.length > 0}
          <div class="text-center mb-8">
            <p class="text-xs uppercase tracking-widest text-white/40 mb-2">
              {$t('pages.projectJoin.valuesTitle')}
            </p>
            <div class="flex flex-wrap justify-center gap-2">
              {#each vallues as v (v)}
                <span class="chip chip-gold">{v}</span>
              {/each}
            </div>
          </div>
        {/if}

        {#if sent}
          <!-- Success -->
          <div class="glass rounded-3xl p-8 text-center">
            <h2 class="text-2xl font-bold text-gold mb-2">
              {$t('pages.projectJoin.sentTitle')}
            </h2>
            <p class="text-white/70 mb-6 max-w-lg mx-auto">
              {$t('pages.projectJoin.sentBody').replace(
                '{restime}',
                restimeLabel
              )}
            </p>
            <div class="flex flex-wrap justify-center gap-3">
              <a href="/lev" class="btn-primary"
                >{$t('pages.projectJoin.toLev')}</a
              >
              <a href="/project/{projectId}" class="btn-ghost"
                >{$t('pages.projectJoin.backToProject')}</a
              >
            </div>
          </div>
        {:else}
          {#if isMember}
            <!-- A member is already inside; the board below is still the useful
               part of this page for them, so the card sits above it instead of
               replacing everything. -->
            <div class="glass rounded-3xl p-6 sm:p-8 mb-6 text-center">
              <h2 class="text-2xl font-bold text-gold mb-2">
                {$t('pages.projectJoin.memberTitle')}
              </h2>
              <p class="text-white/70 mb-6">
                {$t('pages.projectJoin.memberBody')}
              </p>
              <a href="/moach/{projectId}" class="btn-primary"
                >{$t('pages.projectJoin.toMoach')}</a
              >
            </div>
          {/if}

          <!-- What the rikma is already looking for: take an open mission /
             resource instead of only inventing an offer of your own. -->
          {#if hasBoard}
            <div class="glass rounded-3xl p-6 sm:p-8 mb-6">
              <h2 class="text-xl font-bold text-gold mb-1">
                {$t('pages.projectJoin.boardTitle')}
              </h2>
              <p class="text-white/60 text-sm mb-5">
                {$t('pages.projectJoin.boardSub')}
              </p>

              {#if openMissions.length > 0}
                <p class="text-xs uppercase tracking-widest text-white/40 mb-2">
                  {$t('pages.projectJoin.boardMissions')}
                </p>
                <div class="grid gap-2 sm:grid-cols-2 mb-5">
                  {#each openMissions as om (om.id)}
                    <a href="/availableMission/{om.id}" class="open-item">
                      <span class="open-name"
                        ><Translated
                          text={om.attributes.name}
                          hit={tr.hitFor(om.attributes.name)}
                          showNote={false}
                        /></span
                      >
                      {#if om.attributes.descrip}
                        <span class="open-desc"
                          ><Translated
                            text={om.attributes.descrip}
                            hit={tr.hitFor(om.attributes.descrip)}
                            showNote={false}
                          /></span
                        >
                      {/if}
                      <span class="open-meta">
                        {#if om.seats > 1}
                          <span class="chip"
                            >{$t('discover.missions_seats', {
                              count: om.seats
                            })}</span
                          >
                        {/if}
                        {#if om.attributes.noofhours}
                          <span class="chip"
                            >{om.attributes.noofhours}
                            {$t('pages.projectJoin.hoursUnit')}</span
                          >
                        {/if}
                        {#each (om.attributes.skills?.data || []).slice(0, 3) as sk (sk.id)}
                          <span class="chip">{skillName(sk)}</span>
                        {/each}
                      </span>
                    </a>
                  {/each}
                </div>
              {/if}

              {#if openResources.length > 0}
                <p class="text-xs uppercase tracking-widest text-white/40 mb-2">
                  {$t('pages.projectJoin.boardResources')}
                </p>
                <div class="grid gap-2 sm:grid-cols-2">
                  {#each openResources as omr (omr.id)}
                    <a href="/availiableResorce/{omr.id}" class="open-item">
                      <span class="open-name"
                        ><Translated
                          text={omr.attributes.name}
                          hit={tr.hitFor(omr.attributes.name)}
                          showNote={false}
                        /></span
                      >
                      {#if omr.attributes.descrip}
                        <span class="open-desc"
                          ><Translated
                            text={omr.attributes.descrip}
                            hit={tr.hitFor(omr.attributes.descrip)}
                            showNote={false}
                          /></span
                        >
                      {/if}
                      <span class="open-meta">
                        {#if omr.attributes.price}
                          <span class="chip">
                            <Money
                              amount={omr.attributes.price}
                              entry={omr.attributes}
                            />
                            {#if omr.attributes.kindOf}
                              · {$t(
                                `pages.projectJoin.kinds.${omr.attributes.kindOf}`
                              )}
                            {/if}
                          </span>
                        {/if}
                        {#if omr.attributes.recurring}
                          <span class="chip"
                            >{$t('pages.projectJoin.rRecurring')}</span
                          >
                        {/if}
                      </span>
                    </a>
                  {/each}
                </div>
              {/if}

              <TranslatedNote hit={boardHit} class="mt-3" />
              <p class="text-white/50 text-sm mt-5">
                {isMember
                  ? $t('pages.projectJoin.boardOrOwnMember')
                  : $t('pages.projectJoin.boardOrOwn')}
              </p>
            </div>
          {/if}

          {#if isMember}
            <!-- A member does not self-nominate — creating a mission/resource is
               a moach action. The same two choices, pointed at the create page
               with the matching form already open (?action=…). -->
            <div class="glass rounded-3xl p-6 sm:p-8 mb-6">
              <h2 class="text-xl font-bold text-gold mb-1">
                {$t('pages.projectJoin.memberCreateTitle')}
              </h2>
              <p class="text-white/60 text-sm mb-5">
                {$t('pages.projectJoin.memberCreateBody')}
              </p>
              <div class="flex flex-col sm:flex-row gap-3">
                <a
                  href="/moach/{projectId}/create?action=createmission"
                  class="kind-tab kind-link kind-active"
                >
                  {$t('pages.projectJoin.memberCreateMission')}
                </a>
                <a
                  href="/moach/{projectId}/create?action=createresource"
                  class="kind-tab kind-link"
                >
                  {$t('pages.projectJoin.memberCreateResource')}
                </a>
              </div>
            </div>
          {:else}
            <!-- The offer form -->
            <div class="glass rounded-3xl p-6 sm:p-8 mb-6">
              <!-- kind switch -->
              <div class="flex gap-2 mb-6" role="tablist">
                <button
                  role="tab"
                  aria-selected={kind === 'mission'}
                  class="kind-tab"
                  class:kind-active={kind === 'mission'}
                  onclick={() => (kind = 'mission')}
                >
                  {$t('pages.projectJoin.kindMission')}
                </button>
                <button
                  role="tab"
                  aria-selected={kind === 'resource'}
                  class="kind-tab"
                  class:kind-active={kind === 'resource'}
                  onclick={() => (kind = 'resource')}
                >
                  {$t('pages.projectJoin.kindResource')}
                </button>
              </div>

              {#if kind === 'mission'}
                <label class="field">
                  <span>{$t('pages.projectJoin.mName')}</span>
                  <input
                    type="text"
                    bind:value={mName}
                    maxlength="120"
                    disabled={!isRegisteredUser}
                  />
                </label>
                <label class="field">
                  <span>{$t('pages.projectJoin.mDescrip')}</span>
                  <textarea
                    rows="4"
                    bind:value={mDescrip}
                    disabled={!isRegisteredUser}></textarea>
                </label>
                <div class="grid grid-cols-2 gap-4">
                  <label class="field">
                    <span>{$t('pages.projectJoin.mHours')}</span>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      bind:value={mHours}
                      disabled={!isRegisteredUser}
                    />
                  </label>
                  <label class="field">
                    <span
                      >{$t('pages.projectJoin.mPerhour')} (<CurrencySymbol
                      />)</span
                    >
                    <input
                      type="number"
                      min="0"
                      step="1"
                      bind:value={mPerhour}
                      disabled={!isRegisteredUser}
                    />
                  </label>
                </div>
                <p class="text-xs text-white/50 leading-relaxed mt-1">
                  {$t('pages.projectJoin.perhourHint')}
                </p>
              {:else}
                <label class="field">
                  <span>{$t('pages.projectJoin.rName')}</span>
                  <input
                    type="text"
                    bind:value={rName}
                    maxlength="120"
                    disabled={!isRegisteredUser}
                  />
                </label>
                <label class="field">
                  <span>{$t('pages.projectJoin.rDescrip')}</span>
                  <textarea
                    rows="4"
                    bind:value={rDescrip}
                    disabled={!isRegisteredUser}></textarea>
                </label>
                <div class="grid grid-cols-3 gap-4">
                  <label class="field">
                    <span
                      >{$t('pages.projectJoin.rPrice')} (<CurrencySymbol
                      />)</span
                    >
                    <input
                      type="number"
                      min="0"
                      step="1"
                      bind:value={rPrice}
                      disabled={!isRegisteredUser}
                    />
                  </label>
                  <label class="field">
                    <span>{$t('pages.projectJoin.rKindOf')}</span>
                    <select bind:value={rKindOf} disabled={!isRegisteredUser}>
                      {#each kindChoices() as k (k)}
                        <option value={k}
                          >{$t(`pages.projectJoin.kinds.${k}`)}</option
                        >
                      {/each}
                    </select>
                  </label>
                  <label class="field">
                    <span>{$t('pages.projectJoin.rHm')}</span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      bind:value={rHm}
                      disabled={!isRegisteredUser}
                    />
                  </label>
                  {#if isTimed(rKindOf)}
                    <label class="field">
                      <span>{$t('common.startDate')}</span>
                      <input type="date" bind:value={rStart} disabled={!isRegisteredUser} />
                    </label>
                    <label class="field">
                      <span>{$t('common.finishDate')}</span>
                      <input type="date" min={rStart || undefined} bind:value={rEnd} disabled={!isRegisteredUser} />
                    </label>
                  {/if}
                </div>
                <label
                  class="flex items-center gap-2 mt-3 text-sm text-white/70"
                >
                  <input
                    type="checkbox"
                    bind:checked={rRecurring}
                    disabled={!isRegisteredUser}
                  />
                  {$t('pages.projectJoin.rRecurring')}
                </label>
              {/if}

              {#if errorMsg}
                <p class="text-red-300 text-sm mt-4">{errorMsg}</p>
              {/if}

              {#if isRegisteredUser}
                <button
                  class="btn-primary w-full mt-6 disabled:opacity-50"
                  disabled={sending ||
                    (kind === 'mission' ? !mName.trim() : !rName.trim())}
                  onclick={submit}
                >
                  {sending
                    ? $t('pages.projectJoin.sending')
                    : $t('pages.projectJoin.send')}
                </button>
              {:else}
                <div class="mt-6 text-center border-t border-white/10 pt-6">
                  <h3 class="font-bold text-gold mb-1">
                    {$t('pages.projectJoin.guestTitle')}
                  </h3>
                  <p class="text-white/60 text-sm mb-4 max-w-md mx-auto">
                    {$t('pages.projectJoin.guestBody')}
                  </p>
                  <!-- Both come back to this page: the offer is why they came. -->
                  <div class="flex flex-wrap justify-center gap-3">
                    <a
                      href={registerHref($locale, `/project/${projectId}/join`)}
                      class="btn-primary"
                      >{$t('pages.availMission.registratio')}</a
                    >
                    <a
                      href="/login?from={encodeURIComponent(
                        `/project/${projectId}/join`
                      )}"
                      class="btn-ghost">{$t('pages.availMission.logi')}</a
                    >
                  </div>
                </div>
              {/if}
            </div>

            <!-- How it works -->
            <div class="glass rounded-2xl p-6 mb-6">
              <h3 class="font-bold text-white/80 mb-3">
                {$t('pages.projectJoin.how')}
              </h3>
              <ol class="space-y-2 text-sm text-white/60 list-decimal ps-5">
                {#each howSteps as step, i (i)}
                  <li>{step.replace('{restime}', restimeLabel)}</li>
                {/each}
              </ol>
            </div>
          {/if}

          <div class="mt-8 flex flex-wrap items-center justify-center gap-4">
            <a href="/project/{projectId}" class="btn-ghost">
              {$t('pages.projectJoin.backToProject')}
            </a>
            {#if hasSupportPage}
              <a
                href="/project/{projectId}/support"
                class="text-gold text-sm underline hover:text-white"
              >
                {$t('pages.projectJoin.supportInstead')}
              </a>
            {/if}
          </div>
        {/if}
      </div>
    </div>
  {:else}
    <div class="join-page h-screen w-[calc(100vw-var(--nav-w))] flex items-center justify-center">
      <Spinner size="lg" />
    </div>
  {/if}
</RikmaSkin>

<style>
  .join-page {
    background:
      radial-gradient(
        1000px 400px at 85% -5%,
        rgb(var(--pp-barbi) / 0.09),
        transparent 60%
      ),
      radial-gradient(
        900px 500px at 5% 15%,
        rgb(var(--pp-gold) / 0.07),
        transparent 55%
      ),
      linear-gradient(
        160deg,
        var(--pp-bg1) 0%,
        var(--pp-bg2) 45%,
        var(--pp-bg3) 100%
      );
  }

  .glass {
    background: rgba(255, 255, 255, 0.04);
    backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow: 0 4px 30px rgba(0, 0, 0, 0.15);
  }

  .text-gold {
    color: rgb(var(--pp-gold));
  }
  .ring-gold\/70 {
    --tw-ring-color: rgb(var(--pp-gold) / 0.7);
  }

  .chip {
    display: inline-flex;
    align-items: center;
    padding: 0.3rem 0.75rem;
    border-radius: 9999px;
    font-size: 0.82rem;
    background: rgba(255, 255, 255, 0.07);
    border: 1px solid rgba(255, 255, 255, 0.12);
  }
  .open-item {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    padding: 0.85rem 1rem;
    border-radius: 1rem;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.1);
    transition:
      border-color 0.2s,
      background 0.2s,
      transform 0.2s;
  }
  .open-item:hover {
    border-color: rgb(var(--pp-gold) / 0.5);
    background: rgb(var(--pp-gold) / 0.06);
    transform: translateY(-2px);
  }
  .open-name {
    font-weight: 700;
    color: #fff;
  }
  .open-desc {
    font-size: 0.82rem;
    color: rgba(255, 255, 255, 0.6);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .open-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .open-meta .chip {
    font-size: 0.72rem;
    padding: 0.15rem 0.55rem;
  }

  .chip-gold {
    background: rgb(var(--pp-gold) / 0.12);
    border-color: rgb(var(--pp-gold) / 0.35);
    color: rgb(var(--pp-gold-soft));
  }

  .btn-primary {
    display: inline-block;
    padding: 0.8rem 2rem;
    border-radius: 9999px;
    font-weight: 700;
    color: rgb(var(--pp-on-gold));
    text-align: center;
    background: linear-gradient(
      120deg,
      rgb(var(--pp-gold)),
      rgb(var(--pp-gold-2)) 55%,
      rgb(var(--pp-gold-3))
    );
    box-shadow: 0 4px 20px rgb(var(--pp-gold) / 0.35);
    transition:
      transform 0.2s,
      box-shadow 0.2s;
    border: none;
    cursor: pointer;
  }
  .btn-primary:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 6px 26px rgb(var(--pp-gold) / 0.5);
  }

  .btn-back {
    padding: 0.45rem 1rem;
    border-radius: 9999px;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.85);
    border: 1px solid rgba(255, 255, 255, 0.18);
    background: rgba(255, 255, 255, 0.06);
    backdrop-filter: blur(8px);
    transition:
      border-color 0.2s,
      background 0.2s,
      color 0.2s;
    text-decoration: none;
  }
  .btn-back:hover {
    border-color: rgb(var(--pp-gold) / 0.7);
    background: rgb(var(--pp-gold) / 0.12);
    color: rgb(var(--pp-gold-soft));
  }

  .btn-ghost {
    display: inline-block;
    padding: 0.8rem 1.6rem;
    border-radius: 9999px;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.85);
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(255, 255, 255, 0.05);
    transition:
      border-color 0.2s,
      background 0.2s;
  }
  .btn-ghost:hover {
    border-color: rgb(var(--pp-gold));
    background: rgb(var(--pp-gold) / 0.08);
  }

  .kind-tab {
    flex: 1;
    padding: 0.7rem 1rem;
    border-radius: 1rem;
    font-weight: 700;
    color: rgba(255, 255, 255, 0.6);
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.1);
    transition: all 0.2s;
    cursor: pointer;
  }
  /* The member's two create choices are links, not tabs — same shape, but they
     navigate to the moach create form instead of switching a local mode. */
  .kind-link {
    text-align: center;
    text-decoration: none;
  }
  .kind-active {
    color: rgb(var(--pp-on-gold));
    background: linear-gradient(
      120deg,
      rgb(var(--pp-gold)),
      rgb(var(--pp-gold-2))
    );
    border-color: transparent;
    box-shadow: 0 4px 16px rgb(var(--pp-gold) / 0.3);
  }

  .field {
    display: block;
    margin-bottom: 0.9rem;
  }
  .field span {
    display: block;
    font-size: 0.85rem;
    color: rgba(255, 255, 255, 0.65);
    margin-bottom: 0.3rem;
  }
  .field input,
  .field textarea,
  .field select {
    width: 100%;
    padding: 0.65rem 0.9rem;
    border-radius: 0.75rem;
    background: rgba(0, 0, 0, 0.35);
    border: 1px solid rgba(255, 255, 255, 0.15);
    color: #fff;
    outline: none;
    transition: border-color 0.2s;
  }
  .field input:focus,
  .field textarea:focus,
  .field select:focus {
    border-color: rgb(var(--pp-gold) / 0.6);
  }
  .field input:disabled,
  .field textarea:disabled,
  .field select:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
</style>
