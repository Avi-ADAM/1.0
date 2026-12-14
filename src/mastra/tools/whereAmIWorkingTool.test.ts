import { describe, it, expect, vi } from 'vitest';

vi.mock('@mastra/core/tools', () => ({ createTool: (t: any) => t }));
vi.mock('../../lib/send/sendToSer.js', () => ({ sendToSer: vi.fn() }));
vi.mock('../../lib/server/mcpContext.js', () => ({ getMcpContext: vi.fn() }));
vi.mock('./missionTimers', () => ({ openSegmentStart: () => '2026-12-14T08:00:00Z' }));
vi.mock('./agentTaskTools', () => ({
  taskAllowedByKey: (pid: string | null, keys?: string[]) => !keys?.length || (pid != null && keys.includes(pid))
}));

import { nextStep, whereAmIWorkingTool } from './whereAmIWorkingTool';
import { sendToSer } from '../../lib/send/sendToSer.js';
import { getMcpContext } from '../../lib/server/mcpContext.js';

const m = (id: string, name: string, timerRunning = false) => ({ missionId: id, missionName: name, timerRunning });

describe('nextStep', () => {
  it('no rikma: says the repository is not linked', () => {
    expect(nextStep([], [])).toMatch(/not linked/);
  });
  it('one mission, nothing running: start it', () => {
    expect(nextStep([{ projectName: 'A', missions: [m('7', 'Build')] }], [])).toMatch(/missionId 7/);
  });
  it('one mission, a timer elsewhere: ask before switching', () => {
    const s = nextStep([{ projectName: 'A', missions: [m('7', 'Build')] }], [{ missionId: '9', missionName: 'Other' }]);
    expect(s).toMatch(/ask/);
    expect(s).not.toMatch(/call timerActionTool/);
  });
  it('already running here: nothing to start', () => {
    expect(nextStep([{ projectName: 'A', missions: [m('7', 'Build', true)] }], [])).toMatch(/already running/);
  });
  it('several missions: ask which', () => {
    expect(nextStep([{ projectName: 'A', missions: [m('7', 'a'), m('8', 'b')] }], [])).toMatch(/ask which/);
  });
});

describe('whereAmIWorkingTool', () => {
  const run = (remote: string) => (whereAmIWorkingTool as any).execute({ remote });

  it('rejects a non-GitHub remote without querying', async () => {
    (getMcpContext as any).mockReturnValue({ userId: 1, fetchInstance: fetch });
    const r = await run('git@gitlab.com:o/r.git');
    expect(r.success).toBe(false);
    expect(sendToSer).not.toHaveBeenCalled();
  });

  it('joins the repository to the rikma and the user\'s missions there, within the key scope', async () => {
    (getMcpContext as any).mockReturnValue({ userId: 1, fetchInstance: fetch, keyProjects: ['10'] });
    (sendToSer as any).mockImplementation(async (_v: any, qid: string) => {
      if (qid === 'agentRikmasForRepo') {
        return { data: {
          projectRepos: { data: [{ id: 'r1', attributes: { owner: 'O', name: 'R', project: { data: { id: 10, attributes: { projectName: 'Ten' } } } } }] },
          projects: { data: [{ id: 11, attributes: { projectName: 'Eleven', githublink: 'https://github.com/o/r' } }] }
        } };
      }
      return { data: { usersPermissionsUser: { data: { attributes: { mesimabetahaliches: { data: [
        { id: 5, attributes: { name: 'Code', project: { data: { id: 10, attributes: { projectName: 'Ten' } } }, activeTimer: { data: null } } },
        { id: 6, attributes: { name: 'Elsewhere', project: { data: { id: 12, attributes: { projectName: 'Twelve' } } }, activeTimer: { data: { attributes: { isActive: true, timers: [] } } } } }
      ] } } } } } };
    });
    const r = await run('git@github.com:o/r.git');
    expect(r.success).toBe(true);
    expect(r.repository).toBe('o/r');
    // 11 is outside the key; 12's running timer too.
    expect(r.rikmas).toEqual([
      { projectId: '10', projectName: 'Ten', via: 'connectedRepo', missions: [{ missionId: '5', missionName: 'Code', timerRunning: false, runningSince: null }] }
    ]);
    expect(r.runningTimers).toEqual([]);
    expect(r.next).toMatch(/missionId 5/);
  });
});
