<script>
  /**
   * One quiet line under a business import: which model writes the draft, and
   * that an agent of the owner's own choosing (Claude or any MCP client) can
   * build the rikma instead. The trade-off sits behind a disclosure so the
   * screen stays light. Model names come from $lib/ai/importModels.js, the same
   * list the server chain is built from, so the screen cannot drift from it.
   */
  import { t } from '$lib/translations';
  import { IMPORT_MODEL_LABEL, IMPORT_MODEL_FALLBACK_LABEL } from '$lib/ai/importModels.js';
</script>

<details class="ai-note">
  <summary>
    <span>✦ {$t('onboard.business.ai_note.line', { model: IMPORT_MODEL_LABEL })}</span>
    <span class="more">{$t('onboard.business.ai_note.more')}</span>
  </summary>
  <ul>
    <li>{$t('onboard.business.ai_note.free', { model: IMPORT_MODEL_LABEL, fallback: IMPORT_MODEL_FALLBACK_LABEL })}</li>
    <li>{$t('onboard.business.ai_note.privacy')}</li>
    <li>
      {$t('onboard.business.ai_note.mcp')}
      <a href="/mcp" target="_blank" rel="noopener">{$t('onboard.business.ai_note.mcpLink')}</a>
    </li>
  </ul>
</details>

<style>
  .ai-note {
    width: 100%;
    font-size: 11px;
    color: #574010;
    text-align: start;
  }
  summary {
    cursor: pointer;
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    opacity: 0.85;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  .more {
    text-decoration: underline;
  }
  ul {
    margin: 6px 0 0;
    padding-inline-start: 16px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  a {
    color: #035a3e;
    font-weight: 700;
    text-decoration: underline;
  }
</style>
