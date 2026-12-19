// An approval whose rikma, member or mission relation comes back empty used to
// throw "Cannot read properties of null (reading 'id')" on every run, so its
// clock never closed (finiapruval 129 was retried every ten minutes).
import { describe, it, expect, vi, beforeEach } from 'vitest';

const sendToAdmin = vi.fn();
const tellMatured = vi.fn();
const execute = vi.fn();

vi.mock('$env/dynamic/private', () => ({ env: { ADMINMONTHER: 'test' } }));
vi.mock('$lib/server/sendToAdmin.js', () => ({ SendToAdmin: (...a: unknown[]) => sendToAdmin(...a) }));
vi.mock('$lib/server/notifications/matured', () => ({ tellMatured: (...a: unknown[]) => tellMatured(...a) }));
vi.mock('$lib/server/actions', () => ({ strapiClient: { execute: (...a: unknown[]) => execute(...a) } }));
vi.mock('$lib/server/archive/exec.js', () => ({ execFromAdmin: vi.fn() }));
vi.mock('$lib/server/sheirut/overCap.js', () => ({
  capApproval: vi.fn(async () => null),
  askCustomerForOverrun: vi.fn()
}));

const { finiapp } = await import('./finiapp.svelte');

/** A finish approval (not a timer save), with each relation overridable. */
function approval(over: Record<string, unknown> = {}, mbaOver: Record<string, unknown> = {}) {
  return {
    data: {
      finiapruval: {
        data: {
          id: '129',
          attributes: {
            archived: false,
            isTimerSave: false,
            noofhours: 3,
            missname: 'Logo',
            why: 'done',
            perhour: 50,
            vots: [],
            timer: { data: null },
            mesimabetahalich: {
              data: {
                id: '40',
                attributes: {
                  perhour: 50,
                  totalHoursSaved: 0,
                  mission: { data: { id: '7' } },
                  project: { data: { id: '2', attributes: { user_1s: { data: [] } } } },
                  finnished_missions: { data: [] },
                  ...mbaOver
                }
              }
            },
            project: { data: { id: '2' } },
            users_permissions_user: { data: { id: '9' } },
            what: { data: null },
            ...over
          }
        }
      }
    }
  };
}

/** The mutations sent after the read (approval and clock). */
const writes = () => sendToAdmin.mock.calls.slice(1).map((c) => String(c[0]));
/** The qids the books were written with, by name. */
const filed = () => Object.fromEntries(execute.mock.calls.map((c) => [c[0], c[1]]));

describe('finiapp with empty relations', () => {
  beforeEach(() => {
    sendToAdmin.mockReset();
    tellMatured.mockReset();
    execute.mockReset();
    execute.mockResolvedValue({ data: {} });
  });

  it('matures as before when every relation is there', async () => {
    sendToAdmin.mockResolvedValueOnce(approval()).mockResolvedValue({ data: { ok: true } });
    await expect(finiapp('129', '600', fetch)).resolves.toBe('sucsses129');
    const final = filed()['119createFinnishedMissionFinal'];
    expect(final).toMatchObject({ mission: '7', project: '2', users_permissions_user: '9', noofhours: 3 });
    expect(filed()['105updateMesimabetahalichForFinish']).toMatchObject({ id: '40', finnished: true });
    expect(writes()[0]).toContain('archived: true');
    expect(writes()[0]).toContain('updateTimegrama(id: 600, data: { done: true })');
  });

  it('takes the rikma from the mission when the approval has none', async () => {
    sendToAdmin.mockResolvedValueOnce(approval({ project: { data: null } })).mockResolvedValue({ data: { ok: true } });
    await expect(finiapp('129', '600', fetch)).resolves.toBe('sucsses129');
    expect(filed()['119createFinnishedMissionFinal']).toMatchObject({ project: '2' });
  });

  it('files a timer save on a mission with no template (finiapruval 129)', async () => {
    sendToAdmin
      .mockResolvedValueOnce(approval({ isTimerSave: true }, { mission: { data: null } }))
      .mockResolvedValue({ data: { ok: true } });
    await expect(finiapp('129', '600', fetch)).resolves.toBe('sucsses129');
    const row = filed()['113createFinnishedMissionForTimerSave'];
    expect(row).toMatchObject({ mesimabetahalich: '40', noofhours: 3, project: '2' });
    expect(row.mission).toBeUndefined();
    expect(filed()['115updateMissionTotalHoursSaved']).toMatchObject({ id: '40', totalHoursSaved: 3 });
  });

  it('closes the clock, and leaves the approval alone, when there is no member', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    sendToAdmin.mockResolvedValueOnce(approval({ users_permissions_user: { data: null } })).mockResolvedValue({ data: {} });
    await finiapp('129', '600', fetch);
    expect(execute).not.toHaveBeenCalled();
    expect(writes()).toHaveLength(1);
    expect(writes()[0]).toContain('updateTimegrama(id: 600, data: { done: true })');
    expect(writes()[0]).not.toContain('updateFiniapruval');
    err.mockRestore();
  });

  it('closes the clock when the mission in progress is gone', async () => {
    sendToAdmin.mockResolvedValueOnce(approval({ mesimabetahalich: { data: null } })).mockResolvedValue({ data: {} });
    await finiapp('129', '600', fetch);
    expect(writes()).toHaveLength(1);
    expect(writes()[0]).toContain('done: true');
  });

  it('leaves the clock open when the books cannot be written', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    execute.mockRejectedValue(new Error('strapi down'));
    sendToAdmin.mockResolvedValueOnce(approval()).mockResolvedValue({ data: {} });
    await finiapp('129', '600', fetch);
    expect(writes()).toHaveLength(0);
    err.mockRestore();
  });
});
