<script lang="ts">
  import { goto } from '$app/navigation';
  import { t } from '$lib/translations';
  import { actionErrorText, executeAction } from '$lib/client/actionClient';
  import type { Prospect } from '$lib/growth/types';

  /**
   * An interested business goes on as a lead — where offers and sales already
   * live. `externalId` ties the two, so pressing again opens the same lead.
   */
  let { prospect, projectId }: { prospect: Prospect; projectId: string } = $props();
  let busy = $state(false);
  let err = $state('');
  let reachable = $derived(!!(prospect.email || prospect.phone));

  async function move() {
    busy = true;
    err = '';
    const r = await executeAction(
      'createLead',
      {
        projectId,
        name: prospect.name,
        organization: prospect.name,
        email: prospect.email ?? undefined,
        phone: prospect.phone ?? undefined,
        message: $t('growth.customers.lead.source'),
        source: 'manual',
        externalId: `growth:${prospect.id}`
      },
      { showErrorToast: false }
    );
    busy = false;
    const leadId = (r.data as { leadId?: string } | undefined)?.leadId;
    if (r.success && leadId) await goto(`/moach/${projectId}/sales/manage/leads/${leadId}`);
    else err = actionErrorText(r, $t('growth.errors.generic'));
  }
</script>

<section class="gr-card sh-card" aria-labelledby="gr-lead-h">
  <h2 id="gr-lead-h">{$t('growth.customers.lead.title')}</h2>
  <p class="gr-muted">{$t('growth.customers.lead.body')}</p>
  <div class="gr-row">
    <button class="sh-btn sh-btn-primary" onclick={move} disabled={busy || !reachable}>{$t('growth.customers.lead.button')}</button>
    {#if !reachable}<span class="gr-muted gr-small">{$t('growth.customers.lead.needContact')}</span>{/if}
  </div>
  {#if err}<p class="gr-error" role="alert">{err}</p>{/if}
</section>
