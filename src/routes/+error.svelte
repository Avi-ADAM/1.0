<script>
  import ErrorScreen from '../lib/components/screens/ErrorScreen.svelte'; // your own Error screen component
  import NotFoundScreen from '../lib/components/screens/NotFoundScreen.svelte'; // your own 404 screen component

  import { page } from '$app/state';
  import RikmaSnapshot from '../lib/components/screens/RikmaSnapshot.svelte';

  // `code` / `from` are stamped by handleError (hooks.server.js, hooks.client.js)
  // so the screen can tell a dead session apart from a real bug and offer the
  // way back in. They are absent when SvelteKit renders a built-in error.
  let {
    message = page.error?.message,
    status = page.status,
    code = page.error?.code,
    from = page.error?.from
  } = $props();

  // A rikma the server could not give (5xx): show the signed copy this device
  // holds, or one another member's device hands over (G2/G3).
  const rikmaId = $derived(
    Number(status) >= 500 ? (page.url?.pathname.match(/^\/moach\/(\d{1,12})(?:\/|$)/)?.[1] ?? null) : null
  );
</script>

{#snippet errorScreen()}
  <ErrorScreen {message} {status} {code} {from} />
{/snippet}

{#if rikmaId}
  <RikmaSnapshot projectId={rikmaId} fallback={errorScreen} />
{:else if status == 404}
  <!-- Used '==' instead of '===' to match string/number status code (just to be sure) -->
  <NotFoundScreen />
{:else}
  <ErrorScreen {message} {status} {code} {from} />
{/if}
