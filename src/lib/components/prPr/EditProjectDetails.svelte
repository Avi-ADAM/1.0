<script>
  import { isRtl, t } from '$lib/translations';
  import { page } from '$app/state';
  import { lang } from '$lib/stores/lang.js';
  import { findVocabRow, vocabLabel } from '$lib/translation/vocab.svelte';
  import { isHiddenRow } from '$lib/translation/vocabHidden';
  import { executeAction } from '$lib/client/actionClient.js';
  import { invalidateAll } from '$app/navigation';
  import MultiSelect from 'svelte-multiselect';
  import RichText from '$lib/celim/ui/richText.svelte';
  import { onMount, untrack } from 'svelte';
  import { mergeRemote, sameSet, sameText } from '$lib/realtime/editMerge';
  import Uplad from '$lib/components/userPr/uploadPic.svelte';
  import CurrencyPicker from '$lib/components/money/CurrencyPicker.svelte';
  import { DEFAULT_CURRENCY } from '$lib/money/currencies.js';
  import {
    DEFAULT_OPEN_YEARS,
    MAX_OPEN_YEARS,
    MIN_OPEN_YEARS,
    effectiveLicense,
    isDelayedLicense
  } from '$lib/codeLicense/codeLicense.js';
  import { openVotesByField, sameRichText } from '$lib/projectDetails/detailProposals';
  import { NAME_KIND_CHOICES, nameKindChoice } from '$lib/projectDetails/nameKind';
  import { voteHref } from '$lib/notices/links';
  import RikmaLinksEditor from '$lib/components/rikmaLinks/RikmaLinksEditor.svelte';



  // `links`: the ones the rikma named itself; null = could not be read, undefined = not asked for.
  let { projectBase, projectId, memberCount = 1, links = undefined, onSuccess, onCancel } = $props();

  // Form state initialized from projectBase
  let projectName = $state(projectBase?.projectName ?? '');
  let publicDescription = $state(projectBase?.publicDescription ?? '');
  let descripFor = $state(projectBase?.descripFor ?? '');
  let linkToWebsite = $state(projectBase?.linkToWebsite ?? '');
  let githublink = $state(projectBase?.githublink ?? '');
  let fblink = $state(projectBase?.fblink ?? '');
  let discordlink = $state(projectBase?.discordlink ?? '');
  let drivelink = $state(projectBase?.drivelink ?? '');
  let twiterlink = $state(projectBase?.twiterlink ?? '');
  let watsapplink = $state(projectBase?.watsapplink ?? '');
  let restime = $state(projectBase?.restime ?? 'feh');
  let nameKind = $state(nameKindChoice(projectBase?.nameKind));
  let codeLicense = $state(effectiveLicense(projectBase?.codeLicense));
  let codeLicenseOpenYears = $state(projectBase?.codeLicenseOpenYears ?? DEFAULT_OPEN_YEARS);
  let srcP = $state(projectBase?.profilePic?.data?.attributes?.url ?? '');
  let newPicId = $state(null);

  // Values selection
  let allVallues = $state([]);

  const localizedVallueName = (v) => vocabLabel(v, 'valueName', $lang);

  let selectedVallueNames = $state(
    (projectBase?.vallues?.data ?? []).map(localizedVallueName)
  );

  let loading = $state(false);
  let successMsg = $state('');
  let errorMsg = $state('');

  // The rikma's own books (PLAN_MULTI_CURRENCY D-C8). Saved on its own, not
  // with the rest of the form: the server refuses it once money exists, and
  // that refusal must not take the whole "save details" with it.
  let rikmaCurrency = $state(projectBase?.currencyCode || DEFAULT_CURRENCY);
  let currencyMsg = $state('');
  let currencyErr = $state('');
  let currencySaving = $state(false);

  async function saveCurrency(code) {
    currencyMsg = '';
    currencyErr = '';
    currencySaving = true;
    const res = await executeAction(
      'setRikmaCurrency',
      { projectId: String(projectId), currency: code },
      { showErrorToast: false }
    );
    currencySaving = false;
    if (res?.success) {
      currencyMsg = $t('money.rikma.saved');
      await invalidateAll();
    } else {
      currencyErr = res?.error?.message || $t('money.rikma.locked');
      rikmaCurrency = projectBase?.currencyCode || DEFAULT_CURRENCY;
    }
  }

  const isMultiUser = memberCount > 1;

  // ── One open vote per field. A field that already has an open vote is not
  // edited here: the form shows what is on the table and links to the vote.
  // "Propose another version" turns the field back on, and saving puts that
  // version on the SAME vote as a counter-proposal (counterDecision) — never a
  // second vote, which would mature after the first and overwrite it.
  /** @type {Record<string, import('$lib/projectDetails/detailProposals').FieldVote>} */
  let votes = $derived(openVotesByField(projectBase?.openDetailDecisions?.data));
  /** field → true while the member is writing a counter-proposal for it @type {Record<string, boolean>} */
  let countering = $state({});
  const COUNTERABLE_FIELDS = ['projectName', 'publicDescription', 'descripFor', 'linkToWebsite', 'fblink', 'restime', 'nameKind'];
  const RICH_FIELDS = ['publicDescription', 'descripFor'];
  /** The field has an open vote and the member is not countering it. @param {string} field */
  const locked = (field) => !!votes[field] && !countering[field];
  /** @param {string} field */
  const canCounter = (field) => COUNTERABLE_FIELDS.includes(field) && votes[field]?.proposed != null;

  /** @param {string} field */
  function voteDeadline(field) {
    const id = votes[field]?.decisionId;
    const d = (projectBase?.openDetailDecisions?.data ?? []).find((x) => String(x.id) === id);
    const date = d?.attributes?.timegrama?.data?.attributes?.date;
    if (!date) return '';
    return new Date(date).toLocaleString($lang, { dateStyle: 'medium', timeStyle: 'short' });
  }

  /** @param {string} field */
  function startCounter(field) {
    setField(field, votes[field].proposed);
    countering = { ...countering, [field]: true };
  }
  /** @param {string} field */
  function cancelCounter(field) {
    setField(field, fromBase(projectBase)[field]);
    const { [field]: _, ...rest } = countering;
    countering = rest;
  }

  /** The counter-proposals the form holds, each differing from the version on the table. */
  function pendingCounters() {
    const now = current();
    return Object.keys(countering)
      .filter((f) => countering[f] && votes[f])
      .map((f) => ({ field: f, vote: votes[f], value: now[f] }))
      .filter(({ field, vote, value }) =>
        RICH_FIELDS.includes(field)
          ? !sameRichText(value, vote.proposed)
          : String(value ?? '').trim() !== String(vote.proposed ?? '').trim()
      );
  }

  /** Fields the server found an open vote on (opened meanwhile by someone else). */
  let onOpenVote = $state([]);
  const KIND_FIELD = { name: 'projectName', pubdes: 'publicDescription', prides: 'descripFor', newWlink: 'linkToWebsite', newFlink: 'fblink', timtoM: 'restime', codeLicense: 'codeLicense', nameKind: 'nameKind', pic: 'pic', vallueadd: 'vallues', vallueles: 'vallues' };

  // ── Changed while you were editing (PLAN_REALTIME_MIGRATION, $lib/realtime/editMerge)
  // The rikma's details can change under the open form — another member's
  // edit, or a details decision that matured. The moach realtime adapter
  // re-reads `projectBase`; here it is merged into the form field by field:
  // what the member did not touch follows quietly, what both sides changed is
  // put to the member to choose.
  const MERGE_FIELDS = [
    { key: 'projectName' },
    { key: 'nameKind' },
    { key: 'publicDescription', eq: sameText },
    { key: 'descripFor', eq: sameText },
    { key: 'linkToWebsite' },
    { key: 'githublink' },
    { key: 'fblink' },
    { key: 'discordlink' },
    { key: 'drivelink' },
    { key: 'twiterlink' },
    { key: 'watsapplink' },
    { key: 'restime' },
    { key: 'codeLicense' },
    { key: 'codeLicenseOpenYears' },
    { key: 'vallues', eq: sameSet },
    { key: 'pic' }
  ];
  const FIELD_LABEL = {
    projectName: 'project.editDetails.name',
    nameKind: 'project.editDetails.nameKind',
    publicDescription: 'project.editDetails.pubDesc',
    descripFor: 'project.editDetails.privDesc',
    linkToWebsite: 'project.editDetails.website',
    githublink: 'project.editDetails.github',
    fblink: 'project.editDetails.facebook',
    discordlink: 'project.editDetails.discord',
    drivelink: 'project.editDetails.drive',
    twiterlink: 'project.editDetails.twitter',
    watsapplink: 'project.editDetails.whatsapp',
    restime: 'project.editDetails.restime',
    codeLicense: 'project.editDetails.codeLicense',
    codeLicenseOpenYears: 'project.editDetails.codeLicenseYears',
    vallues: 'project.editDetails.values',
    pic: 'project.editDetails.uploadPic'
  };
  const RESTIME_LABEL = {
    feh: 'project.editDetails.restime48',
    sth: 'project.editDetails.restime72',
    nsh: 'project.editDetails.restime96',
    sevend: 'project.editDetails.restimeWeek'
  };
  const fieldLabels = (keys) => keys.map((k) => $t(FIELD_LABEL[k])).join(', ');

  /** The rikma's details, shaped like the form. */
  function fromBase(pb) {
    return {
      projectName: pb?.projectName ?? '',
      nameKind: nameKindChoice(pb?.nameKind),
      publicDescription: pb?.publicDescription ?? '',
      descripFor: pb?.descripFor ?? '',
      linkToWebsite: pb?.linkToWebsite ?? '',
      githublink: pb?.githublink ?? '',
      fblink: pb?.fblink ?? '',
      discordlink: pb?.discordlink ?? '',
      drivelink: pb?.drivelink ?? '',
      twiterlink: pb?.twiterlink ?? '',
      watsapplink: pb?.watsapplink ?? '',
      restime: pb?.restime ?? 'feh',
      codeLicense: effectiveLicense(pb?.codeLicense),
      codeLicenseOpenYears: pb?.codeLicenseOpenYears ?? DEFAULT_OPEN_YEARS,
      vallues: (pb?.vallues?.data ?? []).map(localizedVallueName),
      pic: pb?.profilePic?.data?.attributes?.url ?? ''
    };
  }

  /** What the form holds now. */
  function current() {
    return {
      projectName, nameKind, publicDescription, descripFor, linkToWebsite, githublink, fblink,
      discordlink, drivelink, twiterlink, watsapplink, restime, codeLicense,
      codeLicenseOpenYears, vallues: selectedVallueNames, pic: srcP
    };
  }

  function setField(key, value) {
    switch (key) {
      case 'projectName': projectName = value ?? ''; break;
      case 'nameKind': nameKind = nameKindChoice(value); break;
      case 'publicDescription': publicDescription = value ?? ''; break;
      case 'descripFor': descripFor = value ?? ''; break;
      case 'linkToWebsite': linkToWebsite = value ?? ''; break;
      case 'githublink': githublink = value ?? ''; break;
      case 'fblink': fblink = value ?? ''; break;
      case 'discordlink': discordlink = value ?? ''; break;
      case 'drivelink': drivelink = value ?? ''; break;
      case 'twiterlink': twiterlink = value ?? ''; break;
      case 'watsapplink': watsapplink = value ?? ''; break;
      case 'restime': restime = value ?? 'feh'; break;
      case 'codeLicense': codeLicense = value; break;
      case 'codeLicenseOpenYears': codeLicenseOpenYears = value ?? DEFAULT_OPEN_YEARS; break;
      case 'vallues': selectedVallueNames = value ?? []; break;
      case 'pic': srcP = value ?? ''; newPicId = null; break;
    }
  }

  // The version the form is editing against. Plain, not reactive: it moves
  // only when a newer version has been merged in.
  let baseline = untrack(() => fromBase(projectBase));
  let conflicts = $state([]);
  let quietlyUpdated = $state([]);

  // An effect, not a $derived: the fields are the member's to edit, and the
  // merge needs history (`baseline`) — it writes a newer version *into* local
  // state only where the member had not touched it.
  $effect(() => {
    // Only a new version of the rikma re-runs this: the names of its values are
    // also read here, and those changing language is nobody's edit.
    void projectBase;
    const theirs = untrack(() => fromBase(projectBase));
    untrack(() => {
      const r = mergeRemote(baseline, current(), theirs, MERGE_FIELDS);
      baseline = theirs;
      const applied = Object.keys(r.apply);
      for (const k of applied) setField(k, r.apply[k]);
      if (applied.length) quietlyUpdated = applied;
      if (r.conflicts.length) {
        const fresh = new Set(r.conflicts.map((c) => c.key));
        conflicts = [...conflicts.filter((c) => !fresh.has(c.key)), ...r.conflicts];
      }
    });
  });

  function takeTheirs() {
    for (const c of conflicts) setField(c.key, c.theirs);
    conflicts = [];
  }
  function keepMine() {
    conflicts = [];
  }

  /** @type {'rtl' | 'ltr'} */
  let dir = $derived($isRtl ? 'rtl' : 'ltr');

  onMount(async () => {
    try {
      const res = await fetch(`/api/vocab/list?kind=vallues&lang=${$lang}`).then((r) => r.json());
      allVallues = res?.data ?? [];
    } catch (e) {
      console.error('Failed to load vallues', e);
    }
  });

  // Original IDs from projectBase, used as fallback if allVallues hasn't loaded yet
  const originalVallueIds = (projectBase?.vallues?.data ?? []).map((v) => v.id);

  function resolveVallueIds(names) {
    if (allVallues.length === 0) {
      // allVallues not loaded yet — keep original to avoid wiping the relation
      return originalVallueIds;
    }
    // The rikma's own rows first, so a value it already has stays the same row.
    const rows = [...(projectBase?.vallues?.data ?? []), ...allVallues];
    return names.map((name) => findVocabRow(rows, 'valueName', name, $lang)?.id).filter(Boolean);
  }

  async function handleUpload(event) {
    const files = event.files;
    loading = true;
    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: files
      });
      if (!response.ok) throw new Error('Upload failed');
      const data = await response.json();
      if (data?.[0]?.id) {
        newPicId = String(data[0].id);
        srcP = data[0].url;
      }
    } catch (e) {
      console.error('Upload failed', e);
      errorMsg = $t('project.editDetails.errorMsg');
    } finally {
      loading = false;
    }
  }

  async function handleSubmit() {
    if (!locked('projectName') && !countering.projectName && !projectName.trim()) return;
    loading = true;
    successMsg = '';
    errorMsg = '';
    onOpenVote = [];

    // A field with an open vote is left out of the edit (undefined = untouched):
    // it is either on the table already, or a counter-proposal sent below.
    const off = (field, value) => (votes[field] ? undefined : value);
    const counters = pendingCounters();

    const result = await executeAction('updateProjectDetails', {
      projectId,
      projectName: off('projectName', projectName.trim()),
      nameKind: off('nameKind', nameKind),
      publicDescription: off('publicDescription', publicDescription),
      descripFor: off('descripFor', descripFor),
      linkToWebsite: off('linkToWebsite', linkToWebsite),
      githublink,
      fblink: off('fblink', fblink),
      discordlink,
      drivelink,
      twiterlink,
      watsapplink,
      restime: off('restime', restime),
      codeLicense: off('codeLicense', codeLicense),
      codeLicenseOpenYears: votes.codeLicense ? undefined : Number(codeLicenseOpenYears),
      vallueIds: votes.vallues ? originalVallueIds : resolveVallueIds(selectedVallueNames),
      newPicId: votes.pic ? null : newPicId
    });

    if (!result.success) {
      loading = false;
      errorMsg = result.error?.message || $t('project.editDetails.errorMsg');
      return;
    }

    let countered = 0;
    for (const c of counters) {
      const terms = c.field === 'restime' ? { restime: c.value } : c.field === 'nameKind' ? { nameKind: c.value } : { text: String(c.value ?? '') };
      const res = await executeAction('counterDecision', { projectId: String(projectId), decisionId: c.vote.decisionId, terms });
      if (res?.success) countered++;
      else errorMsg = res?.error?.message || $t('project.editDetails.errorMsg');
    }
    loading = false;
    if (errorMsg) return;

    // Opened by someone else between loading the form and saving: say so, stay.
    onOpenVote = (result.data?.onOpenVote ?? []).map((v) => ({ ...v, field: KIND_FIELD[v.kind] }));
    if (onOpenVote.length) {
      await invalidateAll();
      return;
    }

    const count = result.data?.decisionsCreated ?? 0;
    if (countered > 0) {
      successMsg = $t('project.editDetails.counterSent');
      await invalidateAll();
    } else if (isMultiUser && count === 0 && !result.data?.projectName) {
      successMsg = $t('project.editDetails.successNoChange');
    } else if (isMultiUser) {
      successMsg = $t('project.editDetails.successMulti');
      // The new votes lock their fields the next time the form opens.
      await invalidateAll();
    } else {
      successMsg = $t('project.editDetails.successSingle');
      await invalidateAll();
    }
    onSuccess?.();
  }
</script>

{#snippet openVote(field)}
  {#if votes[field]}
    <div class="rounded-lg border border-amber-300 bg-amber-50 text-amber-900 p-3 text-sm space-y-2" role="status">
      {#if countering[field]}
        <p>{$t('project.editDetails.counterNote')}</p>
        <div class="flex flex-wrap gap-2">
          <a class="font-semibold underline" href={voteHref(projectId, 'decision', votes[field].decisionId)}>{$t('project.editDetails.openVoteLink')}</a>
          <button type="button" class="underline" onclick={() => cancelCounter(field)}>{$t('project.editDetails.counterCancel')}</button>
        </div>
      {:else}
        <p class="font-bold">{$t('project.editDetails.openVoteTitle')}</p>
        {#if votes[field].proposed != null}
          <div>
            <span class="block text-amber-800">{$t('project.editDetails.openVoteProposed')}</span>
            {#if RICH_FIELDS.includes(field)}
              {#key votes[field].proposed}
                <div class="bg-white/70 rounded p-2 max-h-48 overflow-auto"><RichText outpot={votes[field].proposed} editable={false} sml={true} /></div>
              {/key}
            {:else if field === 'restime'}
              <span class="font-semibold">{$t(RESTIME_LABEL[votes[field].proposed] ?? 'project.editDetails.restime')}</span>
            {:else if field === 'nameKind'}
              <span class="font-semibold">{$t(`lev.decisionCounter.nameKind.${nameKindChoice(votes[field].proposed)}`)}</span>
            {:else}
              <span class="font-semibold" dir="auto">{votes[field].proposed || '-'}</span>
            {/if}
          </div>
        {/if}
        {#if voteDeadline(field)}
          <p class="text-amber-800">{$t('project.editDetails.openVoteDeadline', { date: voteDeadline(field) })}</p>
        {/if}
        <div class="flex flex-wrap gap-2">
          <a class="px-3 py-1 rounded-lg bg-amber-700 text-white font-semibold" href={voteHref(projectId, 'decision', votes[field].decisionId)}>{$t('project.editDetails.openVoteLink')}</a>
          {#if canCounter(field)}
            <button type="button" class="px-3 py-1 rounded-lg border border-amber-500" onclick={() => startCounter(field)}>{$t('project.editDetails.openVoteCounter')}</button>
          {/if}
        </div>
      {/if}
    </div>
  {/if}
{/snippet}

<div {dir} class="edit-project-details space-y-5 p-4 bg-surface text-surfaceInk rounded-xl shadow-md">
  <h2 class="text-xl font-bold text-surfaceInk">{$t('project.editDetails.title')}</h2>

  {#if isMultiUser}
    <div class="bg-amber-50 border border-amber-300 text-amber-800 rounded-lg p-3 text-sm">
      {$t('project.editDetails.multiUserNote')}
    </div>
  {/if}

  {#if conflicts.length}
    <div class="bg-rose-50 border border-rose-300 text-rose-900 rounded-lg p-3 text-sm space-y-2" role="alert">
      <p class="font-bold">{$t('project.editDetails.changedTitle')}</p>
      <p>{$t('project.editDetails.changedBody')} {fieldLabels(conflicts.map((c) => c.key))}</p>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="px-3 py-1 rounded-lg bg-rose-700 text-white font-semibold" onclick={takeTheirs}>
          {$t('project.editDetails.takeTheirs')}
        </button>
        <button type="button" class="px-3 py-1 rounded-lg border border-rose-400 text-rose-900" onclick={keepMine}>
          {$t('project.editDetails.keepMine')}
        </button>
      </div>
    </div>
  {:else if quietlyUpdated.length}
    <div class="flex items-start justify-between gap-2 bg-sky-50 border border-sky-300 text-sky-900 rounded-lg p-3 text-sm" role="status">
      <span>{$t('project.editDetails.updatedQuietly', { fields: fieldLabels(quietlyUpdated) })}</span>
      <button type="button" class="font-bold leading-none" aria-label={$t('project.editDetails.cancel')} onclick={() => (quietlyUpdated = [])}>×</button>
    </div>
  {/if}

  <!-- Profile Pic -->
  <div class="field-group">
    <label class="field-label">{$t('project.editDetails.uploadPic')}</label>
    <div class="flex justify-center bg-surface2 rounded-lg p-4 border-2 border-dashed border-surfaceLine">
      {#if !locked('pic')}<Uplad onMessage={handleUpload} current={srcP} noHeader={true} />{/if}
    </div>
    {@render openVote('pic')}
  </div>

  <!-- The currency the rikma keeps its books in (PLAN_MULTI_CURRENCY). Every
       member still reads amounts in their own; this is only the unit the
       rikma counts in, and it can be set while no money has been recorded. -->
  <div class="field-group">
    <label class="field-label" for="epd-currency">{$t('money.rikma.title')}</label>
    <CurrencyPicker
      id="epd-currency"
      bind:value={rikmaCurrency}
      disabled={currencySaving}
      onchange={saveCurrency}
    />
    <small class="text-surfaceMuted">{$t('money.rikma.desc')}</small>
    {#if currencyMsg}<small class="text-green-600 block" role="status">{currencyMsg}</small>{/if}
    {#if currencyErr}<small class="text-red-600 block" role="alert">{currencyErr}</small>{/if}
  </div>

  <!-- Name -->
  <div class="field-group">
    <label class="field-label" for="epd-name">{$t('project.editDetails.name')}</label>
    {@render openVote('projectName')}
    {#if !locked('projectName')}
      <input id="epd-name" class="field-input" type="text" bind:value={projectName} required />
    {/if}
  </div>

  <!-- Is the name a brand or a description (PLAN_UGC_TRANSLATION §21) -->
  <div class="field-group">
    <label class="field-label" for="epd-namekind">{$t('project.editDetails.nameKind')}</label>
    {@render openVote('nameKind')}
    <select id="epd-namekind" class="field-select" bind:value={nameKind} disabled={locked('nameKind')}>
      {#each NAME_KIND_CHOICES as choice (choice)}
        <option value={choice}>{$t(`lev.decisionCounter.nameKind.${choice}`)}</option>
      {/each}
    </select>
    <small class="text-surfaceMuted">{$t('project.editDetails.nameKindNote')}</small>
  </div>

  <!-- Public description -->
  <div class="field-group">
    <label class="field-label" for="epd-pubdesc">{$t('project.editDetails.pubDesc')}</label>
    {@render openVote('publicDescription')}
    {#if !locked('publicDescription')}
      <RichText bind:outpot={publicDescription} sml={true} />
    {/if}
  </div>

  <!-- Private description -->
  <div class="field-group">
    <label class="field-label" for="epd-privdesc">{$t('project.editDetails.privDesc')}</label>
    {@render openVote('descripFor')}
    {#if !locked('descripFor')}
      <RichText bind:outpot={descripFor} sml={true} />
    {/if}
  </div>

  <!-- Website -->
  <div class="field-group">
    <label class="field-label" for="epd-website">{$t('project.editDetails.website')}</label>
    {@render openVote('linkToWebsite')}
    {#if !locked('linkToWebsite')}
      <input id="epd-website" class="field-input" type="url" bind:value={linkToWebsite} />
    {/if}
  </div>

  <!-- GitHub -->
  <div class="field-group">
    <label class="field-label" for="epd-github">{$t('project.editDetails.github')}</label>
    <input id="epd-github" class="field-input" type="url" bind:value={githublink} />
  </div>

  <!-- Code license (PLAN_CODE_RIKMA §2.2) -->
  <div class="field-group">
    <label class="field-label" for="epd-license">{$t('project.editDetails.codeLicense')}</label>
    {@render openVote('codeLicense')}
    <select id="epd-license" class="field-select" bind:value={codeLicense} disabled={locked('codeLicense')}>
      <option value="none">{$t('project.editDetails.codeLicenseNone')}</option>
      <option value="mit">{$t('project.editDetails.codeLicenseMit')}</option>
      <option value="apache">{$t('project.editDetails.codeLicenseApache')}</option>
      <option value="rikma">{$t('project.editDetails.codeLicenseRikma')}</option>
      <option value="rikmaDelayed">{$t('project.editDetails.codeLicenseRikmaDelayed')}</option>
      <option value="rikmaShared">{$t('project.editDetails.codeLicenseRikmaShared')}</option>
      <option value="rikmaSharedDelayed">{$t('project.editDetails.codeLicenseRikmaSharedDelayed')}</option>
    </select>
    {#if isDelayedLicense(codeLicense)}
      <label class="field-label" for="epd-license-years">{$t('project.editDetails.codeLicenseYears')}</label>
      <input
        id="epd-license-years"
        class="field-input"
        type="number"
        min={MIN_OPEN_YEARS}
        max={MAX_OPEN_YEARS}
        bind:value={codeLicenseOpenYears}
      />
    {/if}
    <small class="text-surfaceMuted">{$t('project.editDetails.codeLicenseNote')}</small>
  </div>

  <!-- Facebook -->
  <div class="field-group">
    <label class="field-label" for="epd-facebook">{$t('project.editDetails.facebook')}</label>
    {@render openVote('fblink')}
    {#if !locked('fblink')}
      <input id="epd-facebook" class="field-input" type="url" bind:value={fblink} />
    {/if}
  </div>

  <!-- Discord -->
  <div class="field-group">
    <label class="field-label" for="epd-discord">{$t('project.editDetails.discord')}</label>
    <input id="epd-discord" class="field-input" type="url" bind:value={discordlink} />
  </div>

  <!-- Drive -->
  <div class="field-group">
    <label class="field-label" for="epd-drive">{$t('project.editDetails.drive')}</label>
    <input id="epd-drive" class="field-input" type="url" bind:value={drivelink} />
  </div>

  <!-- Twitter -->
  <div class="field-group">
    <label class="field-label" for="epd-twitter">{$t('project.editDetails.twitter')}</label>
    <input id="epd-twitter" class="field-input" type="url" bind:value={twiterlink} />
  </div>

  <!-- WhatsApp -->
  <div class="field-group">
    <label class="field-label" for="epd-whatsapp">{$t('project.editDetails.whatsapp')}</label>
    <input id="epd-whatsapp" class="field-input" type="url" bind:value={watsapplink} />
  </div>

  <!-- The rikma's own links: saved by themselves, not with this form. -->
  {#if links !== undefined}
    <RikmaLinksEditor {projectId} {links} />
  {/if}

  <!-- Response time -->
  <div class="field-group">
    <label class="field-label" for="epd-restime">{$t('project.editDetails.restime')}</label>
    {@render openVote('restime')}
    <select id="epd-restime" class="field-select" bind:value={restime} disabled={locked('restime')}>
      <option value="feh">{$t('project.editDetails.restime48')}</option>
      <option value="sth">{$t('project.editDetails.restime72')}</option>
      <option value="nsh">{$t('project.editDetails.restime96')}</option>
      <option value="sevend">{$t('project.editDetails.restimeWeek')}</option>
    </select>
    <small class="text-surfaceMuted">{$t('project.editDetails.restimeNote')}</small>
  </div>

  <!-- Values -->
  {#if allVallues.length > 0}
    <div class="field-group">
      <label class="field-label">{$t('project.editDetails.values')}</label>
      {@render openVote('vallues')}
      <MultiSelect
        disabled={locked('vallues')}
        bind:selected={selectedVallueNames}
        options={allVallues.filter((v) => !isHiddenRow(v, 'valueName')).map((v) => v.attributes.valueName)}
        placeholder={$t('project.editDetails.addValue')}
        --sms-li-selected-bg="var(--barbi-pink)"
        outerDivClass="!bg-surface2 !text-surfaceInk !border-surfaceLine"
        inputClass="!bg-transparent !text-surfaceInk"
        liSelectedClass="!bg-barbi !text-white"
      />
    </div>
  {/if}

  <!-- Messages -->
  {#if onOpenVote.length}
    <div class="bg-amber-50 border border-amber-300 text-amber-900 rounded-lg p-3 text-sm space-y-1" role="alert">
      <p>{$t('project.editDetails.onOpenVote')}</p>
      <ul class="list-disc ps-5">
        {#each onOpenVote as v (v.decisionId)}
          <li><a class="underline font-semibold" href={voteHref(projectId, 'decision', v.decisionId)}>{v.field ? $t(FIELD_LABEL[v.field]) : v.kind}</a></li>
        {/each}
      </ul>
    </div>
  {/if}
  {#if successMsg}
    <div class="text-green-700 bg-green-50 border border-green-300 rounded-lg p-3 text-sm">
      {successMsg}
    </div>
  {/if}
  {#if errorMsg}
    <div class="text-red-700 bg-red-50 border border-red-300 rounded-lg p-3 text-sm">
      {errorMsg}
    </div>
  {/if}

  <!-- Actions -->
  <div class="flex gap-3 justify-end flex-wrap">
    <button
      class="btn-secondary"
      onclick={onCancel}
      disabled={loading}
    >
      {$t('project.editDetails.cancel')}
    </button>
    <button
      class="btn-primary"
      onclick={handleSubmit}
      disabled={loading || (!locked('projectName') && !projectName.trim())}
    >
      {loading ? $t('project.editDetails.saving') : $t('project.editDetails.save')}
    </button>
  </div>
</div>

<style>
  .field-group {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .field-label {
    font-size: 13px;
    color: var(--surface-ink);
    font-weight: 500;
  }
  .field-input,
  .field-select {
    background: transparent;
    border: none;
    border-bottom: 1px solid var(--surface-muted);
    padding: 8px 0;
    font-size: 14px;
    color: var(--surface-ink);
    outline: none;
    width: 100%;
  }
  .field-select option {
    background: var(--surface);
    color: var(--surface-ink);
  }
  .field-input:focus,
  .field-select:focus {
    border-bottom-color: #2196f3;
  }
  .btn-primary {
    background: linear-gradient(135deg, var(--barbi-pink), var(--mpink));
    color: var(--gold);
    font-weight: bold;
    padding: 10px 24px;
    border-radius: 9999px;
    transition: opacity 0.2s;
  }
  .btn-primary:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .btn-secondary {
    border: 1px solid var(--surface-muted);
    color: var(--surface-ink);
    padding: 10px 24px;
    border-radius: 9999px;
    transition: background 0.2s;
  }
  .btn-secondary:hover {
    background: var(--surface-2);
  }
</style>
