<script lang="ts">
  /**
   * Connect, test, replace or delete the member's own AI key for the chat
   * (docs/inprogress/PLAN_OWN_AI_KEY.md). The typed key lives only in this
   * page's state, until it is saved or the page is left.
   */
  import { invalidate } from '$app/navigation';
  import { locale, t } from '$lib/translations';
  import { DEFAULT_LOCALE, LOCALE_INFO, isLocale } from '$lib/i18n/locales.js';
  import { executeAction, type ActionResponse } from '$lib/client/actionClient';
  import { OWN_KEY_FAILURES, OWN_KEY_PROVIDERS, OWN_KEY_PROVIDER_INFO, type OwnKeyProvider } from '$lib/ai/ownKey';
  import { loadChatAi } from '$lib/stores/chatStore';
  import SettingsRow from '$lib/components/settings/SettingsRow.svelte';
  import { btnDanger, btnPrimary, btnSecondary, field, fieldLabel } from '$lib/components/settings/ui.js';

  let { data } = $props();

  const saved = $derived(data.ownKey.key);
  // Starts on the connected provider; the member's own choice then stands.
  let picked = $state<OwnKeyProvider | null>(null);
  const provider = $derived(picked ?? saved?.provider ?? 'openai');
  let key = $state('');
  let busy = $state<'' | 'save' | 'test' | 'remove'>('');
  let asking = $state(false);
  let done = $state('');
  let problem = $state('');

  const tested = $derived(
    saved?.testedAt
      ? new Date(saved.testedAt).toLocaleString(LOCALE_INFO[isLocale($locale) ? $locale : DEFAULT_LOCALE].intl, {
          dateStyle: 'medium',
          timeStyle: 'short'
        })
      : ''
  );

  function explain(error: ActionResponse['error']): string {
    const reason = error?.details?.reason;
    switch (error?.code) {
      case 'OWN_KEY_NOT_WORKING':
        return (OWN_KEY_FAILURES as readonly string[]).includes(reason) ? $t(`bot.ownKey.fail.${reason}`) : $t('aiKey.err.generic');
      case 'INVALID_KEY_SHAPE':
        return $t('aiKey.err.shape');
      case 'INVALID_KEY_PROVIDER':
        return $t('aiKey.err.provider');
      case 'OWN_KEY_TOO_MANY_TESTS':
        return $t('aiKey.err.tooMany');
      case 'OWN_KEY_OFF':
        return $t('aiKey.off');
      default:
        return $t('aiKey.err.generic');
    }
  }

  async function go(what: 'save' | 'test' | 'remove', work: () => Promise<ActionResponse>, ok: string) {
    if (busy) return;
    busy = what;
    done = problem = '';
    try {
      const res = await work();
      if (!res?.success) {
        problem = explain(res?.error);
        return;
      }
      done = $t(ok);
      if (what === 'test') return;
      key = '';
      picked = null;
      asking = false;
      await Promise.all([invalidate('app:ownAiKey'), loadChatAi()]);
    } catch {
      problem = $t('aiKey.err.generic');
    } finally {
      busy = '';
    }
  }

  const userId = $derived(data.uid);
  // The page says what went wrong itself, in the member's language.
  const quiet = { showErrorToast: false };
  const save = (e: SubmitEvent) => {
    e.preventDefault();
    go('save', () => executeAction('saveOwnAiKey', { userId, provider, key: key.trim() }, quiet), 'aiKey.savedNow');
  };
  const test = () => go('test', () => executeAction('testOwnAiKey', { userId }, quiet), 'aiKey.works');
  const remove = () => go('remove', () => executeAction('deleteOwnAiKey', { userId }, quiet), 'aiKey.removed');
</script>

<svelte:head>
  <title>{$t('aiKey.title')} · 1💗1</title>
</svelte:head>

<main class="min-h-screen w-full mx-auto max-w-3xl p-4 md:p-8">
  <a href="/me/settings" data-sveltekit-prefetch class="text-sm text-goldink hover:underline">{$t('aiKey.back')}</a>

  <h1 class="mt-4 text-2xl font-bold text-surfaceInk">{$t('aiKey.title')}</h1>
  <p class="mt-2 text-surfaceInk">{$t('aiKey.intro')}</p>

  <div role="status" aria-live="polite">
    {#if done}<p class="mt-4 rounded-xl border border-green-500/40 bg-green-500/10 p-3 text-surfaceInk">{done}</p>{/if}
  </div>
  {#if problem}
    <p class="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-surfaceInk" role="alert">{problem}</p>
  {/if}

  {#if !data.ownKey.enabled}
    <p class="mt-6 text-surfaceMuted">{$t('aiKey.off')}</p>
  {:else if !data.ownKey.known}
    <p class="mt-6 text-surfaceMuted">{$t('aiKey.unknown')}</p>
  {:else}
    <div class="mt-6 space-y-4">
      {#if saved}
        <SettingsRow title={$t('aiKey.saved.title', { provider: OWN_KEY_PROVIDER_INFO[saved.provider].name })}>
          <p class="text-sm text-surfaceInk">
            {$t('aiKey.saved.ending')} <bdi dir="ltr" class="font-mono">{saved.last4}</bdi>
          </p>
          {#if tested}<p class="mt-1 text-sm text-surfaceMuted">{$t('aiKey.saved.tested', { date: tested })}</p>{/if}
          <div class="mt-3 flex flex-wrap items-center gap-2">
            {#if asking}
              <p class="w-full text-sm text-surfaceInk">{$t('aiKey.removeAsk')}</p>
              <button type="button" class={btnDanger} onclick={remove} disabled={!!busy}>{$t('aiKey.removeYes')}</button>
              <button type="button" class={btnSecondary} onclick={() => (asking = false)} disabled={!!busy}>
                {$t('aiKey.removeNo')}
              </button>
            {:else}
              <button type="button" class={btnSecondary} onclick={test} disabled={!!busy}>
                {busy === 'test' ? $t('aiKey.testing') : $t('aiKey.test')}
              </button>
              <button type="button" class={btnDanger} onclick={() => (asking = true)} disabled={!!busy}>
                {$t('aiKey.remove')}
              </button>
            {/if}
          </div>
        </SettingsRow>
      {/if}

      <SettingsRow title={saved ? $t('aiKey.form.titleReplace') : $t('aiKey.form.titleNew')}>
        <form onsubmit={save} class="space-y-4" autocomplete="off">
          <fieldset>
            <legend class={fieldLabel}>{$t('aiKey.form.provider')}</legend>
            <div class="flex flex-wrap gap-x-5 gap-y-2">
              {#each OWN_KEY_PROVIDERS as p (p)}
                <label class="flex cursor-pointer items-center gap-2 text-surfaceInk">
                  <input
                    type="radio"
                    name="provider"
                    value={p}
                    checked={provider === p}
                    onchange={() => (picked = p)}
                    class="h-4 w-4 accent-barbi"
                  />
                  {OWN_KEY_PROVIDER_INFO[p].name}
                </label>
              {/each}
            </div>
          </fieldset>

          {#if provider === 'google'}
            <p class="rounded-xl border border-amber-500/50 bg-amber-500/10 p-3 text-sm text-surfaceInk">{$t('aiKey.gemini')}</p>
          {/if}

          <div>
            <label for="own-ai-key" class={fieldLabel}>{$t('aiKey.form.key')}</label>
            <input
              id="own-ai-key"
              type="password"
              bind:value={key}
              dir="ltr"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              data-1p-ignore
              data-lpignore="true"
              aria-describedby="own-ai-key-note"
              class={field}
            />
            <a
              href={OWN_KEY_PROVIDER_INFO[provider].keysUrl}
              target="_blank"
              rel="noopener noreferrer"
              class="mt-2 inline-block text-sm text-goldink hover:underline"
            >
              {$t('aiKey.form.getKey', { provider: OWN_KEY_PROVIDER_INFO[provider].name })}
            </a>
          </div>

          <p id="own-ai-key-note" class="text-sm text-surfaceMuted">{$t('aiKey.form.note')}</p>
          <button type="submit" class={btnPrimary} disabled={!!busy || !key.trim()}>
            {busy === 'save' ? $t('aiKey.testing') : $t('aiKey.form.save')}
          </button>
        </form>
      </SettingsRow>
    </div>
  {/if}

  <section class="mt-8 space-y-3 text-surfaceInk">
    <h2 class="text-lg font-bold">{$t('aiKey.uses.title')}</h2>
    <p>{$t('aiKey.uses.own')}</p>
    <div>
      <p>{$t('aiKey.uses.siteTitle')}</p>
      <ul class="mt-1 list-disc space-y-1 ps-6">
        <li>{$t('aiKey.uses.site1')}</li>
        <li>{$t('aiKey.uses.site2')}</li>
        <li>{$t('aiKey.uses.site3')}</li>
        <li>{$t('aiKey.uses.site4')}</li>
      </ul>
    </div>
    <p>{$t('aiKey.uses.stop')}</p>
    <p>{$t('aiKey.uses.kept')}</p>
    <p>{$t('aiKey.uses.cost')}</p>
  </section>
</main>
