<script lang="ts">
  /**
   * Another version of a resource: of the rikma's own proposal (`pmash`), or of the
   * terms a giver and the rikma are agreeing on over an open need (`onSubmit`).
   *
   * Like `negoM`: it opens on the version that is on the table, and sends the
   * difference from the resource's own row (the props).
   */
  import { onMount, untrack } from 'svelte';
  import { page } from '$app/state';
  import { toast } from 'svelte-sonner';
  import { t } from '$lib/translations';
  import Text from '../conf/text.svelte';
  import Rich from '../conf/rich.svelte';
  import NumberField from '../conf/number.svelte';
  import DateNego from '../conf/dateNego.svelte';
  import FlagNego from '../conf/flagNego.svelte';
  import KindOfnego from '$lib/components/conf/kindOfnego.svelte';
  import LocationNego from '$lib/components/conf/locationNego.svelte';
  import NegoStudio from '$lib/components/nego/NegoStudio.svelte';
  import NegoSection from '$lib/components/nego/NegoSection.svelte';
  import NegoTotal from '$lib/components/nego/NegoTotal.svelte';
  import EquityPreview from '$lib/components/equity/EquityPreview.svelte';
  import Money from '$lib/components/money/Money.svelte';
  import { hasPeriod } from '$lib/resources/personalResource';
  import { countsUnits } from '$lib/resources/value';
  import { toIsoDateString } from '$lib/func/montsi.svelte';
  import { submitNegoMash } from '$lib/client/actionClient';
  import { updatePmashesStore } from '$lib/utils/levVotePatch';
  import { fetchBridgeResolution, openNegoBridge, readNegoBridgeReturn } from '$lib/func/negoBridge.js';
  import {
    bidsOf,
    changesBetween,
    RESOURCE_FIELDS,
    RESOURCE_KIND,
    resourceWorth,
    sameTerm,
    termTime,
    versionsFromRounds,
    versionsFromSnapshots,
    type Terms
  } from '$lib/nego/versions';

  type Props = {
    /** The rounds so far, in any order. */
    nego_mashes?: any[];
    restime?: any;
    descrip?: any;
    projectName?: any;
    name1?: any;
    spnot?: any;
    /** What the rikma would record for one unit, when it is not the full price. */
    easy?: number;
    hm?: number;
    price?: number;
    projectId?: any;
    mypos?: any;
    linkto?: any;
    sqadualed?: any;
    sqadualedf?: any;
    stepState?: number;
    pendId?: any;
    /** The bridge's source row when there is no pending proposal yet (the open listing's id). */
    bridgeSourceId?: any;
    /** The votes. */
    users?: any[];
    kindOf?: any;
    timegramaId?: any;
    /** When silence accepts the version on the table. */
    deadline?: string | null;
    ordern?: number;
    /** I already said yes to the version on the table. */
    masaalr?: boolean;
    location?: any;
    recurring?: any;
    cycleSize?: any;
    /** When the first proposal was made. */
    createdAt?: any;
    /** The giver a candidacy is about: `{ id, user }`. */
    candidate?: { id?: any; user?: any };
    onClose?: () => void;
    onDismiss?: (() => void) | null;
    /**
     * Hands the diff to the parent instead of calling `submitNegoMash`: on an open
     * need there is no pmash to negotiate on, and the terms become a round of the Askm.
     * It throws when nothing was sent, or answers `false` when it already said why.
     */
    onSubmit?: ((d: { newValues: any; originalValues: any; hasChanges: boolean }) => Promise<void | boolean>) | null;
    [rest: string]: any;
  };

  let {
    nego_mashes = [],
    restime,
    descrip,
    projectName,
    name1,
    spnot,
    easy = 0,
    hm = 0,
    price = 0,
    projectId,
    mypos,
    linkto,
    sqadualed,
    sqadualedf,
    stepState = 2,
    pendId,
    bridgeSourceId = null,
    users = [],
    kindOf = 'perUnit',
    timegramaId,
    deadline = null,
    ordern = 0,
    masaalr = false,
    location = null,
    recurring = false,
    cycleSize = 1,
    createdAt = null,
    candidate = {},
    onClose,
    onDismiss = null,
    onSubmit = null
  }: Props = $props();

  const num = (v: unknown) => Number(v) || 0;
  const field = (key: string) => RESOURCE_FIELDS.find((f) => f.key === key);
  const pmashFlow = untrack(() => !onSubmit);

  // ── The versions, and the one on the table ──────────────────────────────
  const listing = $derived<Terms>({
    name: name1,
    descrip,
    notes: spnot,
    link: linkto,
    kindOf,
    units: hm,
    price,
    easy,
    recurring: recurring === true,
    cycleSize: num(cycleSize) || 1,
    start: sqadualed,
    end: sqadualedf,
    place: location
  });
  const versions = $derived(
    pmashFlow
      ? versionsFromSnapshots(RESOURCE_KIND, { terms: listing, rounds: nego_mashes, first: { at: createdAt }, votes: users })
      : versionsFromRounds(RESOURCE_KIND, { listing, rounds: nego_mashes, first: { at: createdAt }, candidate, votes: users })
  );
  const table = $derived(versions[versions.length - 1].terms);

  // ── The version being written ───────────────────────────────────────────
  const start = untrack(() => table);
  let name2 = $state(start.name);
  let descrip2 = $state(start.descrip);
  let spnot2 = $state(start.notes);
  let linkto2 = $state(start.link);
  let kindOf2 = $state(start.kindOf);
  let hm2 = $state<any>(start.units);
  let price2 = $state<any>(start.price);
  let easy2 = $state<any>(start.easy);
  let recurring2 = $state<any>(start.recurring);
  let cycleSize2 = $state<any>(start.cycleSize);
  let start2 = $state(start.start);
  let end2 = $state(start.end);
  let place2 = $state<any>(start.place ? { ...start.place } : undefined);

  const draft = $derived<Terms>({
    name: name2,
    descrip: descrip2,
    notes: spnot2,
    link: linkto2,
    kindOf: kindOf2,
    units: hm2,
    price: price2,
    easy: easy2,
    recurring: recurring2,
    cycleSize: cycleSize2,
    start: start2,
    end: end2,
    place: place2
  });

  /** Take a version's terms, whole. */
  function adopt(from: Terms) {
    name2 = from.name;
    descrip2 = from.descrip;
    spnot2 = from.notes;
    linkto2 = from.link;
    kindOf2 = from.kindOf;
    hm2 = from.units;
    price2 = from.price;
    easy2 = from.easy;
    recurring2 = from.recurring;
    cycleSize2 = from.cycleSize;
    start2 = from.start;
    end2 = from.end;
    place2 = from.place ? { ...from.place } : undefined;
  }

  const changes = $derived.by(() => {
    const keys = new Set(changesBetween(RESOURCE_FIELDS, table, draft));
    keys.delete('total');
    // The same words in another format are still another version of the text.
    if ((table.descrip ?? '') !== (descrip2 ?? '')) keys.add('descrip');
    return keys.size;
  });

  // ── What it comes to ────────────────────────────────────────────────────
  // The value asked for (`easy`) is what the books record, and without one it is the
  // full price. A recurring expense is one cycle of all its units: each is approved apart.
  const asked = (terms: Terms) => resourceWorth(terms, num(terms.easy) || terms.price);
  const worthNow = $derived(asked(draft));
  const fullNow = $derived(resourceWorth(draft, price2));
  const period = $derived(kindOf2 === 'monthly' || kindOf2 === 'yearly');
  const endless = $derived(termTime(end2) == null);
  /** An expense with no end is also a monthly flow. */
  const monthlyWorth = $derived(
    recurring2 && endless && worthNow > 0
      ? worthNow / (Math.max(1, num(cycleSize2) || 1) * (kindOf2 === 'yearly' ? 12 : 1))
      : null
  );

  const iso = (v: unknown) => {
    const at = termTime(v);
    return at == null ? null : new Date(at).toISOString();
  };

  /** The difference from the resource's own row. A key is there only when it changed. */
  function diff() {
    const newValues: Record<string, any> = {};
    const originalValues: Record<string, any> = {};
    const put = (key: string, was: unknown, now: unknown) => {
      newValues[key] = now;
      originalValues[key] = was;
    };
    if (!sameTerm('date', sqadualed, start2)) put('sqadualed', sqadualed ?? null, iso(start2));
    if (!sameTerm('date', sqadualedf, end2)) put('sqadualedf', sqadualedf ?? null, iso(end2));
    if (!sameTerm('text', name1, name2)) put('name', name1, name2);
    if ((descrip ?? '') !== (descrip2 ?? '')) put('descrip', descrip, descrip2);
    if ((spnot ?? '') !== (spnot2 ?? '')) put('spnot', spnot, spnot2);
    if ((linkto ?? '') !== (linkto2 ?? '')) put('linkto', linkto, linkto2);
    if (num(easy) !== num(easy2)) put('easy', easy, num(easy2));
    if (num(hm) !== num(hm2)) put('hm', hm, num(hm2));
    if (num(price) !== num(price2)) put('price', price, num(price2));
    if (kindOf !== kindOf2) put('kindOf', kindOf, kindOf2);
    if (Boolean(recurring) !== Boolean(recurring2)) put('recurring', recurring, Boolean(recurring2));
    if (recurring2 && num(cycleSize) !== num(cycleSize2)) put('cycleSize', cycleSize, num(cycleSize2) || 1);
    if (!sameTerm('place', location, place2)) {
      put('location', location ?? null, {
        location_mode: place2?.location_mode ?? 'unspecified',
        lat: place2?.lat ?? null,
        lng: place2?.lng ?? null,
        radius: place2?.radius ?? null,
        location_hint: place2?.location_hint ?? null
      });
    }
    return { newValues, originalValues, hasChanges: Object.keys(newValues).length > 0 };
  }

  let sending = $state(false);
  /** The round as the server stored it: what it replaced, under my name. */
  const roundRow = (was: Record<string, any>) => ({
    id: `new_${Date.now()}`,
    attributes: {
      ...was,
      createdAt: new Date().toISOString(),
      users_permissions_user: { data: { id: String(page.data.id) } }
    }
  });

  async function send() {
    // The version on the table again, from someone who already signed it.
    if (sending || (!changes && (pmashFlow || (masaalr && mypos)))) return;
    if (pmashFlow && !pendId) {
      toast.error($t('toasts.er'));
      return;
    }
    const sent = diff();
    sending = true;
    try {
      if (onSubmit) {
        if ((await onSubmit(sent)) === false) return;
      } else {
        const result = await submitNegoMash({
          pmashId: String(pendId),
          projectId: String(projectId),
          timegramaId: timegramaId != null ? String(timegramaId) : undefined,
          restime,
          isOriginal: stepState === 2,
          ordern: ordern ?? 0,
          newValues: sent.newValues,
          originalValues: sent.originalValues,
          users: users ?? []
        });
        if (!result.success) throw new Error(String(result.error ?? 'submitNegoMash failed'));
        // The card is updated in place (the changed terms, the new round and its
        // vote), so the reader keeps their place on the page.
        if (result.data?.id) updatePmashesStore({ ...result.data, newRound: roundRow(sent.originalValues) });
      }
      toast.success($t('toasts.suc'));
      onClose?.();
    } catch (e) {
      // The form stays as it was written: nothing typed is lost to a failed request.
      console.error('[negoPend]', e);
      toast.error($t('toasts.er'));
    } finally {
      sending = false;
    }
  }

  // ── Consensus bridge ────────────────────────────────────────────────────
  // Keyed by the pending proposal, or by the open listing before one exists.
  // Without either there is no row to key the discussion on, so no bridge.
  const bridgeId = $derived(pendId ?? bridgeSourceId);

  // A structured mediation discussion in the consensus app, seeded with every
  // negotiable term (original vs. current proposal). Unchanged terms are sent too: the
  // consensus side marks them agreed. See negoBridge.js.
  function openBridge() {
    openNegoBridge({
      sourceType: 'pmash',
      sourceId: bridgeId,
      title: name1,
      projectName,
      fields: [
        { key: 'name', label: $t('moach.tables.name'), kind: 'text', original: name1 ?? null, proposed: name2 ?? null },
        { key: 'descrip', label: $t('moach.tables.description'), kind: 'text', original: descrip ?? null, proposed: descrip2 ?? null },
        { key: 'price', label: $t('lev.cards.pma.price'), kind: 'number', original: num(price), proposed: num(price2) },
        { key: 'easy', label: $t('lev.cards.pma.offeredValue'), kind: 'number', original: num(easy), proposed: num(easy2) },
        { key: 'hm', label: $t('moach.tables.quantity'), kind: 'number', original: num(hm), proposed: num(hm2) },
        { key: 'sqadualed', label: $t('moach.tables.startDate'), kind: 'date', original: toIsoDateString(sqadualed) ?? null, proposed: toIsoDateString(start2) ?? null },
        { key: 'sqadualedf', label: $t('moach.tables.endDate'), kind: 'date', original: toIsoDateString(sqadualedf) ?? null, proposed: toIsoDateString(end2) ?? null }
      ]
    });
  }

  /** Prefill from a returned agreement. The user still sends, and the rikma still answers. */
  function applyBridgeValues(v: Record<string, any>) {
    if (v.price != null) price2 = Number(v.price);
    if (v.easy != null) easy2 = Number(v.easy);
    if (v.hm != null) hm2 = Number(v.hm);
    if (v.name != null) name2 = String(v.name);
    if (v.descrip != null) descrip2 = String(v.descrip);
    if (v.sqadualed != null) start2 = v.sqadualed;
    if (v.sqadualedf != null) end2 = v.sqadualedf;
  }

  // Two channels with the same shape: the `negoBridge` URL param (instant, only for
  // whoever clicked the link), and the resolution signed in the discussion and kept on
  // the server, for every member who opens the card.
  onMount(async () => {
    if (!bridgeId) return;
    const fromUrl = readNegoBridgeReturn(bridgeId);
    if (fromUrl) return applyBridgeValues(fromUrl);
    const found = await fetchBridgeResolution('pmash', bridgeId);
    if (found?.resolution?.values) applyBridgeValues(found.resolution.values);
  });
</script>

<NegoStudio
  kicker={[projectName, $t(onSubmit ? 'nego.headMashCandidate' : 'nego.headmash')].filter(Boolean).join(' · ')}
  title={name1 ?? ''}
  {deadline}
  {versions}
  fields={RESOURCE_FIELDS}
  {draft}
  {projectId}
  {changes}
  note={$t(pmashFlow ? 'nego.v.noteRikma' : 'nego.v.noteOther')}
  sendLabel={$t(onSubmit ? 'nego.submitProposal' : 'nego.v.putOnTable')}
  needsChange={pmashFlow || !!nego_mashes?.length}
  {sending}
  onsend={send}
  onadopt={adopt}
  ontalk={bridgeId ? openBridge : null}
  {onDismiss}
>
  <NegoSection title={$t('nego.s.whatMash')}>
    <Text text={table.name} bind:textb={name2} lebel={$t('common.name')} />
    <Rich text={table.descrip} bind:textb={descrip2} lebel={$t('common.description')} />
    <Text kind="long" text={table.notes} bind:textb={spnot2} lebel={$t('common.labels.specialNotes')} />
    <Text kind="link" text={table.link} bind:textb={linkto2} lebel={$t('mash.linkto')} />
  </NegoSection>

  <NegoSection title={$t('nego.s.worth')}>
    <KindOfnego kindOf={table.kindOf} bind:kindOfb={kindOf2} lebel={$t('mash.kindof')} />
    {#if countsUnits(table.kindOf) || countsUnits(kindOf2)}
      <NumberField number={table.units} bind:numberb={hm2} lebel={$t('mash.noof')} bids={bidsOf(field('units'), versions)} {projectId} />
    {/if}
    <NumberField number={table.price} bind:numberb={price2} lebel={$t('mash.shovi')} money bids={bidsOf(field('price'), versions)} {projectId} />
    <NumberField number={table.easy} bind:numberb={easy2} lebel={$t('mash.shovile')} money bids={bidsOf(field('easy'), versions)} {projectId} />
    <!-- A round of a candidacy has no field for the cycle, so there it stays as published. -->
    {#if period && pmashFlow}
      <FlagNego flag={table.recurring} bind:flagb={recurring2} lebel={$t('nego.cand.recurringExpense')}>
        {#if recurring2}<p class="aside">{$t('nego.cand.approvedEachCycle')}</p>{/if}
      </FlagNego>
      {#if recurring2}
        <NumberField
          number={table.cycleSize}
          bind:numberb={cycleSize2}
          min={1}
          step={1}
          lebel={$t('nego.f.cycleSize')}
          unit={$t(kindOf2 === 'yearly' ? 'nego.cand.years' : 'nego.cand.months')}
          bids={bidsOf(field('cycleSize'), versions)}
          {projectId}
        />
      {/if}
    {/if}
    <NegoTotal label={$t(recurring2 ? 'nego.cand.estCostPerCycle' : 'mash.tota')} was={asked(table)} now={worthNow} {projectId}>
      {#if Math.abs(fullNow - worthNow) >= 0.005}
        <p class="aside">{$t('mash.shovi')}: <Money amount={fullNow} {projectId} /></p>
      {/if}
    </NegoTotal>
    <!-- The part of the rikma these terms would be, live. An open need is already counted
         in open_mashaabims ⇒ "pipeline". -->
    {#if projectId && worthNow > 0}
      <EquityPreview
        {projectId}
        missionValue={worthNow}
        monthlyValue={monthlyWorth}
        alreadyCountedIn="pipeline"
        subject="resource"
        titleKey="equity.resourceShareAtCreation"
      />
    {/if}
  </NegoSection>

  <NegoSection title={$t('nego.s.when')}>
    {#if hasPeriod(table.kindOf) || hasPeriod(kindOf2)}
      <DateNego date={table.start} bind:dateb={start2} lebel={$t('common.startDate')} />
      <DateNego date={table.end} bind:dateb={end2} lebel={$t('common.finishDate')} />
      {#if recurring2 && endless}<p class="aside">{$t('nego.cand.openEndedNoEnd')}</p>{/if}
    {/if}
    <LocationNego location={table.place} bind:locationb={place2} lebel={$t('common.labels.location')} />
  </NegoSection>
</NegoStudio>

<style>
  .aside {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.5;
    color: var(--surface-muted, #6b6156);
  }
</style>
