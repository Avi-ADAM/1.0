/**
 * Forgotten timers on a small fake of the two tables: asked at eight hours,
 * stopped at ten, and never when the member answered, stopped or restarted.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({}) as Record<string, string | undefined>);
vi.mock('$env/dynamic/private', () => ({ env }));

import { askForgottenTimers, matureTimerClock } from './forgotten';
import { clockOf, wasAutoStopped } from '$lib/timers/forgotten';

const H = 3_600_000;
const T0 = Date.parse('2026-12-30T06:00:00.000Z');
const iso = (h: number) => new Date(T0 + h * H).toISOString();

let timer: any;
let clock: any;
let writes: string[];
let told: any[];
let refreshed: string[];

const node = () => ({
  id: '7',
  attributes: { ...timer, timegrama: { data: clock ? { id: clock.id, attributes: { date: clock.date, done: clock.done } } : null } }
});

/** Applies the few mutations the module writes, so the next step reads what the last one wrote. */
const exec = async (q: string) => {
  if (!q.startsWith('mutation')) return { data: q.includes('timers(filters') ? { timers: { data: [node()] } } : { timer: { data: node() } } };
  writes.push(q);
  if (q.includes('updateTimer(')) {
    timer.isActive = false;
    timer.totalHours = Number(/totalHours: ([\d.]+)/.exec(q)![1]);
    timer.timers = [...q.matchAll(/\{ start: "([^"]+)", stop: "([^"]+)" \}/g)].map((m) => ({ start: m[1], stop: m[2] }));
  } else {
    clock = { id: clock?.id ?? '90', date: /date: "([^"]+)"/.exec(q)![1], done: /done: true/.test(q) };
  }
  return { data: {} };
};
const at = (h: number) => ({
  exec,
  now: T0 + h * H,
  wait: async () => {},
  tell: async (n: any) => void told.push(n),
  refresh: async (id: string) => void refreshed.push(id)
});

beforeEach(() => {
  delete env.FORGOTTEN_TIMERS;
  writes = [];
  told = [];
  refreshed = [];
  clock = null;
  timer = {
    isActive: true,
    saved: null,
    totalHours: 1,
    timers: [{ start: iso(-3), stop: iso(-2) }, { start: iso(0), stop: null }],
    users_permissions_user: { data: { id: '2' } },
    activeMesimabetahalich: { data: { id: '31', attributes: { name: 'Logo', finnished: null, lifecycle: null } } }
  };
});

describe('asking', () => {
  it('leaves a normal working day alone, and asks at eight hours, once', async () => {
    expect((await askForgottenTimers(at(7.9))).asked).toEqual([]);
    expect(writes).toEqual([]);

    expect((await askForgottenTimers(at(8))).asked).toEqual(['7']);
    expect(clock).toMatchObject({ date: iso(10), done: false });
    expect(told[0]).toMatchObject({ to: { userIds: ['2'] }, url: '/timers?editTime=31' });
    expect(refreshed).toEqual(['2']);

    expect((await askForgottenTimers(at(8.5))).asked).toEqual([]);
    expect(told).toHaveLength(1);
  });

  it('gives the whole time to answer to somebody who is asked late', async () => {
    await askForgottenTimers(at(9));
    expect(clock.date).toBe(iso(11));
  });

  it('stops at the limit what is already far past it, instead of asking', async () => {
    const r = await askForgottenTimers(at(40));
    expect(r).toMatchObject({ asked: [], stopped: ['7'] });
    expect(timer).toMatchObject({ isActive: false, totalHours: 11 });
    expect(timer.timers[1]).toEqual({ start: iso(0), stop: iso(10) });
  });

  it('does not touch a timer of a mission that is over, or of none', async () => {
    timer.activeMesimabetahalich.data.attributes.finnished = true;
    await askForgottenTimers(at(40));
    timer.activeMesimabetahalich = { data: null };
    await askForgottenTimers(at(40));
    expect(writes).toEqual([]);
  });
});

describe('the clock runs out', () => {
  beforeEach(async () => {
    await askForgottenTimers(at(8));
    writes = [];
    told = [];
  });

  it('stops the open stretch at its limit, keeps the earlier ones, and files nothing', async () => {
    // Late by an hour: the recorded end is the clock's, not the moment it was noticed.
    expect(await matureTimerClock(at(11), '7')).toBe('stopped');
    expect(timer).toMatchObject({ isActive: false, totalHours: 11 });
    expect(timer.timers).toEqual([{ start: iso(-3), stop: iso(-2) }, { start: iso(0), stop: iso(10) }]);
    expect(writes.join()).not.toContain('saved');
    expect(told).toHaveLength(1);
    expect(wasAutoStopped(timer.timers[1], clockOf(node().attributes))).toBe(true);
    expect(wasAutoStopped(timer.timers[0], clockOf(node().attributes))).toBe(false);
  });

  it('keeps a timer whose member answered, and asks again four hours later', async () => {
    clock = { id: '90', date: iso(8.5), done: true };
    expect(await matureTimerClock(at(10), '7')).toBe('answered');
    expect((await askForgottenTimers(at(12.4))).asked).toEqual([]);
    expect((await askForgottenTimers(at(12.5))).asked).toEqual(['7']);
    expect(clock).toEqual({ id: '90', date: iso(14.5), done: false });
  });

  it('leaves a clock whose date was moved since it was read', async () => {
    clock.date = iso(14);
    expect(await matureTimerClock(at(10), '7')).toBe('moved');
    expect(writes).toEqual([]);
  });

  it('leaves a timer that was stopped, or stopped and started again', async () => {
    timer.timers = [{ start: iso(-3), stop: iso(-2) }, { start: iso(0), stop: iso(9) }, { start: iso(9.5), stop: null }];
    timer.totalHours = 10;
    expect(await matureTimerClock(at(10), '7')).toBe('restarted');
    timer.isActive = false;
    timer.timers.pop();
    expect(await matureTimerClock(at(10), '7')).toBe('notRunning');
    expect(writes).toEqual([]);
  });

  it('stops nothing when it is switched off', async () => {
    env.FORGOTTEN_TIMERS = 'off';
    expect(await matureTimerClock(at(10), '7')).toBe('off');
    expect(writes).toEqual([]);
  });
});
