import { beforeEach, describe, expect, it, vi } from 'vitest';

const env: Record<string, string> = {};
vi.mock('$env/dynamic/private', () => ({ env }));

const { fetchServerLines, readLine } = await import('./serverLines');
const { reportsUpkeep } = await import('./upkeep');
const { mayHandleReports } = await import('./access');

const line = (more: Record<string, unknown>) => JSON.stringify({ level: 'info', time: '2026-12-25T15:20:37Z', msg: 'request', reqId: 'req-12345678', ...more });
const asked = new Set(['req-12345678']);
const axiom = (...raw: string[]) =>
  vi.fn(async () => new Response(JSON.stringify({ tables: [{ fields: [{ name: '_time' }, { name: 'message' }], columns: [raw.map(() => ''), raw] }] })));

beforeEach(() => {
  for (const k of Object.keys(env)) delete env[k];
});

describe("the server's lines", () => {
  it("are the reporter's own or nobody's", () => {
    expect(readLine(line({ uid: '12' }), '12', asked)?.msg).toBe('request');
    expect(readLine(line({ uid: null }), null, asked)?.msg).toBe('request');
    expect(readLine(line({ uid: '13' }), '12', asked)).toBeNull();
    expect(readLine(line({ uid: null, userId: '13' }), '12', asked)).toBeNull();
    expect(readLine(line({ uid: '12' }), null, asked)).toBeNull();
    expect(readLine(line({ reqId: 'req-another1' }), '12', asked)).toBeNull();
    expect(readLine('not json', '12', asked)).toBeNull();
  });

  it('carry why it failed, without an address', () => {
    const l = readLine(line({ actionKey: 'createMashaabim', errorCode: 'VALIDATION_FAILED', reason: 'Missing required parameter: name', ip: '1.2.3.4' }), null, asked)!;
    expect(l).toMatchObject({ action: 'createMashaabim', why: 'Missing required parameter: name' });
    expect(JSON.stringify(l)).not.toContain('1.2.3.4');
  });

  it('are asked for only by ids that are ids', async () => {
    env.AXIOM_QUERY_TOKEN = 't';
    const f = axiom(line({}));
    const got = await fetchServerLines({ ids: ['req-12345678', '") | union other //'], reporter: null, around: new Date() }, f as any);
    expect(got).toHaveLength(1);
    const [, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body)).apl).toContain('in ("req-12345678")');
  });

  it('without a token there is nothing to ask, which is not an empty answer', async () => {
    expect(await fetchServerLines({ ids: ['req-12345678'], reporter: null, around: new Date() })).toBeNull();
  });
});

describe('upkeep', () => {
  it('adds the lines once, and deletes what is past its time', async () => {
    env.AXIOM_QUERY_TOKEN = 't';
    const now = new Date('2026-12-25T16:00:00Z');
    const context = { v: 1, page: { route: '/' }, env: {}, events: [{ ago: 1, kind: 'call', method: 'GET', path: '/api/x', status: 500, ms: 1, reqId: 'req-12345678' }] };
    const calls: [string, any][] = [];
    let past = [{ id: '3' }];
    const run = async (qid: string, vars: any) => {
      calls.push([qid, vars]);
      if (qid === 'siteReportsPastContext') return { data: { siteReports: { data: past } } };
      if (qid === 'clearSiteReportContext') past = [];
      if (qid === 'siteReportsWithContext')
        return {
          data: {
            siteReports: {
              data: [
                { id: '1', attributes: { userId: null, createdAt: '2026-12-25T15:50:00Z', context } },
                { id: '2', attributes: { userId: null, createdAt: '2026-12-25T15:50:00Z', context: { ...context, server: [] } } },
                { id: '4', attributes: { userId: null, createdAt: '2026-12-25T15:59:30Z', context } }
              ]
            }
          }
        };
      return {};
    };
    expect(await reportsUpkeep(run, now, axiom(line({ status: 500 })) as any)).toEqual({ filled: 1, cleared: 1 });
    const stored = calls.filter(([q]) => q === 'setSiteReportContext');
    expect(stored.map(([, v]) => v.id)).toEqual(['1']);
    expect(stored[0][1].context.server[0].status).toBe(500);
  });
});

describe('who may read reports', () => {
  const strapi = (member: boolean) => ({
    execute: vi.fn(async () => ({ data: { usersPermissionsUser: { data: { attributes: { projects_1s: { data: member ? [{ id: '1' }] : [] } } } } } }))
  });

  it('a member of the central rikma, and only those named when some are', async () => {
    expect(await mayHandleReports('12', 'j', fetch, strapi(true))).toBe(true);
    expect(await mayHandleReports('12', 'j', fetch, strapi(false))).toBe(false);
    expect(await mayHandleReports(null, 'j', fetch, strapi(true))).toBe(false);
    env.REPORT_HANDLER_IDS = '7, 8';
    expect(await mayHandleReports('12', 'j', fetch, strapi(true))).toBe(false);
    expect(await mayHandleReports('7', 'j', fetch, strapi(false))).toBe(false);
    expect(await mayHandleReports('7', 'j', fetch, strapi(true))).toBe(true);
  });
});
