<script>
  /**
   * Add a link to the rikma, or change one. Paste an address and the site is
   * asked for its name and its pictures (`previewLink`); the member may type
   * another name, upload a picture, or go without one.
   *
   * The site is read once an address is complete, never while it is typed.
   */
  import { untrack } from 'svelte';
  import { t } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import { normalizeExternalUrl } from '$lib/links/externalUrl';
  import { IMAGE_MIME, PAGE_MAX_BYTES, isImageMime } from '$lib/media/imagePolicy';
  import { LINK_NAME_MAX, LINK_URL_MAX, linkHost } from '$lib/rikmaLinks/rikmaLinks';
  import LinkPicture from './LinkPicture.svelte';

  /**
   * @type {{
   *   projectId: string,
   *   link?: import('$lib/rikmaLinks/rikmaLinks').RikmaLink | null,
   *   onSaved?: (r: { pictureFailed: boolean }) => void | Promise<void>,
   *   onCancel?: () => void
   * }}
   */
  let { projectId, link = null, onSaved, onCancel } = $props();

  // The form edits a copy: another member's save must not change it under the hand.
  const was = untrack(() => link);
  const uid = $props.id();

  let url = $state(was?.url ?? '');
  let name = $state(was?.name ?? '');
  let nameIsMine = $state(Boolean(was));
  /** @type {import('$lib/rikmaLinks/rikmaLinks').ShowTo} */
  let showTo = $state(was?.showTo ?? 'members');

  /** @type {{ kind: 'icon' | 'share', url: string }[]} */
  let found = $state([]);
  /** @type {{ id: string, url: string } | null} */
  let uploaded = $state(null);
  /** @type {'keep' | 'icon' | 'share' | 'upload' | 'none'} */
  let choice = $state(was?.picture ? 'keep' : 'none');
  let choiceIsMine = $state(Boolean(was?.picture));

  let clean = $derived(normalizeExternalUrl(url));
  let readFor = $state('');
  let reading = $state(false);
  let uploading = $state(false);
  let saving = $state(false);
  let errorMsg = $state('');
  /** @type {Promise<void>} */
  let lastRead = Promise.resolve();

  let options = $derived([
    ...(was?.picture ? [{ id: 'keep', src: was.picture }] : []),
    ...found.map((p) => ({ id: p.kind, src: p.url })),
    ...(uploaded ? [{ id: 'upload', src: uploaded.url }] : []),
    { id: 'none', src: '' }
  ]);
  let urlProblem = $derived(
    !url.trim() ? '' : !clean ? $t('rikmaLinks.urlInvalid') : clean.length > LINK_URL_MAX ? $t('rikmaLinks.urlTooLong', { max: LINK_URL_MAX }) : ''
  );
  let ready = $derived(Boolean(clean) && !urlProblem && !saving && !uploading);

  const SHOWS = /** @type {const} */ (['members', 'public', 'library']);

  async function read(/** @type {string} */ address) {
    readFor = address;
    reading = true;
    const res = await executeAction('previewLink', { projectId: String(projectId), url: address }, { showErrorToast: false });
    // Another address was given meanwhile; its own read answers.
    if (readFor !== address) return;
    reading = false;
    found = res.success ? (res.data?.pictures ?? []) : [];
    if (!nameIsMine && res.data?.name) name = res.data.name;
    const gone = (choice === 'icon' || choice === 'share') && !found.some((p) => p.kind === choice);
    if (!choiceIsMine || gone) choice = found[0]?.kind ?? (was?.picture ? 'keep' : 'none');
  }

  function readSite() {
    if (!clean || urlProblem || clean === readFor) return;
    lastRead = read(clean);
  }

  /** @param {Event & { currentTarget: HTMLInputElement }} event */
  async function upload(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    errorMsg = '';
    const failed = $t('rikmaLinks.uploadFailed', { max: PAGE_MAX_BYTES / (1024 * 1024) });
    if (!isImageMime(file.type) || file.size > PAGE_MAX_BYTES) {
      errorMsg = failed;
      return;
    }
    uploading = true;
    try {
      const body = new FormData();
      body.append('files', file);
      const res = await fetch('/api/upload', { method: 'POST', body });
      const saved = res.ok ? (await res.json())?.[0] : null;
      if (!saved?.id) throw new Error('upload');
      uploaded = { id: String(saved.id), url: URL.createObjectURL(file) };
      choice = 'upload';
      choiceIsMine = true;
    } catch {
      errorMsg = failed;
    } finally {
      uploading = false;
    }
  }

  /** @param {SubmitEvent} event */
  async function submit(event) {
    event.preventDefault();
    if (!ready || !clean) return;
    saving = true;
    errorMsg = '';
    // Pasted and saved at once: let the site answer first, or it goes without a picture.
    await lastRead;

    const chosen = found.find((p) => p.kind === choice);
    const params = {
      projectId: String(projectId),
      name: name.trim() || linkHost(clean),
      url: clean,
      showTo,
      ...(chosen
        ? { pictureFrom: chosen.url }
        : choice === 'upload' && uploaded
          ? { pictureId: uploaded.id }
          : choice === 'none' && was?.picture
            ? { pictureId: '' }
            : {})
    };
    const res = was
      ? await executeAction('updateSpaceDoc', { docId: was.id, ...params }, { showErrorToast: false })
      : await executeAction('createSpaceDoc', { kind: 'link', ...params }, { showErrorToast: false });
    saving = false;
    if (!res.success) {
      errorMsg = $t('rikmaLinks.saveFailed');
      return;
    }
    await onSaved?.({ pictureFailed: Boolean(res.data?.pictureFailed) });
  }
</script>

<form class="space-y-4 rounded-xl border border-surfaceLine bg-surface2 p-4 text-start text-surfaceInk" onsubmit={submit}>
  <div class="space-y-1">
    <label class="block text-sm font-semibold" for="{uid}-url">{$t('rikmaLinks.url')}</label>
    <input
      id="{uid}-url"
      class="w-full rounded-lg border border-surfaceLine bg-surface px-3 py-2 text-surfaceInk"
      type="text"
      inputmode="url"
      autocomplete="off"
      dir="ltr"
      placeholder="https://"
      bind:value={url}
      onchange={readSite}
      onpaste={() => setTimeout(readSite)}
      aria-invalid={Boolean(urlProblem)}
      aria-describedby="{uid}-url-note"
      required
    />
    <p id="{uid}-url-note" class="text-sm text-surfaceMuted" aria-live="polite">
      {#if urlProblem}
        <span class="text-red-600 dark:text-red-400">{urlProblem}</span>
      {:else if reading}
        {$t('rikmaLinks.reading')}
      {:else if clean && clean !== readFor}
        <button type="button" class="font-semibold underline" onclick={readSite}>{$t('rikmaLinks.readSite')}</button>
      {:else if readFor && !found.length}
        {$t('rikmaLinks.nothingFound')}
      {/if}
    </p>
  </div>

  <div class="space-y-1">
    <label class="block text-sm font-semibold" for="{uid}-name">{$t('rikmaLinks.name')}</label>
    <input
      id="{uid}-name"
      class="w-full rounded-lg border border-surfaceLine bg-surface px-3 py-2 text-surfaceInk"
      type="text"
      dir="auto"
      maxlength={LINK_NAME_MAX}
      placeholder={clean ? linkHost(clean) : ''}
      bind:value={name}
      oninput={() => (nameIsMine = Boolean(name.trim()))}
    />
  </div>

  <fieldset>
    <legend class="mb-1 text-sm font-semibold">{$t('rikmaLinks.picture')}</legend>
    <div class="flex flex-wrap items-stretch gap-2">
      {#each options as option (option.id)}
        <label class="tile">
          <input
            type="radio"
            class="sr-only"
            name="{uid}-picture"
            value={option.id}
            bind:group={choice}
            onchange={() => (choiceIsMine = true)}
          />
          <LinkPicture src={option.src} name={name || (clean ? linkHost(clean) : '')} class="h-12 w-12" />
          <span>{$t(`rikmaLinks.pic.${option.id}`)}</span>
        </label>
      {/each}
      <label class={['tile border-dashed', uploading && 'opacity-60']}>
        <input type="file" class="sr-only" accept={IMAGE_MIME.join(',')} disabled={uploading} onchange={upload} />
        <span class="flex h-12 w-12 items-center justify-center text-2xl" aria-hidden="true">+</span>
        <span>{$t('rikmaLinks.uploadPicture')}</span>
      </label>
    </div>
  </fieldset>

  <fieldset>
    <legend class="mb-1 text-sm font-semibold">{$t('rikmaLinks.where')}</legend>
    <div class="grid gap-2 sm:grid-cols-3">
      {#each SHOWS as option (option)}
        <label class="where">
          <input type="radio" name="{uid}-show" value={option} bind:group={showTo} />
          <span>
            <span class="block font-semibold">{$t(`rikmaLinks.show.${option}`)}</span>
            <span class="block text-sm text-surfaceMuted">{$t(`rikmaLinks.showHint.${option}`)}</span>
          </span>
        </label>
      {/each}
    </div>
  </fieldset>

  {#if errorMsg}
    <p class="text-sm font-semibold text-red-600 dark:text-red-400" role="alert">{errorMsg}</p>
  {/if}

  <div class="flex flex-wrap justify-end gap-2">
    <button type="button" class="rounded-full border border-surfaceLine px-4 py-2 font-semibold" onclick={onCancel} disabled={saving}>
      {$t('rikmaLinks.cancel')}
    </button>
    <button type="submit" class="rounded-full bg-gold px-5 py-2 font-bold text-slate-900 disabled:opacity-50" disabled={!ready}>
      {saving ? $t('rikmaLinks.saving') : $t('rikmaLinks.save')}
    </button>
  </div>
</form>

<style>
  .tile {
    display: flex;
    width: 6.5rem;
    flex-direction: column;
    align-items: center;
    gap: 0.35rem;
    padding: 0.6rem 0.4rem;
    border-width: 1.5px;
    border-radius: 0.75rem;
    border-color: var(--surface-line);
    background: var(--surface);
    font-size: 0.8rem;
    line-height: 1.2;
    text-align: center;
    cursor: pointer;
  }
  .where {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    padding: 0.6rem 0.75rem;
    border: 1.5px solid var(--surface-line);
    border-radius: 0.75rem;
    background: var(--surface);
    cursor: pointer;
  }
  .where input {
    margin-block-start: 0.3rem;
    accent-color: var(--gold);
  }
  .tile:has(input:checked),
  .where:has(input:checked) {
    border-color: var(--gold);
    box-shadow: 0 0 0 3px rgb(212 175 55 / 0.25);
  }
  .tile:focus-within,
  .where:focus-within {
    outline: 2px solid var(--gold);
    outline-offset: 2px;
  }
</style>
