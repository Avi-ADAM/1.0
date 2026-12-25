<script lang="ts">
  import { goto } from '$app/navigation';
  import { toast } from 'svelte-sonner';
  import { t } from '$lib/translations';
  import { voteHref } from '$lib/notices/links';
  import BringToConsent from '$lib/components/moach/BringToConsent.svelte';

  let { data } = $props();

  let votes = $derived(`/moach/${data.projectId}/votes`);

  async function sent({ decisionId, decided }: { decisionId: string; decided: boolean }) {
    toast.success($t(decided ? 'moach.bring.decided' : 'moach.bring.sent'));
    await goto(voteHref(data.projectId, 'decision', decisionId));
  }
</script>

<svelte:head>
  <title>{data.projectBase?.projectName ? `${data.projectBase.projectName} · ` : ''}{$t('moach.bring.title')} · 1lev1</title>
</svelte:head>

<section class="mx-auto max-w-2xl space-y-5 rounded-2xl border border-surfaceLine bg-surface p-5 text-start text-surfaceInk sm:p-7">
  <header class="space-y-1">
    <h1 class="text-2xl font-bold">{$t('moach.bring.title')}</h1>
    <p class="text-surfaceMuted">{$t('moach.bring.intro')}</p>
  </header>

  {#key data.projectId}
    <BringToConsent
      projectId={String(data.projectId)}
      alone={data.memberCount <= 1}
      restime={data.projectBase?.restime}
      onSent={sent}
      onCancel={() => goto(votes)}
    />
  {/key}
</section>
