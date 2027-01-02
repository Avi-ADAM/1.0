<script lang="ts">
  /**
   * For someone who lost every device and has no guardians: all the keys go, and the next
   * sign-in starts over. It waits two days, in which a device that was not lost can stop it.
   */
  import { t } from '$lib/translations';
  import { protestChainReset, requestChainReset, type DeviceRow, type PairingResult } from '$lib/client/devicePairing';
  import SettingsRow from '$lib/components/settings/SettingsRow.svelte';
  import SettingsSection from '$lib/components/settings/SettingsSection.svelte';
  import { btnDanger, btnPrimary } from '$lib/components/settings/ui.js';

  let { devices, onchange }: { devices: DeviceRow[]; onchange: () => Promise<void> } = $props();

  let busy = $state(false);
  let message = $state('');
  const waiting = $derived(
    devices.length > 0 && devices.every((d) => d.revokedAt) && devices.some((d) => d.revokedReason === 'reset')
  );

  async function run(what: () => Promise<PairingResult>) {
    busy = true;
    message = '';
    try {
      const res = await what();
      if (res.ok) await onchange();
      else message = $t('devices.error', { reason: res.reason });
    } finally {
      busy = false;
    }
  }
</script>

<SettingsSection id="reset" icon="⚠️" title={$t('devices.resetTitle')} desc={$t('devices.resetWarn')}>
  <SettingsRow title={$t('devices.guardiansHint')}>
    {#snippet action()}
      {#if waiting}
        <button type="button" class={btnPrimary} disabled={busy} onclick={() => run(protestChainReset)}>
          {$t('devices.protest')}
        </button>
      {/if}
      <button type="button" class={btnDanger} disabled={busy || waiting} onclick={() => run(requestChainReset)}>
        {$t('devices.reset')}
      </button>
    {/snippet}
    {#if message}<p class="text-sm text-rose-700 dark:text-rose-300" role="alert">{message}</p>{/if}
  </SettingsRow>
</SettingsSection>
