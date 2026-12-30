<script>
  import { nameOf } from '$lib/translation/memberName';
  /**
   * Focused, deep-linkable view of a single vote. Supports four kinds:
   *   - pmash → pending resource proposal   (PendingMa / pmas)
   *   - pendm → pending mission proposal    (PendingM / pandingMesima)
   *   - ask   → candidate join request      (Reqtojoin)
   *   - askm  → candidate/self resource join (Reqtom)
 *   - fini  → finish approval, a holder's "I finished" (Fiappru)
   *
   * Reuses the exact lev pipeline AND its shared stores so that:
   *   - the card's optimistic vote is reflected immediately (buttons hide,
   *     can't double-vote) — pmash/pendm write the store, ask/askm mutate their
   *     own bindable props, and
   *   - socket vote events from other members refetch + reseed this page.
   *
   * `buble` is DERIVED from the matching processed* store (not a one-shot
   * snapshot), which is what makes the optimistic update land here too.
   *
   * Self-contained on purpose: a future standalone /vote/[kind]/[id] outside
   * moach can render this component as-is, passing the same props.
   */
  import { onMount, untrack } from 'svelte';
  import { browser } from '$app/env';
  import { goto } from '$app/navigation';
  import { isRtl, t } from '$lib/translations';
  import { sendToSer } from '$lib/send/sendToSer.js';
  import { executeAction } from '$lib/client/actionClient';
  import { useRealtime } from '$lib/realtime/bus.svelte';
  import { projects } from '$lib/stores/projectStore.js';
  import {
    pendsStore,
    pmashesStore,
    askedStore,
    askedResourcesStore,
    halukasStore,
    decisionsStore,
    fiappStore,
    projectsStore
  } from '$lib/stores/levStores';
  import { isChatOpen, nowChatId } from '$lib/stores/pendMisMes.js';
  import {
    processedPends,
    processedPmashes,
    processedAsked,
    processedAskedResources,
    processedHalukas,
    processedDecisions,
    processedFiapp
  } from '$lib/stores/levDerived';
  import {
    extractProjects,
    extractPends,
    extractPmashes,
    extractAsked,
    extractAskedResources,
    extractHalukas,
    extractDecisions,
    extractFiapp
  } from '$lib/utils/levDataExtractors';
  import PendingM from '$lib/components/lev/pandingMesima.svelte';
  import PendingMa from '$lib/components/lev/pmas.svelte';
  import Reqtojoin from '$lib/components/lev/reqtojoin.svelte';
  import Reqtom from '$lib/components/lev/reqtom.svelte';
  import Halukaask from '$lib/components/lev/halukaask.svelte';
  import Fiappru from '$lib/components/lev/fiappru.svelte';
  import DecisionMaking from '$lib/components/lev/decisionMaking.svelte';
  import ArchiveObjectCard from '$lib/components/lev/cards/ArchiveObjectCard.svelte';
  import StipendDecisionCard from '$lib/components/lev/cards/StipendDecisionCard.svelte';
  import PromotionDecisionCard from '$lib/components/lev/cards/PromotionDecisionCard.svelte';
  import Spinner from '$lib/celim/Spinner.svelte';

  // `embedded`: rendered inside another page's dialog (the open board's
  // candidacies), so there is no list to go back to — the host closes it.
  let { kind, entity, projectId, projectBase, uid, backHref = '', embedded = false } = $props();

  // Detail page is always interactive (never the dimmed "low" coin variant).
  const low = false;

  // Per-kind wiring. Keep these maps the single source of truth so adding a
  // future vote type is one entry each.
  const QID_MAP = {
    pmash: 'getPmashForVote',
    pendm: 'getPendmForVote',
    ask: 'getAskForVote',
    askm: 'getAskmForVote',
    tosplit: 'getTosplitForVote',
    decision: '159getDecisionForVote',
    fini: 'getFiniapruvalForVote'
  };
  const ROOT_MAP = { pmash: 'pmash', pendm: 'pendm', ask: 'ask', askm: 'askm', tosplit: 'tosplit', decision: 'decision', fini: 'finiapruval' };
  const COLLECTION_MAP = { pmash: 'pmashes', pendm: 'pendms', ask: 'asks', askm: 'askms', tosplit: 'tosplits', decision: 'decisions', fini: 'finiapruvals' };
  // Field on the processed item that carries the entity id (so the buble lookup
  // can match this vote): missions/resources expose `pendId`, asks expose `askId`.
  const MATCH_KEY = { pmash: 'pendId', pendm: 'pendId', ask: 'askId', askm: 'askId', tosplit: 'pendId', decision: 'pendId', fini: 'askId' };

  // Derived from props so SPA navigation between votes (same route, new params)
  // re-resolves them instead of keeping the first vote's values.
  let entityId = $derived(String(entity?.id ?? ''));
  let QID = $derived(QID_MAP[kind]);
  let ROOT = $derived(ROOT_MAP[kind]);

  let mounted = $state(false);
  // Terminal state is keyed to the entity id so navigating to another vote
  // (same component instance) clears it automatically — no effect assignment.
  let closedFor = $state(null);
  let closed = $derived(closedFor != null && closedFor === entityId);
  // A recorded-but-not-decisive vote (mine counted, the rest of the rikma still
  // has to answer) is NOT a terminal state: the card stays on screen with the
  // updated tally, above a banner that says so. Keyed to the entity id for the
  // same reason `closedFor` is.
  let votedFor = $state(null);
  let voted = $derived(votedFor != null && votedFor === entityId);
  // An objection ("not in favor") is recorded the same way, but it says
  // something different: it blocks these terms until a new round replaces them.
  let votedNo = $state(false);

  // ── The candidate taking back their own candidacy (withdrawCandidacy) ──
  // Shown only to the person named on the Ask / Askm, while it is still open.
  // The server checks the same thing from the row; this only hides the button.
  let liveEntity = $state(null);
  let withdrawnFor = $state(null);
  let withdrawn = $derived(withdrawnFor != null && withdrawnFor === entityId);
  let confirmingWithdraw = $state(false);
  let withdrawing = $state(false);
  let withdrawError = $state('');
  let canWithdraw = $derived.by(() => {
    if (kind !== 'ask' && kind !== 'askm') return false;
    const a = (liveEntity ?? entity)?.attributes;
    if (!a || a.archived === true || a.lapsedAt) return false;
    if (String(a.users_permissions_user?.data?.id ?? '') !== String(uid)) return false;
    // An offer the rikma made to this person is answered on the card, not withdrawn.
    if (kind === 'ask' && a.open_mission?.data?.attributes?.isRishon === true) return false;
    // An Askm riding a pending resource vote is not an offer on an open resource.
    if (kind === 'askm' && !a.open_mashaabim?.data) return false;
    return true;
  });

  async function withdraw() {
    withdrawing = true;
    withdrawError = '';
    try {
      const res = await executeAction('withdrawCandidacy', { side: kind, id: entityId, projectId: String(projectId) });
      if (res?.success) {
        withdrawnFor = entityId;
        closedFor = entityId;
      } else {
        withdrawError = $t('vots.withdraw.failed');
      }
    } catch (e) {
      console.error('[VoteDetail] withdraw failed', e);
      withdrawError = $t('vots.withdraw.failed');
    } finally {
      withdrawing = false;
      confirmingWithdraw = false;
    }
  }

  function upsertById(arr, item) {
    const others = (arr || []).filter((x) => String(x.id) !== String(item.id));
    return item ? [...others, item] : others;
  }

  // Build the lev-shaped wrapper from one entity, seed the shared stores the
  // pipeline + card helpers read, and upsert this item. Re-runnable: a socket
  // refetch passes a fresh entity here.
  function seedFromEntity(ent) {
    if (!ent) return;
    liveEntity = ent;
    // A finish approval stays readable after it closes (archived), unlike the
    // proposals the other kinds fetch — a closed one is over, not missing.
    if (kind === 'fini' && ent.attributes?.archived === true) {
      closedFor = String(ent.id);
      return;
    }
    const collectionKey = COLLECTION_MAP[kind];
    const userData = {
      id: String(uid),
      attributes: {
        projects_1s: {
          data: [
            {
              id: String(projectId),
              attributes: {
                ...projectBase,
                [collectionKey]: { data: [ent] }
              }
            }
          ]
        }
      }
    };

    const projectsData = extractProjects(userData);
    // projectStore.js writable — read by createUserInfo/getProjectUsers/…
    projects.update((cur) => [
      ...(cur || []).filter((p) => String(p.id) !== String(projectId)),
      ...projectsData
    ]);
    // levStores projectsStore — second arg of the processed* derived stores.
    projectsStore.update((cur) => [
      ...(cur || []).filter((p) => String(p.id) !== String(projectId)),
      ...projectsData
    ]);

    if (kind === 'pmash') {
      const [item] = extractPmashes(userData);
      pmashesStore.update((cur) => upsertById(cur, item));
    } else if (kind === 'pendm') {
      const [item] = extractPends(userData);
      pendsStore.update((cur) => upsertById(cur, item));
    } else if (kind === 'ask') {
      const [item] = extractAsked(userData);
      askedStore.update((cur) => upsertById(cur, item));
    } else if (kind === 'askm') {
      const [item] = extractAskedResources(userData);
      askedResourcesStore.update((cur) => upsertById(cur, item));
    } else if (kind === 'tosplit') {
      const [item] = extractHalukas(userData);
      if (item) halukasStore.update((cur) => upsertById(cur, item));
    } else if (kind === 'decision') {
      // Unlike the heart, this page is *about* one decision: show it even when
      // I have already signed the standing round (typically the member who
      // opened the proposal). The card turns read-only on its own.
      const [item] = extractDecisions(userData, { includeNotMyTurn: true });
      if (item) decisionsStore.update((cur) => upsertById(cur, item));
    } else if (kind === 'fini') {
      const [item] = extractFiapp(userData);
      if (item) fiappStore.update((cur) => upsertById(cur, item));
    }
  }

  // Re-fetch this single entity (other member voted / negotiated / consensus).
  // A null result means it was archived → terminal state.
  async function refetch() {
    try {
      const res = await sendToSer({ eid: entityId }, QID, null, null, false, fetch);
      const ent = res?.data?.[ROOT]?.data ?? null;
      if (!ent) {
        closedFor = entityId;
        return;
      }
      seedFromEntity(ent);
    } catch (e) {
      console.error('[VoteDetail] refetch failed', e);
    }
  }

  // The card writes its optimistic vote into pmashesStore/pendsStore, so reading
  // the processed store here makes that update show up immediately.
  let buble = $derived.by(() => {
    const list =
      kind === 'pmash'
        ? $processedPmashes
        : kind === 'pendm'
          ? $processedPends
          : kind === 'ask'
            ? $processedAsked
            : kind === 'tosplit'
              ? $processedHalukas
              : kind === 'decision'
                ? $processedDecisions
                : kind === 'fini'
                  ? $processedFiapp
                  : $processedAskedResources;
    const key = MATCH_KEY[kind];
    return list.find((b) => String(b[key]) === entityId) ?? null;
  });

  // (Re)seed whenever the target entity changes — covers the initial load and
  // SPA navigation between vote pages without a remount. Reset the terminal
  // state so a freshly opened vote isn't shown as closed.
  // Only `entity` is tracked: seeding reads `projectBase` too, and a layout
  // re-run (a vote elsewhere in the rikma) would otherwise re-seed this page's
  // first-load copy over what refetch() just read — the round a member had
  // countered snapped back to the previous one.
  $effect(() => {
    const ent = entity;
    untrack(() => seedFromEntity(ent));
  });

  onMount(() => {
    mounted = true;
  });

  // What actions declare they changed: this very decision (PLAN_REALTIME_MIGRATION
  // §3.4). The route's `fini` is the `finiapruval` decision kind.
  useRealtime(
    () => (entityId ? [`decision:${kind === 'fini' ? 'finiapruval' : kind}:${entityId}`] : []),
    () => refetch()
  );

  // Consensus / full-NO archive: the card bubbles this up. On a standalone page
  // there is no list to collapse into — flip to a terminal state.
  const onCoinLapach = () => {
    closedFor = entityId;
  };
  // ask/askm cards (Reqtojoin/Reqtom) emit onAcsept/onDecline on every action
  // that removes the card from the heart — which includes a plain vote that did
  // not decide anything. `finalized: false` marks those (my vote recorded and
  // the rikma still voting, a counter round, an acceptance parked on the
  // candidate's consent); only a real finalization is terminal here.
  const onResolved = (payload) => {
    if (payload?.finalized === false) {
      votedFor = entityId;
      votedNo = payload?.what === false;
      refetch();
      return;
    }
    closedFor = entityId;
  };
  const hover = () => {};
  const proj = () => goto(`/moach/${projectId}`);
  const user = (e) => {
    const id = e?.id;
    if (id) goto(`/user/${id}`);
  };
  const noop = () => {};

  /**
   * Chat on this site lives in the global footer overlay, the same one the lev
   * card opens — so a card that already resolved its forum (archive/edit and
   * stipend Decisions do) only needs the id handed to the store. Without this
   * their chat button was wired to `noop` and did nothing here.
   */
  const chat = (payload) => {
    const forumId = payload?.forumId;
    if (!forumId) return;
    nowChatId.set(forumId);
    isChatOpen.set(true);
  };
</script>

<div class="vote-detail mx-auto max-w-xl px-3 {embedded ? 'py-1' : 'py-4'}" dir={$isRtl ? 'rtl' : 'ltr'}>
  {#if !embedded}
    <a
      href={backHref}
      class="inline-block mb-4 text-sm text-blue-500 hover:underline"
    >
      {$t('vots.voteDetail.back')}
    </a>
  {/if}

  {#if voted && !closed}
    <p
      class="mb-4 rounded-xl border px-4 py-3 text-center text-sm font-bold {votedNo
        ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-900/30 dark:text-amber-100'
        : 'border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-900/30 dark:text-green-200'}"
    >
      {votedNo ? $t('vots.voteDetail.recordedNo') : $t('vots.voteDetail.recorded')}
    </p>
  {/if}

  {#if !browser || !mounted}
    <div class="flex justify-center p-12"><Spinner /></div>
  {:else if closed}
    <div
      class="rounded-2xl bg-white dark:bg-gray-800 shadow-lg p-8 text-center space-y-4"
    >
      <div class="text-4xl">✨</div>
      <p class="text-lg font-bold text-gray-800 dark:text-gray-100">
        {withdrawn ? $t('vots.withdraw.done') : $t('vots.voteDetail.closed')}
      </p>
      {#if !embedded}
        <a
          href={backHref}
          class="inline-block px-5 py-2.5 bg-blue-500 text-white font-bold rounded-xl"
          >{$t('vots.voteDetail.back')}</a
        >
      {/if}
    </div>
  {:else if !buble}
    <div
      class="rounded-2xl bg-white dark:bg-gray-800 shadow-lg p-8 text-center text-gray-600 dark:text-gray-300"
    >
      {$t('vots.voteDetail.missing')}
    </div>
  {:else if kind === 'pmash'}
    <div class="vote-card-wrap mx-auto">
      <PendingMa
        cards={true}
        {low}
        onHover={hover}
        onProj={proj}
        onCoinLapach={onCoinLapach}
        coinlapach={buble.coinlapach}
        restime={buble.restime}
        ordern={buble.orderon}
        timegramaId={buble.timegramaId}
        messege={buble.messege}
        mysrc={buble.mysrc}
        mypos={buble.mypos}
        diun={buble.diun}
        descrip={buble.descrip}
        projectName={buble.projectName}
        name={buble.name}
        hearotMeyuchadot={buble.hearotMeyuchadot}
        kindOf={buble.kindOf}
        src={buble.src}
        noofusersWaiting={buble.noofusersWaiting}
        projectId={buble.projectId}
        noofusersOk={buble.noofusersOk}
        created_at={buble.created_at}
        noofusersNo={buble.noofusersNo}
        already={buble.already}
        noofusers={buble.noofusers}
        mshaabId={buble.mshaabId}
        hm={buble.hm}
        price={buble.price}
        easy={buble.easy}
        sqadualed={buble.sqadualed}
        sqadualedf={buble.sqadualedf}
        recurring={buble.recurring}
        recurringNoEnd={buble.recurringNoEnd}
        pricePerUnit={buble.pricePerUnit}
        cycleSize={buble.cycleSize}
        linkto={buble.linkto}
        location={buble.location}
        pendId={buble.pendId}
        users={buble.users}
        nego_mashes={buble.nego_mashes || []}
        timeGramaDate={buble.timeGramaDate}
      />
    </div>
  {:else if kind === 'ask'}
    <div class="vote-card-wrap mx-auto">
      <Reqtojoin
        cards={true}
        {low}
        isVisible={true}
        onAcsept={onResolved}
        onDecline={onResolved}
        onHover={hover}
        onProj={proj}
        onUser={user}
        iskvua={buble.iskvua}
        email={buble.email}
        role={buble.role}
        workways={buble.workways}
        userSkills={buble.userSkills}
        userRole={buble.userRole}
        userWorkway={buble.userWorkway}
        skills={buble.skills}
        coinlapach={buble.coinlapach}
        pid={buble.pid}
        chat={buble.chat}
        noofusersWaiting={buble.noofusersWaiting}
        uids={buble.uids}
        what={buble.what}
        noofusersOk={buble.noofusersOk}
        noofusersNo={buble.noofusersNo}
        already={buble.already}
        users={buble.users}
        askId={buble.askId}
        projectName={buble.projectName}
        useraplyname={$nameOf(buble)}
        userId={buble.uid}
        missionDetails={buble.missionDetails}
        src={buble.src}
        src2={buble.src2}
        openmissionName={buble.openName}
        name={buble.name}
        projectId={buble.projectId}
        noofpu={buble.noof}
        publicklinks={buble.publicklinks}
        privatlinks={buble.privatlinks}
        hearotMeyuchadot={buble.hearotMeyuchadot}
        valph={buble.perhour}
        baseRate={buble.baseRate}
        nhours={buble.nhours}
        deadline={buble.deadline}
        sqedualed={buble.sqedualed}
        missId={buble.missId}
        id={buble.id}
        acts={buble.acts}
        openMid={buble.omid}
        location={buble.openMissionData?.location ?? null}
        stylef={buble.stylef}
        st={buble.st}
        isRishon={buble?.openMissionData?.isRishon || buble.isRishon}
        myid={buble.myid}
        declined={buble.decid}
        timegramaId={buble.timegramaId}
        timegramaDate={buble.timegramaDate}
        timegramaDone={buble.timegramaDone}
        negopendmissions={buble.negopendmissions || []}
        orderon={buble.orderon || 0}
        forumId={buble.forumId}
        openingMessage={buble.openingMessage ?? null}
      />
    </div>
  {:else if kind === 'askm'}
    <div class="vote-card-wrap mx-auto">
      <Reqtom
        cards={true}
        {low}
        isVisible={true}
        onAcsept={onResolved}
        onDecline={onResolved}
        onHover={hover}
        onProj={proj}
        onUser={user}
        pid={buble.pid}
        coinlapach={buble.coinlapach}
        noofusersWaiting={buble.noofusersWaiting}
        uids={buble.uids}
        what={buble.what}
        noofusersOk={buble.noofusersOk}
        noofusersNo={buble.noofusersNo}
        already={buble.already}
        users={buble.users}
        askId={buble.askId}
        projectName={buble.projectName}
        useraplyname={$nameOf(buble)}
        userId={buble.uid}
        missionDetails={buble.descrip}
        src={buble.src}
        src2={buble.src2}
        openmissionName={buble.openName}
        name={buble.name}
        projectId={buble.projectId}
        noofpu={buble.noof}
        myp={buble.myp}
        easy={buble.easy}
        standing={buble.standing ?? null}
        pics={buble.pics ?? null}
        asked={buble.asked ?? null}
        offered={buble.offered ?? null}
        nhours={buble.hm}
        spnot={buble.spnot}
        hearotMeyuchadot={buble.spnot}
        price={buble.price}
        deadline={buble.deadline}
        sqadualedf={buble.sqadualedf}
        kindOf={buble.kindOf}
        recurring={buble.recurring}
        cycleSize={buble.cycleSize}
        backfill={buble.backfill}
        missId={buble.missId}
        id={buble.id}
        openMid={buble.omid}
        location={buble.openMashaabimData?.location ?? null}
        stylef={buble.stylef}
        st={buble.st}
        declined={buble.decid}
        spid={buble.spid}
        timegramaId={buble.timegramaId}
        timegramaDate={buble.timegramaDate}
        timegramaDone={buble.timegramaDone}
        pmashId={buble.pmashId}
        isRishon={buble.isSelfProposal === true}
        pendingMainVote={buble.pendingMainVote === true}
        negopendmissions={buble.negopendmissions || []}
        orderon={buble.orderon || 0}
        assignedOffer={buble.assignedOffer === true}
        awaitingMyResource={buble.awaitingMyResource === true}
        omMashaabimId={buble.omMashaabimId ?? null}
        openingMessage={buble.openingMessage ?? null}
      />
    </div>
  {:else if kind === 'tosplit'}
    <div class="vote-card-wrap mx-auto">
      <Halukaask
        cards={true}
        {low}
        isVisible={true}
        onCoinLapach={onCoinLapach}
        onProj={proj}
        onHover={hover}
        onModal={noop}
        pendId={buble.pendId}
        coinlapach={buble.coinlapach}
        name={buble.name}
        projectName={buble.projectName}
        src={buble.src}
        projectId={buble.projectId}
        halukot={buble.halukot}
        hervach={buble.hervach}
        noofusers={buble.noofusers}
        noofusersOk={buble.noofusersOk}
        noofusersNo={buble.noofusersNo}
        noofusersWaiting={buble.noofusersWaiting}
        already={buble.already}
        users={buble.users}
      />
    </div>
  {:else if kind === 'fini'}
    <!-- Finish approval: the same card the heart shows. Agreeing signs the
         standing round; disagreeing is a counter with other hours, never a
         veto (src/lib/finiapruval/rounds.ts). -->
    <div class="vote-card-wrap mx-auto">
      <Fiappru
        cards={true}
        {low}
        isVisible={true}
        onAcsept={onResolved}
        onDecline={onResolved}
        onHover={hover}
        onProj={proj}
        onUser={user}
        timegramaId={buble.timegramaId}
        timegramaDate={buble.timegramaDate}
        round={buble.round}
        counters={buble.counters}
        coinlapach={buble.coinlapach}
        mId={buble.mId}
        noofusersWaiting={buble.noofusersWaiting}
        uids={buble.uids}
        what={buble.what}
        noofusersOk={buble.noofusersOk}
        noofusersNo={buble.noofusersNo}
        already={buble.already}
        users={buble.users}
        askId={buble.askId}
        projectName={buble.projectName}
        useraplyname={$nameOf(buble)}
        userId={buble.uid}
        missionDetails={buble.descrip}
        src={buble.src}
        src2={buble.src2}
        why={buble.why}
        whatt={buble.whatt}
        evidenceFiles={buble.evidenceFiles}
        evidenceLinks={buble.evidenceLinks}
        sessions={buble.sessions}
        saveText={buble.saveText}
        missionBName={buble.openName}
        name={buble.name}
        projectId={buble.projectId}
        noofpu={buble.noof}
        publicklinks={buble.publicklinks}
        privatlinks={buble.privatlinks}
        hearotMeyuchadot={buble.hearotMeyuchadot}
        valph={buble.perhour}
        nhours={buble.nhours}
        deadline={buble.deadline}
        missId={buble.missId}
        id={buble.id}
        openMid={buble.omid}
        stylef={buble.stylef}
        st={buble.st}
        declined={buble.decid}
      />
    </div>
  {:else if kind === 'decision' && buble.ani === 'archObject'}
    <!-- Archive/edit proposals are Decisions too, but nothing about them fits
         the generic decision card (which shows a proposed project detail).
         PLAN_OBJECT_ARCHIVAL — same card the heart uses. -->
    <div class="vote-card-wrap mx-auto">
      <ArchiveObjectCard
        archive={buble.archive}
        projectId={buble.projectId}
        projectName={buble.projectName}
        logoSrc={buble.src}
        memberCount={buble.noof}
        timegramaDate={buble.timegramaDate}
        isFirst={true}
        onProj={proj}
        onUser={user}
        onChat={chat}
        onDone={onCoinLapach}
      />
    </div>
  {:else if kind === 'decision' && buble.ani === 'stipend'}
    <!-- Subsistence stipend proposals (PLAN_STIPEND). Like archObject above,
         nothing about them fits the generic decision card — the terms, the
         two parties and the dilution are the whole content. Same card the
         heart uses; it turns read-only on its own once I have signed. -->
    <div class="vote-card-wrap mx-auto">
      <StipendDecisionCard
        stipend={buble.stipend}
        myId={uid}
        projectId={buble.projectId}
        projectName={buble.projectName}
        logoSrc={buble.src}
        timegramaDate={buble.timegramaDate}
        isFirst={true}
        onProj={proj}
        onUser={user}
        onChat={chat}
        onDone={onCoinLapach}
      />
    </div>
  {:else if kind === 'decision' && buble.ani === 'promotion'}
    <!-- Shop promotions and the envelope (PLAN_SHOP_PROMOTIONS §3.3) — the
         same card the heart uses. -->
    <div class="vote-card-wrap mx-auto">
      <PromotionDecisionCard
        promo={buble.promo}
        projectId={buble.projectId}
        projectName={buble.projectName}
        logoSrc={buble.src}
        timegramaDate={buble.timegramaDate}
        memberCount={buble.noof}
        isFirst={true}
        onProj={proj}
        onUser={user}
        onChat={chat}
        onDone={onCoinLapach}
      />
    </div>
  {:else if kind === 'decision'}
    <div class="vote-card-wrap mx-auto">
      <DecisionMaking
        cards={true}
        {low}
        isVisible={true}
        askId={buble.pendId}
        kind={buble.kind}
        projectId={buble.projectId}
        projectName={buble.projectName}
        src={buble.src}
        src2={buble.newpic || ''}
        newpicid={buble.newpicid}
        myid={uid}
        userId={uid}
        restime={buble.restime}
        timegramaDate={buble.timegramaDate}
        timegramaId={buble.timegramaId}
        noofusersOk={buble.noofusersOk}
        noofusersNo={buble.noofusersNo}
        noofusersWaiting={buble.noofusersWaiting}
        already={buble.already}
        users={buble.users}
        messege={buble.messege}
        coinlapach={buble.coinlapach}
        spdata={buble.spdata}
        onAcsept={onCoinLapach}
        onHover={hover}
        onProj={proj}
      />
    </div>
  {:else}
    <div class="vote-card-wrap mx-auto">
      <PendingM
        cards={true}
        {low}
        onHover={hover}
        onProj={proj}
        onCoinLapach={onCoinLapach}
        onModal={noop}
        timegramaId={buble.timegramaId}
        negopendmissions={buble.negopendmissions}
        createdAt={buble.createdAt}
        restime={buble.restime}
        timegramaDate={buble.timegramaDate}
        publicklinks={buble.publicklinks}
        privatlinks={buble.privatlinks}
        dates={buble.dates}
        ordern={buble.orderon}
        coinlapach={buble.coinlapach}
        messege={buble.messege}
        mysrc={buble.mysrc}
        mypos={buble.mypos}
        descrip={buble.descrip}
        projectName={buble.projectName}
        name={buble.name}
        hearotMeyuchadot={buble.hearotMeyuchadot}
        noofhours={buble.noofhours}
        src={buble.src}
        noofusersWaiting={buble.noofusersWaiting}
        projectId={buble.projectId}
        uids={buble.uids}
        what={buble.what}
        noofusersOk={buble.noofusersOk}
        total={buble.noofhours * buble.perhour}
        perhour={buble.perhour}
        baseRate={buble.baseRate}
        noofusersNo={buble.noofusersNo}
        already={buble.already}
        noofusers={buble.noofusers}
        missionId={buble.missionId}
        skills={buble.skills}
        tafkidims={buble.tafkidims}
        workways={buble.workways}
        mdate={buble.mdate}
        mdates={buble.dates}
        vallues={buble.vallues}
        location={buble.location}
        pendId={buble.pendId}
        isKavua={buble.isKavua}
        howMeny={buble.howMeny}
        isshift={buble.isshift}
        diun={buble.diun}
        acts={buble.acts}
        users={buble.users}
        sqadualed={buble.sqadualed}
      />
    </div>
  {/if}

  {#if browser && mounted && !closed && canWithdraw}
    <div
      class="mt-4 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
    >
      {#if confirmingWithdraw}
        <p class="mb-3">{$t('vots.withdraw.confirm')}</p>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="rounded-lg bg-gray-800 px-4 py-2 font-bold text-white disabled:opacity-60 dark:bg-gray-100 dark:text-gray-900"
            disabled={withdrawing}
            onclick={withdraw}
          >
            {$t('vots.withdraw.confirmYes')}
          </button>
          <button
            type="button"
            class="rounded-lg border border-gray-300 px-4 py-2 dark:border-gray-600"
            disabled={withdrawing}
            onclick={() => (confirmingWithdraw = false)}
          >
            {$t('vots.withdraw.cancel')}
          </button>
        </div>
      {:else}
        <p class="mb-2">{$t('vots.withdraw.hint')}</p>
        <button
          type="button"
          class="rounded-lg border border-gray-300 px-4 py-2 font-bold dark:border-gray-600"
          onclick={() => (confirmingWithdraw = true)}
        >
          {$t('vots.withdraw.button')}
        </button>
      {/if}
      {#if withdrawError}
        <p class="mt-2 text-red-700 dark:text-red-300" role="alert">{withdrawError}</p>
      {/if}
    </div>
  {/if}
</div>

<style>
  /* Give the card a sensible focused width; the lev card view normally lives
     inside a swiper slide that constrains it. */
  .vote-card-wrap :global(.swiper-slidec),
  .vote-card-wrap {
    min-height: 60vh;
  }
</style>
