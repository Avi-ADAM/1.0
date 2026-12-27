import { heldOnPage } from '$lib/server/report/heldPage';

export function load({ locals, url, route, params }) {
    const userAgent = locals.userAgent;
    const tok = locals.tok
    const un = locals.un
    const from = url.pathname
    const uid = locals.uid
    console.log(from)
    return {
        userAgent,
        // SECURITY: expose only a boolean login flag — never the raw JWT. The
        // token stays in the HttpOnly cookie; consumers use `tok` as a login
        // flag and the socket authenticates from the cookie.
        tok: !!tok,
        from,
        un,
        uid,
        // Held back after a report: nobody gets the page but whoever stands behind it.
        held: heldOnPage(route.id, params, uid)
    };
}