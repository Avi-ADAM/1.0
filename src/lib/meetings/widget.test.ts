import { describe, it, expect } from 'vitest';
import { meetingWidgetState, myMeetingRows, planMeetingAction } from './widget';

const NOW = new Date('2026-12-31T10:00:00Z');
const LATER = '2026-12-31T11:00:00Z';
const LATEST = '2026-12-31T15:00:00Z';
const PAST = '2026-12-31T09:59:00Z';

const person = (id: string, name: string, attrs: any = {}) => ({
  id: `pu-${id}`,
  attributes: { available: false, readyForStart: false, users_permissions_user: { data: { id, attributes: { username: name } } }, ...attrs }
});
/** One row of `23myUserMeeting`: my profile, in one meeting with `others`. */
const row = (meetingId: string, me: any = {}, others: any[] = [], meeting: any = {}) => ({
  id: `me-${meetingId}`,
  attributes: {
    available: false,
    ...me,
    pgishas: { data: [{ id: meetingId, attributes: { name: `M${meetingId}`, pgishausers: { data: [person('7', 'Me', me), ...others] }, ...meeting } }] }
  }
});
const res = (...rows: any[]) => ({ data: { pgishausers: { data: rows } } });
const state = (...rows: any[]) => meetingWidgetState(myMeetingRows(res(...rows), NOW), '7', 'en');

describe('meetingWidgetState', () => {
  it('is off with no meetings, and offers to open one', () => {
    const s = state();
    expect(s.availability).toEqual({ on: false, count: 0, total: 0, until: null });
    expect(s.newUrl).toContain('new=1');
  });

  it('drops a profile whose meeting was archived', () => {
    expect(state({ id: 'x', attributes: { available: true, pgishas: { data: [] } } }).availability.on).toBe(false);
  });

  it('counts the meetings I am available for and shows the earliest end', () => {
    const s = state(row('1', { available: true, availableUntil: LATEST }), row('2', { available: true, availableUntil: LATER }), row('3'));
    expect(s.availability).toEqual({ on: true, count: 2, total: 3, until: LATER });
  });

  it('is off once the time has passed, before the cron sweeps it', () => {
    expect(state(row('1', { available: true, availableUntil: PAST })).availability.on).toBe(false);
  });

  it('names who is available, never me', () => {
    const [m] = state(row('1', { available: true, availableUntil: LATER }, [person('8', 'Dana', { available: true }), person('9', 'Yossi')])).meetings;
    expect(m.availableNow).toEqual(['Dana']);
    expect(m.status).toBe('some');
    expect(m.url).toBe('https://meetings.1lev1.com/meeting/1');
  });

  it('is ready only when I am available too', () => {
    const dana = person('8', 'Dana', { available: true });
    expect(state(row('1', { available: true, availableUntil: LATER }, [dana])).meetings[0].status).toBe('ready');
    expect(state(row('1', {}, [dana])).meetings[0].status).toBe('some');
  });

  it('waits for me while someone who pressed start is still there', () => {
    const me = { available: true, availableUntil: LATER };
    const pending = { pendingStart: true };
    const there = person('8', 'Dana', { available: true, readyForStart: true });
    const left = person('8', 'Dana', { available: false, readyForStart: false });
    expect(state(row('1', me, [there], pending)).meetings[0].status).toBe('waiting');
    expect(state(row('1', { ...me, readyForStart: true }, [there], pending)).meetings[0].status).toBe('starting');
    // An abandoned start must not leave the toolbar shouting for ever.
    expect(state(row('1', me, [left], pending)).meetings[0].status).toBe('none');
  });

  it('puts the meeting that waits for me first, then the newest', () => {
    const s = state(
      row('1', { available: true, availableUntil: LATER }, [person('8', 'D', { available: true, readyForStart: true })], { pendingStart: true }),
      row('2', {}, [person('8', 'D')]),
      row('3', {}, [person('8', 'D')])
    );
    expect(s.meetings.map((m) => m.meetingId)).toEqual(['1', '3', '2']);
  });
});

describe('planMeetingAction', () => {
  const rows = (...r: any[]) => myMeetingRows(res(...r), NOW);
  const on = { available: true, availableUntil: LATER };

  it('switches everything on or off in one call', () => {
    expect(planMeetingAction(rows(row('1'), row('2')), 'on', 120)).toEqual([{ status: true, durationMinutes: 120 }]);
    expect(planMeetingAction(rows(row('1', on), row('2')), 'off')).toEqual([{ status: false }]);
  });

  it('does nothing where there is nothing to do', () => {
    expect(planMeetingAction([], 'on', 60)).toEqual([]);
    expect(planMeetingAction(rows(row('1')), 'off')).toEqual([]);
    expect(planMeetingAction(rows(row('1')), 'extend', 60)).toEqual([]);
  });

  it('extending touches only the meetings already on', () => {
    expect(planMeetingAction(rows(row('1', on), row('2')), 'extend', 240)).toEqual([{ status: true, meetingId: '1', durationMinutes: 240 }]);
    expect(planMeetingAction(rows(row('1', on), row('2', on)), 'extend', 240)).toEqual([{ status: true, durationMinutes: 240 }]);
  });
});
