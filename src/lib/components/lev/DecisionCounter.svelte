<script>
  /**
   * Counter-proposal on a rikma-settings Decision — the button that exists
   * instead of a "no" (docs/inprogress/PLAN_NEGOTIATION_EVERYWHERE.md N2).
   *
   * The member puts another version of the name / description / link /
   * restime / code license / values / logo / address / playbook on the table,
   * or "keep it as it is today" — which is a version too, not a veto. Either
   * way the rikma's clock starts over and the member's own yes is on the new
   * version. A look is answered with "keep" only: another look is designed in
   * the look editor (N3).
   */
  import { untrack } from 'svelte';
  import { Portal } from 'bits-ui';
  import { toast } from 'svelte-sonner';
  import { t, locale } from '$lib/translations';
  import { vocabName } from '$lib/translation/vocab.svelte';
  import { intlOf } from '$lib/i18n/locales.js';
  import { answerText } from '$lib/decision/questionText';
  import QuestionFields from './QuestionFields.svelte';
  import { executeAction } from '$lib/client/actionClient';
  import { describeChange } from '$lib/plugins/toolset';
  import RichText from '$lib/celim/ui/richText.svelte';
  import {
    DEFAULT_OPEN_YEARS,
    MAX_OPEN_YEARS,
    MIN_OPEN_YEARS,
    isDelayedLicense
  } from '$lib/codeLicense/codeLicense.js';

  /**
   * @typedef {{ order: number, by: string | null, at: string | null, terms: any, why?: string | null }} RoundRecord
   * @typedef {{ shape: string, standingOrder: number, terms: any, keep: any, history: RoundRecord[], valueNames: Record<string, string> }} Rounds
   */

  /** @type {{ kind: string, rounds: Rounds, toolset?: import('$lib/plugins/types').Toolset | null, question?: import('$lib/decision/question').Question | null, decisionId: any, projectId: any, title?: string, onClose: () => void, onDone: (data: any) => void }} */
  let { kind, rounds, toolset = null, question = null, decisionId, projectId, title = '', onClose, onDone } = $props();

  const RESTIMES = ['feh', 'sth', 'nsh', 'sevend'];
  const LICENSES = ['none', 'mit', 'apache', 'rikma', 'rikmaDelayed', 'rikmaShared', 'rikmaSharedDelayed'];

  // The form starts from the version on the table: a counter edits it.
  const start = untrack(() => rounds?.terms ?? {});
  let text = $state(start.text ?? '');
  let restime = $state(start.restime ?? 'feh');
  let license = $state(start.license ?? 'none');
  let openYears = $state(start.openYears ?? DEFAULT_OPEN_YEARS);
  let ids = $state([...(start.ids ?? [])]);
  // PLAN_PLUGINS: the steps to take, by tool. A step an earlier version had can be brought back.
  let keys = $state(/** @type {string[]} */ ((start.changes ?? []).map((/** @type {any} */ c) => c.key)));
  let steps = $derived([
    .../** @type {Map<string, any>} */ (
      new Map(
        [...(rounds?.history ?? []).map((r) => r.terms), rounds?.terms]
          .flatMap((terms) => terms?.changes ?? [])
          .map((c) => [c.key, c])
      )
    ).values()
  ]);
  // A tool's or a site's question: its own fields. "Leave it" carries no values,
  // so whoever answers it starts from the last version that had some.
  let values = $state(
    untrack(() => {
      const versions = [rounds?.terms, ...[...(rounds?.history ?? [])].reverse().map((r) => r.terms)].map((v) => v?.answer);
      return { ...versions.find((a) => a?.go)?.values };
    })
  );
  // Another logo: uploaded here, sent as its file id (N3).
  let picId = $state(/** @type {string | null} */ (null));
  let picUrl = $state('');
  let uploading = $state(false);
  let why = $state('');
  let busy = $state(false);

  let shape = $derived(rounds?.shape ?? 'text');
  let proposedIds = $derived(rounds?.terms?.ids ?? []);
  let previous = $derived([...(rounds?.history ?? [])].reverse());
  /** Already on the table: "keep it as it is" is then answered with a yes. */
  let left = $derived(rounds?.terms?.answer?.go === false);
  /** A look has no form here, and a plain yes-or-no question has no parameter to change. */
  let mayPropose = $derived(shape === 'question' ? left || !!question?.fields.length : shape !== 'look');

  function nameOfValue(/** @type {string} */ id) {
    return vocabName(rounds?.valueNames?.[String(id)] ?? `#${id}`, $locale);
  }

  /** One version, in words — for the list of versions already replaced. */
  function describe(/** @type {any} */ terms) {
    if (!terms) return '';
    if (typeof terms.text === 'string') return terms.text || $t('lev.decisionCounter.empty');
    if (terms.restime) return $t(`lev.decisionCounter.restime.${terms.restime}`);
    if (terms.license) {
      const base = $t(`lev.decisionCounter.license.${terms.license}`);
      return isDelayedLicense(terms.license) && terms.openYears
        ? `${base} · ${$t('lev.decisionCounter.years', { count: terms.openYears })}`
        : base;
    }
    if (Array.isArray(terms.ids)) {
      return terms.ids.length ? terms.ids.map(nameOfValue).join(', ') : $t('lev.decisionCounter.noValues');
    }
    if (Array.isArray(terms.changes)) {
      return terms.changes.length
        ? terms.changes.map((/** @type {any} */ c) => describeChange($t, c, toolset)).join(' · ')
        : $t('moach.tools.change.none');
    }
    if (terms.answer) return question ? answerText($t, question, terms.answer, intlOf($locale)) : '';
    if ('picId' in terms) return $t('lev.decisionCounter.logoVersion');
    if ('look' in terms) return $t('lev.decisionCounter.lookVersion');
    return '';
  }

  const stripHtml = (/** @type {string} */ s) => String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

  function toggle(/** @type {string} */ id) {
    ids = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
  }

  async function uploadPic(/** @type {Event} */ e) {
    const input = /** @type {HTMLInputElement} */ (e.currentTarget);
    const file = input.files?.[0];
    if (!file || uploading) return;
    uploading = true;
    try {
      const body = new FormData();
      body.append('files', file);
      const res = await fetch('/api/upload', { method: 'POST', body });
      if (!res.ok) throw new Error(`upload ${res.status}`);
      const data = await res.json();
      if (!data?.[0]?.id) throw new Error('no file id');
      picId = String(data[0].id);
      picUrl = data[0].url ?? '';
      toast.success($t('lev.decisionCounter.picUploaded'));
    } catch {
      toast.error($t('lev.decisionCounter.picUploadFailed'));
    } finally {
      uploading = false;
    }
  }

  function termsFromForm() {
    switch (shape) {
      case 'text':
      case 'longText':
      case 'plainLong':
      case 'url':
      case 'slug':
        return { text };
      case 'pic':
        return picId ? { picId } : null;
      case 'restime':
        return { restime };
      case 'license':
        return { license, openYears: isDelayedLicense(license) ? Number(openYears) : null };
      case 'ids':
        return { ids };
      case 'question':
        return { answer: { go: true, values: $state.snapshot(values) } };
      case 'plugins':
        return { changes: steps.filter((c) => keys.includes(c.key)) };
      default:
        return null;
    }
  }

  async function send(/** @type {boolean} */ keep) {
    if (busy) return;
    const terms = keep ? null : termsFromForm();
    if (!keep && !terms) return;
    busy = true;
    try {
      const res = await executeAction('counterDecision', {
        projectId: String(projectId),
        decisionId: String(decisionId),
        ...(keep ? { keep: true } : { terms }),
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
      busy = false;
    }
  }
</script>

<!-- Portal to <body>: the card lives inside Swiper's transformed subtree,
     which would otherwise trap this position:fixed overlay. -->
<Portal>
  <div
    class="dc-overlay"
    role="button"
    tabindex="0"
    onclick={(e) => {
      if (e.target === e.currentTarget) onClose?.();
    }}
    onkeydown={(e) => {
      if (e.key === 'Escape') onClose?.();
    }}
  >
    <div class="dc-card" role="dialog" aria-modal="true" aria-labelledby="dc-title">
      <h3 id="dc-title" class="dc-title">{$t('lev.decisionCounter.title')}</h3>
      {#if title}<p class="dc-what">{title}</p>{/if}
      <p class="dc-sub">{$t(shape === 'question' ? 'lev.question.counterIntro' : 'lev.decisionCounter.intro')}</p>

      {#if previous.length > 0}
        <details class="dc-history">
          <summary>{$t('lev.decisionCounter.previousVersions', { count: previous.length })}</summary>
          <ul>
            {#each previous as rec (rec.order)}
              <li dir="auto">{describe({ ...rec.terms, text: rec.terms?.text != null ? stripHtml(rec.terms.text) : undefined })}</li>
            {/each}
          </ul>
        </details>
      {/if}

      {#if shape === 'text' || shape === 'url' || shape === 'slug'}
        <label class="dc-label">
          {$t('lev.decisionCounter.yourVersion')}
          <input
            class="dc-input"
            type={shape === 'url' ? 'url' : 'text'}
            dir={shape === 'text' ? 'auto' : 'ltr'}
            bind:value={text}
          />
          {#if shape === 'slug'}<small class="dc-hint">{$t('lev.decisionCounter.addressHint')}</small>{/if}
        </label>
      {:else if shape === 'plainLong'}
        <label class="dc-label">
          {$t('lev.decisionCounter.yourVersion')}
          <textarea class="dc-input" rows="10" dir="auto" bind:value={text}></textarea>
        </label>
      {:else if shape === 'longText'}
        <div class="dc-label">
          {$t('lev.decisionCounter.yourVersion')}
          <div class="dc-rich"><RichText bind:outpot={text} sml={true} /></div>
        </div>
      {:else if shape === 'restime'}
        <label class="dc-label">
          {$t('lev.decisionCounter.yourVersion')}
          <select class="dc-input" bind:value={restime}>
            {#each RESTIMES as code (code)}
              <option value={code}>{$t(`lev.decisionCounter.restime.${code}`)}</option>
            {/each}
          </select>
        </label>
      {:else if shape === 'license'}
        <label class="dc-label">
          {$t('lev.decisionCounter.yourVersion')}
          <select class="dc-input" bind:value={license}>
            {#each LICENSES as code (code)}
              <option value={code}>{$t(`lev.decisionCounter.license.${code}`)}</option>
            {/each}
          </select>
        </label>
        {#if isDelayedLicense(license)}
          <label class="dc-label">
            {$t('lev.decisionCounter.openAfter')}
            <input class="dc-input" type="number" min={MIN_OPEN_YEARS} max={MAX_OPEN_YEARS} bind:value={openYears} />
          </label>
        {/if}
      {:else if shape === 'ids'}
        <fieldset class="dc-label">
          <legend>{$t(kind === 'vallueles' ? 'lev.decisionCounter.idsRemove' : 'lev.decisionCounter.idsAdd')}</legend>
          {#each proposedIds as id (id)}
            <label class="dc-check">
              <input type="checkbox" checked={ids.includes(id)} onchange={() => toggle(id)} />
              <span dir="auto">{nameOfValue(id)}</span>
            </label>
          {/each}
        </fieldset>
      {:else if shape === 'plugins'}
        <fieldset class="dc-label">
          <legend>{$t('moach.tools.counterPick')}</legend>
          {#each steps as step (step.key)}
            <label class="dc-check">
              <input type="checkbox" value={step.key} bind:group={keys} />
              <span dir="auto">{describeChange($t, step, toolset)}</span>
            </label>
          {/each}
        </fieldset>
      {:else if shape === 'question' && question}
        <QuestionFields fields={question.fields} bind:values />
      {:else if shape === 'pic'}
        <label class="dc-label">
          {uploading ? $t('lev.decisionCounter.picUploading') : $t('lev.decisionCounter.picUpload')}
          <input class="dc-input" type="file" accept="image/png,image/jpeg,image/webp" onchange={uploadPic} disabled={uploading} />
        </label>
        {#if picUrl}<img class="dc-pic" src={picUrl} alt="" />{/if}
      {:else if shape === 'look'}
        <p class="dc-sub">{$t('lev.decisionCounter.lookOnlyKeep')}</p>
      {/if}

      <label class="dc-label">
        {$t('lev.decisionCounter.why')}
        <textarea class="dc-input" rows="2" maxlength="250" bind:value={why} placeholder={$t('lev.decisionCounter.whyPlaceholder')}></textarea>
      </label>

      <p class="dc-note">{$t('lev.decisionCounter.clockNote')}</p>

      <div class="dc-actions">
        <button class="dc-btn dc-cancel" onclick={() => onClose?.()}>{$t('lev.decisionCounter.cancel')}</button>
        {#if !left}
          <button class="dc-btn dc-keep" onclick={() => send(true)} disabled={busy}>
            {$t('lev.decisionCounter.keep')}
          </button>
        {/if}
        {#if mayPropose}
          <button class="dc-btn dc-send" onclick={() => send(false)} disabled={busy || uploading || (shape === 'pic' && !picId)}>
            {busy
              ? $t('lev.decisionCounter.sending')
              : $t(shape === 'question' && !question?.fields.length ? 'lev.question.go' : 'lev.decisionCounter.send')}
          </button>
        {/if}
      </div>
    </div>
  </div>
</Portal>

<style>
  .dc-overlay {
    position: fixed;
    inset: 0;
    z-index: 100000;
    background: rgba(0, 0, 0, 0.55);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
  }
  .dc-card {
    background: #1f1f1f;
    border: 1px solid var(--barbi-pink, #ff0092);
    border-radius: 16px;
    padding: 20px;
    width: 100%;
    max-width: 440px;
    max-height: 90vh;
    overflow-y: auto;
    color: var(--gold-l, #f5eec2);
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
  }
  .dc-title {
    margin: 0 0 4px;
    font-size: 18px;
    font-weight: bold;
    color: var(--barbi-pink, #ff0092);
    text-align: center;
  }
  .dc-what {
    margin: 0 0 6px;
    text-align: center;
    font-weight: bold;
  }
  .dc-sub,
  .dc-note {
    margin: 0 0 12px;
    font-size: 12px;
    opacity: 0.85;
    text-align: center;
  }
  .dc-history {
    margin-bottom: 12px;
    font-size: 12px;
  }
  .dc-history ul {
    margin: 6px 0 0;
    padding-inline-start: 18px;
    list-style: disc;
  }
  .dc-history li {
    margin-bottom: 4px;
    opacity: 0.85;
  }
  .dc-label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 13px;
    margin-bottom: 12px;
    border: 0;
    padding: 0;
  }
  .dc-hint {
    font-size: 11px;
    opacity: 0.8;
  }
  .dc-pic {
    display: block;
    max-width: 120px;
    max-height: 120px;
    margin: 0 auto 12px;
    border-radius: 12px;
  }
  .dc-check {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .dc-input,
  .dc-rich {
    background: #333;
    border: 1px solid var(--barbi-pink, #ff0092);
    border-radius: 8px;
    padding: 8px;
    color: var(--gold-l, #f5eec2);
    width: 100%;
  }
  .dc-rich {
    background: #fff;
    color: #111;
  }
  .dc-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: center;
  }
  .dc-btn {
    border-radius: 999px;
    padding: 8px 14px;
    font-weight: bold;
    cursor: pointer;
    border: 1px solid var(--barbi-pink, #ff0092);
  }
  .dc-cancel {
    background: transparent;
    color: var(--gold-l, #f5eec2);
  }
  .dc-keep {
    background: transparent;
    color: var(--gold-l, #f5eec2);
    border-color: var(--gold, #eee8aa);
  }
  .dc-send {
    background: var(--barbi-pink, #ff0092);
    color: #fff;
  }
  .dc-btn:disabled {
    opacity: 0.6;
    cursor: default;
  }
</style>
