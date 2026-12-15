/**
 * Which subject a conversation is about (PLAN_RIKMA_TIMELINE_CHAT §3.1). Pure.
 *
 * An anchor is one stage of a mission's chain, named the way the process page
 * names it (`findChainByRef`): `bm-` a mission in progress, `om-` an open
 * mission, `pendm-` a proposal. The read walks the rest of the chain from there.
 */
export type MissionStage = 'bm' | 'om' | 'pendm';

export interface TimelineSubject {
  kind: 'mission';
  id: string;
}

export function parseMissionRef(ref: unknown): { stage: MissionStage; id: string } | null {
  const m = /^(bm|om|pendm)-([1-9]\d*)$/.exec(String(ref ?? ''));
  return m ? { stage: m[1] as MissionStage, id: m[2] } : null;
}

const firstId = (relation: any): string | null => {
  const id = relation?.data?.[0]?.id;
  return id == null ? null : String(id);
};

/**
 * The subject of a forum, or null for a conversation that renders as before:
 * the rikma's own channel, a meeting, a customer's thread, a task's thread.
 * Resources, decisions and processes come with T4.
 */
export function forumSubjectOf(attrs: any): TimelineSubject | null {
  if (!attrs) return null;
  const mission = firstId(attrs.mesimabetahaliches);
  if (mission) return { kind: 'mission', id: `bm-${mission}` };
  const open = attrs.asks?.data?.[0]?.attributes?.open_mission?.data?.id;
  if (open != null) return { kind: 'mission', id: `om-${open}` };
  const pendm = firstId(attrs.pendms);
  if (pendm) return { kind: 'mission', id: `pendm-${pendm}` };
  return null;
}
