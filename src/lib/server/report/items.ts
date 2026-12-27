/**
 * The reported thing, as the server reads it (PLAN_REPORTS §5.3). The browser names a kind and
 * an id; the words, the picture and who wrote them come from here, so nobody can be reported
 * for words they did not write, nor for something the reporter cannot see.
 *
 * Read with the service token, since a member's role may not see each field. What a person may
 * see is therefore asked here: everything in this list is on a page anyone can open, except a
 * wish, whose owner chose who may.
 */
import type { ReportTarget, ReportableType } from '$lib/report/targets.js';
import { excerptOf } from '$lib/server/discovery/normalizeCards.js';
import { openToGuests } from '$lib/server/wish/guestView.js';

export type Run = (qid: string, vars: Record<string, unknown>) => Promise<any>;
export type ItemCopy = { name: string; text: string; image: string; at: string };
export type ReportItem = { copy: ItemCopy; authors: string[] };

const MAX_TEXT = 6000;
const ids = (rel: any): string[] => (rel?.data ?? []).map((u: any) => String(u.id));
const members = (project: any): string[] => ids(project?.attributes?.user_1s);
/** Whoever stands behind an opening: its rikma, or the person whose wish it came from. */
const behind = (a: any): string[] =>
  a.project?.data ? members(a.project.data) : ids(a.ratson?.data?.attributes?.users_permissions_users);

type Spec = {
  qid: string;
  root: string;
  name: string;
  texts: string[];
  image?: string;
  authors: (node: any) => string[];
};

const SPECS: Record<ReportableType, Spec> = {
  project: { qid: 'reportItemProject', root: 'project', name: 'projectName', texts: ['publicDescription'], image: 'profilePic', authors: members },
  openMission: { qid: 'reportItemOpenMission', root: 'openMission', name: 'name', texts: ['descrip', 'hearotMeyuchadot'], authors: (n) => behind(n.attributes) },
  openMashaabim: { qid: 'reportItemOpenMashaabim', root: 'openMashaabim', name: 'name', texts: ['descrip', 'spnot'], authors: (n) => behind(n.attributes) },
  matanot: {
    qid: 'reportItemMatanot',
    root: 'matanot',
    name: 'name',
    texts: ['desc'],
    image: 'pic',
    // A personal product is its seller's; the rikma it hangs on was opened by itself.
    authors: (n) =>
      n.attributes.owner_user?.data
        ? [String(n.attributes.owner_user.data.id)]
        : (n.attributes.projectcreates?.data ?? []).flatMap(members)
  },
  user: { qid: 'reportItemUser', root: 'usersPermissionsUser', name: 'username', texts: ['bio'], image: 'profilePic', authors: (n) => [String(n.id)] },
  ratson: { qid: 'reportItemRatson', root: 'ratson', name: 'name', texts: ['longDes', 'desc'], authors: (n) => ids(n.attributes.users_permissions_users) },
  // A pool gathers many people's needs; nobody wrote it alone, so nobody is written to.
  maagad: { qid: 'reportItemMaagad', root: 'maagad', name: 'name', texts: ['canonical_desc'], authors: () => [] }
};

function mayOpenWish(a: any, viewer: string | null, authors: string[], guestView: boolean): boolean {
  if (viewer && authors.includes(viewer)) return true;
  if (a.status_ratson === 'draft' || a.access_mode === 'personal') return false;
  return viewer ? true : openToGuests({ ...a, guestView });
}

/** null: no such thing, or not one this person can see. The two are not told apart. */
export async function readItem(target: ReportTarget, viewer: string | null, run: Run, now = new Date()): Promise<ReportItem | null> {
  const spec = SPECS[target.type];
  const node = (await run(spec.qid, { id: target.id }))?.data?.[spec.root]?.data;
  if (!node?.attributes) return null;
  const a = node.attributes;
  const authors = [...new Set(spec.authors(node))];

  if (target.type === 'ratson') {
    const row = viewer ? null : await run('wishGuestView', { id: target.id }).catch(() => null);
    if (!mayOpenWish(a, viewer, authors, row?.data?.ratson?.data?.attributes?.guestView === true)) return null;
  }

  const text = spec.texts
    .map((f) => excerptOf(a[f], MAX_TEXT))
    .filter((t, i, all): t is string => !!t && all.indexOf(t) === i)
    .join('\n\n')
    .slice(0, MAX_TEXT);
  return {
    copy: {
      name: String(a[spec.name] ?? '').slice(0, 300),
      text,
      image: (spec.image && a[spec.image]?.data?.attributes?.url) || '',
      at: now.toISOString()
    },
    authors
  };
}

/** The page of the thing itself. */
export function pageOf(type: string, id: string): string | null {
  const at: Record<ReportableType, string> = {
    project: 'project',
    openMission: 'availableMission',
    openMashaabim: 'availiableResorce',
    matanot: 'gift',
    user: 'user',
    ratson: 'wish',
    maagad: 'maagad'
  };
  return Object.hasOwn(at, type) && /^\d+$/.test(id) ? `/${at[type as ReportableType]}/${id}` : null;
}
