<script lang="ts">
  /**
   * Another version of a mission: of the rikma's own proposal (`pendm`), or of the
   * terms a candidate and the rikma are agreeing on over an open mission (`onSubmit`).
   *
   * The form opens on the version that is on the table. What it *sends* is the
   * difference from the mission's own row (the props): a candidacy's round stands
   * alone over the open listing, so everything the standing round changed has to be
   * said again or it would fall back to the listing.
   */
  import { onMount, untrack } from 'svelte';
  import { get } from 'svelte/store';
  import moment from 'moment';
  import { page } from '$app/state';
  import { toast } from 'svelte-sonner';
  import { role, ww, skil } from '$lib/components/prPr/mi.js';
  import { lang } from '$lib/stores/lang';
  import { t } from '$lib/translations';
  import { findVocabRow, vocabLabel } from '$lib/translation/vocab.svelte';
  import SkillSelector from '../ui/SkillSelector.svelte';
  import RoleSelector from '../ui/RoleSelector.svelte';
  import WorkwaySelector from '../ui/WorkwaySelector.svelte';
  import Text from '../conf/text.svelte';
  import Rich from '../conf/rich.svelte';
  import NumberField from '../conf/number.svelte';
  import DateNego from '../conf/dateNego.svelte';
  import FlagNego from '../conf/flagNego.svelte';
  import NamesNego from '../conf/namesNego.svelte';
  import ActsNego from '../conf/actsNego.svelte';
  import LocationNego from '../conf/locationNego.svelte';
  import NegoStudio from '$lib/components/nego/NegoStudio.svelte';
  import NegoSection from '$lib/components/nego/NegoSection.svelte';
  import NegoTotal from '$lib/components/nego/NegoTotal.svelte';
  import EquityPreview from '$lib/components/equity/EquityPreview.svelte';
  import PendmStaffing, { loadPendmPlan, forgetPendmPlan } from '$lib/components/shifts/PendmStaffing.svelte';
  import ShiftPlanForm, { emptyShiftPlan } from '$lib/components/shifts/ShiftPlanForm.svelte';
  import { isStaffable, samePattern } from '$lib/shifts/pattern';
  import type { ShiftPattern } from '$lib/shifts/types';
  import { submitNegoMission } from '$lib/client/actionClient';
  import { updatePendsStore } from '$lib/utils/levVotePatch';
  import { toIsoDateString } from '$lib/func/montsi.svelte';
  import {
    fetchBridgeResolution,
    openNegoBridge,
    readNegoBridgeReturn,
    type BridgeField
  } from '$lib/func/negoBridge.js';
  import { useFormatMoney, useProjectCurrency } from '$lib/money/context.svelte';
  import { riskPart, storedBase } from '$lib/missions/riskRate';
  import {
    bidsOf,
    changesBetween,
    MISSION_FIELDS,
    MISSION_KIND,
    sameTerm,
    termOf,
    termTime,
    versionsFromRounds,
    versionsFromSnapshots,
    type TermField,
    type Terms
  } from '$lib/nego/versions';

  type Diff = {
    newValues: any;
    originalValues: any;
    newActs: any[];
    existingActsIds: any[];
    snapshotActIds: any[];
    actsChanged: boolean;
  };

  type Props = {
    /** The rounds so far, in any order. */
    negopendmissions?: any[];
    descrip?: any;
    projectName?: any;
    name1?: any;
    hearotMeyuchadot?: any;
    noofhours?: number;
    perhour?: number;
    /** `perhour` without its risk premium. */
    baseRate?: number | null;
    projectId?: any;
    mypos?: any;
    skills?: any;
    tafkidims?: any;
    workways?: any;
    mdate?: any;
    mdates?: any;
    stepState?: number;
    pendId?: any;
    /** The bridge's source row when there is no pending proposal yet (the open listing's id). */
    bridgeSourceId?: any;
    /** The votes. */
    users?: any[];
    isKavua?: any;
    /** How many people the mission needs (PLAN_SHIFTS §2). */
    howMeny?: number;
    /** The proposal carries a staffing plan. */
    isshift?: boolean;
    timegramaId?: any;
    /** When silence accepts the version on the table. */
    deadline?: string | null;
    ordern?: number;
    /** I already said yes to the version on the table. */
    masaalr?: boolean;
    restime?: any;
    /** The checklist on the table. */
    acts?: any;
    /** The checklist the open listing has, when a round already changed it. */
    listingActs?: any;
    location?: any;
    /** Whoever takes the diff can carry a checklist; without it the tasks are not offered. */
    withActs?: boolean;
    /** When the first proposal was made. */
    createdAt?: any;
    /** The candidate a candidacy is about: `{ id, user }`. */
    candidate?: { id?: any; user?: any };
    onClose?: () => void;
    onDismiss?: (() => void) | null;
    isAsk?: any;
    /**
     * Hands the diff to the parent instead of calling `submitNegoMission`: the terms
     * become a round on a candidacy, with the negotiated checklist beside them.
     * It throws when nothing was sent, or answers `false` when it already said why.
     */
    onSubmit?: ((d: Diff) => Promise<void | boolean>) | null;
    [rest: string]: any;
  };

  let {
    negopendmissions = [],
    descrip,
    projectName,
    name1,
    hearotMeyuchadot,
    noofhours = 0,
    perhour = 0,
    baseRate = null,
    projectId,
    mypos,
    skills,
    tafkidims,
    workways,
    mdate,
    mdates,
    stepState = 2,
    pendId,
    bridgeSourceId = null,
    users = [],
    isKavua,
    howMeny = 1,
    isshift = false,
    timegramaId,
    deadline = null,
    ordern = 0,
    masaalr = false,
    restime,
    acts = [],
    listingActs = undefined,
    location = null,
    withActs = true,
    createdAt = null,
    candidate = {},
    onClose,
    onDismiss = null,
    isAsk = 0,
    onSubmit = null
  }: Props = $props();

  const fmtMoney = useFormatMoney();
  const projectCur = useProjectCurrency();
  const resolvedCur = $derived(projectCur(projectId));

  const rows = (rel: any): any[] => (Array.isArray(rel) ? rel : (rel?.data ?? []));
  const num = (v: unknown) => Number(v) || 0;

  // Headcount, and whether the mission renews every month, are terms of a mission
  // *proposal* (pendm). A candidate's round is always one person and has no field for
  // either, so there they are neither shown nor sent.
  const pendmFlow = untrack(() => !onSubmit && !isAsk);
  /** The catalog's pickers, dressed as the fields around them (app.postcss). */
  const PICKER = { outerDivClass: 'nego-picker', inputClass: 'nego-picker-text', liSelectedClass: 'nego-chip' };
  const FIELDS: TermField[] = MISSION_FIELDS.filter((f) => pendmFlow || (f.key !== 'seats' && f.key !== 'monthly'));
  const field = (key: string) => FIELDS.find((f) => f.key === key);
  /** The hourly value without what was added for the risk. */
  const BASE: TermField = { key: 'base', label: 'mission.risk.base', kind: 'money', of: (x) => num(x.perhour) - riskPart(x.perhour, x.baseRate) };

  // ── The versions, and the one on the table ──────────────────────────────
  const seats = $derived(Math.max(1, Math.floor(num(howMeny) || 1)));
  const listing = $derived<Terms>({
    name: name1,
    descrip,
    notes: hearotMeyuchadot,
    hours: noofhours,
    perhour,
    baseRate,
    seats: pendmFlow ? seats : 1,
    monthly: isKavua,
    start: mdate,
    end: mdates,
    place: location,
    skills: rows(skills),
    roles: rows(tafkidims),
    ways: rows(workways),
    acts: rows(listingActs ?? acts)
  });
  const versions = $derived(
    pendmFlow
      ? versionsFromSnapshots(MISSION_KIND, { terms: listing, rounds: negopendmissions, first: { at: createdAt }, votes: users })
      : versionsFromRounds(MISSION_KIND, { listing, rounds: negopendmissions, first: { at: createdAt }, candidate, votes: users })
  );
  const table = $derived(versions[versions.length - 1].terms);
  const riskNow = $derived(riskPart(table.perhour, table.baseRate));

  // ── The version being written ───────────────────────────────────────────
  // Skills, roles and ways are picked by name and sent by id. A name is written the
  // way the catalog the picker offers writes it, or a re-picked item would not resolve.
  const seedNames = (items: any[], catalog: any[], nameField: string): string[] =>
    items.map((it) => vocabLabel(it, nameField, $lang, catalog)).filter(Boolean);
  /** Back to rows. The table's own rows are in the source, so none drops while a new one is still on its way into the store. */
  const rowsNamed = (names: string[], catalog: any[], own: any[], nameField: string): any[] =>
    names.map((name) => findVocabRow([...catalog, ...own], nameField, name, $lang)).filter(Boolean);

  const start = untrack(() => table);
  let name2 = $state(start.name);
  let descrip2 = $state(start.descrip);
  let notes2 = $state(start.notes);
  let hours2 = $state<any>(start.hours);
  // The hourly value is negotiated in its two parts ($lib/missions/riskRate): what
  // the hour is worth, and what is added for the risk. Without a premium there is
  // one part, and the form is what it always was.
  let base2 = $state<any>(storedBase(start.perhour, start.baseRate) ?? start.perhour);
  let riskTyped = $state<any>(riskPart(start.perhour, start.baseRate));
  let riskOpen = $state(riskPart(start.perhour, start.baseRate) > 0);
  let seats2 = $state<any>(start.seats);
  let monthly2 = $state(start.monthly);
  let start2 = $state(start.start);
  let end2 = $state(start.end);
  let place2 = $state<any>(start.place ? { ...start.place } : undefined);
  let acts2 = $state<any[]>([...rows(start.acts)]);
  let skillNames = $state<string[]>(seedNames(start.skills, get(skil) as any[], 'skillName'));
  let roleNames = $state<string[]>(seedNames(start.roles, get(role) as any[], 'roleDescription'));
  let wayNames = $state<string[]>(seedNames(start.ways, get(ww) as any[], 'workWayName'));
  const onTable = {
    skills: untrack(() => [...skillNames]),
    roles: untrack(() => [...roleNames]),
    ways: untrack(() => [...wayNames])
  };
  // Markup inside the notes would show as tags in a plain field; such notes stay as they are.
  const plainNotes = untrack(() => !/<\w/.test(String(hearotMeyuchadot ?? '')));

  const risk2 = $derived(riskOpen ? Math.max(0, num(riskTyped)) : 0);
  const perhour2 = $derived(risk2 > 0 ? Math.round((num(base2) + risk2) * 100) / 100 : base2);
  const seatsNow = $derived(pendmFlow ? Math.max(1, Math.floor(num(seats2) || 1)) : 1);
  const worthNow = $derived(num(hours2) * num(perhour2));

  const draft = $derived<Terms>({
    name: name2,
    descrip: descrip2,
    notes: notes2,
    hours: hours2,
    perhour: perhour2,
    baseRate: risk2 > 0 ? num(base2) : null,
    seats: seatsNow,
    monthly: monthly2,
    start: start2,
    end: end2,
    place: place2,
    skills: rowsNamed(skillNames, $skil as any[], [...table.skills, ...listing.skills], 'skillName'),
    roles: rowsNamed(roleNames, $role as any[], [...table.roles, ...listing.roles], 'roleDescription'),
    ways: rowsNamed(wayNames, $ww as any[], [...table.ways, ...listing.ways], 'workWayName'),
    acts: acts2
  });

  /** Take a version's terms, whole. */
  function adopt(from: Terms) {
    name2 = from.name;
    descrip2 = from.descrip;
    notes2 = from.notes;
    hours2 = from.hours;
    base2 = storedBase(from.perhour, from.baseRate) ?? from.perhour;
    riskTyped = riskPart(from.perhour, from.baseRate);
    riskOpen = riskTyped > 0;
    if (pendmFlow) seats2 = from.seats;
    monthly2 = from.monthly;
    start2 = from.start;
    end2 = from.end;
    place2 = from.place ? { ...from.place } : undefined;
    acts2 = [...rows(from.acts)];
    skillNames = seedNames(rows(from.skills), $skil as any[], 'skillName');
    roleNames = seedNames(rows(from.roles), $role as any[], 'roleDescription');
    wayNames = seedNames(rows(from.ways), $ww as any[], 'workWayName');
  }

  // ── Staffing hours ──────────────────────────────────────────────────────
  // A term of the proposal too (PLAN_SHIFTS §13.6): the round may edit them, add
  // them to a mission that had none, or drop them. Offered only while the shift
  // system is on — with SHIFTS=off the server ignores a plan, and a form that
  // silently does nothing is worse.
  let shiftsOn = $state(false);
  /** The hours as they stand — null until read (or when there are none). */
  let shiftBefore = $state<ShiftPattern | null>(null);
  let shiftReady = $state(false);
  // The hours could not be read: never offer a form that would send "none".
  let shiftFailed = $state(false);
  let shiftPlan2 = $state(emptyShiftPlan());
  const shiftChanged = $derived(
    pendmFlow &&
      shiftsOn &&
      shiftReady &&
      (shiftPlan2.enabled !== !!isshift || (shiftPlan2.enabled && !samePattern(shiftBefore, shiftPlan2.pattern)))
  );

  // ── What changed ────────────────────────────────────────────────────────
  const changes = $derived.by(() => {
    const keys = new Set(changesBetween(FIELDS, table, draft));
    keys.delete('total');
    // The same words in another format are still another version of the text.
    if ((table.descrip ?? '') !== (descrip2 ?? '')) keys.add('descrip');
    if (shiftChanged) keys.add('shifts');
    return keys.size;
  });

  const iso = (v: unknown) => {
    const at = termTime(v);
    return at == null ? null : new Date(at).toISOString();
  };
  const idsOf = (list: any[]) => list.map((r) => String(r.id));

  /** The difference from the mission's own row, as both roads take it. */
  function diff(): { newValues: Record<string, any>; originalValues: Record<string, any> } {
    const newValues: Record<string, any> = {};
    const originalValues: Record<string, any> = {};

    if ((isKavua === true) !== (monthly2 === true)) {
      newValues.iskvua = monthly2 === true;
      originalValues.isMonth = isKavua ?? false;
    }
    if (!sameTerm('date', mdates, end2)) {
      newValues.dates = iso(end2);
      originalValues.dates = mdates ?? null;
    }
    if (!sameTerm('date', mdate, start2)) {
      newValues.sqadualed = iso(start2);
      originalValues.date = mdate ?? null;
    }
    if (!sameTerm('text', name1, name2)) {
      newValues.name = name2;
      originalValues.name = name1;
    }
    if ((descrip ?? '') !== (descrip2 ?? '')) {
      newValues.descrip = descrip2;
      originalValues.descrip = descrip;
    }
    if ((hearotMeyuchadot ?? '') !== (notes2 ?? '')) {
      newValues.hearotMeyuchadot = notes2;
      originalValues.hearotMeyuchadot = hearotMeyuchadot;
    }
    if (!sameTerm('count', noofhours, hours2)) {
      newValues.noofhours = num(hours2);
      originalValues.noofhours = noofhours;
    }
    if (!sameTerm('money', perhour, perhour2)) {
      newValues.perhour = num(perhour2);
      originalValues.perhour = perhour;
    }
    // Both parts go together: a base equal to the value says "no premium".
    const base0 = storedBase(perhour, baseRate) ?? perhour;
    const risk0 = riskPart(perhour, baseRate);
    if ((risk0 > 0 || risk2 > 0) && (risk2 !== risk0 || num(base2) !== num(base0))) {
      newValues.baseRate = num(base2);
      originalValues.baseRate = base0;
    }
    if (pendmFlow && seatsNow !== seats) {
      newValues.howMeny = seatsNow;
      originalValues.howMany = seats;
    }
    if (shiftChanged) {
      // What they were is read by the server from the plan itself.
      newValues.shiftPlan = {
        enabled: shiftPlan2.enabled,
        pattern: shiftPlan2.enabled ? $state.snapshot(shiftPlan2.pattern) : null
      };
    }
    for (const [key, sent, own, mine] of [
      ['skills', 'skillIds', listing.skills, draft.skills],
      ['roles', 'roleIds', listing.roles, draft.roles],
      ['ways', 'workwayIds', listing.ways, draft.ways]
    ] as const) {
      if (sameTerm(field(key)!.kind, own, mine)) continue;
      newValues[sent] = idsOf(mine);
      originalValues[sent] = idsOf(own);
    }
    if (!sameTerm('place', location, place2)) {
      newValues.location = {
        location_mode: place2?.location_mode ?? 'unspecified',
        isOnline: place2?.location_mode === 'online',
        lat: place2?.lat ?? null,
        lng: place2?.lng ?? null,
        radius: place2?.radius ?? null,
        location_hint: place2?.location_hint ?? null
      };
      originalValues.location = location ?? null;
    }
    return { newValues, originalValues };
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

  const isNew = (a: any) => String(a.id).startsWith('temp_');

  /** The checklist just sent, with the ids the new tasks were given. */
  function storedActs(ids: (string | null)[] = []) {
    const fresh = [...ids];
    return $state
      .snapshot(acts2)
      .map((a: any) => (isNew(a) ? { id: fresh.shift() ?? null, attributes: a.attributes } : a))
      .filter((a: any) => a.id);
  }

  async function send() {
    // Hours that cannot be staffed are caught here, before anything is sent.
    if (shiftChanged && shiftPlan2.enabled && !isStaffable(shiftPlan2.pattern)) {
      toast.warning($t('shifts.form.fixBeforeSend'));
      return;
    }
    // The version on the table again, from someone who already signed it.
    if (sending || (!changes && (pendmFlow || (masaalr && mypos)))) return;

    const { newValues, originalValues } = diff();
    // The negotiated checklist travels with every flow, so a counter that adds or
    // drops a task keeps that change.
    const newActs = acts2.filter(isNew).map((a) => ({
      shem: a.attributes.shem,
      des: a.attributes.des ?? null,
      link: a.attributes.link ?? null,
      dateS: iso(a.attributes.dateS),
      dateF: iso(a.attributes.dateF)
    }));
    const existingActsIds = acts2.filter((a) => a.id && !isNew(a)).map((a) => a.id);
    const snapshotActIds = rows(acts).map((a) => a.id);
    const actsChanged = !sameTerm('acts', rows(acts), acts2);

    sending = true;
    try {
      if (onSubmit) {
        const sent = await onSubmit({ newValues, originalValues, newActs, existingActsIds, snapshotActIds, actsChanged });
        if (sent === false) return;
      } else {
        const result = await submitNegoMission({
          pendId: String(pendId),
          projectId: String(projectId),
          timegramaId: String(timegramaId),
          isAsk: isAsk ?? 0,
          restime,
          isOriginal: stepState === 2,
          ordern: ordern ?? 0,
          newValues,
          originalValues,
          newActs,
          existingActsIds,
          snapshotActIds,
          actsChanged,
          users: users ?? []
        });
        if (!result.success) throw new Error(String(result.error ?? 'submitNegoMission failed'));
        // The card is updated in place (the changed terms, the new round and its
        // vote), so the reader keeps their place on the page.
        if ((isAsk ?? 0) === 0 && result.data?.id) {
          const { skillIds: _s, roleIds: _r, workwayIds: _w, ...was } = originalValues;
          updatePendsStore({
            ...result.data,
            // What the row above did not say in ids: the lists as they are drawn.
            patch: {
              ...result.data.patch,
              ...('dates' in newValues ? { dates: newValues.dates } : {}),
              ...('sqadualed' in newValues ? { sqadualed: newValues.sqadualed } : {}),
              ...('skillIds' in newValues ? { skills: { data: draft.skills } } : {}),
              ...('roleIds' in newValues ? { tafkidims: { data: draft.roles } } : {}),
              ...('workwayIds' in newValues ? { workways: { data: draft.ways } } : {}),
              ...(actsChanged ? { acts: { data: storedActs(result.data.newActIds) } } : {})
            },
            newRound: roundRow({
              ...was,
              ...(originalValues.skillIds ? { skills: { data: listing.skills } } : {}),
              ...(originalValues.roleIds ? { tafkidims: { data: listing.roles } } : {}),
              ...(originalValues.workwayIds ? { work_ways: { data: listing.ways } } : {}),
              acts: { data: rows(acts) }
            })
          });
          if (result.data?.shiftsChanged) forgetPendmPlan(pendId);
        }
      }
      toast.success($t('toasts.suc'));
      onClose?.();
    } catch (e) {
      // The form stays as it was written: nothing typed is lost to a failed request.
      console.error('[negoM]', e);
      toast.warning($t('toasts.er'));
    } finally {
      sending = false;
    }
  }

  // ── Consensus bridge ────────────────────────────────────────────────────
  // Keyed by the pending proposal, or by the open listing before one exists.
  // Without either there is no row to key the discussion on, so no bridge.
  const bridgeId = $derived(pendId ?? bridgeSourceId);

  // A structured mediation discussion in the consensus app, seeded with the
  // mission's negotiable terms (original vs. current proposal). See negoBridge.js.
  function openBridge() {
    const fields: BridgeField[] = [
      { key: 'name', label: $t('moach.tables.name'), kind: 'text', original: name1 ?? null, proposed: name2 ?? null },
      { key: 'descrip', label: $t('moach.tables.description'), kind: 'text', original: descrip ?? null, proposed: descrip2 ?? null },
      { key: 'noofhours', label: $t('common.noofhours'), kind: 'number', original: num(noofhours), proposed: num(hours2) },
      { key: 'perhour', label: $t('common.valph'), kind: 'number', original: num(perhour), proposed: num(perhour2) }
    ];
    if (riskOpen) {
      fields.push({ key: 'riskPart', label: $t('mission.risk.label'), kind: 'number', original: riskPart(perhour, baseRate), proposed: risk2 });
    }
    fields.push(
      { key: 'startDate', label: $t('moach.tables.startDate'), kind: 'date', original: toIsoDateString(mdate) ?? null, proposed: toIsoDateString(start2) ?? null },
      { key: 'finishDate', label: $t('moach.tables.endDate'), kind: 'date', original: toIsoDateString(mdates) ?? null, proposed: toIsoDateString(end2) ?? null }
    );
    if (pendmFlow) {
      fields.push({ key: 'howMeny', label: $t('mission.form.headcountLabel'), kind: 'number', original: seats, proposed: seatsNow });
    }
    openNegoBridge({ sourceType: 'mission', sourceId: bridgeId, title: name1, projectName, fields });
  }

  /** Prefill from a returned agreement. The user still sends, and the rikma still answers. */
  function applyBridgeValues(v: Record<string, any>) {
    if (v.name != null) name2 = String(v.name);
    if (v.descrip != null) descrip2 = String(v.descrip);
    if (v.noofhours != null) hours2 = +v.noofhours;
    if (v.riskPart != null) {
      riskTyped = Math.max(0, num(v.riskPart));
      riskOpen = riskTyped > 0;
    }
    // The agreed value is the whole of it; the risk is a part inside.
    if (v.perhour != null) base2 = Math.max(0, num(v.perhour) - risk2);
    if (v.howMeny != null && pendmFlow) seats2 = Math.max(1, Math.floor(num(v.howMeny) || 1));
    const picked = (at: unknown) => (moment(at as any).isValid() ? moment(at as any).format('HH:mm DD/MM/YYYY') : null);
    if (v.startDate != null) start2 = picked(v.startDate) ?? start2;
    if (v.finishDate != null) end2 = picked(v.finishDate) ?? end2;
  }

  // Two channels with the same shape: the `negoBridge` URL param (instant, only for
  // whoever clicked the link), and the resolution signed in the discussion and kept on
  // the server, for every member who opens the card.
  async function applyBridgeReturn() {
    if (!bridgeId) return;
    const fromUrl = readNegoBridgeReturn(bridgeId);
    if (fromUrl) return applyBridgeValues(fromUrl);
    const found = await fetchBridgeResolution('mission', bridgeId);
    if (found?.resolution?.values) applyBridgeValues(found.resolution.values);
  }

  onMount(() => {
    if (pendmFlow) {
      fetch('/api/shifts/status')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => (shiftsOn = !!d && d.mode !== 'off'))
        .catch(() => (shiftsOn = false));
      const seed = (pattern: any) => {
        if (isshift && !pattern) {
          shiftFailed = true;
          return;
        }
        shiftBefore = pattern ?? null;
        shiftPlan2 = {
          ...emptyShiftPlan(),
          enabled: !!isshift && !!pattern,
          pattern: pattern ? structuredClone(pattern) : { version: 1, days: [] }
        };
        shiftReady = true;
      };
      if (isshift && pendId && projectId) {
        loadPendmPlan(String(pendId), String(projectId)).then((p) => seed(p.pattern));
      } else {
        seed(null);
      }
    }
    applyBridgeReturn();
  });
</script>

<NegoStudio
  kicker={[projectName, $t(onSubmit ? 'nego.headMissionCandidate' : 'nego.head')].filter(Boolean).join(' · ')}
  title={name1 ?? ''}
  {deadline}
  {versions}
  fields={FIELDS}
  {draft}
  {projectId}
  {changes}
  note={$t(pendmFlow ? 'nego.v.noteRikma' : 'nego.v.noteOther')}
  sendLabel={$t(onSubmit ? 'nego.submitProposal' : 'nego.v.putOnTable')}
  needsChange={pendmFlow || !!negopendmissions?.length}
  {sending}
  onsend={send}
  onadopt={adopt}
  ontalk={bridgeId ? openBridge : null}
  {onDismiss}
>
  <NegoSection title={$t('nego.s.what')}>
    <Text text={table.name} bind:textb={name2} lebel={$t('common.name')} />
    <Rich text={table.descrip} bind:textb={descrip2} lebel={$t('common.description')} />
    {#if plainNotes}
      <Text kind="long" text={table.notes} bind:textb={notes2} lebel={$t('common.labels.specialNotes')} />
    {/if}
    {#if withActs}<ActsNego acts={table.acts} bind:actsb={acts2} lebel={$t('common.labels.tasks')} />{/if}
  </NegoSection>

  <NegoSection title={$t('nego.s.worth')}>
    <NumberField
      number={table.hours}
      bind:numberb={hours2}
      lebel={$t('nego.f.hours')}
      unit={$t(monthly2 === true ? 'nego.f.hoursMonth' : 'nego.f.hoursUnit')}
      bids={bidsOf(field('hours'), versions)}
      {projectId}
    />
    <NumberField
      number={riskOpen ? termOf(BASE, table) : table.perhour}
      bind:numberb={base2}
      lebel={riskOpen ? $t('mission.risk.base') : $t('nego.f.perhour')}
      money
      bids={bidsOf(riskOpen ? BASE : field('perhour'), versions)}
      {projectId}
    />
    {#if riskOpen}
      <NumberField
        number={riskNow}
        bind:numberb={riskTyped}
        lebel={$t('mission.risk.label')}
        money
        bids={bidsOf(field('risk'), versions)}
        {projectId}
      />
      <p class="aside"><strong>{$t('mission.risk.sum', { total: fmtMoney(perhour2, resolvedCur) })}</strong> {$t('mission.risk.hint')}</p>
    {/if}
    <button type="button" class="plain" onclick={() => (riskOpen = !riskOpen)}>
      {riskOpen ? $t('mission.risk.remove') : $t('mission.risk.add')}
    </button>
    {#if pendmFlow}
      <NumberField
        number={table.seats}
        bind:numberb={seats2}
        min={1}
        step={1}
        lebel={$t('nego.f.headcount')}
        bids={bidsOf(field('seats'), versions)}
        {projectId}
      />
    {/if}
    <NegoTotal label={$t('nego.f.total')} was={num(termOf(field('total')!, table))} now={worthNow * seatsNow} {projectId}>
      {#if seatsNow > 1}
        <p class="aside">
          {$t('mission.form.rikmaTotal', {
            count: seatsNow,
            value: fmtMoney(worthNow, resolvedCur),
            total: fmtMoney(worthNow * seatsNow, resolvedCur)
          })}
        </p>
      {/if}
    </NegoTotal>
    <!-- The part of the rikma these terms would be, live, for all the seats together (the
         hours are per person, PLAN_SHIFTS §2.5). A proposal is not in open_missions yet
         ⇒ "none"; a candidate's round on an open mission is counted there ⇒ "pipeline". -->
    {#if projectId}
      <EquityPreview
        {projectId}
        missionValue={worthNow * seatsNow}
        monthlyValue={monthly2 === true ? worthNow * seatsNow : null}
        alreadyCountedIn={pendmFlow ? 'none' : 'pipeline'}
        titleKey="equity.missionShareAtCreation"
      />
    {/if}
  </NegoSection>

  <NegoSection title={$t('nego.s.when')}>
    {#if pendmFlow}<FlagNego flag={table.monthly} bind:flagb={monthly2} lebel={$t('nego.f.monthly')} />{/if}
    <DateNego date={table.start} bind:dateb={start2} lebel={$t('common.startDate')} />
    <DateNego date={table.end} bind:dateb={end2} lebel={$t('common.finishDate')} />
    <LocationNego location={table.place} bind:locationb={place2} lebel={$t('common.labels.location')} />
    {#if pendmFlow && shiftsOn}
      <!-- The staffing hours, a term of the proposal (PLAN_SHIFTS §13.6). -->
      {#if isshift}
        <PendmStaffing {pendId} {projectId} howMeny={seatsNow} {isshift} compact showHours={shiftFailed} />
      {/if}
      {#if shiftReady}
        <p class="aside">{$t('shifts.pendm.negoEditHint')}</p>
        <ShiftPlanForm bind:value={shiftPlan2} onHeadcount={(n: number) => (seats2 = n)} />
      {:else if !shiftFailed}
        <p class="aside">{$t('shifts.pendm.negoLoading')}</p>
      {/if}
    {:else if pendmFlow && isshift}
      <PendmStaffing {pendId} {projectId} howMeny={seatsNow} {isshift} compact />
    {/if}
  </NegoSection>

  <NegoSection title={$t('nego.s.who')}>
    <NamesNego lebel={$t('nego.f.skills')} names={onTable.skills} bind:namesb={skillNames}>
      <SkillSelector bind:selectedSkills={skillNames as any} placeholder={$t('mission.addNewSkills')} autoCreate={true} {...PICKER} />
    </NamesNego>
    <NamesNego lebel={$t('nego.f.roles')} names={onTable.roles} bind:namesb={roleNames}>
      <RoleSelector bind:selectedRoles={roleNames as any} placeholder={$t('mission.addNewRoles')} autoCreate={true} {...PICKER} />
    </NamesNego>
    <NamesNego lebel={$t('nego.f.ways')} names={onTable.ways} bind:namesb={wayNames}>
      <WorkwaySelector bind:selectedWorkways={wayNames as any} placeholder={$t('mission.addNewww')} autoCreate={true} {...PICKER} />
    </NamesNego>
  </NegoSection>
</NegoStudio>

<style>
  .aside {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.5;
    color: var(--surface-muted, #6b6156);
  }
  .plain {
    align-self: flex-start;
    min-height: 36px;
    font-size: 0.95rem;
    font-weight: 500;
    color: var(--surface-accent, #b80069);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .plain:focus-visible {
    outline: 2px solid var(--surface-accent, #b80069);
    outline-offset: 2px;
    border-radius: 6px;
  }
</style>
