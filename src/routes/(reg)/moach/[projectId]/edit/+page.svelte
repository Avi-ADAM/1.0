<script>
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import EditProjectDetails from '$lib/components/prPr/EditProjectDetails.svelte';
  import { t } from '$lib/translations';

  let { data } = $props();

  let projectBase = $derived(data.projectBase);
  let projectId = $derived(page.params.projectId);
  let memberCount = $derived(data.memberCount ?? 1);

  function close() {
    goto(`/moach/${projectId}/main`);
  }
</script>

<svelte:head>
  <title>{projectBase?.projectName ? `${projectBase.projectName} · ` : ''}{$t('moach.layout.editDetails')} · 1lev1</title>
</svelte:head>

<div class="max-w-4xl mx-auto py-8">
  {#if projectBase}
    <EditProjectDetails
      {projectBase}
      {projectId}
      {memberCount}
      links={data.rikmaLinks}
      onSuccess={close}
      onCancel={close}
    />
    <!-- When the rikma splits its profits is a rule the rikma votes on; its form
         lives beside the calendar it governs (PLAN_SPLIT_SCHEDULE §2.1). -->
    <a
      href="/moach/{projectId}/split#split-rule"
      class="mt-6 block rounded-2xl border border-surfaceLine bg-surface text-surfaceInk text-start p-5 shadow-sm hover:shadow-md transition-shadow"
    >
      <span class="block font-bold">{$t('moach.splitRule.settingsTitle')}</span>
      <span class="block text-sm text-surfaceMuted">{$t('moach.splitRule.settingsBody')}</span>
    </a>
  {:else}
    <div class="flex items-center justify-center h-40">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  {/if}
</div>
