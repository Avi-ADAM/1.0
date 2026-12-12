<script>
  // Public guest entry to the concierge (demand-first onboarding). Reuses the
  // shared WishForm; `anon` is on whenever there is no logged-in user, which
  // masks supplier identities and turns "publish" into "register to publish".
  import WishForm from '$lib/components/concierge/WishForm.svelte';
  import { t } from '$lib/translations';

  /** @type {{ data: { uid?: string | null; un?: string | null; bell?: { id: string; name: string; count: number }[]; notices?: import('$lib/notices').Notice[] | null } }} */
  let { data } = $props();
</script>

<!-- Its own title: a public entry the sitemap lists, and it used to inherit
     the homepage's in every language (`npm run check:titles`). -->
<svelte:head>
  <title>{$t('concierge.new.meta.title')}</title>
  <meta name="description" content={$t('concierge.new.meta.description')} />
</svelte:head>

<WishForm
  data={{ uid: data.uid ?? undefined, un: data.un ?? undefined, bell: data.bell, notices: data.notices }}
  anon={!data.uid}
/>
