<script lang="ts">
  import { untrack } from 'svelte';
  import { t } from '$lib/translations';
  import { errorKey, runGrowth } from '$lib/growth/client';
  import { isClosed } from '$lib/growth/stages';
  import type { OutreachKind, Prospect } from '$lib/growth/types';
  import { CODES, NATIVE_NAMES, type Locale } from '$lib/i18n/locales.js';
  import ContactSteps from '../ContactSteps.svelte';
  import AskClaude from './AskClaude.svelte';

  /**
   * The rikma's message to one possible customer: the member's Claude drafts it
   * (or the member types it), a member approves the exact text, and a member
   * sends it — from their own mail or WhatsApp, or by asking their own Claude.
   */
  let { prospect, phoneDigits, projectName }: { prospect: Prospect; phoneDigits: string | null; projectName: string } = $props();

  let closed = $derived(isClosed(prospect.stage));
  let o = $derived(prospect.outreach);
  /** Email and WhatsApp always; the other kinds only when a draft of that kind exists. */
  let kinds = $derived.by(() => {
    const extra = [...(o?.variants ?? []), ...(o?.approved ? [o.approved] : [])].map((v) => v.kind);
    return [...new Set<OutreachKind>(['email', 'whatsapp', ...extra])];
  });

  const first = untrack(() => prospect.outreach?.approved ?? prospect.outreach?.variants[0]);
  let lang = $state<Locale>(untrack(() => first?.lang ?? prospect.lang));
  let kind = $state<OutreachKind>(first?.kind ?? 'email');
  let subject = $state('');
  let body = $state('');
  /** The editor opens by itself only when there is nothing to read yet. */
  let editing = $state(untrack(() => !first?.body));
  let busy = $state(false);
  let err = $state<string | null>(null);

  function load(k: OutreachKind) {
    kind = k;
    const a = o?.approved;
    const v = a && a.kind === k && a.lang === lang ? a : o?.variants.find((x) => x.kind === k && x.lang === lang);
    subject = v?.subject ?? '';
    body = v?.body ?? '';
    // Nothing of this kind to read yet: write it.
    if (!body.trim()) editing = true;
  }
  // A draft or an approval that just arrived (from Claude, or another member) replaces the editor's text.
  $effect(() => {
    void `${o?.generatedAt}|${o?.approved?.approvedAt}`;
    untrack(() => {
      const next = o?.approved ?? o?.variants.find((v) => v.kind === kind) ?? o?.variants[0];
      if (!next) return;
      lang = next.lang;
      editing = false;
      load(next.kind);
    });
  });

  /** Changing the language shows that language's draft if there is one, and keeps the typed text if not. */
  function pickLang() {
    if (o?.variants.some((v) => v.kind === kind && v.lang === lang)) load(kind);
  }

  let approvedIsCurrent = $derived(
    !!o?.approved &&
      o.approved.kind === kind &&
      o.approved.lang === lang &&
      o.approved.body === body &&
      (kind !== 'email' || (o.approved.subject ?? '') === subject)
  );
  let names = $derived({
    business: prospect.name,
    prospectId: prospect.id,
    name: projectName,
    projectId: prospect.rikmaId ?? ''
  });

  let showEditor = $derived(editing);
  let to = $derived(kind === 'email' ? prospect.email : kind === 'whatsapp' ? prospect.phone : null);

  /** Approve → send it yourself → say it went and what they answered. */
  const SEND_STEPS = ['approve', 'send', 'mark'] as const;
  let sendAt = $derived(
    !o?.approved ? 0 : prospect.stage === 'invitationSent' || prospect.stage === 'interested' || prospect.stage === 'joined' ? 2 : 1
  );

  async function approve() {
    busy = true;
    err = null;
    const r = await runGrowth('growthOutreach', {
      projectId: prospect.rikmaId ?? undefined,
      id: prospect.id,
      mode: 'approve',
      kind,
      lang,
      subject: kind === 'email' ? subject : undefined,
      body
    });
    busy = false;
    if (r.ok === false) err = (r as Extract<typeof r, { ok: false }>).code;
    else editing = false;
  }
</script>

<section id="message" class="gr-card sh-card" aria-labelledby="gr-message-h">
  <div class="gr-between">
    <h2 id="gr-message-h">{$t('growth.customers.message.title')}</h2>
    {#if !closed}
      <div class="gr-row">
        <div class="sh-seg" role="group" aria-label={$t('growth.outreach.variants')}>
          {#each kinds as k (k)}
            <button type="button" aria-pressed={kind === k} onclick={() => load(k)}>{$t(`growth.outreach.kind.${k}`)}</button>
          {/each}
        </div>
        <select class="sh-input" bind:value={lang} onchange={pickLang} aria-label={$t('growth.form.lang')}>
          {#each CODES as l (l)}<option value={l}>{NATIVE_NAMES[l]}</option>{/each}
        </select>
      </div>
    {/if}
  </div>
  {#if err}<p class="gr-error" role="alert">{$t(errorKey(err))}</p>{/if}

  {#if closed}
    <p class="sh-chip sh-chip-warn-soft">{$t(`growth.outreach.closed.${prospect.stage}`)}</p>
    <p class="gr-muted">{$t('growth.customers.message.closedBody')}</p>
  {:else}
    {#if !o}
      <p class="gr-muted">{$t('growth.customers.message.empty')}</p>
      <AskClaude prompt={$t('growth.customers.prompt.write', names)} primary={!!prospect.research} />
    {/if}

    {#if body.trim()}
      <p class="state" class:ok={approvedIsCurrent}>
        <span class="dot" aria-hidden="true"></span>
        {approvedIsCurrent ? $t('growth.outreach.approved') : $t('growth.customers.message.draft')}
      </p>
    {/if}

    {#if showEditor}
      {#if kind === 'email'}
        <label class="sh-field">{$t('growth.outreach.subject')}<input class="sh-input" bind:value={subject} maxlength="200" dir="auto" /></label>
      {/if}
      <label class="sh-field">
        {$t('growth.outreach.body')}
        <textarea class="sh-input gr-textarea" rows="10" bind:value={body} maxlength="3000" dir="auto"></textarea>
      </label>
    {:else}
      <!-- What the business will read, as it will read it. -->
      <div class="letter">
        {#if to || (kind === 'email' && subject)}
          <div class="letter-head">
            {#if to}<span>{$t('growth.customers.message.to')} <span dir="ltr">{to}</span></span>{/if}
            {#if kind === 'email' && subject}<strong dir="auto">{subject}</strong>{/if}
          </div>
        {/if}
        <!-- dir-ok: this element is the message text itself, not a layout box -->
        <p class="letter-body" dir="auto">{body}</p>
      </div>
    {/if}

    <div class="gr-row">
      {#if !approvedIsCurrent}
        <button class="sh-btn sh-btn-primary" onclick={approve} disabled={busy || !body.trim()}>{$t('growth.outreach.approve')}</button>
      {/if}
      {#if body.trim()}
        <button class="sh-btn sh-btn-quiet" onclick={() => (editing = !editing)} aria-pressed={showEditor}>
          {showEditor ? $t('growth.customers.message.preview') : $t('growth.customers.message.edit')}
        </button>
      {/if}
    </div>

    {#if o}
      <details>
        <summary class="sh-section-label">{$t('growth.customers.message.another')}</summary>
        <div class="another"><AskClaude prompt={$t('growth.customers.prompt.write', names)} /></div>
      </details>
    {/if}

    <div id="send" class="send">
      <h3>{$t('growth.customers.send.title')}</h3>
      <ol class="how">
        {#each SEND_STEPS as s, i (s)}
          <li class:done={i < sendAt} class:now={i === sendAt}>
            <span class="num" aria-hidden="true">{i + 1}</span>
            <div>
              <strong>{$t(`growth.customers.send.${s}.title`)}</strong>
              <div class="gr-muted">{$t(`growth.customers.send.${s}.body`)}</div>
            </div>
          </li>
        {/each}
      </ol>
      {#if !o?.approved}<p class="gr-muted gr-small">{$t('growth.customers.send.afterApproval')}</p>{/if}
      <ContactSteps {prospect} {phoneDigits}>
        {#snippet also()}
          {#if prospect.email && o?.approved?.kind === 'email'}
            <p class="gr-muted gr-small">{$t('growth.customers.message.byClaude')}</p>
            <AskClaude prompt={$t('growth.customers.prompt.send', names)} />
          {/if}
        {/snippet}
      </ContactSteps>
    </div>
  {/if}
</section>

<style>
  .state {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    font-size: 14px;
    color: var(--sh-ink);
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--sh-warn);
    flex: none;
  }
  .state.ok .dot {
    background: var(--sh-ok-ink);
  }
  .letter {
    display: grid;
    gap: 10px;
    padding: 18px 20px;
    border-radius: var(--sh-radius);
    background: var(--sh-card-2);
    border: 1px solid var(--sh-line);
  }
  .letter-head {
    display: grid;
    gap: 4px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--sh-line);
    font-size: 13px;
    color: var(--sh-muted);
  }
  .letter-head strong {
    font-size: 16px;
    color: var(--sh-ink);
  }
  .letter-body {
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-size: 16px;
    line-height: 1.7;
    color: var(--sh-ink);
  }
  summary {
    cursor: pointer;
  }
  .another {
    margin-top: 8px;
  }
  .send {
    display: grid;
    gap: 12px;
    padding-top: 14px;
    border-top: 1px solid var(--sh-line);
  }
  .how {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 10px;
    font-size: 14px;
    color: var(--sh-ink);
  }
  .how li {
    display: flex;
    gap: 10px;
    align-items: flex-start;
  }
  .num {
    flex: none;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 13px;
    font-weight: 700;
    background: var(--sh-card-2);
    border: 1px solid var(--sh-line);
    color: var(--sh-muted);
  }
  .done .num {
    background: var(--sh-gold);
    border-color: var(--sh-gold);
    color: var(--sh-card);
  }
  .now .num {
    background: var(--sh-accent);
    border-color: var(--sh-accent);
    color: var(--sh-on-accent);
  }
</style>
