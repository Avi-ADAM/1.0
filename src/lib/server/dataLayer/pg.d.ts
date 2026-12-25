/** The little of `pg` this folder uses; the package ships no types of its own. */
declare module 'pg' {
  export type CustomTypesConfig = { getTypeParser: (oid: number, format?: string) => (value: unknown) => unknown };
  type Asked = { text: string; values?: unknown[]; types?: CustomTypesConfig };
  type Answer = { rows: Record<string, unknown>[]; rowCount: number | null };
  export interface PoolClient {
    query(q: Asked | string): Promise<Answer>;
    /** With an error, the connection is closed instead of going back to the pool. */
    release(broken?: Error | boolean): void;
  }
  export class Pool {
    constructor(config: Record<string, unknown>);
    connect(): Promise<PoolClient>;
    query(q: Asked | string): Promise<Answer>;
    on(event: 'error', listener: (err: Error) => void): this;
    end(): Promise<void>;
  }
  const pg: { Pool: typeof Pool };
  export default pg;
}
