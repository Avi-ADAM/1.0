import { describe, expect, it } from 'vitest';
import { readStoreRikmas } from './store';

const rikma = (id: string, name: string, members: string[]) => ({
  id,
  attributes: { projectName: name, user_1s: { data: members.map((m) => ({ id: m })) } }
});
const install = (key: string, state: string, pid: string) => ({ id: '1', attributes: { pluginKey: key, state, project: { data: { id: pid } } } });

const answer = (over: Record<string, unknown> = {}) => ({
  data: {
    usersPermissionsUser: { data: { id: '1', attributes: { projects_1s: { data: [rikma('1', 'א', ['1']), rikma('2', 'ב', ['1', '2'])] } } } },
    pluginInstalls: { data: [] },
    decisions: { data: [] },
    ...over
  }
});

describe('readStoreRikmas', () => {
  it('says who adds alone, where a plugin is on and where it is proposed', async () => {
    const res = await readStoreRikmas(
      async () =>
        answer({
          pluginInstalls: { data: [install('promo', 'active', '1'), install('kanban', 'removed', '2')] },
          decisions: { data: [{ id: '9', attributes: { pluginChange: [{ op: 'on', key: 'promo' }], projects: { data: [{ id: '2' }] } } }] }
        }),
      '1'
    );
    expect(res).toEqual([
      { id: '1', name: 'א', solo: true, on: ['promo'], onTable: {} },
      { id: '2', name: 'ב', solo: false, on: [], onTable: { promo: '9' } }
    ]);
  });

  it('a plugin that was put away can be added again', async () => {
    const res = await readStoreRikmas(async () => answer({ pluginInstalls: { data: [install('promo', 'removed', '1')] } }), '1');
    expect(res?.[0].on).toEqual([]);
  });

  it('is null, not "no rikmas", when it cannot be read', async () => {
    expect(await readStoreRikmas(async () => ({ errors: [{ message: 'x' }] }), '1')).toBeNull();
    expect(await readStoreRikmas(async () => { throw new Error('down'); }, '1')).toBeNull();
  });
});
