<script lang="ts">
  /**
   * Every device that can sign as this member. A new one shows a code; a device that is
   * already here types it and signs for it. Any of them can take another off the list.
   */
  import { locale, t } from '$lib/translations';
  import { intlOf } from '$lib/i18n/locales.js';
  import { detectPlatform } from '$lib/download/release.js';
  import {
    approvePairing, fetchPendingDevice, openPairingAsNewDevice, revokeDevice, type DeviceRow, type PairingResult
  } from '$lib/client/devicePairing';
  import ConsentBadge from '$lib/components/consent/ConsentBadge.svelte';
  import SettingsRow from '$lib/components/settings/SettingsRow.svelte';
  import SettingsSection from '$lib/components/settings/SettingsSection.svelte';
  import { btnPrimary, btnSecondary, field } from '$lib/components/settings/ui.js';

  let { devices, myDevice, onchange }: { devices: DeviceRow[]; myDevice: string | null; onchange: () => Promise<void> } =
    $props();

  let busy = $state(false);
  let message = $state('');
  /** This device's own code, when it is the new one. */
  let myCode = $state('');
  let typed = $state('');
  /** The device behind the typed code, for the member to recognise before they sign. */
  let pending = $state('');

  /** A device is called by the text its browser sent; people know it as "Windows" or "iPhone". */
  const PLATFORMS: Partial<Record<ReturnType<typeof detectPlatform>, string>> = {
    windows: 'Windows', mac: 'Mac', linux: 'Linux', android: 'Android', ios: 'iPhone / iPad'
  };
  const called = (label: string) => PLATFORMS[detectPlatform(label)] ?? label;
  const day = (at: number) => new Date(at).toLocaleDateString(intlOf($locale), { dateStyle: 'medium' });
  const how = (d: DeviceRow) =>
    d.revokedAt
      ? $t(d.revokedReason === 'reset' ? 'devices.revokedReset' : 'devices.revoked')
      : $t(d.certified ? 'devices.certified' : d.recovered ? 'devices.recovered' : 'devices.tofu');

  async function run<T extends object>(what: () => Promise<PairingResult<T>>, then: (done: T) => void | Promise<void>) {
    if (busy) return;
    busy = true;
    message = '';
    try {
      const res = await what();
      if (res.ok) await then(res);
      else message = $t('devices.error', { reason: res.reason });
    } finally {
      busy = false;
    }
  }
  const showCode = () => run(openPairingAsNewDevice, (r) => void (myCode = r.code));
  const check = () => {
    pending = '';
    return run(() => fetchPendingDevice(typed), (r) => void (pending = r.device.label));
  };
  const approve = () =>
    run(() => approvePairing(typed), () => {
      pending = typed = '';
      return onchange();
    });
  const revoke = (d: DeviceRow) => run(() => revokeDevice(d.devicePubB64), onchange);
</script>

<SettingsSection id="devices" icon="📱" title={$t('devices.title')}>
  {#if message}
    <p class="px-4 py-3 text-sm text-rose-700 dark:text-rose-300 md:px-5" role="alert">{message}</p>
  {/if}

  {#each devices as d (d.devicePubB64)}
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 md:px-5" class:off={d.revokedAt}>
      <ConsentBadge status={d.revokedAt ? 'unverified' : d.certified ? 'signed' : 'unsigned'} title={how(d)} compact />
      <bdi class="font-medium" title={d.label}>{called(d.label)}</bdi>
      {#if d.devicePubB64 === myDevice}
        <span class="rounded-full bg-emerald-100 px-2 py-0.5 text-sm text-emerald-800">{$t('devices.thisDevice')}</span>
      {/if}
      <span class="text-sm text-surfaceMuted">{how(d)} · {$t('devices.added')} {day(d.addedAt)}</span>
      {#if !d.revokedAt && myDevice}
        <button type="button" class="{btnSecondary} ms-auto" disabled={busy} onclick={() => revoke(d)}>
          {$t('devices.revoke')}
        </button>
      {/if}
    </div>
  {/each}

  <SettingsRow title={$t('devices.pairTitle')}>
    {#snippet action()}
      <button type="button" class={btnSecondary} disabled={busy} onclick={showCode}>{$t('devices.showCode')}</button>
    {/snippet}
    {#if myCode}
      <p class="text-center" role="status">
        <span class="block font-mono text-3xl tracking-[0.4em]" dir="ltr">{myCode}</span>
        <span class="text-sm text-surfaceMuted">{$t('devices.codeHint')}</span>
      </p>
    {/if}
  </SettingsRow>

  <SettingsRow title={$t('devices.approveTitle')}>
    <form
      class="flex flex-wrap items-center gap-2"
      onsubmit={(e) => {
        e.preventDefault();
        void check();
      }}
    >
      <input
        class="{field} !w-44 font-mono uppercase"
        maxlength="6"
        dir="ltr"
        autocomplete="off"
        aria-label={$t('devices.codePlaceholder')}
        placeholder={$t('devices.codePlaceholder')}
        bind:value={typed}
        oninput={() => (pending = '')}
      />
      <button type="submit" class={btnSecondary} disabled={busy || typed.length !== 6}>{$t('devices.check')}</button>
    </form>
    {#if pending}
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <p>{$t('devices.pendingIs')} <bdi class="font-bold" title={pending}>{called(pending)}</bdi></p>
        <button type="button" class={btnPrimary} disabled={busy} onclick={approve}>{$t('devices.approve')}</button>
      </div>
    {/if}
  </SettingsRow>
</SettingsSection>

<style>
  .off {
    opacity: 0.55;
  }
</style>
