/** The little of `pg` this folder uses; the package ships no types of its own. */
declare module 'pg' {
  export type CustomTypesConfig = { getTypeParser: (oid: number, format?: string) => (value: unknown) => unknown };
  class Pool {
    constructor(config: Record<string, unknown>);
    query(q: { text: string; values: unknown[]; types?: CustomTypesConfig }): Promise<{ rows: Record<string, unknown>[] }>;
    on(event: 'error', listener: (err: Error) => void): this;
    end(): Promise<void>;
  }
  const pg: { Pool: typeof Pool };
  export default pg;
}
