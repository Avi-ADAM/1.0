<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { t } from '$lib/translations';
  import { errorKey, runGrowth } from '$lib/growth/client';
  import { fillLink, mailtoUrl, whatsappUrl } from '$lib/growth/outreach';
  import { CONTACT_CHANNELS, RESPONSE_KINDS, type ContactChannel, type Prospect, type ResponseKind } from '$lib/growth/types';

  /**
   * What a person does with an approved message (§6.3): send it from their own
   * WhatsApp or mail, say that it went, record the answer, set when to return.
   * Nothing here sends. Shared by the platform's pipeline and a rikma's list.
   */
  let {
    prospect,
    phoneDigits,
    link = null,
    noLinkNote = false,
    also
  }: { prospect: Prospect; phoneDigits: string | null; link?: string | null; noLinkNote?: boolean; also?: Snippet } = $props();

  let o = $derived(prospect.outreach);
  let busy = $state(false);
  let err = $state<string | null>(null);
  let copied = $state(false);
  /** Set after WhatsApp / mail was opened: ask, never assume. */
  let askedSent = $state<ContactChannel | null>(null);
  let channel = $state<ContactChannel>('whatsapp');
  let contactNote = $state('');
  let response = $state<ResponseKind>('interested');
  let responseNote = $state('');
  // Chosen once per business (the page keys this by id); a refresh must not undo what is being typed.
  let followUpAt = $state(untrack(() => (prospect.followUpAt ? prospect.followUpAt.slice(0, 10) : '')));
  let nextAction = $state(untrack(() => prospect.nextAction ?? ''));

  let finalText = $derived(o?.approved ? fillLink(o.approved.body, link) : '');
  let waHref = $derived(finalText ? whatsappUrl(phoneDigits, finalText) : null);
  let mailHref = $derived(finalText ? mailtoUrl(prospect.email, o?.approved?.subject, finalText) : null);

  async function call(key: string, params: Record<string, unknown>) {
    busy = true;
    err = null;
    const r = await runGrowth(key, { projectId: prospect.rikmaId ?? undefined, id: prospect.id, ...params });
    busy = false;
    if (r.ok === false) err = (r as Extract<typeof r, { ok: false }>).code;
    return r.ok;
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(finalText);
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      err = 'COPY_FAILED';
    }
  }

  async function markContacted(ch: ContactChannel, note = '') {
    if (await call('growthLogActivity', { kind: 'contacted', channel: ch, text: note })) {
      askedSent = null;
      contactNote = '';
    }
  }
</script>

{#if err}<p class="gr-error" role="alert">{$t(errorKey(err))}</p>{/if}

<!-- 3. send, by the operator -->
{#if o?.approved}
  <h3>{$t('growth.send.title')}</h3>
  <!-- dir-ok: this element is the message text itself, not a layout box -->
  <div class="gr-msg" dir="auto">{finalText}</div>
  {#if noLinkNote && !link}<p class="gr-muted gr-small">{$t('growth.send.noLink')}</p>{/if}
  <div class="gr-row">
    <button class="sh-btn sh-btn-quiet" onclick={copy}>{copied ? $t('growth.send.copied') : $t('growth.send.copy')}</button>
    {#if waHref}
      <a class="sh-btn sh-btn-quiet" href={waHref} target="_blank" rel="noopener noreferrer" onclick={() => (askedSent = 'whatsapp')}>{$t('growth.send.whatsapp')}</a>
    {/if}
    {#if mailHref}
      <a class="sh-btn sh-btn-quiet" href={mailHref} onclick={() => (askedSent = 'email')}>{$t('growth.send.email')}</a>
    {/if}
  </div>
  <p class="gr-muted gr-small">{$t('growth.send.rule')}</p>
  {@render also?.()}
  {#if askedSent}
    <div class="sh-card-2 gr-card" role="status">
      <p>{$t('growth.send.didYouSend')}</p>
      <div class="gr-row">
        <button class="sh-btn sh-btn-primary" onclick={() => markContacted(askedSent!)} disabled={busy}>{$t('growth.send.yesSent')}</button>
        <button class="sh-btn sh-btn-quiet" onclick={() => (askedSent = null)}>{$t('growth.send.notYet')}</button>
      </div>
    </div>
  {/if}
{/if}

<details>
  <summary class="sh-section-label">{$t('growth.send.markManually')}</summary>
  <div class="gr-row" style="margin-top:8px">
    <select class="sh-input" bind:value={channel} aria-label={$t('growth.send.channel')}>
      {#each CONTACT_CHANNELS as c (c)}<option value={c}>{$t(`growth.channel.${c}`)}</option>{/each}
    </select>
    <input class="sh-input" bind:value={contactNote} placeholder={$t('growth.common.noteOptional')} />
    <button class="sh-btn sh-btn-quiet" onclick={() => markContacted(channel, contactNote)} disabled={busy}>{$t('growth.send.markContacted')}</button>
  </div>
</details>

<!-- 4. what they said, and when to come back -->
<h3>{$t('growth.response.title')}</h3>
<div class="gr-row">
  <select class="sh-input" bind:value={response} aria-label={$t('growth.response.title')}>
    {#each RESPONSE_KINDS as r (r)}<option value={r}>{$t(`growth.response.${r}`)}</option>{/each}
  </select>
  <input class="sh-input" bind:value={responseNote} placeholder={$t('growth.common.noteOptional')} />
  <button
    class="sh-btn sh-btn-quiet"
    onclick={async () => {
      if (response === 'doNotContact' && !confirm($t('growth.response.dncConfirm'))) return;
      if (await call('growthLogActivity', { kind: 'response', response, text: responseNote })) responseNote = '';
    }}
    disabled={busy}>{$t('growth.response.record')}</button
  >
</div>

<h3>{$t('growth.followUp.title')}</h3>
<div class="gr-row">
  <input class="sh-input" type="date" bind:value={followUpAt} aria-label={$t('growth.followUp.date')} />
  <input class="sh-input" bind:value={nextAction} maxlength="300" placeholder={$t('growth.followUp.next')} />
  <button class="sh-btn sh-btn-quiet" onclick={() => call('growthLogActivity', { kind: 'followUp', followUpAt, nextAction })} disabled={busy}>
    {$t('growth.followUp.save')}
  </button>
</div>
<p class="gr-muted gr-small">{$t('growth.followUp.rule')}</p>
