<!--
  Bring something to the rikma's consent, by choice
  (docs/inprogress/PLAN_BRING_TO_CONSENT.md, stage 1): what is proposed, what will
  change and why, a link, and what exactly is agreed.
-->
<script lang="ts">
  import { t, locale } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import { normalizeExternalUrl } from '$lib/links/externalUrl';
  import { linkHost } from '$lib/rikmaLinks/rikmaLinks';
  import LinkPicture from '$lib/components/rikmaLinks/LinkPicture.svelte';
  import { useRikmaCurrency } from '$lib/money/context.svelte';
  import { DEFAULT_CURRENCY } from '$lib/money/currencies.js';
  import { currencySymbol } from '$lib/money/format.js';
  import { TERMS, broughtQuestion, type Term } from '$lib/decision/bring';

  let {
    projectId,
    alone = false,
    restime = null,
    onSent,
    onCancel
  }: {
    projectId: string;
    /** A rikma of one: what is brought is agreed at once. */
    alone?: boolean;
    /** The rikma's response time (`Project.restime`). */
    restime?: string | null;
    onSent: (sent: { decisionId: string; decided: boolean }) => void;
    onCancel: () => void;
  } = $props();

  const uid = $props.id();
  const rikmaCurrency = useRikmaCurrency();
  // One id for one form: sending it again after a lost answer finds the same decision.
  const externalId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  let title = $state('');
  let text = $state('');
  let url = $state('');
  let chosen = $state<Term[]>([]);
  let wording = $state('');
  let price = $state<number | null>(null);
  let date = $state('');
  let sending = $state(false);
  let failed = $state(false);

  let symbol = $derived(currencySymbol(rikmaCurrency() ?? DEFAULT_CURRENCY, $locale));
  let link = $derived(normalizeExternalUrl(url));
  let badLink = $derived(Boolean(url.trim()) && !link);
  let days = $derived($t(`moach.header.restime.${['sth', 'nsh', 'sevend'].includes(restime ?? '') ? restime : 'feh'}`));

  // What the others will see of the link. The server reads it again when the
  // proposal is sent, so nothing of this is.
  let page = $state<{ url: string; name: string; picture: string } | null>(null);
  let readFor = $state('');
  let reading = $state(false);

  async function readLink() {
    const address = link;
    if (!address || address === readFor) return;
    readFor = address;
    reading = true;
    const res = await executeAction('previewLink', { projectId, url: address }, { showErrorToast: false }).catch(() => null);
    // Another address was given meanwhile; its own read answers.
    if (readFor !== address) return;
    reading = false;
    const pictures: { kind: string; url: string }[] = res?.data?.pictures ?? [];
    page = {
      url: address,
      name: res?.data?.name || linkHost(address),
      picture: (pictures.find((p) => p.kind === 'share') ?? pictures[0])?.url ?? ''
    };
  }

  async function send(event: SubmitEvent) {
    event.preventDefault();
    if (sending || badLink) return;
    sending = true;
    failed = false;
    const values = { wording: wording.trim() || null, price, date: date || null };
    const question = broughtQuestion(
      { title, text, link, terms: Object.fromEntries(chosen.map((term) => [term, values[term]])) },
      (term) => $t(`moach.bring.${term}`),
      symbol
    );
    const res = await executeAction('bringToConsent', { projectId, externalId, question }, { showErrorToast: false }).catch(() => null);
    sending = false;
    const decision = res?.success ? res.data?.decision : null;
    if (!decision?.decisionId) {
      failed = true;
      return;
    }
    onSent({ decisionId: String(decision.decisionId), decided: decision.status === 'decided' });
  }
</script>

<form class="space-y-5" onsubmit={send}>
  <div class="field">
    <label for="{uid}-title">{$t('moach.bring.what')}</label>
    <input id="{uid}-title" type="text" dir="auto" maxlength="150" placeholder={$t('moach.bring.whatExample')} bind:value={title} required />
  </div>

  <div class="field">
    <label for="{uid}-text">{$t('moach.bring.why')}</label>
    <p id="{uid}-text-hint" class="hint">{$t('moach.bring.whyHint')}</p>
    <textarea id="{uid}-text" dir="auto" rows="5" maxlength="3000" bind:value={text} aria-describedby="{uid}-text-hint" required></textarea>
  </div>

  <div class="field">
    <label for="{uid}-link">{$t('moach.bring.link')}</label>
    <p id="{uid}-link-hint" class="hint">{$t('moach.bring.linkHint')}</p>
    <input
      id="{uid}-link"
      type="text"
      inputmode="url"
      autocomplete="off"
      dir="ltr"
      placeholder="https://"
      bind:value={url}
      onchange={readLink}
      onpaste={() => setTimeout(readLink)}
      aria-invalid={badLink}
      aria-describedby="{uid}-link-hint {uid}-link-note"
    />
    <div id="{uid}-link-note" aria-live="polite">
      {#if badLink}
        <p class="text-sm text-red-600 dark:text-red-400">{$t('rikmaLinks.urlInvalid')}</p>
      {:else if link && reading}
        <p class="hint">{$t('rikmaLinks.reading')}</p>
      {:else if link && page?.url === link}
        <div class="mt-1 flex items-center gap-3 rounded-xl border border-surfaceLine bg-surface2 p-2">
          <LinkPicture src={page.picture} name={page.name} class="h-14 w-auto min-w-14 max-w-28" />
          <span class="min-w-0">
            <span dir="auto" class="block truncate font-semibold">{page.name}</span>
            <span dir="ltr" class="block truncate text-start text-sm text-surfaceMuted">{linkHost(link)}</span>
          </span>
        </div>
      {/if}
    </div>
  </div>

  <fieldset class="field">
    <legend>{$t('moach.bring.terms')}</legend>
    <p class="hint">{$t('moach.bring.termsHint')}</p>
    <div class="flex flex-wrap gap-2">
      {#each TERMS as term (term)}
        <label class="chip">
          <input type="checkbox" value={term} bind:group={chosen} />
          {$t(`moach.bring.${term}`)}
        </label>
      {/each}
    </div>
    {#if chosen.includes('wording')}
      <label class="field mt-3" for="{uid}-wording">
        <span>{$t('moach.bring.wording')}</span>
        <textarea id="{uid}-wording" dir="auto" rows="4" maxlength="5000" bind:value={wording} required></textarea>
      </label>
    {/if}
    {#if chosen.includes('price')}
      <label class="field mt-3" for="{uid}-price">
        <span>{$t('moach.bring.price')} ({symbol})</span>
        <input id="{uid}-price" class="max-w-48" type="number" min="0" step="any" bind:value={price} required />
      </label>
    {/if}
    {#if chosen.includes('date')}
      <label class="field mt-3" for="{uid}-date">
        <span>{$t('moach.bring.date')}</span>
        <input id="{uid}-date" class="max-w-48" type="date" bind:value={date} required />
      </label>
    {/if}
  </fieldset>

  <p class="rounded-xl bg-surface2 p-3 text-sm">{alone ? $t('moach.bring.alone') : $t('moach.bring.clock', { time: days })}</p>

  {#if failed}<p class="text-sm font-semibold text-red-600 dark:text-red-400" role="alert">{$t('moach.bring.failed')}</p>{/if}

  <div class="flex flex-wrap justify-end gap-2">
    <button type="button" class="rounded-full border border-surfaceLine px-4 py-2 font-semibold" onclick={onCancel} disabled={sending}>
      {$t('rikmaLinks.cancel')}
    </button>
    <button type="submit" class="rounded-full bg-gold px-5 py-2 font-bold text-slate-900 disabled:opacity-50" disabled={sending || badLink}>
      {sending ? $t('moach.bring.sending') : $t('moach.bring.send')}
    </button>
  </div>
</form>

<style>
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }
  .field > label,
  .field > span,
  legend {
    font-weight: 700;
  }
  .hint {
    font-size: 0.875rem;
    line-height: 1.4;
    color: var(--surface-muted);
  }
  input:not([type='checkbox']),
  textarea {
    width: 100%;
    padding: 0.55rem 0.75rem;
    border: 1px solid var(--surface-line);
    border-radius: 0.6rem;
    background: var(--surface);
    color: var(--surface-ink);
  }
  .chip {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.4rem 0.9rem;
    border: 1.5px solid var(--surface-line);
    border-radius: 999px;
    cursor: pointer;
  }
  .chip input {
    accent-color: var(--gold);
  }
  .chip:has(input:checked) {
    border-color: var(--gold);
  }
  :is(input, textarea, button):focus-visible,
  .chip:focus-within {
    outline: 2px solid var(--gold);
    outline-offset: 2px;
  }
</style>
