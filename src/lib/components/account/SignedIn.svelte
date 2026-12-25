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
  <section class="space-y-3 rounded-xl border p-4">
    <h2 class="font-semibold">{$t('devices.sessions.title')}</h2>
    <p class="text-xs text-zinc-500">{$t('devices.sessions.hint')}</p>
    <ul class="space-y-2">
      {#each sessions as s (s.id)}
        <li class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2 text-sm">
          <span class="font-medium" dir="auto">{s.label ?? '?'}</span>
          {#if s.current}
            <span class="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700">{$t('devices.sessions.current')}</span>
          {/if}
          <span class="text-xs text-zinc-500">
            {$t(`devices.sessions.how.${s.how}`)} · {$t('devices.sessions.seen')}
            {day.format(s.seenAt)}
          </span>
          {#if !s.current}
            <button
              type="button"
              class="ms-auto rounded-lg border border-rose-300 px-2 py-1 text-xs text-rose-600 hover:bg-rose-50 disabled:opacity-40"
              disabled={busy}
              onclick={() => close({ id: s.id })}>{$t('devices.sessions.disconnect')}</button
            >
          {/if}
        </li>
      {/each}
    </ul>
    {#if sessions.some((s) => !s.current)}
      <button type="button" class="rounded-lg border px-3 py-1 text-sm disabled:opacity-40" disabled={busy} onclick={() => close({ others: true })}>
        {$t('devices.sessions.disconnectOthers')}
      </button>
    {/if}
  </section>
{/if}

{#if passkeys && (canAdd || passkeys.length)}
  <section class="space-y-3 rounded-xl border p-4">
    <h2 class="font-semibold">{$t('devices.passkeys.title')}</h2>
    <p class="text-xs text-zinc-500">{$t('devices.passkeys.hint')}</p>
    {#if passkeys.length}
      <ul class="space-y-2">
        {#each passkeys as p (p.id)}
          <li class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2 text-sm">
            <span class="font-medium" dir="auto">{p.label ?? 'passkey'}</span>
            {#if p.personKey}
              <span class="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700">{$t('devices.passkeys.person')}</span>
            {/if}
            <span class="text-xs text-zinc-500">
              {#if p.usedAt}{$t('devices.sessions.seen')} {day.format(p.usedAt)}{:else}{$t('devices.passkeys.unused')}{/if}
            </span>
            <button
              type="button"
              class="ms-auto rounded-lg border border-rose-300 px-2 py-1 text-xs text-rose-600 hover:bg-rose-50 disabled:opacity-40"
              disabled={busy}
              onclick={() => remove(p)}>{$t('devices.passkeys.remove')}</button
            >
          </li>
        {/each}
      </ul>
    {/if}
    {#if canAdd}
      <form
        class="flex flex-wrap items-center gap-2"
        onsubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        {#if askPassword}
          <input
            class="w-56 rounded-lg border px-2 py-1 text-sm"
            type="password"
            autocomplete="current-password"
            aria-label={$t('devices.passkeys.password')}
            placeholder={$t('devices.passkeys.password')}
            bind:value={password}
          />
        {/if}
        <button type="submit" class="rounded-lg bg-primary px-3 py-2 text-sm text-white disabled:opacity-40" disabled={busy || (askPassword && !password)}>
          {$t('devices.passkeys.add')}
        </button>
      </form>
    {/if}
  </section>
{/if}

{#if note}
  <p class="rounded-lg bg-amber-50 p-3 text-sm text-amber-800" role="status">{note}</p>
{/if}
