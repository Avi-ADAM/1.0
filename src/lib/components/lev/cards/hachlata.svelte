<script>
  import { useFormatMoney } from '$lib/money/context.svelte';
  import Money from '$lib/components/money/Money.svelte';
  import { isRtl } from '$lib/translations';
  import { t } from '$lib/translations';
  import { get } from 'svelte/store';
  import { msLeft } from '$lib/stores/clock.svelte';
  import Lev from '../../../celim/lev.svelte';
  import { lang } from '$lib/stores/lang.js';
  import { formatTime } from '../utils';
  import Lowbtn from '$lib/celim/lowbtn.svelte';
  import No from '../../../celim/no.svelte';
  import { isMobileOrTablet } from '$lib/utilities/device';
  import CardHeader from './CardHeader.svelte';
  import VoteStatusDisplay from './VoteStatusDisplay.svelte';
  import VersionHistory from '$lib/components/conf/VersionHistory.svelte';
  import { getProjectData } from '$lib/stores/projectStore.js';
  import RichText from '$lib/celim/ui/richText.svelte';
  import QuestionVersion from '../QuestionVersion.svelte';
  import ProposedChanges from '$lib/components/plugins/ProposedChanges.svelte';
  import { standingOrder } from '$lib/decision/rounds';

  /**
   * @typedef {Object} Props
   * @property {boolean} [low]
   * @property {boolean} [isVisible]
   * @property {any} [projectName]
   * @property {any} [src]
   * @property {any} [src2]
   * @property {any} [openmissionName]
   * @property {any} [missionDetails]
   * @property {any} [useraplyname]
   * @property {any} [noofusersNo]
   * @property {any} [noofusersOk]
   * @property {any} [noofusersWaiting]
   * @property {any} [deadline]
   * @property {any} [spdata]
   * @property {any} [kind]
   * @property {any} [price]
   * @property {boolean} [already]
   * @property {any} [timegramaDate]
   * @property {string} [glowColor]
   * @property {(payload: { x: any }) => void} [onHover]
   * @property {(payload: { alr: any }) => void} [onAgree]
   * @property {(payload: { alr: any }) => void} [onDecline]
   * @property {{ focus: string, hue: string | null, hue2: string | null, cover: string | null } | null} [lookProposal]
   * @property {string} [previewHref]
   * @property {import('$lib/plugins/types').PluginChange[] | null} [toolChanges] - kind 'plugin': the steps of the proposal
   * @property {import('$lib/plugins/types').Toolset | null} [toolset] - kind 'plugin': the rikma's tools, to name and describe one of its own
   * @property {import('$lib/decision/question').Question | null} [question] - kind 'question': what a tool or a site asked
   * @property {boolean} [counterable]
   * @property {{ requesterId: any, requesterName: string, sheirutName: string, sheirutDescrip: string } | null} [askwant]
   * @property {any} [onNegotiate]
   * @property {any} [onChat]
   * @property {any} [projectId]
   * @property {any} [users]
   * @property {any} [activeOrder]
   * @property {any} [onProj]
   * @property {any} [saleClaim]
   * @property {any} [currentValue]
   * @property {any} [newValue]
   */

  /** @type {Props} */
  let {
    low = false,
    isVisible = false,
    projectName,
    src,
    src2,
    openmissionName,
    missionDetails,
    useraplyname,
    noofusersNo,
    noofusersOk,
    noofusersWaiting,
    deadline,
    spdata,
    kind,
    price,
    already = $bindable(false),
    timegramaDate,
    glowColor = 'green', // כפי שהוגדר במסמך
    onHover,
    onAgree,
    onDecline,
    onNegotiate,
    onChat,
    projectId,
    users = [],
    activeOrder = 0,
    onProj,
    /** @type {any} bilateral saleClaim payload (reporter/holder, standing round, negom) */
    saleClaim = null,
    /** @type {{ requesterId: any, requesterName: string, sheirutName: string, sheirutDescrip: string } | null} kind 'askwants': who asks to receive which service */
    askwant = null,
    /** @type {string} current value of the project field being changed */
    currentValue = '',
    /** @type {string} proposed new value */
    newValue = '',
    /** @type {{ focus: string, hue: string | null, hue2: string | null, cover: string | null } | null} kind 'look': the proposal at a glance */
    lookProposal = null,
    /** @type {string} kind 'look': the public page rendered in the proposed look (members only) */
    previewHref = '',
    toolChanges = null,
    toolset = null,
    question = null,
    /** @type {boolean} a settings proposal answered with another version, never a no (PLAN_NEGOTIATION_EVERYWHERE N2) */
    counterable = false,
  } = $props();
  const fmtMoney = useFormatMoney();
  // A field like the rikma's description is stored as rich-text HTML: render
  // it, don't print its tags.
  const looksLikeHtml = (/** @type {unknown} */ v) => typeof v === 'string' && /<[a-z][^>]*>/i.test(v);
  let isRichValue = $derived(looksLikeHtml(currentValue) || looksLikeHtml(newValue));

  let user_1s = $derived.by(() => {
    return getProjectData(projectId, 'us') || [];
  });

  // saleClaim is bilateral: only the reporter + claimed holder are participants,
  // and the standing round (not order 0) is the "active" version. Restrict the
  // avatars/counts to those two so the reporter's original claim reads as an
  // approval of the standing round rather than an "old version" vote.
  let displayMembers = $derived.by(() => {
    if (kind !== 'saleClaim' || !saleClaim) return user_1s;
    const ids = new Set(
      [String(saleClaim.reporterId ?? ''), String(saleClaim.holderId ?? '')].filter(Boolean)
    );
    return (user_1s || []).filter((m) => ids.has(String(m.id)));
  });
  let effectiveActiveOrder = $derived(
    kind === 'saleClaim' ? (saleClaim?.standingOrder ?? 1) : counterable ? standingOrder(users) : activeOrder
  );

  // A missing translation resolves to the key itself (`headers.stipendProgram`),
  // not to '' — so `$t(…) || kind` would print the key at the top of the card.
  let cardTypeLabel = $derived.by(() => {
    const label = $t(`headers.${kind}`);
    return label && label !== `headers.${kind}` ? label : kind;
  });

  // Prefer the standing round; fall back to the sale's own values (current) so
  // the numbers still render even if only `current` arrived.
  let saleClaimQty = $derived(Number(saleClaim?.standing?.hm ?? saleClaim?.current?.unit ?? 0));
  let saleClaimPrice = $derived(
    Number(
      saleClaim?.standing?.price ??
        (saleClaim?.current?.unit && Number(saleClaim.current.unit) !== 0
          ? Number(saleClaim.current.in) / Number(saleClaim.current.unit)
          : saleClaim?.current?.in) ??
        0
    )
  );
  let saleClaimTotal = $derived(
    saleClaim?.standing?.hm != null && saleClaim?.standing?.price != null
      ? Number(saleClaim.standing.hm) * Number(saleClaim.standing.price)
      : Number(saleClaim?.current?.in ?? saleClaimQty * saleClaimPrice)
  );
  // Start/finish dates and a free-text note are also part of the renegotiable
  // version (negom.sqadualed / sqadualedf / notes), falling back to the sale.
  let saleClaimStart = $derived(saleClaim?.standing?.sqadualed ?? saleClaim?.current?.startDate ?? null);
  let saleClaimFinish = $derived(saleClaim?.standing?.sqadualedf ?? saleClaim?.current?.finishDate ?? null);
  let saleClaimNote = $derived(saleClaim?.standing?.notes ?? saleClaim?.current?.note ?? '');
  const fmtDate = (d) => {
    if (!d) return '';
    try {
      return new Date(d).toLocaleDateString($lang);
    } catch {
      return String(d);
    }
  };

  // ── Version history (side-by-side negom rounds) ───────────────────────────
  // The ping-pong of a saleClaim is round 1 (the original report) followed by
  // one negom entry per precision round. We rebuild each round's full value set
  // and hand it to <VersionHistory> so both parties can read the whole
  // negotiation trail at a glance and see exactly what each round changed.
  // Proposer per round is read off the decision's `vots` (order = round), with a
  // sensible fallback (round 1 = reporter, then the sides alternate).
  const proposerNameForOrder = (order) => {
    const reporter = saleClaim?.reporterName || (saleClaim?.reporterId ?? '');
    const holder = saleClaim?.holderName || (saleClaim?.holderId ?? '');
    if (order <= 1) return reporter;
    const vot = (saleClaim?.vots ?? []).find(
      (v) => Number(v?.order) === Number(order) && v?.what
    );
    const vid = String(
      vot?.users_permissions_user?.data?.id ?? vot?.ide ?? ''
    );
    if (vid && vid === String(saleClaim?.reporterId)) return reporter;
    if (vid && vid === String(saleClaim?.holderId)) return holder;
    // Fallback: rounds alternate; the holder usually counters first (round 2).
    return order % 2 === 0 ? holder : reporter;
  };

  const saleClaimVersions = $derived.by(() => {
    if (!saleClaim) return [];
    const negom = saleClaim.negom ?? [];
    if (negom.length === 0) return []; // nothing to compare yet — single block shown
    const cur = saleClaim.current ?? {};
    const round1Price =
      cur.unit && Number(cur.unit) !== 0
        ? Number(cur.in) / Number(cur.unit)
        : Number(cur.in ?? 0);
    // Raw, comparable value tuples for every round.
    const raw = [
      {
        order: 1,
        hm: Number(cur.unit ?? 0),
        price: round1Price,
        start: cur.startDate ?? null,
        finish: cur.finishDate ?? null,
        notes: cur.note ?? ''
      },
      ...negom.map((n, i) => ({
        order: i + 2,
        hm: n?.hm != null ? Number(n.hm) : null,
        price: n?.price != null ? Number(n.price) : null,
        start: n?.sqadualed ?? null,
        finish: n?.sqadualedf ?? null,
        notes: n?.notes ?? ''
      }))
    ];
    const money = (n) =>
      n == null || Number.isNaN(Number(n)) ? '—' : fmtMoney(n);
    return raw.map((r, i) => {
      const prev = i > 0 ? raw[i - 1] : null;
      const total = r.hm != null && r.price != null ? r.hm * r.price : null;
      const prevTotal =
        prev && prev.hm != null && prev.price != null ? prev.hm * prev.price : null;
      const isCurrent = r.order === (saleClaim.standingOrder ?? raw.length);
      return {
        title:
          r.order === 1
            ? get(t)('lev.hachlata.theClaim')
            : `${get(t)('lev.hachlata.roundWord')} ${r.order}`,
        by: proposerNameForOrder(r.order),
        current: isCurrent,
        fields: [
          {
            label: get(t)('lev.hachlata.qty'),
            value: r.hm ?? '—',
            changed: prev != null && Number(prev.hm) !== Number(r.hm)
          },
          {
            label: get(t)('lev.hachlata.unitShort'),
            value: money(r.price),
            changed: prev != null && Number(prev.price) !== Number(r.price)
          },
          {
            label: get(t)('lev.hachlata.total'),
            value: money(total),
            emphasize: true,
            changed: prev != null && Number(prevTotal) !== Number(total)
          },
          {
            label: get(t)('lev.hachlata.start'),
            value: fmtDate(r.start) || '—',
            changed: prev != null && (prev.start ?? '') !== (r.start ?? '')
          },
          {
            label: get(t)('lev.hachlata.finish'),
            value: fmtDate(r.finish) || '—',
            changed: prev != null && (prev.finish ?? '') !== (r.finish ?? '')
          },
          {
            label: get(t)('lev.hachlata.note'),
            value: r.notes || '—',
            changed: prev != null && (prev.notes ?? '') !== (r.notes ?? '')
          }
        ]
      };
    });
  });

  // Was `setInterval(…, 1)` with no clearInterval — one leaking 1ms timer per
  // mounted card. Now a single shared 100ms clock drives every countdown on the
  // page; `precise` keeps the tenths digit animating exactly as before. The
  // timegrama's date is the deadline itself: the server's clock settles at it.
  let zman = $derived(msLeft(timegramaDate, { precise: true }));
  // Nobody has approved what a site asked yet, so running out of time decides nothing.
  let clockRuns = $derived(kind !== 'question' || !!noofusersOk);


  function hover(x) {
    onHover?.({ x: x });
  }
  function agree(alr) {
    already = true;
    onAgree?.({ alr: alr });
  }
  function decline(alr) {
    already = true;
    onDecline?.({ alr: alr });
  }
  function negotiate() {
    // No absolute "no" for a saleClaim — refine via negotiation instead.
    onNegotiate?.();
  }
  function chat() {
    // Clarify/deep-discuss with the other party via the decision's forum.
    onChat?.();
  }
  function linke(t) {
    console.log(t);
  }
</script>

<div
  dir={$isRtl ? 'rtl' : 'ltr'}
  style="overflow-y:auto"
  class="d {isMobileOrTablet()
    ? 'w-full h-full'
    : 'w-[90%] h-[90%]'} lg:w-[90%] {isVisible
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
        : '2, 255, 187'}
>
  <!-- Header Section -->
  <CardHeader
    logoSrc={src}
    {projectName}
    cardType={cardTypeLabel}
    cardTitle={kind === 'askwants' && askwant?.sheirutName
      ? askwant.sheirutName
      : kind === 'sheirutpends' &&
    spdata?.sheirut?.data?.attributes?.name
      ? spdata.sheirut.data.attributes.name
      : openmissionName?.length > 0
        ? openmissionName
        : ''}
    {glowColor}
  >
    {#snippet voteSummary()}
      {#if !isMobileOrTablet() && displayMembers && displayMembers.length > 0}
        <div
          class="bg-white/70 dark:bg-gray-900/50 backdrop-blur-sm rounded-xl px-3 py-1.5 shadow-sm"
        >
          <VoteStatusDisplay
            compact
            votes={users || []}
            members={displayMembers}
            activeOrder={effectiveActiveOrder}
          />
        </div>
      {/if}
    {/snippet}
  </CardHeader>

  <!-- Timer Bar -->
  {#if clockRuns}
  <div
    class="bg-gray-50 dark:bg-gray-900/60 border-b border-gray-100 dark:border-gray-700 py-2 flex justify-center items-center"
  >
    <span
      role="contentinfo"
      aria-label={$t('lev.cards.common.timero')}
      class="text-barbi dark:text-mpink text-xl sm:text-2xl drop-shadow-sm tracking-widest"
      style:font-family="Digital"
      onmouseenter={() => hover($t('lev.cards.common.timero'))}
      onmouseleave={() => hover('0')}
    >
      {formatTime(zman)}
    </span>
  </div>
  {/if}

  <!-- Content Area -->
  <div
    class="d bg-white dark:bg-slate-800 transition-all duration-300 p-4 flex-1 overflow-y-auto flex flex-col space-y-4"
  >
    {#if kind == 'sheirutpends'}
      <div
        class="space-y-3 bg-gray-100 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700"
      >
        <p class="text-gray-800 dark:text-gray-200 font-bold text-lg">
          {spdata.sheirut.data.attributes.descrip}
        </p>
        <div class="flex flex-col gap-2">
          <h5
            class="text-barbi dark:text-mpink font-bold flex items-center gap-2"
          >
            <span>⚙️</span>
            {spdata.sheirut.data.attributes.oneTime
              ? $t('lev.cards.hachlata.monthly')
              : $t('lev.cards.hachlata.oneTime')}
          </h5>
          <h5
            class="text-barbi dark:text-mpink font-bold flex items-center gap-2"
          >
            <span>🧮</span>
            {spdata.sheirut.data.attributes.equaliSplited
              ? $t('lev.cards.hachlata.subscription')
              : $t('lev.cards.hachlata.splitEqually')}
          </h5>
        </div>
      </div>
    {:else if kind === 'askwants'}
      <div
        class="space-y-3 bg-gray-100 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700"
      >
        <p class="text-gray-800 dark:text-gray-200 font-bold text-lg">
          {askwant?.requesterName
            ? $t('lev.cards.hachlata.askwantWho', { name: askwant.requesterName })
            : $t('lev.cards.hachlata.askwantWhoAnon')}
        </p>
        {#if askwant?.sheirutDescrip}
          <p class="text-gray-700 dark:text-gray-300">{askwant.sheirutDescrip}</p>
        {/if}
        <p class="text-sm text-gray-600 dark:text-gray-400">
          {$t('lev.cards.hachlata.askwantRule')}
        </p>
      </div>
    {:else if kind === 'saleClaim'}
      <!-- Bilateral sale-holder consent: show the version currently on the
           table (last negom round, or the original claim for round 1). -->
      <div
        class="space-y-3 bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
            {$t('lev.hachlata.moneyHeldBy')}
          </span>
          <span class="text-sm font-bold text-gray-800 dark:text-gray-100">
            {saleClaim?.holderName || '—'}
          </span>
        </div>
        {#if saleClaim?.productName}
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              {$t('lev.hachlata.product')}
            </span>
            <span class="text-sm text-gray-800 dark:text-gray-100">{saleClaim.productName}</span>
          </div>
        {/if}

        {#if saleClaimVersions.length > 0}
          <!-- A negotiation trail exists: show every round side-by-side so both
               parties can read what each precision changed. -->
          <div class="pt-2 border-t border-gray-200 dark:border-gray-700">
            <VersionHistory
              versions={saleClaimVersions}
              label={$t('lev.hachlata.precisionHistory')}
            />
          </div>
        {:else}
        <div class="flex flex-col gap-2 pt-2 border-t border-gray-200 dark:border-gray-700">
          <span class="text-xs font-semibold text-barbi dark:text-mpink uppercase tracking-wide flex items-center gap-1">
            <span>🧾</span>
            {(saleClaim?.standingOrder ?? 1) > 1
              ? `${$t('lev.hachlata.onTheTablePrefix')} (${$t('lev.hachlata.roundWord')} ${saleClaim?.standingOrder})`
              : $t('lev.hachlata.theClaim')}
          </span>
          <div class="grid grid-cols-3 gap-2 text-center">
            <div class="bg-white dark:bg-gray-800 rounded-lg py-2 border border-gray-200 dark:border-gray-600">
              <div class="text-[10px] text-gray-500 dark:text-gray-400">{$t('lev.hachlata.qty')}</div>
              <div class="font-bold text-gray-800 dark:text-gray-100">{saleClaimQty}</div>
            </div>
            <div class="bg-white dark:bg-gray-800 rounded-lg py-2 border border-gray-200 dark:border-gray-600">
              <div class="text-[10px] text-gray-500 dark:text-gray-400">{$t('lev.hachlata.unitPrice')}</div>
              <div class="font-bold text-gray-800 dark:text-gray-100"><Money amount={saleClaimPrice} {projectId} /></div>
            </div>
            <div class="bg-barbi/5 dark:bg-mpink/10 rounded-lg py-2 border border-barbi/30 dark:border-mpink/30">
              <div class="text-[10px] text-gray-500 dark:text-gray-400">{$t('lev.hachlata.total')}</div>
              <div class="font-extrabold text-barbi dark:text-mpink"><Money amount={saleClaimTotal} {projectId} /></div>
            </div>
          </div>

          {#if saleClaimStart || saleClaimFinish}
            <div class="grid grid-cols-2 gap-2 text-center pt-1">
              <div class="bg-white dark:bg-gray-800 rounded-lg py-2 border border-gray-200 dark:border-gray-600">
                <div class="text-[10px] text-gray-500 dark:text-gray-400">{$t('lev.hachlata.start')}</div>
                <div class="text-sm text-gray-800 dark:text-gray-100">{fmtDate(saleClaimStart) || '—'}</div>
              </div>
              <div class="bg-white dark:bg-gray-800 rounded-lg py-2 border border-gray-200 dark:border-gray-600">
                <div class="text-[10px] text-gray-500 dark:text-gray-400">{$t('lev.hachlata.finish')}</div>
                <div class="text-sm text-gray-800 dark:text-gray-100">{fmtDate(saleClaimFinish) || '—'}</div>
              </div>
            </div>
          {/if}

          {#if saleClaimNote}
            <div class="pt-1">
              <div class="text-[10px] text-gray-500 dark:text-gray-400 mb-1">{$t('lev.hachlata.note')}</div>
              <div class="text-sm text-gray-800 dark:text-gray-100 bg-white dark:bg-gray-800 rounded-lg p-2 border border-gray-200 dark:border-gray-600 whitespace-pre-wrap">{saleClaimNote}</div>
            </div>
          {/if}
        </div>
        {/if}
      </div>
    {:else if kind === 'look' && (lookProposal || previewHref)}
      <!-- PLAN_RIKMA_SUBDOMAINS: a look is judged by looking at it. -->
      <div class="space-y-3 bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
        {#if lookProposal}
          <div class="flex items-center gap-3">
            {#if lookProposal.cover}
              <img src={lookProposal.cover} alt="" class="w-14 h-10 rounded-lg object-cover" />
            {/if}
            {#if lookProposal.hue}
              <span class="w-8 h-8 rounded-full border border-black/10" style:background={lookProposal.hue}></span>
            {/if}
            {#if lookProposal.hue2}
              <span class="w-8 h-8 rounded-full border border-black/10" style:background={lookProposal.hue2}></span>
            {/if}
            <span class="text-sm text-gray-700 dark:text-gray-200">{$t(`rikmaLook.focus.${lookProposal.focus}`)}</span>
          </div>
        {:else}
          <p class="text-sm text-gray-700 dark:text-gray-200">{$t('rikmaLook.card.backToClassic')}</p>
        {/if}
        {#if previewHref}
          <a
            href={previewHref}
            target="_blank"
            rel="noopener"
            class="inline-block text-sm font-semibold text-barbi dark:text-mpink underline"
          >
            {$t('rikmaLook.card.preview')}
          </a>
        {/if}
      </div>
    {:else if kind === 'plugin' && toolChanges}
      <!-- PLAN_PLUGINS: the steps are answered together, so they are shown together. -->
      {#if toolChanges.length}
        <ProposedChanges changes={toolChanges} {toolset} {projectId} />
        {#if toolChanges.some((c) => c.op === 'off')}
          <p class="text-xs text-gray-600 dark:text-gray-400">{$t('moach.tools.commitmentsStay')}</p>
        {/if}
      {:else}
        <p class="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700 text-sm text-gray-800 dark:text-gray-100">
          {$t('moach.tools.change.none')}
        </p>
      {/if}
    {:else if kind === 'question' && question}
      <div class="bg-gray-50 dark:bg-gray-900/50 text-gray-800 dark:text-gray-100 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
        <QuestionVersion {question} />
        {#if !noofusersOk}<p class="mt-3 text-xs text-gray-600 dark:text-gray-400">{$t('lev.question.needsFirst')}</p>{/if}
      </div>
    {:else if kind === 'event' && (newValue || previewHref)}
      <!-- PLAN_EVENTS_WEBINARS: a page in the rikma's name is judged by reading it. -->
      <div class="space-y-3 bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
        <p class="text-sm text-gray-700 dark:text-gray-200">{$t('lev.hachlata.eventIntro')}</p>
        {#if newValue}
          <p class="text-base font-semibold text-gray-900 dark:text-gray-100">{newValue}</p>
        {/if}
        {#if previewHref}
          <a
            href={previewHref}
            target="_blank"
            rel="noopener"
            class="inline-block text-sm font-semibold text-barbi dark:text-mpink underline"
          >
            {$t('lev.hachlata.eventPreview')}
          </a>
        {/if}
      </div>
    {:else if kind !== 'sheirutpends' && kind !== 'pic' && kind !== 'askwants' && (currentValue || newValue)}
      <!-- Generic before/after display for text-based decision kinds -->
      <div
        class="space-y-3 bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-200 dark:border-gray-700"
      >
        {#if kind === 'vallueles'}
          <!-- Removing values: show what will be removed -->
          <div class="flex flex-col gap-1">
            <span class="text-xs font-semibold text-red-500 dark:text-red-400 uppercase tracking-wide flex items-center gap-1">
              <span>🗑️</span>
              {$t('lev.hachlata.willBeRemoved')}
            </span>
            <p class="text-gray-700 dark:text-gray-200 text-sm bg-red-50 dark:bg-red-900/20 px-3 py-2 rounded-lg border border-red-200 dark:border-red-800">
              {currentValue}
            </p>
          </div>
        {:else if kind === 'vallueadd'}
          <!-- Adding values: show what will be added -->
          <div class="flex flex-col gap-1">
            <span class="text-xs font-semibold text-green-600 dark:text-green-400 uppercase tracking-wide flex items-center gap-1">
              <span>➕</span>
              {$t('lev.hachlata.willBeAdded')}
            </span>
            <p class="text-gray-700 dark:text-gray-200 text-sm bg-green-50 dark:bg-green-900/20 px-3 py-2 rounded-lg border border-green-200 dark:border-green-800">
              {newValue}
            </p>
          </div>
        {:else if kind === 'playbook'}
          <!-- A playbook is long, multi-line text: shown whole, scrollable, never struck through (PLAN_AGENT_WORK AW2) -->
          {#if currentValue}
            <details class="flex flex-col gap-1">
              <summary class="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide cursor-pointer">
                📌 {$t('lev.hachlata.current')}
              </summary>
              <p dir="auto" class="mt-1 text-gray-600 dark:text-gray-400 text-sm bg-white dark:bg-gray-800 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 whitespace-pre-line max-h-48 overflow-y-auto">
                {currentValue}
              </p>
            </details>
          {/if}
          <div class="flex flex-col gap-1">
            <span class="text-xs font-semibold text-barbi dark:text-mpink uppercase tracking-wide flex items-center gap-1">
              <span>✨</span>
              {$t('lev.hachlata.proposed')}
            </span>
            <p dir="auto" class="text-gray-800 dark:text-gray-100 text-sm bg-barbi/5 dark:bg-mpink/10 px-3 py-2 rounded-lg border border-barbi/30 dark:border-mpink/30 whitespace-pre-line max-h-72 overflow-y-auto">
              {newValue}
            </p>
          </div>
        {:else if isRichValue}
          <!-- Rich-text fields (e.g. the rikma's description): rendered, not struck through -->
          {#if currentValue}
            <div class="flex flex-col gap-1">
              <span class="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide flex items-center gap-1">
                <span>📌</span>
                {$t('lev.hachlata.current')}
              </span>
              <div class="text-gray-600 dark:text-gray-400 text-sm bg-white dark:bg-gray-800 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 opacity-70 max-h-48 overflow-y-auto">
                <RichText outpot={currentValue} editable={false} sml={true} />
              </div>
            </div>
          {/if}
          {#if newValue}
            <div class="flex items-center justify-center text-barbi dark:text-mpink text-lg my-1">↓</div>
            <div class="flex flex-col gap-1">
              <span class="text-xs font-semibold text-barbi dark:text-mpink uppercase tracking-wide flex items-center gap-1">
                <span>✨</span>
                {$t('lev.hachlata.proposed')}
              </span>
              <div class="text-gray-800 dark:text-gray-100 text-sm bg-barbi/5 dark:bg-mpink/10 px-3 py-2 rounded-lg border border-barbi/30 dark:border-mpink/30 max-h-72 overflow-y-auto">
                <RichText outpot={newValue} editable={false} sml={true} />
              </div>
            </div>
          {/if}
        {:else}
          <!-- Before → After display for all other kinds -->
          {#if currentValue}
            <div class="flex flex-col gap-1">
              <span class="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide flex items-center gap-1">
                <span>📌</span>
                {$t('lev.hachlata.current')}
              </span>
              <p class="text-gray-600 dark:text-gray-400 text-sm bg-white dark:bg-gray-800 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-600 line-through opacity-70 break-all">
                {currentValue}
              </p>
            </div>
          {/if}
          {#if newValue}
            <div class="flex items-center justify-center text-barbi dark:text-mpink text-lg my-1">↓</div>
            <div class="flex flex-col gap-1">
              <span class="text-xs font-semibold text-barbi dark:text-mpink uppercase tracking-wide flex items-center gap-1">
                <span>✨</span>
                {$t('lev.hachlata.proposed')}
              </span>
              <p class="text-gray-800 dark:text-gray-100 text-sm bg-barbi/5 dark:bg-mpink/10 px-3 py-2 rounded-lg border border-barbi/30 dark:border-mpink/30 font-medium break-all">
                {newValue}
              </p>
            </div>
          {/if}
        {/if}
      </div>
    {:else if kind !== 'sheirutpends' && kind !== 'pic' && kind !== 'askwants' && !currentValue && !newValue}
      <!-- Loading state for text-based kinds before data arrives -->
      <div class="flex items-center justify-center py-6 text-gray-400 dark:text-gray-500">
        <svg class="animate-spin h-5 w-5 ms-2" viewBox="0 0 24 24" fill="none">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
        </svg>
        <span class="text-sm">{$t('lev.hachlata.loadingDetails')}</span>
      </div>
    {:else if kind == 'pic'}
      <div
        class="w-full flex justify-center items-center py-4 bg-gray-50 dark:bg-gray-900/30 rounded-xl"
      >
        <!-- SVG Code remains identical to original for safety, wrapped nicely -->
        <div class="w-full sm:w-3/4 lg:w-1/2">
          <svg
            class="scale-110"
            height="100%"
            width="100%"
            version="1.1"
            id="desLayer_1"
            x="0px"
            y="0px"
            viewBox="1194.702695 779.45875 162.446096 162.190653"
            enable-background="new 0 0 2103.3203 1667.9167"
            xmlns="http://www.w3.org/2000/svg"
            xmlns:xlink="http://www.w3.org/1999/xlink"
          >
            <defs>
              <bx:grid x="-23.43558" y="159.787667" width="100" height="100"
              ></bx:grid>
              <linearGradient id="deslinearGradient4172">
                <stop
                  style="stop-opacity: 1; stop-color: rgb(105, 197, 209);"
                  offset="0"
                  id="desstop4174"
                />
                <stop offset="0.083" style="stop-color: rgb(255, 172, 64);" />
                <stop offset="0.181" style="stop-color: rgb(107, 99, 228);" />
                <stop offset="0.307" style="stop-color: rgb(228, 105, 250);" />
                <stop offset="0.517" style="stop-color: rgb(255, 255, 255);" />
                <stop offset="0.669" style="stop-color: rgb(242, 133, 220);" />
                <stop offset="0.915" style="stop-color: rgb(47, 225, 184);" />
                <stop
                  style="stop-opacity: 0; stop-color: rgb(16, 255, 191);"
                  offset="1"
                  id="desstop4176"
                />
              </linearGradient>
              <path
                id="destext-path-0"
                d="M 262.9292457252741 724.03125 Q 374.44947788864374 615.765625 485.9697100520134 724.03125"
              />
              <path
                id="destext-path-1"
                d="M 229.6546981483698 748.2107315063477 Q 374.4493424668908 640.0388565063477 519.2439867854118 748.2107315063477"
              />
              <linearGradient id="desgradient-8">
                <stop offset="0" style="stop-color: rgb(65, 21, 136);" />
                <stop offset="0.2072" style="stop-color: rgb(255, 163, 4);" />
                <stop offset="0.4213" style="stop-color: rgb(161, 254, 208);" />
                <stop offset="0.641" style="stop-color: rgb(255, 255, 255);" />
                <stop offset="0.7258" style="stop-color: rgb(255, 199, 253);" />
                <stop offset="1" style="stop-color: #4bc0c8;" />
              </linearGradient>
              <linearGradient
                id="desgradient-8-0"
                gradientUnits="userSpaceOnUse"
                x1="-11.410587"
                y1="-74.731157"
                x2="-11.410587"
                y2="125.268835"
                gradientTransform="matrix(-0.754888680208, -0.655853626728, 0.701070978292, -0.790485016248, -26.552696643615, 20.378790698498)"
                xlink:href="#desgradient-8"
              />
              <linearGradient
                id="desgradient-8-1"
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1="-80"
                x2="0"
                y2="80"
                gradientTransform="matrix(0.726894335271, 0.686750080346, -0.804564100907, 0.856592964427, -11.269566742122, 8.384562548277)"
                xlink:href="#desgradient-8"
              />
              <linearGradient
                id="deslinearGradient4172-2"
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1="-80"
                x2="0"
                y2="80"
                xlink:href="#deslinearGradient4172"
              />
              <linearGradient
                id="deslinearGradient4172-4"
                gradientUnits="userSpaceOnUse"
                x1="0"
                y1="-100"
                x2="0"
                y2="100"
                xlink:href="#deslinearGradient4172"
              />
              <linearGradient
                x1="-0.028894"
                x2="-0.028894"
                y1="-0.221767"
                y2="0.778233"
                id="desgradient-0"
                gradientTransform="matrix(-0.223797066, 2.807657279324, -0.735254724459, -0.142553470129, 0.630090949504, 0.682546054271)"
              >
                <stop offset="0" style="stop-color: rgb(254, 172, 94);" />
                <stop offset="0.2037" style="stop-color: rgb(231, 7, 252);" />
                <stop offset="0.5881" style="stop-color: rgb(255, 255, 255);" />
                <stop offset="1" style="stop-color: rgb(75, 192, 200);" />
              </linearGradient>
              <linearGradient
                x1="0"
                x2="0"
                y1="0"
                y2="1"
                id="desgradient-19"
                gradientTransform="matrix(0.999989392915, -0.00690363767, -7.381e-9, 1.392766101665, 0.508886933327, 0.051793377846)"
              >
                <stop offset="0" style="stop-color: rgb(105, 197, 209);" />
                <stop offset="0.083" style="stop-color: rgb(255, 172, 64);" />
                <stop offset="0.181" style="stop-color: rgb(107, 99, 228);" />
                <stop offset="0.307" style="stop-color: rgb(228, 105, 250);" />
                <stop offset="0.517" style="stop-color: rgb(255, 255, 255);" />
                <stop offset="0.669" style="stop-color: rgb(242, 133, 220);" />
                <stop offset="0.915" style="stop-color: rgb(47, 225, 184);" />
                <stop
                  offset="1"
                  style="stop-color: rgb(16, 255, 191); stop-opacity: 0"
                />
              </linearGradient>
              <linearGradient
                id="desgradient-8-2"
                gradientUnits="userSpaceOnUse"
                x1="62.5"
                y1="100"
                x2="62.5"
                y2="124"
                xlink:href="#desgradient-8"
              />
              <linearGradient
                id="desgradient-8-3"
                gradientUnits="userSpaceOnUse"
                x1="60.899998"
                y1="101.699997"
                x2="60.899998"
                y2="122.299995"
                xlink:href="#desgradient-8"
              />
              <linearGradient
                id="desgradient-8-4"
                gradientUnits="userSpaceOnUse"
                x1="58.896753"
                y1="104.634323"
                x2="58.896753"
                y2="113.276024"
                xlink:href="#desgradient-8"
              />
              <linearGradient
                id="desgradient-8-5"
                gradientUnits="userSpaceOnUse"
                x1="49.499998"
                y1="20.399998"
                x2="49.499998"
                y2="34.899998"
                xlink:href="#desgradient-8"
              />
              <linearGradient
                id="desgradient-8-6"
                gradientUnits="userSpaceOnUse"
                x1="79.39999"
                y1="4"
                x2="79.39999"
                y2="88.5"
                xlink:href="#desgradient-8"
              />
              <linearGradient
                id="desgradient-8-7"
                gradientUnits="userSpaceOnUse"
                x1="60.584377"
                y1="4.2"
                x2="60.584377"
                y2="88.504451"
                xlink:href="#desgradient-8"
              />
              <linearGradient
                id="desgradient-8-8"
                gradientUnits="userSpaceOnUse"
                x1="48.602041"
                y1="8.267158"
                x2="48.602041"
                y2="27.711257"
                xlink:href="#desgradient-8"
              />
              <linearGradient x1="0" x2="0" y1="0" y2="1" id="desgradient-2">
                <stop offset="0" style="stop-color: rgb(105, 197, 209);" />
                <stop offset="0.083" style="stop-color: rgb(255, 172, 64);" />
                <stop offset="0.181" style="stop-color: rgb(107, 99, 228);" />
                <stop offset="0.307" style="stop-color: rgb(228, 105, 250);" />
                <stop offset="0.4967" style="stop-color: rgb(255, 255, 255);" />
                <stop offset="0.669" style="stop-color: rgb(242, 133, 220);" />
                <stop offset="0.915" style="stop-color: rgb(47, 225, 184);" />
                <stop
                  offset="1"
                  style="stop-color: rgb(16, 255, 191); stop-opacity: 0"
                />
              </linearGradient>
              <linearGradient x1="0" x2="0" y1="0" y2="1" id="desgradient-3">
                <stop offset="0" style="stop-color: rgb(254, 172, 94);" />
                <stop offset="0.2037" style="stop-color: rgb(231, 7, 252);" />
                <stop offset="0.5881" style="stop-color: rgb(255, 255, 255);" />
                <stop offset="1" style="stop-color: rgb(75, 192, 200);" />
              </linearGradient>
              <linearGradient x1="0" x2="0" y1="0" y2="1" id="desgradient-4">
                <stop offset="0" style="stop-color: rgb(105, 197, 209);" />
                <stop offset="0.083" style="stop-color: rgb(255, 172, 64);" />
                <stop offset="0.181" style="stop-color: rgb(107, 99, 228);" />
                <stop offset="0.307" style="stop-color: rgb(228, 105, 250);" />
                <stop offset="0.517" style="stop-color: rgb(255, 255, 255);" />
                <stop offset="0.669" style="stop-color: rgb(242, 133, 220);" />
                <stop offset="0.915" style="stop-color: rgb(47, 225, 184);" />
                <stop
                  offset="1"
                  style="stop-color: rgb(16, 255, 191); stop-opacity: 0"
                />
              </linearGradient>
              <linearGradient
                gradientUnits="userSpaceOnUse"
                x1="1277.371582"
                y1="878.059692"
                x2="1277.371582"
                y2="915.86908"
                id="desgradient-1"
                gradientTransform="matrix(0.999842524528, 0.017750786617, -4.8996e-7, 0.817124962807, -0.436929970915, 144.130935668888)"
              >
                <stop offset="0" style="stop-color: rgb(254, 172, 94);" />
                <stop offset="0.2037" style="stop-color: rgb(231, 7, 252);" />
                <stop offset="0.7503" style="stop-color: rgb(255, 255, 255);" />
                <stop offset="1" style="stop-color: rgb(75, 192, 200);" />
              </linearGradient>
              <linearGradient
                gradientUnits="userSpaceOnUse"
                x1="1275.92572"
                y1="887.198853"
                x2="1275.92572"
                y2="918.401733"
                id="desgradient-10"
                gradientTransform="matrix(1.966910847481, -0.012811510475, 0.103871255342, 1.227695672948, -1325.221774444, -198.180313027092)"
              >
                <stop offset="0" style="stop-color: rgb(254, 172, 94);" />
                <stop offset="0.2037" style="stop-color: rgb(231, 7, 252);" />
                <stop offset="0.5881" style="stop-color: rgb(255, 255, 255);" />
                <stop offset="1" style="stop-color: rgb(75, 192, 200);" />
              </linearGradient>
              <linearGradient
                gradientUnits="userSpaceOnUse"
                x1="1213.250004"
                y1="793.897034"
                x2="1213.250004"
                y2="811.712948"
                id="desgradient-8-12"
                gradientTransform="matrix(0.99953350807, 0.023905547683, 0.051217046866, 3.148688275153, -40.09509024791, -1734.840653697257)"
                xlink:href="#desgradient-8"
              />
              <linearGradient
                gradientUnits="userSpaceOnUse"
                x1="1212.220001"
                y1="792.222473"
                x2="1212.220001"
                y2="811.472059"
                id="desgradient-5"
                gradientTransform="matrix(0.998129736518, -0.048505495716, -0.047405668989, 1.195203713433, 40.735545945283, -99.603026110877)"
              >
                <stop offset="0" style="stop-color: rgb(254, 172, 94);" />
                <stop offset="0.2037" style="stop-color: rgb(231, 7, 252);" />
                <stop offset="0.6763" style="stop-color: rgb(255, 255, 255);" />
                <stop offset="1" style="stop-color: rgb(75, 192, 200);" />
              </linearGradient>
              <radialGradient
                gradientUnits="userSpaceOnUse"
                cx="272.799042"
                cy="690.554321"
                r="14.029419"
                id="desgradient-6"
              >
                <stop offset="0" style="stop-color: rgb(105, 197, 209);" />
                <stop offset="0.083" style="stop-color: rgb(255, 172, 64);" />
                <stop offset="0.181" style="stop-color: rgb(107, 99, 228);" />
                <stop offset="0.307" style="stop-color: rgb(228, 105, 250);" />
                <stop offset="0.517" style="stop-color: rgb(255, 255, 255);" />
                <stop offset="0.669" style="stop-color: rgb(242, 133, 220);" />
                <stop offset="0.915" style="stop-color: rgb(47, 225, 184);" />
                <stop
                  offset="1"
                  style="stop-color: rgb(16, 255, 191); stop-opacity: 0"
                />
              </radialGradient>
              <linearGradient
                gradientUnits="userSpaceOnUse"
                x1="1212.219936"
                y1="792.332458"
                x2="1212.219936"
                y2="811.325251"
                id="desgradient-8-9"
                xlink:href="#desgradient-8"
              />
              <linearGradient
                gradientUnits="userSpaceOnUse"
                x1="1213.249935"
                y1="793.903076"
                x2="1213.249935"
                y2="811.70492"
                id="desgradient-8-10"
                xlink:href="#desgradient-8"
              />
            </defs>

            <g
              transform="matrix(-26.963636398315, -0.16880223155, 0.16880223155, -26.963636398315, 2040.875854492188, 769.663757324219)"
            />
            <path
              d="M 258.769635 678.009259 H 273.142181 L 263.421941 634.502746 L 286.828448 690.554332 L 263.421941 746.605918 L 273.142181 703.099404 H 258.769635 V 678.009259 Z"
              style="fill: url(#desgradient-0); stroke-linejoin: bevel; stroke-linecap: round; stroke: url(#desgradient-6); stroke-opacity: 0.15; stroke-width: 50px;"
              transform="matrix(0.015224737447, 0.999884096968, -0.999884097408, 0.015224708582, 1962.671874999992, 567.42761230469)"
            />
            <path
              d="M 1272.445046 869.363904 Q 1275.925773 868.86837 1279.4065 869.363904 L 1287.25665 870.481493 Q 1290.737377 870.977027 1293.616254 872.377948 L 1300.109042 875.537473 Q 1302.987919 876.938394 1304.767164 879.002469 L 1308.779927 883.657619 Q 1310.559171 885.721694 1310.931135 888.092027 L 1311.770031 893.437884 Q 1312.141994 895.808217 1311.042361 898.074955 L 1308.562336 903.187172 Q 1307.462703 905.45391 1305.081609 907.225113 L 1299.711484 911.219742 Q 1297.33039 912.990946 1294.079549 913.960357 L 1286.747866 916.14669 Q 1283.497025 917.116102 1279.938536 917.116102 L 1271.91301 917.116102 Q 1268.354521 917.116102 1265.10368 916.14669 L 1257.771997 913.960357 Q 1254.521156 912.990946 1252.140062 911.219742 L 1246.769937 907.225113 Q 1244.388843 905.45391 1243.28921 903.187172 L 1240.809185 898.074955 Q 1239.709552 895.808217 1240.081515 893.437884 L 1240.920411 888.092027 Q 1241.292375 885.721694 1243.071619 883.657619 L 1247.084382 879.002469 Q 1248.863627 876.938394 1251.742504 875.537473 L 1258.235292 872.377948 Q 1261.114169 870.977027 1264.594896 870.481493 Z"
              style="stroke: url(#desgradient-19); fill: url(#desgradient-10); stroke-miterlimit: 7; stroke-width: 5px; stroke-opacity: 0.51;"
            />
            <g
              transform="matrix(0.288743883371, 0, 0, 0.21300779283, 1258.6982421875, 838.323364257813)"
              style=""
            >
              <g>
                <circle
                  style="fill: rgb(189, 189, 189); stroke: url(#desgradient-8-2);"
                  cx="62.5"
                  cy="112"
                  r="12"
                />
                <circle
                  style="fill: rgb(224, 224, 224); stroke: url(#desgradient-8-3);"
                  cx="60.9"
                  cy="112"
                  r="10.3"
                />
                <path
                  style="fill: rgb(255, 255, 255); stroke: url(#desgradient-8-4);"
                  d="M55.1,108.4c1.2-1.8,3.8-3.3,6.5-3.7c0.7-0.1,1.3-0.1,1.9,0.1c0.4,0.2,0.8,0.6,0.5,1 c-0.2,0.4-0.7,0.5-1.1,0.6c-2.5,0.7-4.8,2.4-6.2,4.4c-0.5,0.8-1.4,2.9-2.4,2.4C53.3,112.5,53.5,110.6,55.1,108.4z"
                />
                <path
                  style="fill: rgb(189, 189, 189); stroke: url(#desgradient-8-5);"
                  d="M46.1,24.3c-2.1,2-3.4,4.4-4,7.4c-0.3,1.9-2,3.2-3.9,3.2h6.9c1.9,0,3.6-1.3,3.9-3.2 c0.5-3,1.9-5.4,4-7.4c2.1-1.9,4.7-3.1,7.8-3.6c-1.1-0.2-2.3-0.3-3.5-0.3C52.7,20.5,49,21.8,46.1,24.3z"
                />
                <path
                  style="fill: rgb(189, 189, 189); stroke: url(#desgradient-8-6);"
                  d="M89.5,12.2C83.4,6.7,75,4,64.2,4c-1.2,0-2.3,0-3.4,0.1c9.1,0.5,16.4,3.2,21.8,8.1 c6.1,5.5,9.1,13.2,9.1,23c0,8.8-4.1,17.4-12.2,25.9l-9.8,9.6c-0.1,0.1-0.2,0.2-0.3,0.3c-2.9,3.4-4.6,8-5.2,13.9 c-0.2,2-1.9,3.6-4,3.6h6.9c2,0,3.8-1.6,4-3.6c0.5-5.9,2.3-10.5,5.2-13.9c0.1-0.1,0.2-0.2,0.3-0.3l9.8-9.6 c8.2-8.5,12.2-17.1,12.2-25.9C98.5,25.4,95.5,17.7,89.5,12.2z"
                />
                <path
                  style="fill: rgb(224, 224, 224); stroke: url(#desgradient-8-7); stroke-width: 4.2069px;"
                  d="M64.2,85c0.5-5.9,2.3-10.5,5.2-13.9c0.1-0.1,0.2-0.2,0.3-0.3l9.8-9.6c8.2-8.5,12.2-17.1,12.2-25.9 c0-9.8-3-17.5-9.1-23C77.2,7.4,70,4.7,60.8,4.2c-8.9,0.5-16.2,3.3-21.9,8.2C33.6,17,30.4,23,29.5,30.5c-0.3,2.4,1.6,4.4,4,4.4h4.8 c1.9,0,3.6-1.3,3.9-3.2c0.5-3,1.9-5.4,4-7.4c2.8-2.6,6.6-3.9,11.2-3.9c1.2,0,2.4,0.1,3.5,0.3c1.1-0.2,2.2-0.3,3.4-0.3 c4.8,0,8.5,1.3,11,4s3.8,6.5,3.8,11.5c0,3.8-1.1,7.4-3.2,10.6c-1.4,2.2-4.7,5.8-10,10.9c-5.2,5.1-8.8,9.8-10.5,14 c-1.4,3.4-2.3,7.7-2.5,12.9c-0.1,2.3,1.7,4.2,4,4.2l0,0h3.5C62.2,88.6,64,87,64.2,85z"
                />
                <path
                  style="fill: rgb(255, 255, 255); stroke: url(#desgradient-8-8);"
                  d="M39.6,15.9C43,11.7,49.5,8.7,56,8.3c1.6-0.1,3.2,0,4.5,0.7c1,0.5,1.7,1.6,1,2.6 c-0.6,0.8-1.8,1.1-2.8,1.3c-6.1,1.2-12,4.7-15.9,9.3c-1.5,1.8-4,6.8-6.2,5.2C34.3,25.5,35.4,21,39.6,15.9z"
                />
              </g>
            </g>
            <path
              d="M 1275.254748 881.616379 Q 1277.371544 881.308248 1279.48834 881.616379 L 1280.975819 881.832903 Q 1283.092615 882.141034 1285.002205 883.035265 L 1286.344079 883.663644 Q 1288.253668 884.557875 1289.769127 885.950672 L 1290.834044 886.929395 Q 1292.349503 888.322192 1293.322488 890.077219 L 1294.006207 891.310481 Q 1294.979191 893.065508 1295.314459 895.010971 L 1295.550052 896.378053 Q 1295.88532 898.323515 1295.550052 900.268977 L 1295.314459 901.636059 Q 1294.979191 903.581522 1294.006207 905.336549 L 1293.322488 906.569811 Q 1292.349503 908.324838 1290.834044 909.717635 L 1289.769127 910.696358 Q 1288.253668 912.089155 1286.344079 912.983386 L 1285.002205 913.611765 Q 1283.092615 914.505996 1280.975819 914.814127 L 1279.48834 915.030651 Q 1277.371544 915.338782 1275.254748 915.030651 L 1273.767269 914.814127 Q 1271.650473 914.505996 1269.740883 913.611765 L 1268.399009 912.983386 Q 1266.48942 912.089155 1264.973961 910.696358 L 1263.909044 909.717635 Q 1262.393585 908.324838 1261.4206 906.569811 L 1260.736881 905.336549 Q 1259.763897 903.581522 1259.428629 901.636059 L 1259.193036 900.268977 Q 1258.857768 898.323515 1259.193036 896.378053 L 1259.428629 895.010971 Q 1259.763897 893.065508 1260.736881 891.310481 L 1261.4206 890.077219 Q 1262.393585 888.322192 1263.909044 886.929395 L 1264.973961 885.950672 Q 1266.48942 884.557875 1268.399009 883.663644 L 1269.740883 883.035265 Q 1271.650473 882.141034 1273.767269 881.832903 Z"
              style="stroke: url(#desgradient-2); stroke-miterlimit: 17; fill: url(#desgradient-1); stroke-width: 2px;"
              transform="matrix(-1, 1e-12, 2e-12, -1, 2553.297363280778, 1717.467407226184)"
            />
            <foreignObject
              role="button"
              tabindex="0"
              onclick={() => linke('u')}
              onkeypress={() => linke('u')}
              onmouseenter={() =>
                hover($t('lev.cards.hachlata.oldLogo'))}
              onmouseleave={() => hover('0')}
              x="1276"
              y="820"
              width="38px"
              height="38px"
              transform="translate(-19,-19)"
            >
              <img
                width="38px"
                height="38px"
                alt={$t('lev.cards.hachlata.oldLogo')}
                {src}
                style="border-radius: 50%;"
              />
            </foreignObject>

            <foreignObject
              x="1276"
              y="892"
              width="50px"
              height="50px"
              transform="translate(-25,-25)"
            >
              <img
                onmouseenter={() => hover($t('lev.cards.hachlata.newLogo'))}
                onmouseleave={() => hover('0')}
                style="margin: 0 auto; border-radius: 50%;"
                src={src2}
                width="50"
                height="50"
                alt="new project logo"
              />
            </foreignObject>
          </svg>
        </div>
      </div>
    {/if}

    {#if missionDetails}
      <p class="text-gray-700 dark:text-gray-300 text-base leading-relaxed p-2">
        {missionDetails}
      </p>
    {/if}

    <!-- Vote Summary -->
    <div class="mt-auto pt-4 border-t border-gray-200 dark:border-gray-700/50">
      <div class="flex flex-wrap gap-3 text-sm sm:text-base font-medium">
        <span
          role="contentinfo"
          onmouseenter={() => hover($t('vots.totalin'))}
          onmouseleave={() => hover('0')}
          class="text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-3 py-1 rounded-full border border-green-200 dark:border-green-800"
        >
          {noofusersOk} - {$t('lev.cards.voteCard.inFavor')}
        </span>

        <span
          onmouseenter={() => hover($t('lev.cards.voteCard.notVotedYet'))}
          onmouseleave={() => hover('0')}
          class="text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800"
        >
          {noofusersWaiting} - {$t('lev.cards.voteCard.notYet')}
        </span>

        <span
          onmouseenter={() => hover($t('vots.votedOn'))}
          onmouseleave={() => hover('0')}
          class="text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20 px-3 py-1 rounded-full border border-purple-200 dark:border-purple-800"
        >
          {noofusersNo} - {$t('lev.cards.voteStatus.oldVersion')}
        </span>
      </div>
    </div>
  </div>

  <!-- תצוגת משתמשים והצבעות (במידה והוזרק מה-DB המודרני) -->
  {#if displayMembers && displayMembers.length > 0 && isMobileOrTablet()}
    <div class="px-4 pb-3 bg-white dark:bg-slate-800">
      <VoteStatusDisplay
        votes={users || []}
        members={displayMembers}
        activeOrder={effectiveActiveOrder}
      />
    </div>
  {/if}
  <!-- Actions Footer -->
  <div
    class="p-4 bg-gray-50 dark:bg-gray-900/50 flex gap-3 border-t border-gray-100 dark:border-gray-700"
  >
    {#if low == false}
      {#if already === false}
        {#if kind === 'saleClaim' || counterable}
          <!-- Clarify / deep-discuss (opens the decision forum). -->
          <button
            class="flex-1 py-2 bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/40 font-bold rounded-xl transition-all flex justify-center items-center"
            onmouseenter={() => hover($t('lev.hachlata.chatClarify'))}
            aria-label={$t('lev.hachlata.chatClarify')}
            onmouseleave={() => hover('0')}
            onclick={chat}
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M12,3C6.5,3 2,6.58 2,11C2,13.13 3.04,15.06 4.74,16.5C4.59,17.92 4.06,19.19 3.28,20.28C3.13,20.5 3.06,20.75 3.14,21C3.23,21.28 3.5,21.44 3.79,21.44C6.05,21.44 7.84,20.5 9.17,19.24C10.06,19.5 11,19.66 12,19.66C17.5,19.66 22,16.08 22,11.66C22,7.24 17.5,3 12,3Z"
              />
            </svg>
          </button>
          <!-- No absolute "no": a saleClaim — or a settings proposal — is refined via
               negotiation, never rejected. -->
          <button
            class="flex-1 py-2 bg-white dark:bg-gray-800 border-2 border-blue-500 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 font-bold rounded-xl transition-all flex justify-center items-center gap-2"
            onmouseenter={() => hover(counterable ? $t('lev.decisionCounter.button') : $t('lev.hachlata.negotiateRefine'))}
            aria-label={counterable ? $t('lev.decisionCounter.button') : $t('lev.hachlata.negotiateRefine')}
            onmouseleave={() => hover('0')}
            onclick={negotiate}
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M12,3A1,1 0 0,1 13,4V4.29L18.21,6.16L18.5,6.05A1,1 0 0,1 19.76,6.68L21.83,12.2C21.94,12.5 21.9,12.85 21.7,13.11C20.94,14.12 19.55,14.5 18.5,14.5C17.45,14.5 16.06,14.12 15.3,13.11C15.1,12.85 15.06,12.5 15.17,12.2L17,7.31L13,5.87V18H16A1,1 0 0,1 17,19A1,1 0 0,1 16,20H8A1,1 0 0,1 7,19A1,1 0 0,1 8,18H11V5.87L7,7.31L8.83,12.2C8.94,12.5 8.9,12.85 8.7,13.11C7.94,14.12 6.55,14.5 5.5,14.5C4.45,14.5 3.06,14.12 2.3,13.11C2.1,12.85 2.06,12.5 2.17,12.2L4.24,6.68A1,1 0 0,1 5.5,6.05L5.79,6.16L11,4.29V4A1,1 0 0,1 12,3M18.5,8.4L17.31,11.5H19.69L18.5,8.4M5.5,8.4L4.31,11.5H6.69L5.5,8.4Z"
              />
            </svg>
          </button>
        {:else if kind !== 'askwants' && kind !== 'question'}
          <!-- An askwant has no "no": without a member's yes it simply does not
               mature (D2), and this button never recorded anything. A question has
               another version instead, once its details are read. -->
          <button
            class="flex-1 py-2 bg-white dark:bg-gray-800 border-2 border-red-500 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 font-bold rounded-xl transition-all flex justify-center items-center"
            onmouseenter={() => hover($t('lev.cards.confirmDecline'))}
            onmouseleave={() => hover('0')}
            onclick={() => decline('f')}
          >
            <No />
          </button>
        {/if}

        <!-- What was asked is read before it is approved. -->
        <button
          class="flex-2 py-2 bg-gradient-to-r from-barbi to-mpink text-white font-extrabold rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all flex justify-center items-center disabled:opacity-50"
          disabled={kind === 'question' && !question}
          aria-label={$t('lev.cards.confirmApprove')}
          onmouseenter={() => hover($t('lev.cards.confirmApprove'))}
          onmouseleave={() => hover('0')}
          onclick={() => agree('f')}
        >
          <Lev />
        </button>
      {/if}
    {:else}
      <Lowbtn isCart={true} />
    {/if}
  </div>
</div>

<style>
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
