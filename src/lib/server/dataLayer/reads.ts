/**
 * The site's reads, answered by our own engine (docs/inprogress/PLAN_OWN_DATA_LAYER.md §9,
 * stage 1). Like the write door it stands on the server's `fetch`, so nothing that asks
 * knows which of the two answered.
 *
 *   DATA_ENGINE=own      answered here. Needs DATA_DB_URL.
 *   DATA_ENGINE=shadow   (or unset) Strapi answers and ours is compared: shadow.ts.
 *   DATA_ENGINE=off      Strapi alone.
 *
 * What it cannot answer it leaves to Strapi, on the same tables: a question it does not
 * know, a token it does not recognise, and a member whose role does not see everything the
 * question touches. So a field that Strapi hides from members stays hidden.
 */
import { env } from '$env/dynamic/private';
import { addresses, graphqlCall, type GraphqlCall } from './call';

type Fetch = typeof globalThis.fetch;

export const readsAreOurs = () => Boolean(env.DATA_DB_URL) && env.DATA_ENGINE === 'own';

async function load() {
  const [{ askedOf, callerOf, mayDo }, { tally, reasonOf }, db, write, { createEngine }] = await Promise.all([
    import('./asked'), import('./tally'), import('./db'), import('./writeDb'), import('$lib/dataLayer/read')
  ]);
  const tell = tally('data-reads', ['done']);

  return async (call: GraphqlCall, strapi: Fetch): Promise<Response | null> => {
    const asked = askedOf(call, 'query');
    if (!asked) return null;
    try {
      const caller = await callerOf(asked.headers, strapi);
      if (!caller || !(await mayDo(db.runRead, db.dialect, caller, asked))) {
        tell('left to strapi', asked.name, { at: caller ? `${caller.kind} role` : 'token' });
        return null;
      }
      // Inside a transaction of ours, what it has written so far is there to be read.
      const engine = write.inTransaction() ? createEngine(write.runWrite, write.dialect) : db.serverEngine();
      const data = await engine.read(asked.doc, asked.variables, caller.id);
      tell('done', asked.name);
      return new Response(JSON.stringify({ data }), { status: 200, headers: { 'content-type': 'application/json' } });
    } catch (e) {
      tell('left to strapi', asked.name, { at: reasonOf(e) });
      return null;
    }
  };
}
let answer: ReturnType<typeof load> | undefined;

/** Wraps the server's `fetch`. Everything but a read from Strapi's GraphQL passes untouched. */
export function withReads(inner: Fetch, graphqlUrls: string[]): Fetch {
  const strapi = addresses(graphqlUrls);
  return async (input, init) => {
    const call = await graphqlCall(input, init, strapi);
    return (call && (await (await (answer ??= load()))(call, inner))) ?? inner(input, init);
  };
}
