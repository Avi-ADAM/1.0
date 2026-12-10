/**
 * A prepared invitation as a link (docs/inprogress/PLAN_DISCOVERY_NETWORK.md
 * stage 4b). A member's agent prepares it (preparePartnerInviteTool); the
 * member opens it, sees the composer filled in, and sends with their own click
 * or not at all. The link carries ids and the member's own words — nothing it
 * names is trusted: the page re-reads the person, and the server re-checks the
 * rikma, the items and every cap when the member sends.
 */

export const INVITE_PATH = '/hub/opportunities';
/** Same bounds as the composer's own fields. */
export const LINK_LIMITS = { note: 1000, name: 120, ids: 30 } as const;

export interface InvitePreset {
  projectId?: string;
  missionIds?: string[];
  resourceIds?: string[];
  note?: string;
  /** "A new rikma together": what to found, instead of a rikma I am in. */
  found?: { projectName: string; missionName: string; nhours?: number; valph?: number };
}

const ID = /^\d{1,12}$/;
const idList = (v: unknown): string[] =>
  (Array.isArray(v) ? v : String(v ?? '').split(','))
    .map((x) => String(x).trim())
    .filter((x) => ID.test(x))
    .slice(0, LINK_LIMITS.ids);
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const amount = (v: unknown): number | undefined => {
  if (v == null || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : undefined;
};

/** The path (with query) that opens the composer for `personId`, filled with `preset`. */
export function buildInviteLink(personId: string, preset: InvitePreset = {}): string {
  const q = new URLSearchParams({ invite: String(personId) });
  const note = text(preset.note, LINK_LIMITS.note);
  if (preset.found) {
    q.set('found', '1');
    q.set('pname', text(preset.found.projectName, LINK_LIMITS.name));
    q.set('mname', text(preset.found.missionName, LINK_LIMITS.name));
    const h = amount(preset.found.nhours);
    const r = amount(preset.found.valph);
    if (h != null) q.set('h', String(h));
    if (r != null) q.set('rate', String(r));
  } else if (preset.projectId && ID.test(String(preset.projectId))) {
    q.set('rikma', String(preset.projectId));
    const m = idList(preset.missionIds);
    const r = idList(preset.resourceIds);
    if (m.length) q.set('m', m.join(','));
    if (r.length) q.set('r', r.join(','));
  }
  if (note) q.set('note', note);
  return `${INVITE_PATH}?${q.toString()}`;
}

/** The other way: what the page reads. Null when the link names nobody. */
export function parseInviteLink(params: URLSearchParams): { personId: string; preset: InvitePreset } | null {
  const personId = String(params.get('invite') ?? '').trim();
  if (!ID.test(personId)) return null;
  const preset: InvitePreset = {};
  const note = text(params.get('note'), LINK_LIMITS.note);
  if (note) preset.note = note;
  if (params.get('found') === '1') {
    const projectName = text(params.get('pname'), LINK_LIMITS.name);
    const missionName = text(params.get('mname'), LINK_LIMITS.name);
    if (projectName || missionName) {
      preset.found = { projectName, missionName };
      const h = amount(params.get('h'));
      const r = amount(params.get('rate'));
      if (h != null) preset.found.nhours = h;
      if (r != null) preset.found.valph = r;
    }
  } else {
    const rikma = String(params.get('rikma') ?? '').trim();
    if (ID.test(rikma)) {
      preset.projectId = rikma;
      preset.missionIds = idList(params.get('m'));
      preset.resourceIds = idList(params.get('r'));
    }
  }
  return { personId, preset };
}
