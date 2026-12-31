<script>
  import { t } from '$lib/translations';

import { goto } from '$app/navigation';
import { goToPath } from '$lib/func/goToPath';
  import { onMount } from 'svelte';
  import { Tour, TourTip } from 'svelte-tour';

import { lang } from '$lib/stores/lang.js'
 // import { getAnalytics } from "firebase/analytics";
  import { username } from '$lib/stores/pendMisMes.js';
  import Foot from '$lib/components/footer/foot.svelte';
 import { listenForForumChanges } from '$lib/stores/pendMisMes.js';
import { showFoot } from '$lib/stores/showFoot.js';
  import { initialWebSP } from '$lib/stores/pgishot.js';
  import Mobile from '$lib/components/front/mobile.svelte';
  import MobileFooter from '$lib/components/footer/mobileFooter.svelte';
  import { bootstrapConsentIdentity } from '$lib/consent/bootstrap.svelte';

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional



// Initialize Firebase

  /**
   * @typedef {Object} Props
   * @property {any} [data] - const app = firebase()
import { getMessaging, onMessage } from "firebase/messaging";
import firebase from '$lib/func/firebase.js';
$: if(browser){
const messaging = getMessaging(app);
onMessage(messaging, (payload) => {
console.log('Message received. ', payload);
...
});
}
   * @property {import('svelte').Snippet} [children]
   */

  /** @type {Props} */
  let { data, children } = $props();
// isAuthed is derived synchronously from server data so there is no
// flash of the login wall after a successful login redirect.
let isAuthed = $state(!!data.tok);
onMount(async () => {
    // Check session expiry via the 'when' cookie
    const cookieRe = document.cookie
      .split('; ')
      .find(row => row.startsWith('when='));
    if (cookieRe != null) {
      const cookieR = cookieRe.split('=')[1];
      const today = Date.now();
      if (new Date(+cookieR + 2592000000).getTime() < today) {
        goto('/login');
        return;
      }
    }

    if (data.tok) {
      console.log('authed');
      // The conversations are read when the chat panel opens (footer/foot.svelte).
      if (data.un) username.set(data.un);
      // data.tok is now just a boolean login flag; the socket authenticates from
      // the HttpOnly cookie, so no token is passed (initialWebSP ignores arg 1).
      listenForForumChanges(data.uid);
      initialWebSP(null, data.uid);
      // Phase 1 of PLAN_user_sovereign_consent: idempotent identity bootstrap.
      // Fire-and-forget. Failures (browser unsupported, mirror unreachable)
      // surface in the UI via consentStatus; they never block the layout.
      if (data.uid) bootstrapConsentIdentity(data.uid).catch(() => { /* noop */ });
    }
});

// The distributed ledger: this device keeps the signed chain and the bundle of
// every rikma of the member, not only the ones they open. Late and in the
// background, so it never competes with the page they came for.
const LEDGER_KEEPER_DELAY_MS = 15_000;
onMount(() => {
    if (!data.tok || !data.uid) return;
    const uid = String(data.uid);
    const timer = setTimeout(() => {
      import('$lib/client/ledgerKeeper').then((m) => m.keepMyLedgers(uid)).catch(() => { /* next visit */ });
    }, LEDGER_KEEPER_DELAY_MS);
    return () => clearTimeout(timer);
});
function reg (){
  if ($lang && $lang == "he"){
    goto("/",)
  } else if ($lang == "en"){
    goToPath("/en")
  } else if ($lang == "ar"){
    goToPath("/ar")
  } else {
    goto("/",)
  }
}
function login () { 
    goto (`/login${data.from ? "?from=" + data.from : ""}`,)
}



</script>


{#if isAuthed}
{#if $showFoot}
<main class="h-screen min-w-screen absolute top-0 end-0">
  <Foot un={data.un} idL={data.uid}/>
  <Tour TourTip={TourTip}></Tour>
    </main>
 {/if}
  {@render children?.()}

  {:else}
<div class="a  bg-gradient-to-br from-gra to-grb">
    <div class="b border border-barbi button-bronze">
<h1 class=" font-bold text-2xl p-2">{$t('auth.needRegistration')}</h1>
<div class="flex flex-row flex-auto justify-between">
<button class=" m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink  text-gold hover:text-barbi font-bold  py-2 px-4" onclick={reg}>{$t('auth.login.signupLink')}</button>
<button class="m-2 border border-gold hover:border-barbi bg-gradient-to-br hover:from-gra hover:via-grb hover:via-gr-c hover:via-grd hover:to-gre from-barbi to-mpink  text-gold hover:text-barbi font-bold  py-2 px-4 " onclick={login}>{$t('home.cta.login')}</button>
</div></div></div>
{/if}
<style>
   .ww2{
      top: calc(100% - 105px);
      inset-inline-start: calc(100% - 55px);
            width: 50px;
      height: 50px;
   }
    .ww3{
      top: calc(100% - 35px);
      inset-inline-start: calc(100% - 35px);
            width: 25px;
      height: 25px;
        box-shadow: 0 5px 15px 0px rgba(0,0,0,0.6);

   }
    .ww1{
      top: calc(100% - 55px);
      inset-inline-start: calc(100% - 105px);
            width: 50px;
      height: 50px;
    }
 .ww{

      border-radius: 50%;
      	background: rgb(26, 188, 156);
	background: -moz-linear-gradient(-45deg, rgba(26, 188, 156, 1) 0%, rgba(142, 68, 173, 1) 100%);
	background: -webkit-linear-gradient(-45deg, rgba(26, 188, 156, 1) 0%, rgba(142, 68, 173, 1) 100%);
	background: linear-gradient(135deg, rgba(26, 188, 156, 1) 0%, rgba(142, 68, 173, 1) 100%);

      box-shadow: 0 10px 30px 0px rgba(0,0,0,0.6);
	transform: translatey(0px);
	animation: float 6s ease-in-out infinite;
    }
    @keyframes float {
	0% {
		box-shadow: 0 5px 15px 0px rgba(0,0,0,0.6);
		transform: translatey(0px);
	}
	50% {
		box-shadow: 0 25px 15px 0px rgba(0,0,0,0.2);
		transform: translatey(-20px);
	}
	100% {
		box-shadow: 0 5px 15px 0px rgba(0,0,0,0.6);
		transform: translatey(0px);
	}
}
    .b{
        display: grid;
        align-items: center;
        justify-content: center;
    }
    .a{
      
        height: 100vh;
        width: 100vw;
         display: grid;
        align-items: center;
        justify-content: center;
    }
</style>
