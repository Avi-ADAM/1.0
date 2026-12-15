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
  let busy = $state(false);
  let err = $state<string | null>(null);

  function load(k: OutreachKind) {
    kind = k;
    const a = o?.approved;
    const v = a && a.kind === k && a.lang === lang ? a : o?.variants.find((x) => x.kind === k && x.lang === lang);
    subject = v?.subject ?? '';
    body = v?.body ?? '';
  }
  // A draft or an approval that just arrived (from Claude, or another member) replaces the editor's text.
  $effect(() => {
    void `${o?.generatedAt}|${o?.approved?.approvedAt}`;
    untrack(() => {
      const next = o?.approved ?? o?.variants.find((v) => v.kind === kind) ?? o?.variants[0];
      if (!next) return;
      lang = next.lang;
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
  }
</script>

<section class="gr-card sh-card" aria-labelledby="gr-message-h">
  <h2 id="gr-message-h">{$t('growth.customers.message.title')}</h2>
  {#if err}<p class="gr-error" role="alert">{$t(errorKey(err))}</p>{/if}

  {#if closed}
    <p class="sh-chip sh-chip-warn-soft">{$t(`growth.outreach.closed.${prospect.stage}`)}</p>
    <p class="gr-muted">{$t('growth.customers.message.closedBody')}</p>
  {:else}
    {#if !o}<p class="gr-muted">{$t('growth.customers.message.empty')}</p>{/if}
    <AskClaude prompt={$t('growth.customers.prompt.write', names)} primary={!o && !!prospect.research} />

    <div class="gr-between">
      <div class="sh-seg" role="group" aria-label={$t('growth.outreach.variants')}>
        {#each kinds as k (k)}
          <button type="button" aria-pressed={kind === k} onclick={() => load(k)}>{$t(`growth.outreach.kind.${k}`)}</button>
        {/each}
      </div>
      <select class="sh-input" bind:value={lang} onchange={pickLang} aria-label={$t('growth.form.lang')}>
        {#each CODES as l (l)}<option value={l}>{NATIVE_NAMES[l]}</option>{/each}
      </select>
    </div>
    {#if kind === 'email'}
      <label class="sh-field">{$t('growth.outreach.subject')}<input class="sh-input" bind:value={subject} maxlength="200" dir="auto" /></label>
    {/if}
    <label class="sh-field">
      {$t('growth.outreach.body')}
      <textarea class="sh-input gr-textarea" rows="10" bind:value={body} maxlength="3000" dir="auto"></textarea>
    </label>
    <div class="gr-row">
      {#if approvedIsCurrent}
        <span class="sh-chip sh-chip-ok">{$t('growth.outreach.approved')}</span>
      {:else}
        <button class="sh-btn sh-btn-primary" onclick={approve} disabled={busy || !body.trim()}>{$t('growth.outreach.approve')}</button>
      {/if}
    </div>

    <ContactSteps {prospect} {phoneDigits}>
      {#snippet also()}
        {#if prospect.email && o?.approved?.kind === 'email'}
          <p class="gr-muted gr-small">{$t('growth.customers.message.byClaude')}</p>
          <AskClaude prompt={$t('growth.customers.prompt.send', names)} />
        {/if}
      {/snippet}
    </ContactSteps>
  {/if}
</section>
