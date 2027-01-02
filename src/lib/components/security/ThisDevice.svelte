<script lang="ts">
  /** The key this device signs with: where it stands, when it was made, and its fingerprint. */
  import { page } from '$app/state';
  import { locale, t } from '$lib/translations';
  import { intlOf } from '$lib/i18n/locales.js';
  import { bootstrapConsentIdentity, consentStatus, resetConsentStatus } from '$lib/consent/bootstrap.svelte';
  import ConsentStatusBadge from '$lib/components/consent/ConsentStatusBadge.svelte';
  import SettingsRow from '$lib/components/settings/SettingsRow.svelte';
  import SettingsSection from '$lib/components/settings/SettingsSection.svelte';
  import { btnSecondary } from '$lib/components/settings/ui.js';

  let whole = $state(false);
  const key = $derived(consentStatus.devicePubB64);
  const failed = $derived(consentStatus.kind === 'error' || consentStatus.kind === 'local-only');
  const made = $derived(
    consentStatus.createdAt
      ? new Date(consentStatus.createdAt).toLocaleString(intlOf($locale), { dateStyle: 'medium', timeStyle: 'short' })
      : $t('me.identity.nothing')
  );

  /** One try is kept for the whole visit, so a second one starts by forgetting it. */
  function retry() {
    resetConsentStatus();
    void bootstrapConsentIdentity(String(page.data.uid));
  }
</script>

<SettingsSection id="identity" icon="🔑" title={$t('me.identity.title')} desc={$t('me.identity.explainer')}>
  <SettingsRow title={$t('me.identity.status')}>
    {#snippet action()}<ConsentStatusBadge />{/snippet}
    <dl class="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-2 text-sm">
      <dt class="text-surfaceMuted">{$t('me.identity.createdAt')}</dt>
      <dd>{made}</dd>
      <dt class="text-surfaceMuted">{$t('me.identity.algo')}</dt>
      <dd class="font-mono">{consentStatus.algo ?? $t('me.identity.nothing')}</dd>
      <dt class="text-surfaceMuted">{$t('me.identity.fingerprint')}</dt>
      <dd class="min-w-0">
        {#if key}
          <bdi dir="ltr" class="break-all font-mono">{whole ? key : `${key.slice(0, 16)}…`}</bdi>
          <button type="button" class="ms-2 text-goldink underline" onclick={() => (whole = !whole)}>
            {whole ? $t('me.identity.hideKey') : $t('me.identity.fullKey')}
          </button>
        {:else}
          {$t('me.identity.nothing')}
        {/if}
      </dd>
    </dl>
    {#if failed}
      <div class="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" class={btnSecondary} onclick={retry}>{$t('me.identity.retry')}</button>
        {#if consentStatus.reason}<p class="text-sm text-surfaceMuted">{consentStatus.reason}</p>{/if}
      </div>
    {/if}
  </SettingsRow>
</SettingsSection>
