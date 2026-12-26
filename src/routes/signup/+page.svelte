<script>
  import '$lib/styles/onboard.css';
  import { tick, untrack } from 'svelte';
  import { enhance } from '$app/forms';
  import { pushState } from '$app/navigation';
  import { page } from '$app/state';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
  import DeclarationScroll from '$lib/components/declaration/DeclarationScroll.svelte';
  import WaxCheck from '$lib/components/declaration/WaxCheck.svelte';
  import JourneyStrip from '$lib/components/onboard/JourneyStrip.svelte';
  import Plaque from '$lib/components/onboard/Plaque.svelte';
  import LangSwitch from '$lib/components/onboard/LangSwitch.svelte';
  import { t } from '$lib/translations';
  import { track } from '$lib/analytics/track.js';
  import { DECLARATION_VERSION } from '$lib/declaration/version.js';

  /**
   * One form, two screens. The details come first; the declaration then has a
   * screen of its own, with the person's name in it and one button, and that
   * button is what opens the account (see +page.server.js).
   *
   * The details stay in the document while the declaration is on screen, so a
   * password manager sees the whole form when it is sent. The declaration is a
   * history entry (`page.state`), so the phone's Back returns to the details.
   *
   * @type {{ data: any, form: any }}
   */
  let { data, form } = $props();

  // What came with the visitor; from here on it is theirs to change.
  let displayName = $state(untrack(() => form?.name ?? data.prefill?.name ?? ''));
  let email = $state(untrack(() => form?.email ?? data.prefill?.email ?? ''));
  let password = $state('');
  let showPassword = $state(false);
  let loading = $state(false);
  /** A detail the browser itself found missing, before anything is sent. */
  let localError = $state('');

  let hasUppercase = $derived(/[A-Z]/.test(password));
  let hasDigit = $derived(/\d/.test(password));
  let hasSymbol = $derived(/[^A-Za-z0-9]/.test(password));
  let strength = $derived.by(() => {
    let s = 0;
    if (password.length >= 1) s++;
    if (password.length >= 8) s++;
    if (hasUppercase) s++;
    if (hasDigit || hasSymbol) s++;
    return s;
  });
  let emailValid = $derived(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()));

  /** Came to order something: three steps, not the six of the onboarding. */
  let short = $derived(data.concierge || data.meetings);
  /**
   * The worldwide agreement in the declaration. Signed on its own site: shown as
   * theirs, for as long as the email is the one they signed with. Anyone else
   * gets the empty checkbox.
   */
  let signed = $derived(!!data.signed && email.trim().toLowerCase() === data.signed.email);
  let worldwide = $derived(
    signed
      ? /** @type {const} */ ({ state: 'signed', at: data.signed.at, here: false })
      : data.worldwideOffer
        ? /** @type {const} */ ({ state: 'offer' })
        : null
  );
  /** Which way in, for the funnel (PLAN_CONVERSION_FUNNEL M2). */
  let door = $derived(data.agent ? 'agent' : data.concierge ? 'concierge' : data.meetings ? 'meetings' : 'main');

  const TRACK_LINE = /** @type {Record<string, string>} */ ({
    provider: 'home.amana.fromProvider',
    founder: 'home.amana.fromFounder',
    business: 'home.amana.fromBusiness',
    return: 'home.amana.fromReturn'
  });

  /** Refusals about a detail, and the field each one is about. */
  const FIELD = /** @type {Record<string, string>} */ ({
    nameRequired: 'displayName',
    nameTaken: 'displayName',
    missing: 'email',
    emailInvalid: 'email',
    emailTaken: 'email',
    weakPassword: 'password'
  });
  const ERROR_TEXT = /** @type {Record<string, string>} */ ({
    nameRequired: 'home.amana.errors.nameRequired',
    nameTaken: 'home.amana.errors.nameTaken',
    emailInvalid: 'home.amana.errors.emailInvalid',
    declaration: 'declaration.errDeclaration'
  });
  let errorKey = $derived(localError || form?.errorKey || '');
  let errorText = $derived(errorKey ? $t(ERROR_TEXT[errorKey] ?? `reg.signup.err.${errorKey}`) : '');

  function firstMissing() {
    if (!displayName.trim()) return 'nameRequired';
    if (!emailValid) return 'emailInvalid';
    if (password.length < 8 || !hasUppercase) return 'weakPassword';
    return '';
  }

  let onDeclaration = $derived(!!page.state.declaration && !firstMissing());

  /** The field to land on once the details are back on screen. */
  let returnTo = $state('');
  $effect(() => {
    if (page.state.declaration || !returnTo) return;
    focusOn(returnTo);
    returnTo = '';
  });

  /** @param {string} id */
  async function focusOn(id) {
    await tick();
    const el = document.getElementById(id);
    el?.focus({ preventScroll: true });
    if (id === 'declaration-title') window.scrollTo({ top: 0 });
    else el?.scrollIntoView({ block: 'center' });
  }

  function toDeclaration() {
    localError = firstMissing();
    if (localError) {
      track('signup_invalid', { field: localError.toLowerCase() });
      focusOn(FIELD[localError]);
      return;
    }
    form = null;
    track('declaration_view', { door });
    pushState('', { declaration: true });
    focusOn('declaration-title');
  }

  /** @type {import('$app/forms').SubmitFunction} */
  function submitting({ cancel }) {
    if (!onDeclaration) {
      cancel();
      toDeclaration();
      return;
    }
    if (loading) return cancel();
    loading = true;
    localError = '';
    track('signup_submit', { door });
    return async ({ result, update }) => {
      // Before update(): a redirect result navigates away inside it.
      if (result.type === 'redirect') track('signup_ok', { door });
      const refused = result.type === 'failure' ? String(result.data?.errorKey ?? 'unknown') : '';
      if (refused) track('signup_invalid', { field: refused.toLowerCase() });
      // Confirmed here and refused there: this tab was opened before the wording
      // changed, and only a fresh page can show today's.
      if (refused === 'declaration') return location.reload();
      await update({ reset: false });
      loading = false;
      // Something in the details: back to the screen where it can be changed.
      if (FIELD[refused]) {
        returnTo = FIELD[refused];
        history.back();
      }
    };
  }
</script>

<svelte:head>
  <title>{$t(onDeclaration ? 'declaration.pageTitle' : 'reg.signup.title')}{onDeclaration ? '' : ' · 1💗1'}</title>
  <link
    href="https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;600;700&family=Cinzel:wght@500;600;700&display=swap"
    rel="stylesheet"
  />
  <!-- Without scripts the two screens are one page, read top to bottom. -->
  <noscript>
    <style>
      .declaration-step[hidden] {
        display: flex !important;
      }
      .needs-js {
        display: none !important;
      }
    </style>
  </noscript>
</svelte:head>

{#snippet refusal()}
  {#if errorText}
    <p class="error-msg" id="signup-error" role="alert">{errorText}</p>
  {/if}
{/snippet}

<div class="onboard-root">
  <div class="screen">
    {#if short}
      <JourneyStrip
        stepIdx={onDeclaration ? 2 : 1}
        totalSteps={3}
        label={$t(onDeclaration ? 'declaration.step2of3' : 'declaration.step1of3')}
      />
    {:else}
      <JourneyStrip
        stepIdx={1}
        totalSteps={6}
        label={$t(onDeclaration ? 'declaration.journeyDeclaration' : 'declaration.journeyDetails')}
      />
    {/if}

    <form method="POST" class="signup" novalidate use:enhance={submitting}>
      {#if data.agent}<input type="hidden" name="agent" value={data.agent.token} />{/if}

      <div class="glass-card details" hidden={onDeclaration}>
        <div class="signup-lang-row" dir="ltr"><LangSwitch /></div>
        {#if data.signed}
          <div class="received" role="note">
            <WaxCheck size={40} />
            <p>
              <strong>{$t('declaration.worldwide.receivedTitle')}</strong>
              {$t('declaration.worldwide.received')}
            </p>
          </div>
        {/if}
        {#if data.agent}
          <p class="note" role="note">
            {$t('home.amana.agent.banner')}
            {#if data.agent.intent}<br />{$t(`home.amana.agent.intent.${data.agent.intent}`)}{/if}
          </p>
        {:else if data.agentExpired}
          <p class="note" role="note">{$t('home.amana.agent.errors.expired')}</p>
        {:else if data.track}
          <p class="note">{$t(TRACK_LINE[data.track])}</p>
        {/if}

        <Plaque
          title={$t('reg.signup.helloAnon')}
          sub={$t(
            data.concierge ? 'declaration.subConcierge' : data.meetings ? 'declaration.subMeetings' : 'declaration.sub'
          )}
        />

        <div class="fields">
          <div class="field">
            <label class="field-label" for="displayName"
              ><EntityIcon kind="person" size={14} /> {$t('home.amana.form.nameLabel')}</label
            >
            <input
              id="displayName"
              name="displayName"
              class="input"
              bind:value={displayName}
              autocomplete="name"
              maxlength="80"
              required
              aria-invalid={FIELD[errorKey] === 'displayName' || undefined}
              aria-describedby={errorText ? 'signup-error' : undefined}
            />
          </div>

          <div class="field">
            <label class="field-label" for="email"><EntityIcon kind="mail" size={14} /> {$t('reg.signup.email')}</label>
            <div class="input-wrap" class:valid={emailValid}>
              <input
                id="email"
                type="email"
                name="email"
                bind:value={email}
                placeholder="you@email.com"
                autocomplete="username"
                class="input"
                dir="ltr"
                required
                aria-invalid={FIELD[errorKey] === 'email' || undefined}
                aria-describedby={[errorText && 'signup-error', data.signed && 'signed-email'].filter(Boolean).join(' ') ||
                  undefined}
              />
              {#if emailValid}
                <span class="input-icon" aria-hidden="true">✓</span>
              {/if}
            </div>
            {#if data.signed}
              <p class="hint" id="signed-email">
                {$t(`declaration.worldwide.${signed ? 'sameEmail' : 'otherEmail'}`)}
              </p>
            {/if}
          </div>

          <div class="field">
            <label class="field-label" for="password"
              ><EntityIcon kind="key" size={14} /> {$t('reg.signup.password')}</label
            >
            <div class="input-wrap">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                bind:value={password}
                placeholder={$t('reg.signup.passwordPlaceholder')}
                autocomplete="new-password"
                class="input"
                required
                aria-invalid={FIELD[errorKey] === 'password' || undefined}
                aria-describedby="password-reqs"
              />
              <button
                type="button"
                class="input-icon btn-eye"
                onclick={() => (showPassword = !showPassword)}
                aria-pressed={showPassword}
                aria-label={$t('reg.signup.showPassword')}
              >
                <EntityIcon kind={showPassword ? 'conceal' : 'reveal'} size={16} />
              </button>
            </div>

            <div class="strength-bar" aria-hidden="true">
              {#each [1, 2, 3, 4] as i (i)}
                <div class="s-seg" class:lit={strength >= i} data-level={i}></div>
              {/each}
            </div>
            <div class="reqs" id="password-reqs">
              <span class:ok={password.length >= 8}>{password.length >= 8 ? '✓' : '◯'} {$t('reg.signup.req8')}</span>
              <span>·</span>
              <span class:ok={hasUppercase}>{hasUppercase ? '✓' : '◯'} {$t('reg.signup.reqUpper')}</span>
              <span>·</span>
              <span class:ok={hasDigit}>{hasDigit ? '✓' : '◯'} {$t('reg.signup.reqDigit')}</span>
              <span>·</span>
              <span class:ok={hasSymbol}>{hasSymbol ? '✓' : '◯'} {$t('reg.signup.reqSymbol')}</span>
            </div>
          </div>

          {#if !onDeclaration}{@render refusal()}{/if}

          <button type="submit" class="btn btn-key submit-btn needs-js">
            <span>{$t('declaration.next')}</span>
          </button>
          <p class="next-note">{$t('declaration.nextNote')}</p>

          <div class="terms">
            <!-- A new tab, so reading them does not lose the password typed here. -->
            {$t('reg.signup.termsBefore')}<a href="/terms" target="_blank" rel="noopener">{$t('reg.signup.terms')}</a
            >{$t('reg.signup.termsMid')}<a href="/privacy" target="_blank" rel="noopener">{$t('reg.signup.privacy')}</a
            >{$t('reg.signup.termsAfter')}
          </div>

          <div class="footer">
            {$t('reg.signup.haveAccount')} <a href="/login" class="link">{$t('reg.signup.login')}</a>
          </div>
        </div>
      </div>

      <div class="declaration-step" hidden={!onDeclaration}>
        <DeclarationScroll name={displayName.trim()} {worldwide}>
          {#if onDeclaration}{@render refusal()}{/if}
          <button type="submit" name="declaration" value={DECLARATION_VERSION} class="declaration-confirm" disabled={loading}>
            {loading ? $t('reg.signup.wait') : $t('declaration.confirm')}
          </button>
        </DeclarationScroll>
        <button type="button" class="declaration-aside needs-js" onclick={() => history.back()} disabled={loading}>
          {$t('declaration.back')}
        </button>
      </div>
    </form>
  </div>
</div>

<style>
  .signup {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  /* The class sets a display, which would otherwise win over `hidden`. */
  .details[hidden],
  .declaration-step[hidden] {
    display: none;
  }
  .details {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }
  .declaration-step {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }
  .signup-lang-row {
    width: 100%;
    display: flex;
    justify-content: center;
  }
  .fields {
    width: 100%;
    max-width: 360px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .note {
    margin: 0;
    padding: 10px 14px;
    border-radius: 14px;
    border: 1px solid rgba(218, 165, 32, 0.55);
    background: rgba(255, 215, 0, 0.1);
    color: #5c4300;
    font-size: 14px;
    line-height: 1.5;
    text-align: center;
  }
  /* The signature they came with, before anything is asked of them. */
  .received {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    max-width: 360px;
    padding: 12px 14px;
    border: 1.5px solid #b3005a;
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.7);
    color: #4f3a1c;
    font-size: 15px;
    line-height: 1.5;
    text-align: start;
  }
  .received p {
    margin: 0;
  }
  .received strong {
    color: #8f0047;
  }
  .hint {
    margin: 0;
    font-size: 13px;
    line-height: 1.45;
    color: #6b4e00;
  }
  .input-wrap {
    position: relative;
  }
  .input-wrap .input {
    padding-inline-end: 44px;
  }
  .input-icon {
    position: absolute;
    inset-inline-end: 12px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 0.95rem;
    color: #9a6b10;
    pointer-events: none;
  }
  .btn-eye {
    inset-inline-end: 0;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    background: none;
    border: none;
    cursor: pointer;
    pointer-events: all;
  }
  .strength-bar {
    display: flex;
    gap: 4px;
    margin-top: 4px;
  }
  .s-seg {
    flex: 1;
    height: 4px;
    border-radius: 99px;
    background: rgba(218, 165, 32, 0.18);
    transition: background 0.3s;
  }
  .s-seg.lit[data-level='1'] {
    background: #ef4444;
  }
  .s-seg.lit[data-level='2'] {
    background: #f97316;
  }
  .s-seg.lit[data-level='3'] {
    background: linear-gradient(90deg, #02ffbb, #ffd700);
  }
  .s-seg.lit[data-level='4'] {
    background: linear-gradient(90deg, #02ffbb, #22c55e);
  }
  .reqs {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
    font-size: 11px;
    color: #7a5e00;
  }
  .reqs .ok {
    color: #035a3e;
    font-weight: 700;
  }
  .error-msg {
    padding: 9px 13px;
    background: #fdecec;
    border: 1px solid rgba(239, 68, 68, 0.4);
    border-radius: 10px;
    font-size: 14px;
    color: #b91c1c;
    text-align: center;
    margin: 0;
  }
  .submit-btn {
    width: 100%;
    max-width: 260px;
    align-self: center;
    margin-top: 6px;
    padding: 13px 22px;
    font-size: 16px;
  }
  .next-note {
    margin: 0;
    font-size: 13px;
    line-height: 1.5;
    text-align: center;
    color: #6b4e00;
  }
  .terms {
    font-size: 12px;
    color: #7a5e00;
    text-align: center;
    line-height: 1.55;
  }
  .terms a {
    color: inherit;
    text-decoration: underline;
  }
  .footer {
    text-align: center;
    font-size: 13px;
    color: #7a5e00;
  }
  .link {
    color: var(--pink-deep, #c8155f);
    font-weight: 700;
    text-decoration: underline;
  }
</style>
