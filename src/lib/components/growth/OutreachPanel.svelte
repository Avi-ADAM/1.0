<script lang="ts">
  import { untrack } from 'svelte';
  import { t } from '$lib/translations';
  import { errorKey, runGrowth } from '$lib/growth/client';
  import { asLang } from '$lib/growth/prospect';
  import { isClosed } from '$lib/growth/stages';
  import {
    GROWTH_LANGS,
    OUTREACH_KINDS,
    type GrowthLang,
    type OutreachKind,
    type Prospect
  } from '$lib/growth/types';
  import ContactSteps from './ContactSteps.svelte';
  import OriginBadge from './OriginBadge.svelte';

  /**
   * Outreach and onboarding (§6, §7). Draft → the operator edits and approves
   * one message → the owner's review link → the operator sends it from their
   * own WhatsApp or mail, and only then says so. Nothing on this panel sends.
   */
  let { prospect, phoneDigits }: { prospect: Prospect; phoneDigits: string | null } = $props();

  let closed = $derived(isClosed(prospect.stage));
  let o = $derived(prospect.outreach);
  // Chosen once per business (the page keys this panel by id); a refresh must not undo the operator's pick.
  let lang = $state<GrowthLang>(
    untrack(() => asLang(prospect.outreach?.approved?.lang ?? prospect.outreach?.variants[0]?.lang, prospect.lang))
  );
  let kind = $state<OutreachKind>('friendly');
  let subject = $state('');
  let body = $state('');
  let busy = $state(false);
  let err = $state<string | null>(null);

  /** Load the chosen variant into the editor (the approved one when it is that kind). */
  function load(k: OutreachKind) {
    kind = k;
    const a = o?.approved;
    const v = a && a.kind === k ? a : o?.variants.find((x) => x.kind === k && x.lang === lang);
    subject = v?.subject ?? '';
    body = v?.body ?? '';
  }
  // Re-load the editor when a new draft or approval arrives, or the language changes — not on every keystroke.
  $effect(() => {
    void `${o?.generatedAt}|${o?.approved?.approvedAt}|${lang}`;
    untrack(() => load(o?.approved && o.approved.lang === lang ? o.approved.kind : kind));
  });

  let link = $derived(prospect.onboarding ? (prospect.onboarding.manageUrl ?? prospect.onboarding.receiveUrl ?? prospect.onboarding.signupUrl ?? null) : null);
  let approvedIsCurrent = $derived(!!o?.approved && o.approved.kind === kind && o.approved.body === body && (o.approved.subject ?? '') === subject);

  async function call(key: string, params: Record<string, unknown>) {
    busy = true;
    err = null;
    const r = await runGrowth(key, { id: prospect.id, ...params });
    busy = false;
    if (r.ok === false) err = (r as Extract<typeof r, { ok: false }>).code;
    return r.ok;
  }
</script>

<section class="gr-card sh-card" aria-labelledby="gr-outreach-h">
  <h2 id="gr-outreach-h">{$t('growth.outreach.title')}</h2>
  {#if err}<p class="gr-error" role="alert">{$t(errorKey(err))}</p>{/if}

  {#if closed}
    <p class="sh-chip sh-chip-warn-soft">{$t(`growth.outreach.closed.${prospect.stage}`)}</p>
    <p class="gr-muted">{$t('growth.outreach.closedBody')}</p>
  {:else}
    <!-- 1. draft -->
    <div class="gr-row">
      <label class="sh-field">
        {$t('growth.form.lang')}
        <select class="sh-input" bind:value={lang}>
          {#each GROWTH_LANGS as l (l)}<option value={l}>{$t(`growth.lang.${l}`)}</option>{/each}
        </select>
      </label>
      <button class="sh-btn {o ? 'sh-btn-quiet' : 'sh-btn-primary'}" onclick={() => call('growthOutreach', { mode: 'generate', lang })} disabled={busy}>
        {busy ? $t('growth.common.working') : o ? $t('growth.outreach.regenerate') : $t('growth.outreach.generate')}
      </button>
    </div>
    {#if !prospect.profile?.approvedAt}<p class="gr-muted gr-small">{$t('growth.outreach.needsProfile')}</p>{/if}

    {#if o}
      <div class="sh-seg" role="group" aria-label={$t('growth.outreach.variants')}>
        {#each OUTREACH_KINDS as k (k)}
          <button aria-pressed={kind === k} onclick={() => load(k)}>{$t(`growth.outreach.kind.${k}`)}</button>
        {/each}
      </div>
      {@const v = o.variants.find((x) => x.kind === kind && x.lang === lang)}
      {#if v}
        <p class="gr-row gr-small">
          {#if v.origin === 'template'}<span class="sh-chip sh-chip-muted">{$t('growth.outreach.origin.template')}</span>{:else}<OriginBadge origin={v.origin} />{/if}
        </p>
      {/if}
      {#if kind === 'email'}
        <label class="sh-field">{$t('growth.outreach.subject')}<input class="sh-input" bind:value={subject} dir="auto" /></label>
      {/if}
      <label class="sh-field">
        {$t('growth.outreach.body')}
        <textarea class="sh-input gr-textarea" rows="10" bind:value={body} dir="auto"></textarea>
      </label>
      <p class="gr-muted gr-small">{$t('growth.outreach.linkHint', { token: '{{link}}' })}</p>
      <div class="gr-row">
        {#if approvedIsCurrent}
          <span class="sh-chip sh-chip-ok">{$t('growth.outreach.approved')}</span>
        {:else}
          <button
            class="sh-btn sh-btn-primary"
            onclick={() => call('growthOutreach', { mode: 'approve', kind, lang, subject, body })}
            disabled={busy || !body.trim() || !prospect.profile?.approvedAt}>{$t('growth.outreach.approve')}</button
          >
        {/if}
      </div>
    {/if}

    <!-- 2. the owner's link -->
    <h3>{$t('growth.onboarding.title')}</h3>
    {#if prospect.onboarding}
      {@const ob = prospect.onboarding}
      <ul class="gr-list gr-small">
        {#if ob.previewUrl}<li>{$t('growth.onboarding.preview')}: <a class="gr-link" href={ob.previewUrl} target="_blank" rel="noopener noreferrer">{ob.previewUrl}</a></li>{/if}
        {#if link}<li>{$t('growth.onboarding.manage')}: <a class="gr-link" href={link} target="_blank" rel="noopener noreferrer">{link}</a></li>{/if}
        <li class="gr-muted">{$t('growth.onboarding.expires', { date: new Date(ob.expiresAt).toLocaleDateString() })} · {ob.email}</li>
        {#if ob.hasAccount}<li class="gr-muted">{$t('growth.onboarding.hasAccount')}</li>{/if}
        {#if ob.rikmaId}
          <li><strong>{$t('growth.onboarding.rikmaCreated', { date: new Date(ob.rikmaCreatedAt ?? ob.claimedAt ?? ob.preparedAt).toLocaleDateString() })}</strong> · <a class="gr-link" href={`/moach/${ob.rikmaId}`}>{$t('growth.onboarding.openRikma')}</a></li>
          <li>
            {#if ob.activityCheck}
              {@const ac = ob.activityCheck}
              <span class={ac.active ? '' : 'gr-muted'}
                >{$t(ac.active ? 'growth.active.yes' : 'growth.active.no', { products: ac.products, sales: ac.sales, proposals: ac.proposals, days: ac.days })}</span
              >
              <span class="gr-muted"> · {$t('growth.active.checkedAt', { date: new Date(ac.checkedAt).toLocaleDateString() })}</span>
            {:else}
              <span class="gr-muted">{$t('growth.active.never')}</span>
            {/if}
            <button class="sh-btn sh-btn-quiet" onclick={() => call('growthCheckActive', {})} disabled={busy}>{$t('growth.active.check')}</button>
          </li>
        {:else if ob.claimedAt}
          <li><strong>{$t('growth.onboarding.claimed', { date: new Date(ob.claimedAt).toLocaleDateString() })}</strong></li>
        {/if}
      </ul>
    {:else}
      <p class="gr-muted gr-small">{$t('growth.onboarding.body')}</p>
    {/if}
    <div class="gr-row">
      <button
        class="sh-btn sh-btn-outline"
        onclick={() => call('growthPrepareOnboarding', {})}
        disabled={busy || !prospect.profile?.approvedAt || !prospect.email}
        >{prospect.onboarding ? $t('growth.onboarding.renew') : $t('growth.onboarding.prepare')}</button
      >
      {#if !prospect.email}<span class="gr-muted gr-small">{$t('growth.errors.EMAIL_REQUIRED')}</span>{/if}
    </div>

    <!-- 3–4. send by the operator, what they said, when to come back -->
    <ContactSteps {prospect} {phoneDigits} {link} noLinkNote />
  {/if}
</section>
