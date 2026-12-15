import { safeRedirectTarget, signupHrefFor } from '$lib/auth/redirectTarget.js';

export async function load({url, data}){
    const from = safeRedirectTarget(url.searchParams.get('from') ?? url.searchParams.get('redirect'), '');
    return{
        ...data,
        // Checked here rather than at each use: after sign-in this value goes
        // straight into `window.location.href`, so an unfiltered one would make
        // /login an open redirect. See $lib/auth/redirectTarget.js.
        // `redirect` is what /oauth/authorize sends (the consent page of an
        // agent connecting); it was never read, so a guest who logged in from
        // the OAuth window landed on /onboard instead of the consent.
        from,
        // A visitor sent by meetings.1lev1.com (or an agent's OAuth window) who
        // has no account yet must come back there after signing up, not land in
        // the onboarding — see signupHrefFor.
        signupHref: signupHrefFor(from, url.hostname),
        // /confirm-email lands here after a successful email confirmation when
        // there is no session cookie to continue (a different browser/device).
        confirmed: url.searchParams.get('confirmed') === '1',
        // Why a Google sign-in came back without a session ($lib/server/googleLogin.js).
        googleError: url.searchParams.get('google') ?? '',
        // hooks.server.js and the error screens add `expired=1` when they found a
        // dead session, so the page can say why the visitor is here again.
        expired: url.searchParams.get('expired') === '1'
    }
}
