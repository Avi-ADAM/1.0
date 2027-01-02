<script lang="ts">
  /**
   * /me/settings/security — who can sign as this member and from which devices, where the
   * account is open, and the way back when every device is lost. It was three pages; whoever
   * loses a phone needs all of it at once (docs/inprogress/PLAN_TWO_SIDES.md).
   *
   * The consent chain behind it: PLAN_user_sovereign_consent, and for the guardians
   * PLAN_T9_SOCIAL_RECOVERY §4: an owner names them and stops a recovery that is not theirs,
   * a guardian approves a partner's new device, a device with no siblings recovers itself.
   */
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import { t } from '$lib/translations';
  import { loadIdentity } from '$lib/crypto/identity';
  import { listDevices, type DeviceRow } from '$lib/client/devicePairing';
  import { loadRecoveryOverview, type RecoveryOverview } from '$lib/client/recovery';
  import SignedIn from '$lib/components/account/SignedIn.svelte';
  import GuardianSetup from '$lib/components/recovery/GuardianSetup.svelte';
  import GuardingRequests from '$lib/components/recovery/GuardingRequests.svelte';
  import RecoverThisDevice from '$lib/components/recovery/RecoverThisDevice.svelte';
  import RecoveryAlerts from '$lib/components/recovery/RecoveryAlerts.svelte';
  import VouchForPartner from '$lib/components/recovery/VouchForPartner.svelte';
  import MyDevices from '$lib/components/security/MyDevices.svelte';
  import ResetDevices from '$lib/components/security/ResetDevices.svelte';
  import ThisDevice from '$lib/components/security/ThisDevice.svelte';

  let devices = $state.raw<DeviceRow[]>([]);
  let overview = $state.raw<RecoveryOverview>({ effective: null, pending: null, recoveries: [], guarding: [] });
  let myDevice = $state<string | null>(null);
  let problem = $state('');

  const mine = $derived(overview.recoveries.find((r) => r.devicePubKey === myDevice) ?? null);

  async function refresh() {
    const [list, recovery] = await Promise.all([listDevices(String(page.data.uid)), loadRecoveryOverview()]);
    if (list.ok) devices = list.devices;
    if (recovery.ok) overview = recovery;
    problem = list.ok && recovery.ok ? '' : $t('recovery.error', { reason: list.reason ?? recovery.reason ?? '' });
  }

  onMount(async () => {
    myDevice = (await loadIdentity())?.devicePubB64 ?? null;
    await refresh();
    // The lists above the part that was asked for have just grown, and not every browser holds the place.
    await tick();
    if (page.url.hash) document.getElementById(page.url.hash.slice(1))?.scrollIntoView();
  });
</script>

<svelte:head>
  <title>{$t('me.security.title')} · 1lev1</title>
</svelte:head>

<main class="mx-auto flex max-w-3xl flex-col gap-4 px-3 py-4 pb-28">
  <header class="on-page">
    <a class="text-sm opacity-80" href="/me/settings">{$t('recovery.back')}</a>
    <h1 class="text-2xl font-extrabold">{$t('me.security.title')}</h1>
    <p class="mt-1">{$t('me.security.intro')}</p>
  </header>

  {#if problem}
    <p class="rounded-xl border border-surfaceLine bg-surface p-4 text-surfaceInk" role="alert">{problem}</p>
  {/if}
  <RecoveryAlerts recoveries={overview.recoveries} {myDevice} onchange={refresh} />

  <ThisDevice />
  <MyDevices {devices} {myDevice} onchange={refresh} />
  <SignedIn />

  <header id="recovery" class="on-page mt-4 scroll-mt-24">
    <h2 class="text-xl font-extrabold">{$t('recovery.title')}</h2>
    <p class="mt-1">{$t('recovery.intro')}</p>
  </header>
  <GuardianSetup effective={overview.effective} pending={overview.pending} onsaved={refresh} />
  <GuardingRequests guarding={overview.guarding} onchange={refresh} />
  <VouchForPartner />
  <RecoverThisDevice progress={mine} onchange={refresh} />

  <ResetDevices {devices} onchange={refresh} />
</main>

<style>
  /* On the page itself and not on a card: the personal theme's page is dark by day too. */
  .on-page,
  .on-page :is(h1, h2, p, a) {
    color: var(--text);
  }
</style>
