<script lang="ts">
  /**
   * Where the account is open, and the passkeys that open it. Shown only while
   * our own accounts module signs people in ($lib/server/auth): until then both
   * lists come back null and this is empty.
   */
  import { onMount } from 'svelte';
  import { locale, t } from '$lib/translations';
  import { LOCALE_INFO, isLocale } from '$lib/i18n/locales.js';
  import {
    addPasskey, disconnect, listPasskeys, listSessions, passkeysHere, removePasskey, type Passkey, type Session
  } from '$lib/auth/account';
  import { revokeDevice } from '$lib/client/devicePairing';
  import SettingsSection from '$lib/components/settings/SettingsSection.svelte';
  import { btnPrimary, btnSecondary, field } from '$lib/components/settings/ui.js';

  let sessions = $state.raw<Session[] | null>(null);
  let passkeys = $state.raw<Passkey[] | null>(null);
  let canAdd = $state(false);
  let busy = $state(false);
  let askPassword = $state(false);
  let password = $state('');
  let note = $state('');

  const day = $derived(new Intl.DateTimeFormat(isLocale($locale) ? LOCALE_INFO[$locale].intl : undefined, { dateStyle: 'medium' }));

  async function refresh() {
    [sessions, passkeys] = await Promise.all([listSessions(), listPasskeys()]);
  }
  onMount(() => {
    canAdd = passkeysHere();
    void refresh();
  });

  async function act(what: () => Promise<string>) {
    if (busy) return;
    busy = true;
    note = '';
    try {
      note = await what();
      await refresh();
    } finally {
      busy = false;
    }
  }
  const close = (what: { id: string } | { others: true }) =>
    act(async () => ((await disconnect(what)) ? '' : $t('devices.sessions.failed')));

  const add = () =>
    act(async () => {
      const done = await addPasskey(password);
      if (done === 'password') {
        const wrong = askPassword;
        askPassword = true;
        return wrong ? $t('devices.passkeys.wrong') : '';
      }
      if (done === 'cancelled') return '';
      askPassword = false;
      password = '';
      return done === 'added' ? $t('devices.passkeys.added') : $t('devices.passkeys.failed');
    });

  // The key it could make again goes with it, so that a lost passkey vouches for nobody.
  const remove = (p: Passkey) =>
    act(async () => {
      if (!(await removePasskey(p.id))) return $t('devices.passkeys.failed');
      if (p.personKey) await revokeDevice(p.personKey).catch(() => {});
      return '';
    });
</script>

{#if sessions}
  <SettingsSection id="sessions" icon="🚪" title={$t('devices.sessions.title')} desc={$t('devices.sessions.hint')}>
    {#each sessions as s (s.id)}
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 md:px-5">
        <bdi class="font-medium">{s.label ?? '?'}</bdi>
        {#if s.current}
          <span class="rounded-full bg-emerald-100 px-2 py-0.5 text-sm text-emerald-800">{$t('devices.sessions.current')}</span>
        {/if}
        <span class="text-sm text-surfaceMuted">
          {$t(`devices.sessions.how.${s.how}`)} · {$t('devices.sessions.seen')}
          {day.format(s.seenAt)}
        </span>
        {#if !s.current}
          <button type="button" class="{btnSecondary} ms-auto" disabled={busy} onclick={() => close({ id: s.id })}>
            {$t('devices.sessions.disconnect')}
          </button>
        {/if}
      </div>
    {/each}
    {#if sessions.some((s) => !s.current)}
      <div class="px-4 py-3 md:px-5">
        <button type="button" class={btnSecondary} disabled={busy} onclick={() => close({ others: true })}>
          {$t('devices.sessions.disconnectOthers')}
        </button>
      </div>
    {/if}
  </SettingsSection>
{/if}

{#if passkeys && (canAdd || passkeys.length)}
  <SettingsSection id="passkeys" icon="👆" title={$t('devices.passkeys.title')} desc={$t('devices.passkeys.hint')}>
    {#each passkeys as p (p.id)}
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 md:px-5">
        <bdi class="font-medium">{p.label ?? 'passkey'}</bdi>
        {#if p.personKey}
          <span class="rounded-full bg-emerald-100 px-2 py-0.5 text-sm text-emerald-800">{$t('devices.passkeys.person')}</span>
        {/if}
        <span class="text-sm text-surfaceMuted">
          {#if p.usedAt}{$t('devices.sessions.seen')} {day.format(p.usedAt)}{:else}{$t('devices.passkeys.unused')}{/if}
        </span>
        <button type="button" class="{btnSecondary} ms-auto" disabled={busy} onclick={() => remove(p)}>
          {$t('devices.passkeys.remove')}
        </button>
      </div>
    {/each}
    {#if canAdd}
      <form
        class="flex flex-wrap items-center gap-2 px-4 py-3 md:px-5"
        onsubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        {#if askPassword}
          <input
            class="{field} !w-56"
            type="password"
            autocomplete="current-password"
            aria-label={$t('devices.passkeys.password')}
            placeholder={$t('devices.passkeys.password')}
            bind:value={password}
          />
        {/if}
        <button type="submit" class={btnPrimary} disabled={busy || (askPassword && !password)}>
          {$t('devices.passkeys.add')}
        </button>
      </form>
    {/if}
  </SettingsSection>
{/if}

{#if note}
  <p class="rounded-xl border border-surfaceLine bg-surface p-4 text-surfaceInk" role="status">{note}</p>
{/if}
