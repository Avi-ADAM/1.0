<script lang="ts">
  import { t } from '$lib/translations';

  /**
   * A request the member hands to their own Claude. The platform runs nothing:
   * the text is copied, the work happens in the member's account over MCP, and
   * what comes back is saved to the list (PLAN_GROWTH_AGENT.md §13).
   */
  let { prompt, primary = false, disabled = false }: { prompt: string; primary?: boolean; disabled?: boolean } = $props();

  let copied = $state(false);
  /** The clipboard can be denied; then the text is opened so it can be selected. */
  let shown = $state(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      copied = true;
      setTimeout(() => (copied = false), 3000);
    } catch {
      shown = true;
    }
  }
</script>

<div class="ask">
  <div class="gr-row">
    <button type="button" class="sh-btn {primary ? 'sh-btn-primary' : 'sh-btn-outline'}" onclick={copy} {disabled}>
      {$t('growth.customers.ask.copy')}
    </button>
    <a class="sh-btn sh-btn-quiet" href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">{$t('growth.customers.ask.open')}</a>
    <span class="gr-ok" role="status">{copied ? $t('growth.customers.ask.copied') : ''}</span>
  </div>
  <details bind:open={shown}>
    <summary class="sh-section-label">{$t('growth.customers.ask.show')}</summary>
    <!-- dir-ok: this element is the request's text itself, not a layout box -->
    <div class="gr-msg" dir="auto">{prompt}</div>
  </details>
</div>

<style>
  .ask {
    display: grid;
    gap: 8px;
  }
  summary {
    cursor: pointer;
  }
  .gr-msg {
    margin-top: 6px;
  }
</style>
