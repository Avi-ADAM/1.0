import { describe, it, expect } from 'vitest';
import { planWidgetAction, shapeMission, widgetState } from './widget';

const row = (id: string, name: string, timer: any = null, projectId = '10') => ({
  id,
  attributes: {
    name,
    project: { data: { id: projectId, attributes: { projectName: 'Rikma' } } },
    activeTimer: { data: timer ? { id: `t${id}`, attributes: timer } : null }
  }
});

const now = new Date('2026-12-14T10:00:00Z');

describe('shapeMission', () => {
  it('a running timer counts its open interval up to now', () => {
    const m = shapeMission(row('1', 'A', { isActive: true, timers: [{ start: '2026-12-14T08:00:00Z', stop: '2026-12-14T09:00:00Z' }, { start: '2026-12-14T09:30:00Z', stop: null }] }), now);
    expect(m.running).toBe(true);
    expect(m.runningSince).toBe('2026-12-14T09:30:00Z');
    expect(m.unsavedHours).toBe(1.5);
  });
  it('a saved timer is history: not running, nothing unsaved', () => {
    const m = shapeMission(row('1', 'A', { isActive: true, saved: true, timers: [{ start: '2026-12-14T08:00:00Z' }] }), now);
    expect(m.running).toBe(false);
    expect(m.unsavedHours).toBe(0);
  });
});

describe('widgetState', () => {
  it('puts the running mission first, then unsaved hours, then by name', () => {
    const s = widgetState(
      [
        row('1', 'b'),
        row('2', 'c', { isActive: false, timers: [{ start: '2026-12-14T08:00:00Z', stop: '2026-12-14T09:00:00Z' }] }),
        row('3', 'a'),
        row('4', 'z', { isActive: true, timers: [{ start: '2026-12-14T09:00:00Z' }] })
      ],
      now
    );
    expect(s.missions.map((m) => m.missionId)).toEqual(['4', '2', '3', '1']);
    expect(s.running?.missionId).toBe('4');
  });
});

describe('planWidgetAction', () => {
  const running = row('1', 'Running', { isActive: true, timers: [{ start: '2026-12-14T09:00:00Z' }] });
  const idle = row('2', 'Idle');

  it('refuses a mission that is not the caller\'s', () => {
    expect(planWidgetAction([idle], 'start', '99', false)).toMatchObject({ kind: 'refuse', status: 404 });
    expect(planWidgetAction([idle], 'stop', '99', false)).toMatchObject({ kind: 'refuse', status: 404 });
  });
  it('starting while another runs needs switch', () => {
    expect(planWidgetAction([running, idle], 'start', '2', false)).toMatchObject({ kind: 'refuse', status: 409, code: 'otherRunning' });
    const p = planWidgetAction([running, idle], 'start', '2', true);
    expect(p.kind).toBe('start');
    expect((p as any).stopFirst.id).toBe('1');
  });
  it('start on the running mission and stop with nothing running are no-ops', () => {
    expect(planWidgetAction([running], 'start', '1', false)).toEqual({ kind: 'noop', reason: 'alreadyRunning' });
    expect(planWidgetAction([idle], 'stop', undefined, false)).toEqual({ kind: 'noop', reason: 'notRunning' });
  });
  it('stop without a mission stops whatever runs', () => {
    expect(planWidgetAction([idle, running], 'stop', undefined, false)).toMatchObject({ kind: 'stop', row: { id: '1' } });
  });
});
