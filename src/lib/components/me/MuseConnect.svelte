<script lang="ts">
  /**
   * Meta Muse in two steps.
   *
   * Step 1 copies a message that asks Muse to build a custom connector and to
   * open its secure credential box. The message carries no key.
   * Step 2 mints a personal key and copies it, for the member to paste into
   * that secure box, never into the chat.
   *
   * Muse has no form for adding an MCP server, and its listed connector waits
   * for Meta's approval (docs/inprogress/MUSE_SUBMISSION.md); asking it in chat
   * to build a custom connector needs neither. The key has its own name, so
   * replacing or revoking it touches no other agent.
   */
  import { t } from '$lib/translations';
  import { MCP_ENDPOINT_URL, museMessage } from '$lib/mcp/museMessage';

  const message = museMessage(MCP_ENDPOINT_URL);
  let textStatus = $state<'' | 'copied' | 'manual'>('');

  let readOnly = $state(false);
  let key = $state('');
  let busy = $state(false);
  let keyStatus = $state<'' | 'copied' | 'manual' | 'failed' | 'guest'>('');

  async function copyText() {
    textStatus = (await navigator.clipboard?.writeText(message).then(
      () => true,
      () => false
    ))
      ? 'copied'
      : 'manual';
  }

  async function mintKey(): Promise<string> {
    const res = await fetch('/api/api-keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        readOnly
          ? { name: 'MCP · Muse · read-only', purpose: 'mcpRead' }
          : { name: 'MCP · Muse' }
      )
    });
    if (res.status === 401) throw new Error('guest');
    if (!res.ok) throw new Error(String(res.status));
    const { raw } = await res.json();
    if (!raw) throw new Error('no key');
    return raw;
  }

  async function copyKey() {
    busy = true;
    keyStatus = '';
    const pending = key ? Promise.resolve(key) : mintKey();
    // Safari lets a page write the clipboard only inside the click itself, so
    // the write starts now and is handed the text as a promise.
    let early: Promise<boolean> = Promise.resolve(false);
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      try {
        const blob = pending.then((text) => new Blob([text], { type: 'text/plain' }));
        blob.catch(() => {});
        early = navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]).then(
          () => true,
          () => false
        );
      } catch {
        // No promise support in ClipboardItem: writeText below does it.
      }
    }
    try {
      key = await pending;
      let copied = await early;
      if (!copied) {
        copied = await navigator.clipboard.writeText(key).then(
          () => true,
          () => false
        );
      }
      keyStatus = copied ? 'copied' : 'manual';
    } catch (e) {
      // `navigator.clipboard` itself is missing on an insecure origin: the key
      // exists by then, so show it rather than call it a failure.
      if (key) keyStatus = 'manual';
      else keyStatus = e instanceof Error && e.message === 'guest' ? 'guest' : 'failed';
    } finally {
      busy = false;
    }
  }
</script>

<p class="text-sm leading-relaxed m-0">{$t('mcp.muse.body')}</p>

<ol class="m-0 flex list-none flex-col gap-4 p-0">
  <li class="flex flex-col gap-2">
    <p class="text-sm font-bold m-0">{$t('mcp.muse.step1Title')}</p>
    <p class="text-sm leading-relaxed m-0">{$t('mcp.muse.step1Body')}</p>
    <button
      type="button"
      class="self-start rounded-full bg-barbi px-5 py-2.5 text-base font-bold text-white"
      onclick={copyText}
    >
      {textStatus ? $t('mcp.muse.textAgain') : $t('mcp.muse.textButton')}
    </button>
    <div aria-live="polite">
      {#if textStatus === 'copied'}
        <p class="text-sm font-semibold m-0">✅ {$t('mcp.muse.textCopied')}
          <a dir="ltr" class="underline text-goldink" href="https://muse.ai" target="_blank" rel="noopener noreferrer">muse.ai</a>
        </p>
      {:else if textStatus === 'manual'}
        <p class="text-sm font-semibold m-0">{$t('mcp.muse.textManual')}</p>
        <textarea
          dir="ltr"
          readonly
          rows="12"
          aria-label={$t('mcp.muse.step1Title')}
          class="mt-2 w-full rounded border border-goldink/40 bg-transparent p-2 font-mono text-xs"
          onfocus={(e) => e.currentTarget.select()}
          value={message}
        ></textarea>
      {/if}
    </div>
  </li>

  <li class="flex flex-col gap-2">
    <p class="text-sm font-bold m-0">{$t('mcp.muse.step2Title')}</p>
    <p class="text-sm leading-relaxed m-0">{$t('mcp.muse.step2Body')}</p>
    <button
      type="button"
      class="self-start rounded-full bg-barbi px-5 py-2.5 text-base font-bold text-white disabled:opacity-60"
      disabled={busy}
      onclick={copyKey}
    >
      {busy ? $t('mcp.muse.busy') : key ? $t('mcp.muse.again') : $t('mcp.muse.button')}
    </button>
    <div aria-live="polite">
      {#if keyStatus === 'copied'}
        <p class="text-sm font-semibold m-0">✅ {$t('mcp.muse.copied')}</p>
      {:else if keyStatus === 'manual'}
        <p class="text-sm font-semibold m-0">{$t('mcp.muse.manual')}</p>
        <input
          dir="ltr"
          readonly
          aria-label={$t('mcp.muse.step2Title')}
          class="mt-2 w-full rounded border border-goldink/40 bg-transparent p-2 font-mono text-xs"
          onfocus={(e) => e.currentTarget.select()}
          value={key}
        />
      {:else if keyStatus === 'guest'}
        <p class="text-sm m-0">
          {$t('mcp.muse.guest')}
          <a class="font-semibold underline text-goldink" href="/login?redirect=%2Fme%2Fsettings%2Fmcp%23muse"
            >{$t('mcp.muse.login')}</a
          >
        </p>
      {:else if keyStatus === 'failed'}
        <p class="text-sm m-0 text-red-600" role="alert">{$t('mcp.muse.failed')}</p>
      {/if}
    </div>
    {#if !key}
      <label class="flex items-start gap-2 text-sm cursor-pointer">
        <input type="checkbox" bind:checked={readOnly} disabled={busy} class="mt-1 shrink-0 accent-barbi" />
        <span>{$t('mcp.muse.readOnly')}</span>
      </label>
    {/if}
  </li>
</ol>

<p class="text-xs opacity-75 m-0">{$t('mcp.muse.note')}</p>
