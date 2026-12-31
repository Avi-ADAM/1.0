/**
 * The meeting half of the Chrome extension (`extensions/chrome-timer`), read
 * through `/api/meeting-widget`. Pure.
 *
 * Built from qid `23myUserMeeting`: one row per meeting the member is in, each
 * carrying their own availability for it, so everything here is about their own
 * switch and meetings they take part in.
 */
import { memberName } from '../translation/displayName.js';
import { goldenMeetingHref, meetingsAppUrl } from './goldenMeeting.js';

/**
 * - `waiting`: someone pressed start, is still there, and this member has not joined yet.
 * - `live`: the meeting is running.
 * - `starting`: this member joined; others have not.
 * - `ready`: everyone is available, it can start.
 * - `some` / `none`: some of the others are available, or nobody.
 * - `solo`: no other member in it (guests come by link).
 */
export type MeetingStatus = 'waiting' | 'live' | 'starting' | 'ready' | 'some' | 'none' | 'solo';

export interface WidgetMeeting {
  meetingId: string;
  name: string;
  /** Its page on the meetings site. */
  url: string;
  status: MeetingStatus;
  /** The other members who are available now, by name. */
  availableNow: string[];
  /** The member's own availability for this meeting. */
  mine: boolean;
}

export interface MeetingWidgetState {
  availability: {
    /** Available for at least one meeting. */
    on: boolean;
    /** How many of the member's meetings the availability covers. */
    count: number;
    total: number;
    /** When the first of them switches off by itself. */
    until: string | null;
  };
  meetings: WidgetMeeting[];
  /** Opens a new meeting on the meetings site. */
  newUrl: string;
}

type Row = any;

export interface MyMeetingRow {
  meeting: Row;
  available: boolean;
  until: string | null;
  ready: boolean;
}

/** Past its time a row is off, even before /api/cron/availability has swept it. */
function stillAvailable(attrs: any, now: Date): boolean {
  if (attrs?.available !== true) return false;
  return !attrs.availableUntil || Date.parse(attrs.availableUntil) > now.getTime();
}

/** The member's meetings with their own row's state. A profile left without a meeting (archived) is dropped. */
export function myMeetingRows(res: any, now: Date = new Date()): MyMeetingRow[] {
  const out = new Map<string, MyMeetingRow>();
  for (const pu of res?.data?.pgishausers?.data ?? []) {
    const a = pu?.attributes ?? {};
    const available = stillAvailable(a, now);
    for (const meeting of a.pgishas?.data ?? []) {
      if (meeting?.id == null || out.has(String(meeting.id))) continue;
      out.set(String(meeting.id), {
        meeting,
        available,
        until: available ? (a.availableUntil ?? null) : null,
        ready: a.readyForStart === true
      });
    }
  }
  return [...out.values()];
}

const RANK: Record<MeetingStatus, number> = { waiting: 0, live: 1, starting: 2, ready: 3, some: 4, none: 5, solo: 6 };

function shapeMeeting(row: MyMeetingRow, uid: string, lang: string | null | undefined): WidgetMeeting {
  const a = row.meeting.attributes ?? {};
  const others = (a.pgishausers?.data ?? [])
    .map((p: any) => ({ ...p?.attributes, user: p?.attributes?.users_permissions_user?.data }))
    .filter((p: any) => p.user?.id != null && String(p.user.id) !== uid);
  const here = others.filter((p: any) => p.available === true);

  let status: MeetingStatus;
  if (a.isLive === true) status = 'live';
  // A start nobody followed up stays `pendingStart` for good. It only waits for
  // this member while someone who pressed or joined is still available.
  else if (a.pendingStart === true && here.some((p: any) => p.readyForStart === true) && !row.ready) status = 'waiting';
  else if (a.pendingStart === true && row.ready && row.available) status = 'starting';
  else if (others.length === 0) status = 'solo';
  else if (row.available && here.length === others.length) status = 'ready';
  else status = here.length > 0 ? 'some' : 'none';

  return {
    meetingId: String(row.meeting.id),
    name: a.name ?? '',
    url: meetingsAppUrl(`/meeting/${encodeURIComponent(String(row.meeting.id))}`),
    status,
    availableNow: here.map((p: any) => memberName(p.user, lang)).filter(Boolean),
    mine: row.available
  };
}

/** What needs the member first, then the newest (ids grow with creation). */
export function meetingWidgetState(rows: MyMeetingRow[], uid: string, lang?: string | null): MeetingWidgetState {
  const on = rows.filter((r) => r.available);
  const untils = on.map((r) => r.until).filter((u): u is string => !!u);
  return {
    availability: {
      on: on.length > 0,
      count: on.length,
      total: rows.length,
      until: untils.length ? untils.reduce((a, b) => (Date.parse(b) < Date.parse(a) ? b : a)) : null
    },
    meetings: rows
      .map((r) => shapeMeeting(r, uid, lang))
      .sort((a, b) => RANK[a.status] - RANK[b.status] || Number(b.meetingId) - Number(a.meetingId)),
    newUrl: goldenMeetingHref()
  };
}

export type MeetingWidgetAction = 'on' | 'off' | 'extend';

/** The parameters of one `toggleOnline`. */
export interface ToggleParams {
  status: boolean;
  meetingId?: string;
  durationMinutes?: number;
}

/**
 * The `toggleOnline` calls one click makes. `extend` moves the end of what is
 * already on and nothing else: a member who is available for one meeting must
 * not become available for the rest by choosing another hour.
 */
export function planMeetingAction(rows: MyMeetingRow[], action: MeetingWidgetAction, durationMinutes?: number): ToggleParams[] {
  const time = durationMinutes ? { durationMinutes } : {};
  if (action === 'off') return rows.some((r) => r.available) ? [{ status: false }] : [];
  if (action === 'on') return rows.length ? [{ status: true, ...time }] : [];
  const on = rows.filter((r) => r.available);
  if (on.length === rows.length) return on.length ? [{ status: true, ...time }] : [];
  return on.map((r) => ({ status: true, meetingId: String(r.meeting.id), ...time }));
}
