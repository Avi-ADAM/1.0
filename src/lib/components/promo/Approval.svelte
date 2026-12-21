<!--
  The rikma's word on one item: ask for it, see where the vote stands, and what
  was decided. The vote itself is where every vote is, in the heart.
-->
<script lang="ts">
  import { invalidate } from '$app/navigation';
  import { page } from '$app/state';
  import { toast } from 'svelte-sonner';
  import { t, locale } from '$lib/translations';
  import { executeAction } from '$lib/client/actionClient';
  import { hostedKey } from '$lib/plugins/hosted/scope';
  import { PROMO_KEY } from '$lib/plugins/hosted/promo/plugin';
  import { promoQuestion } from '$lib/plugins/hosted/promo/question';
  import type { Item } from '$lib/plugins/hosted/promo/model';
  import type { QuestionView } from '$lib/server/decision/question';
  import { day } from './format';

  let {
    projectId,
    item,
    decision,
    canAsk,
    save
  }: {
    projectId: string;
    item: Item;
    decision: QuestionView | undefined;
    canAsk: boolean;
    /** Keeps what is typed in the form, and answers with the item as saved. The rikma is asked about that. */
    save: () => Promise<Item | null>;
  } = $props();

  let busy = $state(false);
  let asking = $derived(canAsk && decision?.status !== 'open' && (item.status === 'idea' || item.status === 'prep'));
  let voteLink = $derived(decision ? new URL(decision.url).pathname : '');

  async function ask() {
    if (busy) return;
    busy = true;
    const saved = await save();
    if (!saved) {
      busy = false;
      return;
    }
    const link = `${page.url.origin}/moach/${projectId}/promo/item/${encodeURIComponent(saved.id)}`;
    const res = await executeAction(
      'proposeQuestion',
      { projectId, pluginKey: PROMO_KEY, externalId: saved.id, question: promoQuestion(saved, $t, link), again: true },
      { showErrorToast: false }
    ).catch(() => null);
    await invalidate(hostedKey(projectId, PROMO_KEY));
    busy = false;
    if (!res?.success) toast.error($t('promo.decide.failed'));
    else toast.success($t(res.data?.decision?.status === 'decided' ? 'promo.decide.approved' : 'promo.decide.sent'));
  }
</script>

{#if decision || asking}
  <section class="flex flex-col items-start gap-2 border-t border-surfaceMuted/40 pt-4" aria-live="polite">
    <h3 class="font-bold">{$t('promo.decide.title')}</h3>
    {#if decision?.status === 'open'}
      <p>{$t('promo.decide.open', { yes: decision.votes.yes, members: decision.votes.members })}</p>
      {#if decision.deadline}<p class="text-surfaceMuted">{$t('promo.decide.silence', { date: day(decision.deadline.slice(0, 10), $locale) })}</p>{/if}
      <a class="link" href={voteLink}>{$t('promo.decide.toVote')}</a>
    {:else if decision}
      <p>
        {$t(decision.go ? 'promo.decide.approvedOn' : 'promo.decide.leftOn', { date: day(decision.decidedAt?.slice(0, 10), $locale) })}
        <a class="link" href={voteLink}>{$t('promo.decide.see')}</a>
      </p>
    {/if}
    {#if asking}
      {#if !decision}<p class="text-surfaceMuted">{$t('promo.decide.explain')}</p>{/if}
      <button type="button" class="btn" disabled={busy} onclick={ask}>{$t(decision ? 'promo.decide.again' : 'promo.decide.ask')}</button>
    {/if}
  </section>
{/if}
