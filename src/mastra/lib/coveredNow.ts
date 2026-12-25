/**
 * What a rikma's earlier splits covered, for the tools that say what a share is
 * worth (docs/inprogress/PLAN_COVER_THEN_SURPLUS.md §7.2): by `user:<id>` /
 * `rikma:<id>`. `null`: its money goes by the shares alone. `'unread'`: no
 * amount may be worked out. The caller has checked that the user is a member.
 */
export type Covered = Record<string, number> | null | 'unread';

export async function coveredNow(projectId: string, fetchFn?: typeof fetch): Promise<Covered> {
  try {
    const [{ strapiClient }, { coverOf }, { runAs }] = await Promise.all([
      import('../../lib/server/actions/index.js'),
      import('../../lib/server/haluka/coverFirst'),
      import('../../lib/server/haluka/splitSchedule')
    ]);
    return (await coverOf(runAs(strapiClient, fetchFn), projectId)).covered;
  } catch (e) {
    console.error(`[coveredNow] rikma ${projectId}:`, e);
    return 'unread';
  }
}

/** For the agent, next to the figures. */
export const SPLIT_RULE =
  'A split first covers what each partner brought and has not had covered yet (everyone by the same percent when the ' +
  'money is short). What is left, the surplus, goes by everything each one brought since the beginning: that is what ' +
  'sharePercent is a share of.';
