<script lang="ts">
  /**
   * One button for Meta Muse: mint a personal key and copy a ready message with
   * the key already inside, so the member only pastes it into a Muse chat.
   *
   * Muse has no form for adding an MCP server, and its listed connector waits
   * for Meta's approval (docs/inprogress/MUSE_SUBMISSION.md); asking it in chat
   * to build a custom connector needs neither. Putting the key in the message
   * is a deliberate trade for a single paste — the hint says so, and the key
   * has its own name, so replacing or revoking it touches no other agent.
   */
  import { t } from '$lib/translations';
  import { MCP_ENDPOINT_URL, museMessage } from '$lib/mcp/museMessage';

  let readOnly = $state(false);
  let message = $state('');
  let busy = $state(false);
  let status = $state<'' | 'copied' | 'manual' | 'failed' | 'guest'>('');

  async function mintMessage(): Promise<string> {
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
    return museMessage(raw, MCP_ENDPOINT_URL);
  }

  async function run() {
    busy = true;
    status = '';
    const pending = message ? Promise.resolve(message) : mintMessage();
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
      message = await pending;
      let copied = await early;
      if (!copied) {
        copied = await navigator.clipboard.writeText(message).then(
          () => true,
          () => false
        );
      }
      status = copied ? 'copied' : 'manual';
    } catch (e) {
      // `navigator.clipboard` itself is missing on an insecure origin: the key
      // exists by then, so show the text rather than call it a failure.
      if (message) status = 'manual';
      else status = e instanceof Error && e.message === 'guest' ? 'guest' : 'failed';
    } finally {
      busy = false;
    }
  }
</script>

<p class="text-sm leading-relaxed m-0">{$t('mcp.muse.body')}</p>

<button
  type="button"
  class="self-start rounded-full bg-barbi px-5 py-2.5 text-base font-bold text-white disabled:opacity-60"
  disabled={busy}
  onclick={run}
>
  {busy ? $t('mcp.muse.busy') : message ? $t('mcp.muse.again') : $t('mcp.muse.button')}
</button>

<div aria-live="polite">
  {#if status === 'copied'}
    <p class="text-sm font-semibold m-0">✅ {$t('mcp.muse.copied')}
      <a dir="ltr" class="underline text-goldink" href="https://muse.ai" target="_blank" rel="noopener noreferrer">muse.ai</a>
    </p>
  {:else if status === 'manual'}
    <p class="text-sm font-semibold m-0">{$t('mcp.muse.manual')}</p>
    <textarea
      dir="ltr"
      readonly
      rows="9"
      aria-label={$t('mcp.muse.title')}
      class="mt-2 w-full rounded border border-goldink/40 bg-transparent p-2 font-mono text-xs"
      onfocus={(e) => e.currentTarget.select()}
      value={message}
    ></textarea>
  {:else if status === 'guest'}
    <p class="text-sm m-0">
      {$t('mcp.muse.guest')}
      <a class="font-semibold underline text-goldink" href="/login?redirect=%2Fme%2Fsettings%2Fmcp%23muse"
        >{$t('mcp.muse.login')}</a
      >
    </p>
  {:else if status === 'failed'}
    <p class="text-sm m-0 text-red-600" role="alert">{$t('mcp.muse.failed')}</p>
  {/if}
</div>

{#if !message}
  <label class="flex items-start gap-2 text-sm cursor-pointer">
    <input type="checkbox" bind:checked={readOnly} disabled={busy} class="mt-1 shrink-0 accent-barbi" />
    <span>{$t('mcp.muse.readOnly')}</span>
  </label>
{/if}
<p class="text-xs opacity-75 m-0">{$t('mcp.muse.note')}</p>
