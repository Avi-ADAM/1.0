/**
 * The one door every write of the site goes through once Strapi no longer does them
 * (docs/inprogress/PLAN_OWN_DATA_LAYER.md §3, §9). It stands on the server's `fetch`, so
 * none of the places that send a mutation knows which of the two answered.
 *
 *   DATA_WRITES=strapi   (or unset) not there at all.
 *   DATA_WRITES=shadow   each write is rehearsed here first and taken back; then Strapi does
 *                        it, and what the two said and stored is compared.
 *   DATA_WRITES=own      it is done here: the rows and the line of who wrote them, together.
 *
 * Both of the last need DATA_WRITE_URL (scripts/deploy/data-writer.sh).
 */
import { env } from '$env/dynamic/private';
import { addresses, graphqlCall } from './call';

type Fetch = typeof globalThis.fetch;

export const doorMode = (): 'strapi' | 'shadow' | 'own' => {
  const mode = env.DATA_WRITES;
  return env.DATA_WRITE_URL && (mode === 'own' || mode === 'shadow') ? mode : 'strapi';
};

/** Wraps the server's `fetch`. Everything but a mutation to Strapi's GraphQL passes untouched. */
export function withDoor(inner: Fetch, graphqlUrls: string[]): Fetch {
  const strapi = addresses(graphqlUrls);
  return async (input, init) => {
    const call = await graphqlCall(input, init, strapi);
    if (!call?.init.body.includes('mutation')) return inner(input, init);
    // Loaded with the first write: a server that only draws pages pays nothing.
    const { done, rehearsed } = await import('./doorWork');
    return (doorMode() === 'own' ? done : rehearsed)(call, () => inner(input, init));
  };
}
