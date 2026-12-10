/**
 * The Strapi side of the opportunity door: the service client, with the
 * verified caller always passed in by the code above it (never from a body).
 */
import type { Exec } from './ingest';

export function strapiExec(fetchInstance?: typeof fetch): Exec {
  return async (qid, variables) => {
    const { strapiClient } = await import('../actions/index.js');
    return strapiClient.execute(qid, variables, undefined, fetchInstance);
  };
}
