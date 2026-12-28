<script>
  import { reportablePage } from '$lib/report/targets';
  import ValueNotice from '$lib/components/valueNotice/ValueNotice.svelte';
  import { provideRikmaCurrency } from '$lib/money/context.svelte';
  import { rikmaCurrency } from '$lib/money/resolve.js';
  import Money from '$lib/components/money/Money.svelte';
    import { toast } from 'svelte-sonner';
    import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
    import SucssesConf from '$lib/celim/sucssesConf.svelte';
    import DiscoveryNav from '$lib/components/discovery/DiscoveryNav.svelte';
    import Share from '$lib/components/share/ShareLink.svelte';
    import { page } from '$app/state';
    import { lang } from '$lib/stores/lang.js';
    import { t, locale } from '$lib/translations';
    import { oneLine } from '$lib/seo/shareMeta.js';
    import { registerHref } from '$lib/nav/registerHref.js';
  import Spinner from '$lib/celim/Spinner.svelte';
    import { goto } from '$app/navigation';
    import { sendToSer } from '$lib/send/sendToSer.js';
    import { executeAction } from '$lib/client/actionClient';
    import { promptOpening } from '$lib/candidacy/openingPrompt';
    import Nego from '$lib/components/prPr/negoPend.svelte';
    import EquityPreview from '$lib/components/equity/EquityPreview.svelte';
    import AskChoice from '$lib/components/resource/AskChoice.svelte';
    import { askedPrice, countsUnits, cycleValue, resourcePeriods, resourceUnits, resourceValue, standingPrice } from '$lib/resources/value';
    import { DialogOverlay, DialogContent } from 'svelte-accessible-dialog';
    import { fly } from 'svelte/transition';
    import Head from '$lib/components/seo/Head.svelte';
    import { MultiSelect } from 'svelte-multiselect';
    import { vocabName } from '$lib/translation/vocab.svelte';
    import { find_skill_id } from '$lib/func/findSkillId.svelte';
    import Translated from '$lib/components/ui/Translated.svelte';
    import TranslatedNote from '$lib/components/ui/TranslatedNote.svelte';
    import { pageTranslations } from '$lib/translation/pageTranslations.svelte';

    let selected = $state([])
    let mash = $state([])
    /** The same resources, named in the reader's language: what the picker offers and is read back by. */
    const mashShown = $derived(mash.map((m) => ({ ...m, attributes: { ...m.attributes, name: vocabName(m.attributes.name, $lang) } })))
    let easychoose = $state(false)
    let error1 = null;
    let success = $state(false);
    let alrr = $state(false) 
    let tochoose = $state(false)
    let loading = $state(true)
    // The value a new resource is offered at: the rikma's own number. Changing it is
    // the counter-proposal (nego) dialog's job, not this page's.
    let offerValue = $state(0)
    // One of my own resources: my value for it or the rikma's, whichever I choose.
    // Another resource is another choice, so it starts over with each.
    const picked = $derived(
        mash.find((m) => String(m.id) === String(find_skill_id(selected, mashShown, "name")))?.attributes ?? null
    )
    let myNumber = $derived.by(() => {
        void picked;
        return /** @type {number | null} */ (null);
    })
    let hovered = $state(false);
    let wid = $state();

    function project(x) {
        goto('/project/' + x);
    }

    function second (){
        alr = true
    }

    function hover(a) {}

    function reg() {
        // To the signup, and back to this resource after it (signupFrom.js).
        goto(registerHref($locale, `/availiableResorce/${page.params.id}`));
    }
    
    function login() {
        // Use page.params.id instead of data.mId since data might not be available yet
        // The route is spelled `availiableResorce` — anything else 404s after login.
        goto(`/login?from=/availiableResorce/${page.params.id}`);
    }

    // "I'll create a new resource for this": there is nothing to choose here —
    // the offer is simply made at the value the rikma asked for. Changing that
    // value is what the counter-proposal (nego) dialog is for, so this path
    // only states the amount and asks for confirmation.
    function torange(){
        if (data && data.alld) {
            offerValue = standingPrice(data.alld)
            easychoose = true
        }
    }

    async function tochoos(){
        tochoose = true
        loading = true
        const inD = data.alld;
        // A need without a `mashaabim` template (a stipend funding request has
        // none) cannot be filtered by one — offer the whole list instead.
        const mashaabimId = inD?.mashaabim?.data?.id;
        try {
            const d1 = await sendToSer(
                mashaabimId ? { idL: '0', mashaabimId: String(mashaabimId) } : { idL: '0' },
                mashaabimId ? 'getUserSpByMashaabim' : 'getUserSpsAvailable',
                0,
                0,
                false,
                fetch
            );
            mash = d1?.data?.usersPermissionsUser?.data?.attributes?.sps?.data ?? [];
        } catch (e) {
            console.error('[availiableResorce] failed to load my resources', e);
            mash = [];
        }
        loading = false
    }

    function afterChoose (){
        let id = find_skill_id(selected,mashShown,"name")
        console.log(id)
        ask(id)
    }

    // Same SP resolution as afterChoose, but opens the custom-terms (nego) flow.
    function afterChooseNego (){
        let id = find_skill_id(selected,mashShown,"name")
        openNego(id)
    }

    // Resolve the SP to invest: an existing one (spId != 0) or a freshly created
    // resource matching the need (spId == 0). Returns the real SP id, or null
    // when the creation failed — the callers must not proceed on a null.
    async function ensureSpId(spId) {
        if (spId != 0) return spId;
        const inD = data.alld;
        const result = await executeAction('createResourceRequest', {
            // A need with no `mashaabim` template (a stipend funding request has
            // none) still creates a resource — the relation is simply omitted.
            mashaabimId: inD.mashaabim?.data?.id ? String(inD.mashaabim.data.id) : undefined,
            name: inD.name,
            descrip: inD.descrip ?? undefined,
            kindOf: inD.kindOf ?? undefined,
            hm: Number(inD.hm) || 1,
            spnot: inD.spnot ?? undefined,
            price: Number(inD.price) || 0,
            myp: Number(offerValue) || 0,
            linkto: inD.linkto ?? undefined,
            // `!= null` and not `!== undefined`: Strapi answers with `null` for
            // an unset date, and `new Date(null)` is 1970 — an open-ended
            // resource used to be created with a 1970 end date.
            sdate: inD.sqadualed != null ? new Date(inD.sqadualed).toISOString() : undefined,
            fdate: inD.sqadualedf != null ? new Date(inD.sqadualedf).toISOString() : undefined
        });
        if (!result.success || !result.data?.id) {
            toast.error(result.error?.message ?? $t('pages.availResource.askFailed'));
            return null;
        }
        return String(result.data.id);
    }

    // Offer the resource on the rikma's own terms. `createMashaabimRequest`
    // owns the whole flow server-side (Askm, the requester's own vote when they
    // are a member, the declined mark, the restime timegrama, and the
    // solo-member auto-approval) — the page only reports the outcome.
    async function ask(spId) {
        alrr = true;
        const inD = data.alld;
        const real = await ensureSpId(spId);
        if (!real) { alrr = false; return; }
        try {
            const result = await executeAction('createMashaabimRequest', {
                openMashaabimId: String(data.mId),
                projectId: String(inD.project.data.id),
                spId: String(real),
                missionName: inD.name != null ? String(inD.name) : undefined,
                // The very number the page showed.
                value: spId != 0 ? askedPrice({ open: inD, sp: picked, value: myNumber }) : offerValue
            });
            if (!result.success) {
                toast.error(result.error?.message ?? $t('pages.availResource.askFailed'));
                alrr = false;
                return;
            }
            promptOpening(result, {
                name: inD.name ?? '',
                projectName: inD.project.data.attributes?.projectName ?? ''
            });
            success = true;
            setTimeout(function () {
                success = false;
            }, 15000);
            toast.success(`${$t('pages.availResource.fnnn')}`);
        } catch (e) {
            console.error('[availiableResorce] askm failed', e);
            toast.error($t('pages.availResource.askFailed'));
            alrr = false;
        }
    }

    // Propose custom terms (Path B/D). After resolving the SP (existing or new),
    // open the Nego dialog and submit via proposeOnOpenMashaabim — the server
    // checks membership and routes (member → Path D; non-member → Path B).
    let negoOpen = $state(false);
    let negoLoading = $state(false);
    let negoSpId = $state(null);
    const closeNego = () => { negoOpen = false; negoLoading = false; };

    async function openNego(spId) {
        alrr = true;
        const real = await ensureSpId(spId);
        if (real) { negoSpId = String(real); negoOpen = true; }
        else alrr = false;
    }

    async function negoSubmit({ newValues }) {
        const inD = data.alld;
        try {
            const result = await executeAction('proposeOnOpenMashaabim', {
                openMashaabimId: String(data.mId),
                projectId: String(inD.project.data.id),
                spId: String(negoSpId),
                missionName: inD.name != null ? String(inD.name) : undefined,
                newValues
            });
            if (!result.success) {
                toast.error(result.error?.message ?? $t('pages.availResource.sendOfferError'));
                negoLoading = false;
                return;
            }
            closeNego();
            promptOpening(result, {
                name: inD.name ?? '',
                projectName: inD.project.data.attributes?.projectName ?? ''
            });
            success = true;
            setTimeout(() => { success = false; }, 15000);
            toast.success(`${$t('pages.availResource.fnnn')}`);
        } catch (e) {
            console.error(e);
            toast.error($t('pages.availResource.genericError'));
            negoLoading = false;
        }
    }


    /** @type {{ askedarr?: any[], alr?: boolean, data: any }} */
    let { askedarr = [], alr = $bindable(false), data } = $props();
  provideRikmaCurrency(() => data.alld?.project?.data ? rikmaCurrency(data.alld.project.data) : data.alld?.ratson?.data?.attributes?.entryCurrency);
    console.log(data);

    let title = 'This is Svead a Svelte Head Component';
    let image = `https://res.cloudinary.com/love1/image/upload/v1640020897/cropped-PicsArt_01-28-07.49.25-1_wvt4qz.png`;
    let description = oneLine(page?.data.alld?.descrip) || $t('pages.availResource.om');
    let url = page.url.toString();

    const FALLBACK_LOGO = '/brand/icon-coin.svg';

    // Source identity: rikma (project) / demand pool (maagad) / wish (concierge).
    let hasProject = $derived(!!data.alld?.project?.data);
    let maagadInfo = $derived(data.alld?.maagadInfo ?? null);
    let isMaagadSrc = $derived(!!maagadInfo || data.alld?.source === 'maagad');
    let ratsonId = $derived(data.alld?.ratson?.data?.id ?? null);
    let ratsonName = $derived(data.alld?.ratson?.data?.attributes?.name ?? '');
    let sourceName = $derived(
        data.alld?.project?.data?.attributes?.projectName ??
            (isMaagadSrc
                ? maagadInfo?.name
                    ? $t('lev.feed.maagadNamed', { name: maagadInfo.name })
                    : $t('lev.feed.maagad')
                : ratsonName
                    ? $t('lev.feed.conciergeNamed', { name: ratsonName })
                    : $t('lev.feed.concierge'))
    );

    // ── UGC translation (PLAN_UGC_TRANSLATION §4, §7.1) ──────────────────
    // The resource's name, its description (plain text here, not tiptap — so
    // `<Translated>` can render it directly) and its rikma's name. Only a
    // rikma's name is ever looked up: the maagad/concierge fallbacks above are
    // labels this page builds, not text anybody wrote.
    const tr = pageTranslations(() => data, () => $lang);
    let projectName = $derived(data.alld?.project?.data?.attributes?.projectName ?? null);
    let pageHit = $derived(tr.firstReal(data.alld?.name, data.alld?.descrip, projectName));

    // ── שווי צפוי ברקמה ─────────────────────────────────────────────────
    // אותו חישוב של הספרים ושל שורת הכסף למעלה: השווי המבוקש × כמות × מספר המחזורים.
    // משאב מתחדש בלי תאריך סיום מתומחר במחזור אחד, ושורות ה-1/2/5 שנים הן שנותנות
    // את התמונה הארוכה.
    let isOpenEnded = $derived(!!data.alld?.recurring && !data.alld?.sqadualedf);
    let perCycleValue = $derived(
        Number(data.alld?.easy) > 0 ? Number(data.alld.easy) : Number(data.alld?.price) || 0
    );
    // hm הוא מונה *יחידות למחזור* — לא משך. המשך מגיע תמיד מהתאריכים.
    const termsAt = (price) => ({
        kindOf: data.alld?.kindOf,
        price: Number(price) || 0,
        units: data.alld?.hm ?? 1,
        start: data.alld?.sqadualed,
        end: data.alld?.sqadualedf
    });
    let units = $derived(resourceUnits(termsAt(0)));
    let cycles = $derived(resourcePeriods(termsAt(0)));
    let equityValue = $derived(resourceValue(termsAt(perCycleValue)));
    // ₪ לחודש — רק למשאב מתחדש בלי תאריך סיום, שממשיך לחייב ללא הגבלה.
    let equityMonthlyValue = $derived(
        isOpenEnded && perCycleValue > 0
            ? cycleValue(termsAt(perCycleValue)) /
                  (Math.max(1, Number(data.alld?.cycleSize) || 1) *
                      (data.alld?.kindOf === 'yearly' ? 12 : 1))
            : null
    );
    // מה שהמשאב שווה בסך הכל בהצעה — אותו חישוב של שורת הכסף, על השווי המוצע.
    // משאב מתחדש בלי תאריך סיום נספר במחזור אחד, כמו למעלה.
    let offerTotal = $derived(resourceValue(termsAt(offerValue)));
</script>

{#await data.alld}
    <div class="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex align-middle content-center justify-center">
        <Spinner size="lg" />
    </div>
{:then a} 
    {#if data != null}
        <SucssesConf {success} />

        <DialogOverlay isOpen={negoOpen} onDismiss={closeNego} class="overlay">
            <div transition:fly={{ y: 40, opacity: 0, duration: 250 }}>
                <DialogContent class="nego surface-dialog" aria-label="form">
                    <button onclick={closeNego} style="margin: 0 auto;" class="hover:bg-barbi text-barbi hover:text-gold font-bold rounded-full" aria-label={$t('common.close')}>✕</button>
                    {#if negoLoading}
                        <Spinner size="lg" />
                    {:else if negoOpen && data.alld}
                        <Nego
                            onLoad={() => (negoLoading = true)}
                            onClose={closeNego}
                            onSubmit={negoSubmit}
                            masaalr={false}
                            descrip={data.alld.descrip}
                            projectName={data.alld.project.data.attributes.projectName}
                            name1={data.alld.name}
                            spnot={data.alld.spnot}
                            kindOf={data.alld.kindOf}
                            hm={data.alld.hm || 0}
                            projectId={String(data.alld.project.data.id)}
                            total={data.alld.price || 0}
                            noofusers={data.alld.project.data.attributes.user_1s?.data?.length || 1}
                            price={data.alld.price || 0}
                            easy={data.alld.easy || 0}
                            linkto={''}
                            pendId={null}
                            bridgeSourceId={data.mId}
                            sqadualedf={data.alld.sqadualedf}
                            sqadualed={data.alld.sqadualed}
                            users={[]}
                            ordern={0}
                            restime={data.alld.project.data.attributes.restime}
                        />
                    {/if}
                </DialogContent>
            </div>
        </DialogOverlay>

        {#if data.alld?.archived != true && data.alld != null}
            <Head title={page.data?.alld?.titleKey ? $t(page.data.alld.titleKey, page.data.alld.titleParams) : $t('pages.availResource.headi')} {description} {image} {url} />
            <div {...reportablePage('openMashaabim', data.mId, data.alld.name)} bind:clientWidth={wid} style="overflow-y:auto" class="d mb-4 sm:pt-4 w-full lg:w-1/2 mx-auto">
                <!-- Discovery cross-links: back to the big picture (directories + map) -->
                <div class="mb-3 flex justify-center">
                    <DiscoveryNav current="resources" isLoggedIn={data.tok == true} />
                </div>
                {#if data.authExpired}
                    <!-- The visitor arrived with auth cookies we could not use.
                         The resource is public, so it is shown — signed out,
                         with the way back in, instead of a false "it's gone". -->
                    <div class="mb-3 border border-gold bg-black/70 p-3 text-center" role="status">
                        <p class="text-barbi text-lg">{$t('auth.expired.title')}</p>
                        <p class="text-gold text-sm">{$t('auth.expired.body')}</p>
                        <div class="mt-2 flex flex-wrap justify-center gap-2">
                            <button onclick={login} class="button-perl text-barbi hover:text-black border border-gold px-4 py-1 font-bold">{$t('auth.expired.login')}</button>
                            <button onclick={reg} class="text-gold hover:text-barbi hover:border-barbi border border-gold rounded px-4 py-1">{$t('auth.expired.signup')}</button>
                        </div>
                    </div>
                {/if}
                <div class="flex sm:items-center justify-between py-3 border-b-2 border-b-gray-200 bg-gradient-to-br from-gra via-grb via-gr-c via-grd to-gre">
                    <div class="relative flex items-center space-x-1">
                        <div class="relative">
                            <img src={data.alld.project?.data?.attributes?.profilePic?.data?.attributes?.url ?? FALLBACK_LOGO} alt="" class="w-10 sm:w-16 h-10 sm:h-16 rounded-full" />
                        </div>
                        <div class="flex flex-col leading-tight">
                            <div class="sm:text-sm text-md mt-1 flex items-center">
                                <span class="text-barbi text-center ms-3 sm:text-2xl lg:text-4xl text-xl">{$t('pages.availResource.headi')}</span>
                            </div>
                            {#if projectName}
                                <Translated
                                    as="span"
                                    class="pn me-1 text-lg sm:text-xl lg:text-2xl text-[color:var(--ramp-ink,#16131b)]"
                                    text={projectName}
                                    hit={tr.hitFor(projectName)}
                                    showNote={false}
                                />
                            {:else}
                                <span class="pn me-1 text-lg sm:text-xl lg:text-2xl text-[color:var(--ramp-ink,#16131b)]">{sourceName}</span>
                            {/if}
                        </div>
                    </div>
                    <div>
                        {#if hasProject}
                        <button onclick={() => project(data.alld.project.data.id)} class="px-4 py-2 hover:text-barbi text-gold bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink rounded text-lg lg:text-2xl font-bold mt-2 mx-4 border-2 border-gold leading-4">{$t('pages.availResource.seePr')}</button>
                        {:else if maagadInfo?.id}
                        <a href="/maagad/{maagadInfo.id}" class="px-4 py-2 hover:text-barbi text-gold bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink rounded text-lg lg:text-2xl font-bold mt-2 mx-4 border-2 border-gold leading-4">{$t('pages.availResource.seeMaagad')}</a>
                        {:else if ratsonId}
                        <!-- The public wish page — right referral for any visitor -->
                        <a href="/wish/{ratsonId}" class="px-4 py-2 hover:text-barbi text-gold bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink rounded text-lg lg:text-2xl font-bold mt-2 mx-4 border-2 border-gold leading-4">{$t('pages.availResource.seeWish')}</a>
                        {/if}
                    </div>
                </div>
                <div class="lg:bg-gray-700 bg-transparent rounded-b lg:rounded-b-none lg:rounded-s p-4 flex flex-col justify-between leading-normal">
                    <div class="mb-8">
                        <div class="mb-2">
                            <div class="flex flex-row justify-between">
                                <div class="px-2">
                                    <Translated
                                        as="h2"
                                        class="text-barbi font-bold text-xl lg:text-4xl underline"
                                        text={data.alld.name}
                                        hit={tr.hitFor(data.alld.name)}
                                        showNote={false}
                                    />
                                    {#if data.alld.recurring}
                                        <div class="inline-flex flex-wrap items-center gap-2 my-2 px-3 py-1.5 rounded-xl bg-blue-900/40 border border-gold/40">
                                            <span class="text-gold font-bold text-sm lg:text-xl"><EntityIcon kind="recurring" size={15} /> {$t('pages.availResource.recurH')}</span>
                                            {#if Number(data.alld.cycleSize) > 1}
                                                <span class="text-gray-100 text-xs lg:text-lg">· {$t('pages.availResource.everyH')} {data.alld.cycleSize} {data.alld.kindOf == "yearly" ? $t('pages.availResource.years') : $t('pages.availResource.monts')}</span>
                                            {/if}
                                            {#if !data.alld.sqadualedf}
                                                <span class="text-gray-100 text-xs lg:text-lg">· <EntityIcon kind="endless" size={14} /> {$t('pages.availResource.noEndH')}</span>
                                            {/if}
                                        </div>
                                    {/if}
                                    {#if data.alld.descrip !== null && data.alld.descrip !== 'null' && data.alld.descrip !== 'undefined' && data.alld.descrip !== undefined}
                                        <Translated
                                            as="p"
                                            class="cd d max-h-16 text-gray-100 text-lg lg-text-2xl overflow-y-auto"
                                            text={data.alld.descrip}
                                            hit={tr.hitFor(data.alld.descrip)}
                                            showNote={false}
                                        />
                                    {/if}
                                    <!-- One provenance line for the page's
                                         user-written text: name, description
                                         and rikma name share it (§9.1). -->
                                    <TranslatedNote hit={pageHit} />
                                    
                                    {#if data.alld.sqadualed || data.alld.sqadualedf}
                                        <p style="line-height: 1;" class="text-sm text-gray-100 flex items-center lg:text-2xl m-5">
                                            <img class="w-6 lg:w-12" src="https://res.cloudinary.com/love1/image/upload/v1699831987/FX13_calendar2_jlxcn1.svg" alt="howmuch" />
                                            {#if data.alld.sqadualed}
                                                <span> {new Date(data.alld?.sqadualed).toLocaleDateString()}</span>
                                            {/if}
                                            {#if data.alld.sqadualedf}
                                                <span> - {new Date(data.alld?.sqadualedf).toLocaleDateString()}</span>
                                            {/if}
                                        </p>
                                    {/if}  
                                    
                                    <p style="line-height: 1;" class="text-sm text-gray-100 flex items-center lg:text-2xl m-5">
                                        <img class="w-6 lg:w-12" src="https://res.cloudinary.com/love1/image/upload/v1653148344/Crashing-Money_n6qaqj.svg" alt="howmuch" />
                                        <span>
                                            <span><Money amount={data.alld.price} /></span>
                                            {#if data.alld.price != data.alld.easy}
                                                <span> ↔️ <Money amount={data.alld.easy} /></span>
                                            {/if}
                                            {#if data.alld.recurring}
                                                <span class="text-gold"> {data.alld.kindOf == "yearly" ? $t('pages.availResource.perY') : $t('pages.availResource.perM')}</span>
                                            {/if}
                                        </span>
                                        {#if units !== 1}
                                            <span> ✖️ {units} {$t('pages.availResource.units')}</span>
                                        {/if}
                                        {#if cycles !== null}
                                            <span> ✖️ {cycles.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                                                {#if data.alld.kindOf == "daily"}
                                                    <span>{$t('pages.availResource.days')}</span>
                                                {:else if data.alld.kindOf == "monthly"}
                                                    <span>{$t('pages.availResource.monts')}</span>
                                                {:else}
                                                    <span>{$t('pages.availResource.years')}</span>
                                                {/if}
                                            </span>
                                        {/if}
                                        {#if countsUnits(data.alld.kindOf) && !isOpenEnded}
                                            <span>  =  <Money amount={resourceValue(termsAt(data.alld.price))} />
                                                {#if data.alld.price != data.alld.easy}
                                                    <span> ↔️ <Money amount={resourceValue(termsAt(data.alld.easy))} /></span>
                                                {/if}
                                                {$t('pages.availResource.total')}
                                            </span>
                                        {/if}
                                    </p>
                                    
                                    <!-- שווי צפוי ברקמה — עמוד ציבורי, ולכן isSer מושך דרך
                                         טוקן השירות; מסתתר בשקט אם אין הרשאת קריאה. -->
                                    {#if hasProject}
                                        <div class="my-3 mx-5">
                                            <EquityPreview
                                                projectId={data.alld.project.data.id}
                                                missionValue={equityValue}
                                                monthlyValue={equityMonthlyValue}
                                                alreadyCountedIn="pipeline"
                                                subject="resource"
                                                isSer={true}
                                            />
                                        </div>
                                    {/if}

                                    <p onmouseenter={() => hover($t('common.notes'))} onmouseleave={() => hover('0')} class="text-gray-100 lg:text-2xl max-h-16 cd text-sm d overflow-y-auto mt-2">
                                        {data.alld.spnot !== undefined && data.alld.spnot !== null && data.alld.spnot !== 'undefined' ? data.alld.spnot : ''}
                                    </p>
                                    
                                    {#if data.tok !== true}
                                        <div role="status" class="space-y-2.5 animate-pulse max-w-lg">
                                            <div class="flex items-center w-full space-x-2">
                                                <div class="h-2.5 bg-gray-200 rounded-full dark:bg-gray-700 w-32"></div>
                                                <div class="h-2.5 bg-gray-300 rounded-full dark:bg-gray-600 w-24"></div>
                                                <div class="h-2.5 bg-gray-300 rounded-full dark:bg-gray-600 w-full"></div>
                                            </div>
                                            <div class="flex items-center w-full space-x-2 max-w-[480px]">
                                                <small class="text-barbi text-lg leading-3 sm:text-2xl">{$t('pages.availResource.foreg')}</small>
                                                <div class="h-2.5 bg-gray-300 rounded-full dark:bg-gray-600 w-24"></div>
                                            </div>
                                            <span class="sr-only">for registered users only...</span>
                                        </div>
                                    {/if}
                                    
                                    {#if alr == true && alrr == false && !data.alld.declinedsps.data.map((c) => c.id).includes(data.uid)}
                                        <!-- A column, not a row: the two paths (a new resource / one of
                                             mine) each need the full width. As a flex row the heading was
                                             squeezed to one letter per line and the value was unreadable. -->
                                        <div class="flex flex-col items-center gap-3 mt-4">
                                            {#if easychoose != true}
                                                <button onclick={torange} class="bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink  text-gold hover:text-barbi font-bold py-2 px-4 rounded-full">{$t('pages.availResource.creatnew')}</button>
                                            {:else}
                                                <!-- No slider here: the offer is made at the value the rikma
                                                     asked for, and it is simply stated. Offering a different
                                                     value is what "propose other" (nego) is for. -->
                                                <div class="w-full max-w-md rounded-2xl border border-gold/40 bg-black/30 p-4 text-center">
                                                    <h3 class="text-barbi font-bold text-lg">{$t('pages.availResource.offerValueHead')}</h3>
                                                    <p class="text-gold font-bold text-2xl lg:text-3xl my-2">
                                                        <Money amount={offerValue} />{#if data.alld.recurring}<span class="text-base font-normal">&nbsp;{data.alld.kindOf == "yearly" ? $t('pages.availResource.perY') : $t('pages.availResource.perM')}</span>{/if}
                                                    </p>
                                                    {#if offerTotal !== offerValue}
                                                        <p class="text-gray-100 text-sm"><Money amount={offerTotal} /> {$t('pages.availResource.total')}</p>
                                                    {/if}
                                                    <p class="text-gray-300 text-xs mt-2">{$t('pages.availResource.offerValueHint')}</p>
                                                    <div class="flex flex-wrap justify-center gap-2 mt-3">
                                                        <button onclick={()=>ask(0)} class="bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink  text-gold hover:text-barbi font-bold py-2 px-4 rounded-full">{$t('pages.availResource.okk')}</button>
                                                        <button onclick={()=>openNego(0)} class="border border-gold rounded-full text-gold hover:text-barbi hover:border-barbi font-bold py-2 px-4">{$t('lev.cards.proposeOther')}</button>
                                                    </div>
                                                </div>
                                            {/if}

                                            {#if tochoose != true && alrr == false}
                                                <button onclick={tochoos} class="bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink  text-gold hover:text-barbi font-bold py-2 px-4 rounded-full">{$t('pages.availResource.choosee')}</button>
                                            {:else if alrr == false}
                                                <div class="w-full max-w-md flex flex-col items-center gap-3">
                                                    {#if loading == true || mash.length >0}
                                                        <div class="w-full">
                                                            <MultiSelect {loading} --sms-open-z-index=4 --sms-options-max-height="10vh" --sms-text-color="var(--barbi-pink)" --sms-max-width="100%" bind:selected maxSelect={1} placeholder={$t('pages.availResource.plh')} noMatchingOptionsMsg={$t('pages.availResource.nom')} options={mashShown.map(c => c.attributes.name)} />
                                                        </div>
                                                    {:else}
                                                        <p class="text-barbi text-center">{$t('pages.availResource.nomash')}</p>
                                                    {/if}
                                                    {#if selected.length>0}
                                                        <div class="w-full rounded-2xl bg-white p-4 dark:bg-gray-800">
                                                            <AskChoice open={data.alld} sp={picked} recurring={data.alld.recurring === true} bind:value={myNumber} />
                                                        </div>
                                                        <div class="flex flex-wrap justify-center gap-2">
                                                            <button onclick={afterChoose} class="bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink  text-gold hover:text-barbi font-bold py-2 px-4 rounded-full">{$t('pages.availResource.ok')}</button>
                                                            <button onclick={afterChooseNego} class="border border-gold rounded-full text-gold hover:text-barbi hover:border-barbi font-bold py-2 px-4">{$t('lev.cards.proposeOther')}</button>
                                                        </div>
                                                    {/if}
                                                </div>
                                            {/if}
                                        </div>
                                    {/if}
                                </div>
                                <div class="">
                                    <Share path={'/availiableResorce/' + page.data?.mId} title={data.alld?.titleKey ? $t(data.alld.titleKey, data.alld.titleParams) : ''} desc={$t('ui.share.resource')} hashtags={['1lev1', 'resource']} quote={data.alld?.titleKey ? $t(data.alld.titleKey, data.alld.titleParams) : ''} />
                                </div>
                            </div>

                            {#if !hasProject}
                                <!-- Wish/maagad-sourced resource: the legacy Askm share flow
                                     needs a rikma — offers go through the source page instead. -->
                                <div class="flex flex-col gap-3 justify-center items-center mt-7">
                                    <p class="text-barbi text-center text-xl">{isMaagadSrc ? $t('pages.availResource.offerViaMaagad') : $t('pages.availResource.offerViaWish')}</p>
                                    {#if maagadInfo?.id}
                                        <a href="/maagad/{maagadInfo.id}" class="button-perl text-barbi text-2xl px-4 py-3 hover:text-black hover:font-bold">{$t('pages.availResource.seeMaagad')}</a>
                                    {:else if ratsonId}
                                        <a href="/wish/{ratsonId}" class="button-perl text-barbi text-2xl px-4 py-3 hover:text-black hover:font-bold">{$t('pages.availResource.seeWish')}</a>
                                    {/if}
                                </div>
                            {:else if page.data.tok != false}
                                <div class="flex justify-center min-h-fit">
                                    {#if alr == false && !data.alld.declinedsps.data.map((c) => c.id).includes(data.uid)}
                                        <button onclick={second} onmouseenter={() => (hovered = true)} onmouseleave={() => (hovered = false)} class:button-perl={hovered == false} class:button-gold={hovered == true} class=" mx-auto mt-7 text-3xl px-4 py-3 hover:text-black hover:font-bold text-barbi">{$t('pages.availResource.iwantto')}</button>
                                    {:else if data.alld.declinedsps.data.map((c) => c.id).includes(data.uid)}
                                        <h3 class="button-perl text-barbi px-4 py-1">{$t('pages.availResource.alri')}</h3>
                                    {/if}
                                </div>
                            {:else}
                                <div class="flex justify-center">
                                    <div role="contentinfo" class="mx-8 mt-7 text-barbi hover:text-black" onmouseenter={() => (hovered = true)} onmouseleave={() => (hovered = false)} class:button-perl={hovered == false} class:button-gold={hovered == true}>
                                        <p class="text-center font-bold text-2xl p-2">{$t('pages.availResource.info')}</p>
                                        <div class="flex flex-row flex-auto justify-between">
                                            <button class=" m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink text-gold hover:text-barbi font-bold py-2 px-4" onclick={reg}>{$t('pages.availResource.registratio')}</button>
                                            <button class="m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink text-gold hover:text-barbi font-bold py-2 px-4" onclick={login}>{$t('pages.availResource.logi')}</button>
                                        </div>
                                    </div>
                                </div>
                            {/if}
                            <!-- The price above is a value in the rikma, not a payment. Pinned to the
                                 screen (this page's wrappers scroll, so sticky cannot hold); the
                                 spacer keeps the buttons reachable. -->
                            <ValueNotice kind="resource" placement="fixed" />
                        </div>
                    </div>
                </div>
            </div>
        {:else if data.alld?.archived == true}
            <div class="text-center pt-14">
                <h1 class="text-barbi sm:text-xl my-5">{$t('pages.availResource.mand')}</h1>
                {#if page?.data.tok != false}
                    <a href="/lev" class="text-lturk hover:text-barbi hover:border-barbi border border-gold rounded-xl px-4 py-2 sm:text-xl">{$t('pages.availResource.tolev')}</a>
                {:else}
                    <div class="w-screen">
                        <div class="w-1/2 mx-auto border border-barbi button-bronze">
                            <h3 class="font-bold text-2xl p-2">{$t('pages.availResource.info')}</h3>
                            <div class="flex flex-row flex-auto justify-between">
                                <button class=" m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink text-gold hover:text-barbi font-bold py-2 px-4" onclick={reg}>{$t('pages.availResource.registratio')}</button>
                                <button class="m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink text-gold hover:text-barbi font-bold py-2 px-4" onclick={login}>{$t('pages.availResource.logi')}</button>
                            </div>
                        </div>
                    </div>
                {/if}
            </div>
        {:else}
            <div class="text-center pt-14">
                <h3 class="text-barbi sm:text-xl my-5">{$t('pages.availResource.error')}</h3>
                {#if page.data.tok != false}
                    <a href="/lev" class="text-lturk hover:text-barbi hover:border-barbi border border-gold rounded-xl px-4 py-2 sm:text-xl">{$t('pages.availResource.tolev')}</a>
                {:else}
                    <div class="w-screen">
                        <div class="w-1/2 mx-auto border border-barbi button-bronze">
                            <h1 class=" font-bold text-2xl p-2">{$t('pages.availResource.info')}</h1>
                            <div class="flex flex-row flex-auto justify-between">
                                <button class=" m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink text-gold hover:text-barbi font-bold py-2 px-4" onclick={reg}>{$t('pages.availResource.registratio')}</button>
                                <button class="m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink text-gold hover:text-barbi font-bold py-2 px-4" onclick={login}>{$t('pages.availResource.logi')}</button>
                            </div>
                        </div>
                    </div>
                {/if}
            </div>
        {/if}
    {:else}
        <div class="text-center pt-14">
            <h3 class="text-barbi sm:text-xl my-5">{$t('pages.availResource.error')}</h3>
            {#if page.data.tok != false}
                <a href="/lev" class="text-lturk hover:text-barbi hover:border-barbi border border-gold rounded-xl px-4 py-2 sm:text-xl">{$t('pages.availResource.tolev')}</a>
            {:else}
                <div class="w-screen">
                    <div class="w-1/2 mx-auto border border-barbi button-bronze">
                        <h1 class=" font-bold text-2xl p-2">{$t('pages.availResource.info')}</h1>
                        <div class="flex flex-row flex-auto justify-between">
                            <button class=" m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink text-gold hover:text-barbi font-bold py-2 px-4" onclick={reg}>{$t('pages.availResource.registratio')}</button>
                            <button class="m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink text-gold hover:text-barbi font-bold py-2 px-4" onclick={login}>{$t('pages.availResource.logi')}</button>
                        </div>
                    </div>
                </div>
            {/if}
        </div>
    {/if}
{/await} 
