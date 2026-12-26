import { redirect } from '@sveltejs/kit';
import { loginPathBackTo } from '$lib/server/memberRoutes.js';
import { needsDeclaration } from '$lib/server/declaration.js';

export async function load({ locals, url, cookies, fetch }) {
    const tok = locals.tok;

    // Server-side auth guard: redirect unauthenticated users to login
    // before the page renders, eliminating the login-wall flash/loop.
    if (!tok) {
        throw redirect(303, loginPathBackTo(url.pathname, url.search));
    }

    // Every account opens with the personal declaration. A member from before it
    // meets it once on the way in, and goes on to this same page either way.
    if (locals.uid && (await needsDeclaration({ uid: String(locals.uid), cookies, url }, fetch))) {
        throw redirect(303, `/declaration?from=${encodeURIComponent(url.pathname + url.search)}`);
    }

    const userAgent = locals.userAgent;
    const un = locals.un;
    const from = url.pathname;
    const uid = locals.uid;
    console.log(from);
    return {
        userAgent,
        // SECURITY: expose only a boolean login flag — never the raw JWT. The
        // token stays in the HttpOnly cookie (used above for the redirect guard);
        // the client uses `tok` as a login flag and the socket authenticates from
        // the cookie.
        tok: !!tok,
        from,
        un,
        uid,
        // The session could not be checked this time (network) — not a sign-out.
        identityUnreachable: !uid && locals.identityUnreachable === true
    };
}