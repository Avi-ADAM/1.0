/**
 * activateBom — a deal puts a product's work in progress, but never work the
 * rikma is still voting on: an open pendm on a line means nobody has agreed to
 * that mission yet (nor to whom it goes).
 */
import { describe, it, expect, vi } from 'vitest';
import { activateBom } from './activateBom';

const line = (id: string, pendm: Record<string, unknown> | null, extra: Record<string, unknown> = {}) => ({
  id,
  attributes: {
    hoursPerUnit: 20,
    ratePerHour: 100,
    mode: 'createNew',
    pendm: { data: pendm ? { id: `p${id}`, attributes: { name: `m${id}`, rishon: { data: { id: '1' } }, ...pendm } } : null },
    mesimabetahalich: { data: null },
    ...extra
  }
});

function run(lines: any[]) {
  let n = 0;
  const exec = vi.fn(async (qid: string) => {
    if (qid === '139createMesimabetahalich') return { data: { createMesimabetahalich: { data: { id: String(++n + 900) } } } };
    return {};
  });
  const out = activateBom(exec, {
    projectId: '51',
    matanot: { id: '80', attributes: { name: 'אתר', matanot_recipe_missions: { data: lines }, matanot_recipe_resources: { data: [] } } },
    fallbackSellerId: '1'
  });
  return { exec, out };
}

describe('activateBom', () => {
  it('skips a line whose pendm is still an open vote', async () => {
    const { exec, out } = run([line('14', { archived: false })]);
    expect((await out).missionIds).toEqual([]);
    expect(exec).not.toHaveBeenCalled();
  });

  it('opens a decided line, and a legacy one with no archived flag', async () => {
    const { exec, out } = run([line('1', { archived: true }), line('2', {})]);
    expect((await out).missionIds).toEqual(['901', '902']);
    expect(exec.mock.calls.filter(([q]) => q === '139createMesimabetahalich')).toHaveLength(2);
  });

  it('opens a part of a wish for the provider who agreed, though its spec is stored archived: false', async () => {
    const { exec, out } = run([line('5', { archived: false, project: { data: null }, rishon: { data: null } }, { assignedMember: { data: { id: '7' } } })]);
    expect((await out).missionIds).toEqual(['901']);
    const [mission, act] = exec.mock.calls.map(([, v]: any) => v.data);
    expect(mission).toMatchObject({ users_permissions_user: '7', hoursassinged: 20, perhour: 100 });
    expect(act).toMatchObject({ my: '7', mesimabetahaliches: '901' });
  });

  it.each([
    ['a member only named on a proposal of the rikma', { project: { data: { id: '51' } } }, { assignedMember: { data: { id: '7' } } }],
    ['a part of a wish nobody took', { project: { data: null } }, { assignedMember: { data: null } }],
    ['a part opened to others', { project: { data: null }, open_mission: { data: { id: '60' } } }, { assignedMember: { data: { id: '7' } } }]
  ])('still opens nothing for %s', async (_name, spec, over) => {
    const { exec, out } = run([line('6', { archived: false, ...spec }, over)]);
    expect((await out).missionIds).toEqual([]);
    expect(exec).not.toHaveBeenCalled();
  });

  it('keeps the mission a line already holds, even if its pendm reads open', async () => {
    const { exec, out } = run([line('3', { archived: false }, { mesimabetahalich: { data: { id: '220' } } })]);
    expect((await out).missionIds).toEqual(['220']);
    expect(exec.mock.calls.some(([q]) => q === '139createMesimabetahalich')).toBe(false);
  });
});
