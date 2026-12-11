/**
 * Members finding members (docs/inprogress/PLAN_DISCOVERY_NETWORK.md §4.1,
 * stage 4): partner suggestions, the invitation a member sends with their own
 * click, and what the recipient sees.
 *
 * Consent, at every step:
 *  - only a member who turned discovery on is a candidate (`passive`: "members
 *    who fit may find and invite me"; `active`: that, and "look for partners
 *    for me"). Seeing suggestions takes `active`.
 *  - an invitation is the sender's click; AI may draft its note, the sender
 *    edits and sends it. Nothing is sent on a schedule or by an agent.
 *  - an invitation assigns nothing. It goes through the existing partner-invite
 *    engine: the recipient gets invitation cards on their heart and an email,
 *    offers themselves (or not) through the ordinary candidacy, and the rikma
 *    signs or lets silence sign.
 *  - caps on both ends (people.ts `outreachRefusal`), and every invitation and
 *    every quiet "pass" is a row in `outreach` — the audit and the counter. A
 *    full week on the recipient's side queues the invitation (`queued`, no
 *    email, invisible to them) for queue.ts to deliver later; every other cap
 *    refuses.
 *
 * A recipient's email is read here and handed to the invite engine; it is
 * never returned.
 */
import { scorePersonFit, outreachRefusal, PEOPLE_SHOWN, OUTREACH_CAPS, type PersonFit, type PersonSide, type OutreachRefusal } from '../../opportunities/people';
import { cleanText, COMPENSATIONS, type Compensation } from '../../opportunities/normalize';
import { shapeDiscoveryPrefs, type Exec } from '../opportunities/ingest';
import { shapeFitProfile } from '../opportunities/fit';

const DAY_MS = 24 * 60 * 60 * 1000;
export const CANDIDATE_LIMIT = 300;
/** Someone I invited or passed stays out of my suggestions this long. */
const HIDE_DAYS = 90;
export const NOTE_MAX = 1000;

export const NOT_READY_MESSAGE = 'Finding partners is not switched on yet on this server.';

let ready = false;
let readyAt = 0;
export async function outreachReady(exec: Exec, now = Date.now()): Promise<boolean> {
  if (ready) return true;
  if (now - readyAt < 60_000 && readyAt) return false;
  readyAt = now;
  try {
    const res = await exec('outreachSchema', {});
    ready = Array.isArray(res?.data?.outreaches?.data);
  } catch {
    ready = false;
  }
  return ready;
}
export function resetOutreachReadiness() {
  ready = false;
  readyAt = 0;
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const accepts = (v: unknown): Compensation[] =>
  Array.isArray(v) ? (v.filter((c) => (COMPENSATIONS as readonly unknown[]).includes(c) && c !== 'unknown') as Compensation[]) : [];
const nameList = (rel: any, field: string): string[] =>
  (rel?.data ?? []).flatMap((d: any) => {
    const a = d?.attributes ?? {};
    return [a[field], ...(a.localizations?.data ?? []).map((l: any) => l?.attributes?.[field])].filter(
      (x: unknown): x is string => typeof x === 'string' && x.trim() !== ''
    );
  });

export interface PersonCard {
  id: string;
  username: string;
  /** Skill and role names in the source locale (the first name of each), at most 8. */
  skills: string[];
  seeking: string;
  offering: string;
  fit: PersonFit;
}

type Fail<C extends string> = { ok: false; code: C; message: string };

export type PeopleResult =
  | { ok: true; state: 'off' | 'needBrief' | 'ready'; people: PersonCard[] }
  | Fail<'NOT_READY'>;

async function mySide(uid: string, exec: Exec) {
  const [prof, pref] = await Promise.all([
    exec('opportunityFitProfile', { uid }),
    exec('discoveryPrefFor', { uid })
  ]);
  const skills = shapeFitProfile(prof?.data)?.skills ?? [];
  const prefs = shapeDiscoveryPrefs(pref?.data);
  return { prefs, side: { skills, seeking: prefs?.seeking ?? '', offering: prefs?.offering ?? '', accept: accepts(prefs?.compensationAccept) } };
}

export async function peopleForMe(userId: string, exec: Exec, now = Date.now()): Promise<PeopleResult> {
  if (!(await outreachReady(exec, now))) return { ok: false, code: 'NOT_READY', message: NOT_READY_MESSAGE };
  const uid = String(userId);
  const { prefs, side } = await mySide(uid, exec);
  if (prefs?.mode !== 'active') return { ok: true, state: 'off', people: [] };
  if (!side.seeking.trim()) return { ok: true, state: 'needBrief', people: [] };

  const [cand, sent] = await Promise.all([
    exec('discoveryCandidates', { me: uid, limit: CANDIDATE_LIMIT }),
    exec('outreachSentSince', { uid, since: new Date(now - HIDE_DAYS * DAY_MS).toISOString() })
  ]);
  const hidden = new Set(
    (sent?.data?.outreaches?.data ?? []).map((o: any) => String(o?.attributes?.to?.data?.id ?? '')).filter(Boolean)
  );

  const scored: PersonCard[] = [];
  for (const row of cand?.data?.discoveryPrefs?.data ?? []) {
    const a = row?.attributes ?? {};
    const u = a.user?.data;
    if (!u?.id || String(u.id) === uid || hidden.has(String(u.id))) continue;
    const skills = [...new Set([...nameList(u.attributes?.skills, 'skillName'), ...nameList(u.attributes?.tafkidims, 'roleDescription')])];
    const them: PersonSide = { skills, seeking: str(a.seeking), offering: str(a.offering), accept: accepts(a.compensationAccept) };
    const fit = scorePersonFit(side, them);
    if (!fit) continue;
    const firstNames = [
      ...(u.attributes?.skills?.data ?? []).map((d: any) => d?.attributes?.skillName),
      ...(u.attributes?.tafkidims?.data ?? []).map((d: any) => d?.attributes?.roleDescription)
    ].filter((x: unknown): x is string => typeof x === 'string');
    scored.push({
      id: String(u.id),
      username: str(u.attributes?.username) || '—',
      skills: firstNames.slice(0, 8),
      seeking: them.seeking.slice(0, 300),
      offering: them.offering.slice(0, 300),
      fit
    });
  }
  scored.sort((x, y) => y.fit.score - x.fit.score);
  return { ok: true, state: 'ready', people: scored.slice(0, PEOPLE_SHOWN) };
}

/** "Not for me" on a suggested person. They never see it; they leave my suggestions. */
export async function passPerson(userId: string, personId: string, exec: Exec, now = Date.now()) {
  if (!(await outreachReady(exec, now))) return { ok: false as const, code: 'NOT_READY' as const, message: NOT_READY_MESSAGE };
  const to = String(personId ?? '').trim();
  if (!/^\d{1,12}$/.test(to) || to === String(userId)) return { ok: false as const, code: 'NOT_FOUND' as const, message: 'No such person.' };
  await exec('outreachCreate', { data: { from: String(userId), to, kind: 'pass', status: 'sent' } });
  return { ok: true as const };
}

// ── what I can invite to ───────────────────────────────────────────────────

export interface InviteTarget {
  id: string;
  name: string;
  missions: { id: string; name: string }[];
  resources: { id: string; name: string }[];
}

export async function loadTargets(uid: string, exec: Exec): Promise<(InviteTarget & { memberIds: string[] })[]> {
  const res = await exec('discoveryInviteTargets', { uid });
  return (res?.data?.projects?.data ?? []).map((p: any) => {
    const a = p?.attributes ?? {};
    const items = (rel: any) =>
      (rel?.data ?? []).map((d: any) => ({ id: String(d.id), name: str(d?.attributes?.name) || `#${d.id}` }));
    return {
      id: String(p.id),
      name: str(a.projectName) || `#${p.id}`,
      missions: items(a.open_missions),
      resources: items(a.open_mashaabims),
      memberIds: (a.user_1s?.data ?? []).map((u: any) => String(u.id))
    };
  });
}

export async function inviteTargets(userId: string, exec: Exec): Promise<InviteTarget[]> {
  return (await loadTargets(String(userId), exec)).map(({ memberIds: _m, ...t }) => t);
}

// ── sending ────────────────────────────────────────────────────────────────

export interface InviteInput {
  personId: string;
  projectId: string;
  missionIds?: string[];
  resourceIds?: string[];
  note?: string;
  noteByAi?: boolean;
}

export type InviteEngine = (
  email: string,
  targets: { openMissions: { id: string; name: string }[]; openMashaabims: { id: string; name: string }[] },
  projectName: string,
  meta: { invitedBy: string; projectId: string }
) => Promise<{ result: string; joinUrl: string; retryAfterSeconds?: number }>;

export type SendResult =
  | { ok: true; result: string; joinUrl: string }
  | Fail<'NOT_READY' | 'NOT_FOUND' | 'NOT_OPEN' | 'NOT_YOUR_RIKMA' | 'ALREADY_MEMBER' | 'BAD_ITEMS' | 'INVITE_FAILED'>
  | { ok: false; code: 'CAPPED'; reason: OutreachRefusal; message: string };

/** Statuses of an invitation that reached the recipient. */
export const DELIVERED = ['sent', 'seen', 'notRelevant'] as const;

export interface Recipient {
  email: string;
  lang: string | null;
}

/** Only an existing, unblocked member who said "members who fit may invite me". */
export async function recipientGate(
  uid: string,
  personId: unknown,
  exec: Exec
): Promise<({ ok: true } & Recipient) | Fail<'NOT_FOUND' | 'NOT_OPEN'>> {
  const to = String(personId ?? '').trim();
  if (!/^\d{1,12}$/.test(to) || to === String(uid)) return { ok: false, code: 'NOT_FOUND', message: 'No such person.' };
  const rec = (await exec('discoveryRecipient', { id: to }))?.data?.usersPermissionsUser?.data?.attributes;
  const mode = rec?.discovery_pref?.data?.attributes?.mode;
  if (!rec || rec.blocked === true || !str(rec.email)) return { ok: false, code: 'NOT_FOUND', message: 'No such person.' };
  if (mode !== 'passive' && mode !== 'active') return { ok: false, code: 'NOT_OPEN', message: 'This member is not open to invitations.' };
  return { ok: true, email: str(rec.email), lang: str(rec.lang) || null };
}

/** The caps, as of now, for `uid` inviting `to` (people.ts `outreachRefusal`). */
async function capsRefusal(
  uid: string,
  to: string,
  targets: { memberIds: string[] }[],
  exec: Exec,
  now: number
): Promise<OutreachRefusal | null> {
  const [sent, toCount] = await Promise.all([
    exec('outreachSentSince', { uid, since: new Date(now - OUTREACH_CAPS.pauseDays * DAY_MS).toISOString() }),
    exec('outreachToCount', { to, since: new Date(now - 7 * DAY_MS).toISOString() })
  ]);
  const invites = (sent?.data?.outreaches?.data ?? [])
    .map((o: any) => o?.attributes ?? {})
    .filter((a: any) => a.kind === 'invite');
  // The pause weighs only what reached someone: a queued invitation was never read.
  const delivered = invites.filter((a: any) => (DELIVERED as readonly string[]).includes(a.status));
  const since = (days: number) => now - days * DAY_MS;
  return outreachRefusal({
    sentToday: invites.filter((a: any) => Date.parse(a.createdAt) >= since(1)).length,
    invitedThisPerson: invites.some(
      (a: any) => String(a.to?.data?.id) === to && Date.parse(a.createdAt) >= since(OUTREACH_CAPS.pairDays)
    ),
    recentSent: delivered.length,
    recentNotRelevant: delivered.filter((a: any) => a.status === 'notRelevant').length,
    recipientThisWeek: Number(toCount?.data?.outreaches?.meta?.pagination?.total ?? 0),
    coMembers: targets.some((t) => t.memberIds.includes(to))
  });
}

/**
 * Whether an invitation to this person could go out now, before anything is
 * created for it (a new rikma, foundRikma.ts). `queue: true` — it would wait for
 * their weekly cap rather than be refused.
 */
export async function precheckInvite(
  userId: string,
  personId: string,
  exec: Exec,
  now = Date.now()
): Promise<{ ok: true; queue: boolean } | Exclude<SendResult, { ok: true }>> {
  if (!(await outreachReady(exec, now))) return { ok: false, code: 'NOT_READY', message: NOT_READY_MESSAGE };
  const uid = String(userId);
  const gate = await recipientGate(uid, personId, exec);
  if (gate.ok === false) return gate;
  const refusal = await capsRefusal(uid, String(personId), await loadTargets(uid, exec), exec, now);
  if (refusal && refusal !== 'recipientWeekly') return { ok: false, code: 'CAPPED', reason: refusal, message: `Not sent: ${refusal}.` };
  return { ok: true, queue: refusal === 'recipientWeekly' };
}

export async function sendInvite(
  userId: string,
  input: InviteInput,
  exec: Exec,
  invite: InviteEngine,
  now = Date.now()
): Promise<SendResult> {
  if (!(await outreachReady(exec, now))) return { ok: false, code: 'NOT_READY', message: NOT_READY_MESSAGE };
  const uid = String(userId);
  const to = String(input.personId ?? '').trim();
  const gate = await recipientGate(uid, to, exec);
  if (gate.ok === false) return gate;

  const targets = await loadTargets(uid, exec);
  const project = targets.find((t) => t.id === String(input.projectId));
  if (!project) return { ok: false, code: 'NOT_YOUR_RIKMA', message: 'You can invite only to a rikma you belong to.' };
  if (project.memberIds.includes(to)) return { ok: false, code: 'ALREADY_MEMBER', message: 'They are already in this rikma.' };

  const pick = <T extends { id: string }>(all: T[], ids: unknown) => {
    const want = Array.isArray(ids) ? ids.map(String) : [];
    const chosen = all.filter((x) => want.includes(x.id));
    return chosen.length === want.length ? chosen : null;
  };
  const missions = pick(project.missions, input.missionIds);
  const resources = pick(project.resources, input.resourceIds);
  if (!missions || !resources) return { ok: false, code: 'BAD_ITEMS', message: 'Pick only what is open in this rikma.' };

  const refusal = await capsRefusal(uid, to, targets, exec, now);
  if (refusal && refusal !== 'recipientWeekly') return { ok: false, code: 'CAPPED', reason: refusal, message: `Not sent: ${refusal}.` };

  const note = cleanText(input.note ?? '', NOTE_MAX);
  const row = {
    from: uid,
    to,
    project: project.id,
    kind: 'invite',
    note: note || null,
    noteByAi: input.noteByAi === true && !!note,
    openMissionIds: missions.map((m) => m.id),
    openMashaabimIds: resources.map((r) => r.id)
  };

  // Their week is full: the invitation waits (queue.ts) instead of being lost.
  // Nothing reaches them, and nothing is mailed, until it is delivered.
  if (refusal === 'recipientWeekly') {
    await exec('outreachCreate', { data: { ...row, status: 'queued' } });
    return { ok: true, result: 'queued', joinUrl: '' };
  }

  const outcome = await invite(
    gate.email,
    { openMissions: missions, openMashaabims: resources },
    project.name,
    { invitedBy: uid, projectId: project.id }
  );
  if (outcome.result === 'rateLimited' || outcome.result === 'failed' || outcome.result === 'self') {
    return { ok: false, code: 'INVITE_FAILED', message: `The invitation was not sent (${outcome.result}).` };
  }

  await exec('outreachCreate', {
    data: { ...row, status: 'sent', sentAt: new Date(now).toISOString(), inviteResult: outcome.result }
  });
  return { ok: true, result: outcome.result, joinUrl: outcome.joinUrl };
}

// ── receiving ──────────────────────────────────────────────────────────────

export interface IncomingInvite {
  id: string;
  from: { id: string; username: string };
  project: { id: string; name: string };
  note: string;
  noteByAi: boolean;
  status: 'sent' | 'seen' | 'notRelevant';
  createdAt: string | null;
  items: number;
}

export async function incomingInvites(userId: string, exec: Exec, now = Date.now()) {
  if (!(await outreachReady(exec, now))) return { ok: false as const, code: 'NOT_READY' as const, message: NOT_READY_MESSAGE };
  const res = await exec('outreachIncoming', { uid: String(userId), since: new Date(now - 60 * DAY_MS).toISOString() });
  const rows: IncomingInvite[] = (res?.data?.outreaches?.data ?? []).map((o: any) => {
    const a = o?.attributes ?? {};
    const len = (v: unknown) => (Array.isArray(v) ? v.length : 0);
    return {
      id: String(o.id),
      from: { id: String(a.from?.data?.id ?? ''), username: str(a.from?.data?.attributes?.username) || '—' },
      project: { id: String(a.project?.data?.id ?? ''), name: str(a.project?.data?.attributes?.projectName) },
      note: str(a.note),
      noteByAi: a.noteByAi === true,
      status: a.status === 'seen' || a.status === 'notRelevant' ? a.status : 'sent',
      createdAt: str(a.sentAt) || str(a.createdAt) || null,
      items: len(a.openMissionIds) + len(a.openMashaabimIds)
    };
  });
  // Read = seen. The sender's pause counts only "not for me", never silence.
  for (const r of rows.filter((x) => x.status === 'sent')) {
    try {
      await exec('outreachUpdate', { id: r.id, data: { status: 'seen' } });
    } catch {
      /* stays "sent"; seen again next time */
    }
  }
  return { ok: true as const, rows };
}

/**
 * The recipient's own label on an invitation: "not for me" (or back to seen).
 * A "no" over their own time — it binds nobody, and it is what pauses a sender
 * whose invitations mostly miss.
 */
export async function setIncomingStatus(userId: string, outreachId: string, status: string, exec: Exec, now = Date.now()) {
  if (status !== 'notRelevant' && status !== 'seen') return { ok: false as const, code: 'BAD_STATUS' as const, message: 'status: notRelevant | seen' };
  if (!(await outreachReady(exec, now))) return { ok: false as const, code: 'NOT_READY' as const, message: NOT_READY_MESSAGE };
  const id = String(outreachId ?? '').trim();
  if (!/^\d{1,12}$/.test(id)) return { ok: false as const, code: 'NOT_FOUND' as const, message: 'No such invitation.' };
  const a = (await exec('outreachOwner', { id }))?.data?.outreach?.data?.attributes;
  if (!a || a.kind !== 'invite' || String(a.to?.data?.id) !== String(userId)) {
    return { ok: false as const, code: 'NOT_FOUND' as const, message: 'No such invitation.' };
  }
  await exec('outreachUpdate', { id, data: { status, respondedAt: new Date(now).toISOString() } });
  return { ok: true as const, id, status };
}

// ── the draft's inputs ─────────────────────────────────────────────────────

/** What the draft needs about both sides — only for an opted-in person and a rikma I belong to. */
export async function draftContext(
  userId: string,
  input: { personId: string; projectId: string; missionIds?: string[]; resourceIds?: string[] },
  exec: Exec
) {
  const uid = String(userId);
  const to = String(input.personId ?? '');
  if (!/^\d{1,12}$/.test(to) || to === uid) return null;
  const row = (await exec('discoveryPerson', { id: to }))?.data?.discoveryPrefs?.data?.[0]?.attributes;
  const u = row?.user?.data;
  if (!u) return null;
  const project = (await loadTargets(uid, exec)).find((t) => t.id === String(input.projectId));
  if (!project) return null;
  const want = new Set([...(input.missionIds ?? []), ...(input.resourceIds ?? [])].map(String));
  const items = [...project.missions, ...project.resources].filter((x) => want.has(x.id)).map((x) => x.name);
  const { side } = await mySide(uid, exec);
  const them: PersonSide = {
    skills: [
      ...(u.attributes?.skills?.data ?? []).map((d: any) => d?.attributes?.skillName),
      ...(u.attributes?.tafkidims?.data ?? []).map((d: any) => d?.attributes?.roleDescription)
    ].filter((x: unknown): x is string => typeof x === 'string'),
    seeking: str(row.seeking),
    offering: str(row.offering),
    accept: accepts(row.compensationAccept)
  };
  const fit = scorePersonFit(side, them);
  return {
    me: { seeking: side.seeking, offering: side.offering, skills: side.skills },
    them: { username: str(u.attributes?.username) || '—', seeking: them.seeking, offering: them.offering, skills: them.skills },
    project: project.name,
    items,
    matched: { theyBring: fit?.theyBring ?? [], youBring: fit?.youBring ?? [] }
  };
}

// ── one person, for a prepared invitation ──────────────────────────────────

export interface InvitablePerson {
  id: string;
  username: string;
  skills: string[];
  seeking: string;
  offering: string;
}

/**
 * One member who chose to be found, as a prepared invitation shows them (an
 * agent's link, preparePartnerInviteTool). Someone who is not open to
 * invitations reads as nobody. Never an email.
 */
export async function invitablePerson(userId: string, personId: string, exec: Exec, now = Date.now()) {
  if (!(await outreachReady(exec, now))) return { ok: false as const, code: 'NOT_READY' as const, message: NOT_READY_MESSAGE };
  const to = String(personId ?? '').trim();
  if (!/^\d{1,12}$/.test(to) || to === String(userId)) return { ok: false as const, code: 'NOT_FOUND' as const, message: 'No such person.' };
  const row = (await exec('discoveryPerson', { id: to }))?.data?.discoveryPrefs?.data?.[0]?.attributes;
  const u = row?.user?.data;
  if (!u?.id) return { ok: false as const, code: 'NOT_FOUND' as const, message: 'No such person, or not open to invitations.' };
  const person: InvitablePerson = {
    id: String(u.id),
    username: str(u.attributes?.username) || '—',
    skills: [
      ...(u.attributes?.skills?.data ?? []).map((d: any) => d?.attributes?.skillName),
      ...(u.attributes?.tafkidims?.data ?? []).map((d: any) => d?.attributes?.roleDescription)
    ]
      .filter((x: unknown): x is string => typeof x === 'string')
      .slice(0, 8),
    seeking: str(row.seeking).slice(0, 300),
    offering: str(row.offering).slice(0, 300)
  };
  return { ok: true as const, person };
}
