<script lang="ts">
  /** To whoever stands behind it, on a page that nobody else gets meanwhile (PLAN_REPORTS §6.2). */
  import { t } from '$lib/translations';

  let { caseId }: { caseId: string } = $props();
</script>

<p class="held" role="status">
  {$t('report.content.held')}
  <a href="/content-notes/{caseId}">{$t('report.content.heldLink')}</a>
</p>

<style>
  .held {
    position: relative;
    z-index: 5;
    margin: 0;
    padding: 0.9rem 1rem;
    color: var(--surface-ink, #f4ecd6);
    background: var(--surface, #171512);
    border-bottom: 2px solid #68b7ff;
    text-align: center;
  }
  a {
    display: inline-block;
    padding-block: 0.4rem;
    font-weight: 700;
    text-decoration: underline;
  }
</style>
