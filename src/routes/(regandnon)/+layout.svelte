<script>
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';

  import { lang } from '$lib/stores/lang.js';
  // import { getAnalytics } from "firebase/analytics";
  import { username } from '$lib/stores/pendMisMes.js';
  import Foot from '$lib/components/footer/foot.svelte';
  import { listenForForumChanges } from '$lib/stores/pendMisMes.js';
  import { showFoot } from '$lib/stores/showFoot.js';
  import { initialWebSP } from '$lib/stores/pgishot.js';
  import { page } from '$app/state';
  import HeldNotice from '$lib/components/report/HeldNotice.svelte';

  /**
   * @typedef {Object} Props
   * @property {any} [data]
   * @property {import('svelte').Snippet} [children]
   */

  /** @type {Props} */
  let { data, children } = $props();
  let isAuthed = $state(false);
  onMount(async () => {
    const cookieRe = document.cookie
      .split('; ')
      .find((row) => row.startsWith('when='));
    if (cookieRe != null) {
      const cookieR = document.cookie
        .split('; ')
        .find((row) => row.startsWith('when='))
        .split('=')[1];
      const today = Date.now();
      if (new Date(cookieR + 2592000000).getTime() < today) {
        goto('login');
      }
    }
    if (data.tok && data.uid) {
      console.log('auted');
      isAuthed = true;
      // The conversations are read when the chat panel opens (footer/foot.svelte).
      if (data.un) username.set(data.un);
      // data.tok is now just a boolean login flag; the socket authenticates from
      // the HttpOnly cookie, so no token is passed (initialWebSP ignores arg 1).
      listenForForumChanges(data.uid);
      initialWebSP(null, data.uid);
    } else {
      // jwt is httpOnly now; rely on server-provided token or 'when' cookie for auth flag
      const cookieT = document.cookie
        .split('; ')
        .find((row) => row.startsWith('when='))
        ?.split('=')[1];
      if (cookieT != null) {
        isAuthed = true;
      }
    }
  });
</script>

{#if $showFoot}
  <main class="h-screen min-w-screen absolute top-0 end-0">
    <Foot un={data?.un} idL={data?.uid} />
  </main>
{/if}
{#if page.data.held}<HeldNotice caseId={page.data.held.caseId} />{/if}
{@render children?.()}
