<script>
  import { untrack } from 'svelte';
  import { lang, langUs, doesLang } from '$lib/stores/lang.js';
  import { get } from 'svelte/store';
  import { profileLangFor } from '$lib/translation/storable';
  import { isRtl, locale, t } from '$lib/translations';
  import { goto } from '$app/navigation';
  import { executeAction } from '$lib/client/actionClient';
  import EditB from '$lib/components/userPr/editBasic.svelte';
  import GithubIcon from '$lib/celim/icons/github.svelte';
  import { page } from '$app/state';
  import { invalidateAll } from '$app/navigation';
  import {
    autoTranslate,
    AUTO_TRANSLATE_VALUES,
    setAutoTranslate,
    adoptFromProfile
  } from '$lib/stores/autoTranslate.js';
  import CurrencyPicker from '$lib/components/money/CurrencyPicker.svelte';
  import SettingsRow from '$lib/components/settings/SettingsRow.svelte';
  import { SETTINGS_SECTIONS, btnSecondary, field, fieldLabel } from '$lib/components/settings/ui.js';
  import { checkOwnName, NAME_FIELD, NAME_MAX, scriptsToAsk } from '$lib/translation/displayName';
  import { useMoney, setDisplayCurrency, adoptCurrencyFromProfile } from '$lib/money/context.svelte';
  import { formatMoney } from '$lib/money/format.js';
  import { toast } from 'svelte-sonner';
  let { data } = $props();

  // The reader's display currency (PLAN_MULTI_CURRENCY D-C9).
  const money = useMoney();
  let currencyVal = $state(money.currency);

  // Mirrors LangSwitch.svelte — saving a preferred language here must flip the
  // same stores/cookie it does, or the site keeps rendering in the old language
  // even though Strapi's `lang` field updated. `<html dir/lang>` then follow
  // `locale` from the root layout (dirOf).

  function syncDisplayLanguage(code) {
    if (!code || $lang === code) return;
    lang.set(code);
    locale.set(code);
    langUs.set(code);
    doesLang.set(true);
    document.cookie =
      `lang=${code}; path=/; expires=` + new Date(2027, 0, 1).toUTCString();
  }

  /** @returns {import('$lib/components/location/LocationPicker.svelte').LocationValue} */
  function toLocationValue(loc) {
    // A person has a place and a range; online / on-site / hybrid belongs to a
    // job, and nothing reads it from a member. The range is a Long in Strapi,
    // so it arrives as a string.
    const hasPoint = loc?.lat != null && loc?.lng != null;
    return {
      location_mode: hasPoint ? 'onsite' : 'unspecified',
      isOnline: false,
      lat: loc?.lat ?? null,
      lng: loc?.lng ?? null,
      radius: Number(loc?.radius) || 15,
      location_hint: loc?.location_hint ?? ''
    };
  }

  let meData = $state(data.meData);
  let mail = $state(data.meData?.email);
  // zh is shown but cannot be saved (storable.ts), so a zh device reads as zh, not as the older saved value.
  let lango = $state(profileLangFor(data.meData?.lang, get(lang)) || 'he');
  let locationVal = $state(toLocationValue(data.meData?.location?.[0]));
  let cards = $state(data.meData?.preferCards ?? true);
  let isG = $state(data.meData?.profilManualAlready ?? false);
  let fblink = $state(data.meData?.fblink),
    twiterlink = $state(data.meData?.twiterlink),
    discordlink = $state(data.meData?.discordlink),
    githublink = $state(data.meData?.githublink),
    noMail = $state(data.meData?.noMail);

  // The member's own spelling of their name per script (PLAN_UGC_TRANSLATION
  // §18). `data.nameScripts` is null when the read failed — the fields are not
  // deployed yet — and then the fields are hidden and never sent.
  let names = $state({ ...(data.nameScripts ?? {}) });
  let askScripts = $derived(scriptsToAsk(meData?.username));
  let nameChecks = $derived(
    Object.fromEntries(askScripts.map((sc) => [sc, checkOwnName(names[NAME_FIELD[sc]], sc)]))
  );

  // Any name field that differs from the saved copy opens EditB's save bar —
  // its own snapshot cannot see fields rendered in this page's snippet.
  let namesChanged = $derived(
    !!data.nameScripts &&
      askScripts.some((sc) => (names[NAME_FIELD[sc]] ?? '') !== (data.nameScripts[NAME_FIELD[sc]] ?? ''))
  );

  /** Only fields that pass the same check the server runs; the rest stay unsaved and say why. */
  function nameParams() {
    if (!data.nameScripts) return {};
    const out = {};
    for (const sc of askScripts) {
      const f = NAME_FIELD[sc];
      const c = nameChecks[sc];
      if (c?.ok && (c.value ?? '') !== (data.nameScripts[f] ?? '')) out[f] = c.value ?? '';
    }
    return out;
  }

  let userName_value;
  let biog;
  let frd;

  $effect(() => {
    if (!data.meData) return;
    meData = data.meData;
    mail = data.meData.email;
    lango = profileLangFor(data.meData.lang, get(lang)) || 'he';
    // Any live change to the member re-reads the profile; a point picked and not
    // yet saved is replaced only when the saved location itself changed.
    const savedLocation = toLocationValue(data.meData.location?.[0]);
    if (JSON.stringify(savedLocation) !== JSON.stringify(untrack(() => locationVal))) locationVal = savedLocation;
    cards = data.meData.preferCards ?? true;
    fblink = data.meData.fblink;
    twiterlink = data.meData.twiterlink;
    discordlink = data.meData.discordlink;
    githublink = data.meData.githublink;
    noMail = data.meData.noMail;
    if (data.nameScripts) names = { ...data.nameScripts };
    isG = data.meData.profilManualAlready;
    // A device that has never chosen picks up the account's answer
    // (PLAN_UGC_TRANSLATION §4.4). A device that *has* chosen keeps its own —
    // adoptFromProfile decides, not this page.
    adoptFromProfile(data.meData.autoTranslate);
    // Same rule for the currency: a device that chose keeps its choice.
    if (adoptCurrencyFromProfile(money, data.meData.currency)) currencyVal = money.currency;
  });

  async function sendD() {
    const res = await executeAction('updateUserBasic', {
      username: userName_value,
      bio: biog,
      frd: frd,
      lang: lango,
      fblink,
      twiterlink,
      discordlink,
      githublink,
      preferCards: cards,
      noMail,
      location: locationVal,
      ...nameParams()
    });
    // EditB says "saved" only on true; the refusal is said here.
    if (!res?.success) toast.error($t('pages.editBasic.error'));
    // updateUserBasic's updateStrategy reloads app:meProfile, which this
    // page depends on too, so meData refreshes automatically.
    return !!res?.success;
  }

  function onMessage(event) {
    fblink = event.fblink;
    twiterlink = event.twiterlink;
    discordlink = event.discordlink;
    githublink = event.githublink;
    userName_value = event.un;
    noMail = event.noMail;
    biog = event.bi;
    frd = event.frd;
    lango = event.lango;
    cards = event.cards;
    locationVal = event.location;
    syncDisplayLanguage(lango);
    return sendD();
  }

  // GitHub account link (PLAN_CODE_RIKMA §3.2). The link itself happens on the
  // server after GitHub confirms the account; this page only starts it and
  // reads back the outcome it was redirected with.
  let githubLogin = $derived(meData?.githubLogin ?? null);
  let githubNotice = $derived(page.url.searchParams.get('github'));
  let githubNoticeText = $derived.by(() => {
    const key = `rikmaCode.status.${githubNotice}`;
    return githubNotice && $t(key) !== key ? $t(key) : '';
  });
  let unlinking = $state(false);
  let unlinkError = $state('');

  async function unlinkGithub() {
    unlinking = true;
    unlinkError = '';
    const res = await executeAction('unlinkGithubAccount', {});
    unlinking = false;
    if (res.success) await invalidateAll();
    else unlinkError = $t('rikmaCode.account.unlinkFailed');
  }

  // The guided tour walks elements that only exist on /me itself, so
  // resuming it means navigating back there and letting it kick off.
  function onGuid() {
    goto('/me?tour=1');
  }

</script>

<svelte:head>
  <title>{$t('pages.meSettings.title')} · 1💗1</title>
</svelte:head>

<main
  class="min-h-screen w-full mx-auto max-w-3xl p-4 md:p-8"
  dir={$isRtl ? 'rtl' : 'ltr'}
>
  <a href="/me" data-sveltekit-prefetch class="text-sm text-goldink hover:underline"
    >{$t('pages.meSettings.back')}</a
  >

  <header class="mt-4 mb-5 text-center">
    <h1 class="text-2xl font-bold text-goldink">{$t('pages.meSettings.title')}</h1>
    <p class="mt-1 text-sm text-goldink">{$t('pages.meSettings.subtitle')}</p>
  </header>

  <!-- Jump links to each section; the sections themselves render in <EditB>. -->
  <nav aria-label={$t('pages.meSettings.navLabel')} class="mb-6 flex flex-wrap justify-center gap-2">
    {#each SETTINGS_SECTIONS as s (s.id)}
      <a
        href="#{s.id}"
        class="inline-flex items-center gap-1.5 rounded-full border border-surfaceLine bg-surface px-3 py-1.5 text-sm font-medium text-surfaceInk hover:border-goldink"
      >
        <span aria-hidden="true">{s.icon}</span>
        {$t(`pages.meSettings.sections.${s.id}`)}
      </a>
    {/each}
  </nav>

  {#if meData}
    <EditB
      machshirs={meData?.machshirs.data}
      projectIds={meData.projects_1s.data.map((c) => c.id)}
      isGuidMe={!isG}
      onGuidMeChange={(value) => (isG = !value)}
      checked={cards}
      lango={profileLangFor(meData?.lang, $lang) || $lang}
      location={locationVal}
      uid={data.uid}
      {fblink}
      {twiterlink}
      {noMail}
      {discordlink}
      {githublink}
      frd={meData.frd}
      {mail}
      un={meData.username}
      bi={meData.bio}
      extraChanged={namesChanged}
      {onMessage}
      {onGuid}
    >
      <!-- Translation of what *other members* wrote (PLAN_UGC_TRANSLATION §4.4).
           Separate from the display-language picker on purpose: that one
           chooses the language of the site's own chrome; this one only says
           what to do with text the platform did not write. Saved to
           localStorage for the first paint and mirrored to the profile on a
           debounce, so it follows the account to the next device. -->
      {#snippet translationPref()}
        <SettingsRow title="🌐 {$t('translated.pref.title')}" desc={$t('translated.pref.desc')}>
          <div class="flex flex-col gap-2">
            {#each AUTO_TRANSLATE_VALUES as value (value)}
              <label class="flex items-start gap-2 text-sm cursor-pointer text-surfaceInk">
                <input
                  type="radio"
                  name="autoTranslate"
                  {value}
                  checked={$autoTranslate === value}
                  onchange={() => setAutoTranslate(value)}
                  class="mt-1 shrink-0 accent-barbi"
                />
                <span>{$t(`translated.pref.${value}`)}</span>
              </label>
            {/each}
          </div>
          <p class="text-xs text-surfaceMuted mt-2">{$t('translated.pref.saved')}</p>
        </SettingsRow>
      {/snippet}

      <!-- The reader's currency (PLAN_MULTI_CURRENCY D-C9). Everyone writes in
           their own currency; this only chooses what *this* reader sees amounts
           in. The cookie makes the next server render right, the account copy
           follows. -->
      <!-- Own spelling of the name in other alphabets (PLAN_UGC_TRANSLATION §18).
           Saved with the rest of the form; a field that fails the script check
           is not sent, and says why. -->
      {#snippet nameScripts()}
        {#if data.nameScripts}
          <SettingsRow title={$t('pages.editBasic.nameScripts.title')} desc={$t('pages.editBasic.nameScripts.desc')}>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {#each askScripts as sc (sc)}
                {@const f = NAME_FIELD[sc]}
                {@const c = nameChecks[sc]}
                <div>
                  <label for="name-{sc}" class={fieldLabel}>{$t(`pages.editBasic.nameScripts.${sc}`)}</label>
                  <input
                    id="name-{sc}"
                    bind:value={names[f]}
                    maxlength={NAME_MAX}
                    autocomplete="off"
                    dir={sc === 'latin' || sc === 'cyrillic' ? 'ltr' : 'rtl'}
                    aria-invalid={c && !c.ok}
                    aria-describedby={c && !c.ok ? `name-${sc}-err` : undefined}
                    class={field}
                  />
                  {#if c && 'reason' in c}
                    <p id="name-{sc}-err" class="text-xs mt-1 text-red-600" role="alert">
                      {$t(`pages.editBasic.nameScripts.${c.reason}`)}
                    </p>
                  {/if}
                </div>
              {/each}
            </div>
          </SettingsRow>
        {/if}
      {/snippet}

      {#snippet currencyPref()}
        <SettingsRow title="💱 {$t('money.pref.title')}" desc={$t('money.pref.desc')}>
          <div class="flex flex-wrap items-center gap-3">
            <CurrencyPicker
              id="display-currency"
              ariaLabel={$t('money.pref.title')}
              bind:value={currencyVal}
              onchange={(code) => setDisplayCurrency(money, code)}
            />
            <span class="text-sm text-surfaceMuted" dir="ltr">{formatMoney(100, 'ILS', money.lang)} = {money.fmt(100, 'ILS')}</span>
          </div>
          <p class="text-xs text-surfaceMuted mt-2">
            {money.chosen ? $t('money.pref.saved') : $t('money.pref.guessed')}
          </p>
        </SettingsRow>
      {/snippet}

      {#snippet githubAccount()}
        <SettingsRow title={$t('rikmaCode.account.title')} desc={$t('rikmaCode.account.desc')}>
          {#snippet icon()}<GithubIcon width={18} />{/snippet}
          {#snippet action()}
            {#if githubLogin}
              <button class={btnSecondary} onclick={unlinkGithub} disabled={unlinking}>
                {$t('rikmaCode.account.unlink')}
              </button>
            {:else}
              <a
                href={`${data.githubConnectBase ?? ''}/api/v1/github/connect?intent=link&return=${encodeURIComponent(page.url.origin)}`}
                data-sveltekit-reload
                class={btnSecondary}
              >
                {$t('rikmaCode.account.link')}
              </a>
            {/if}
          {/snippet}
          {#if githubLogin}
            <p class="text-sm font-medium text-surfaceInk">
              <bdi dir="ltr">{$t('rikmaCode.account.linkedAs', { login: githubLogin })}</bdi>
            </p>
          {/if}
          {#if githubNoticeText}
            <p class="text-sm mt-2 text-surfaceMuted" role="status">{githubNoticeText}</p>
          {/if}
          {#if unlinkError}
            <p class="text-sm mt-2 text-red-600" role="alert">{unlinkError}</p>
          {/if}
        </SettingsRow>
      {/snippet}

      {#snippet ownAiKey()}
        {#if data.ownAiKeyEnabled}
          <SettingsRow title={$t('aiKey.row.title')} desc={$t('aiKey.row.desc')}>
            {#snippet action()}
              <a href="/me/settings/ai" data-sveltekit-prefetch class={btnSecondary}>{$t('aiKey.row.cta')}</a>
            {/snippet}
          </SettingsRow>
        {/if}
      {/snippet}
    </EditB>
  {/if}
</main>
