<script lang="ts">
  import { page } from '$app/state';
  import { t } from '$lib/translations';
  import { askedLang, oneLine, SITE } from '$lib/seo/shareMeta.js';
  import { missingLine } from '$lib/wishPlan/view.js';
  import PlanBoard from '$lib/components/wishPlan/PlanBoard.svelte';
  import PlanShell from '$lib/components/wishPlan/PlanShell.svelte';

  let { data } = $props();
  const v = $derived(data.plan.view);
  const lang = $derived(askedLang(page.url));
  // What the link says in a chat: what is missing, not how much is done.
  const says = $derived(missingLine(v, $t));
  const asked = $derived([...v.questions, ...v.rows].find((g) => g.key === data.gap)?.name ?? '');
  const heading = $derived(asked || v.title);
  // The version makes a changed plan a new picture for the chat apps' own caches.
  const card = $derived(`${SITE}/api/og/plan/${data.plan.key}.png?v=${data.plan.version}${lang !== 'he' ? `&lang=${lang}` : ''}`);
</script>

<svelte:head>
  <title>{v.title} · {$t('wishPlan.page.kicker')} · 1💗1</title>
  <meta name="robots" content="noindex, nofollow" />
  <meta name="description" content={oneLine(says || v.summary)} />
  <meta property="og:title" content={oneLine(heading, 120)} />
  <meta property="og:description" content={oneLine(asked ? v.title : says || v.summary)} />
  <meta property="og:type" content="website" />
  <meta property="og:image" content={card} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<PlanShell>
  {#key data.plan.key}
    <PlanBoard plan={data.plan} signedIn={data.signedIn} me={data.me} gap={data.gap} />
  {/key}
</PlanShell>
