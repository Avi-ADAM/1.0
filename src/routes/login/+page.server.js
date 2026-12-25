import { redirect } from '@sveltejs/kit';
import { DEFAULT_REDIRECT, safeRedirectTarget } from '$lib/auth/redirectTarget.js';
import { signInHome } from '$lib/concierge/regIntent.js';
import { googleLoginConfig, isEmbeddedBrowser } from '$lib/server/googleLogin.js';
import { setSessionCookies } from '$lib/server/sessionCookies.js';
import { authEngine } from '$lib/server/auth';

/**
 * The address is remembered at signup and re-stamped by /confirm-email, so the
 * user who just clicked the mail link only has to type the password. Read on
 * the server because the cookie may carry a `.1lev1.com` domain.
 */
export async function load({ cookies, locals, url, request }) {
    // Already signed in and sent here by a sister site (consensus.1lev1.com's
    // "log in" button carries `?from=<the page you were on>`): there is nothing
    // to type — go straight back. The session cookie is on .1lev1.com, so the
    // sister site sees it the moment it loads. Only for an absolute sister url;
    // an in-app `from` keeps the form (the expired-session flow relies on it).
    if (locals.tok && !locals.sessionExpired) {
        const from = safeRedirectTarget(url.searchParams.get('from'), '');
        if (/^https?:\/\//i.test(from) && new URL(from).hostname !== url.hostname) {
            redirect(303, from, { external: true });
        }
    }
    return {
        prefillEmail: cookies.get('email') ?? '',
        passkeyLogin: authEngine() === 'own',
        home: signInHome(cookies, DEFAULT_REDIRECT),
        googleLogin: googleLoginConfig() !== null && !isEmbeddedBrowser(request.headers.get('user-agent'))
    };
}

export const actions = {
    login: async ({ request, cookies, fetch, url }) => {
        const data = await request.formData();
        const email = data.get('email');
        const password = data.get('password');
        // The hidden field is filled from an already-checked value, but the form
        // is a public POST endpoint: anyone can send their own `from`.
        // With no destination asked for, a concierge customer goes to their
        // wishes — the default, /onboard, is the flow their track skips.
        const redirectTo = safeRedirectTarget(
            data.get('from'),
            signInHome(cookies, DEFAULT_REDIRECT)
        );

        if (!email || !password) {
            return { success: false, error: 'Please fill all fields.' };
        }

        try {
            // Through our own auth proxy — never straight at Strapi. As an
            // internal caller this action gets the jwt back in the body and
            // sets the session cookie itself, below.
            const response = await fetch('/api/auth/local', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ identifier: email, password })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error.message || 'Login failed');
            }

            const { jwt, user } = await response.json();

            setSessionCookies(cookies, url, { jwt, user, email: String(email) });

            console.log('login success, redirecting to', redirectTo);

            // Return the redirect target instead of throwing redirect().
            // Throwing redirect() inside use:enhance can strip Set-Cookie headers
            // from the action response before the browser can store the cookies.
            // The client-side enhance callback will do a full browser navigation
            // once it receives this success response (with the cookies already set).
            return { success: true, redirectTo };

        } catch (err) {
            console.error('Login error:', err);
            return {
                success: false,
                error: /** @type {Error} */ (err).message || 'An unexpected error occurred.'
            };
        }
    }
};
