<script>
  import { SIGNUP_COUNTRIES, countryFromTyped } from '$lib/data/signupCountries.js';
  import { liUN } from '$lib/stores/liUN.js';
  import EntityIcon from '$lib/celim/icons/EntityIcon.svelte';
  import Canvas from '$lib/components/three/SafeCanvas.svelte';
  import Scene from './globu.svelte';
  import { locale, t, isRtl} from '$lib/translations';
  import { loveMapUrl } from '$lib/i18n/loveMap.js';
  import { goto } from '$app/navigation';
  import Maze from './maze.svelte';
  import MultiSelect from 'svelte-multiselect';
  import { userName } from '../../stores/store.js';
  import { email } from '../registration/email.js';
  import { contriesi } from '../registration/contries.js';
  import { fpval } from '../registration/fpval.js';
  import { regHelper } from '../../stores/regHelper.js';
  import { show } from '../registration/store-show.js';

  import Spinner from '$lib/celim/Spinner.svelte';
  import { fly, fade } from 'svelte/transition';
  import Tikun from './tikunolam.svelte';
  import TRan from './translatehe.svelte';
  import { onMount } from 'svelte';
  import { linkos } from '$lib/stores/linkos.js';
  import { useProgress } from '@threlte/extras';
  const { progress } = useProgress();
  import { Head } from 'svead';
  import { track } from '$lib/analytics/track.js';
  import { page } from '$app/state';

  $effect(() => {
    console.log('amana', $progress);
  });

  let title = $derived($t('home.amana.title'));
  let image = `https://res.cloudinary.com/love1/image/upload/v1640020897/cropped-PicsArt_01-28-07.49.25-1_wvt4qz.png`;
  let description = $derived($t('home.amana.description'));
  let url = 'https://www.1lev1.com/hascama';

  let fpp = [];
  let fppp = [];

  let error1 = null;

  // Check if user came back from agreement site
  let agreedToFullAgreement = $state(false);

  onMount(async () => {
    // Check URL parameters for agreement confirmation
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('agreed') === 'true') {
      agreedToFullAgreement = true;
      track('agreement_back');
    }

    const parseJSON = (resp) => (resp.json ? resp.json() : resp);
    const checkStatus = (resp) => {
      if (resp.status >= 200 && resp.status < 300) {
        return resp;
      }
      return parseJSON(resp).then((resp) => {
        throw resp;
      });
    };

    try {
      const res = await fetch('/api/chezin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: 'list' })
      })
        .then(checkStatus)
        .then(parseJSON);
      fppp = res.data.chezins;
      fpp = fppp.data.map((c) => c.attributes.name);
    } catch (e) {
      error1 = e;
    }
  });

  function find_contry_id(contry_name_arr) {
    var arr = [];
    for (let j = 0; j < contry_name_arr.length; j++) {
      for (let i = 0; i < country.length; i++) {
        if (
          country[i].heb === contry_name_arr[j] ||
          country[i].label === contry_name_arr[j]
        ) {
          arr.push(country[i].value);
        }
      }
    }
    return arr;
  }

  const country = SIGNUP_COUNTRIES;

  let nameuse = $state(false);
  // placeholder removed, used inline
  let erorim = $state({
    st: false,
    msg: '',
    msg2: '',
    msg1: 'baruch@1lev1.com',
    login: false
  });
  let selected = $state([]);
  /** What is typed in the country search box, picked from the list or not. */
  let locationSearch = $state('');

  /**
   * A country typed into the search box but never picked from the list
   * counted as "no country", and the form stopped there with the message far
   * below the screen it scrolled to. Every failed signature in Pulse (Dec 2026)
   * was that. When the typed text can only mean one country, take it.
   */
  function pickTypedCountry() {
    if (selected.length > 0) return;
    const hit = countryFromTyped(locationSearch);
    if (!hit) return;
    selected = [$locale === 'he' ? hit.heb : hit.label];
    locationSearch = '';
  }

  /**
   * Leaving the box with text still in it. Waits a moment, so a tap on an
   * option in the list (which also blurs the input) lands first and this
   * finds the country already picked.
   * @param {FocusEvent} event
   */
  function onLocationBlur(event) {
    const next = event.relatedTarget;
    if (next instanceof Node && locationField?.contains(next)) return;
    setTimeout(pickTypedCountry, 150);
  }

  /**
   * svelte-multiselect puts `role="searchbox"` on its outer div and gives that
   * div no accessible name, which axe-core reports as a WCAG 4.1.2 failure
   * (aria-input-field-name). The div takes no props we could name it through -
   * the component only forwards `class` and `style` to it - so the label is
   * applied here, from the wrapper, once the component has rendered.
   *
   * The `id="location"` passed to MultiSelect is the other half: it lands on
   * the real combobox input, which is what finally connects the existing
   * `<label for="location">` to the control the visitor actually types in.
   */
  let locationField = $state();
  $effect(() => {
    const box = locationField?.querySelector('[role="searchbox"]');
    if (box && !box.getAttribute('aria-label')) {
      box.setAttribute('aria-label', $t('home.amana.form.locationLabel'));
    }
  });
  let already = $state(false);
  let erorims = $state(false);
  let agreeToBasicTerms = $state(false);

  // Form state variables
  let formName = $state('');
  let formEmail = $state('');
  let formErrors = $state({ name: '', email: '', agreement: '' });
  let g = $state(false);
  import Close from '$lib/celim/close.svelte';
  import { animateScroll } from 'svelte-scrollto-element';
  import { sendError } from '$lib/func/send/senError.svelte';
  let meData = [];

  // Manual validation function
  function validate() {
    let valid = true;
    formErrors = { name: '', email: '', agreement: '' };

    if (!formName) {
      formErrors.name = $t('home.amana.errors.nameRequired');
      valid = false;
    }

    if (!formEmail || !/^[^@]+@[^@]+\.[^@]+$/.test(formEmail)) {
      formErrors.email = $t('home.amana.errors.emailInvalid');
      valid = false;
    }

    pickTypedCountry();
    if (selected.length < 1) {
      erorims = true;
      valid = false;
    } else {
      erorims = false;
    }

    if (!agreeToBasicTerms && !agreedToFullAgreement) {
      formErrors.agreement = $t('home.amana.errors.agreementRequired');
      valid = false;
    }

    return valid;
  }

  /**
   * The first field the form stopped on, for the `sign_invalid` funnel step.
   * Only the field's name leaves — never what was typed into it.
   */
  function firstInvalidField() {
    if (formErrors.name) return 'name';
    if (formErrors.email) return 'email';
    if (erorims) return 'country';
    if (formErrors.agreement) return 'terms';
    return 'other';
  }

  /** The control each `firstInvalidField()` answer points at. */
  const FIELD_ELEMENT_ID = {
    name: 'name',
    email: 'email',
    country: 'location',
    terms: 'agree-basic'
  };

  /**
   * Bring the field that stopped the form, and its message, into view and put
   * the cursor in it. Scrolling to the top of the page left the country and
   * terms messages below the fold, so visitors pressed again and again.
   * @param {string} field
   */
  function showInvalidField(field) {
    setTimeout(() => {
      const el = document.getElementById(FIELD_ELEMENT_ID[field] ?? '');
      if (!el) {
        animateScroll.scrollToTop();
        return;
      }
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus({ preventScroll: true });
    }, 0);
  }

  // Function to navigate to agreement site
  /** @param {'button' | 'infobox'} [from] */
  function goToAgreementSite(from = 'button') {
    track('agreement_out', { from });
    if (formName) sessionStorage.setItem('pendingName', formName);
    if (formEmail) sessionStorage.setItem('pendingEmail', formEmail);
    if (selected.length > 0)
      sessionStorage.setItem('pendingLocation', JSON.stringify(selected));

    const returnUrl = encodeURIComponent(
      // `lang` rides the way back too: the reader's language must survive the
      // round trip even when no cookie holds it (a `?lang=` link, a fresh tab).
      window.location.origin + `/hascama?agreed=true&lang=${$locale}`
    );

    let agreementUrl = `https://agreement.1lev1.com/hascama?return=${returnUrl}&lang=${$locale}&from=main`;
    if (formName) agreementUrl += `&name=${encodeURIComponent(formName)}`;
    if (formEmail) agreementUrl += `&email=${encodeURIComponent(formEmail)}`;
    if (selected.length > 0)
      agreementUrl += `&location=${encodeURIComponent(JSON.stringify(selected))}`;

    window.location.href = agreementUrl;
  }

  /**
   * A cookie with no `path`/`SameSite`/`Secure` is the first thing iOS Safari
   * and in-app browsers throw away. /api/chezin sets the same four values from
   * the server (see signupCookies.js) — these are the client-side mirror.
   */
  function setSignupCookie(name, value) {
    const expires = new Date(
      Date.now() + 1000 * 60 * 60 * 24 * 30
    ).toUTCString();
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${name}=${value}; expires=${expires}; path=/; SameSite=Lax${secure}`;
  }

  /** @param {string} name */
  function readSignupCookie(name) {
    const hit = document.cookie
      .split('; ')
      .find((c) => c.startsWith(`${name}=`));
    if (!hit) return '';
    const value = hit.slice(name.length + 1);
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }

  /**
   * Form submit handler.
   *
   * Svelte 5 has no `|preventDefault` modifier, so without this the browser
   * also runs its own GET submission and the signatory's name and email end up
   * in the URL (and in the Referer sent to every third-party asset on the
   * page). Called from <Scene onSubmit> too, with no event — hence `?.`.
   *
   * @param {SubmitEvent} [event]
   */
  async function handleSubmit(event) {
    event?.preventDefault();
    track('sign_try', { full: agreedToFullAgreement });
    nameuse = false;

    if (!validate()) {
      const field = firstInvalidField();
      track('sign_invalid', { field });
      showInvalidField(field);
      return;
    }

    const jjj = formName;
    const mail = formEmail.toLowerCase().trim();
    // The name on the list may be this browser's own earlier signature; the
    // server decides whether that one can carry on.
    const ownSignature =
      readSignupCookie('un') === jjj && readSignupCookie('email') === mail;
    if (fpp.includes(jjj) && !ownSignature) {
      track('sign_invalid', { field: 'taken' });
      nameuse = true;
      animateScroll.scrollToTop();
      return;
    }

    g = true;
    erorim.st = false;
    erorim.login = false;

    try {
      const response = await fetch('/api/chezin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          name: formName,
          email: mail,
          countries: find_contry_id(selected),
          publishedAt: new Date().toISOString(),
          fullAgreement: agreedToFullAgreement,
          source: 'main',
          lang: $locale
        })
      });

      const result = await response.json();

      if (result.alreadySigned) {
        track('sign_invalid', { field: 'already' });
        g = false;
        erorim.st = true;
        erorim.login = true;
        erorim.msg = $t('home.amana.errors.alreadySigned');
        sendError(
          'email already signed, no matching signature in this browser',
          '/amana.svelte',
          fetch
        );
        return;
      }

      if (result.errors) {
        throw new Error(result.errors[0].message);
      }

      meData = result?.data?.createChezin;
      const chezinId = meData?.data?.id;
      if (!chezinId) {
        throw new Error('createChezin returned no id');
      }

      const countries = find_contry_id(selected);
      setSignupCookie('email', mail);
      setSignupCookie('un', encodeURIComponent(formName));
      setSignupCookie('country', countries.join(','));
      setSignupCookie('fpval', chezinId);

      userName.set(formName);
      liUN.set(formName);
      email.set(mail);
      contriesi.set(countries);
      fpval.set(chezinId);
      linkos.set(
        `ref=true&id=${chezinId}&con=${countries}&un=${formName}&em=${mail}`
      );

      track('sign_ok', { full: agreedToFullAgreement });

      // The id also rides in the URL: /signup's load bounces back to /hascama
      // when it finds no `fpval`, and the cookie does not always survive.
      // Only once we are actually there do we tear this screen down — if the
      // navigation fails the form (and its error box) has to stay standing.
      await goto(
        `/signup?fp=${encodeURIComponent(chezinId)}` +
          `&un=${encodeURIComponent(formName)}` +
          `&con=${encodeURIComponent(countries.join(','))}`
      );

      g = false;
      already = true;
      regHelper.set(1);
    } catch (error) {
      g = false;
      already = false;
      erorim.st = true;
      if (!error.response) {
        erorim.msg = $t('home.amana.errors.serverSleep');
        // JSON.stringify(new Error('x')) is "{}": the message is not enumerable.
        sendError(
          error?.message || (JSON.stringify(error) ?? null),
          '/amana.svelte',
          fetch
        );
      } else {
        erorim.msg = $t('common.errorDetail', {
          message: error.response.data.message,
          code: error.response.data.statusCode
        });
        sendError(erorim.msg, '/amana.svelte', fetch);
      }
    }
  }

  let isOpen = $state(false);
  let isMazeOpen = $state(false);
  let a = $state(0);

  function sell() {
    isOpen = true;
    a = 0;
  }
  function info() {
    isMazeOpen = true;
  }
  function tr() {
    isOpen = true;
    a = 4;
  }
  const closer = () => {
    isOpen = false;
    isMazeOpen = false;
    a = 0;
  };
  function done() {
    a = 1;
  }
  function erore() {
    a = 3;
  }
  function erorer() {
    a = 5;
  }

  // Restore form data when returning from agreement site
  onMount(() => {
    if (agreedToFullAgreement) {
      const savedName = sessionStorage.getItem('pendingName');
      const savedEmail = sessionStorage.getItem('pendingEmail');
      const savedLocation = sessionStorage.getItem('pendingLocation');

      if (savedName) formName = savedName;
      if (savedEmail) formEmail = savedEmail;
      if (savedLocation) selected = JSON.parse(savedLocation);

      sessionStorage.removeItem('pendingName');
      sessionStorage.removeItem('pendingEmail');
      sessionStorage.removeItem('pendingLocation');
    }
  });
</script>

<Head {title} {description} {image} {url} />

{#if isOpen || isMazeOpen}
  <div
    class="premium-modal-overlay"
    onclick={closer}
    onkeydown={(e) => e.key === 'Escape' && closer()}
    role="button"
    tabindex="-1"
    aria-label={$t('common.close')}
    transition:fade={{ duration: 300 }}
  >
    <div
      class="premium-modal-card"
      class:maze-wide={isMazeOpen}
      onclick={(e) => e.stopPropagation()}
      onkeydown={(e) => e.stopPropagation()}
      role="presentation"
      transition:fly={{ y: 50, duration: 600, opacity: 0 }}
    >
      <button class="premium-close-btn" onclick={closer} aria-label={$t('common.close')}>
        <Close />
      </button>

      <div class="premium-modal-content" dir={$isRtl ? 'rtl' : 'ltr'}>
        {#if isMazeOpen}
          <div class="maze-scroll-area">
            <Maze />
          </div>
        {:else if a == 0}
          <Tikun onDone={done} onErore={erore} />
        {:else if a == 4}
          <TRan onDone={done} onErore={erorer} />
        {:else if a == 1}
          <div class="status-view success">
            <div class="status-icon"><EntityIcon kind="wish" size={20} /></div>
            <h3>{$t('home.amana.status.successTitle')}</h3>
            <p>{$t('home.amana.status.successMessage')}</p>
            <button class="action-btn-p" onclick={closer}
              >{$t('home.amana.common.close')}</button
            >
          </div>
        {:else if a == 2}
          <div class="status-view loading">
            <Spinner size="lg" />
            <h3>{$t('home.amana.status.loading')}</h3>
          </div>
        {:else if a == 3 || a == 5}
          <div class="status-view error">
            <div class="status-icon"><EntityIcon kind="close" size={20} /></div>
            <h3>{$t('home.amana.status.errorTitle')}</h3>
            <p>{$t('home.amana.status.errorMessage')}</p>
            <button
              class="action-btn-p retry"
              onclick={() => (a = a == 3 ? 0 : 4)}
            >
              {$t('home.amana.common.tryAgain')}
            </button>
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}

<!-- Main Container -->
<div class="page-container" dir={$isRtl ? 'rtl' : 'ltr'}>
  <!-- Background Elements -->
  <div class="bg-gradient"></div>
  <div class="bg-orbs">
    <div class="orb orb-1"></div>
    <div class="orb orb-2"></div>
    <div class="orb orb-3"></div>
  </div>

  <!-- Main Content -->
  <div class="content-wrapper">
    {#if already == false}
      <div class="glass-card" in:fly={{ y: 50, duration: 800, delay: 200 }}>
        <!-- Header -->
        <div class="card-header">
          <div class="logo-heart">💗</div>
          <div class="logo-section">
            <h1 class="title">{$t('home.amana.headerTitle')}</h1>
          </div>
          <p class="subtitle">{$t('home.amana.headerSubtitle')}</p>
        </div>

        <!-- Agreement Badge (if came from agreement site) -->
        {#if agreedToFullAgreement}
          <div class="agreement-badge" in:fade={{ duration: 500 }}>
            <div class="badge-icon">✓</div>
            <span>{$t('home.amana.agreedFull')}</span>
          </div>
        {/if}

        <!-- Form -->
        <form class="registration-form" onsubmit={handleSubmit}>
          <!-- Name Field -->
          <div class="form-group">
            <label for="name" class="form-label">
              <span class="label-icon"><EntityIcon kind="person" size={14} /></span>
              {$t('home.amana.form.nameLabel')}
            </label>
            <input
              id="name"
              name="name"
              type="text"
              class="form-input"
              placeholder={$t('home.amana.form.namePlaceholder')}
              bind:value={formName}
              class:error={formErrors.name || nameuse}
            />
            {#if formErrors.name}
              <span class="error-msg">{formErrors.name}</span>
            {/if}
            {#if nameuse}
              <span class="error-msg">{$t('home.amana.errors.nameTaken')}</span>
            {/if}
          </div>

          <!-- Location Field -->
          <div class="form-group">
            <label for="location" class="form-label">
              <span class="label-icon"><EntityIcon kind="world" size={14} /></span>
              {$t('home.amana.form.locationLabel')}
            </label>
            <div class="multiselect-wrapper" bind:this={locationField}>
              <MultiSelect
                bind:selected
                bind:searchText={locationSearch}
                closeDropdownOnSelect={true}
                onblur={onLocationBlur}
                id="location"
                outerDivClass="custom-multiselect-outer"
                inputClass="custom-multiselect-input"
                liSelectedClass="custom-multiselect-selected"
                liOptionClass="custom-multiselect-option"
                ulOptionsClass="custom-multiselect-options"
                --sms-options-bg={'rgba(30, 25, 55, 0.98)'}
                --sms-active-color={'rgba(255, 0, 174, 0.6)'}
                placeholder={$t('home.amana.form.locationPlaceholder')}
                options={country.map((c) =>
                  $locale === 'he' ? c.heb : c.label
                )}
              />
            </div>
            {#if erorims}
              <span class="error-msg"
                >{$t('home.amana.errors.locationRequired')}</span
              >
            {/if}
          </div>

          <!-- Email Field -->
          <div class="form-group">
            <label for="email" class="form-label">
              <span class="label-icon"><EntityIcon kind="mail" size={14} /></span>
              {$t('home.amana.form.emailLabel')}
            </label>
            <input
              id="email"
              name="email"
              type="email"
              class="form-input"
              placeholder="example@mail.com"
              bind:value={formEmail}
              class:error={formErrors.email}
            />
            {#if formErrors.email}
              <span class="error-msg">{formErrors.email}</span>
            {/if}
          </div>

          <!-- Agreement Section -->
          <div class="agreement-section">
            <h3 class="agreement-title">{$t('home.amana.agreement.title')}</h3>

            <!-- Full Agreement Button -->
            <button
              type="button"
              onclick={() => goToAgreementSite('button')}
              class="agreement-btn-full"
            >
              <span class="btn-icon"><EntityIcon kind="wish" size={15} /></span>
              <span class="text-2xl"
                >{$t('home.amana.agreement.fullButton')}</span
              >
              <span class="btn-icon"><EntityIcon kind="wish" size={15} /></span>
            </button>
            <p class="agreement-note">{$t('home.amana.agreement.note')}</p>

            <!-- Divider -->
            <div class="divider">
              <span>{$t('home.amana.common.or')}</span>
            </div>

            <!-- Basic Agreement -->
            <div class="basic-agreement">
              <p class="agreement-text">
                {@html $t('home.amana.agreement.basicText1', {
                  name: formName || '___'
                })}
                <br />
                {@html $t('home.amana.agreement.basicText2', {
                  name: formName || '___'
                })}
              </p>

              <label class="checkbox-label">
                <input
                  id="agree-basic"
                  type="checkbox"
                  bind:checked={agreeToBasicTerms}
                  class="checkbox-input"
                />
                <span class="checkbox-custom"></span>
                <span class="checkbox-text"
                  >{$t('home.amana.agreement.checkboxLabel')}</span
                >
              </label>

              {#if formErrors.agreement}
                <span class="error-msg">{formErrors.agreement}</span>
              {/if}
            </div>

            <!-- Info Box -->
            <div class="info-box">
              <div class="info-icon"><EntityIcon kind="idea" size={16} /></div>
              <div class="info-text">
                <strong>{$t('home.amana.agreement.infoTitle')}</strong>
                <ul>
                  <li>
                    {@html $t('home.amana.agreement.basicInfo')}
                  </li>
                  <li>
                    <a
                      href="https://agreement.1lev1.com/hascama"
                      onclick={(e) => {
                        e.preventDefault();
                        goToAgreementSite('infobox');
                      }}>{@html $t('home.amana.agreement.fullAgreementLink')}</a
                    >{$t('home.amana.agreement.fullAgreementDesc')}
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <!-- Submit Button -->
          {#if g == false}
            <button type="submit" class="submit-btn">
              <span class="submit-text">{$t('home.amana.form.submit')}</span>
              <span class="submit-arrow">{$locale === 'en' ? '→' : '←'}</span>
            </button>
          {:else}
            <div class="loading-container">
              <Spinner size="lg" />
              <p>{$t('home.amana.common.justAMoment')}</p>
            </div>
          {/if}

          <!-- Error Message -->
          {#if erorim.st}
            <div class="error-box">
              <p>{erorim.msg}</p>
              {#if erorim.login}
                <a href="/login" class="error-login">{$t('home.amana.errors.loginLink')}</a>
              {/if}
              <p class="error-contact">
                {$t('home.amana.errors.contactSupport')}
                {erorim.msg1}
              </p>
            </div>
          {/if}
        </form>

<!-- The fixed top bar these lived in stacked into three rows under
             480px and covered the top of this card. Login, the language switch
             and the way home are all in the site footer already; what is left
             is page-specific, and sits here instead — quiet, and below the
             thing people came to read. -->
        <nav class="card-links">
          <button type="button" onclick={info} class="card-link">
            {$t('home.amana.nav.explanation')}
          </button>
          <a href="/about" class="card-link">{$t('home.nav.about')}</a>
          <a href={loveMapUrl($locale)} class="card-link">{$t('home.nav.agreementMap')}</a>
          <button type="button" onclick={sell} class="card-link">
            {$t('home.amana.nav.changeRequest')}
          </button>
          <button type="button" onclick={tr} class="card-link">
            {$t('home.amana.nav.translation')}
          </button>
        </nav>
      </div>
    {/if}
  </div>

  <!-- Globe Background (Optional) -->
  <!-- The globe is drawn 150vw wide, wider than the screen. It used to be the
       fixed box itself, so in LTR it stuck 50vw out past the right edge, the
       side a page scrolls to: on a phone that is a page you can drag sideways,
       and a vertical swipe low on the page wobbled it. The fixed box is now the
       viewport's width and clips the globe inside it. -->
  <div class="globe-clip">
    <div class="globe-wrapper">
      <Canvas>
        <Scene onClick={() => {}} onSubmit={handleSubmit} />
      </Canvas>
    </div>
  </div>
</div>

<style>
  @import url('https://fonts.googleapis.com/css2?family=Rubik:wght@300;400;500;600;700;800&display=swap');

  :global(body) {
    margin: 0;
    padding: 0;
    font-family: 'Rubik', sans-serif;
    overflow-x: hidden;
  }

  /* Page Container */
  /* `overflow: auto` made this a second scroller inside the document: the
     moment its content ran a pixel past it, a swipe near the end of the page
     was handed back and forth between the two. `clip` cuts the sideways
     overflow without making a scroll container. */
  .page-container {
    min-height: 100vh;
    position: relative;
    overflow-x: clip;
  }

  /* Background */
  .bg-gradient {
    position: fixed;
    inset: 0;
    background: linear-gradient(
      135deg,
      #1a0a2e 0%,
      #2d1522 25%,
      #3d2630 50%,
      #2d1522 75%,
      #1a0a2e 100%
    );
    z-index: 0;
  }

  .bg-orbs {
    position: fixed;
    inset: 0;
    z-index: 1;
    pointer-events: none;
  }

  .bg-orbs::before,
  .bg-orbs::after {
    content: '';
    position: absolute;
    width: 2px;
    height: 2px;
    background: #ffd700;
    border-radius: 50%;
    box-shadow:
      100px 200px 0 #ffd700,
      200px 300px 0 #ff00ae,
      300px 100px 0 #ffd700,
      400px 250px 0 #ff00ae,
      500px 150px 0 #ffd700,
      150px 400px 0 #ffd700,
      250px 450px 0 #ff00ae,
      350px 350px 0 #ffd700,
      450px 400px 0 #ff00ae,
      550px 250px 0 #ffd700;
    animation: twinkle 3s ease-in-out infinite;
  }

  .bg-orbs::after {
    animation-delay: 1.5s;
    box-shadow:
      120px 180px 0 #ffd700,
      220px 320px 0 #ff00ae,
      320px 120px 0 #ffd700,
      420px 270px 0 #ff00ae,
      520px 170px 0 #ffd700,
      170px 420px 0 #ffd700,
      270px 470px 0 #ff00ae,
      370px 370px 0 #ffd700,
      470px 420px 0 #ff00ae,
      570px 270px 0 #ffd700;
  }

  @keyframes twinkle {
    0%,
    100% {
      opacity: 0.3;
      transform: scale(1);
    }
    50% {
      opacity: 1;
      transform: scale(1.5);
    }
  }

  .orb {
    position: absolute;
    border-radius: 50%;
    filter: blur(80px);
    opacity: 0.3;
    animation: float 20s ease-in-out infinite;
  }

  .orb-1 {
    width: 500px;
    height: 500px;
    background: radial-gradient(circle, #ff00ae, transparent);
    top: -250px;
    inset-inline-start: -250px;
    animation-delay: 0s;
    filter: blur(80px) brightness(1.2);
  }

  .orb-2 {
    width: 450px;
    height: 450px;
    background: radial-gradient(circle, #ffb800, transparent);
    bottom: -200px;
    inset-inline-end: -200px;
    animation-delay: 7s;
    filter: blur(80px) brightness(1.3);
    animation:
      float 20s ease-in-out infinite,
      shimmer 3s ease-in-out infinite;
  }

  .orb-3 {
    width: 350px;
    height: 350px;
    background: radial-gradient(circle, #ff00ae, transparent);
    top: 40%;
    left: 50%;
    animation-delay: 14s;
    filter: blur(80px);
  }

  @keyframes float {
    0%,
    100% {
      transform: translate(0, 0) scale(1);
    }
    33% {
      transform: translate(30px, -30px) scale(1.1);
    }
    66% {
      transform: translate(-30px, 30px) scale(0.9);
    }
  }

  @keyframes shimmer {
    0%,
    100% {
      opacity: 0.3;
      filter: blur(80px) brightness(1.3);
    }
    50% {
      opacity: 0.4;
      filter: blur(70px) brightness(1.5);
    }
  }

  /* Premium Custom Modal */
  .premium-modal-overlay {
    position: fixed;
    inset: 0;
    background: rgba(10, 5, 20, 0.85);
    backdrop-filter: blur(15px);
    z-index: 2000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0.5rem;
    cursor: default;
  }

  .premium-modal-card {
    width: 100%;
    max-width: 600px;
    background: rgba(26, 10, 46, 0.98);
    border: 1px solid rgba(255, 255, 255, 0.15);
    border-radius: 30px;
    box-shadow:
      0 30px 60px -12px rgba(0, 0, 0, 0.6),
      0 0 50px rgba(255, 0, 174, 0.1);
    position: relative;
    max-height: 90vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    animation: premiumGlow 6s ease-in-out infinite;
  }

  .premium-modal-card.maze-wide {
    max-width: 950px;
  }

  @keyframes premiumGlow {
    0%,
    100% {
      box-shadow:
        0 30px 60px -12px rgba(0, 0, 0, 0.6),
        0 0 50px rgba(255, 0, 174, 0.1);
    }
    50% {
      box-shadow:
        0 30px 60px -12px rgba(0, 0, 0, 0.6),
        0 0 70px rgba(255, 184, 0, 0.15);
    }
  }

  .premium-close-btn {
    position: absolute;
    top: 1.25rem;
    inset-inline-end: 1.25rem;
    z-index: 100;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 50%;
    color: #ffd700;
    cursor: pointer;
    width: 44px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    backdrop-filter: blur(5px);
  }

  .premium-close-btn:hover {
    background: #ff00ae;
    color: white;
    transform: scale(1.1) rotate(90deg);
    box-shadow: 0 0 15px rgba(255, 0, 174, 0.5);
  }

  .premium-modal-content {
    flex: 1;
    overflow-y: auto;
    padding: 2.5rem;
    scrollbar-width: thin;
    scrollbar-color: #ff00ae transparent;
  }

  .premium-modal-content::-webkit-scrollbar {
    width: 6px;
  }

  .premium-modal-content::-webkit-scrollbar-thumb {
    background: #ff00ae;
    border-radius: 10px;
  }

  /* Status Views */
  .status-view {
    text-align: center;
    padding: 2rem 1rem;
    color: white;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.5rem;
  }

  .status-icon {
    font-size: 5rem;
    line-height: 1;
  }

  .success .status-icon {
    animation: successBounce 1.5s ease infinite;
  }

  @keyframes successBounce {
    0%,
    100% {
      transform: scale(1) translateY(0);
    }
    50% {
      transform: scale(1.1) translateY(-10px);
    }
  }

  .status-view h3 {
    font-size: 1.8rem;
    margin: 0;
    background: linear-gradient(135deg, #ff00ae, #ffb800);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  .status-view p {
    color: rgba(255, 255, 255, 0.7);
    font-size: 1.1rem;
    margin: 0;
  }

  .action-btn-p {
    padding: 1rem 2.5rem;
    background: linear-gradient(135deg, #ff00ae, #ffb800);
    border: none;
    border-radius: 15px;
    color: white;
    font-weight: 700;
    font-size: 1.1rem;
    cursor: pointer;
    transition: all 0.3s ease;
    font-family: 'Rubik', sans-serif;
  }

  .action-btn-p:hover {
    transform: translateY(-3px);
    box-shadow: 0 10px 25px rgba(255, 0, 174, 0.4);
  }

  .retry {
    background: linear-gradient(135deg, #ff4444, #ff00ae);
  }

  .maze-scroll-area {
    width: 100%;
    height: 100%;
  }

  @media (max-width: 640px) {
    .premium-modal-card {
      border-radius: 20px;
    }
    .premium-modal-content {
      padding: 1.5rem;
    }
    .status-view h3 {
      font-size: 1.4rem;
    }
  }

  /* Secondary links, at the foot of the card. Deliberately quiet: these are
     the entries the site footer does not already carry. */
  .card-links {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.4rem 1rem;
    margin-top: 1.75rem;
    padding-top: 1.25rem;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
  }

  .card-link {
    padding: 0.35rem 0.25rem;
    background: none;
    border: none;
    /* 0.75 alpha on the card's violet ground clears 4.5:1; the 0.6 used for
       .subtitle does not, and these are interactive. */
    color: rgba(255, 255, 255, 0.75);
    font-family: 'Rubik', sans-serif;
    font-size: 0.85rem;
    text-decoration: none;
    cursor: pointer;
    transition: color 0.2s ease;
  }

  .card-link:hover,
  .card-link:focus-visible {
    color: #ffd700;
    text-decoration: underline;
  }

  /* Content Wrapper */
  .content-wrapper {
    position: relative;
    z-index: 10;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2rem;
    padding-bottom: calc(2rem + var(--foot-h, 0px));
  }

  /* Glass Card */
  .glass-card {
    width: 100%;
    max-width: 600px;
    background: rgba(255, 255, 255, 0.08);
    backdrop-filter: blur(20px);
    border-radius: 30px;
    border: 1px solid rgba(255, 255, 255, 0.15);
    box-shadow:
      0 8px 32px rgba(0, 0, 0, 0.3),
      inset 0 1px 0 rgba(255, 255, 255, 0.1);
    padding: 3rem;
    animation: cardGlow 4s ease-in-out infinite;
  }

  @keyframes cardGlow {
    0%,
    100% {
      box-shadow:
        0 8px 32px rgba(0, 0, 0, 0.3),
        0 0 40px rgba(255, 0, 174, 0.15),
        0 0 60px rgba(255, 184, 0, 0.1),
        inset 0 1px 0 rgba(255, 255, 255, 0.1);
    }
    50% {
      box-shadow:
        0 8px 32px rgba(0, 0, 0, 0.3),
        0 0 60px rgba(255, 0, 174, 0.25),
        0 0 80px rgba(255, 184, 0, 0.15),
        inset 0 1px 0 rgba(255, 255, 255, 0.1);
    }
  }

  /* Card Header */
  .card-header {
    text-align: center;
    margin-bottom: 2.5rem;
  }

  .logo-section {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .logo-heart {
    font-size: 3rem;
    animation: heartbeat 2s ease-in-out infinite;
  }

  @keyframes heartbeat {
    0%,
    100% {
      transform: scale(1);
    }
    10%,
    30% {
      transform: scale(1.1);
    }
    20%,
    40% {
      transform: scale(1);
    }
  }

  .title {
    font-size: 2.5rem;
    font-weight: 700;
    background: linear-gradient(135deg, #ff00ae, #ffb800, #ffd700, #ff00ae);
    background-size: 200% 200%;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    margin: 0;
    animation: gradientShift 4s ease infinite;
  }

  @keyframes gradientShift {
    0%,
    100% {
      background-position: 0% 50%;
    }
    50% {
      background-position: 100% 50%;
    }
  }

  .subtitle {
    color: rgba(255, 255, 255, 0.7);
    font-size: 1.1rem;
    margin: 0.5rem 0 0 0;
  }

  /* Agreement Badge */
  .agreement-badge {
    background: linear-gradient(
      135deg,
      rgba(0, 200, 0, 0.2),
      rgba(0, 255, 100, 0.2)
    );
    border: 1px solid rgba(0, 255, 100, 0.3);
    border-radius: 15px;
    padding: 1rem 1.5rem;
    margin-bottom: 2rem;
    display: flex;
    align-items: center;
    gap: 1rem;
    animation: badgePulse 2s ease-in-out infinite;
  }

  @keyframes badgePulse {
    0%,
    100% {
      box-shadow: 0 0 20px rgba(0, 255, 100, 0.2);
    }
    50% {
      box-shadow: 0 0 30px rgba(0, 255, 100, 0.4);
    }
  }

  .badge-icon {
    width: 30px;
    height: 30px;
    background: rgba(0, 255, 100, 0.3);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #00ff64;
    font-weight: bold;
    font-size: 1.2rem;
  }

  .agreement-badge span {
    color: #00ff64;
    font-weight: 600;
  }

  /* Form */
  .registration-form {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .form-group {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .form-label {
    color: white;
    font-weight: 600;
    font-size: 1rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .label-icon {
    font-size: 1.2rem;
  }

  .form-input {
    padding: 1rem 1.5rem;
    background: rgba(255, 255, 255, 0.05);
    border: 2px solid rgba(255, 255, 255, 0.1);
    border-radius: 15px;
    color: white;
    font-size: 1rem;
    font-family: 'Rubik', sans-serif;
    transition: all 0.3s ease;
  }

  .form-input::placeholder {
    color: rgba(255, 255, 255, 0.4);
  }

  .form-input:focus {
    outline: none;
    border-color: #ff00ae;
    background: rgba(255, 255, 255, 0.08);
    box-shadow:
      0 0 20px rgba(255, 0, 174, 0.3),
      0 0 30px rgba(255, 184, 0, 0.2);
  }

  .form-input.error {
    border-color: #ff4444;
  }

  /* MultiSelect Custom Styling */
  .multiselect-wrapper {
    position: relative;
  }

  :global(.custom-multiselect-outer) {
    background: rgba(255, 255, 255, 0.05) !important;
    border: 2px solid rgba(255, 255, 255, 0.1) !important;
    border-radius: 15px !important;
    color: white !important;
  }

  :global(.custom-multiselect-input) {
    background: transparent !important;
    color: rgba(255, 255, 255, 0.4) !important;
    font-family: 'Rubik', sans-serif !important;
  }

  :global(.custom-multiselect-selected) {
    background: rgba(255, 0, 174, 0.3) !important;
    border-radius: 8px !important;
  }

  :global(.custom-multiselect-options),
  :global(.custom-multiselect-outer ul.options) {
    background: rgba(30, 25, 55, 0.98) !important;
    backdrop-filter: blur(12px) !important;
    -webkit-backdrop-filter: blur(12px) !important;
    border: 1px solid rgba(255, 255, 255, 0.15) !important;
    border-radius: 12px !important;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5) !important;
  }

  :global(.custom-multiselect-option),
  :global(.custom-multiselect-outer ul.options li) {
    color: #ffffff !important;
    background: transparent !important;
  }

  :global(.custom-multiselect-outer ul.options li:hover),
  :global(.custom-multiselect-outer ul.options li.active) {
    background: rgba(255, 0, 174, 0.45) !important;
    color: #ffffff !important;
  }

  /* Agreement Section */
  .agreement-section {
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 20px;
    padding: 2rem;
    margin-top: 1rem;
  }

  .agreement-title {
    color: white;
    font-size: 1.3rem;
    font-weight: 600;
    margin: 0 0 1.5rem 0;
    text-align: center;
  }

  .agreement-btn-full {
    width: 100%;
    padding: 1.5rem;
    background: linear-gradient(135deg, #ff00ae 0%, #ffb800 50%, #ffd700 100%);
    background-size: 200% 200%;
    border: none;
    border-radius: 15px;
    color: white;
    font-size: 1.2rem;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.3s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    box-shadow:
      0 8px 25px rgba(255, 0, 174, 0.3),
      0 0 40px rgba(255, 184, 0, 0.2);
    font-family: 'Rubik', sans-serif;
    animation: buttonShimmer 3s ease-in-out infinite;
    position: relative;
    overflow: hidden;
  }

  .agreement-btn-full::before {
    content: '';
    position: absolute;
    top: -50%;
    left: -50%;
    width: 200%;
    height: 200%;
    background: linear-gradient(
      45deg,
      transparent,
      rgba(255, 255, 255, 0.3),
      transparent
    );
    transform: rotate(45deg);
    animation: sparkle 3s ease-in-out infinite;
    will-change: transform;
  }

  @keyframes buttonShimmer {
    0%,
    100% {
      background-position: 0% 50%;
    }
    50% {
      background-position: 100% 50%;
    }
  }

  /* Same sweep as animating `left` from -50% to 150% of the button (= 100% of
     this 200%-wide layer), but on the compositor: `left` re-laid out the whole
     page every frame, which is what a phone dropped frames on while scrolling. */
  @keyframes sparkle {
    0% {
      transform: translateX(0) rotate(45deg);
    }
    100% {
      transform: translateX(100%) rotate(45deg);
    }
  }

  .agreement-btn-full:hover {
    transform: translateY(-3px);
    box-shadow:
      0 12px 35px rgba(255, 0, 174, 0.5),
      0 0 60px rgba(255, 184, 0, 0.4);
  }

  .agreement-btn-full:active {
    transform: translateY(-1px);
  }

  .agreement-note {
    text-align: center;
    color: rgba(255, 255, 255, 0.6);
    font-size: 1.2rem;
    margin: 0.8rem 0 0 0;
  }

  /* Divider */
  .divider {
    position: relative;
    text-align: center;
    margin: 2rem 0;
  }

  .divider::before {
    content: '';
    position: absolute;
    top: 50%;
    inset-inline-end: 0;
    inset-inline-start: 0;
    height: 1px;
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.2),
      transparent
    );
  }

  .divider span {
    position: relative;
    background: rgba(45, 27, 71, 0.9);
    padding: 0 1rem;
    color: rgba(255, 255, 255, 0.5);
    font-weight: 600;
  }

  /* Basic Agreement */
  .basic-agreement {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .agreement-text {
    color: rgba(255, 255, 255, 0.8);
    line-height: 1.8;
    font-size: 1rem;
    margin: 0;
    text-align: start;
  }

  .agreement-text :global(strong) {
    color: #ffb800;
    font-weight: 700;
    text-shadow: 0 0 10px rgba(255, 184, 0, 0.3);
  }

  .checkbox-label {
    display: flex;
    align-items: center;
    gap: 1rem;
    cursor: pointer;
    padding: 1rem;
    background: rgba(255, 255, 255, 0.03);
    border-radius: 12px;
    transition: all 0.3s ease;
  }

  .checkbox-label:hover {
    background: rgba(255, 255, 255, 0.06);
  }

  /* Visually hidden, but still focusable and still in the accessibility tree.
     `display: none` took this input out of the tab order entirely, so a
     keyboard or screen-reader user could never tick the terms — and the submit
     button stays disabled until they do, which blocked registration outright.
     A mouse click on the label always worked; this is purely about the users
     who never get a pointer. */
  .checkbox-input {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    border: 0;
    overflow: hidden;
    clip: rect(0 0 0 0);
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* The custom box is the only thing the user can see, so it has to carry the
     focus ring on the input's behalf. */
  .checkbox-input:focus-visible + .checkbox-custom {
    outline: 3px solid #ffb800;
    outline-offset: 3px;
  }

  .checkbox-custom {
    width: 24px;
    height: 24px;
    border: 2px solid rgba(255, 255, 255, 0.3);
    border-radius: 6px;
    position: relative;
    transition: all 0.3s ease;
    flex-shrink: 0;
  }

  .checkbox-input:checked + .checkbox-custom {
    background: linear-gradient(135deg, #ff00ae, #ffb800);
    border-color: #ff00ae;
    box-shadow:
      0 0 15px rgba(255, 0, 174, 0.3),
      0 0 20px rgba(255, 184, 0, 0.2);
  }

  .checkbox-input:checked + .checkbox-custom::after {
    content: '✓';
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    color: white;
    font-weight: bold;
    font-size: 16px;
  }

  .checkbox-text {
    color: white;
    font-weight: 600;
    font-size: 1rem;
  }

  /* Info Box */
  .info-box {
    background: rgba(0, 168, 255, 0.1);
    border: 1px solid rgba(0, 168, 255, 0.3);
    border-radius: 12px;
    padding: 1.2rem;
    display: flex;
    gap: 1rem;
    margin-top: 1rem;
  }

  .info-icon {
    font-size: 1.5rem;
    flex-shrink: 0;
  }

  .info-text {
    color: rgba(255, 255, 255, 0.8);
    font-size: 0.9rem;
    line-height: 1.6;
  }

  .info-text strong {
    color: white;
    display: block;
    margin-bottom: 0.5rem;
  }

  .info-text ul {
    margin: 0.5rem 0 0 0;
    padding-inline-start: 1.2rem;
    list-style-type: disc;
  }

  .info-text li {
    margin: 0.3rem 0;
  }

  /* Submit Button */
  .submit-btn {
    width: 100%;
    padding: 1.2rem;
    background: linear-gradient(135deg, #ff00ae, #ffb800);
    background-size: 200% 200%;
    border: none;
    border-radius: 15px;
    color: white;
    font-size: 1.2rem;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.3s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    box-shadow:
      0 8px 25px rgba(255, 0, 174, 0.3),
      0 0 30px rgba(255, 184, 0, 0.2);
    margin-top: 1.5rem;
    font-family: 'Rubik', sans-serif;
    animation: buttonShimmer 3s ease-in-out infinite;
  }

  .submit-btn:hover {
    transform: translateY(-3px);
    box-shadow:
      0 12px 35px rgba(255, 0, 174, 0.5),
      0 0 50px rgba(255, 184, 0, 0.3);
  }

  .submit-btn:active {
    transform: translateY(-1px);
  }

  .submit-arrow {
    transition: transform 0.3s ease;
  }

  .submit-btn:hover .submit-arrow {
    transform: translateX(-5px);
  }

  /* Loading */
  .loading-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    padding: 2rem;
  }

  .loading-container p {
    color: rgba(255, 255, 255, 0.7);
    font-size: 1.1rem;
  }

  /* Error Messages */
  .error-msg {
    color: #ff4444;
    font-size: 0.9rem;
    margin-top: 0.3rem;
  }

  .error-box {
    background: rgba(255, 68, 68, 0.1);
    border: 1px solid rgba(255, 68, 68, 0.3);
    border-radius: 12px;
    padding: 1rem 1.5rem;
    color: #ff6b6b;
    text-align: center;
  }

  .error-login {
    display: inline-block;
    margin-top: 0.5rem;
    color: #ffd700;
    font-weight: 700;
    text-decoration: underline;
  }

  .error-contact {
    margin-top: 0.5rem;
    font-size: 0.9rem;
    color: rgba(255, 107, 107, 0.8);
  }

  /* Globe Wrapper */
  .globe-clip {
    position: fixed;
    bottom: 0;
    inset-inline: 0;
    height: 50vw;
    overflow: hidden;
    opacity: 0.15;
    pointer-events: none;
    z-index: 5;
  }

  .globe-wrapper {
    position: absolute;
    bottom: 0;
    inset-inline-start: 0;
    width: 150vw;
    height: 100%;
  }

  /* Responsive */
  @media (max-width: 768px) {
    .glass-card {
      padding: 2rem 1.5rem;
      margin: 1rem;
    }

    .title {
      font-size: 2rem;
    }

    .subtitle {
      font-size: 1rem;
    }

    .logo-heart {
      font-size: 2.5rem;
    }

    .agreement-section {
      padding: 1.5rem;
    }

    .content-wrapper {
      padding: 1rem;
      padding-bottom: calc(1rem + var(--foot-h, 0px));
    }

    .globe-clip {
      height: 150vw;
    }
  }

  @media (max-width: 480px) {
    .glass-card {
      padding: 1.5rem 1rem;
    }

    .title {
      font-size: 1.6rem;
    }

    .agreement-btn-full {
      font-size: 1rem;
      padding: 1.2rem;
    }

    .submit-btn {
      font-size: 1rem;
    }
  }
</style>
