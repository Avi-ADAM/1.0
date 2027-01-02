<script>
  import { DEFAULT_CURRENCY, normalizeCode } from '$lib/money/currencies.js';
  import { provideRikmaCurrency } from '$lib/money/context.svelte';
  import { nameOf } from '$lib/translation/memberName';
  import { vocabName } from '$lib/translation/vocab.svelte';
  import Money from '$lib/components/money/Money.svelte';
  import '$lib/styles/concierge.css';
  import { goto, invalidateAll } from '$app/navigation';
  import WishAssistantLauncher from '$lib/components/assistant/WishAssistantLauncher.svelte';
  import { uPic } from '$lib/stores/uPic.js';
  import { loadMyPic } from '$lib/stores/myPic.js';
  import RichText from '$lib/celim/ui/richText.svelte';
  import Mission from '$lib/components/prPr/mission.svelte';
  import ResourceCreator from '$lib/components/resource/ResourceCreator.svelte';
  import { toast } from 'svelte-sonner';
  import { t, locale } from '$lib/translations';
  import { refuseCounter as refuseProposalCounter } from '$lib/wish/proposalRounds';
  import { dealPricingTrack, effectivePricingTrack } from '$lib/sheirut/pricingTrack';
  import ExternalOfferCard from '$lib/components/concierge/ExternalOfferCard.svelte';
  import ConciergeBell from '$lib/components/concierge/ConciergeBell.svelte';
  import DealStages from '$lib/components/deals/DealStages.svelte';
  import { lineIsPart } from '$lib/wish/lineNames';
  import { planCall } from '$lib/wishPlan/client';
  import { track } from '$lib/analytics/track.js';
  import PlanBoard from '$lib/components/wishPlan/PlanBoard.svelte';
  import PlanShell from '$lib/components/wishPlan/PlanShell.svelte';
  import WishTermsEditor from '$lib/components/concierge/WishTermsEditor.svelte';
  import WishPoolCard from '$lib/components/concierge/WishPoolCard.svelte';
  import ShareLink from '$lib/components/share/ShareLink.svelte';
  import Related from '$lib/components/nav/Related.svelte';
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';

  /** @type {{ data: { wish: any | null; proposals: any[]; loadOk: boolean; uid?: string; isOwner: boolean; guestOpen?: boolean | null; enrichment?: any; forumMessages?: any[]; missionTemplates?: any[]; external?: any; bell?: { id: string; name: string; count: number }[]; notices?: import('$lib/notices').Notice[] | null; published?: { missions: { name: string; extractedKey: string | null }[]; resources: { name: string; extractedKey: string | null }[] }; gaps?: { label: string; imp: 'must' | 'nice' }[] | null; stages?: import('$lib/sheirut/dealChain').DealStageView[]; partLines?: Record<string, string[]> | null; pool?: import('$lib/server/maagad/wishPool').WishPoolPanel | null; pricing?: import('$lib/server/wish/pricingTrack').WishPricing | null } }} */
  let { data } = $props();
  onMount(() => void loadMyPic(data.uid));
  provideRikmaCurrency(() => data.wish?.currency);

  // The bell's "expand" (docs/inprogress/PLAN_SMART_NOTICES.md) links to #proposal-<id>.
  // The proposal cards render after SvelteKit's own scroll-to-hash has run, so
  // the reader landed at the top with the card a screen and more below. Scroll
  // once per hash, as soon as that card exists.
  let scrolledToHash = '';
  $effect(() => {
    const hash = page.url.hash;
    void data?.proposals;
    if (!hash.startsWith('#proposal-') || scrolledToHash === hash) return;
    tick().then(() => {
      const el = document.getElementById(hash.slice(1));
      if (!el) return;
      scrolledToHash = hash;
      const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
    });
  });


  /* ===== The wish, as loaded =====
   * No demo content here: a wish that could not be loaded never reaches this
   * page (the loader answers 404/503), and one with an empty breakdown shows
   * an empty breakdown — never somebody else's invented plan (QA C-6). */
  const WISH_TEXT = $derived(data?.wish?.name ?? '');
  const WISH_LONG = $derived(data?.wish?.longDes ?? '');
  const WISH_AVATAR = $derived(data?.wish?.ownerAvatar ?? '');
  const WISH_AUTHOR = $derived(data?.wish?.ownerName ?? '');
  const WISH_CODE = $derived(data?.wish?.code ?? '');

  /* The plan this wish's list is developed in (PLAN_LIVING_WISH §3.2): rows someone
   * already does are part of the list, and nobody is looked for. A row that is `off` only
   * holds a place for the ones after it. */
  const PLAN = $derived(data?.wish?.plan ?? null);
  /** Still being planned together: nobody is looked for, so there is nothing to compare. */
  const DRAFT = $derived(data?.wish?.status === 'draft');
  const OVER = $derived(['fulfilled', 'cancelled', 'expired'].includes(data?.wish?.status));
  const placeOf = (isResource, idx) => `${isResource ? 'r' : 'm'}:${idx}`;
  const isTaken = (isResource, idx) => !!PLAN?.taken.includes(placeOf(isResource, idx));
  const isOff = (isResource, idx) => !!PLAN?.off.includes(placeOf(isResource, idx));

  const MISSIONS = $derived(
    (data?.wish?.extractedMissions ?? []).map((m, i) => ({
      taken: isTaken(false, i),
      off: isOff(false, i),
      name: m.name,
      hours: m.hoursEst ?? 0,
      imp: m.importance === 'must' ? 'must' : 'nice'
    }))
  );
  const RESOURCES = $derived(
    (data?.wish?.extractedResources ?? []).map((r, i) => ({
      taken: isTaken(true, i),
      off: isOff(true, i),
      name: r.name,
      qty: r.quantityEst ?? 1,
      imp: r.importance === 'must' ? 'must' : 'nice'
    }))
  );

  /* ===== Bridge real proposals + extracted_* → display shapes ===== */
  function proposalStatusToProviderStatus(s) {
    if (s === 'accepted') return 'accepted';
    if (s === 'rejected' || s === 'expired') return 'rejected';
    return 'matching';
  }
  /**
   * Does a proposal's covered line answer this part of the plan? By the part's position or
   * id (what most proposals carry), or — for an invitation, which points at the product
   * line it created — by the line's name (/wish/lineNames, PLAN_DIRECT_OFFER).
   */
  function coversPart(c, idx, item, isResource) {
    const key = isResource ? c.extractedResourceIdx : c.extractedMissionIdx;
    return (
      String(key) === String(idx) ||
      String(key) === String(item.id) ||
      lineIsPart(data?.partLines, isResource ? 'r' : 'm', key, item.name)
    );
  }

  /** @param {string | null | undefined} name */
  const takenText = (name) => (name ? $t('concierge.plan.takenBy', { name }) : $t('concierge.plan.taken'));

  function buildPlanRows(wish, proposals) {
    if (!wish) return [];
    const rows = [];

    const mkRow = (item, idx, kindHe, isResource) => {
      const providers = proposals
        .filter((p) => {
          const list = isResource ? p.coveredResources : p.coveredMissions;
          if (!list?.length) return false;
          return list.some(
            (c) => coversPart(c, idx, item, isResource)
          );
        })
        .map((p) => {
          const line = (
            isResource ? p.coveredResources : p.coveredMissions
          ).find(
            (c) => coversPart(c, idx, item, isResource)
          );
          return {
            proposalId: p.id,
            currency: p.currencyCode,
            kind: p.kind,
            name: p.proposerName,
            project: p.proposerProject?.name || (p.matanot?.name ?? ''),
            avatar: p.proposerAvatar,
            status: proposalStatusToProviderStatus(p.status),
            rawStatus: p.status,
            score: p.matchScore ?? 0,
            hours: isResource ? null : (line?.hours ?? null),
            qty: isResource ? (line?.quantity ?? null) : null,
            // null = priced by quote: the shop names it on the request.
            price: line?.price ?? p.totalPrice ?? null,
            note: '',
            // The terms negotiation from the wisher's side (C-9): whose move, what was said.
            negotiation: p.negotiation ?? null,
            badges: [
              p.autoGenerated ? $t('concierge.wp.badge_auto') : $t('concierge.wp.badge_personal'),
              p.kind === 'existing_matanot'
                ? $t('concierge.wp.badge_existing')
                : p.kind === 'custom_offer'
                  ? $t('concierge.wp.badge_custom')
                  : p.kind
            ].filter(Boolean)
          };
        });

      const bestPrice = providers.reduce(
        (min, pr) => (pr.price && (!min || pr.price < min) ? pr.price : min),
        null
      );

      return {
        need: {
          title:
            item.name +
            (item.hoursEst
              ? ` · ${$t('concierge.wp.hours_short', { count: item.hoursEst })}`
              : item.quantityEst
                ? ` · ×${item.quantityEst}`
                : ''),
          rawName: item.name,
          detail: item.notes || '',
          notes: item.notes || '',
          kind: kindHe,
          isResource,
          place: placeOf(isResource, idx),
          taken: isTaken(isResource, idx),
          takenBy: PLAN?.names[placeOf(isResource, idx)] ?? null,
          off: isOff(isResource, idx),
          // Source position in the extracted_* array (per kind) — lets the
          // edit/delete handlers map a row back to its component to persist.
          idx,
          // Stable extracted-component id — the rename-proof key we persist on
          // the published open mission so a volunteer's proposal binds by id.
          componentId: item.id ?? null,
          quantityEst: item.quantityEst ?? null,
          kindOf: item.kindOf ?? null,
          linked:
            (isResource ? item.linkedMashaabims : item.linkedMissions) ?? [],
          imp: item.importance === 'must' ? 'must' : 'nice',
          hours: item.hoursEst ?? null,
          bestPrice
        },
        providers
      };
    };

    (wish.extractedMissions ?? []).forEach((m, i) =>
      rows.push(mkRow(m, i, $t('concierge.wp.kind_mission'), false))
    );
    (wish.extractedResources ?? []).forEach((r, i) =>
      rows.push(mkRow(r, i, $t('concierge.wp.kind_resource'), true))
    );
    return rows.filter((r) => !r.need.off || r.providers.length > 0);
  }
  function buildHarmony(wish, proposals) {
    if (!wish) return [];
    /** @type {Array<{ id: string, label: any, state: string, isOwner?: boolean }>} */
    const items = [
      { id: 'owner', label: wish.ownerAvatar, state: 'accepted', isOwner: true }
    ];
    proposals.forEach((p) => {
      items.push({
        id: `p-${p.id}`,
        label: p.proposerAvatar,
        state:
          p.status === 'accepted'
            ? 'accepted'
            : p.status === 'rejected' || p.status === 'expired'
              ? 'rejected'
              : 'pending'
      });
    });
    return items.filter((x) => x.state !== 'rejected');
  }
  function buildTotalLines(wish, proposals) {
    if (!wish) return [];
    const lines = [];

    const addLine = (item, idx, isResource) => {
      const matching = proposals.find((p) => {
        const list = isResource ? p.coveredResources : p.coveredMissions;
        return list?.some(
          (c) => coversPart(c, idx, item, isResource)
        );
      });
      const line = matching
        ? (isResource
            ? matching.coveredResources
            : matching.coveredMissions
          ).find(
            (c) => coversPart(c, idx, item, isResource)
          )
        : null;
      if (!matching && isOff(isResource, idx)) return;
      const taken = !matching && isTaken(isResource, idx);
      lines.push({
        label: item.name,
        imp: item.importance === 'must' ? 'must' : 'nice',
        provider: matching
          ? `${matching.proposerName}${matching.proposerProject?.name ? ' · ' + matching.proposerProject.name : ''}`
          : taken
            ? takenText(PLAN?.names[placeOf(isResource, idx)])
            : null,
        price: line?.price ?? matching?.totalPrice ?? 0,
        currency: matching?.currencyCode ?? wish.currency,
        status: matching
          ? matching.status === 'accepted'
            ? 'accepted'
            : matching.status === 'rejected' || matching.status === 'expired'
              ? 'rejected'
              : 'pending'
          : taken
            ? 'taken'
            : 'open'
      });
    };

    (wish.extractedMissions ?? []).forEach((m, i) => addLine(m, i, false));
    (wish.extractedResources ?? []).forEach((r, i) => addLine(r, i, true));
    return lines.filter((l) => l.status !== 'rejected');
  }

  /* ===== Resolved from the wish and its proposals — nothing else ===== */
  const HAS_PLAN = $derived(
    (data?.wish?.extractedMissions?.length ?? 0) > 0 ||
      (data?.wish?.extractedResources?.length ?? 0) > 0
  );
  const PLAN_ROWS = $derived(buildPlanRows(data?.wish, data?.proposals ?? []));
  const HARMONY = $derived(buildHarmony(data?.wish, data?.proposals ?? []));
  const TOTAL_LINES = $derived(buildTotalLines(data?.wish, data?.proposals ?? []));

  /* Proposals the owner can still act on vs. ones that are over. The tabs, the
   * counts beside them and the plan's own "N proposers" line all read these. */
  const isClosedProposal = (p) => p.status === 'rejected' || p.status === 'expired';
  const ACTIVE_PROPOSALS = $derived((data?.proposals ?? []).filter((p) => !isClosedProposal(p)));
  const CLOSED_PROPOSALS = $derived((data?.proposals ?? []).filter(isClosedProposal));
  /** Distinct proposers behind the active proposals (a project, else the first person). */
  const PROPOSER_COUNT = $derived(
    new Set(
      ACTIVE_PROPOSALS.map(
        (p) => p.proposerProject?.id ?? p.proposerUsers?.[0]?.id ?? `proposal-${p.id}`
      )
    ).size
  );

  /* ===== Live grounding (real members + free resources from the DB) ===== */
  const ENRICH = $derived(
    data?.enrichment ?? {
      skills: [],
      missions: [],
      people: [],
      resources: [],
      products: []
    }
  );
  const PEOPLE = $derived(ENRICH.people ?? []);
  const AVAIL_RES = $derived(ENRICH.resources ?? []);
  const PRODUCTS = $derived(ENRICH.products ?? []);
  const hasSuggestions = $derived(
    PEOPLE.length > 0 || AVAIL_RES.length > 0 || PRODUCTS.length > 0
  );

  function tokenize(s) {
    return String(s || '')
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((t) => t.length >= 2);
  }
  /** Loose relatedness: any shared/overlapping token between term-set and text. */
  function relates(terms, text) {
    const bt = tokenize(text);
    if (!bt.length) return false;
    for (const term of terms) {
      for (const t of tokenize(term)) {
        if (bt.some((x) => x === t || x.includes(t) || t.includes(x)))
          return true;
      }
    }
    return false;
  }
  /** Suggested members for a mission need (matched by skill, capped). */
  function peopleForNeed(need) {
    if (need.isResource) return [];
    const linkedNames = (need.linked ?? []).map((l) => l.name).filter(Boolean);
    const matched = PEOPLE.filter((p) => {
      const terms = [...(p.matchedSkills ?? []), ...(p.skills ?? [])];
      return (
        relates(terms, need.rawName) ||
        linkedNames.some((n) => relates(terms, n))
      );
    });
    return (matched.length ? matched : PEOPLE).slice(0, 4);
  }
  /** Free resource instances (Sp) for a resource need. */
  function resourcesForNeed(need) {
    if (!need.isResource) return [];
    const matched = AVAIL_RES.filter(
      (r) =>
        relates([r.name, r.template ?? ''], need.rawName) ||
        relates([need.rawName], r.name)
    );
    return (matched.length ? matched : AVAIL_RES).slice(0, 4);
  }
  /** Ready products (matanot) a weave offers that may fulfil this need. */
  function productsForNeed(need) {
    const linkedNames = (need.linked ?? []).map((l) => l.name).filter(Boolean);
    const matched = PRODUCTS.filter((m) => {
      const terms = [m.name, m.desc ?? ''];
      return (
        relates(terms, need.rawName) ||
        linkedNames.some((n) => relates(terms, n))
      );
    });
    return matched.slice(0, 3);
  }

  /* ===== Real chronicle (replaces the demo timeline for real wishes) ===== */
  function relTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(+d)) return '';
    const mins = Math.round((Date.now() - +d) / 60000);
    if (mins < 1) return $t('concierge.just_now');
    if (mins < 60) return $t('concierge.minutes_ago', { count: mins });
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return $t('concierge.hours_ago', { count: hrs });
    const days = Math.round(hrs / 24);
    return days === 1 ? $t('concierge.wp.yesterday') : $t('concierge.days_ago', { count: days });
  }
  const REAL_ACTIVITY = $derived.by(() => {
    const items = [];
    const props = data?.proposals ?? [];
    props.forEach((p) => {
      const color =
        p.status === 'accepted'
          ? 'green'
          : p.status === 'rejected' || p.status === 'expired'
            ? 'pink'
            : 'blue';
      const who = `${p.proposerName}${p.proposerProject?.name ? ' · ' + p.proposerProject.name : ''}`;
      // The proposal is the subject, never the person — a verb agreeing with the proposer would pick a gender for them.
      const text =
        p.status === 'accepted'
          ? $t('concierge.wp.chron_accepted', { who })
          : p.status === 'rejected'
            ? $t('concierge.wp.chron_rejected', { who })
            : p.autoGenerated
              ? $t('concierge.wp.chron_matched', { who })
              : $t('concierge.wp.chron_received', { who });
      items.push({
        color,
        time: relTime(p.createdAt),
        ts: p.createdAt ? +new Date(p.createdAt) : 0,
        text
      });
    });
    if (data?.wish?.lastMatchedAt) {
      items.push({
        color: 'gold',
        time: relTime(data.wish.lastMatchedAt),
        ts: +new Date(data.wish.lastMatchedAt),
        text: $t('concierge.wp.chron_scanned')
      });
    }
    const parts =
      (data?.wish?.extractedMissions?.length ?? 0) + (data?.wish?.extractedResources?.length ?? 0);
    items.push({
      color: 'pink',
      time: relTime(data?.wish?.createdAt),
      // the oldest event of the wish — it sorts last, where "published" belongs
      ts: data?.wish?.createdAt ? +new Date(data.wish.createdAt) : 0,
      text: parts > 0 ? $t('concierge.wp.chron_published_parts', { count: parts }) : $t('concierge.wp.chron_published')
    });
    return items.sort((a, b) => b.ts - a.ts);
  });
  const ACTIVITY_VIEW = $derived(REAL_ACTIVITY);

  /* ===== Extraction editing (review-stage corrections) ===== */
  let editing = $state(false);
  let editMissions = $state(/** @type {any[]} */ ([]));
  let editResources = $state(/** @type {any[]} */ ([]));
  let saveBusy = $state(false);
  let saveError = $state('');

  function startEdit() {
    editMissions = (data?.wish?.extractedMissions ?? []).map((m) => ({
      name: m.name,
      hoursEst: m.hoursEst ?? null,
      importance: m.importance === 'must' ? 'must' : 'nice',
      notes: m.notes || ''
    }));
    editResources = (data?.wish?.extractedResources ?? []).map((r) => ({
      name: r.name,
      quantityEst: r.quantityEst ?? null,
      kindOf: r.kindOf ?? null,
      importance: r.importance === 'must' ? 'must' : 'nice',
      notes: r.notes || ''
    }));
    saveError = '';
    editing = true;
  }
  function cancelEdit() {
    editing = false;
  }
  const addMission = () => {
    editMissions = [
      ...editMissions,
      { name: '', hoursEst: null, importance: 'nice', notes: '' }
    ];
  };
  const addResource = () => {
    editResources = [
      ...editResources,
      { name: '', quantityEst: null, importance: 'nice', notes: '' }
    ];
  };
  const removeMission = (i) => {
    editMissions = editMissions.filter((_, k) => k !== i);
  };
  const removeResource = (i) => {
    editResources = editResources.filter((_, k) => k !== i);
  };
  const flipMissionImp = (i) => {
    editMissions = editMissions.map((m, k) =>
      k === i
        ? { ...m, importance: m.importance === 'must' ? 'nice' : 'must' }
        : m
    );
  };
  const flipResourceImp = (i) => {
    editResources = editResources.map((r, k) =>
      k === i
        ? { ...r, importance: r.importance === 'must' ? 'nice' : 'must' }
        : r
    );
  };

  async function saveExtraction() {
    if (!wishId) return;
    saveBusy = true;
    saveError = '';
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'updateRatsonExtraction',
          params: {
            ratsonId: wishId,
            extracted_missions: editMissions
              .filter((m) => m.name.trim())
              .map((m) => ({
                name: m.name.trim(),
                hoursEst:
                  m.hoursEst === '' || m.hoursEst == null
                    ? null
                    : Number(m.hoursEst),
                importance: m.importance,
                notes: m.notes || ''
              })),
            extracted_resources: editResources
              .filter((r) => r.name.trim())
              .map((r) => ({
                name: r.name.trim(),
                quantityEst:
                  r.quantityEst === '' || r.quantityEst == null
                    ? null
                    : Number(r.quantityEst),
                kindOf: r.kindOf || null,
                importance: r.importance,
                notes: r.notes || ''
              }))
          }
        })
      });
      const out = await res.json();
      if (!out?.success) throw new Error(out?.error || $t('concierge.wp.err_save'));
      window.location.reload();
    } catch (err) {
      console.error('[concierge/[id]] save extraction failed:', err);
      saveError = err instanceof Error ? err.message : $t('concierge.wp.err_generic');
    } finally {
      saveBusy = false;
    }
  }

  function personLink(p) {
    return `/user/${p.id}`;
  }
  function resourceLink(r) {
    return r.ownerId ? `/user/${r.ownerId}` : '#';
  }

  /* ===== Reaching out to a grounded suggestion (creates a ratson_proposal) ===== */
  let inviteBusy = $state(/** @type {Record<string, boolean>} */ ({}));
  let inviteDone = $state(/** @type {Record<string, string>} */ ({}));
  let inviteError = $state('');

  /**
   * @param {string} sugKey  stable key for the suggestion card (busy/done state)
   * @param {{ kind:'person'|'resource'|'matanot', matanotId?:string|null, projectId?:string|null, targetUserId?:string|null, totalPrice?:number|null, pricingMode?:string|null, needIdx?:number, needIsResource?:boolean, label?:string }} payload
   */
  async function requestSuggestion(sugKey, payload) {
    if (!wishId || inviteBusy[sugKey] || inviteDone[sugKey]) return;
    inviteBusy = { ...inviteBusy, [sugKey]: true };
    inviteError = '';
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'requestSuggestion',
          params: { ratsonId: wishId, ...payload }
        })
      });
      const out = await res.json();
      if (!out?.success) throw new Error(out?.error || $t('concierge.wp.err_request'));
      inviteDone = {
        ...inviteDone,
        [sugKey]:
          out?.data?.track === 'service_request'
            ? $t('concierge.wp.service_request_sent')
            : $t('concierge.wp.invite_sent')
      };
    } catch (err) {
      console.error('[concierge/[id]] requestSuggestion failed:', err);
      inviteError = err instanceof Error ? err.message : $t('concierge.wp.err_generic');
    } finally {
      inviteBusy = { ...inviteBusy, [sugKey]: false };
    }
  }
  /* ── Customer authors the contract (PLAN_CONCIERGE §5.3) ───────────────────
   * Inviting a person no longer fires a bare proposal — it opens the mission
   * form in specMode so the wisher details the task (the offer). On submit we
   * persist it weave-less via requestWishMission, which also creates the draft
   * complex matanot + the unassigned BOM slot the provider later fills. */
  let specForPerson = $state(/** @type {any} */ (null));

  function invitePerson(p) {
    if (!wishId) return;
    const k = `p${p.id}`;
    if (inviteBusy[k] || inviteDone[k]) return;
    specForPerson = p;
  }

  async function submitPersonSpec(spec) {
    const p = specForPerson;
    if (!p || !wishId) return;
    const sugKey = `p${p.id}`;
    specForPerson = null;
    inviteBusy = { ...inviteBusy, [sugKey]: true };
    inviteError = '';
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'requestWishMission',
          params: {
            ratsonId: wishId,
            targetUserId: p.id,
            name: spec?.name || $nameOf(p) || $t('concierge.wp.kind_mission'),
            hours: spec?.hours ?? null,
            ratePerHour: spec?.ratePerHour ?? null,
            descrip: spec?.descrip || '',
            label: spec?.name || ''
          }
        })
      });
      const out = await res.json();
      if (!out?.success) throw new Error(out?.error || $t('concierge.wp.err_request'));
      inviteDone = { ...inviteDone, [sugKey]: $t('concierge.wp.offer_sent') };
      toast.success($t('concierge.wp.mission_offer_sent'));
    } catch (err) {
      console.error('[concierge/[id]] requestWishMission failed:', err);
      inviteError = err instanceof Error ? err.message : $t('concierge.wp.err_generic');
      toast.error(inviteError);
    } finally {
      inviteBusy = { ...inviteBusy, [sugKey]: false };
    }
  }

  /* ── Customer authors a resource offer (PLAN_CONCIERGE §5.3) — mirror of the
   * person→mission path. Inviting a resource provider opens ResourceCreator in
   * specMode so the wisher details the resource (the offer). On submit we persist
   * it weave-less via requestWishResource, which also ensures the draft complex
   * matanot + the unassigned BOM slot the provider later fills. */
  let specForResource = $state(/** @type {any} */ (null));

  function inviteResource(r, label) {
    if (!wishId || !r?.ownerId) return;
    const k = `r${r.id}`;
    if (inviteBusy[k] || inviteDone[k]) return;
    specForResource = { ...r, label };
  }

  async function submitResourceSpec(spec) {
    const r = specForResource;
    if (!r || !wishId) return;
    const sugKey = `r${r.id}`;
    specForResource = null;
    inviteBusy = { ...inviteBusy, [sugKey]: true };
    inviteError = '';
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'requestWishResource',
          params: {
            ratsonId: wishId,
            targetUserId: r.ownerId,
            name: spec?.name || r.name || $t('concierge.wp.kind_resource'),
            quantity: spec?.quantity ?? 1,
            price: spec?.price ?? r.price ?? null,
            kindOf: spec?.kindOf || 'total',
            descrip: spec?.descrip || '',
            label: spec?.name || r.label || ''
          }
        })
      });
      const out = await res.json();
      if (!out?.success) throw new Error(out?.error || $t('concierge.wp.err_request'));
      inviteDone = { ...inviteDone, [sugKey]: $t('concierge.wp.offer_sent') };
      toast.success($t('concierge.wp.resource_offer_sent'));
    } catch (err) {
      console.error('[concierge/[id]] requestWishResource failed:', err);
      inviteError = err instanceof Error ? err.message : $t('concierge.wp.err_generic');
      toast.error(inviteError);
    } finally {
      inviteBusy = { ...inviteBusy, [sugKey]: false };
    }
  }

  /** @param need the plan row asked from, if any — the request then shows on that row. */
  const requestProduct = (m, label, need = null) =>
    requestSuggestion(`m${m.id}`, {
      kind: 'matanot',
      matanotId: m.id,
      projectId: m.projectId,
      // Priced by quote: no number — the request opens at her budget, or open.
      totalPrice: m.pricingMode === 'quote' ? null : (m.price ?? 0),
      pricingMode: m.pricingMode ?? null,
      label,
      ...(need ? { needIdx: need.idx, needIsResource: need.isResource } : {})
    });

  /* ── Re-ground the wish for its place and re-run automatic matching — new
   * products that answer a need land on their rows (refreshWishMatches). ── */
  let refreshBusy = $state(false);
  async function refreshMatches() {
    if (!wishId || refreshBusy) return;
    refreshBusy = true;
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'refreshWishMatches',
          params: { ratsonId: wishId, rematch: true }
        })
      });
      const out = await res.json();
      if (!out?.success) throw new Error(out?.error || $t('concierge.wp.err_search'));
      const n = Number(out?.data?.proposalsCreated ?? 0);
      toast.success(n > 0 ? $t('concierge.wp.found_n', { count: n }) : $t('concierge.wp.search_updated'));
      window.location.reload();
    } catch (err) {
      console.error('[concierge/[id]] refreshWishMatches failed:', err);
      toast.error(err instanceof Error ? err.message : $t('concierge.wp.err_generic'));
    } finally {
      refreshBusy = false;
    }
  }

  /* ── Outside offers for rows nothing inside answers
   * (docs/inprogress/PLAN_CONCIERGE_EXTERNAL_SOURCES.md §5.1). The loader says which
   * rows are gaps and hands over a saved run; the search itself is the
   * `fetchExternalOffers` action — run once on its own when this wish was
   * never searched, and again only from the button. ── */
  const EXT = $derived(
    data?.external ?? { enabled: false, canSearch: false, gaps: {}, offers: [], fetchedAt: null, stale: false, never: true }
  );
  const EXT_GAP_COUNT = $derived(Object.keys(EXT.gaps ?? {}).length);
  /** Offers found by a search on this page; null = use what the loader saved. */
  let extFound = $state(/** @type {any[] | null} */ (null));
  let extDismissed = $state(/** @type {Record<string, boolean>} */ ({}));
  let extBusy = $state(false);
  let extFetchedAt = $state(/** @type {string | null} */ (null));
  let extRowBusy = $state(/** @type {Record<string, 'note' | 'dismiss' | null>} */ ({}));
  let extAutoRan = false;
  const EXT_OFFERS = $derived(
    (extFound ?? EXT.offers ?? []).filter((o) => !extDismissed[o.id])
  );
  const EXT_SHOWN_AT = $derived(extFetchedAt ?? EXT.fetchedAt ?? null);

  function rowKey(need) {
    return `${need.isResource ? 'r' : 'm'}:${need.idx}`;
  }
  function extOffersFor(need) {
    const key = rowKey(need);
    return EXT_OFFERS.filter((o) => o.matchedNeed?.key === key);
  }

  /** @type {Record<string, string>} */
  const EXT_STATUS_MSG = {
    too_soon: 'concierge.ext_too_soon',
    quota: 'concierge.ext_quota',
    error: 'concierge.ext_error',
    no_provider: 'concierge.ext_no_provider'
  };

  async function fetchExternal(force = false) {
    if (!wishId || extBusy) return;
    extBusy = true;
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'fetchExternalOffers',
          params: { ratsonId: String(wishId), force }
        })
      });
      const out = await res.json();
      if (!out?.success) throw new Error(out?.error || 'failed');
      const d = out.data ?? {};
      if (Array.isArray(d.offers)) extFound = d.offers;
      if (d.fetchedAt) extFetchedAt = d.fetchedAt;
      if (d.status === 'ok') {
        const n = d.offers?.length ?? 0;
        if (force || n > 0) {
          toast.success(n > 0 ? $t('concierge.ext_found', { count: n }) : $t('concierge.ext_none'));
        }
      } else if (EXT_STATUS_MSG[d.status] && (force || d.status !== 'no_provider')) {
        toast.message($t(EXT_STATUS_MSG[d.status]));
      }
    } catch (err) {
      console.error('[concierge/[id]] fetchExternalOffers failed:', err);
      if (force) toast.error($t('concierge.ext_error'));
    } finally {
      extBusy = false;
    }
  }

  $effect(() => {
    if (extAutoRan || !isOwner) return;
    if (!EXT.canSearch || !EXT.never || EXT_GAP_COUNT === 0) return;
    extAutoRan = true;
    fetchExternal(false);
  });

  /** Her own agent can do the searching: one line to paste into it. */
  async function copyAgentSearch() {
    try {
      await navigator.clipboard.writeText($t('concierge.ext_agent_prompt', { id: String(wishId) }));
      toast.success($t('concierge.ext_agent_copied'));
    } catch {
      toast.error($t('concierge.wp.err_generic'));
    }
  }

  async function dismissExternal(offer) {
    if (!wishId || extRowBusy[offer.id]) return;
    extRowBusy = { ...extRowBusy, [offer.id]: 'dismiss' };
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'dismissExternalOffer',
          params: { ratsonId: String(wishId), offerId: offer.id }
        })
      });
      const out = await res.json();
      if (!out?.success) throw new Error(out?.error || 'failed');
      extDismissed = { ...extDismissed, [offer.id]: true };
      toast.success($t('concierge.ext_dismissed'));
    } catch (err) {
      console.error('[concierge/[id]] dismissExternalOffer failed:', err);
      toast.error(err instanceof Error ? err.message : $t('concierge.wp.err_generic'));
    } finally {
      extRowBusy = { ...extRowBusy, [offer.id]: null };
    }
  }

  /** "📌" — the link and title land in the row's notes, where she keeps them. */
  async function saveExternalNote(row, offer) {
    if (!wishId || extRowBusy[offer.id]) return;
    extRowBusy = { ...extRowBusy, [offer.id]: 'note' };
    try {
      const { missions, resources } = currentExtractionPayload();
      const list = row.need.isResource ? resources : missions;
      const item = list[row.need.idx];
      if (!item) throw new Error('row not found');
      const line = `🔗 ${offer.title} - ${offer.url}`;
      item.notes = item.notes ? `${item.notes}\n${line}` : line;
      await persistExtraction(missions, resources, $t('concierge.ext_saved_note'));
    } catch (err) {
      console.error('[concierge/[id]] save external note failed:', err);
      toast.error(err instanceof Error ? err.message : $t('concierge.wp.err_generic'));
      extRowBusy = { ...extRowBusy, [offer.id]: null };
    }
  }

  /* ── Customer builds the plan freely (PLAN_CONCIERGE §0.1): add a mission /
   * define a resource with NO specific provider — an unassigned BOM slot for
   * cost estimate; a provider can be assigned later. ── */
  let addMissionOpen = $state(false);
  let addResourceOpen = $state(false);
  let addBusy = $state(false);

  async function submitAddMission(spec) {
    addMissionOpen = false;
    if (!wishId || addBusy) return;
    addBusy = true;
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'requestWishMission',
          params: {
            ratsonId: wishId,
            name: spec?.name || $t('concierge.wp.kind_mission'),
            hours: spec?.hours ?? null,
            ratePerHour: spec?.ratePerHour ?? null,
            descrip: spec?.descrip || '',
            label: spec?.name || ''
          }
        })
      });
      const out = await res.json();
      if (!out?.success) throw new Error(out?.error || $t('concierge.wp.err_add'));
      toast.success($t('concierge.wp.mission_added'));
      window.location.reload();
    } catch (err) {
      console.error('[concierge/[id]] add mission failed:', err);
      toast.error(err instanceof Error ? err.message : $t('concierge.wp.err_generic'));
    } finally {
      addBusy = false;
    }
  }

  async function submitAddResource(spec) {
    addResourceOpen = false;
    if (!wishId || addBusy) return;
    addBusy = true;
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'requestWishResource',
          params: {
            ratsonId: wishId,
            name: spec?.name || $t('concierge.wp.kind_resource'),
            quantity: spec?.quantity ?? 1,
            price: spec?.price ?? null,
            kindOf: spec?.kindOf || 'total',
            descrip: spec?.descrip || '',
            label: spec?.name || ''
          }
        })
      });
      const out = await res.json();
      if (!out?.success) throw new Error(out?.error || $t('concierge.wp.err_add'));
      toast.success($t('concierge.wp.resource_added'));
      window.location.reload();
    } catch (err) {
      console.error('[concierge/[id]] add resource failed:', err);
      toast.error(err instanceof Error ? err.message : $t('concierge.wp.err_generic'));
    } finally {
      addBusy = false;
    }
  }

  /* ── Full per-row plan editing (remove / edit a need) ──────────────────────
   * Both rebuild the wish's extracted_* arrays and persist via
   * updateRatsonExtraction — the same source buildPlanRows renders. The need's
   * `idx` maps the row back to its component in the correct kind's array. */
  function currentExtractionPayload() {
    return {
      missions: (data?.wish?.extractedMissions ?? []).map((m) => ({
        name: m.name,
        hoursEst: m.hoursEst ?? null,
        importance: m.importance === 'must' ? 'must' : 'nice',
        notes: m.notes || ''
      })),
      resources: (data?.wish?.extractedResources ?? []).map((r) => ({
        name: r.name,
        quantityEst: r.quantityEst ?? null,
        kindOf: r.kindOf ?? null,
        importance: r.importance === 'must' ? 'must' : 'nice',
        notes: r.notes || ''
      }))
    };
  }

  async function persistExtraction(missions, resources, okMsg) {
    const res = await fetch('/api/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        actionKey: 'updateRatsonExtraction',
        params: {
          ratsonId: wishId,
          extracted_missions: missions,
          extracted_resources: resources
        }
      })
    });
    const out = await res.json();
    if (!out?.success) throw new Error(out?.error || $t('concierge.wp.err_save'));
    if (okMsg) toast.success(okMsg);
    window.location.reload();
  }

  let rowBusy = $state(/** @type {Record<string, boolean>} */ ({}));

  async function deleteNeed(row) {
    if (!wishId || !isOwner) return;
    const hasAccepted = row.providers?.some((p) => p.status === 'accepted');
    const warn = hasAccepted
      ? $t('concierge.wp.confirm_remove_assigned')
      : $t('concierge.wp.confirm_remove', { name: row.need.rawName });
    if (!confirm(warn)) return;
    const key = `del-${row.need.isResource ? 'r' : 'm'}-${row.need.idx}`;
    if (rowBusy[key]) return;
    rowBusy = { ...rowBusy, [key]: true };
    try {
      const { missions, resources } = currentExtractionPayload();
      if (row.need.isResource) resources.splice(row.need.idx, 1);
      else missions.splice(row.need.idx, 1);
      await persistExtraction(missions, resources, $t('concierge.wp.removed_from_plan'));
    } catch (err) {
      console.error('[concierge/[id]] deleteNeed failed:', err);
      toast.error(err instanceof Error ? err.message : $t('concierge.wp.err_generic'));
      rowBusy = { ...rowBusy, [key]: false };
    }
  }

  /** "Look for someone again": the row goes back to the ones people are found for. */
  async function releaseNeed(row) {
    const key = `free-${row.need.place}`;
    if (!wishId || rowBusy[key]) return;
    rowBusy = { ...rowBusy, [key]: true };
    const r = await planCall({ op: 'release', wish: String(wishId), row: row.need.place, lang: $locale });
    if (r.ok) await invalidateAll();
    else toast.error($t('concierge.wp.err_save'));
    rowBusy = { ...rowBusy, [key]: false };
  }

  /** A plan over this wish's list, for the people it is sent to; or a new link for one that ended. */
  let planning = $state(false);
  async function planTogether() {
    if (!wishId || planning) return;
    planning = true;
    const r = await planCall({ op: 'together', wish: String(wishId), lang: $locale });
    if (r.ok) {
      track('plan_start', { via: 'concierge', guest: false });
      await invalidateAll();
      document.getElementById('plan')?.scrollIntoView({ block: 'start' });
    } else toast.error($t('concierge.new.together.failed'));
    planning = false;
  }

  /** @type {{ isResource:boolean, idx:number, initialSpec:any } | null} */
  let editTarget = $state(null);

  function editNeed(row) {
    if (!wishId || !isOwner) return;
    editTarget = {
      isResource: row.need.isResource,
      idx: row.need.idx,
      initialSpec: row.need.isResource
        ? {
            name: row.need.rawName,
            descrip: row.need.notes || '',
            price: row.need.bestPrice ?? null,
            quantity: row.need.quantityEst ?? 1,
            kindOf: row.need.kindOf || 'total'
          }
        : {
            name: row.need.rawName,
            descrip: row.need.notes || '',
            hours: row.need.hours ?? null
          }
    };
  }

  async function submitEditNeed(spec) {
    const tgt = editTarget;
    editTarget = null;
    if (!tgt || !wishId) return;
    try {
      const { missions, resources } = currentExtractionPayload();
      if (tgt.isResource) {
        if (resources[tgt.idx]) {
          resources[tgt.idx] = {
            ...resources[tgt.idx],
            name: spec?.name || resources[tgt.idx].name,
            quantityEst: spec?.quantity ?? resources[tgt.idx].quantityEst ?? null,
            kindOf: spec?.kindOf || resources[tgt.idx].kindOf || null,
            notes: spec?.descrip ?? resources[tgt.idx].notes ?? ''
          };
        }
      } else if (missions[tgt.idx]) {
        missions[tgt.idx] = {
          ...missions[tgt.idx],
          name: spec?.name || missions[tgt.idx].name,
          hoursEst: spec?.hours ?? missions[tgt.idx].hoursEst ?? null,
          notes: spec?.descrip ?? missions[tgt.idx].notes ?? ''
        };
      }
      await persistExtraction(missions, resources, $t('concierge.wp.plan_updated'));
    } catch (err) {
      console.error('[concierge/[id]] submitEditNeed failed:', err);
      toast.error(err instanceof Error ? err.message : $t('concierge.wp.err_generic'));
    }
  }

  /* ── Invite all matched suggestions at once (author one offer → send to each) ──
   * Reuses the same per-need suggestions rendered when a row has no provider. */
  /** @type {{ isResource:boolean, targets:any[], needName:string } | null} */
  let inviteAllTarget = $state(null);
  let inviteAllBusy = $state(false);

  function inviteAll(row) {
    if (!wishId || !isOwner) return;
    if (row.need.isResource) {
      const targets = resourcesForNeed(row.need)
        .filter((r) => r.ownerId)
        .map((r) => ({ userId: r.ownerId, label: r.name, price: r.price ?? null }));
      if (!targets.length) return;
      inviteAllTarget = { isResource: true, targets, needName: row.need.rawName };
    } else {
      const targets = peopleForNeed(row.need)
        .filter((p) => p.id)
        .map((p) => ({ userId: p.id, label: $nameOf(p) || $t('concierge.wp.provider') }));
      if (!targets.length) return;
      inviteAllTarget = { isResource: false, targets, needName: row.need.rawName };
    }
  }

  async function submitInviteAll(spec) {
    const tgt = inviteAllTarget;
    inviteAllTarget = null;
    if (!tgt || !wishId || inviteAllBusy) return;
    inviteAllBusy = true;
    try {
      const results = await Promise.allSettled(
        tgt.targets.map((tg) =>
          fetch('/api/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              actionKey: tgt.isResource
                ? 'requestWishResource'
                : 'requestWishMission',
              params: tgt.isResource
                ? {
                    ratsonId: wishId,
                    targetUserId: tg.userId,
                    name: spec?.name || tgt.needName || $t('concierge.wp.kind_resource'),
                    quantity: spec?.quantity ?? 1,
                    price: spec?.price ?? tg.price ?? null,
                    kindOf: spec?.kindOf || 'total',
                    descrip: spec?.descrip || '',
                    label: spec?.name || tgt.needName || ''
                  }
                : {
                    ratsonId: wishId,
                    targetUserId: tg.userId,
                    name: spec?.name || tgt.needName || $t('concierge.wp.kind_mission'),
                    hours: spec?.hours ?? null,
                    ratePerHour: spec?.ratePerHour ?? null,
                    descrip: spec?.descrip || '',
                    label: spec?.name || tgt.needName || ''
                  }
            })
          }).then((r) => r.json())
        )
      );
      const ok = results.filter(
        (r) => r.status === 'fulfilled' && r.value?.success
      ).length;
      if (ok > 0)
        toast.success($t('concierge.wp.sent_to_n', { ok, total: tgt.targets.length }));
      else toast.error($t('concierge.wp.err_send_offers'));
      window.location.reload();
    } catch (err) {
      console.error('[concierge/[id]] submitInviteAll failed:', err);
      toast.error(err instanceof Error ? err.message : $t('concierge.wp.err_generic'));
      inviteAllBusy = false;
    }
  }

  /* ── Publish a need to the community lev feed (PLAN_CONCIERGE §5.2) ──
   * Reuses open-mission/open-mashaabim → surfaces as a sugestmi/sugestma card
   * branded "קונסירג'". For missions we pass the wish's matched skill names so
   * it reaches users with those skills. ── */
  let publishBusy = $state(/** @type {Record<string, boolean>} */ ({}));
  let publishDone = $state(/** @type {Record<string, boolean>} */ ({}));

  /** Already out in the community — from this visit, or from the server (QA C-10:
   *  a local flag alone came back as a button after a reload, and a second press
   *  opened a duplicate open mission). */
  function isPublished(row) {
    if (publishDone[row.need.title]) return true;
    const list = row.need.isResource ? data?.published?.resources : data?.published?.missions;
    if (!Array.isArray(list) || list.length === 0) return false;
    const key = row.need.componentId != null ? String(row.need.componentId) : null;
    const name = String(row.need.rawName ?? row.need.title ?? '').trim().toLowerCase();
    return list.some(
      (p) => (key && p.extractedKey === key) || (name && String(p.name ?? '').trim().toLowerCase() === name)
    );
  }

  const skillNames = $derived(
    (ENRICH.skills ?? [])
      .map((s) => (typeof s === 'string' ? s : s?.name || s?.skillName))
      .filter(Boolean)
  );

  /* Resource publish opens the official resource-request form (ResourceCreator
   * in publishMode) so the wisher supplies the full spec — most importantly the
   * matched mashaabim template (→ the open-mashaabim becomes matchable to the
   * providers who actually hold this resource), plus max value, dates, recurring
   * and location. Missions still publish directly (skill-matched open mission). */
  /** @type {any} */
  let publishResourceTarget = $state(null);
  /** @type {any} */
  let publishMissionTarget = $state(null);

  /* Both kinds open the official form first (ResourceCreator / Mission in their
   * publish modes) so the wisher supplies the full spec before it goes out to
   * the community — for resources that means the matched mashaabim template,
   * max value, dates & location; for missions the skills/roles/hours that drive
   * the open-mission matcher. */
  function publishNeed(row) {
    const key = row.need.title;
    if (!wishId || publishBusy[key] || isPublished(row)) return;
    if (row.need.isResource) {
      publishResourceTarget = row;
    } else {
      publishMissionTarget = row;
    }
  }

  /** What the last publish really attached, shown once the form has closed — the
   *  skills (or the catalogue resource) the matcher will use, and anything that
   *  could not be attached. A failed publish lands here too, with a retry when
   *  trying again can help. @type {any} */
  let publishResult = $state(null);

  /** Action error code → what the wisher reads. Neither publishes anything. */
  const PUBLISH_ERRORS = /** @type {Record<string, string>} */ ({
    SKILLS_UNAVAILABLE: 'concierge.pub_skills_unavailable',
    SKILLS_NOT_ATTACHED: 'concierge.pub_skills_not_attached'
  });

  /** POST the publish; resolves to the action's data, throws `{ code, message }`. */
  async function postPublish(params) {
    const res = await fetch('/api/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actionKey: 'publishWishNeedToCommunity', params })
    });
    const out = await res.json().catch(() => null);
    if (out?.success) return out.data ?? {};
    const code = out?.error?.code ?? null;
    throw Object.assign(new Error($t(PUBLISH_ERRORS[code] ?? 'concierge.pub_failed')), { code });
  }

  async function submitPublishMission(spec) {
    const row = publishMissionTarget;
    publishMissionTarget = null;
    if (!row || !wishId) return;
    const key = row.need.title;
    if (publishBusy[key] || publishDone[key]) return;
    publishBusy = { ...publishBusy, [key]: true };
    try {
      const data = await postPublish({
        ratsonId: wishId,
        kind: 'mission',
        name: spec?.name || row.need.rawName,
        descrip: spec?.descrip || '',
        hours: spec?.hours ?? row.need.hours ?? null,
        perhour: spec?.ratePerHour ?? null,
        isMust: row.need.imp === 'must',
        extractedKey: row.need.componentId != null ? String(row.need.componentId) : null,
        skillNames:
          Array.isArray(spec?.skills) && spec.skills.length
            ? spec.skills
            : skillNames,
        skillIds: Array.isArray(spec?.skillIds) ? spec.skillIds : [],
        roleIds: Array.isArray(spec?.roleIds) ? spec.roleIds : [],
        workwayIds: Array.isArray(spec?.workwayIds) ? spec.workwayIds : []
      });
      publishDone = { ...publishDone, [key]: true };
      publishResult = { kind: 'mission', name: spec?.name || row.need.rawName, ...data };
    } catch (err) {
      console.error('[concierge/[id]] submitPublishMission failed:', err);
      // Nothing was published; the form's spec is kept so "try again" sends it
      // as it was, without making the wisher fill the form a second time.
      publishResult = {
        kind: 'mission',
        error: err instanceof Error ? err.message : $t('concierge.pub_failed'),
        // The same skills again would fail the same way — back to the form instead.
        retry: err?.code === 'SKILLS_NOT_ATTACHED' ? null : () => retryPublishMission(row, spec),
        edit: () => {
          publishResult = null;
          publishMissionTarget = row;
        }
      };
    } finally {
      publishBusy = { ...publishBusy, [key]: false };
    }
  }

  function retryPublishMission(row, spec) {
    publishResult = null;
    publishMissionTarget = row;
    submitPublishMission(spec);
  }

  async function submitPublishResource(payload) {
    const row = publishResourceTarget;
    publishResourceTarget = null;
    if (!row || !wishId) return;
    const key = row.need.title;
    if (publishBusy[key] || publishDone[key]) return;
    publishBusy = { ...publishBusy, [key]: true };
    try {
      const data = await postPublish({
        ratsonId: wishId,
        kind: 'resource',
        name: payload.name,
        descrip: payload.descrip || '',
        extractedKey: row.need.componentId != null ? String(row.need.componentId) : null,
        price: payload.price ?? null,
        easy: payload.easy ?? null,
        quantity: payload.quantity ?? null,
        kindOf: payload.kindOf ?? 'total',
        recurring: payload.recurring ?? false,
        linkto: payload.linkto || '',
        spnot: payload.spnot || '',
        mashaabimTemplateId: payload.mashaabimId ?? null,
        startDate: payload.startDate ?? null,
        endDate: payload.endDate ?? null,
        isMust: row.need.imp === 'must',
        isOnline: payload.isOnline ?? false,
        lat: payload.lat ?? null,
        lng: payload.lng ?? null,
        radius: payload.radius ?? null,
        location_hint: payload.location_hint ?? null
      });
      publishDone = { ...publishDone, [key]: true };
      publishResult = { kind: 'resource', name: payload.name, ...data };
    } catch (err) {
      console.error('[concierge/[id]] submitPublishResource failed:', err);
      publishResult = {
        kind: 'resource',
        error: err instanceof Error ? err.message : $t('concierge.pub_failed'),
        retry: () => {
          publishResult = null;
          publishResourceTarget = row;
          submitPublishResource(payload);
        }
      };
    } finally {
      publishBusy = { ...publishBusy, [key]: false };
    }
  }

  /* Real wish-forum messages (server-loaded from the wish chat_forum). */
  const FORUM_VIEW = $derived(data?.forumMessages ?? []);

  function forumRelTime(iso) {
    if (!iso) return '';
    const d = new Date(iso).getTime();
    if (!d) return '';
    const diff = (Date.now() - d) / 1000;
    if (diff < 60) return $t('concierge.just_now');
    if (diff < 3600) return $t('concierge.minutes_ago', { count: Math.round(diff / 60) });
    if (diff < 86400) return $t('concierge.hours_ago', { count: Math.round(diff / 3600) });
    return $t('concierge.days_ago', { count: Math.round(diff / 86400) });
  }

  /* ===== State ===== */
  let activeTab = $state('active');
  let extractionApproved = $state(true);
  let proposalBusy = $state(
    /** @type {Record<string, 'accepting' | 'hiding' | null>} */ ({})
  );
  let proposalError = $state('');
  const isOwner = $derived(!!data?.isOwner);
  const wishId = $derived(data?.wish?.id ?? null);

  async function callProposalAction(actionKey, proposalId) {
    if (!proposalId || !wishId) return;
    proposalBusy = {
      ...proposalBusy,
      [proposalId]:
        actionKey === 'acceptRatsonProposal' ? 'accepting' : 'hiding'
    };
    proposalError = '';
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey,
          params: { proposalId, ratsonId: wishId }
        })
      });
      const out = await res.json();
      if (!out?.success) throw new Error(out?.error?.message || out?.error || $t('concierge.wp.err_action'));
      if (out.data?.held) return void (await waitsForPayers());
      // Soft refresh — reload the page to pick up new server state.
      window.location.reload();
    } catch (err) {
      console.error('[concierge/[id]] action failed:', err);
      proposalError = err instanceof Error ? err.message : $t('concierge.wp.err_generic');
    } finally {
      proposalBusy = { ...proposalBusy, [proposalId]: null };
    }
  }
  /** Several pay, and it is outside what they signed: the supplier hears nothing yet (PLAN_GROUP_BUYERS §3). */
  async function waitsForPayers() {
    toast.info($t('concierge.neg_held'));
    counterFor = null;
    await invalidateAll();
    boardDrawn += 1;
  }
  /** The plan's board keeps its own copy of the plan; one more draws it from what was just read. */
  let boardDrawn = $state(0);
  /** What the people who pay see of this offer; null when one person pays. */
  const askOf = (proposalId) => PLAN?.board?.pay?.asks?.find((a) => a.id === String(proposalId)) ?? null;
  const acceptProposal = (id) => callProposalAction('acceptRatsonProposal', id);
  // There is no flat "no" to a stranger's proposal (C-10): a first-contact one can only be
  // hidden — nothing is decided and the provider is told nothing. One being negotiated is
  // answered with an approval or a counter instead.
  const hideProposal = (id) => callProposalAction('hideRatsonProposal', id);

  /* ===== The pace of the wish (QA C-9) =====
   * Silence is consent, at the pace of the wish: when the other side of a proposal does not
   * answer within this time, the version on the table is approved for them. 48 hours unless
   * the owner chose another of the four a rikma offers. */
  const PACE = ['feh', 'sth', 'nsh', 'sevend'];
  let paceBusy = $state(false);

  async function changePace(e) {
    const next = e.currentTarget.value;
    if (!wishId || paceBusy || next === (data?.wish?.restime ?? 'feh')) return;
    paceBusy = true;
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionKey: 'setWishRestime', params: { ratsonId: String(wishId), restime: next } })
      });
      const out = await res.json();
      if (!out?.success) throw new Error(out?.error?.message || $t('concierge.pace_error'));
      toast.success($t('concierge.pace_saved'));
      window.location.reload();
    } catch (err) {
      console.error('[concierge/[id]] setWishRestime failed:', err);
      toast.error(err instanceof Error ? err.message : $t('concierge.pace_error'));
      e.currentTarget.value = data?.wish?.restime ?? 'feh'; // the page still says what is true
    } finally {
      paceBusy = false;
    }
  }

  /* ===== Who may open the wish's page =====
   * A community wish published before the page opened to the web was promised to
   * registered members only, so it starts closed here and its owner decides. */
  let guestBusy = $state(false);

  async function changeGuestView(e) {
    const select = e.currentTarget;
    const open = select.value === 'everyone';
    if (!wishId || guestBusy || open === !!data?.guestOpen) return;
    guestBusy = true;
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionKey: 'setWishGuestView', params: { ratsonId: String(wishId), open } })
      });
      const out = await res.json();
      if (!out?.success) throw new Error(out?.error?.message || 'setWishGuestView failed');
      toast.success($t('concierge.guest_view_saved'));
      await invalidateAll();
    } catch (err) {
      console.error('[concierge/[id]] setWishGuestView failed:', err);
      toast.error($t('concierge.guest_view_error'));
      select.value = data?.guestOpen ? 'everyone' : 'members'; // the page still says what is true
    } finally {
      guestBusy = false;
    }
  }

  /** "Sat, 12 Oct, 14:30" in the reader's language — the runtime has the words. */
  function fmtDeadline(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString($locale || 'he', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /* ===== How the money works (PLAN_DEAL_PRICING_TRACKS P2) =====
   * Read only while the switch is on (data.pricing is null otherwise): a proposal's own
   * track, or the wish's when it has none. */
  const TRACKS = $derived(!!data?.pricing);
  const trackOf = (proposalId) =>
    data?.pricing?.proposals?.[String(proposalId)]?.track ?? data?.pricing?.wish ?? null;
  /** The deal's track if she closed now — what the disclosure above the close button tells. */
  const DEAL_TRACK = $derived(
    effectivePricingTrack(
      data?.pricing
        ? dealPricingTrack(
            data.pricing.wish,
            Object.values(data.pricing.proposals)
              .filter((p) => p.status === 'accepted')
              .map((p) => p.track)
          )
        : null
    )
  );

  /* ===== Counter on a proposal's terms (QA C-9) =====
   * There is no flat "no": terms she cannot take are answered with the terms she
   * could — hours and price, with the reason. The provider approves them or
   * answers back (src/lib/wish/proposalRounds.ts, action `counterRatsonProposal`). */
  let counterFor = $state(/** @type {string | null} */ (null));
  let counterCurrent = $state({ amount: null, price: null });
  let counterHours = $state(/** @type {number | string} */ (''));
  let counterPrice = $state(/** @type {number | string} */ (''));
  let counterNote = $state('');
  let counterBusy = $state(false);
  let counterError = $state('');
  let counterTrackFrom = $state(/** @type {'atCost'|'fixed'|null} */ (null));
  let counterTrack = $state(/** @type {'atCost'|'fixed'|null} */ (null));
  const counterTrackChanged = $derived(TRACKS && counterTrack != null && counterTrack !== counterTrackFrom);

  const counterRefusal = $derived.by(() => {
    if (!counterFor) return null;
    const r = refuseProposalCounter(
      counterCurrent,
      {
        amount: counterHours === '' ? undefined : counterHours,
        price: counterPrice === '' ? undefined : counterPrice
      },
      counterNote
    );
    // Same numbers, the other track: still a counter — as the server reads it.
    return r === 'same' && counterTrackChanged
      ? counterNote.trim().length < 8
        ? 'note'
        : null
      : r;
  });

  function openCounter(p) {
    counterFor = p.proposalId;
    const amount = p.negotiation?.amount ?? p.hours ?? p.qty ?? null;
    const price = p.negotiation?.price ?? p.price ?? null;
    counterCurrent = { amount, price };
    counterHours = amount ?? '';
    counterPrice = price ?? '';
    counterNote = '';
    counterError = '';
    counterTrackFrom = trackOf(p.proposalId);
    counterTrack = counterTrackFrom;
  }
  function closeCounter() {
    counterFor = null;
    counterError = '';
  }

  async function sendCounter(p) {
    if (!wishId || counterBusy || counterRefusal) return;
    counterBusy = true;
    counterError = '';
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'counterRatsonProposal',
          params: {
            proposalId: String(p.proposalId),
            ratsonId: String(wishId),
            ...(counterHours !== '' ? { hours: Number(counterHours) } : {}),
            ...(counterPrice !== '' ? { price: Number(counterPrice) } : {}),
            ...(counterTrackChanged ? { pricingTrack: counterTrack } : {}),
            note: counterNote.trim()
          }
        })
      });
      const out = await res.json();
      if (!out?.success) throw new Error(out?.error?.message || $t('concierge.neg_error'));
      if (out.data?.held) return void (await waitsForPayers());
      toast.success($t('concierge.neg_sent'));
      // Reload, like every other answer to a proposal, to pick up the new round.
      window.location.reload();
    } catch (err) {
      console.error('[concierge/[id]] counterRatsonProposal failed:', err);
      counterError = err instanceof Error ? err.message : $t('concierge.neg_error');
    } finally {
      counterBusy = false;
    }
  }

  /* ===== Close consent → materialize the partner weave (PLAN_CONCIERGE §5.3) ===== */
  let materializeBusy = $state(false);
  let materializeError = $state('');

  /* The wish is ready to close once at least one provider has accepted. The
   * server is the source of truth and rejects if any BOM slot is still
   * unassigned (returns a Hebrew message we surface). */
  const acceptedProviderCount = $derived(
    (data?.proposals ?? []).filter((p) => p.status === 'accepted').length
  );
  /* Once closed the wish is `fulfilled` and the deal exists — the button must
   * not stay live (a second click would be rejected by the server anyway). */
  const consentClosed = $derived(data?.wish?.status === 'fulfilled');
  const readyToClose = $derived(
    isOwner && acceptedProviderCount > 0 && !consentClosed
  );

  /* Closing opens the rikma and the deal with the parts that have an approved provider —
   * the others are left out. Closing while some have none is allowed (it is her wish), but
   * never silently (C-19): she is told which, and which of them she marked as a must, and
   * confirms. */
  // The server's count when it has one: it also sees the BOM lines an invited
  // supplier already holds (C-19). The page's own count otherwise.
  const UNFILLED = $derived(
    Array.isArray(data?.gaps) ? data.gaps : TOTAL_LINES.filter((l) => l.status !== 'accepted' && l.status !== 'taken')
  );
  const UNFILLED_MUST = $derived(UNFILLED.filter((l) => l.imp === 'must'));
  let confirmingClose = $state(false);
  /* ...and they need not be dropped: each can go on in the new rikma as an open mission /
   * resource, a part of this deal still to be taken. Whoever takes one is added to the
   * deal, so she signs it then (C-19, materializeWish → openWishGaps). On by default. */
  let openGaps = $state(true);
  function askToClose() {
    if (!readyToClose || materializeBusy) return;
    if (UNFILLED.length > 0) confirmingClose = true;
    else closeConsent();
  }

  /* The customer's own picture for the rikma that closing opens. Optional —
   * without one the server uses the wish's logo, else makes a concierge-medal
   * picture from the product's name (materializeWish → rikmaPicture). */
  let picId = $state('');
  let picPreview = $state('');
  let picBusy = $state(false);
  let picError = $state('');

  function clearPic() {
    if (picPreview) URL.revokeObjectURL(picPreview);
    picId = '';
    picPreview = '';
    picError = '';
  }

  async function onPickPic(e) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    input.value = ''; // picking the same file again must fire again
    if (!file || picBusy) return;
    picBusy = true;
    picError = '';
    try {
      const body = new FormData();
      body.append('files', file);
      const res = await fetch('/api/upload', { method: 'POST', body });
      if (!res.ok) throw new Error(`upload ${res.status}`);
      const out = await res.json();
      const id = out?.[0]?.id;
      if (!id) throw new Error('upload returned no file');
      if (picPreview) URL.revokeObjectURL(picPreview);
      picId = String(id);
      picPreview = URL.createObjectURL(file);
    } catch (err) {
      console.error('[concierge/[id]] rikma picture upload failed:', err);
      picError = $t('concierge.rikma_pic_error');
    } finally {
      picBusy = false;
    }
  }

  async function closeConsent() {
    if (!wishId || materializeBusy || picBusy) return;
    confirmingClose = false;
    materializeBusy = true;
    materializeError = '';
    try {
      const res = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actionKey: 'materializeWish',
          params: {
            ratsonId: wishId,
            ...(picId ? { profilePicId: picId } : {}),
            ...(UNFILLED.length > 0 && openGaps ? { openGaps: true } : {})
          }
        })
      });
      const out = await res.json();
      if (!out?.success) throw new Error(out?.error?.message || $t('concierge.wp.err_close'));
      toast.success($t('concierge.wp.closed_ok'));
      goto('/deals');
    } catch (err) {
      console.error('[concierge/[id]] materializeWish failed:', err);
      materializeError = err instanceof Error ? err.message : $t('concierge.wp.err_generic');
      toast.error(materializeError);
    } finally {
      materializeBusy = false;
    }
  }

  /* ===== Hero facts: only what the wish actually carries ===== */
  /** "3 hours ago" / "yesterday" in the reader's language — the runtime has the words. */
  function whenAgo(iso) {
    if (!iso) return '';
    const ms = new Date(iso).getTime();
    if (Number.isNaN(ms)) return '';
    const rtf = new Intl.RelativeTimeFormat($locale || 'he', { numeric: 'auto' });
    const secs = Math.round((ms - Date.now()) / 1000);
    const abs = Math.abs(secs);
    if (abs < 60) return rtf.format(0, 'second');
    if (abs < 3600) return rtf.format(Math.round(secs / 60), 'minute');
    if (abs < 86400) return rtf.format(Math.round(secs / 3600), 'hour');
    if (abs < 86400 * 30) return rtf.format(Math.round(secs / 86400), 'day');
    return new Date(ms).toLocaleDateString($locale || 'he', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }
  /** A calendar day as the wisher meant it (a bare date is local, not UTC midnight). */
  function fmtDay(iso) {
    if (!iso) return '';
    const d = new Date(String(iso).length === 10 ? `${iso}T00:00:00` : iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString($locale || 'he', {
      day: 'numeric',
      month: 'long',
      ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {})
    });
  }
  const WHEN_PUBLISHED = $derived(whenAgo(data?.wish?.createdAt));
  const STATUS_KEYS = {
    open: 'status_open',
    matching: 'status_matching',
    negotiating: 'status_negotiating',
    fulfilled: 'status_fulfilled',
    expired: 'status_expired',
    cancelled: 'status_cancelled'
  };
  const WISH_STATUS = $derived(
    DRAFT ? $t('concierge.plan.draft') : $t(`concierge.${STATUS_KEYS[data?.wish?.status] ?? 'status_open'}`)
  );
  /** When / where / budget — a fact the wisher did not give is simply not shown. */
  const HERO_METAS = $derived.by(() => {
    const w = data?.wish;
    if (!w) return [];
    const out = [];
    const a = fmtDay(w.startDate);
    const b = fmtDay(w.finnishDate);
    const when = a && b && a !== b ? `${a} → ${b}` : a || b;
    if (when) out.push({ icon: '📅', label: $t('concierge.hero_when'), text: when });
    const where = w.isOnline
      ? $t('concierge.hero_online')
      : w.locationHint
        ? [w.locationHint, w.radius ? $t('concierge.hero_radius', { distance: w.radius }) : '']
            .filter(Boolean)
            .join(' · ')
        : '';
    if (where) out.push({ icon: '📍', label: $t('concierge.hero_where'), text: where });
    const wishTrack = data?.pricing?.wish ?? null;
    if (wishTrack === 'fixed' && w.totalBounti === 0) {
      out.push({ icon: '💰', label: $t('concierge.track_fixed'), text: $t('concierge.track_free') });
    } else if (typeof w.totalBounti === 'number' && w.totalBounti > 0) {
      out.push({
        icon: '💰',
        label: wishTrack ? $t(`concierge.track_${wishTrack}`) : $t('concierge.hero_budget'),
        amount: w.totalBounti
      });
    }
    return out;
  });

  /* ===== The plan's tabs: really filter, really count ===== */
  const TABS = $derived([
    ['active', $t('concierge.tab_active', { count: ACTIVE_PROPOSALS.length })],
    ['rejected', $t('concierge.tab_rejected', { count: CLOSED_PROPOSALS.length })]
  ]);
  /** The providers of a row that belong to the tab being looked at. */
  const shownProviders = (row) =>
    row.providers.filter((p) => (activeTab === 'rejected') === (p.status === 'rejected'));
  const PLAN_TITLE = $derived(
    PROPOSER_COUNT === 0
      ? $t('concierge.plan_title_none')
      : PROPOSER_COUNT === 1
        ? $t('concierge.plan_title_one')
        : $t('concierge.plan_title_n', { count: PROPOSER_COUNT })
  );

  /* ===== Derived ===== */
  const wishCurrency = $derived(normalizeCode(data.wish?.currency) ?? DEFAULT_CURRENCY);
  const planCurrencies = $derived(new Set(TOTAL_LINES.filter((line) => line.status !== 'open' && line.status !== 'taken').map((line) => normalizeCode(line.currency) ?? wishCurrency)));
  const planCurrency = $derived(planCurrencies.size > 1 ? null : [...planCurrencies][0] ?? wishCurrency);
  const grandTotal = $derived(TOTAL_LINES.reduce((s, l) => s + l.price, 0));
  const coveredPct = $derived(
    TOTAL_LINES.length === 0
      ? 0
      : Math.round(
          (100 * TOTAL_LINES.filter((l) => l.status !== 'open').length) /
            TOTAL_LINES.length
        )
  );
  const acceptedCount = $derived(
    HARMONY.filter((p) => p.state === 'accepted').length
  );

  /* ===== Harmony ring geometry ===== */
  const CX = 130,
    CY = 130,
    RR = 86;
  const harmonyPositions = $derived(
    HARMONY.map((p, i) => {
      const angle = -Math.PI / 2 + (i / HARMONY.length) * Math.PI * 2;
      return {
        ...p,
        x: CX + RR * Math.cos(angle),
        y: CY + RR * Math.sin(angle)
      };
    })
  );

  /* ===== Helpers ===== */
  function stateColor(s) {
    return s === 'accepted'
      ? 'var(--cg-mint)'
      : s === 'pending'
        ? 'var(--cg-sky)'
        : 'var(--cg-muted)';
  }
  function discBorder(s) {
    return s === 'accepted'
      ? 'rgb(var(--cg-mint-rgb) / 0.6)'
      : s === 'pending'
        ? 'rgb(var(--cg-sky-rgb) / 0.6)'
        : 'rgb(var(--cg-gold-rgb) / 0.5)';
  }
  function gemCls(imp) {
    return imp === 'must' ? 'gem' : 'gem gem-gold';
  }
  function fmt(n) {
    return n.toLocaleString('he-IL');
  }
  function forumColor(c) {
    return c === 'green' ? 'var(--cg-mint)' : c === 'blue' ? 'var(--cg-sky)' : 'var(--cg-goldhi)';
  }
  function forumBorder(c) {
    return c === 'green'
      ? 'rgb(var(--cg-mint-rgb) / 0.5)'
      : c === 'blue'
        ? 'rgb(var(--cg-sky-rgb) / 0.5)'
        : 'rgb(var(--cg-gold-rgb) / 0.5)';
  }
</script>

<svelte:head>
  <title>{data?.wish?.name ? `${data.wish.name} · 1💗1` : $t('concierge.title')}</title>
</svelte:head>

{#snippet board()}
  <!-- The plan people fill in by its link, as its owner works on it (PLAN_LIVING_WISH C3). -->
  <PlanShell embedded id="plan">
    {#key `${PLAN.board.key}/${boardDrawn}`}
      <PlanBoard
        plan={PLAN.board}
        signedIn
        wish={DRAFT ? 'draft' : 'live'}
        onchange={(closed) => (closed || !DRAFT) && invalidateAll()}
      />
    {/key}
  </PlanShell>
{/snippet}

<!-- ===================================================================
     MAIN SCREEN — Concierge deal detail (mock, design-only)
     =================================================================== -->
<div class="cp">
  <!-- ── HEADER ─────────────────────────────────────────────────────── -->
  <header class="hdr">
    <div class="hdr-logo">
      <img src="/logo-concierge.png" class="hdr-coin" alt="Concierge" />
      <div class="hdr-brand">
        <span class="hdr-dot"></span>
        <span class="hdr-name">Concierge</span>
        <span class="hdr-sub hide-xs">{$t('concierge.new.brandSub')}</span>
      </div>
    </div>

    {#if !page.data.twoSides}<nav class="hdr-nav hide-sm">
      <a href="/lev" class="nav-lnk">{$t('concierge.new.nav.overview')}</a>
      <a href="/concierge" class="nav-lnk nav-act">{$t('concierge.new.nav.wishes')}</a>
      <a href="/deals" class="nav-lnk">{$t('concierge.new.nav.deals')}</a>
      <a href="/moach" class="nav-lnk">{$t('concierge.new.nav.moach')}</a>
    </nav>{/if}

    <div class="hdr-right">
      <ConciergeBell items={data?.bell ?? []} notices={data?.notices ?? null} />
      <a class="av-btn" href="/me">
        {#if $uPic}
          <img src={$uPic} alt={$t('concierge.wp.profile')} class="av-img" />
        {:else}
          {$t('concierge.new.avatarFallback')}
        {/if}
      </a>
    </div>
  </header>

  <!-- ── SHELL ──────────────────────────────────────────────────────── -->
  <div class="shell">
    <div class="wrap">
      <!-- TOP BAR -->
      <div class="topbar anim">
        <!-- The deal's stages: shaping (here) → approval → carrying out → closed (PLAN_DIRECT_OFFER P1) -->
        <DealStages stages={data?.stages ?? []} variant="concierge" />
        <!-- Wish code + CTA -->
        <div class="topbar-right">
          <span class="code-lbl hide-xs">{$t('concierge.wp.code_label')}</span>
          <code class="wish-code">{WISH_CODE}</code>
          <a href="/concierge/new" class="btn-ghost btn-xs">{$t('concierge.wp.new_wish')}</a>
        </div>
      </div>

      <!-- WISH HERO -->
      <div class="facet wish-glow anim anim-d1">
        <div class="hero-inner">
          <div class="hero-av">{WISH_AVATAR}</div>
          <div class="hero-body">
            <div class="hero-meta">
              <span class="badge-open">{WISH_STATUS}</span>
              {#if WHEN_PUBLISHED && !DRAFT}
                <span class="dim">·</span>
                <span class="muted"
                  >{$t('concierge.hero_published', { when: WHEN_PUBLISHED })}</span
                >
              {/if}
              <span class="dim hide-xs">·</span>
              <span class="muted hide-xs"
                >{$t('concierge.hero_by', { name: WISH_AUTHOR })}</span
              >
              {#if data?.wish?.offeredBy}
                <!-- A direct offer she took (PLAN_DIRECT_OFFER): whose terms she started from. -->
                <span class="dim">·</span>
                <span class="offer-from"
                  >{$t('directOffer.wish.banner', { name: data.wish.offeredBy.name })}</span
                >
              {/if}
            </div>
            <h1 class="hero-title">{WISH_TEXT}</h1>
            <div class="hero-long rich-wrap">
              <RichText
                outpot={WISH_LONG}
                editable={false}
                trans={true}
                sml={true}
              />
            </div>
            {#if isOwner && data?.wish && !OVER && !DRAFT}
              <!-- Changing the terms is part of the negotiation (PLAN_DIRECT_OFFER §4.3). -->
              <WishTermsEditor wish={data.wish} />
            {/if}
          </div>
        </div>
        {#if HERO_METAS.length > 0}
          <div class="hero-footer">
            <div class="hero-metas">
              {#each HERO_METAS as meta (meta.label)}
                <div class="metai">
                  <span class="mi-icon">{meta.icon}</span>
                  <div>
                    <div class="mi-lbl">{meta.label}</div>
                    <div class="mi-val">
                      {#if meta.amount != null}<Money amount={meta.amount} />{:else}{meta.text}{/if}
                    </div>
                  </div>
                </div>
              {/each}
            </div>
          </div>
        {/if}
      </div>

      {#if DRAFT}
        <!-- PLANNING STAGE: the list is developed with others, and publishing is its own step -->
        <div class="plan-stage">{@render board()}</div>
        <div class="plan-next">
          <div>
            <h2>{$t('concierge.plan.publishTitle')}</h2>
            <p>{$t('concierge.plan.publishBody')}</p>
          </div>
          <a href={`/concierge/new?draft=${wishId}`} class="btn-jewel">{$t('concierge.plan.publishGo')}</a>
        </div>
      {:else}
      <!-- EXTRACTION STRIP -->
      <div class="extstrip anim anim-d2">
        <div class="extstrip-hdr">
          <img src="/botlogo.png" class="bot-av" alt="Lev" />
          <div class="ext-labels">
            <div class="lev-title">{$t('concierge.wp.lev_title')}</div>
            <div class="lev-sub">
              {extractionApproved
                ? $t('concierge.wp.lev_sub_approved')
                : $t('concierge.wp.lev_sub_pending')}
            </div>
          </div>
          {#if editing}
            <div style="display:flex;gap:6px">
              <button
                class="btn-jewel"
                style="padding:8px 16px;font-size:13px"
                disabled={saveBusy}
                onclick={saveExtraction}
                >{saveBusy ? $t('concierge.wp.saving') : $t('concierge.wp.save')}</button
              >
              <button
                class="btn-ghost"
                style="padding:8px 14px;font-size:13px"
                disabled={saveBusy}
                onclick={cancelEdit}>{$t('concierge.wp.cancel')}</button
              >
            </div>
          {:else}
            {#if isOwner}
              <button
                class="btn-ghost"
                style="padding:8px 14px;font-size:13px"
                onclick={startEdit}>{$t('concierge.wp.edit_breakdown')}</button
              >
              {#if wishId}
                <!-- The same list the owner's agent edits (PLAN_AI_SIGNUP_CONCIERGE §7.3). -->
                <WishAssistantLauncher ratsonId={String(wishId)} onApplied={() => invalidateAll()} />
              {/if}
            {/if}
            {#if extractionApproved}
              <span class="sbadge ready">{$t('concierge.wp.breakdown_approved')}</span>
            {:else}
              <button
                class="btn-jewel"
                style="padding:8px 16px;font-size:13px"
                onclick={() => (extractionApproved = true)}>{$t('concierge.wp.approve')}</button
              >
            {/if}
          {/if}
        </div>

        {#if editing}
          {#if saveError}
            <div
              style="margin-bottom:12px;padding:9px 13px;background:rgb(var(--cg-pink-rgb) / .06);border:1px solid rgb(var(--cg-pink-rgb) / .3);border-radius:10px;font-family:'Bellefair',serif;font-size:13px;color:var(--cg-pink)"
            >
              {saveError}
            </div>
          {/if}
          <div class="extgrid">
            <div>
              <div class="extcol-lbl">{$t('concierge.wp.missions')}</div>
              <div class="edit-list">
                {#each editMissions as m, i (i)}
                  <div class="edit-row">
                    <button
                      class="imp-toggle {m.importance}"
                      title={$t('concierge.wp.must_nice')}
                      onclick={() => flipMissionImp(i)}
                      >{m.importance === 'must' ? $t('concierge.wp.must') : $t('concierge.wp.nice')}</button
                    >
                    <input
                      class="edit-in"
                      placeholder={$t('concierge.wp.mission_name')}
                      bind:value={m.name}
                    />
                    <input
                      class="edit-num"
                      type="number"
                      min="0"
                      step="0.5"
                      placeholder={$t('concierge.wp.hours_ph')}
                      bind:value={m.hoursEst}
                    />
                    <button
                      class="edit-del"
                      title={$t('concierge.wp.remove')}
                      onclick={() => removeMission(i)}>✕</button
                    >
                  </div>
                {/each}
                <button class="edit-add" onclick={addMission}
                  >{$t('concierge.wp.add_mission')}</button
                >
              </div>
            </div>
            <div>
              <div class="extcol-lbl">{$t('concierge.wp.resources')}</div>
              <div class="edit-list">
                {#each editResources as r, i (i)}
                  <div class="edit-row">
                    <button
                      class="imp-toggle {r.importance}"
                      title={$t('concierge.wp.must_nice')}
                      onclick={() => flipResourceImp(i)}
                      >{r.importance === 'must' ? $t('concierge.wp.must') : $t('concierge.wp.nice')}</button
                    >
                    <input
                      class="edit-in"
                      placeholder={$t('concierge.wp.resource_name')}
                      bind:value={r.name}
                    />
                    <input
                      class="edit-num"
                      type="number"
                      min="0"
                      step="1"
                      placeholder={$t('concierge.wp.qty')}
                      bind:value={r.quantityEst}
                    />
                    <button
                      class="edit-del"
                      title={$t('concierge.wp.remove')}
                      onclick={() => removeResource(i)}>✕</button
                    >
                  </div>
                {/each}
                <button class="edit-add" onclick={addResource}
                  >{$t('concierge.wp.add_resource')}</button
                >
              </div>
            </div>
          </div>
        {:else}
          <div class="extgrid">
            <div>
              <div class="extcol-lbl">{$t('concierge.wp.missions_found')}</div>
              <div class="chips">
                {#if MISSIONS.length === 0}<span class="muted"
                    >{$t('concierge.breakdown_none')}</span
                  >{/if}
                {#each MISSIONS.filter((m) => !m.off) as m, i (i)}
                  <span class="chip {m.taken ? '' : m.imp}">
                    <span class={gemCls(m.imp)} style="width:6px;height:6px"
                    ></span>
                    {m.name}{m.hours ? ` · ` : ''}{#if m.hours}<span
                        style="opacity:.7">{$t('concierge.wp.hours_short', { count: m.hours })}</span
                      >{/if}{#if m.taken}<span style="opacity:.7">&nbsp;· {$t('concierge.plan.taken')}</span>{/if}
                  </span>
                {/each}
              </div>
            </div>
            <div>
              <div class="extcol-lbl">{$t('concierge.wp.resources_found')}</div>
              <div class="chips">
                {#if RESOURCES.length === 0}<span class="muted"
                    >{$t('concierge.breakdown_none')}</span
                  >{/if}
                {#each RESOURCES.filter((r) => !r.off) as r, i (i)}
                  <span class="chip {r.taken ? '' : r.imp}">
                    <span class={gemCls(r.imp)} style="width:6px;height:6px"
                    ></span>
                    {r.name}
                    {r.qty ? `· ×${r.qty}` : ''}
                    {#if r.taken}<span style="opacity:.7">· {$t('concierge.plan.taken')}</span>{/if}
                  </span>
                {/each}
              </div>
            </div>
          </div>
        {/if}
      </div>

      <!-- MAIN LAYOUT: plan + right rail -->
      <div class="layout">
        <!-- ── MAIN COLUMN ── -->
        <main>
          <div class="section-label">
            <span class="lead"
              ><span class="gem"></span>{PLAN_TITLE}</span
            >
          </div>

          {#if isOwner && PLAN?.board}
            {@render board()}
          {:else if isOwner && !OVER && (!PLAN || PLAN.mine)}
            <div class="plan-next">
              <div>
                <h2>{$t('concierge.new.together.title')}</h2>
                <p>{$t('concierge.plan.invite')}</p>
              </div>
              <button type="button" class="btn-ghost" disabled={planning} onclick={planTogether}
                >{$t(planning ? 'concierge.new.together.busy' : 'concierge.new.together.go')}</button
              >
            </div>
          {/if}

          {#if isOwner}
            <div class="pace">
              <label for="pace-sel">{$t('concierge.pace_title')}</label>
              <select
                id="pace-sel"
                value={data?.wish?.restime ?? 'feh'}
                onchange={changePace}
                disabled={paceBusy}
              >
                {#each PACE as v (v)}
                  <option value={v}>{$t(`concierge.pace_${v}`)}</option>
                {/each}
              </select>
              <small>{$t('concierge.pace_hint')}</small>
            </div>
          {/if}

          {#if isOwner && data?.guestOpen != null}
            <div class="pace">
              <label for="guest-view-sel">{$t('concierge.guest_view_title')}</label>
              <select
                id="guest-view-sel"
                value={data.guestOpen ? 'everyone' : 'members'}
                onchange={changeGuestView}
                disabled={guestBusy}
              >
                <option value="everyone">{$t('concierge.guest_view_everyone')}</option>
                <option value="members">{$t('concierge.guest_view_members')}</option>
              </select>
              {#if data.guestOpen}
                <ShareLink
                  path={`/wish/${wishId}`}
                  title={WISH_TEXT}
                  desc={$t('ui.share.wish')}
                  hashtags={['1lev1', 'wish']}
                  size={22}
                  align="start"
                />
              {/if}
              <small>{$t('concierge.guest_view_hint')}</small>
            </div>
          {/if}

          {#if isOwner && data?.pool && data?.wish}
            <WishPoolCard pool={data.pool} wish={data.wish} />
          {/if}

          <div class="tabs">
            {#each TABS as [key, lbl] (key)}
              <button
                class="tab {activeTab === key ? 'active' : ''}"
                onclick={() => (activeTab = key)}>{lbl}</button
              >
            {/each}
          </div>

          {#if isOwner}
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px">
              <button
                class="btn-ghost"
                style="padding:8px 14px;font-size:12px"
                disabled={addBusy}
                onclick={() => (addMissionOpen = true)}
                >{$t('concierge.wp.add_mission_plan')}</button
              >
              <button
                class="btn-ghost"
                style="padding:8px 14px;font-size:12px"
                disabled={addBusy}
                onclick={() => (addResourceOpen = true)}
                >{$t('concierge.wp.define_resource')}</button
              >
              <button
                class="btn-ghost"
                style="padding:8px 14px;font-size:12px"
                disabled={refreshBusy}
                onclick={refreshMatches}
                >{refreshBusy ? $t('concierge.wp.searching') : $t('concierge.wp.research')}</button
              >
              {#if EXT_GAP_COUNT > 0}
                <button
                  class="btn-ghost"
                  style="padding:8px 14px;font-size:12px"
                  onclick={copyAgentSearch}>{$t('concierge.ext_agent_ask')}</button
                >
              {/if}
              {#if EXT.canSearch && EXT_GAP_COUNT > 0}
                <button
                  class="btn-ghost"
                  style="padding:8px 14px;font-size:12px"
                  disabled={extBusy}
                  onclick={() => fetchExternal(!EXT.never || !!extFound)}
                  >{extBusy
                    ? `⏳ ${$t('concierge.ext_searching')}`
                    : EXT.never && !extFound
                      ? $t('concierge.ext_fetch')
                      : $t('concierge.ext_refetch')}</button
                >
              {/if}
            </div>
          {/if}

          {#if EXT.enabled && EXT_GAP_COUNT > 0 && (EXT_OFFERS.length > 0 || extBusy || EXT.stale)}
            <div class="ext-note">
              <div class="ext-note-h">✶ {$t('concierge.ext_title')}</div>
              <div class="ext-note-b">
                {$t(
                  EXT_OFFERS.length > 0 && EXT_OFFERS.every((o) => o.provider === 'agent')
                    ? 'concierge.ext_disclaimer_agent'
                    : 'concierge.ext_disclaimer'
                )}
              </div>
              {#if extBusy}
                <div class="ext-note-s">⏳ {$t('concierge.ext_searching')}</div>
              {:else if EXT.stale && !extFound}
                <div class="ext-note-s">{$t('concierge.ext_stale')}</div>
              {/if}
            </div>
          {/if}

          {#if proposalError}
            <div
              style="margin-bottom:14px;padding:10px 14px;background:rgb(var(--cg-pink-rgb) / .06);border:1px solid rgb(var(--cg-pink-rgb) / .3);border-radius:12px;font-family:'Bellefair',serif;font-size:13px;color:var(--cg-pink)"
            >
              {proposalError}
            </div>
          {/if}

          {#if PLAN_ROWS.length === 0}
            <div class="no-prov">
              <span style="font-size:20px;opacity:.4">✶</span>
              <div
                style="font-family:'Bellefair',serif;font-size:13px;color:var(--cg-muted)"
              >
                {$t('concierge.plan_empty')}
              </div>
            </div>
          {:else if activeTab === 'rejected' && CLOSED_PROPOSALS.length === 0}
            <div class="no-prov">
              <div
                style="font-family:'Bellefair',serif;font-size:13px;color:var(--cg-muted)"
              >
                {$t('concierge.tab_rejected_empty')}
              </div>
            </div>
          {/if}

          {#each PLAN_ROWS as row, ri (row.need.place)}
            {@const met = row.need.taken || row.providers.some(
              (p) => p.status === 'accepted' || p.status === 'pending'
            )}
            {@const shown = shownProviders(row)}
            {#if activeTab === 'active' || shown.length > 0}
            <div
              class="plan-row {met ? 'met' : ''}"
              style="animation-delay:{(ri + 2) * 0.08}s"
            >
              <div class="need">
                <div class="need-kind">
                  <span class={gemCls(row.need.imp)}></span>
                  <span
                    style="font-size:10px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:{row
                      .need.imp === 'must'
                      ? 'var(--cg-pink)'
                      : 'var(--cg-goldhi)'}"
                  >
                    {row.need.imp === 'must' ? $t('concierge.wp.must') : $t('concierge.wp.nice')} · {row.need
                      .kind}
                  </span>
                </div>
                <div class="need-title">{row.need.title}</div>
                <div class="need-detail">{row.need.detail}</div>
                <div class="need-ftr">
                  {#if row.need.hours}<span class="muted" style="font-size:12px"
                      >⏱ {$t('concierge.wp.hours_short', { count: row.need.hours })}</span
                    >{/if}
                  {#if row.need.bestPrice}<span
                      style="font-size:12px;color:var(--cg-goldhi)"
                      ><Money amount={row.need.bestPrice} currency={row.providers.find((p) => p.price === row.need.bestPrice)?.currency} /></span
                    >{/if}
                  {#if isOwner}
                    <span class="need-tools">
                      <button
                        class="btn-ghost"
                        style="padding:4px 10px;font-size:11px"
                        onclick={() => editNeed(row)}>{$t('concierge.wp.edit')}</button
                      >
                      <button
                        class="btn-ghost need-del"
                        style="padding:4px 10px;font-size:11px"
                        disabled={rowBusy[
                          `del-${row.need.isResource ? 'r' : 'm'}-${row.need.idx}`
                        ]}
                        onclick={() => deleteNeed(row)}>{$t('concierge.wp.remove_x')}</button
                      >
                      {#if isPublished(row)}
                        <span style="font-size:11px;color:var(--cg-mint)"
                          >{$t('concierge.wp.published')}</span
                        >
                      {:else if !row.need.taken}
                        <button
                          class="btn-ghost"
                          style="padding:4px 10px;font-size:11px"
                          disabled={publishBusy[row.need.title]}
                          onclick={() => publishNeed(row)}
                          >{publishBusy[row.need.title]
                            ? '⏳'
                            : $t('concierge.wp.publish')}</button
                        >
                      {/if}
                    </span>
                  {/if}
                </div>
              </div>
              <div class="opt-grid">
                {#if activeTab === 'active' && shown.length === 0 && row.need.taken}
                  <div class="no-prov">
                    <span class="gem gem-green"></span>
                    <p dir="auto" style="margin:0;font-family:'Bellefair',serif;font-size:15px;color:var(--cg-ink)">
                      {takenText(row.need.takenBy)}
                    </p>
                    {#if isOwner && PLAN?.mine}
                      <button
                        class="btn-ghost"
                        style="padding:6px 14px;font-size:12px"
                        disabled={rowBusy[`free-${row.need.place}`]}
                        onclick={() => releaseNeed(row)}>{$t('concierge.plan.release')}</button
                      >
                    {/if}
                  </div>
                {:else if activeTab === 'active' && shown.length === 0}
                  {@const sugP = peopleForNeed(row.need)}
                  {@const sugR = resourcesForNeed(row.need)}
                  {@const sugM = productsForNeed(row.need)}
                  {#if sugP.length || sugR.length || sugM.length}
                    {@const invitable = row.need.isResource
                      ? sugR.filter((r) => r.ownerId).length
                      : sugP.filter((p) => p.id).length}
                    <div class="sug-wrap">
                      <div class="sug-lbl-row">
                        <div class="sug-lbl">{$t('concierge.wp.maybe_fit')}</div>
                        {#if isOwner && invitable > 1}
                          <button
                            class="btn-jewel"
                            style="padding:5px 12px;font-size:11px"
                            disabled={inviteAllBusy}
                            onclick={() => inviteAll(row)}
                            >{$t('concierge.wp.invite_all', { count: invitable })}</button
                          >
                        {/if}
                      </div>
                      {#each sugM as m (m.id)}
                        {@const k = `m${m.id}`}
                        <div class="scard">
                          <div class="disc disc-sm">🎁</div>
                          <div style="flex:1;min-width:0">
                            <div class="pname" style="font-size:14px">
                              {m.name}
                            </div>
                            <div class="sug-skills">
                              {#if m.projectName}<span class="pbadge"
                                  >{m.projectName}</span
                                >{/if}
                              <span class="pproj">{$t('concierge.wp.ready_product')}</span>
                              {#if m.distanceKm != null}<span class="pproj"
                                  >· {$t('concierge.km_away', { distance: m.distanceKm })}</span
                                >{/if}
                              {#if m.pricingMode === 'quote'}<span
                                  style="color:var(--cg-goldhi);font-size:12px">{$t('concierge.wp.by_quote')}</span
                                >{:else if m.price != null}<span
                                  style="color:var(--cg-goldhi);font-size:12px"
                                  ><Money amount={m.price} currency={m.currencyCode ?? DEFAULT_CURRENCY} /></span
                                >{/if}
                            </div>
                          </div>
                          {#if inviteDone[k]}
                            <span
                              class="sbadge ready"
                              style="padding:6px 10px;font-size:11px"
                              >✓ {inviteDone[k]}</span
                            >
                          {:else if isOwner}
                            <button
                              class="btn-jewel"
                              style="padding:6px 12px;font-size:12px"
                              disabled={inviteBusy[k]}
                              onclick={() => requestProduct(m, row.need.title, row.need)}
                              >{inviteBusy[k] ? '⏳' : $t('concierge.wp.request_service')}</button
                            >
                          {/if}
                        </div>
                      {/each}
                      {#each sugP as p (p.id)}
                        {@const k = `p${p.id}`}
                        <div class="scard">
                          <div class="disc disc-sm">
                            {($nameOf(p) || '··').slice(0, 2)}
                          </div>
                          <div style="flex:1;min-width:0">
                            <div class="pname" style="font-size:14px">
                              {$nameOf(p) || $t('concierge.wp.member')}
                            </div>
                            <div class="sug-skills">
                              {#each (p.matchedSkills?.length ? p.matchedSkills : p.skills).slice(0, 3) as s (s)}<span
                                  class="pbadge">{vocabName(s, $locale)}</span
                                >{/each}
                              {#if p.projects?.length}<span class="pproj"
                                  >· {p.projects[0]}</span
                                >{/if}
                            </div>
                          </div>
                          {#if inviteDone[k]}
                            <span
                              class="sbadge ready"
                              style="padding:6px 10px;font-size:11px"
                              >✓ {inviteDone[k]}</span
                            >
                          {:else if isOwner}
                            <button
                              class="btn-ghost"
                              style="padding:6px 12px;font-size:12px"
                              disabled={inviteBusy[k]}
                              onclick={() => invitePerson(p)}
                              >{inviteBusy[k] ? '⏳' : $t('concierge.wp.invite')}</button
                            >
                          {:else}
                            <a
                              href={personLink(p)}
                              class="btn-ghost"
                              style="padding:6px 12px;font-size:12px">{$t('concierge.wp.profile')}</a
                            >
                          {/if}
                        </div>
                      {/each}
                      {#each sugR as r (r.id)}
                        {@const k = `r${r.id}`}
                        <div class="scard">
                          <div class="disc disc-sm">◐</div>
                          <div style="flex:1;min-width:0">
                            <div class="pname" style="font-size:14px">
                              {r.name}{r.template && r.template !== r.name
                                ? ` · ${r.template}`
                                : ''}
                            </div>
                            <div class="sug-skills">
                              {#if r.ownerName}<span class="pbadge"
                                  >{r.ownerName}</span
                                >{/if}
                              {#if r.project}<span class="pproj"
                                  >· {r.project}</span
                                >{/if}
                              {#if r.price != null}<span
                                  style="color:var(--cg-goldhi);font-size:12px"
                                  ><Money amount={r.price} currency={r.currencyCode ?? DEFAULT_CURRENCY} /></span
                                >{/if}
                            </div>
                          </div>
                          {#if inviteDone[k]}
                            <span
                              class="sbadge ready"
                              style="padding:6px 10px;font-size:11px"
                              >✓ {inviteDone[k]}</span
                            >
                          {:else if isOwner && r.ownerId}
                            <button
                              class="btn-ghost"
                              style="padding:6px 12px;font-size:12px"
                              disabled={inviteBusy[k]}
                              onclick={() => inviteResource(r, row.need.title)}
                              >{inviteBusy[k] ? '⏳' : $t('concierge.wp.reach_out')}</button
                            >
                          {:else}
                            <a
                              href={resourceLink(r)}
                              class="btn-ghost"
                              style="padding:6px 12px;font-size:12px">{$t('concierge.wp.profile')}</a
                            >
                          {/if}
                        </div>
                      {/each}
                    </div>
                  {:else}
                    <div class="no-prov">
                      <span style="font-size:20px;opacity:.4">✶</span>
                      <div
                        style="font-family:'Bellefair',serif;font-size:13px;color:var(--cg-muted)"
                      >
                        {$t('concierge.wp.none_yet')}
                      </div>
                      {#if isOwner}
                        <button
                          class="btn-ghost"
                          style="padding:6px 14px;font-size:12px"
                          disabled={refreshBusy}
                          onclick={refreshMatches}
                          >{refreshBusy
                            ? '⏳'
                            : $t('concierge.rematch_row')}</button
                        >
                      {/if}
                    </div>
                  {/if}
                {/if}
                {#each shown as p (p.proposalId ?? p.name)}
                  <!-- The bell's "expand" lands here (#proposal-<id>, PLAN_SMART_NOTICES). -->
                  <div class="pcard {p.status}" id={p.proposalId ? `proposal-${p.proposalId}` : undefined}>
                    <div class="pcard-top">
                      <div
                        class="disc"
                        style="border-color:{discBorder(p.status)}"
                      >
                        {p.avatar}
                      </div>
                      <div style="flex:1;min-width:0">
                        <div class="pname">{p.name}</div>
                        <div class="pproj">{p.project}</div>
                      </div>
                      <div class="score-crown">
                        <span class="score-n">{Math.round(p.score * 100)}</span
                        ><span class="score-p">%</span>
                      </div>
                    </div>
                    {#if p.note}<div class="pnote">"{p.note}"</div>{/if}
                    <div class="pbadges">
                      {#each p.badges as b (b)}<span class="pbadge">{b}</span
                        >{/each}
                    </div>
                    <div class="pcard-ftr">
                      <div
                        style="font-family:'Bellefair',serif;color:var(--cg-ink);font-size:14px"
                      >
                        {#if p.hours}<span style="opacity:.7"
                            >{$t('concierge.wp.hours_short', { count: p.hours })} ·
                          </span>{/if}
                        <span style="color:var(--cg-goldhi)"
                          >{#if p.price == null}{$t('concierge.wp.by_quote')}{:else}<Money amount={p.price} currency={p.currency} />{/if}</span
                        >
                      </div>
                      {#if p.status === 'rejected'}
                        <span
                          class="sbadge pending"
                          style="padding:4px 10px;font-size:10px"
                          >{p.rawStatus === 'expired'
                            ? $t('concierge.prov_expired')
                            : $t('concierge.prov_rejected')}</span
                        >
                        {#if p.proposalId && isOwner}
                          <button
                            class="btn-ghost"
                            style="padding:4px 10px;font-size:11px"
                            title={$t('concierge.hide_hint')}
                            disabled={!!proposalBusy[p.proposalId]}
                            onclick={() => hideProposal(p.proposalId)}
                            >{proposalBusy[p.proposalId] === 'hiding' ? '⏳' : $t('concierge.hide')}</button
                          >
                        {/if}
                      {:else if p.status === 'accepted' && p.kind === 'existing_matanot'}
                        <span
                          class="sbadge pending"
                          style="padding:4px 10px;font-size:10px"
                          >{$t('concierge.wp.request_pending')}</span
                        >
                      {:else if p.status === 'accepted'}
                        <span
                          class="sbadge ready"
                          style="padding:4px 10px;font-size:10px">{$t('concierge.wp.in_partnership')}</span
                        >
                      {:else if p.status === 'pending'}
                        <span
                          class="sbadge pending"
                          style="padding:4px 10px;font-size:10px">{$t('concierge.wp.waiting')}</span
                        >
                      {:else if p.proposalId && isOwner}
                        {@const busy = proposalBusy[p.proposalId]}
                        {#if p.negotiation && (p.negotiation.round > 0 || p.negotiation.termsChanged) && !p.negotiation.yourTurn}
                          <!-- She put terms on the table — a counter, or new details of the
                               wish itself (PLAN_DIRECT_OFFER §4.3); it is the provider's move. -->
                          <span
                            class="sbadge pending"
                            style="padding:4px 10px;font-size:10px"
                            >{$t(
                              p.negotiation.termsChanged
                                ? 'concierge.neg_waiting_terms'
                                : 'concierge.neg_waiting'
                            )}</span
                          >
                        {:else}
                          <div style="display:flex;gap:6px">
                            <button
                              class="btn-jewel"
                              style="padding:6px 14px;font-size:12px"
                              disabled={!!busy}
                              onclick={() => acceptProposal(p.proposalId)}
                              >{busy === 'accepting'
                                ? '⏳'
                                : p.negotiation && p.negotiation.round > 0
                                  ? $t('concierge.neg_approve')
                                  : $t('concierge.wp.choose')}</button
                            >
                            {#if p.negotiation?.canCounter}
                              <button
                                class="btn-ghost"
                                style="padding:6px 12px;font-size:12px"
                                disabled={!!busy}
                                onclick={() => openCounter(p)}
                                >⇄ {$t('concierge.neg_counter')}</button
                              >
                            {/if}
                            {#if !p.negotiation || p.negotiation.round === 0}
                              <button
                                class="btn-ghost"
                                style="padding:6px 12px;font-size:12px"
                                title={$t('concierge.hide_hint')}
                                disabled={!!busy}
                                onclick={() => hideProposal(p.proposalId)}
                                >{busy === 'hiding' ? '⏳' : $t('concierge.hide')}</button
                              >
                            {/if}
                          </div>
                        {/if}
                      {:else if p.proposalId}
                        <span
                          class="sbadge pending"
                          style="padding:4px 10px;font-size:10px">{$t('concierge.wp.reviewing')}</span
                        >
                      {/if}
                    </div>

                    <!-- Said before she picks it, not on the deal page after (PLAN_DEAL_PRICING_TRACKS P0):
                         a mission's price is a ceiling on approved hours, not a bill. -->
                    {#if TRACKS && p.proposalId && trackOf(p.proposalId)}
                      <p class="neg-deadline">{$t(`concierge.track_${trackOf(p.proposalId)}`)}</p>
                    {/if}
                    {#if isOwner && p.status !== 'rejected' && p.hours && p.price != null && !row.need.isResource && effectivePricingTrack(trackOf(p.proposalId)) === 'atCost'}
                      <p class="neg-deadline">
                        {$t('concierge.pay_upto_hours')} <Money amount={p.price} currency={p.currency} />
                      </p>
                    {/if}

                    <!-- The terms negotiation: what each side put on the table, and why.
                         There is no flat "no" — the answer to terms you cannot take is the
                         terms you could (C-9). -->
                    {#if p.negotiation && p.negotiation.counters.length > 0}
                      <div class="neg-log">
                        {#each p.negotiation.counters as c (c.round)}
                          <p class="neg-line">
                            <b>{c.by === 'wisher' ? $t('concierge.neg_you') : p.name}</b>
                            ·
                            {#if c.amount != null}{c.amount}
                              {$t(
                                row.need.isResource
                                  ? 'concierge.neg_qty_unit'
                                  : 'concierge.neg_hours_unit'
                              )}
                              ·
                            {/if}
                            {#if c.price != null}<Money amount={c.price} currency={p.currency} />{/if}
                            {#if c.note}- {c.note}{/if}
                          </p>
                        {/each}
                      </div>
                    {/if}

                    {#if askOf(p.proposalId)?.held}<p class="neg-deadline">{$t('concierge.neg_held')}</p>{/if}
                    {#if p.negotiation?.canCounter && p.negotiation.deadlineAt && (!askOf(p.proposalId) || askOf(p.proposalId).until)}
                      <p class="neg-deadline">
                        {$t(
                          p.negotiation.yourTurn
                            ? 'concierge.neg_deadline_you'
                            : 'concierge.neg_deadline_them',
                          { when: fmtDeadline(p.negotiation.deadlineAt) }
                        )}
                      </p>
                    {/if}

                    {#if counterFor === p.proposalId}
                      <form
                        class="neg-form"
                        onsubmit={(e) => {
                          e.preventDefault();
                          sendCounter(p);
                        }}
                      >
                        <p class="neg-hint">{$t('concierge.neg_hint')}</p>
                        <div class="neg-fields">
                          <label>
                            {$t(row.need.isResource ? 'concierge.neg_qty' : 'concierge.neg_hours')}
                            <input
                              type="number"
                              min="0"
                              step="0.25"
                              bind:value={counterHours}
                              disabled={counterBusy}
                            />
                          </label>
                          <label>
                            {$t('concierge.neg_price')}
                            <input
                              type="number"
                              min="0"
                              step="1"
                              bind:value={counterPrice}
                              disabled={counterBusy}
                            />
                          </label>
                        </div>
                        {#if TRACKS}
                          <label class="neg-note">
                            {$t('concierge.neg_track')}
                            <select bind:value={counterTrack} disabled={counterBusy}>
                              {#if counterTrackFrom == null}<option value={null}>{$t('concierge.track_unsure')}</option>{/if}
                              <option value="fixed">{$t('concierge.track_fixed')}</option>
                              <option value="atCost">{$t('concierge.track_atCost')}</option>
                            </select>
                          </label>
                        {/if}
                        <label class="neg-note">
                          {$t('concierge.neg_note')}
                          <textarea
                            rows="2"
                            bind:value={counterNote}
                            placeholder={$t('concierge.neg_note_ph')}
                            disabled={counterBusy}
                          ></textarea>
                        </label>
                        {#if counterError}
                          <p class="neg-error" role="alert">{counterError}</p>
                        {/if}
                        <div style="display:flex;gap:6px;justify-content:flex-end">
                          <button
                            type="button"
                            class="btn-ghost"
                            style="padding:6px 12px;font-size:12px"
                            disabled={counterBusy}
                            onclick={closeCounter}>{$t('concierge.neg_cancel')}</button
                          >
                          <button
                            type="submit"
                            class="btn-jewel"
                            style="padding:6px 14px;font-size:12px"
                            disabled={counterBusy || !!counterRefusal}
                            >{counterBusy ? '⏳' : $t('concierge.neg_send')}</button
                          >
                        </div>
                      </form>
                    {/if}
                  </div>
                {/each}
              </div>
              {#if EXT.enabled && EXT.gaps?.[rowKey(row.need)]}
                {@const ext = extOffersFor(row.need)}
                {#if ext.length > 0}
                  <details class="ext-sec">
                    <summary>{$t('concierge.ext_section', { count: ext.length })}</summary>
                    {#if EXT.gaps[rowKey(row.need)] === 'weak'}
                      <div class="ext-weak">{$t('concierge.ext_weak_hint')}</div>
                    {/if}
                    <div class="ext-list">
                      {#each ext as o (o.id)}
                        <ExternalOfferCard
                          offer={o}
                          canAct={isOwner}
                          busy={extRowBusy[o.id] ?? null}
                          noteSaved={String(row.need.notes || '').includes(o.url)}
                          onSaveNote={(offer) => saveExternalNote(row, offer)}
                          onDismiss={dismissExternal}
                        />
                      {/each}
                    </div>
                  </details>
                {/if}
              {/if}
            </div>
            {/if}
          {/each}

          {#if HAS_PLAN}
            {#if inviteError}<div
                style="margin-bottom:10px;padding:9px 13px;background:rgb(var(--cg-pink-rgb) / .06);border:1px solid rgb(var(--cg-pink-rgb) / .3);border-radius:10px;font-family:'Bellefair',serif;font-size:13px;color:var(--cg-pink)"
              >
                {inviteError}
              </div>{/if}
            <!-- Ready products a weave offers (service-request track) -->
            {#if PRODUCTS.length}
              <div class="panel">
                <h4>{$t('concierge.wp.ready_products')}</h4>
                <div style="display:flex;flex-direction:column;gap:12px">
                  {#each PRODUCTS.slice(0, 6) as m (m.id)}
                    {@const k = `m${m.id}`}
                    <div style="display:flex;gap:10px;align-items:center">
                      <div class="disc disc-sm">🎁</div>
                      <div style="flex:1;min-width:0">
                        <div class="pname" style="font-size:14px">{m.name}</div>
                        <div class="sug-skills">
                          {#if m.projectName}<span class="pbadge"
                              >{m.projectName}</span
                            >{/if}
                          {#if m.distanceKm != null}<span class="pproj"
                              >· {$t('concierge.km_away', { distance: m.distanceKm })}</span
                            >{/if}
                          {#if m.pricingMode === 'quote'}<span
                              style="color:var(--cg-goldhi);font-size:12px">{$t('concierge.wp.by_quote')}</span
                            >{:else if m.price != null}<span
                              style="color:var(--cg-goldhi);font-size:12px"
                              ><Money amount={m.price} currency={m.currencyCode ?? DEFAULT_CURRENCY} /></span
                            >{/if}
                        </div>
                      </div>
                      {#if inviteDone[k]}
                        <span
                          class="sbadge ready"
                          style="padding:6px 10px;font-size:11px"
                          >✓ {inviteDone[k]}</span
                        >
                      {:else if isOwner}
                        <button
                          class="btn-jewel"
                          style="padding:6px 12px;font-size:12px"
                          disabled={inviteBusy[k]}
                          onclick={() => requestProduct(m, m.name)}
                          >{inviteBusy[k] ? '⏳' : $t('concierge.wp.request_service')}</button
                        >
                      {/if}
                    </div>
                  {/each}
                </div>
              </div>
            {/if}
            <!-- People who can help (grounded in the platform) -->
            {#if PEOPLE.length}
              <div class="panel">
                <h4>{$t('concierge.wp.people')}</h4>
                <div style="display:flex;flex-direction:column;gap:12px">
                  {#each PEOPLE.slice(0, 6) as p (p.id)}
                    {@const k = `p${p.id}`}
                    <div style="display:flex;gap:10px;align-items:center">
                      <div class="disc disc-sm">
                        {($nameOf(p) || '··').slice(0, 2)}
                      </div>
                      <div style="flex:1;min-width:0">
                        <div class="pname" style="font-size:14px">
                          {$nameOf(p) || $t('concierge.wp.member')}
                        </div>
                        <div class="sug-skills">
                          {#each (p.matchedSkills?.length ? p.matchedSkills : p.skills).slice(0, 3) as s (s)}<span
                              class="pbadge">{vocabName(s, $locale)}</span
                            >{/each}
                          {#if p.projects?.length}<span class="pproj"
                              >· {p.projects[0]}</span
                            >{/if}
                          {#if p.distanceKm != null}<span class="pproj"
                              >· {$t('concierge.km_away', { distance: p.distanceKm })}</span
                            >{/if}
                        </div>
                      </div>
                      {#if inviteDone[k]}
                        <span
                          class="sbadge ready"
                          style="padding:6px 10px;font-size:11px"
                          >✓ {inviteDone[k]}</span
                        >
                      {:else if isOwner}
                        <button
                          class="btn-ghost"
                          style="padding:6px 12px;font-size:12px"
                          disabled={inviteBusy[k]}
                          onclick={() => invitePerson(p)}
                          >{inviteBusy[k] ? '⏳' : $t('concierge.wp.invite')}</button
                        >
                      {:else}
                        <a
                          href={personLink(p)}
                          class="btn-ghost"
                          style="padding:6px 12px;font-size:12px">{$t('concierge.wp.profile')}</a
                        >
                      {/if}
                    </div>
                  {/each}
                </div>
              </div>
            {/if}
            {#if AVAIL_RES.length}
              <div class="panel">
                <h4>{$t('concierge.wp.free_resources')}</h4>
                <div style="display:flex;flex-direction:column;gap:12px">
                  {#each AVAIL_RES.slice(0, 6) as r (r.id)}
                    {@const k = `r${r.id}`}
                    <div style="display:flex;gap:10px;align-items:center">
                      <div class="disc disc-sm">◐</div>
                      <div style="flex:1;min-width:0">
                        <div class="pname" style="font-size:14px">{r.name}</div>
                        <div class="sug-skills">
                          {#if r.ownerName}<span class="pbadge"
                              >{r.ownerName}</span
                            >{/if}
                          {#if r.project}<span class="pproj">· {r.project}</span
                            >{/if}
                          {#if r.price != null}<span
                              style="color:var(--cg-goldhi);font-size:12px"
                              ><Money amount={r.price} currency={r.currencyCode ?? DEFAULT_CURRENCY} /></span
                            >{/if}
                        </div>
                      </div>
                      {#if inviteDone[k]}
                        <span
                          class="sbadge ready"
                          style="padding:6px 10px;font-size:11px"
                          >✓ {inviteDone[k]}</span
                        >
                      {:else if isOwner && r.ownerId}
                        <button
                          class="btn-ghost"
                          style="padding:6px 12px;font-size:12px"
                          disabled={inviteBusy[k]}
                          onclick={() => inviteResource(r, r.name)}
                          >{inviteBusy[k] ? '⏳' : $t('concierge.wp.reach_out')}</button
                        >
                      {:else}
                        <a
                          href={resourceLink(r)}
                          class="btn-ghost"
                          style="padding:6px 12px;font-size:12px">{$t('concierge.wp.profile')}</a
                        >
                      {/if}
                    </div>
                  {/each}
                </div>
              </div>
            {/if}
          {:else}
            <!-- Forum — real messages from the wish chat_forum -->
            <div class="panel">
              <h4>{$t('concierge.wp.forum')}</h4>
              {#if FORUM_VIEW.length === 0}
                <div
                  style="text-align:center;color:var(--cg-dim);font-size:13px;padding:18px 8px;font-family:'Bellefair',serif"
                >
                  {$t('concierge.wp.forum_empty')}
                </div>
              {:else}
                <div style="display:flex;flex-direction:column;gap:10px">
                  {#each FORUM_VIEW as m (m.id)}
                    {@const color = m.sentByMe ? 'gold' : 'blue'}
                    <div style="display:flex;gap:10px;align-items:flex-start">
                      <div
                        class="disc disc-sm"
                        style="border-color:{forumBorder(
                          color
                        )};color:{forumColor(color)}"
                      >
                        {(m.from || '··').slice(0, 2)}
                      </div>
                      <div style="flex:1">
                        <div
                          style="font-size:10px;color:var(--cg-dim);margin-bottom:2px"
                        >
                          {m.from} · {forumRelTime(m.ts)}
                        </div>
                        <div
                          style="font-family:'Bellefair',serif;font-size:13px;color:var(--cg-ink);line-height:1.5"
                        >
                          {m.text}
                        </div>
                      </div>
                    </div>
                  {/each}
                </div>
              {/if}
              {#if data?.wish?.chatForumId}
                <a
                  href={`/forum/${data.wish.chatForumId}`}
                  class="btn-ghost"
                  style="width:100%;margin-top:12px;justify-content:center;text-decoration:none"
                >
                  {$t('concierge.wp.open_chat')}
                </a>
              {/if}
            </div>
          {/if}
        </main>

        <!-- ── RIGHT RAIL ── -->
        <aside class="rail">
          <!-- Harmony Ring -->
          <div class="panel" style="text-align:center;padding:28px 20px">
            <h4>{$t('concierge.wp.harmony')}</h4>
            <div class="harmony-wrap">
              <svg
                viewBox="0 0 260 260"
                style="width:min(220px,100%);overflow:visible"
              >
                <defs>
                  <linearGradient id="gGold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" style="stop-color:var(--cg-g-goldhi)" />
                    <stop offset="50%" style="stop-color:var(--cg-g-metal-d)" />
                    <stop offset="100%" style="stop-color:var(--cg-g-metal-e)" />
                  </linearGradient>
                </defs>
                <!-- outer dashed ring -->
                <circle
                  cx={CX}
                  cy={CY}
                  r={RR + 18}
                  fill="none"
                  style="stroke:rgb(var(--cg-gold-rgb) / 0.08)"
                  stroke-width="1"
                  stroke-dasharray="2 6"
                />
                <!-- arc segments -->
                {#each harmonyPositions as pos, i (pos.id)}
                  {@const nxt =
                    harmonyPositions[(i + 1) % harmonyPositions.length]}
                  {@const both =
                    pos.state === 'accepted' && nxt.state === 'accepted'}
                  <path
                    d="M {pos.x} {pos.y} A {RR} {RR} 0 0 1 {nxt.x} {nxt.y}"
                    fill="none"
                                        stroke-width={both ? 2.5 : 1.5}
                    opacity={both ? 0.9 : 0.5}
                    style="stroke:{both ? 'var(--cg-mint)' : 'rgb(var(--cg-fg-rgb) / calc(0.08 * var(--cg-fg-k)))'};filter:{both
                      ? 'drop-shadow(0 0 6px rgb(var(--cg-mint-rgb) / 0.6))'
                      : 'none'}"
                  />
                {/each}
                <!-- spoke lines to center -->
                {#each harmonyPositions as pos (pos.id)}
                  <line
                    x1={CX}
                    y1={CY}
                    x2={pos.x}
                    y2={pos.y}
                    style="stroke:{stateColor(pos.state)}"
                    stroke-width={pos.state === 'accepted' ? 1.5 : 1}
                    opacity={pos.state === 'accepted' ? 0.65 : 0.35}
                    stroke-dasharray={pos.state === 'pending'
                      ? '3 4'
                      : undefined}
                  />
                {/each}
                <!-- center gem -->
                <g transform="translate({CX},{CY})">
                  <circle
                    r="28"
                    stroke-width="1.5"
                    style="fill:var(--cg-s1);stroke:rgb(var(--cg-gold-rgb) / 0.5);filter:drop-shadow(0 0 10px rgb(var(--cg-gold-rgb) / 0.45)) drop-shadow(0 0 22px rgb(var(--cg-gold-rgb) / 0.2))"
                  />
                  <g transform="rotate(45)">
                    <rect
                      x="-10"
                      y="-10"
                      width="20"
                      height="20"
                      rx="2"
                      fill="url(#gGold)"
                    />
                  </g>
                  <text
                    y="42"
                    text-anchor="middle"
                    style="fill:var(--cg-goldhi)"
                    font-family="Cinzel,serif"
                    font-size="9"
                    letter-spacing="2">WISH</text
                  >
                </g>
                <!-- satellites -->
                {#each harmonyPositions as pos (pos.id)}
                  <g transform="translate({pos.x},{pos.y})">
                    <circle
                      r="18"
                      stroke-width="2"
                      style="fill:var(--cg-s1);stroke:{stateColor(pos.state)};filter:{pos.state === 'accepted'
                        ? 'drop-shadow(0 0 8px rgb(var(--cg-mint-rgb) / 0.6))'
                        : pos.state === 'pending'
                          ? 'drop-shadow(0 0 6px rgb(var(--cg-sky-rgb) / 0.4))'
                          : 'none'}"
                    />
                    <text
                      text-anchor="middle"
                      dy="4"
                      style="fill:{pos.isOwner ? 'var(--cg-goldhi)' : stateColor(pos.state)}"
                      font-family="Cinzel,serif"
                      font-size={pos.isOwner ? '11' : '10'}>{pos.label}</text
                    >
                  </g>
                {/each}
              </svg>
              <div class="harmony-counter">
                <div class="hc-lbl">{$t('concierge.wp.consent')}</div>
                <div class="hc-num">{acceptedCount} / {HARMONY.length}</div>
              </div>
            </div>
            <div
              style="margin-top:16px;font-family:'Bellefair',serif;font-size:12px;color:var(--cg-muted);line-height:1.55"
            >
              {$t(
                HARMONY.length > 1
                  ? 'concierge.harmony_hint'
                  : 'concierge.harmony_hint_alone',
                { count: HARMONY.length }
              )}
            </div>
          </div>

          <!-- Total card -->
          <div class="total-card">
            <div
              style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px"
            >
              <div>
                <div
                  style="font-family:'Cinzel',serif;font-size:10px;letter-spacing:.24em;text-transform:uppercase;color:var(--cg-goldhi)"
                >
                  {$t('concierge.wp.composing')}
                </div>
                <div
                  style="font-family:'Sababa','Heebo',sans-serif;font-size:20px;color:var(--cg-ink);margin-top:2px;line-height:1.1"
                >
                  {$t('concierge.wp.connecting')}
                </div>
              </div>
              <div style="text-align:end">
                <div
                  style="font-size:9px;letter-spacing:.2em;text-transform:uppercase;color:var(--cg-muted)"
                >
                  {$t('concierge.wp.coverage')}
                </div>
                <div
                  style="font-family:'Cinzel',serif;font-size:24px;color:var(--cg-mint);line-height:1;margin-top:2px"
                >
                  {coveredPct}%
                </div>
              </div>
            </div>
            <div class="cov-track">
              <div class="cov-fill" style="width:{coveredPct}%"></div>
            </div>
            <div
              style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px"
            >
              {#each TOTAL_LINES as line, i (i)}
                <div
                  style="display:flex;align-items:center;justify-content:space-between;gap:12px"
                >
                  <div
                    style="display:flex;align-items:center;gap:9px;min-width:0"
                  >
                    <span
                      class="gem {line.status === 'accepted' || line.status === 'taken'
                        ? 'gem-green'
                        : line.status === 'pending'
                          ? 'gem-blue'
                          : ''}"
                      style="width:7px;height:7px;opacity:{line.status ===
                      'open'
                        ? 0.3
                        : 1}"
                    ></span>
                    <div style="min-width:0">
                      <div
                        style="font-family:'Bellefair',serif;font-size:14px;color:{line.status ===
                        'open'
                          ? 'var(--cg-dim)'
                          : 'var(--cg-ink)'};overflow:hidden;text-overflow:ellipsis;white-space:nowrap"
                      >
                        {line.label}
                      </div>
                      <div
                        style="font-size:10px;color:var(--cg-dim);letter-spacing:.08em"
                      >
                        {line.provider || $t('concierge.wp.no_provider')}
                      </div>
                    </div>
                  </div>
                  <div
                    style="font-family:'Bellefair',serif;font-size:14px;color:{line.status ===
                    'open'
                      ? 'var(--cg-dim)'
                      : 'var(--cg-goldhi)'};white-space:nowrap"
                  >
                    {#if line.status === 'open' || line.status === 'taken'}-{:else}<Money amount={line.price} currency={line.currency} />{/if}
                  </div>
                </div>
              {/each}
            </div>
            <div
              style="padding-top:14px;border-top:1px dashed rgb(var(--cg-gold-rgb) / .2);display:flex;justify-content:space-between;align-items:baseline"
            >
              <span
                style="font-family:'Cinzel',serif;letter-spacing:.2em;font-size:11px;color:var(--cg-muted);text-transform:uppercase"
                >{$t('concierge.wp.total')}</span
              >
              <span
                style="font-family:'Sababa','Heebo',sans-serif;font-size:28px;color:var(--cg-goldhi)"
                >{#if planCurrency}<Money amount={grandTotal} currency={planCurrency} />{:else}-{/if}</span
              >
            </div>
            <!-- The plan against the budget she gave — nothing compared them before (P0). -->
            {#if isOwner && typeof data?.wish?.totalBounti === 'number' && data.wish.totalBounti > 0}
              {@const budget = data.wish.totalBounti}
              <div class="budget-row">
                <span>{$t('concierge.total_budget')}</span>
                <Money amount={budget} />
              </div>
              {#if planCurrency === wishCurrency && grandTotal > budget}
                <div class="budget-over" role="status">
                  <div>{$t('concierge.total_over')} <Money amount={grandTotal - budget} /></div>
                  <small>{$t('concierge.total_over_hint')}</small>
                </div>
              {:else if planCurrency === wishCurrency && grandTotal > 0}
                <div class="budget-ok">{$t('concierge.total_within')}</div>
              {/if}
            {/if}
            {#if isOwner && !consentClosed}
              <p class="pay-disclosure">
                {$t(DEAL_TRACK === 'fixed' ? 'concierge.pay_disclosure_fixed' : 'concierge.pay_disclosure')}
              </p>
            {/if}
            {#if isOwner && !consentClosed}
              <div
                style="margin-top:16px;padding:12px 14px;border:1px dashed rgb(var(--cg-gold-rgb) / .25);border-radius:12px;display:flex;gap:12px;align-items:center"
              >
                {#if picPreview}
                  <img
                    src={picPreview}
                    alt=""
                    style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:1px solid rgb(var(--cg-gold-rgb) / .5);flex:none"
                  />
                {:else}
                  <img
                    src="/logo-concierge-medal.jpg"
                    alt=""
                    style="width:56px;height:56px;border-radius:50%;object-fit:cover;opacity:.7;flex:none"
                  />
                {/if}
                <div style="flex:1;min-width:0">
                  <div
                    style="font-family:'Cinzel',serif;letter-spacing:.14em;font-size:11px;color:var(--cg-goldhi)"
                  >
                    {$t('concierge.rikma_pic_title')}
                  </div>
                  <div
                    style="font-family:'Bellefair',serif;font-size:13px;color:var(--cg-muted);margin-top:3px"
                  >
                    {$t('concierge.rikma_pic_hint')}
                  </div>
                  {#if picError}
                    <div
                      style="font-family:'Bellefair',serif;font-size:13px;color:var(--cg-pink);margin-top:4px"
                      role="alert"
                    >
                      {picError}
                    </div>
                  {/if}
                </div>
                <div style="display:flex;flex-direction:column;gap:6px;flex:none">
                  <label
                    class="btn-ghost"
                    style="cursor:pointer;justify-content:center;opacity:{picBusy ? 0.5 : 1}"
                  >
                    {picBusy
                      ? $t('concierge.rikma_pic_uploading')
                      : picId
                        ? $t('concierge.rikma_pic_change')
                        : $t('concierge.rikma_pic_choose')}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      class="sr-only"
                      disabled={picBusy || materializeBusy}
                      onchange={onPickPic}
                    />
                  </label>
                  {#if picId}
                    <button
                      class="btn-ghost"
                      type="button"
                      disabled={picBusy || materializeBusy}
                      onclick={clearPic}>{$t('concierge.rikma_pic_remove')}</button
                    >
                  {/if}
                </div>
              </div>
            {/if}
            <div style="display:flex;gap:10px;margin-top:16px">
              <button
                class="btn-jewel"
                style="flex:2;justify-content:center;opacity:{readyToClose &&
                !materializeBusy
                  ? 1
                  : 0.5}"
                disabled={!readyToClose || materializeBusy}
                onclick={askToClose}
                >{materializeBusy
                  ? $t('concierge.wp.closing')
                  : consentClosed
                    ? $t('concierge.consent_closed_btn')
                    : $t('concierge.wp.close_consent')}</button
              >
              {#if data?.wish?.chatForumId}
                <a
                  class="btn-ghost"
                  style="flex:1;justify-content:center"
                  href={`/forum/${data.wish.chatForumId}`}>{$t('concierge.to_discussion')}</a
                >
              {/if}
            </div>
            {#if confirmingClose}
              <div class="close-gaps" role="alertdialog" aria-labelledby="close-gaps-title">
                <div id="close-gaps-title" class="close-gaps-title">
                  {$t('concierge.consent_gaps_title', { count: UNFILLED.length })}
                </div>
                {#if UNFILLED_MUST.length > 0}
                  <div class="close-gaps-must">
                    {$t('concierge.consent_gaps_must', { count: UNFILLED_MUST.length })}
                  </div>
                {/if}
                <ul class="close-gaps-list">
                  {#each UNFILLED as line, i (i)}
                    <li>
                      {line.label}
                      {#if line.imp === 'must'}<span class="chip must">{$t('concierge.consent_gaps_chip')}</span>{/if}
                    </li>
                  {/each}
                </ul>
                <label class="close-gaps-open">
                  <input type="checkbox" bind:checked={openGaps} />
                  <span>{$t('concierge.consent_gaps_open')}</span>
                </label>
                <div class="close-gaps-note">
                  {openGaps ? $t('concierge.consent_gaps_open_note') : $t('concierge.consent_gaps_note')}
                </div>
                <div style="display:flex;gap:8px;margin-top:10px">
                  <button
                    type="button"
                    class="btn-ghost"
                    style="flex:1;justify-content:center"
                    onclick={() => (confirmingClose = false)}
                    >{$t('concierge.consent_gaps_back')}</button
                  >
                  <button
                    type="button"
                    class="btn-jewel"
                    style="flex:1;justify-content:center"
                    disabled={materializeBusy}
                    onclick={closeConsent}>{$t('concierge.consent_gaps_confirm')}</button
                  >
                </div>
              </div>
            {/if}
            {#if materializeError}
              <div
                style="margin-top:10px;padding:9px 13px;background:rgb(var(--cg-pink-rgb) / .06);border:1px solid rgb(var(--cg-pink-rgb) / .3);border-radius:10px;font-family:'Bellefair',serif;font-size:13px;color:var(--cg-pink)"
              >
                {materializeError}
              </div>
            {/if}
            <div class="consent-row" style="margin-top:12px">
              <span>💗</span><span>
                {#if !isOwner}
                  {$t('concierge.wp.only_owner')}
                {:else if consentClosed}
                  {$t('concierge.consent_closed_note')}
                  <a href="/deals">{$t('concierge.consent_closed_link')}</a>
                {:else if !readyToClose}
                  {$t('concierge.wp.not_ready')}
                {:else}
                  {$t('concierge.wp.ready_hint')}
                {/if}
              </span>
            </div>
          </div>

          <!-- Activity -->
          <div class="panel">
            <h4>{$t('concierge.wp.chronicle')}</h4>
            <div style="display:flex;flex-direction:column;gap:10px">
              {#each ACTIVITY_VIEW as item, i (item.text + i)}
                <div style="display:flex;gap:10px">
                  <div
                    style="display:flex;flex-direction:column;align-items:center"
                  >
                    <span
                      class="gem {item.color === 'green'
                        ? 'gem-green'
                        : item.color === 'blue'
                          ? 'gem-blue'
                          : item.color === 'pink'
                            ? ''
                            : 'gem-gold'}"
                    ></span>
                    {#if i < ACTIVITY_VIEW.length - 1}<div
                        style="width:1px;flex:1;background:rgb(var(--cg-gold-rgb) / .12);margin-top:4px"
                      ></div>{/if}
                  </div>
                  <div style="flex:1;padding-bottom:4px">
                    <div
                      style="font-family:'Bellefair',serif;font-size:13px;color:var(--cg-ink);line-height:1.4"
                    >
                      {item.text}
                    </div>
                    <div
                      style="font-size:10px;color:var(--cg-dim);letter-spacing:.1em;margin-top:2px"
                    >
                      {item.time}
                    </div>
                  </div>
                </div>
              {/each}
            </div>
          </div>
        </aside>
      </div>
      <!-- /layout -->
      {/if}
      <!-- Its deals are in the stages above; from here, what is ready and who already does it. -->
      <Related
        rows={[
          { key: 'ready', href: '/gift', name: $t('nav.related.allProducts') },
          { key: 'doers', href: '/project', name: $t('nav.page.foundRikmas') },
          { key: 'bought', href: '/deals?view=bought', name: $t('nav.room.bought') }
        ]}
      />
    </div>
    <!-- /wrap -->
  </div>
  <!-- /shell -->
</div>
<!-- /cp -->

{#if specForPerson}
  <div class="spec-overlay" role="dialog" aria-modal="true">
    <div class="spec-card">
      <div class="spec-head">
        <span>{$t('concierge.wp.mission_offer_to', { name: $nameOf(specForPerson) || $t('concierge.wp.provider') })}</span>
        <button
          class="spec-x"
          onclick={() => (specForPerson = null)}
          aria-label={$t('concierge.wp.close_aria')}>✕</button
        >
      </div>
      <p class="spec-hint">
        {$t('concierge.wp.mission_offer_hint')}
      </p>
      <Mission
        specMode={true}
        id={0}
        name={''}
        missionTemplates={data.missionTemplates ?? []}
        onSpec={submitPersonSpec}
        onClose={() => (specForPerson = null)}
      />
    </div>
  </div>
{/if}

{#if specForResource}
  <div class="spec-overlay" role="dialog" aria-modal="true">
    <div class="spec-card">
      <div class="spec-head">
        <span>{$t('concierge.wp.resource_offer_to', { name: specForResource.ownerName || $t('concierge.wp.provider') })}</span>
        <button
          class="spec-x"
          onclick={() => (specForResource = null)}
          aria-label={$t('concierge.wp.close_aria')}>✕</button
        >
      </div>
      <p class="spec-hint">
        {$t('concierge.wp.resource_offer_hint')}
      </p>
      <ResourceCreator
        specMode={true}
        onSpec={submitResourceSpec}
        onCancel={() => (specForResource = null)}
      />
    </div>
  </div>
{/if}

{#if addMissionOpen}
  <div class="spec-overlay" role="dialog" aria-modal="true">
    <div class="spec-card">
      <div class="spec-head">
        <span>{$t('concierge.wp.add_mission_title')}</span>
        <button
          class="spec-x"
          onclick={() => (addMissionOpen = false)}
          aria-label={$t('concierge.wp.close_aria')}>✕</button
        >
      </div>
      <p class="spec-hint">
        {$t('concierge.wp.add_mission_hint')}
      </p>
      <Mission
        specMode={true}
        id={0}
        name={''}
        missionTemplates={data.missionTemplates ?? []}
        onSpec={submitAddMission}
        onClose={() => (addMissionOpen = false)}
      />
    </div>
  </div>
{/if}

{#if addResourceOpen}
  <div class="spec-overlay" role="dialog" aria-modal="true">
    <div class="spec-card">
      <div class="spec-head">
        <span>{$t('concierge.wp.define_resource_title')}</span>
        <button
          class="spec-x"
          onclick={() => (addResourceOpen = false)}
          aria-label={$t('concierge.wp.close_aria')}>✕</button
        >
      </div>
      <p class="spec-hint">
        {$t('concierge.wp.define_resource_hint')}
      </p>
      <ResourceCreator
        specMode={true}
        onSpec={submitAddResource}
        onCancel={() => (addResourceOpen = false)}
      />
    </div>
  </div>
{/if}

{#if publishResourceTarget}
  <div class="spec-overlay" role="dialog" aria-modal="true">
    <div class="spec-card">
      <div class="spec-head">
        <span>{$t('concierge.wp.publish_resource_title')}</span>
        <button
          class="spec-x"
          onclick={() => (publishResourceTarget = null)}
          aria-label={$t('concierge.wp.close_aria')}>✕</button
        >
      </div>
      <p class="spec-hint">
        {$t('concierge.wp.publish_resource_hint')}
      </p>
      <ResourceCreator
        publishMode={true}
        initialSpec={{
          name: publishResourceTarget.need.rawName,
          descrip:
            publishResourceTarget.need.notes ||
            publishResourceTarget.need.detail ||
            '',
          price: publishResourceTarget.need.bestPrice ?? null,
          quantity: publishResourceTarget.need.quantityEst ?? 1,
          kindOf: publishResourceTarget.need.kindOf || 'total'
        }}
        onPublish={submitPublishResource}
        onCancel={() => (publishResourceTarget = null)}
      />
    </div>
  </div>
{/if}

{#if publishMissionTarget}
  <div class="spec-overlay" role="dialog" aria-modal="true">
    <div class="spec-card">
      <div class="spec-head">
        <span>{$t('concierge.wp.publish_mission_title')}</span>
        <button
          class="spec-x"
          onclick={() => (publishMissionTarget = null)}
          aria-label={$t('concierge.wp.close_aria')}>✕</button
        >
      </div>
      <p class="spec-hint">
        {$t('concierge.wp.publish_mission_hint')}
      </p>
      <Mission
        publishMode={true}
        id={0}
        name={publishMissionTarget.need.rawName}
        missionTemplates={data.missionTemplates ?? []}
        initialSpec={{
          name: publishMissionTarget.need.rawName,
          descrip:
            publishMissionTarget.need.notes ||
            publishMissionTarget.need.detail ||
            '',
          hours: publishMissionTarget.need.hours ?? null
        }}
        onPublish={submitPublishMission}
        onClose={() => (publishMissionTarget = null)}
      />
    </div>
  </div>
{/if}

{#if publishResult}
  {@const r = publishResult}
  <div class="spec-overlay" role="dialog" aria-modal="true" aria-labelledby="pub-res-title">
    <div class="spec-card pub-res">
      <div class="spec-head">
        <span id="pub-res-title">
          {r.error ? $t('concierge.pub_not_published') : $t('concierge.pub_result_title')}
        </span>
        <button class="spec-x" onclick={() => (publishResult = null)} aria-label={$t('concierge.pub_close')}>✕</button>
      </div>

      {#if r.error}
        <p class="pub-res-line" role="alert">{r.error}</p>
      {:else}
        {#if r.name}<p class="pub-res-name">{r.name}</p>{/if}
        {#if r.alreadyPublished}
          <p class="pub-res-line">{$t('concierge.pub_already')}</p>
        {:else if r.kind === 'mission'}
          {#if r.skills?.length}
            <p class="spec-hint">{$t('concierge.pub_result_skills')}</p>
            <ul class="pub-res-chips">
              {#each r.skills as s (s.id)}
                <li class="pub-res-chip">
                  {vocabName(s.name, $locale)}{#if s.created}<span class="pub-res-new">{$t('concierge.pub_result_new')}</span>{/if}
                </li>
              {/each}
            </ul>
          {:else if r.skillsMatched}
            <p class="pub-res-line">{$t('concierge.pub_result_skill_count', { count: r.skillsMatched })}</p>
          {/if}
          {#if r.skillsMissing?.length}
            <p class="pub-res-line pub-res-warn">
              {$t('concierge.pub_result_missing', { names: r.skillsMissing.join(', ') })}
            </p>
          {/if}
        {:else if !r.templateId}
          <p class="pub-res-line pub-res-warn">{$t('concierge.pub_result_no_template')}</p>
        {/if}
        {#if !r.alreadyPublished}
          <p class="pub-res-line">
            {r.usersMatched > 0
              ? $t('concierge.pub_result_matched', { count: r.usersMatched })
              : $t('concierge.pub_result_matched_none')}
          </p>
        {/if}
      {/if}

      <div class="pub-res-actions">
        {#if r.retry}
          <button class="btn-jewel" onclick={r.retry}>{$t('concierge.pub_retry')}</button>
        {/if}
        {#if r.edit}
          <button class="btn-ghost" onclick={r.edit}>{$t('concierge.pub_edit')}</button>
        {/if}
        <button class="btn-ghost" onclick={() => (publishResult = null)}>{$t('concierge.pub_close')}</button>
      </div>
    </div>
  </div>
{/if}

{#if editTarget}
  <div class="spec-overlay" role="dialog" aria-modal="true">
    <div class="spec-card">
      <div class="spec-head">
        <span>{editTarget.isResource ? $t('concierge.wp.edit_resource') : $t('concierge.wp.edit_mission')}</span>
        <button
          class="spec-x"
          onclick={() => (editTarget = null)}
          aria-label={$t('concierge.wp.close_aria')}>✕</button
        >
      </div>
      <p class="spec-hint">{$t('concierge.wp.edit_hint')}</p>
      {#if editTarget.isResource}
        <ResourceCreator
          specMode={true}
          initialSpec={editTarget.initialSpec}
          onSpec={submitEditNeed}
          onCancel={() => (editTarget = null)}
        />
      {:else}
        <Mission
          specMode={true}
          id={0}
          name={editTarget.initialSpec?.name ?? ''}
          initialSpec={editTarget.initialSpec}
          missionTemplates={data.missionTemplates ?? []}
          onSpec={submitEditNeed}
          onClose={() => (editTarget = null)}
        />
      {/if}
    </div>
  </div>
{/if}

{#if inviteAllTarget}
  <div class="spec-overlay" role="dialog" aria-modal="true">
    <div class="spec-card">
      <div class="spec-head">
        <span>{$t('concierge.wp.invite_all_title', { count: inviteAllTarget.targets.length })}</span>
        <button
          class="spec-x"
          onclick={() => (inviteAllTarget = null)}
          aria-label={$t('concierge.wp.close_aria')}>✕</button
        >
      </div>
      <p class="spec-hint">
        {$t('concierge.wp.invite_all_hint', { count: inviteAllTarget.targets.length })}
      </p>
      {#if inviteAllTarget.isResource}
        <ResourceCreator
          specMode={true}
          initialSpec={{ name: inviteAllTarget.needName }}
          onSpec={submitInviteAll}
          onCancel={() => (inviteAllTarget = null)}
        />
      {:else}
        <Mission
          specMode={true}
          id={0}
          name={inviteAllTarget.needName ?? ''}
          missionTemplates={data.missionTemplates ?? []}
          onSpec={submitInviteAll}
          onClose={() => (inviteAllTarget = null)}
        />
      {/if}
    </div>
  </div>
{/if}

<style>
  @import url('https://fonts.googleapis.com/css2?family=Bellefair&family=Cinzel:wght@400;600;700&family=Heebo:wght@300;400;500;600;700;800&display=swap');

  /* ── Page shell ── */
  .cp {
    background: var(--cg-bg);
    color: var(--cg-ink);
    font-family: 'Heebo', 'Rubik', system-ui, sans-serif;
    min-height: 100vh;
    position: relative;
  }
  .cp::before {
    content: '';
    position: fixed;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    background:
      radial-gradient(
        ellipse 70% 50% at 10% -10%,
        rgb(var(--cg-amber-rgb) / 0.1) 0%,
        transparent 55%
      ),
      radial-gradient(
        ellipse 60% 65% at 90% 110%,
        rgb(var(--cg-pinkd-rgb) / 0.09) 0%,
        transparent 55%
      ),
      radial-gradient(
        ellipse 50% 40% at 50% 50%,
        rgb(var(--cg-mint-rgb) / 0.035) 0%,
        transparent 60%
      );
  }

  .shell {
    position: relative;
    z-index: 1;
    min-height: 100vh;
    padding-bottom: 80px;
  }
  .wrap {
    max-width: 1280px;
    margin: 0 auto;
    padding: 0 14px;
  }
  @media (min-width: 640px) {
    .wrap {
      padding: 0 22px;
    }
  }
  @media (min-width: 1024px) {
    .wrap {
      padding: 0 28px;
    }
  }

  /* ── Responsive helpers ── */
  @media (max-width: 479px) {
    .hide-xs {
      display: none !important;
    }
  }
  @media (max-width: 767px) {
    .hide-sm {
      display: none !important;
    }
  }

  /* ── Animations ── */
  @keyframes fadeUp {
    from {
      opacity: 0;
      transform: translateY(16px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  @keyframes wishGlow {
    0%,
    100% {
      box-shadow:
        0 0 0 1px rgb(var(--cg-gold-rgb) / 0.35) inset,
        0 0 30px rgb(var(--cg-gold-rgb) / 0.18),
        0 0 80px rgb(var(--cg-pinkd-rgb) / 0.18);
    }
    50% {
      box-shadow:
        0 0 0 1px rgb(var(--cg-gold-rgb) / 0.5) inset,
        0 0 44px rgb(var(--cg-gold-rgb) / 0.28),
        0 0 120px rgb(var(--cg-pinkd-rgb) / 0.28);
    }
  }
  .anim {
    animation: fadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  .anim-d1 {
    animation-delay: 0.05s;
  }
  .anim-d2 {
    animation-delay: 0.12s;
  }
  .wish-glow {
    animation:
      fadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both,
      wishGlow 4.5s ease-in-out 0.6s infinite;
  }

  /* ── Header ── */
  .hdr {
    position: sticky;
    top: 0;
    z-index: 100;
    background: rgb(var(--cg-bg-rgb) / 0.84);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border-bottom: 1px solid rgb(var(--cg-amber-rgb) / 0.2);
    padding: 0 14px;
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  @media (min-width: 640px) {
    .hdr {
      padding: 0 24px;
      height: 64px;
    }
  }

  .hdr-logo {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-shrink: 0;
  }
  .hdr-coin {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    box-shadow: 0 0 14px rgb(var(--cg-gold-rgb) / 0.4);
  }
  .hdr-brand {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .hdr-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--cg-mint);
    box-shadow: 0 0 10px var(--cg-mint);
  }
  .hdr-name {
    font-family: 'Cinzel', serif;
    font-size: clamp(13px, 3vw, 18px);
    color: var(--cg-gold2);
    letter-spacing: 0.22em;
    text-transform: uppercase;
  }
  .hdr-sub {
    font-family: 'Bellefair', serif;
    font-size: 13px;
    color: var(--cg-muted);
  }

  .hdr-nav {
    display: flex;
    gap: 20px;
    align-items: center;
  }
  .nav-lnk {
    font-size: 13px;
    color: var(--cg-muted);
    text-decoration: none;
    letter-spacing: 0.02em;
  }
  .nav-act {
    color: var(--cg-goldhi);
    text-shadow: 0 0 12px rgb(var(--cg-gold-rgb) / 0.4);
  }

  .hdr-right {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }
  .av-btn {
    text-decoration: none;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    border: 2px solid var(--cg-gold);
    background: linear-gradient(135deg, var(--cg-g-s3), var(--cg-g-s4));
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    font-weight: 700;
    color: var(--cg-gold2);
    cursor: pointer;
    overflow: hidden;
    padding: 0;
  }
  .av-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 50%;
  }

  /* ── Top bar ── */
  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    padding: 18px 0 14px;
  }
  .topbar-right {
    display: flex;
    gap: 8px;
    align-items: center;
    flex-wrap: wrap;
  }
  .offer-from {
    color: var(--cg-goldhi);
    font-size: 12px;
  }
  .code-lbl {
    font-family: 'Bellefair', serif;
    font-size: 12px;
    color: var(--cg-muted);
  }
  .wish-code {
    font-family: 'Fira Mono', monospace;
    font-size: 11px;
    color: var(--cg-goldhi);
    background: rgb(var(--cg-gold-rgb) / 0.08);
    padding: 4px 10px;
    border-radius: 6px;
    letter-spacing: 0.06em;
    border: 1px solid rgb(var(--cg-gold-rgb) / 0.2);
  }

  /* ── Wish hero ── */
  .facet {
    position: relative;
    background:
      linear-gradient(180deg, rgb(var(--cg-gold-rgb) / 0.04), rgb(var(--cg-bg-rgb) / 0)),
      linear-gradient(135deg, rgb(var(--cg-pink-rgb) / 0.05), rgb(var(--cg-bg-rgb) / 0));
    border: 1px solid rgb(var(--cg-gold-rgb) / 0.22);
    border-radius: 20px;
    padding: 20px 18px;
    overflow: hidden;
  }
  @media (min-width: 640px) {
    .facet {
      border-radius: 26px;
      padding: 32px 36px;
    }
  }
  .facet::before {
    content: '';
    position: absolute;
    top: -1px;
    inset-inline-start: 28px;
    width: 14px;
    height: 14px;
    background: linear-gradient(135deg, var(--cg-g-goldhi), var(--cg-g-metal-d));
    transform: rotate(45deg);
    box-shadow: 0 0 14px rgb(var(--cg-gold-rgb) / 0.7);
    border-radius: 2px;
  }
  .facet::after {
    content: '';
    position: absolute;
    top: -1px;
    inset-inline-end: 28px;
    width: 14px;
    height: 14px;
    background: linear-gradient(135deg, var(--cg-g-pink), var(--cg-g-pinkd));
    transform: rotate(45deg);
    box-shadow: 0 0 14px rgb(var(--cg-pink-rgb) / 0.7);
    border-radius: 2px;
  }

  .hero-inner {
    display: flex;
    align-items: flex-start;
    gap: 14px;
  }
  @media (min-width: 640px) {
    .hero-inner {
      gap: 22px;
    }
  }
  .hero-av {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: linear-gradient(135deg, var(--cg-g-pinkd), var(--cg-g-pink));
    border: 2px solid var(--cg-gold);
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Cinzel', serif;
    font-weight: 700;
    font-size: 14px;
    color: var(--cg-on-cta);
    box-shadow: 0 0 22px rgb(var(--cg-pink-rgb) / 0.4);
  }
  @media (min-width: 640px) {
    .hero-av {
      width: 64px;
      height: 64px;
      font-size: 18px;
    }
  }
  .hero-body {
    flex: 1;
    min-width: 0;
  }
  .hero-meta {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-bottom: 10px;
    flex-wrap: wrap;
  }
  .badge-open {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--cg-goldhi);
  }
  .muted {
    font-family: 'Bellefair', serif;
    font-size: 12px;
    color: var(--cg-muted);
  }
  .dim {
    color: var(--cg-dim);
    font-size: 11px;
  }
  .hero-title {
    margin: 0;
    font-family: 'Sababa', 'Heebo', sans-serif;
    font-size: clamp(20px, 5vw, 38px);
    font-weight: 700;
    line-height: 1.15;
    color: var(--cg-ink);
  }
  .hero-long {
    margin: 12px 0 0;
    font-family: 'Bellefair', serif;
    font-size: clamp(14px, 2vw, 16px);
    line-height: 1.65;
    color: var(--cg-ink2);
  }
  .rich-wrap :global(.editor-wrapper) {
    border: none !important;
    box-shadow: none !important;
  }
  .rich-wrap :global(.tiptap-content) {
    min-height: 0 !important;
    padding: 0 !important;
  }
  .rich-wrap :global(.custom-prose) {
    color: var(--cg-ink2) !important;
    font-family: 'Bellefair', serif !important;
    font-size: clamp(14px, 2vw, 16px) !important;
    line-height: 1.65 !important;
  }
  .hero-footer {
    margin-top: 18px;
    padding-top: 15px;
    border-top: 1px solid rgb(var(--cg-gold-rgb) / 0.14);
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  .hero-metas {
    display: flex;
    gap: 14px;
    flex-wrap: wrap;
  }
  .metai {
    display: flex;
    align-items: center;
    gap: 9px;
  }
  .mi-icon {
    font-size: 14px;
    opacity: 0.85;
  }
  .mi-lbl {
    font-size: 9px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--cg-dim);
  }
  .mi-val {
    font-family: 'Bellefair', serif;
    font-size: 13px;
    color: var(--cg-ink);
  }

  /* ── Extraction strip ── */
  .extstrip {
    margin-top: 16px;
    padding: 18px 16px;
    border: 1px solid rgb(var(--cg-sky-rgb) / 0.18);
    border-radius: 18px;
    background: linear-gradient(
      180deg,
      rgb(var(--cg-sky-rgb) / 0.04),
      rgb(var(--cg-sky-rgb) / 0.01)
    );
  }
  @media (min-width: 640px) {
    .extstrip {
      padding: 22px 26px;
      border-radius: 20px;
    }
  }
  .extstrip-hdr {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 14px;
    flex-wrap: wrap;
  }
  .bot-av {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .ext-labels {
    flex: 1;
    min-width: 0;
  }
  .lev-title {
    font-family: 'Cinzel', serif;
    font-size: 11px;
    letter-spacing: 0.2em;
    color: var(--cg-sky);
    text-transform: uppercase;
  }
  .lev-sub {
    font-family: 'Bellefair', serif;
    font-size: 13px;
    color: var(--cg-muted);
    margin-top: 2px;
  }
  .extgrid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 14px;
  }
  @media (min-width: 600px) {
    .extgrid {
      grid-template-columns: 1fr 1fr;
      gap: 22px;
    }
  }
  .extcol-lbl {
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--cg-muted);
    margin-bottom: 9px;
  }
  .chips {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }

  /* ── Chips ── */
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 11px;
    border-radius: 999px;
    font-family: 'Bellefair', serif;
    font-size: 12.5px;
    background: rgb(var(--cg-fg-rgb) / calc(0.04 * var(--cg-fg-k)));
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.08 * var(--cg-fg-k)));
    color: var(--cg-ink);
  }
  .chip.must {
    background: rgb(var(--cg-pink-rgb) / 0.1);
    border-color: rgb(var(--cg-pink-rgb) / 0.35);
    color: var(--cg-pink);
  }
  .chip.nice {
    background: rgb(var(--cg-gold-rgb) / 0.07);
    border-color: rgb(var(--cg-gold-rgb) / 0.25);
    color: var(--cg-goldhi);
  }

  /* ── Status badges ── */
  .sbadge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 12px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  .sbadge::before {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }
  .sbadge.ready {
    background: rgb(var(--cg-mint-rgb) / 0.08);
    color: var(--cg-mint);
    border: 1px solid rgb(var(--cg-mint-rgb) / 0.3);
  }
  .sbadge.ready::before {
    background: var(--cg-mint);
    box-shadow: 0 0 8px var(--cg-mint);
  }
  .sbadge.pending {
    background: rgb(var(--cg-sky-rgb) / 0.08);
    color: var(--cg-sky);
    border: 1px solid rgb(var(--cg-sky-rgb) / 0.3);
  }
  .sbadge.pending::before {
    background: var(--cg-sky);
    box-shadow: 0 0 8px var(--cg-sky);
  }

  /* ── Buttons ── */
  .btn-jewel {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 12px 22px;
    border: none;
    cursor: pointer;
    border-radius: 14px;
    font-family: 'Sababa', 'Heebo', sans-serif;
    font-weight: 700;
    font-size: 15px;
    color: var(--cg-on-cta);
    white-space: nowrap;
    background: linear-gradient(135deg, var(--cg-g-pinkd), var(--cg-g-pink));
    box-shadow:
      inset 1px 1px 0 rgb(var(--cg-fg-rgb) / calc(0.25 * var(--cg-fg-k))),
      inset -1px -1px 0 rgb(var(--cg-shade-rgb) / calc(0.4 * var(--cg-shade-k))),
      0 6px 20px rgb(var(--cg-pinkd-rgb) / 0.4);
    transition: transform 0.2s;
  }
  .btn-jewel:hover {
    transform: translateY(-1px);
  }
  .btn-ghost {
    background: transparent;
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.1 * var(--cg-fg-k)));
    color: var(--cg-muted);
    padding: 9px 16px;
    border-radius: 12px;
    font-size: 13px;
    cursor: pointer;
    transition: all 0.2s;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    white-space: nowrap;
  }
  .btn-ghost:hover {
    color: var(--cg-ink);
    border-color: rgb(var(--cg-gold-rgb) / 0.3);
    background: rgb(var(--cg-gold-rgb) / 0.04);
  }
  /* a file picker is a <label> around a visually-hidden input: show its focus */
  .btn-ghost:focus-within {
    outline: 2px solid var(--cg-goldhi);
    outline-offset: 2px;
  }

  /* what comes next for the plan: opening one, or publishing what was planned */
  .plan-stage {
    margin-top: 1.4rem;
  }
  .plan-next {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px 20px;
    margin: 0 0 14px;
    padding: 16px 18px;
    border: 1px solid rgb(var(--cg-gold-rgb) / 0.25);
    border-radius: 16px;
    background: rgb(var(--cg-gold-rgb) / 0.04);
  }
  .plan-next > div {
    flex: 1 1 260px;
  }
  .plan-next .btn-ghost {
    border-color: rgb(var(--cg-gold-rgb) / 0.45);
    color: var(--cg-ink);
  }
  .plan-next h2 {
    margin: 0;
    background: none;
    font-size: 17px;
    font-weight: 700;
    color: var(--cg-ink);
  }
  .plan-next p {
    margin: 4px 0 0;
    font-size: 14px;
    line-height: 1.55;
    color: var(--cg-ink2);
  }
  /* the wish's pace — owner only, above the plan's tabs (C-9) */
  .pace {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    margin: 0 0 14px;
    padding: 10px 14px;
    border: 1px dashed rgb(var(--cg-gold-rgb) / 0.2);
    border-radius: 12px;
    font-family: 'Bellefair', serif;
    font-size: 13px;
    color: var(--cg-muted);
  }
  .pace select {
    background: var(--cg-s1);
    color: var(--cg-ink);
    border: 1px solid rgb(var(--cg-gold-rgb) / 0.25);
    border-radius: 8px;
    padding: 5px 8px;
    font: inherit;
  }
  .pace select:focus-visible {
    outline: 2px solid var(--cg-goldhi);
    outline-offset: 1px;
  }
  .pace small {
    flex-basis: 100%;
    font-size: 12px;
    line-height: 1.55;
  }
  .neg-deadline {
    margin: 8px 0 0;
    font-family: 'Bellefair', serif;
    font-size: 12px;
    color: var(--cg-muted);
  }

  /* closing the consent while some parts have no approved provider (C-19) */
  .close-gaps {
    margin-top: 12px;
    padding: 12px 14px;
    border: 1px solid rgb(var(--cg-gold-rgb) / 0.4);
    border-radius: 12px;
    background: rgb(var(--cg-gold-rgb) / 0.06);
    font-family: 'Bellefair', serif;
    color: var(--cg-ink);
  }
  .close-gaps-title {
    font-size: 15px;
    color: var(--cg-goldhi);
  }
  .close-gaps-must {
    margin-top: 4px;
    font-size: 13px;
    color: var(--cg-pink);
  }
  .close-gaps-list {
    margin: 8px 0 0;
    padding-inline-start: 18px;
    font-size: 14px;
  }
  .close-gaps-open {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin-top: 10px;
    font-size: 13px;
    cursor: pointer;
  }
  .close-gaps-open input {
    margin-top: 3px;
    accent-color: var(--cg-gold, currentColor);
  }
  .close-gaps-note {
    margin-top: 8px;
    font-size: 13px;
    color: var(--cg-muted);
  }

  /* the terms negotiation on a provider's card (C-9) */
  .neg-log {
    margin-top: 10px;
    padding-top: 8px;
    border-top: 1px dashed rgb(var(--cg-gold-rgb) / 0.2);
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .neg-line {
    margin: 0;
    font-family: 'Bellefair', serif;
    font-size: 12px;
    line-height: 1.5;
    color: var(--cg-muted);
  }
  .neg-line b {
    color: var(--cg-ink);
    font-weight: 600;
  }
  .neg-form {
    margin-top: 10px;
    padding: 10px;
    border: 1px solid rgb(var(--cg-gold-rgb) / 0.25);
    border-radius: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .neg-hint {
    margin: 0;
    font-family: 'Bellefair', serif;
    font-size: 12px;
    color: var(--cg-muted);
  }
  .neg-fields {
    display: flex;
    gap: 8px;
  }
  .neg-fields label {
    flex: 1;
  }
  .neg-form label {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 11px;
    color: var(--cg-muted);
  }
  .neg-form input,
  .neg-form select,
  .neg-form textarea {
    background: var(--cg-s1);
    color: var(--cg-ink);
    border: 1px solid rgb(var(--cg-gold-rgb) / 0.25);
    border-radius: 8px;
    padding: 6px 8px;
    font: inherit;
    font-size: 13px;
  }
  .neg-form input:focus-visible,
  .neg-form select:focus-visible,
  .neg-form textarea:focus-visible {
    outline: 2px solid var(--cg-goldhi);
    outline-offset: 1px;
  }
  .neg-error {
    margin: 0;
    font-size: 12px;
    color: var(--cg-pink);
  }
  .btn-xs {
    padding: 7px 12px;
    font-size: 12px;
  }

  /* ── Gems ── */
  .gem {
    width: 8px;
    height: 8px;
    display: inline-block;
    background: linear-gradient(135deg, var(--cg-g-pink), var(--cg-g-pinkd));
    transform: rotate(45deg);
    box-shadow: 0 0 12px rgb(var(--cg-pink-rgb) / 0.7);
    flex-shrink: 0;
  }
  .gem-gold {
    background: linear-gradient(135deg, var(--cg-g-goldhi), var(--cg-g-metal-d));
    box-shadow: 0 0 12px rgb(var(--cg-gold-rgb) / 0.7);
  }
  .gem-green {
    background: linear-gradient(135deg, var(--cg-g-mint), var(--cg-g-mintd));
    box-shadow: 0 0 12px rgb(var(--cg-mint-rgb) / 0.6);
  }
  .gem-blue {
    background: linear-gradient(135deg, var(--cg-g-sky), var(--cg-g-skyd));
    box-shadow: 0 0 12px rgb(var(--cg-sky-rgb) / 0.6);
  }

  /* ── Section label ── */
  .section-label {
    font-size: 11px;
    font-weight: 700;
    color: var(--cg-muted);
    letter-spacing: 0.24em;
    text-transform: uppercase;
    display: flex;
    align-items: center;
    gap: 14px;
    margin: 32px 0 16px;
  }
  .section-label::before,
  .section-label::after {
    content: '';
    flex: 1;
    height: 1px;
    background: linear-gradient(
      to right,
      transparent,
      rgb(var(--cg-fg-rgb) / calc(0.08 * var(--cg-fg-k))),
      transparent
    );
  }
  .section-label .lead {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  /* ── Tabs ── */
  .tabs {
    display: flex;
    gap: 5px;
    background: rgb(var(--cg-fg-rgb) / calc(0.03 * var(--cg-fg-k)));
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.06 * var(--cg-fg-k)));
    border-radius: 14px;
    padding: 4px;
    width: max-content;
    margin-bottom: 16px;
    flex-wrap: wrap;
  }
  .tab {
    padding: 7px 12px;
    border-radius: 10px;
    font-size: 12px;
    font-weight: 600;
    color: var(--cg-muted);
    background: transparent;
    border: none;
    cursor: pointer;
    white-space: nowrap;
  }
  .tab.active {
    background: rgb(var(--cg-gold-rgb) / 0.1);
    color: var(--cg-goldhi);
    box-shadow: inset 0 0 0 1px rgb(var(--cg-gold-rgb) / 0.25);
  }

  /* ── Layout ── */
  .layout {
    display: grid;
    grid-template-columns: 1fr;
    gap: 24px;
    align-items: start;
    margin-top: 32px;
  }
  @media (min-width: 1080px) {
    .layout {
      grid-template-columns: 1fr 340px;
    }
  }

  /* ── Plan row ── */
  .plan-row {
    display: grid;
    grid-template-columns: 1fr;
    gap: 14px;
    padding: 16px;
    border-radius: 18px;
    background: linear-gradient(
      135deg,
      rgb(var(--cg-fg-rgb) / calc(0.015 * var(--cg-fg-k))),
      rgb(var(--cg-fg-rgb) / calc(0 * var(--cg-fg-k)))
    );
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.05 * var(--cg-fg-k)));
    margin-bottom: 12px;
    position: relative;
    animation: fadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  @media (min-width: 700px) {
    .plan-row {
      grid-template-columns: 240px 1fr;
      padding: 18px;
    }
  }
  .plan-row.met {
    border-color: rgb(var(--cg-mint-rgb) / 0.22);
  }
  .plan-row.met::before {
    content: '';
    position: absolute;
    inset-inline-start: 0;
    top: 18px;
    bottom: 18px;
    width: 3px;
    background: linear-gradient(180deg, var(--cg-g-mint), transparent);
    border-radius: 999px;
  }

  .need {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  @media (min-width: 700px) {
    .need {
      padding-inline-end: 18px;
      border-inline-end: 1px solid rgb(var(--cg-gold-rgb) / 0.12);
    }
  }
  .need-kind {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .need-title {
    font-family: 'Sababa', 'Heebo', sans-serif;
    font-size: clamp(17px, 4vw, 22px);
    font-weight: 700;
    line-height: 1.1;
    color: var(--cg-ink);
  }
  .need-detail {
    font-family: 'Bellefair', serif;
    font-size: 13px;
    color: var(--cg-muted);
    line-height: 1.5;
  }
  .need-ftr {
    display: flex;
    gap: 14px;
    margin-top: auto;
    padding-top: 8px;
    flex-wrap: wrap;
    align-items: center;
  }
  .need-tools {
    display: inline-flex;
    gap: 6px;
    flex-wrap: wrap;
    margin-inline-start: auto;
  }
  .need-del:hover:not(:disabled) {
    color: var(--cg-pink);
    border-color: rgb(var(--cg-pink-rgb) / 0.4);
  }
  .sug-lbl-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 4px;
  }

  /* ── Provider cards ── */
  .opt-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 10px;
  }
  /* Arriving from the bell (#proposal-<id>): clear the sticky header, and show
     which of the cards it meant. */
  .pcard:target {
    outline: 2px solid var(--cg-goldhi);
    outline-offset: 3px;
  }
  .pcard {
    scroll-margin-top: 90px;
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.07 * var(--cg-fg-k)));
    background: linear-gradient(
      180deg,
      rgb(var(--cg-fg-rgb) / calc(0.015 * var(--cg-fg-k))),
      rgb(var(--cg-fg-rgb) / calc(0 * var(--cg-fg-k)))
    );
    border-radius: 18px;
    padding: 14px;
    position: relative;
    transition: all 0.25s;
  }
  .pcard:hover {
    border-color: rgb(var(--cg-gold-rgb) / 0.32);
    transform: translateY(-2px);
  }
  .pcard.accepted {
    border-color: rgb(var(--cg-mint-rgb) / 0.4);
    box-shadow:
      0 0 0 1px rgb(var(--cg-mint-rgb) / 0.18),
      0 0 30px rgb(var(--cg-mint-rgb) / 0.16);
  }
  .pcard.pending {
    border-color: rgb(var(--cg-sky-rgb) / 0.35);
    box-shadow:
      0 0 0 1px rgb(var(--cg-sky-rgb) / 0.14),
      0 0 24px rgb(var(--cg-sky-rgb) / 0.12);
  }
  .pcard.matching {
    border-color: rgb(var(--cg-gold-rgb) / 0.3);
    box-shadow:
      0 0 0 1px rgb(var(--cg-gold-rgb) / 0.14),
      0 0 24px rgb(var(--cg-gold-rgb) / 0.12);
  }
  .pcard-top {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin-bottom: 10px;
  }
  .pname {
    font-family: 'Sababa', 'Heebo', sans-serif;
    font-size: 15px;
    font-weight: 700;
    color: var(--cg-ink);
    line-height: 1.2;
  }
  .pproj {
    font-family: 'Bellefair', serif;
    font-size: 12px;
    color: var(--cg-muted);
    margin-top: 2px;
  }
  .score-crown {
    display: inline-flex;
    align-items: baseline;
    gap: 3px;
    font-family: 'Cinzel', serif;
    font-weight: 600;
    color: var(--cg-goldhi);
  }
  .score-n {
    font-size: 20px;
  }
  .score-p {
    font-size: 11px;
    color: var(--cg-muted);
  }
  .pnote {
    font-family: 'Bellefair', serif;
    font-size: 13px;
    color: var(--cg-ink2);
    line-height: 1.5;
    margin-bottom: 10px;
  }
  .pbadges {
    display: flex;
    gap: 5px;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }
  .pbadge {
    font-size: 9px;
    font-weight: 700;
    color: var(--cg-muted);
    letter-spacing: 0.12em;
    text-transform: uppercase;
    padding: 2px 8px;
    border-radius: 999px;
    background: rgb(var(--cg-fg-rgb) / calc(0.04 * var(--cg-fg-k)));
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.06 * var(--cg-fg-k)));
  }
  .pcard-ftr {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-top: 10px;
    border-top: 1px solid rgb(var(--cg-fg-rgb) / calc(0.06 * var(--cg-fg-k)));
  }

  /* ── No provider placeholder ── */
  .no-prov {
    padding: 18px;
    border: 1px dashed rgb(var(--cg-fg-rgb) / calc(0.12 * var(--cg-fg-k)));
    border-radius: 18px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 8px;
    min-height: 110px;
    background: repeating-linear-gradient(
      -45deg,
      rgb(var(--cg-fg-rgb) / calc(0.012 * var(--cg-fg-k))) 0 8px,
      transparent 8px 16px
    );
  }

  /* ── Outside offers (PLAN_CONCIERGE_EXTERNAL_SOURCES §5.1) — always after,
   * and quieter than, what the community offers. ── */
  .ext-note {
    margin-bottom: 14px;
    padding: 10px 14px;
    border: 1px dashed rgb(var(--cg-fg-rgb) / calc(0.12 * var(--cg-fg-k)));
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .ext-note-h {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--cg-muted);
  }
  .ext-note-b,
  .ext-note-s {
    font-family: 'Bellefair', serif;
    font-size: 13px;
    line-height: 1.5;
    color: var(--cg-muted);
  }
  .ext-note-s {
    color: var(--cg-ink2);
  }
  .ext-sec {
    margin-top: 10px;
  }
  .ext-sec > summary {
    cursor: pointer;
    list-style: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--cg-muted);
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px dashed rgb(var(--cg-fg-rgb) / calc(0.14 * var(--cg-fg-k)));
  }
  .ext-sec > summary::-webkit-details-marker {
    display: none;
  }
  /* +/− rather than an arrow: reads the same in RTL and LTR. */
  .ext-sec > summary::before {
    content: '+';
    font-weight: 700;
  }
  .ext-sec[open] > summary::before {
    content: '−';
  }
  .ext-sec > summary:hover {
    color: var(--cg-ink);
  }
  .ext-weak {
    margin-top: 8px;
    font-family: 'Bellefair', serif;
    font-size: 12px;
    color: var(--cg-muted);
  }
  .ext-list {
    margin-top: 8px;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 8px;
  }

  /* ── Suggestion cards (real members / free resources for an open need) ── */
  .sug-wrap {
    grid-column: 1/-1;
    border: 1px dashed rgb(var(--cg-gold-rgb) / 0.22);
    border-radius: 16px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    background: repeating-linear-gradient(
      -45deg,
      rgb(var(--cg-gold-rgb) / 0.015) 0 8px,
      transparent 8px 16px
    );
  }
  .sug-lbl {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--cg-goldhi);
  }
  .scard {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.06 * var(--cg-fg-k)));
    border-radius: 12px;
    background: rgb(var(--cg-fg-rgb) / calc(0.02 * var(--cg-fg-k)));
  }
  .scard:hover {
    border-color: rgb(var(--cg-gold-rgb) / 0.28);
  }
  .sug-skills {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
    margin-top: 3px;
  }

  /* ── Extraction editor ── */
  .edit-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .edit-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .edit-in {
    flex: 1;
    min-width: 0;
    background: rgb(var(--cg-fg-rgb) / calc(0.04 * var(--cg-fg-k)));
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.1 * var(--cg-fg-k)));
    border-radius: 9px;
    padding: 7px 10px;
    color: var(--cg-ink);
    font-family: 'Bellefair', serif;
    font-size: 13px;
  }
  .edit-num {
    width: 62px;
    background: rgb(var(--cg-fg-rgb) / calc(0.04 * var(--cg-fg-k)));
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.1 * var(--cg-fg-k)));
    border-radius: 9px;
    padding: 7px 8px;
    color: var(--cg-ink);
    font-family: 'Bellefair', serif;
    font-size: 13px;
    text-align: center;
  }
  .edit-in:focus,
  .edit-num:focus {
    outline: none;
    border-color: rgb(var(--cg-gold-rgb) / 0.4);
  }
  .imp-toggle {
    flex-shrink: 0;
    padding: 6px 9px;
    border-radius: 9px;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    border: 1px solid transparent;
    white-space: nowrap;
  }
  .imp-toggle.must {
    background: rgb(var(--cg-pink-rgb) / 0.1);
    border-color: rgb(var(--cg-pink-rgb) / 0.35);
    color: var(--cg-pink);
  }
  .imp-toggle.nice {
    background: rgb(var(--cg-gold-rgb) / 0.07);
    border-color: rgb(var(--cg-gold-rgb) / 0.25);
    color: var(--cg-goldhi);
  }
  .edit-del {
    flex-shrink: 0;
    width: 30px;
    height: 30px;
    border-radius: 8px;
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.1 * var(--cg-fg-k)));
    background: transparent;
    color: var(--cg-muted);
    cursor: pointer;
    font-size: 13px;
  }
  .edit-del:hover {
    color: var(--cg-pink);
    border-color: rgb(var(--cg-pink-rgb) / 0.35);
  }
  .edit-add {
    align-self: flex-start;
    padding: 6px 12px;
    border-radius: 9px;
    border: 1px dashed rgb(var(--cg-gold-rgb) / 0.3);
    background: transparent;
    color: var(--cg-goldhi);
    cursor: pointer;
    font-size: 12px;
    font-family: 'Bellefair', serif;
  }
  .edit-add:hover {
    background: rgb(var(--cg-gold-rgb) / 0.05);
  }

  /* ── Disc (avatar circle) ── */
  .disc {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: linear-gradient(135deg, var(--cg-g-s3), var(--cg-g-s4));
    border: 2px solid rgb(var(--cg-gold-rgb) / 0.4);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-family: 'Cinzel', serif;
    color: var(--cg-goldhi);
    font-weight: 700;
    font-size: 12px;
    letter-spacing: 0.06em;
    flex-shrink: 0;
  }
  .disc-sm {
    width: 32px;
    height: 32px;
    font-size: 10px;
  }

  /* ── Panel ── */
  .panel {
    background: var(--cg-s2);
    border: 1px solid rgb(var(--cg-fg-rgb) / calc(0.05 * var(--cg-fg-k)));
    border-radius: 18px;
    padding: 18px;
    margin-bottom: 18px;
  }
  .panel h4 {
    margin: 0 0 12px;
    font-family: 'Cinzel', serif;
    font-size: 13px;
    letter-spacing: 0.18em;
    color: var(--cg-goldhi);
    text-transform: uppercase;
  }

  /* ── Right rail ── */
  .rail {
    display: flex;
    flex-direction: column;
  }
  @media (min-width: 1080px) {
    .rail {
      position: sticky;
      top: 76px;
    }
  }

  /* ── Harmony ring ── */
  .harmony-wrap {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }
  .harmony-counter {
    margin-top: 14px;
    inset-inline-end: 0;
    inset-inline-start: 0;
    text-align: center;
  }
  .hc-lbl {
    font-family: 'Cinzel', serif;
    font-size: 10px;
    color: var(--cg-muted);
    letter-spacing: 0.22em;
    text-transform: uppercase;
  }
  .hc-num {
    font-family: 'Sababa', 'Heebo', sans-serif;
    font-size: 28px;
    color: var(--cg-goldhi);
    line-height: 1;
    margin-top: 4px;
  }

  /* ── Total card ── */
  .total-card {
    border: 1px solid rgb(var(--cg-gold-rgb) / 0.35);
    background:
      radial-gradient(
        120% 80% at 0% 0%,
        rgb(var(--cg-gold-rgb) / 0.06),
        transparent 60%
      ),
      radial-gradient(
        120% 80% at 100% 100%,
        rgb(var(--cg-pinkd-rgb) / 0.06),
        transparent 60%
      ),
      var(--cg-s1);
    border-radius: 22px;
    padding: 20px;
    margin-bottom: 18px;
  }
  .cov-track {
    height: 6px;
    border-radius: 999px;
    background: rgb(var(--cg-fg-rgb) / calc(0.05 * var(--cg-fg-k)));
    overflow: hidden;
    margin-bottom: 16px;
  }
  .cov-fill {
    height: 100%;
    background: linear-gradient(90deg, var(--cg-g-mint) 0%, var(--cg-g-goldhi) 60%, var(--cg-g-pink) 100%);
    border-radius: 999px;
    box-shadow: 0 0 12px rgb(var(--cg-gold-rgb) / 0.5);
    transition: width 0.6s ease;
  }
  /* the plan against her budget, and how she pays (PLAN_DEAL_PRICING_TRACKS P0) */
  .budget-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-top: 10px;
    font-family: 'Bellefair', serif;
    font-size: 14px;
    color: var(--cg-muted);
  }
  .budget-over {
    margin-top: 8px;
    padding: 9px 13px;
    background: rgb(var(--cg-pink-rgb) / 0.06);
    border: 1px solid rgb(var(--cg-pink-rgb) / 0.3);
    border-radius: 10px;
    font-family: 'Bellefair', serif;
    font-size: 14px;
    color: var(--cg-pink);
  }
  .budget-over small {
    display: block;
    margin-top: 3px;
    font-size: 12px;
    color: var(--cg-muted);
  }
  .budget-ok {
    margin-top: 6px;
    font-family: 'Bellefair', serif;
    font-size: 13px;
    color: var(--cg-mint);
  }
  .pay-disclosure {
    margin: 12px 0 0;
    font-family: 'Bellefair', serif;
    font-size: 13px;
    line-height: 1.55;
    color: var(--cg-muted);
  }

  /* ── Consent row ── */
  .consent-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 14px;
    background: rgb(var(--cg-mint-rgb) / 0.04);
    border: 1px dashed rgb(var(--cg-mint-rgb) / 0.25);
    border-radius: 12px;
    font-family: 'Bellefair', serif;
    font-size: 13px;
    color: var(--cg-ink);
  }

  /* ── Spec (offer-author) modal ── */
  .spec-overlay {
    position: fixed;
    inset: 0;
    z-index: 1200;
    background: rgb(var(--cg-shade-rgb) / calc(0.62 * var(--cg-shade-k)));
    backdrop-filter: blur(4px);
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: 24px 12px;
    overflow: auto;
  }
  .spec-card {
    width: min(760px, 98vw);
    background: var(--cg-s2);
    border: 1px solid var(--cg-s4);
    border-radius: 16px;
    padding: 20px;
  }
  .spec-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    font-size: 16px;
    font-weight: 800;
    color: var(--cg-ink-hi);
    margin-bottom: 6px;
  }
  .spec-x {
    background: transparent;
    border: none;
    color: var(--cg-muted);
    font-size: 18px;
    cursor: pointer;
  }
  .spec-hint {
    font-size: 12.5px;
    color: var(--cg-muted);
    line-height: 1.5;
    margin-bottom: 12px;
  }

  /* ── Publish result (what the matcher will use) ── */
  .pub-res {
    width: min(480px, 98vw);
  }
  .pub-res-name {
    font-weight: 700;
    color: var(--cg-ink-hi);
    margin-bottom: 10px;
  }
  .pub-res-line {
    font-size: 13.5px;
    line-height: 1.55;
    color: var(--cg-ink);
    margin-bottom: 10px;
  }
  .pub-res-warn {
    color: var(--cg-gold);
  }
  .pub-res-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 12px;
    padding: 0;
    list-style: none;
  }
  .pub-res-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 13px;
    color: var(--cg-ink-hi);
    background: rgb(var(--cg-mint-rgb) / 0.12);
    border: 1px solid rgb(var(--cg-mint-rgb) / 0.35);
  }
  .pub-res-new {
    font-size: 10.5px;
    font-weight: 700;
    color: var(--cg-mint);
  }
  .pub-res-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: flex-end;
    margin-top: 6px;
  }
</style>
