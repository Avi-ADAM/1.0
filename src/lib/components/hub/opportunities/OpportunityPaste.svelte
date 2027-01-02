<script lang="ts">
  /**
   * "Bring it yourself" (PLAN_DISCOVERY_NETWORK stage 2): paste a post, an ad,
   * a message someone forwarded, with its link if there is one. It goes through
   * the same door an agent uses (`submitOpportunities` → ingestOpportunities),
   * marked as the member's own word, into their private box. Nothing is sent.
   */
  import { t } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';

  let { onadded }: { onadded: () => void } = $props();

  let text = $state('');
  let url = $state('');
  let busy = $state(false);
  let note = $state('');

  async function add() {
    if (!text.trim() && !url.trim()) return;
    busy = true;
    note = '';
    try {
      const res = await executeAction('submitOpportunities', {
        items: [{ excerpt: text, ...(url.trim() ? { url: url.trim() } : {}) }]
      });
      const d = res.data;
      if (!res.success) note = $t('hub.opps.paste.failed');
      else if (d?.ready === false) note = $t('hub.opps.notReady');
      else {
        const r = d?.results?.[0];
        const status = r?.status ?? 'invalid';
        note = $t(`hub.opps.paste.${status}`);
        if (status === 'created') {
          text = '';
          url = '';
          onadded();
        }
      }
    } catch {
      note = $t('hub.opps.paste.failed');
    } finally {
      busy = false;
    }
  }
</script>

<section class="rounded-2xl bg-night-card/5 border border-night-line/10 p-4">
  <h2 class="text-sm font-bold">{$t('hub.opps.paste.title')}</h2>
  <p class="mt-1 text-xs text-night-ink/60">{$t('hub.opps.paste.sub')}</p>
  <textarea
    bind:value={text}
    rows="4"
    maxlength="4000"
    dir="auto"
    placeholder={$t('hub.opps.paste.textPh')}
    class="mt-3 w-full rounded-xl bg-night-well/20 border border-night-line/10 p-3 text-sm text-night-ink placeholder:text-night-ink/40"
  ></textarea>
  <input
    bind:value={url}
    type="url"
    dir="ltr"
    inputmode="url"
    placeholder={$t('hub.opps.paste.urlPh')}
    class="mt-2 w-full rounded-xl bg-night-well/20 border border-night-line/10 px-3 py-2 text-sm text-night-ink placeholder:text-night-ink/40"
  />
  <div class="mt-3 flex items-center gap-3">
    <button
      type="button"
      disabled={busy || (!text.trim() && !url.trim())}
      class="text-sm font-bold rounded-full px-4 py-2 bg-night-on text-night disabled:opacity-40"
      onclick={add}
    >{busy ? $t('hub.opps.paste.adding') : $t('hub.opps.paste.add')}</button>
    {#if note}<span class="text-xs text-night-ink/70" role="status">{note}</span>{/if}
  </div>
</section>
