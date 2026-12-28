<script>
  import { reportablePage } from '$lib/report/targets';
  import ValueNotice from '$lib/components/valueNotice/ValueNotice.svelte';
  import Money from '$lib/components/money/Money.svelte';
  import { provideRikmaCurrency } from '$lib/money/context.svelte';
  import { rikmaCurrency } from '$lib/money/resolve.js';
  import { nameOf } from '$lib/translation/memberName';
  import { toast } from 'svelte-sonner';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
  import SucssesConf from '$lib/celim/sucssesConf.svelte';
  import DiscoveryNav from '$lib/components/discovery/DiscoveryNav.svelte';
  import Tile from '$lib/celim/tile.svelte';
  import Share from '$lib/components/share/ShareLink.svelte';
  import SharePrompt from '$lib/components/share/SharePrompt.svelte';
  import { registerHref } from '$lib/nav/registerHref.js';
  import { page } from '$app/state';
  import { lang } from '$lib/stores/lang.js';
  import { t, locale } from '$lib/translations';
  import Spinner from '$lib/celim/Spinner.svelte';
  import { goto, replaceState } from '$app/navigation';
  import { executeAction } from '$lib/client/actionClient';
  import { promptOpening } from '$lib/candidacy/openingPrompt';
  import NegoM from '$lib/components/prPr/negoM.svelte';
  import RiskPart from '$lib/components/money/RiskPart.svelte';
  import EquityPreview from '$lib/components/equity/EquityPreview.svelte';
  import MissionStipendOffer from '$lib/components/stipend/MissionStipendOffer.svelte';
  import { DialogOverlay, DialogContent } from 'svelte-accessible-dialog';
  import { fly } from 'svelte/transition';
  import { computeHeadcount } from '$lib/missions/headcount';
  import RoleRulesTerms from '$lib/components/mission/RoleRulesTerms.svelte';
  import { primeVocab, vocabLabel } from '$lib/translation/vocab.svelte';

  //TODO: get asked from server then show you alr .., find a way to get title
  let error1 = null;
  /**
   * @typedef {Object} Props
   * @property {boolean} [alr]
   * @property {any} [data]
   */

  /** @type {Props} */
  let { alr = $bindable(false), data } = $props();
  primeVocab(() => data.vocab);
  provideRikmaCurrency(() => data.alld?.attributes?.project?.data ? rikmaCurrency(data.alld.attributes.project.data) : data.alld?.attributes?.ratson?.data?.attributes?.entryCurrency);

  let success = $state(false);
  function project(x) {
    goto('/project/' + x);
  }

  /**
   * A mission staffed in shifts asks the candidate what they commit to per
   * cycle — "only 2 a week", "up to 7" (PLAN_SHIFTS §3.8). It is a term of the
   * request, like hours and rate: agreed on acceptance, changed only by vote.
   */
  let commitMin = $state(/** @type {number|null} */ (null));
  let commitMax = $state(/** @type {number|null} */ (null));
  const isShiftMission = $derived(data.alld?.attributes?.isshift === true);
  /** The role rules shown with the terms — applying agrees to them (PLAN_SHOP_OPERATIONS §2.3). */
  const acceptedRuleIds = $derived((data.roleRules ?? []).map((r) => r.stepId));

  /**
   * My candidacy still on the table for this opening (the server read it). A
   * candidate who is not in the rikma yet cannot open its vote page, so this
   * page is where they see it and take it back (`withdrawCandidacy` — archived,
   * never deleted; the rikma's members are told).
   */
  let myAskId = $state(/** @type {string | null} */ (null));
  $effect.pre(() => {
    myAskId = data.myAskId ?? null;
  });
  let confirmingWithdraw = $state(false);
  let withdrawing = $state(false);
  let withdrawnNote = $state(false);

  async function withdrawMine() {
    const pid = data.alld?.attributes?.project?.data?.id;
    if (withdrawing || !myAskId || !pid) return;
    withdrawing = true;
    try {
      const result = await executeAction('withdrawCandidacy', {
        side: 'ask',
        id: String(myAskId),
        projectId: String(pid)
      });
      if (!result.success) {
        toast.error(result.error?.message ?? $t('pages.availMission.myCandidacy.failed'));
        return;
      }
      myAskId = null;
      alr = false;
      success = false;
      withdrawnNote = true;
      toast.success($t('pages.availMission.myCandidacy.withdrawn'));
    } catch (error) {
      console.error('[availableMission] withdraw failed:', error);
      toast.error($t('pages.availMission.myCandidacy.failed'));
    } finally {
      withdrawing = false;
      confirmingWithdraw = false;
    }
  }

  async function ask() {
    alr = true;
    const inD = data.alld;
    const isConcierge = inD?.attributes?.source === 'concierge' || !inD?.attributes?.project?.data;

    if (isConcierge) {
      // Concierge open mission — no project. Apply as volunteer via ratsonProposal.
      try {
        const result = await executeAction('applyToMission', {
          openMissionId: String(data.mId)
          // projectId intentionally omitted — server detects concierge path
        });
        if (!result.success) {
          toast.error(result.error?.message ?? $t('pages.availMission.sendRequestError'));
          alr = false;
          return;
        }
        success = true;
        setTimeout(() => { success = false; }, 15000);
        toast.success($t('lev.cards.wishApplied') || $t('pages.availMission.fnnn'));
      } catch (error) {
        console.error(error);
        toast.error($t('pages.availMission.genericError'));
        alr = false;
      }
      return;
    }

    if (!inD?.attributes?.project?.data) {
      toast.error($t('pages.availMission.projectLoadError'));
      alr = false;
      return;
    }

    try {
      const result = await executeAction('applyToMission', {
        openMissionId: String(data.mId),
        projectId: String(inD.attributes.project.data.id),
        ...(isShiftMission
          ? { shiftsMin: commitMin ?? undefined, shiftsMax: commitMax ?? undefined }
          : {}),
        ...(acceptedRuleIds.length ? { acceptedRuleIds } : {})
      });

      if (!result.success) {
        toast.error(result.error?.message ?? $t('pages.availMission.sendRequestError'));
        alr = false;
        return;
      }

      if (result.data?.askId) myAskId = String(result.data.askId);
      promptOpening(result, {
        name: inD.attributes.name ?? '',
        projectName: inD.attributes.project.data.attributes?.projectName ?? ''
      });
      withdrawnNote = false;
      success = true;
      setTimeout(() => { success = false; }, 15000);
      toast.success(`${$t('pages.availMission.fnnn')}`);
    } catch (error) {
      console.error(error);
      toast.error($t('pages.availMission.genericError'));
      alr = false;
    }
  }

  // Propose custom terms (Path B/D). The server checks membership and routes:
  // a rikma member → Path D (project round); a non-member → Path B (candidate round).
  let negoOpen = $state(false);
  let negoLoading = $state(false);
  const closeNego = () => {
    negoOpen = false;
    negoLoading = false;
  };
  async function negoSubmit({ newValues, originalValues }) {
    const inD = data.alld;
    if (!inD?.attributes?.project?.data) {
      // Concierge missions don't support nego yet
      toast.error($t('pages.availMission.negoUnavailable'));
      negoLoading = false;
      return;
    }
    try {
      const result = await executeAction('proposeOnOpenMission', {
        openMissionId: String(data.mId),
        projectId: String(inD.attributes.project.data.id),
        newValues,
        originalValues,
        ...(acceptedRuleIds.length ? { acceptedRuleIds } : {})
      });
      if (!result.success) {
        toast.error(result.error?.message ?? $t('pages.availMission.sendOfferError'));
        negoLoading = false;
        return;
      }
      closeNego();
      alr = true;
      if (result.data?.askId) myAskId = String(result.data.askId);
      promptOpening(result, {
        name: inD.attributes.name ?? '',
        projectName: inD.attributes.project.data.attributes?.projectName ?? ''
      });
      withdrawnNote = false;
      success = true;
      setTimeout(() => { success = false; }, 15000);
      toast.success(`${$t('pages.availMission.fnnn')}`);
    } catch (error) {
      console.error(error);
      toast.error($t('pages.availMission.genericError'));
      negoLoading = false;
    }
  }

  let hovered = $state(false);

  function hover(a) {}
  console.log(data);

  // Straight to the agreement, carrying this mission: after the email
  // confirmation the new member lands back here to apply (C2.2, C4.2), not on
  // the home page they would have to find this mission from again.
  function reg() {
    goto(registerHref($locale, `/availableMission/${data.mId}`));
  }
  function login() {
    goto(`/login?from=availableMission/${data.mId}`);
  }

  // Back from the signup this page sent them to (`?joined=1`, signupFrom.js):
  // say the account is ready and put the application in front of them,
  // focused. It is still their click — nothing is sent by itself (C4.2).
  let justJoined = $state(false);
  /** @type {HTMLButtonElement | undefined} */
  let applyBtn = $state();
  $effect(() => {
    if (page.url.searchParams.get('joined') !== '1') return;
    justJoined = true;
    const clean = new URL(page.url.href);
    clean.searchParams.delete('joined');
    const href = clean.pathname + clean.search + clean.hash;
    try {
      replaceState(href, page.state);
    } catch {
      // The router may not be ready on the very first effect after hydration.
      setTimeout(() => replaceState(href, page.state), 0);
    }
  });
  $effect(() => {
    if (!justJoined || !applyBtn) return;
    applyBtn.scrollIntoView({ block: 'center' });
    applyBtn.focus({ preventScroll: true });
  });
  let wid = $state();
  import Head from '$lib/components/seo/Head.svelte';
  import RichText from '$lib/celim/ui/richText.svelte';
  import Translated from '$lib/components/ui/Translated.svelte';
  import TranslatedNote from '$lib/components/ui/TranslatedNote.svelte';
  import { plainForTranslation } from '$lib/translation/richText.js';
  import { pageTranslations } from '$lib/translation/pageTranslations.svelte';
  import { askedLang, canonicalFor, ogImageFor, oneLine } from '$lib/seo/shareMeta.js';

  let title ='This is Svead a Svelte Head Component';
  // The mission's own share card (/api/og/mission/<id>.png, C5.1) — name,
  // hours and worth — instead of the 2021 logo every page used to share. The
  // version token changes with the terms, so a chat app's cached preview of
  // "20 hours" does not outlive a counter-offer that made it 30.
  let image = $derived(
    ogImageFor(
      'mission',
      data.mId,
      askedLang(page.url),
      [data.alld?.attributes?.noofhours, data.alld?.attributes?.perhour, String(data.alld?.attributes?.name ?? '').length].join('-')
    )
  );
  // The description is tiptap HTML; a share card and a search snippet take one
  // plain line (PLAN_CONVERSION_FUNNEL C5.3 — it used to ship `&lt;p>`). The
  // address is the public canonical one, never `page.url`, which would put
  // localhost or a preview host into somebody's WhatsApp.
  let description = $derived.by(() => {
    const line = oneLine(data.alld?.attributes?.descrip);
    return line && !/^(undefined|null)$/i.test(line) ? line : $t('pages.availMission.om');
  });
  let url = $derived(canonicalFor(page.url.pathname, askedLang(page.url)));

  // C5.4 — a mission travels by WhatsApp, and the generic share menu sent only
  // the title and a link. This message is already written: what the mission
  // is, where, how many hours and what they are worth as a share, and that an
  // offer binds nobody until it is signed. The link is in the sharer's own
  // language, the one the message is written in.
  let shareUrl = $derived(canonicalFor(`/availableMission/${data.mId}`, $locale));
  let shareMessage = $derived.by(() => {
    const at = data.alld?.attributes;
    if (!at?.name) return '';
    const hours = Number(at.noofhours) || 0;
    const worth = hours * (Number(at.perhour) || 0);
    const cur = at.project?.data ? rikmaCurrency(at.project.data) : at.ratson?.data?.attributes?.entryCurrency;
    let value = '';
    if (worth > 0) {
      try {
        value = new Intl.NumberFormat($locale || 'he', { style: 'currency', currency: cur || 'ILS', maximumFractionDigits: 0 }).format(worth);
      } catch {
        value = new Intl.NumberFormat($locale || 'he', { maximumFractionDigits: 0 }).format(worth);
      }
    }
    const terms =
      (hours > 0 ? $t('pages.availMission.shareHours', { count: hours }) : '') +
      (value ? $t('pages.availMission.shareWorth', { value }) : '');
    const rikma = at.project?.data?.attributes?.projectName;
    return rikma
      ? $t('pages.availMission.shareMsg', { name: at.name, rikma, terms, url: shareUrl })
      : $t('pages.availMission.shareMsgPlain', { name: at.name, terms, url: shareUrl });
  });
  let sharePromptHidden = $state(false);

  // Source identity: rikma (project) / demand pool (maagad) / wish (concierge).
  let maagadInfo = $derived(data.alld?.maagadInfo ?? null);
  let isMaagadSrc = $derived(
    !!maagadInfo || data.alld?.attributes?.source === 'maagad'
  );
  /**
   * A mission can be for several people (PLAN_SHIFTS §2). The candidate
   * deciding whether to apply should see that it is still open, and how many
   * places are left, rather than a page that reads as a single slot.
   */
  let staffing = $derived(computeHeadcount(data.alld?.attributes));
  let ratsonId = $derived(data.alld?.attributes?.ratson?.data?.id ?? null);
  let ratsonName = $derived(
    data.alld?.attributes?.ratson?.data?.attributes?.name ?? ''
  );
  let sourceName = $derived(
    data.alld?.attributes?.project?.data?.attributes?.projectName ??
      (isMaagadSrc
        ? maagadInfo?.name
          ? $t('lev.feed.maagadNamed', { name: maagadInfo.name })
          : $t('lev.feed.maagad')
        : ratsonName
          ? $t('lev.feed.conciergeNamed', { name: ratsonName })
          : $t('lev.feed.concierge'))
  );
  // ── UGC translation (PLAN_UGC_TRANSLATION §4, §7) ────────────────────────
  //
  // `data.translations` is the loader's single batched cache read. A miss is
  // simply absent and the page renders the author's own words, which is what
  // it did before the feature existed. Resolving a row, and warming for an
  // `always` reader, is `pageTranslations`' job.
  const tr = pageTranslations(() => data, () => $lang);
  const hitFor = tr.hitFor;

  // The two rich-text fields are hashed as their *flattened* text, by the same
  // helper the loader used — the two strings have to be identical or the page
  // would render source for a translation sitting in its own payload.
  const descripPlain = $derived(plainForTranslation(data.alld?.attributes?.descrip));
  const hearotPlain = $derived(
    plainForTranslation(data.alld?.attributes?.hearotMeyuchadot)
  );
  const descripHit = $derived(hitFor(descripPlain));
  const hearotHit = $derived(hitFor(hearotPlain));

  // The provenance line under the description speaks for the page's heading
  // too — the mission's name and its rikma's name are shown with no note of
  // their own, and a translated name above an untranslated description must
  // still say it was translated (§9.1).
  const headHit = $derived(
    tr.firstReal(
      descripPlain,
      data.alld?.attributes?.name,
      data.alld?.attributes?.project?.data?.attributes?.projectName
    )
  );

  // Whether to show the flat translation in place of the formatted original.
  // `showOriginals` (one flag for the whole site) and `off` both send the
  // reader back to the tiptap HTML, untouched — the original is never lost,
  // only the *translated* view is flat.
  //
  // It is a *real* translation that is asked about, and that matters most
  // here: an identity row's text is the source, so without the distinction a
  // Hebrew reader on Hebrew content would have their formatted description
  // silently replaced by the same words as flat text — losing the author's
  // layout to translate nothing.
  const showDescripTranslation = $derived(tr.showsTranslation(descripPlain));
  const showHearotTranslation = $derived(tr.showsTranslation(hearotPlain));

  //TODO: header nav menu
</script>

{#await data.alld}
  <div
    class="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex align-middle content-center justify-center"
  >
    <Spinner size="lg" />
  </div>
{:then a}
  <Head
    title={data?.alld?.titleKey ? $t(data.alld.titleKey, data.alld.titleParams) : $t('pages.availMission.headi')}
    {description}
    {image}
    {url}
  />
  <SucssesConf {success} />

  <!-- `data` is never null — the load always returns an object. The condition
       that matters is whether the mission itself came back: when it did not
       (dead session, mission gone, downstream error) every `data.alld.attributes.…`
       below would throw during SSR, which is exactly the unexplained 500 a
       returning member used to get. -->
  {#if data?.alld != null}
    {#if data?.alld?.attributes?.archived !== true}
      <div
        {...reportablePage('openMission', data.mId, data.alld.attributes?.name)}
        bind:clientWidth={wid}
        style="overflow-y:auto"
        class=" d mb-4 sm:pt-4 w-full lg:w-1/2 mx-auto"
      >
        <!-- Discovery cross-links: back to the big picture (directories + map) -->
        <div class="mb-3 flex justify-center">
          <DiscoveryNav current="missions" isLoggedIn={data.tok == true} />
        </div>
        {#if data.authExpired}
          <!-- The visitor arrived with auth cookies we could not use (expired
               token, or cookies written on another domain scope). The mission
               itself is public, so it is shown — signed out, with the way back
               in, instead of the 500 this used to become. -->
          <div class="mb-3 border border-gold bg-black/70 p-3 text-center" role="status">
            <p class="text-barbi text-lg">{$t('auth.expired.title')}</p>
            <p class="text-gold text-sm">{$t('auth.expired.body')}</p>
            <div class="mt-2 flex flex-wrap justify-center gap-2">
              <button
                onclick={login}
                class="button-perl text-barbi hover:text-black border border-gold px-4 py-1 font-bold"
                >{$t('auth.expired.login')}</button
              >
              <button
                onclick={reg}
                class="text-gold hover:text-barbi hover:border-barbi border border-gold rounded px-4 py-1"
                >{$t('auth.expired.signup')}</button
              >
            </div>
          </div>
        {/if}
        <!-- <div class="h-48 lg:h-auto lg:w-48 flex-none bg-cover rounded-t lg:rounded-t-none lg:rounded-e text-center overflow-hidden bg-gold" style:background-image={`url('${src2}')`} title="">
    </div>-->
        <div
          class="flex sm:items-center justify-between py-3 border-b-2 border-b-gray-200 bg-gradient-to-br from-gra via-grb via-gr-c via-grd to-gre"
        >
          <div class="relative flex items-center space-x-1">
            <div class="relative">
              {#if data.alld.attributes.project?.data?.attributes?.profilePic?.data?.attributes?.url}
              <img
                src={data.alld.attributes.project.data.attributes.profilePic
                  .data?.attributes.url}
                alt=""
                class="w-10 sm:w-16 h-10 sm:h-16 rounded-full"
              />
              {:else}
              <img
                src="/brand/icon-coin.svg"
                alt=""
                class="w-10 sm:w-16 h-10 sm:h-16 rounded-full"
              />
              {/if}
            </div>
            <div class="flex flex-col leading-tight">
              <div class="sm:text-sm text-md mt-1 flex items-center">
                <span
                  class="text-barbi text-center ms-3 sm:text-2xl lg:text-4xl text-xl"
                  >{$t('pages.availMission.headi')}</span
                >
              </div>
              <!-- --ramp-ink, not an inherited colour: this row sits on the
                   pale steel/gold gradient in every theme, and the class that
                   used to be here (`text-grey-200`) is not a Tailwind class at
                   all, so the name inherited the page's near-white ink and
                   measured 1.01:1 on the business ramp — invisible. -->
              <Translated
                as="span"
                class="pn me-1 text-lg sm:text-xl lg:text-2xl text-[color:var(--ramp-ink,#16131b)]"
                text={sourceName}
                hit={hitFor(sourceName)}
                showNote={false}
              />
            </div>
          </div>
          <div>
            {#if data.alld.attributes.project?.data}
            <button
              onclick={() => project(data.alld.attributes.project.data.id)}
              class="px-4 py-2 hover:text-barbi text-gold bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink rounded text-lg lg:text-2xl font-bold mt-2 mx-4 border-2 border-gold leading-4"
              >{$t('pages.availMission.seePr')}</button
            >
            {:else if maagadInfo?.id}
            <a
              href="/maagad/{maagadInfo.id}"
              class="px-4 py-2 hover:text-barbi text-gold bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink rounded text-lg lg:text-2xl font-bold mt-2 mx-4 border-2 border-gold leading-4"
              >{$t('pages.availMission.seeMaagad')}</a
            >
            {:else if data.alld.attributes.ratson?.data?.id}
            <!-- The public wish page — right referral for any visitor (the
                 owner-facing flow lives on /concierge/[id]) -->
            <a
              href="/wish/{data.alld.attributes.ratson.data.id}"
              class="px-4 py-2 hover:text-barbi text-gold bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink rounded text-lg lg:text-2xl font-bold mt-2 mx-4 border-2 border-gold leading-4"
              >{$t('pages.availMission.seeWish')}</a
            >
            {/if}
          </div>
        </div>
        <div
          class=" lg:bg-gray-700 bg-transparent rounded-b lg:rounded-b-none lg:rounded-s p-4 flex flex-col justify-between leading-normal"
        >
          <div class="mb-8">
            <div class="  mb-2">
              <div class="flex flex-row justify-between">
                <div class="px-2">
                  <Translated
                    as="h2"
                    class="text-barbi font-bold text-xl lg:text-4xl underline"
                    text={data.alld.attributes.name}
                    hit={hitFor(data.alld.attributes.name)}
                    showNote={false}
                  />
                  {#if data.alld.attributes.descrip !== null && data.alld.attributes.descrip !== 'null' && data.alld.attributes.descrip !== 'undefined' && data.alld.attributes.descrip !== undefined && data.alld.attributes.descrip}
                    <!-- The translated view is flat text: the cache stores
                         plain strings on purpose (the validator strips markup),
                         so a translation cannot carry the tiptap formatting.
                         "Show original" below brings the formatted HTML back
                         untouched — nothing is destroyed, and a wall of Hebrew
                         is the worse default for a reader who cannot read it. -->
                    {#if showDescripTranslation}
                      <p dir="auto" class="whitespace-pre-line">{descripHit.text}</p>
                    {:else}
                      <RichText
                        outpot={data.alld.attributes.descrip}
                        editable={false}
                      />
                    {/if}
                  {/if}
                  <TranslatedNote hit={headHit} />

                  {#if data.tok == true}
                    {#if data.alld.attributes.hearotMeyuchadot !== null && data.alld.attributes.hearotMeyuchadot !== 'null' && data.alld.attributes.hearotMeyuchadot !== 'undefined' && data.alld.attributes.hearotMeyuchadot !== undefined && data.alld.attributes.hearotMeyuchadot}
                      {#if showHearotTranslation}
                        <p dir="auto" class="whitespace-pre-line">{hearotHit.text}</p>
                      {:else}
                        <RichText
                          outpot={data.alld.attributes.hearotMeyuchadot}
                          editable={false}
                        />
                      {/if}
                      <TranslatedNote hit={hearotHit} />
                    {/if}
                  {:else}
                    <div
                      role="status"
                      class="space-y-2.5 animate-pulse max-w-lg"
                    >
                      <div class="flex items-center w-full space-x-2">
                        <div
                          class="h-2.5 bg-gray-200 rounded-full dark:bg-gray-700 w-32"
                        ></div>
                        <div
                          class="h-2.5 bg-gray-300 rounded-full dark:bg-gray-600 w-24"
                        ></div>
                        <div
                          class="h-2.5 bg-gray-300 rounded-full dark:bg-gray-600 w-full"
                        ></div>
                      </div>
                      <div
                        class="flex items-center w-full space-x-2 max-w-[480px]"
                      >
                        <small class="text-barbi text-lg leading-3 sm:text-2xl"
                          >{$t('pages.availMission.foreg')}</small
                        >
                        <div
                          class="h-2.5 bg-gray-300 rounded-full dark:bg-gray-600 w-24"
                        ></div>
                      </div>
                      <div
                        class="flex items-center w-full space-x-2 max-w-[400px]"
                      >
                        <div
                          class="h-2.5 bg-gray-300 rounded-full dark:bg-gray-600 w-full"
                        ></div>
                        <div
                          class="h-2.5 bg-gray-200 rounded-full dark:bg-gray-700 w-80"
                        ></div>
                        <div
                          class="h-2.5 bg-gray-300 rounded-full dark:bg-gray-600 w-full"
                        ></div>
                      </div>
                      <div
                        class="flex items-center w-full space-x-2 max-w-[480px]"
                      >
                        <div
                          class="h-2.5 bg-gray-200 rounded-full dark:bg-gray-700 w-full"
                        ></div>
                        <div
                          class="h-2.5 bg-gray-300 rounded-full dark:bg-gray-600 w-full"
                        ></div>
                        <div
                          class="h-2.5 bg-gray-300 rounded-full dark:bg-gray-600 w-24"
                        ></div>
                      </div>
                      <div
                        class="flex items-center w-full space-x-2 max-w-[440px]"
                      >
                        <div
                          class="h-2.5 bg-gray-300 rounded-full dark:bg-gray-600 w-32"
                        ></div>
                        <div
                          class="h-2.5 bg-gray-300 rounded-full dark:bg-gray-600 w-24"
                        ></div>
                        <div
                          class="h-2.5 bg-gray-200 rounded-full dark:bg-gray-700 w-full"
                        ></div>
                      </div>
                      <div
                        class="flex items-center w-full space-x-2 max-w-[360px]"
                      >
                        <div
                          class="h-2.5 bg-gray-300 rounded-full dark:bg-gray-600 w-full"
                        ></div>
                        <div
                          class="h-2.5 bg-gray-200 rounded-full dark:bg-gray-700 w-80"
                        ></div>
                        <div
                          class="h-2.5 bg-gray-300 rounded-full dark:bg-gray-600 w-full"
                        ></div>
                      </div>
                      <span class="sr-only">for registered users only...</span>
                    </div>
                  {/if}
                  {#if data.alld.attributes.sqadualed || data.alld.attributes.dates}
                    <p
                      style="line-height: 1;"
                      class="text-sm text-gray-100 flex items-center lg:text-2xl m-5"
                    >
                      <img
                        class="w-12 lg:w-24"
                        src="https://res.cloudinary.com/love1/image/upload/v1699831987/FX13_calendar2_jlxcn1.svg"
                        alt="howmuch"
                      />
                      {#if data.alld.attributes.sqadualed}
                        <span>
                          {new Date(
                            data.alld?.attributes.sqadualed
                          ).toLocaleDateString($lang)}</span
                        >
                      {/if}
                      {#if data.alld.attributes.dates}
                        <span>
                          - {new Date(
                            data.alld?.attributes.dates
                          ).toLocaleDateString()}</span
                        >
                      {/if}
                    </p>
                  {/if}
                  <p
                    style="line-height: 1;"
                    class="text-sm text-gray-100 flex items-center lg:text-2xl m-5"
                  >
                    <img
                      class="w-12 lg:w-24"
                      src="https://res.cloudinary.com/love1/image/upload/v1653148344/Crashing-Money_n6qaqj.svg"
                      alt="howmuch"
                    />
                    <span
                      role="contentinfo"
                      onmouseenter={() =>
                        hover($t('common.valph'))}
                      onmouseleave={() => hover('0')}
                    >
                      <Money amount={data.alld.attributes.perhour ?? 0} />
                      {$t('pages.availMission.perho')}
                      <RiskPart perhour={data.alld.attributes.perhour} baseRate={data.alld.attributes.baseRate} />
                    </span>
                    *
                    <span
                      role="contentinfo"
                      onmouseenter={() =>
                        hover($t('common.noofhours'))}
                      onmouseleave={() => hover('0')}
                    >
                      {(data.alld.attributes.noofhours ?? 0).toLocaleString('en-US', {
                        maximumFractionDigits: 2
                      })}
                      {$t('pages.availMission.hourss')}
                      {data.alld.attributes.iskvua ? $t('pages.availMission.monhly') : ''}</span
                    >
                    =
                    <span
                      onmouseenter={() => hover($t('lev.cards.voteCard.inTotal'))}
                      onmouseleave={() => hover('0')}
                      ><Money amount={(data.alld.attributes.noofhours ?? 0) * (data.alld.attributes.perhour ?? 0)} />
                      {data.alld.attributes.iskvua ? $t('pages.availMission.monhly') : ''}
                    </span>
                  </p>
                  {#if staffing.need > 1}
                    <p class="flex flex-wrap items-center justify-center gap-2 text-sm">
                      <span class="rounded-full bg-gold/20 px-3 py-1 font-semibold">
                        👥 {staffing.overfilled
                          ? $t('moach.open.overfilled', { filled: staffing.filled, need: staffing.need })
                          : $t('moach.open.staffing', { filled: staffing.filled, need: staffing.need })}
                      </span>
                      {#if staffing.remaining > 0}
                        <span class="rounded-full bg-barbi/20 px-3 py-1">
                          {staffing.remaining === 1
                            ? $t('moach.open.seatsLeftOne')
                            : $t('moach.open.seatsLeft', { count: staffing.remaining })}
                        </span>
                      {/if}
                    </p>
                  {/if}
                  <!-- מלגת קיום שהמשימה פורסמה איתה (PLAN_STIPEND §13):
                       ההשקעה בפרויקט והמלגה זו לצד זו, עם מי שמממן אותה
                       וההסתייגות שזו שותפות ולא יחסי עובד-מעביד. -->
                  <div class="my-3">
                    <MissionStipendOffer
                      hours={data.alld.attributes.noofhours || 0}
                      perhour={data.alld.attributes.perhour || 0}
                      stipendRate={data.alld.attributes.stipendRate || 0}
                      costShare={data.alld.attributes.stipendCostShare ?? 1}
                      mode={data.alld.attributes.stipendMode || 'equity'}
                      funderName={$nameOf(data.alld.attributes.stipendFunder)}
                      monthly={data.alld.attributes.iskvua}
                    />
                  </div>
                  <!-- שווי צפוי ברקמה — עמוד ציבורי, ולכן isSer מושך דרך
                       טוקן השירות; מסתתר בשקט אם אין הרשאת קריאה. -->
                  {#if data.alld.attributes.project?.data?.id}
                    <div class="my-3">
                      <EquityPreview
                        projectId={data.alld.attributes.project.data.id}
                        missionValue={(data.alld.attributes.noofhours || 0) *
                          (data.alld.attributes.perhour || 0)}
                        monthlyValue={data.alld.attributes.iskvua
                          ? (data.alld.attributes.noofhours || 0) *
                            (data.alld.attributes.perhour || 0)
                          : null}
                        alreadyCountedIn="pipeline"
                        isSer={true}
                      />
                    </div>
                  {/if}
                  <!-- Strapi answers a partially-authorized read with `data`
                       present and the forbidden relations set to null, so every
                       relation here is read optionally — a null one used to
                       throw during SSR and surface as a bare 500. -->
                  {#if data.alld.attributes.acts?.data?.length > 0}
                    <div class="border-2 border-gold">
                      <ul>
                        {#each data.alld.attributes.acts.data as datai, t}
                          <li>
                            <div
                              class="flex flex-row space-x-2 items-start border-y-2 border-y-mturk"
                            >
                              <span class="p-1"><EntityIcon kind="done" size={16} /></span>
                              <h2 class="md:text-xl p-1 text-barbi">
                                {datai.attributes.shem}
                              </h2>
                            </div>
                          </li>
                        {/each}
                      </ul>
                    </div>
                  {/if}
                </div>
                <div class="">
                  <Share
                    path={'/availableMission/' + data.mId}
                    title={data.alld.titleKey ? $t(data.alld.titleKey, data.alld.titleParams) : ''}
                    desc={$t('ui.share.mission')}
                    hashtags={['1lev1', 'mission']}
                    quote={data.alld.titleKey ? $t(data.alld.titleKey, data.alld.titleParams) : ''}
                  />
                </div>
              </div>

              {#if data.alld.attributes.skills?.data?.length > 0}
                <small class="text-barbi text-sm lg:text-2xl"
                  >{$t('pages.availMission.requireSkills')}</small
                >
                <div
                  class="border border-gold flex sm:flex-row flex-wrap justify-center align-middle d cd p-2 lg:p-4"
                >
                  {#each data.alld.attributes.skills.data as skill}
                    <p
                      onmouseenter={() =>
                        hover($t('lev.cards.common.skneed'))}
                      onmouseleave={() => hover('0')}
                    >
                      <Tile
                        sm={wid > 555 ? true : false}
                        big={wid > 555 ? true : false}
                        pink={true}
                        word={vocabLabel(skill, 'skillName', $lang)}
                      />
                    </p>
                  {/each}
                </div>
              {/if}
              {#if data.alld.attributes.tafkidims?.data?.length > 0}
                <small class="text-sm text-barbi lg:text-2xl"
                  >{$t('pages.availMission.requiredRoles')}</small
                >
                <div
                  class="border border-gold flex flex-row lg:p-4 flex-wrap justify-center align-middle d cd p-2"
                >
                  {#each data.alld.attributes.tafkidims.data as rol}
                    <p
                      onmouseenter={() =>
                        hover($t('lev.cards.common.rneed'))}
                      onmouseleave={() => hover('0')}
                      class="m-0"
                      style="text-shadow:none;"
                    >
                      <Tile
                        sm={wid > 555 ? true : false}
                        big={wid > 555 ? true : false}
                        word={vocabLabel(rol, 'roleDescription', $lang)}
                        wow={true}
                      />
                    </p>{/each}
                </div>
                <RoleRulesTerms rules={data.roleRules ?? []} />
              {/if}
              {#if data.alld.attributes.work_ways?.data?.length > 0}
                <small class="text-sm lg:text-2xl text-barbi"
                  >{$t('pages.availMission.requiredWW')}</small
                >
                <div
                  class="border border-gold flex sm:flex-row flex-wrap lg:p-4 justify-center align-middle d cd p-2"
                >
                  {#each data.alld.attributes.work_ways.data as rol}
                    <p
                      onmouseenter={() =>
                        hover($t('lev.cards.common.wwneed'))}
                      onmouseleave={() => hover('0')}
                      class="m-0"
                      style="text-shadow:none;"
                    >
                      <Tile
                        bg="gold"
                        sm={wid > 555 ? true : false}
                        big={wid > 555 ? true : false}
                        word={vocabLabel(rol, 'workWayName', $lang)}
                      />
                    </p>
                  {/each}
                </div>
              {/if}
              {#if isMaagadSrc}
                <!-- Maagad-sourced need: applications don't ride applyToMission
                     (no project, no wish) — a supplier answers the pool with a
                     threshold offer on its page. -->
                <div class="flex flex-col gap-3 justify-center items-center mt-7">
                  <p class="text-barbi text-center text-xl">{$t('pages.availMission.offerViaMaagad')}</p>
                  {#if maagadInfo?.id}
                    <a
                      href="/maagad/{maagadInfo.id}"
                      class="button-perl text-barbi text-2xl px-4 py-3 hover:text-black hover:font-bold"
                      >{$t('pages.availMission.seeMaagad')}</a
                    >
                  {/if}
                </div>
              {:else if data.tok != false}
                {#if isShiftMission && alr == false}
                  <fieldset class="mx-auto mt-4 flex max-w-md flex-col gap-2 rounded-xl border border-gold/60 p-3 text-barbi">
                    <legend class="px-1 font-semibold">{$t('shifts.join.legend')}</legend>
                    <p class="text-sm">{$t('shifts.join.hint')}</p>
                    <div class="flex flex-wrap gap-3">
                      <label class="flex flex-col text-sm">
                        <span>{$t('shifts.join.min')}</span>
                        <input type="number" min="0" step="1" class="w-24 rounded-lg border border-gold/60 bg-transparent px-2 py-1" bind:value={commitMin} />
                      </label>
                      <label class="flex flex-col text-sm">
                        <span>{$t('shifts.join.max')}</span>
                        <input type="number" min="0" step="1" class="w-24 rounded-lg border border-gold/60 bg-transparent px-2 py-1" bind:value={commitMax} />
                      </label>
                    </div>
                  </fieldset>
                {/if}
                {#if withdrawnNote && !myAskId}
                  <p class="text-barbi text-center mt-5" role="status">{$t('pages.availMission.myCandidacy.withdrawn')}</p>
                {/if}
                <div class="flex flex-wrap gap-3 justify-center items-center">
                  {#if myAskId}
                    <div class="mx-auto mt-7 flex max-w-md flex-col items-center gap-3 rounded-xl border border-gold/60 p-4 text-center text-barbi">
                      <p>{$t('pages.availMission.myCandidacy.hint')}</p>
                      {#if confirmingWithdraw}
                        <p class="font-bold">{$t('pages.availMission.myCandidacy.confirm')}</p>
                        <div class="flex flex-wrap justify-center gap-2">
                          <button
                            type="button"
                            onclick={() => (confirmingWithdraw = false)}
                            disabled={withdrawing}
                            class="rounded-full border border-gold px-4 py-2 text-gold disabled:opacity-60"
                            >{$t('pages.availMission.myCandidacy.cancel')}</button
                          >
                          <button
                            type="button"
                            onclick={withdrawMine}
                            disabled={withdrawing}
                            class="button-perl rounded-full px-4 py-2 font-bold text-barbi disabled:opacity-60"
                            >{$t('pages.availMission.myCandidacy.confirmYes')}</button
                          >
                        </div>
                      {:else}
                        <button
                          type="button"
                          onclick={() => (confirmingWithdraw = true)}
                          class="rounded-full border border-barbi px-4 py-2 font-bold text-barbi hover:bg-barbi hover:text-gold"
                          >{$t('pages.availMission.myCandidacy.withdraw')}</button
                        >
                      {/if}
                      <a href="/lev?focus=myapp" class="text-sm underline decoration-dotted underline-offset-2"
                        >{$t('pages.availMission.myCandidacy.allMine')}</a
                      >
                    </div>
                  {:else if alr == false && !(data.alld.attributes.users?.data ?? [])
                      .map((c) => c.id)
                      .includes(data.uid)}
                    {#if justJoined}
                      <p class="mt-6 basis-full text-center text-barbi" role="status">
                        {$t('pages.availMission.joinedNote')}
                      </p>
                    {/if}
                    <button
                      bind:this={applyBtn}
                      onclick={ask}
                      onmouseenter={() => (hovered = true)}
                      onmouseleave={() => (hovered = false)}
                      class:button-perl={hovered == false}
                      class:button-gold={hovered == true}
                      class=" mx-auto mt-7 text-3xl px-4 py-3 hover:text-black hover:font-bold text-barbi"
                      >{$t('pages.availMission.iwantto')}</button
                    >
                    <button
                      onclick={() => (negoOpen = true)}
                      class="mt-7 text-xl px-4 py-3 border border-gold rounded-full text-gold hover:text-barbi hover:border-barbi"
                      >{$t('lev.cards.proposeOther')}</button
                    >
                  {:else if (data.alld.attributes.users?.data ?? [])
                    .map((c) => c.id)
                    .includes(data.uid)}
                    <h3 class="button-perl text-barbi px-4 py-1">
                      {$t('pages.availMission.alri')}
                    </h3>
                  {/if}
                </div>

                <DialogOverlay isOpen={negoOpen} onDismiss={closeNego} class="overlay">
                  <div transition:fly={{ y: 40, opacity: 0, duration: 250 }}>
                    <DialogContent class="nego surface-dialog" aria-label="form">
                      <button
                        onclick={closeNego}
                        style="margin: 0 auto;"
                        class="hover:bg-barbi text-barbi hover:text-gold font-bold rounded-full"
                        aria-label={$t('common.close')}>✕</button
                      >
                      {#if negoLoading}
                        <Spinner size="lg" />
                      {:else if negoOpen && data.alld.attributes.project?.data}
                        <NegoM
                          onLoad={() => (negoLoading = true)}
                          onClose={closeNego}
                          onSubmit={negoSubmit}
                          descrip={data.alld.attributes.descrip}
                          projectName={data.alld.attributes.project.data.attributes.projectName}
                          name1={data.alld.attributes.name}
                          hearotMeyuchadot={data.alld.attributes.hearotMeyuchadot}
                          noofhours={data.alld.attributes.noofhours}
                          perhour={data.alld.attributes.perhour}
                          baseRate={data.alld.attributes.baseRate}
                          projectId={String(data.alld.attributes.project.data.id)}
                          total={(data.alld.attributes.noofhours || 0) *
                            (data.alld.attributes.perhour || 0)}
                          noofusers={data.alld.attributes.project.data.attributes.user_1s?.data
                            ?.length || 0}
                          pendId={String(data.mId)}
                          skills={data.alld.attributes.skills?.data || []}
                          tafkidims={data.alld.attributes.tafkidims?.data || []}
                          workways={data.alld.attributes.work_ways?.data || []}
                          mdate={data.alld.attributes.sqadualed}
                          mdates={data.alld.attributes.dates}
                          isKavua={data.alld.attributes.iskvua === true}
                          users={[]}
                          isAsk={1}
                        />
                      {:else if negoOpen}
                        <p class="text-barbi text-center p-4">{$t('pages.availMission.negoUnavailable')}</p>
                      {/if}
                    </DialogContent>
                  </div>
                </DialogOverlay>
              {:else}
                <div class="flex justify-center">
                  <div
                    class="mx-8 mt-7 text-barbi hover:text-black"
                    role="contentinfo"
                    onmouseenter={() => (hovered = true)}
                    onmouseleave={() => (hovered = false)}
                    class:button-perl={hovered == false}
                    class:button-gold={hovered == true}
                  >
                    <p class="text-center font-bold text-2xl p-2">
                      {$t('pages.availMission.info')}
                    </p>
                    <div class="flex flex-row flex-auto justify-between">
                      <button
                        class=" m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink text-gold hover:text-barbi font-bold py-2 px-4"
                        onclick={reg}>{$t('pages.availMission.registratio')}</button
                      >
                      <button
                        class="m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink text-gold hover:text-barbi font-bold py-2 px-4"
                        onclick={login}>{$t('pages.availMission.logi')}</button
                      >
                    </div>
                  </div>
                </div>
              {/if}
              <!-- The rate above is a value in the rikma, not a wage. Pinned to the
                   screen (this page's wrappers scroll, so sticky cannot hold), for
                   guests and members alike; the spacer keeps the buttons reachable. -->
              <ValueNotice kind="mission" placement="fixed" />
              {#if shareMessage && !sharePromptHidden}
                <div class="mx-auto mt-8 w-full max-w-md">
                  <SharePrompt
                    url={shareUrl}
                    message={shareMessage}
                    title={$t('pages.availMission.shareTitle')}
                    body={$t('pages.availMission.shareBody')}
                    onDismiss={() => (sharePromptHidden = true)}
                  />
                </div>
              {/if}
            </div>
          </div>
        </div>
      </div>
    {:else}
      <div class="text-center pt-14">
        <h1 class="text-barbi sm:text-xl my-5">{$t('pages.availMission.mand')}</h1>
        {#if data.tok != false}
          <a
            href="/lev"
            class="text-lturk hover:text-barbi hover:border-barbi border border-gold rounded-xl px-4 py-2 sm:text-xl"
            >{$t('pages.availMission.otherMissions')}</a
          >
        {:else}
          <div class="  w-screen">
            <div class="w-1/2 mx-auto border border-barbi button-bronze">
              <h3 class="font-bold text-2xl p-2">{$t('pages.availMission.info')}</h3>
              <div class="flex flex-row flex-auto justify-between">
                <button
                  class=" m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink text-gold hover:text-barbi font-bold py-2 px-4"
                  onclick={reg}>{$t('pages.availMission.registratio')}</button
                >
                <button
                  class="m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink text-gold hover:text-barbi font-bold py-2 px-4"
                  onclick={login}>{$t('pages.availMission.logi')}</button
                >
              </div>
            </div>
          </div>
        {/if}
      </div>
    {/if}
  {:else}
    <!-- Nothing to show. `loadError` says why, so the visitor gets an answer
         and a next step instead of the word "error". -->
    <div class="text-center pt-14 px-4">
      <h3 class="text-barbi sm:text-xl my-5">
        {#if data.loadError === 'notfound'}
          {$t('pages.availMission.gone')}
        {:else if data.authExpired || data.loadError === 'auth'}
          {$t('auth.expired.title')}
        {:else}
          {$t('auth.errorScreen.serverTitle')}
        {/if}
      </h3>
      <p class="text-gold mb-6">
        {#if data.loadError === 'notfound'}
          {$t('pages.availMission.goneBody')}
        {:else if data.authExpired || data.loadError === 'auth'}
          {$t('auth.expired.body')}
        {:else}
          {$t('common.misc.genericError')}
        {/if}
      </p>
      {#if data.tok != false}
        <a
          href="/lev"
          class="text-lturk hover:text-barbi hover:border-barbi border border-gold rounded-xl px-4 py-2 sm:text-xl"
          >{$t('pages.availMission.otherMissions')}</a
        >
      {:else}
        <div class="mx-auto max-w-md border border-barbi button-bronze">
          <h1 class=" font-bold text-2xl p-2">{$t('pages.availMission.info')}</h1>
          <div class="flex flex-row flex-auto justify-between">
            <button
              class=" m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink text-gold hover:text-barbi font-bold py-2 px-4"
              onclick={reg}>{$t('pages.availMission.registratio')}</button
            >
            <button
              class="m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink text-gold hover:text-barbi font-bold py-2 px-4"
              onclick={login}>{$t('pages.availMission.logi')}</button
            >
          </div>
        </div>
      {/if}
    </div>
  {/if}
{/await}
