/** What a request to Strapi's GraphQL asks, however it was handed to `fetch`. */
export type GraphqlCall = { url: string; init: RequestInit & { body: string } };

const same = (url: string) => {
  try {
    return new URL(url).href;
  } catch {
    return url;
  }
};
export const addresses = (urls: string[]) => new Set(urls.map(same));

/**
 * Null for anything else, and for what cannot be read. The caller's own request is
 * left whole. SvelteKit's own `fetch` (loads, actions) hands over a Request, the rest
 * an address and its options.
 */
export async function graphqlCall(input: RequestInfo | URL, init: RequestInit | undefined, urls: Set<string>): Promise<GraphqlCall | null> {
  try {
    const req = input instanceof Request ? input : null;
    const url = same(req ? req.url : String(input));
    if (!urls.has(url)) return null;
    const body = init?.body ?? (req?.body ? await req.clone().text() : null);
    if (typeof body !== 'string') return null;
    return { url, init: { ...init, method: 'POST', headers: init?.headers ?? req?.headers, body } };
  } catch {
    return null;
  }
}
