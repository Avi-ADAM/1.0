<script>
  import { enhance } from '$app/forms';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
  import { fly, scale } from 'svelte/transition';
  import { quintOut } from 'svelte/easing';
  import { onMount } from 'svelte';
  import ScreenFrame from '$lib/components/onboard/ScreenFrame.svelte';
  import JourneyStrip from '$lib/components/onboard/JourneyStrip.svelte';
  import Plaque from '$lib/components/onboard/Plaque.svelte';
  import LangSwitch from '$lib/components/onboard/LangSwitch.svelte';
  import { t } from '$lib/translations';
  import { hasConciergeIntentCookie } from '$lib/concierge/regIntent.js';
  import { track } from '$lib/analytics/track.js';

  /** @type {{ data: any, form: any }} */
  let { data, form } = $props();

  let email = $state('');
  let password = $state('');
  let emailPrefilled = $state(false);
  let displayName = $state('');
  let showPassword = $state(false);
  let loading = $state(false);
  /** Came to order something: three steps, not the six of the onboarding. */
  let concierge = $state(false);

  onMount(() => {
    concierge = hasConciergeIntentCookie(document.cookie);
    const cookies = document.cookie.split('; ');
    const emailMatch = cookies.find((r) => r.startsWith('email='));
    if (emailMatch) {
      email = decodeURIComponent(emailMatch.split('=')[1]);
      emailPrefilled = true;
    }
    const unMatch = cookies.find((r) => r.startsWith('un='));
    if (unMatch) {
      displayName = decodeURIComponent(unMatch.split('=')[1]);
    }
  });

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
  /** Which way in, for the funnel (PLAN_CONVERSION_FUNNEL M2). */
  let door = $derived(concierge ? 'concierge' : data?.meetings ? 'meetings' : 'main');
  let emailValid = $derived(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
  let canSubmit = $derived(emailValid && password.length >= 8 && hasUppercase);
</script>

<svelte:head>
  <title>{$t('reg.signup.title')} · 1💗1</title>
  <link
    href="https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;600;700&family=Cinzel:wght@500;600;700&display=swap"
    rel="stylesheet"
  />
</svelte:head>

<ScreenFrame>
  {#snippet journey()}
    {#if concierge || data?.meetings}
      <JourneyStrip
        stepIdx={2}
        totalSteps={3}
        label={$t('madeForYou.reg.stepSignup')}
      />
    {:else}
      <JourneyStrip stepIdx={1} totalSteps={6} label={$t('reg.signup.journey')} />
    {/if}
  {/snippet}

  <div class="content" in:scale={{ duration: 600, opacity: 0.5, start: 0.96, easing: quintOut }}>
    <div class="signup-lang-row" dir="ltr"><LangSwitch /></div>
    <Plaque
      title={displayName
        ? $t('reg.signup.helloName', { name: displayName })
        : $t('reg.signup.helloAnon')}
      sub={concierge
        ? $t('madeForYou.reg.signupSub')
        : data?.meetings
          ? $t('reg.signup.meetingsSub')
          : $t('reg.signup.sub')}
    />

    <form
      method="POST"
      use:enhance={() => {
        loading = true;
        track('signup_submit', { door });
        return async ({ result, update }) => {
          // Before update(): a redirect result navigates away inside it.
          if (result.type === 'redirect') track('signup_ok', { door });
          else if (result.type === 'failure') {
            track('signup_invalid', { field: String(result.data?.errorKey ?? 'unknown').toLowerCase() });
          }
          await update();
          loading = false;
        };
      }}
      class="form"
    >
      <input type="hidden" name="displayName" value={displayName} />

      <div class="field">
        <label class="field-label" for="email"><EntityIcon kind="mail" size={14} /> {$t('reg.signup.email')}</label>
        <div class="input-wrap" class:valid={emailValid && email.length > 0}>
          <input
            id="email"
            type="email"
            name="email"
            bind:value={email}
            placeholder="you@email.com"
            autocomplete="username"
            class="input"
            class:prefilled={emailPrefilled}
            readonly={emailPrefilled}
            dir="ltr"
          />
          {#if emailValid && email.length > 0}
            <span class="input-icon">✓</span>
          {/if}
        </div>
      </div>

      <div class="field">
        <label class="field-label" for="password"><EntityIcon kind="key" size={14} /> {$t('reg.signup.password')}</label>
        <div class="input-wrap">
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            bind:value={password}
            placeholder={$t('reg.signup.passwordPlaceholder')}
            autocomplete="new-password"
            class="input"
          />
          <button
            type="button"
            class="input-icon btn-eye"
            onmousedown={() => (showPassword = true)}
            onmouseup={() => (showPassword = false)}
            onmouseleave={() => (showPassword = false)}
            aria-label={$t('reg.signup.showPassword')}
          >
            <EntityIcon kind={showPassword ? 'conceal' : 'reveal'} size={16} />
          </button>
        </div>

        <div class="strength-bar">
          {#each [1, 2, 3, 4] as i (i)}
            <div class="s-seg" class:lit={strength >= i} data-level={i}></div>
          {/each}
        </div>
        <div class="reqs">
          <span class:ok={password.length >= 8}>{password.length >= 8 ? '✓' : '◯'} {$t('reg.signup.req8')}</span>
          <span>·</span>
          <span class:ok={hasUppercase}>{hasUppercase ? '✓' : '◯'} {$t('reg.signup.reqUpper')}</span>
          <span>·</span>
          <span class:ok={hasDigit}>{hasDigit ? '✓' : '◯'} {$t('reg.signup.reqDigit')}</span>
          <span>·</span>
          <span class:ok={hasSymbol}>{hasSymbol ? '✓' : '◯'} {$t('reg.signup.reqSymbol')}</span>
        </div>
      </div>

      {#if form?.errorKey || form?.error}
        <p class="error-msg" in:fly={{ y: -6, duration: 300 }}>{form.errorKey ? $t(`reg.signup.err.${form.errorKey}`) : form.error}</p>
      {/if}

      {#if data?.pledge}
        <!-- What opening the account means here. Not a second signature: the
             button below is the consent (see `pledge` in +page.server.js). -->
        <div class="pledge" id="signup-pledge">
          <strong>{$t('reg.signup.pledgeTitle')}</strong>
          <p>
            {displayName
              ? $t('reg.signup.pledge', { name: displayName })
              : $t('reg.signup.pledgeAnon')}
          </p>
        </div>
      {/if}

      <button
        type="submit"
        class="btn btn-key submit-btn"
        disabled={!canSubmit || loading}
        aria-describedby={data?.pledge ? 'signup-pledge' : undefined}
      >
        {#if loading}
          <span class="spin">⟳</span> {$t('reg.signup.wait')}
        {:else}
          <span>{$t('reg.signup.submit')}</span>
          <EntityIcon kind="key" size={17} />
        {/if}
      </button>

      <div class="terms">
        <!-- A new tab, so reading them does not lose the password typed here. -->
        {$t('reg.signup.termsBefore')}<a href="/terms" target="_blank" rel="noopener"
          >{$t('reg.signup.terms')}</a
        >{$t('reg.signup.termsMid')}<a href="/privacy" target="_blank" rel="noopener"
          >{$t('reg.signup.privacy')}</a
        >{$t('reg.signup.termsAfter')}<br />
        {$t('reg.signup.termsTime')}
      </div>

      <div class="footer">
        {$t('reg.signup.haveAccount')} <a href="/login" class="link">{$t('reg.signup.login')}</a>
      </div>
    </form>
  </div>
</ScreenFrame>

<style>
  .signup-lang-row {
    width: 100%;
    display: flex;
    justify-content: center;
  }
  .content {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    padding: 4px 8px;
  }
  .form {
    width: 100%;
    max-width: 360px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .input-wrap { position: relative; }
  .input-wrap .input { padding-inline-end: 36px; }
  .input.prefilled {
    background: rgba(255, 215, 0, 0.12);
    color: #9a6b10;
    border-color: rgba(218, 165, 32, 0.55);
    cursor: default;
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
    background: none;
    border: none;
    cursor: pointer;
    pointer-events: all;
    padding: 2px;
  }
  .strength-bar {
    display: flex; gap: 4px; margin-top: 4px;
  }
  .s-seg {
    flex: 1; height: 4px; border-radius: 99px;
    background: rgba(218, 165, 32, 0.18);
    transition: background 0.3s;
  }
  .s-seg.lit[data-level="1"] { background: #ef4444; }
  .s-seg.lit[data-level="2"] { background: #f97316; }
  .s-seg.lit[data-level="3"] { background: linear-gradient(90deg, #02ffbb, #ffd700); }
  .s-seg.lit[data-level="4"] { background: linear-gradient(90deg, #02ffbb, #22c55e); }
  .reqs {
    display: flex; gap: 4px; flex-wrap: wrap;
    font-size: 11px; color: #7a5e00;
  }
  .reqs .ok { color: #035a3e; font-weight: 700; }
  .error-msg {
    padding: 9px 13px;
    background: rgba(239, 68, 68, 0.1);
    border: 1px solid rgba(239, 68, 68, 0.3);
    border-radius: 10px;
    font-size: 13px;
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
  .pledge {
    padding: 11px 14px;
    border-radius: 14px;
    border: 1px solid rgba(218, 165, 32, 0.55);
    background: rgba(255, 215, 0, 0.1);
    color: #5c4300;
    text-align: center;
    line-height: 1.55;
  }
  .pledge strong {
    display: block;
    margin-bottom: 3px;
    font-size: 14.5px;
  }
  .pledge p {
    margin: 0;
    font-size: 13.5px;
  }
  .terms {
    font-size: 11.5px;
    color: #9a6b10;
    text-align: center;
    line-height: 1.55;
    margin-top: 4px;
  }
  .terms a {
    color: inherit;
    text-decoration: underline;
  }
  .footer {
    text-align: center;
    font-size: 12.5px;
    color: #9a6b10;
    margin-top: 4px;
  }
  .link {
    color: var(--pink-deep, #c8155f);
    font-weight: 700;
    text-decoration: underline;
  }
  .spin { display: inline-block; animation: ssp 1s linear infinite; }
  @keyframes ssp { to { transform: rotate(360deg); } }
</style>
