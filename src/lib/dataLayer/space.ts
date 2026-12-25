/**
 * Whose each row is: rule 3 of docs/inprogress/PLAN_OWN_DATA_LAYER.md §3. The class of a
 * table (`classes.ts`) says what kind of holder it has; this says which one, row by row.
 * `forum`, `message`, `vote` and `timegrama` belong to a rikma in one row and to a deal or
 * a wish in the next, and only their links tell.
 *
 * A space is written as the signed log already writes one: `project:5`, `sheirut:9`,
 * `ratson:3`, `order:4`, `user:7`. Null when nothing the row is tied to has an owner.
 */
import { CLASS_OF } from './classes';
import { quote as q, type Dialect, type Run } from './dialect';
import { modelOf, type RelationAttr } from './model';

/** What a space can be. An agreement between sides that has no other parent is a space of its own. */
const ROOTS = new Set(['project', 'ratson', 'sheirut', 'order', 'negotiation', 'maagad', 'user', 'deal', 'outreach', 'pledge', 'resource-booking']);

/**
 * Table → the links that lead to its owner, best first: a deal's own forum is the deal's
 * even when the rikma is named on it too. A table missing here is led by `project`.
 */
const PARENTS: Record<string, string> = {
  act: 'project order mesimabetahaliches',
  actt: 'timegrama',
  ask: 'project open_mission',
  askm: 'project open_mashaabim',
  bakasha: 'matanot',
  decision: 'projects sale receiptDeal rikma_event',
  'event-registration': 'project event',
  finiapruval: 'project mesimabetahalich',
  'finnished-mission': 'project mesimabetahalich',
  forum: `sheiruts sheirutpend askwant ratson_proposal ratson project asks askm haluka matanotpend finiapruvals maaps pendms
    pmashes mesimabetahaliches mashabetahalich acts decisions project_plan_boards lead partofs`,
  haluka: 'project tosplit sheirut want ratson_share',
  hatzaa: 'open_mission',
  hazbaah: 'votes',
  'lead-activity': 'lead',
  maap: 'project mashabetahalich open_mashaabim',
  matanot: 'projectcreates ratson owner_user',
  'matanot-recipe-mission': 'matanot',
  'matanot-recipe-resource': 'matanot',
  matanotpend: 'matanot',
  message: 'forum',
  monter: 'mesimabetahalich sale sheirut want',
  nego: 'decision ratson_proposal matanotpend maap matanot',
  'nego-mash': 'pmash open_mashaabim askm',
  negopendmission: 'pendm ask open_mission',
  'open-mashaabim': 'project ratson maagad ratson_proposal',
  'open-mission': 'project ratson maagad',
  partof: `mesimabetahaliches open_missions open_mashaabims pendms pmashes matanot matanots ratson acts asks askms finiapruvals
    maaps mashabetahaliches forums`,
  pgisha: 'forum',
  pgishauser: 'pgishas',
  pgishauserpend: 'pgisha',
  'price-point': 'matanot variant',
  'product-variant': 'project matanot',
  'project-plan-item': 'board',
  'rikma-stake': 'host',
  'roster-period': 'project shift_plan',
  seeder: 'mesimabetahalich',
  shift: 'project shift_plan',
  'shift-assignment': 'project shift',
  'shift-availability': 'project shift',
  timegrama: `sheirutpend askwant ratson_proposal ask askm decision finiapruval maap mesimabetahalich pendm pmash tosplit timer
    matanotpend open_mission open_mashaabim mashabetahalich matanot stipend_payment roster_period haluka act`,
  timer: 'project mesimabetahalich mashabetahalich activeMesimabetahalich',
  vote: 'sheirut sheirutpend ratson_proposal ratson decision nego timer matanotpend hazbaah',
  zohar: 'project mesimabetahalich',

  argument: 'negotiation position',
  askwant: 'sheirut project',
  clause: 'negotiation issue position',
  issue: 'negotiation',
  'maagad-member': 'maagad',
  'maagad-offer': 'maagad',
  'order-line': 'order',
  position: 'negotiation',
  'ratson-proposal': 'ratson',
  'ratson-share': 'ratson',
  'sheirut-fulfillment': 'sheirut',
  sheirutnego: 'sheirutpend',
  sheirutpend: 'sheirut ratson_proposal order project',
  want: 'sheirut',

  'assistant-session': 'user',
  'discovery-pref': 'user',
  opportunity: 'importedBy',
  'provider-profile': ''
};

/** `api::sale.sale` → `sale`; the accounts plugin's user → `user`. */
export const typeOf = (uid: string) => uid.slice(uid.lastIndexOf('.') + 1);

const links = new Map<string, RelationAttr[]>();
/** The links to follow from a table, in order. Empty: it is a space, or nobody's. */
export function parentsOf(uid: string): RelationAttr[] {
  let out = links.get(uid);
  if (!out) {
    const type = typeOf(uid);
    const cls = CLASS_OF.get(uid);
    const none = ROOTS.has(type) || !cls || cls === 'shared' || cls === 'server';
    const names = none ? '' : (PARENTS[type] ?? (cls === 'personal' ? 'users_permissions_user' : 'project'));
    out = names.split(/\s+/).filter(Boolean).map((k) => {
      const a = modelOf(uid).attrs[k];
      if (a?.t !== 'relation') throw new Error(`${type}.${k} is not a link`);
      return a;
    });
    links.set(uid, out);
  }
  return out;
}
export const isSpace = (uid: string) => ROOTS.has(typeOf(uid));

export async function spaceOf(run: Run, d: Dialect, uid: string, id: number, seen = new Set<string>()): Promise<string | null> {
  const me = `${typeOf(uid)}:${id}`;
  if (isSpace(uid)) return me;
  // A process holds forums and a forum belongs to processes: once round is enough.
  if (seen.has(me)) return null;
  seen.add(me);
  for (const a of parentsOf(uid)) {
    const [row] = await run(`select ${q(a.to)} other from ${q(a.link)} where ${q(a.from)} = ${d.param(1)} order by id limit 1`, [id]);
    const found = row && (await spaceOf(run, d, a.of, Number(row.other), seen));
    if (found) return found;
  }
  return null;
}
