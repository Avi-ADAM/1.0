<script lang="ts">
  /**
   * Another version of a change to the rikma: what exists instead of a "no"
   * (docs/inprogress/PLAN_NEGOTIATION_EVERYWHERE.md N2).
   *
   * The member puts another version of the name / description / link / restime /
   * code license / how its name is translated / values / logo / address / playbook on the table, or "keep it as
   * it is today", which is a version too. Either way the rikma's clock starts over
   * and the member's own yes is on the new version. A look is answered with "keep"
   * only: another look is designed in the look editor (N3).
   */
  import { untrack } from 'svelte';
  import { fly } from 'svelte/transition';
  import { DialogOverlay, DialogContent } from 'svelte-accessible-dialog';
  import { toast } from 'svelte-sonner';
  import { locale, t } from '$lib/translations';
  import { vocabName } from '$lib/translation/vocab.svelte';
  import { executeAction } from '$lib/client/actionClient';
  import { describeChange } from '$lib/plugins/toolset';
  import type { Toolset } from '$lib/plugins/types';
  import type { Question, Values } from '$lib/decision/question';
  import type { RoundVote } from '$lib/decision/rounds';
  import { decisionFields, decisionVersions, type DecisionRounds } from '$lib/nego/claims';
  import { changesBetween, type Terms } from '$lib/nego/versions';
  import { DEFAULT_OPEN_YEARS, MAX_OPEN_YEARS, MIN_OPEN_YEARS, isDelayedLicense } from '$lib/codeLicense/codeLicense.js';
  import { NAME_KIND_CHOICES } from '$lib/projectDetails/nameKind';
  import NegoField from '$lib/components/nego/NegoField.svelte';
  import NegoSection from '$lib/components/nego/NegoSection.svelte';
  import NegoStudio from '$lib/components/nego/NegoStudio.svelte';
  import { decisionWords } from '$lib/components/nego/decisionWords';
  import NumberField from '$lib/components/conf/number.svelte';
  import PickNego from '$lib/components/conf/pickNego.svelte';
  import Rich from '$lib/components/conf/rich.svelte';
  import Text from '$lib/components/conf/text.svelte';
  import QuestionFields from './QuestionFields.svelte';

  type Props = {
    kind: string;
    rounds: DecisionRounds;
    /** The decision's votes, every round of them. */
    votes?: RoundVote[] | null;
    toolset?: Toolset | null;
    question?: Question | null;
    decisionId: string | number;
    projectId: string | number;
    projectName?: string;
    title?: string;
    deadline?: string | null;
    onClose: () => void;
    onDone: (data: any) => void;
  };
  let {
    kind,
    rounds,
    votes = [],
    toolset = null,
    question = null,
    decisionId,
    projectId,
    projectName = '',
    title = '',
    deadline = null,
    onClose,
    onDone
  }: Props = $props();

  const RESTIMES = ['feh', 'sth', 'nsh', 'sevend'];
  const LICENSES = ['none', 'mit', 'apache', 'rikma', 'rikmaDelayed', 'rikmaShared', 'rikmaSharedDelayed'];

  const uid = $props.id();
  const shape = $derived(rounds.shape);
  const words = $derived(decisionWords($t, $locale, { toolset, question }));
  const fields = $derived(decisionFields(rounds, words));
  const versions = $derived(decisionVersions(fields, rounds, votes));
  const table = $derived<Terms>(rounds.terms ?? {});

  // "Leave it" carries no values, so whoever answers it starts from the last version that had some.
  const answered = $derived<Values>(
    [rounds.terms, ...[...rounds.history].reverse().map((r) => r.terms)].map((v: any) => v?.answer).find((a) => a?.go)?.values ?? {}
  );
  /** The form starts from the version on the table: a counter edits it. */
  function formOf(terms: Terms): Terms {
    if (shape === 'question') return { answer: { go: true, values: { ...(terms.answer?.go ? terms.answer.values : answered) } } };
    if (shape === 'license') return { license: terms.license ?? 'none', openYears: terms.openYears ?? null };
    return structuredClone($state.snapshot(terms));
  }
  let draft = $state<Terms>(untrack(() => formOf(table)));
  let years = $state<number>(untrack(() => table.openYears ?? DEFAULT_OPEN_YEARS));
  let why = $state('');
  let picUrl = $state('');
  let uploading = $state(false);
  let sending = $state(false);

  /** What is sent, and what the thread shows of it. */
  const terms = $derived<Terms>(
    shape === 'license' ? { license: draft.license, openYears: isDelayedLicense(draft.license) ? years : null } : draft
  );
  const changes = $derived(changesBetween(fields, table, terms).length);

  // The steps any version had: one that was dropped can be brought back.
  const steps = $derived<any[]>([
    ...new Map(
      [...rounds.history.map((r) => r.terms as any), rounds.terms].flatMap((v) => v?.changes ?? []).map((c: any) => [c.key, c])
    ).values()
  ]);
  const proposedIds = $derived<string[]>([
    ...new Set([...rounds.history.map((r) => r.terms as any), rounds.terms].flatMap((v) => v?.ids ?? []).map(String))
  ]);

  /** Already on the table: "keep it as it is" is then answered with a yes. */
  const left = $derived(table.answer?.go === false);
  /** A look has no form here, and a plain yes-or-no question has no parameter to change. */
  const mayPropose = $derived(shape === 'question' ? left || !!question?.fields.length : shape !== 'look');

  function adopt(v: Terms) {
    draft = formOf(v);
    years = v.openYears ?? years;
    picUrl = '';
  }

  async function uploadPic(e: Event & { currentTarget: HTMLInputElement }) {
    const file = e.currentTarget.files?.[0];
    if (!file || uploading) return;
    uploading = true;
    try {
      const body = new FormData();
      body.append('files', file);
      const res = await fetch('/api/upload', { method: 'POST', body });
      if (!res.ok) throw new Error(`upload ${res.status}`);
      const data = await res.json();
      if (!data?.[0]?.id) throw new Error('no file id');
      draft.picId = String(data[0].id);
      picUrl = data[0].url ?? '';
      toast.success($t('lev.decisionCounter.picUploaded'));
    } catch {
      toast.error($t('lev.decisionCounter.picUploadFailed'));
    } finally {
      uploading = false;
    }
  }

  async function send(keep: boolean) {
    if (sending || uploading) return;
    sending = true;
    try {
      const res = await executeAction('counterDecision', {
        projectId: String(projectId),
        decisionId: String(decisionId),
        ...(keep ? { keep: true } : { terms: $state.snapshot(terms) }),
        ...(why.trim() ? { why: why.trim() } : {})
      });
      if (!res?.success) {
        toast.error(res?.error?.message || $t('lev.decisionCounter.failed'));
        return;
      }
      if (res.data?.unchanged) {
        toast.info($t('lev.decisionCounter.sameVersion'));
        return;
      }
      toast.success(keep ? $t('lev.decisionCounter.sentKeep') : $t('lev.decisionCounter.sent'));
      onDone?.(res.data);
    } catch {
      toast.error($t('lev.decisionCounter.failed'));
    } finally {
      sending = false;
    }
  }
</script>

<DialogOverlay isOpen onDismiss={onClose} class="overlay">
  <div transition:fly={{ y: 40, opacity: 0, duration: 250 }}>
    <DialogContent class="nego-studio surface-dialog" aria-label={$t('lev.decisionCounter.title')}>
      <NegoStudio
        kicker={[projectName, $t('lev.decisionCounter.title')].filter(Boolean).join(' · ')}
        {title}
        {deadline}
        {versions}
        {fields}
        draft={terms}
        {projectId}
        {changes}
        note={$t('nego.v.noteRikma')}
        sendLabel={$t(shape === 'question' && !question?.fields.length ? 'lev.question.go' : 'nego.v.putOnTable')}
        needsChange
        sending={sending || uploading}
        onsend={mayPropose ? () => send(false) : null}
        other={left ? null : { label: $t('lev.decisionCounter.keep'), onclick: () => send(true) }}
        onadopt={adopt}
        onDismiss={onClose}
      >
        <p class="intro">{$t(shape === 'question' ? 'lev.question.counterIntro' : 'lev.decisionCounter.intro')}</p>

        {#if mayPropose && !(shape === 'question' && !question?.fields.length)}
          <NegoSection title={$t('nego.v.yours')}>
            {#if shape === 'text'}
              <Text text={table.text} bind:textb={draft.text} lebel={$t('lev.hachlata.proposed')} />
            {:else if shape === 'url' || shape === 'slug'}
              <Text kind="link" text={table.text} bind:textb={draft.text} lebel={$t('lev.hachlata.proposed')} />
              {#if shape === 'slug'}<p class="aside">{$t('lev.decisionCounter.addressHint')}</p>{/if}
            {:else if shape === 'plainLong'}
              <Text kind="long" rows={12} text={table.text} bind:textb={draft.text} lebel={$t('lev.hachlata.proposed')} />
            {:else if shape === 'longText'}
              <Rich text={table.text} bind:textb={draft.text} lebel={$t('common.description')} />
            {:else if shape === 'restime'}
              <PickNego
                lebel={$t('lev.hachlata.proposed')}
                options={RESTIMES.map((value) => ({ value, label: $t(`lev.decisionCounter.restime.${value}`) }))}
                table={table.restime ? [table.restime] : []}
                bind:picked={() => (draft.restime ? [draft.restime] : []), (v) => (draft.restime = v[0] ?? null)}
              />
            {:else if shape === 'license'}
              <PickNego
                lebel={$t('lev.hachlata.proposed')}
                options={LICENSES.map((value) => ({ value, label: $t(`lev.decisionCounter.license.${value}`) }))}
                table={[table.license ?? 'none']}
                bind:picked={() => [draft.license], (v) => (draft.license = v[0] ?? 'none')}
              />
              {#if isDelayedLicense(draft.license)}
                <NumberField
                  number={table.openYears ?? DEFAULT_OPEN_YEARS}
                  bind:numberb={() => years, (v) => (years = Math.min(MAX_OPEN_YEARS, Number(v)))}
                  min={MIN_OPEN_YEARS}
                  step={1}
                  lebel={$t('lev.decisionCounter.openAfter')}
                />
              {/if}
            {:else if shape === 'nameKind'}
              <PickNego
                lebel={$t('lev.hachlata.proposed')}
                options={NAME_KIND_CHOICES.map((value) => ({ value, label: $t(`lev.decisionCounter.nameKind.${value}`) }))}
                table={[table.nameKind ?? 'auto']}
                bind:picked={() => [draft.nameKind ?? 'auto'], (v) => (draft.nameKind = v[0] ?? 'auto')}
              />
            {:else if shape === 'ids'}
              <PickNego
                many
                lebel={$t(kind === 'vallueles' ? 'lev.decisionCounter.idsRemove' : 'lev.decisionCounter.idsAdd')}
                options={proposedIds.map((value) => ({ value, label: vocabName(rounds.valueNames?.[value] ?? `#${value}`, $locale) }))}
                table={(table.ids ?? []).map(String)}
                bind:picked={() => (draft.ids ?? []).map(String), (v) => (draft.ids = v)}
              />
            {:else if shape === 'plugins'}
              <PickNego
                many
                lebel={$t('moach.tools.counterPick')}
                options={steps.map((c) => ({ value: c.key, label: describeChange($t, c, toolset) }))}
                table={(table.changes ?? []).map((c: any) => c.key)}
                bind:picked={
                  () => (draft.changes ?? []).map((c: any) => c.key),
                  (keys) => (draft.changes = steps.filter((c) => keys.includes(c.key)))
                }
              />
            {:else if shape === 'question' && question}
              <QuestionFields fields={question.fields} table={table.answer?.values ?? {}} bind:values={draft.answer.values} />
            {:else if shape === 'pic'}
              <NegoField
                label={$t('lev.decisionCounter.picUpload')}
                inputId={`${uid}-pic`}
                changed={draft.picId !== table.picId}
                onundo={() => adopt(table)}
              >
                {#if picUrl}<img src={picUrl} alt="" />{/if}
                <input id={`${uid}-pic`} type="file" accept="image/png,image/jpeg,image/webp" onchange={uploadPic} disabled={uploading} />
                {#if uploading}<p class="aside">{$t('lev.decisionCounter.picUploading')}</p>{/if}
              </NegoField>
            {/if}
          </NegoSection>
        {:else if shape === 'look'}
          <p class="intro">{$t('lev.decisionCounter.lookOnlyKeep')}</p>
        {/if}

        <NegoSection title={$t('lev.decisionCounter.why')}>
          <textarea
            class="why"
            rows="3"
            maxlength="250"
            dir="auto"
            aria-label={$t('lev.decisionCounter.why')}
            placeholder={$t('lev.decisionCounter.whyPlaceholder')}
            bind:value={why}
          ></textarea>
        </NegoSection>
      </NegoStudio>
    </DialogContent>
  </div>
</DialogOverlay>

<style>
  .intro {
    margin: 0;
    line-height: 1.55;
    color: var(--surface-muted, #6b6156);
  }
  .aside {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.5;
    color: var(--surface-muted, #6b6156);
  }
  .why {
    width: 100%;
    min-height: 84px;
    padding: 12px 14px;
    border-radius: 12px;
    border: 1px solid var(--surface-line, rgba(0, 0, 0, 0.1));
    font: inherit;
    font-size: 1rem;
    line-height: 1.5;
  }
  .why:focus {
    outline: 2px solid var(--surface-accent, #b80069);
    outline-offset: 1px;
  }
  img {
    display: block;
    width: 120px;
    height: 120px;
    margin-bottom: 10px;
    object-fit: cover;
    border-radius: 14px;
  }
</style>
