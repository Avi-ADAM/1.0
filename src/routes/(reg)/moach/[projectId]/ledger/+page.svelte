<script lang="ts">
  import { page } from '$app/state';
  import { t } from '$lib/translations';
  import LedgerBook from '$lib/components/ledger/LedgerBook.svelte';

  const projectId = $derived(String(page.params.projectId));
</script>

<svelte:head>
  <title>{page.data.projectBase?.projectName ? `${page.data.projectBase.projectName} · ` : ''}{$t('moach.layout.ledger')} · 1lev1</title>
</svelte:head>

{#key projectId}
  <LedgerBook {projectId} uid={String(page.data.uid ?? '')} />
{/key}
