/**
 * What a member does with their own box (docs/inprogress/PLAN_DISCOVERY_NETWORK.md
 * stage 2): move an item between new / saved / acting / put aside, and say what
 * they seek and offer so their agent knows what to look for.
 *
 * Every write names the VERIFIED caller (`userId` from the session), and an item
 * that is not theirs reads as not found — nobody learns another member's box
 * exists. Putting an item aside is a "no" on the member's own note, not on
 * anyone's proposal: nothing outside the box changes.
 */
import { opportunitiesReady, NOT_READY_MESSAGE, shapeDiscoveryPrefs, type Exec, type DiscoveryPrefs } from './ingest';
import { normalizeDiscoveryPrefs, type DiscoveryPrefsInput } from '../../opportunities/prefs';

/** The states a member can put their own item in. `converted` is set by the flow that turns it into a mission. */
export const MEMBER_STATUSES = ['new', 'saved', 'acting', 'archived'] as const;
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

type Fail = { ok: false; code: 'NOT_READY' | 'NOT_FOUND' | 'BAD_STATUS'; message: string };

/** The id when the row is the caller's own; null otherwise — missing and foreign read the same. */
async function ownedId(userId: string, opportunityId: unknown, exec: Exec): Promise<string | null> {
  const id = String(opportunityId ?? '').trim();
  if (!/^\d{1,12}$/.test(id)) return null;
  const res = await exec('opportunityOwner', { id });
  const owner = res?.data?.opportunity?.data?.attributes?.importedBy?.data?.id;
  return owner != null && String(owner) === String(userId) ? id : null;
}

export const FEEDBACK = ['relevant', 'notRelevant'] as const;
export type Feedback = (typeof FEEDBACK)[number];

/**
 * The member's own "fits me / doesn't fit" on one of their items (§5.3). It
 * changes nothing but the row: the weekly report reads it to tell whether the
 * weights in fit.ts are right. `null` takes it back.
 */
export async function setOpportunityFeedback(
  userId: string,
  opportunityId: string,
  feedback: string | null,
  exec: Exec,
  now: number = Date.now()
): Promise<{ ok: true; id: string; feedback: Feedback | null } | Fail> {
  if (feedback !== null && !(FEEDBACK as readonly string[]).includes(feedback)) {
    return { ok: false, code: 'BAD_STATUS', message: `feedback must be one of ${FEEDBACK.join(', ')} or null` };
  }
  if (!(await opportunitiesReady(exec, now))) return { ok: false, code: 'NOT_READY', message: NOT_READY_MESSAGE };
  const id = await ownedId(userId, opportunityId, exec);
  if (!id) return { ok: false, code: 'NOT_FOUND', message: 'No such opportunity.' };
  const upd = await exec('opportunityUpdate', {
    id,
    data: { feedback, feedbackAt: feedback ? new Date(now).toISOString() : null }
  });
  if (upd?.errors?.length) throw new Error(`opportunityUpdate failed: ${JSON.stringify(upd.errors)}`);
  return { ok: true, id, feedback: feedback as Feedback | null };
}

export async function setOpportunityStatus(
  userId: string,
  opportunityId: string,
  status: string,
  exec: Exec,
  now: number = Date.now()
): Promise<{ ok: true; id: string; status: MemberStatus } | Fail> {
  if (!(MEMBER_STATUSES as readonly string[]).includes(status)) {
    return { ok: false, code: 'BAD_STATUS', message: `status must be one of ${MEMBER_STATUSES.join(', ')}` };
  }
  if (!(await opportunitiesReady(exec, now))) return { ok: false, code: 'NOT_READY', message: NOT_READY_MESSAGE };

  const id = await ownedId(userId, opportunityId, exec);
  if (!id) return { ok: false, code: 'NOT_FOUND', message: 'No such opportunity.' };
  const upd = await exec('opportunityUpdate', { id, data: { status } });
  if (upd?.errors?.length) throw new Error(`opportunityUpdate failed: ${JSON.stringify(upd.errors)}`);
  return { ok: true, id, status: status as MemberStatus };
}

export async function getDiscoveryPrefs(
  userId: string,
  exec: Exec,
  now: number = Date.now()
): Promise<{ ok: true; prefs: DiscoveryPrefs | null } | Fail> {
  if (!(await opportunitiesReady(exec, now))) return { ok: false, code: 'NOT_READY', message: NOT_READY_MESSAGE };
  const res = await exec('discoveryPrefFor', { uid: String(userId) });
  return { ok: true, prefs: shapeDiscoveryPrefs(res?.data) };
}

export async function saveDiscoveryPrefs(
  userId: string,
  input: DiscoveryPrefsInput,
  exec: Exec,
  now: number = Date.now()
): Promise<{ ok: true; prefs: DiscoveryPrefs } | Fail> {
  if (!(await opportunitiesReady(exec, now))) return { ok: false, code: 'NOT_READY', message: NOT_READY_MESSAGE };
  const uid = String(userId);
  const clean = normalizeDiscoveryPrefs(input);

  const cur = await exec('discoveryPrefFor', { uid });
  const existingId = cur?.data?.discoveryPrefs?.data?.[0]?.id;
  const res = existingId
    ? await exec('discoveryPrefUpdate', { id: String(existingId), data: clean })
    : await exec('discoveryPrefCreate', { data: { ...clean, user: uid } });
  if (res?.errors?.length) throw new Error(`saving discovery prefs failed: ${JSON.stringify(res.errors)}`);

  const prev = shapeDiscoveryPrefs(cur?.data);
  return {
    ok: true,
    prefs: { ...clean, allowDrafts: prev?.allowDrafts ?? false }
  };
}
