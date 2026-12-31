/**
 * One pass over what was published before the check at publishing existed (PLAN_PUBLISH_SCAN §7).
 *
 * `/api/cron/reports` starts it every half hour, and it works for a while: slowly, and only with
 * what the day's quota has left after what is published today. Where it stopped is on the disk, so a
 * deploy or a spent day only pauses it. When it is over it says so once, and never starts again.
 *
 * Short texts with no picture are asked about together. When anything in such a group is not
 * clean, each of them is asked about alone, so what is decided is always about one thing.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { env } from '$env/dynamic/private';
import type { ContentTarget, ContentType } from '$lib/report/targets.js';
import { acting } from '$lib/server/dataLayer/actor';
import { readPublished, type ItemCopy } from './items.js';
import { depsOf, markFine, needsNoLook, scanOne, whereIs, type ScanDeps } from './published.js';
import { publishScanOpen, scansLeft, stateDir, type ScanLook } from './review.js';

/** In this order: what a visitor meets first. */
export const WALK: readonly (readonly [ContentType, qid: string, root: string])[] = [
  ['project', 'scanIdsProject', 'projects'],
  ['ratson', 'scanIdsRatson', 'ratsons'],
  ['matanot', 'scanIdsMatanot', 'matanots'],
  ['openMission', 'scanIdsOpenMission', 'openMissions'],
  ['openMashaabim', 'scanIdsOpenMashaabim', 'openMashaabims'],
  ['maagad', 'scanIdsMaagad', 'maagads'],
  ['rikmaEvent', 'scanIdsRikmaEvent', 'rikmaEvents'],
  ['user', 'scanIdsUser', 'usersPermissionsUsers'],
  ['mission', 'scanIdsMission', 'missions'],
  ['mashaabim', 'scanIdsMashaabim', 'mashaabims'],
  ['sp', 'scanIdsSp', 'sps'],
  ['missionOffer', 'scanIdsMissionOffer', 'missionOffers'],
  ['skill', 'scanIdsSkill', 'skills'],
  ['tafkidim', 'scanIdsTafkidim', 'tafkidims'],
  ['vallue', 'scanIdsVallue', 'vallues'],
  ['workWay', 'scanIdsWorkWay', 'workWays']
];

/** `step` and `after`: the kind it is at, and the last number of it that is behind. */
export type Past = {
  step: number;
  after: string;
  /** How often the same place was tried and not answered. */
  tries: number;
  read: number;
  hidden: number;
  doubts: number;
  skipped: string[];
  done: string | null;
};
const fresh = (): Past => ({ step: 0, after: '0', tries: 0, read: 0, hidden: 0, doubts: 0, skipped: [], done: null });

const TOGETHER = 10;
const TOGETHER_CHARS = 5000;
/** Left every day for what is published today. */
const KEEP_FOR_TODAY = 20;
const APART_MS = 20_000;
const WORK_MS = 20 * 60_000;
const TRIES = 3;

const fileOf = (dir: string) => join(dir, 'content-review', 'past.json');

/** An unreadable file throws: starting over would tell people again what they were already told. */
export function loadPast(dir: string): Past {
  const path = fileOf(dir);
  return existsSync(path) ? { ...fresh(), ...JSON.parse(readFileSync(path, 'utf8')) } : fresh();
}
export function savePast(dir: string, state: Past): void {
  const path = fileOf(dir);
  mkdirSync(join(dir, 'content-review'), { recursive: true });
  writeFileSync(`${path}.tmp`, JSON.stringify(state), 'utf8');
  renameSync(`${path}.tmp`, path);
}

const together = (copies: ItemCopy[]): ItemCopy => ({
  name: `${copies.length} separate items`,
  text: copies.map((c, i) => `${i + 1}. ${c.name}${c.text ? `\n${c.text}` : ''}`).join('\n\n'),
  image: '',
  at: ''
});

/**
 * The next few, all of them or none: the place moves on only once each was read. Those that were
 * are remembered, so coming back to the same place costs little.
 */
async function nextFew(state: Past, deps: ScanDeps): Promise<'on' | 'spent' | 'failed'> {
  const [type, qid, root] = WALK[state.step];
  const rows: { id: string | number }[] = (await deps.run(qid, { after: state.after, limit: TOGETHER }))?.data?.[root]?.data;
  // No list is no answer: not the end of the kind.
  if (!Array.isArray(rows)) throw new Error(`${qid} gave no list`);
  if (!rows.length) {
    Object.assign(state, { step: state.step + 1, after: '0', tries: 0 });
    return 'on';
  }

  const alone: ContentTarget[] = [];
  let group: { target: ContentTarget; copy: ItemCopy }[] = [];
  let chars = 0;
  for (const { id } of rows) {
    const target = { type, id: String(id) };
    const item = await readPublished(target, deps.run);
    if (!item || (await needsNoLook(target, item.copy, deps.run))) continue;
    const size = item.copy.name.length + item.copy.text.length;
    if (item.copy.image || chars + size > TOGETHER_CHARS) alone.push(target);
    else {
      group.push({ target, copy: item.copy });
      chars += size;
    }
  }

  if (group.length > 1) {
    const said = await deps.look(together(group.map((g) => g.copy)), 'English');
    if (!said) return 'failed';
    if ('wait' in said) return 'spent';
    if ('verdict' in said && said.verdict === 'clear') {
      for (const g of group) markFine(g.copy);
      group = [];
    }
  }

  const skipped: string[] = [];
  for (const target of [...group.map((g) => g.target), ...alone]) {
    const end = await scanOne(target, null, deps);
    if (end.wait !== undefined) return 'spent';
    if (end.filed === 'hidden') state.hidden++;
    if (end.filed === 'shown') state.doubts++;
    if (!end.failed) continue;
    // A picture that does not open today will not open in half an hour either.
    if (!end.unseen && state.tries + 1 < TRIES) return 'failed';
    skipped.push(`${target.type}:${target.id}`);
  }
  state.skipped.push(...skipped.filter((s) => !state.skipped.includes(s)));
  Object.assign(state, { after: String(rows[rows.length - 1].id), tries: 0, read: state.read + rows.length });
  return 'on';
}

/** Goes on until the time or the quota is over, or everything was read. */
export async function goOn(dir: string, deps: ScanDeps, { now = Date.now, wait = (ms: number) => new Promise<void>((r) => void setTimeout(r, ms)) } = {}): Promise<Past> {
  const state = loadPast(dir);
  if (state.done) return state;
  const until = now() + WORK_MS;
  let asked = false;
  const look: ScanLook = async (copy, language) => {
    if (scansLeft() <= KEEP_FOR_TODAY) return { wait: 1 };
    if (asked) await wait(APART_MS);
    asked = true;
    return deps.look(copy, language);
  };

  while (state.step < WALK.length && now() < until) {
    const end = await nextFew(state, { ...deps, look });
    if (end === 'failed') state.tries++;
    savePast(dir, state);
    if (end !== 'on') return state;
  }
  if (state.step < WALK.length) return state;

  state.done = new Date(now()).toISOString();
  savePast(dir, state);
  await deps.tellTeam(
    [
      `✅ הסריקה של מה שכבר היה מפורסם הסתיימה: ${state.read} פריטים, ${state.hidden} הוסתרו, ${state.doubts} נשארו באוויר ומחכים לבדיקה.`,
      ...(state.skipped.length ? [`${state.skipped.length} לא נקראו (לרוב תמונה שלא נפתחת), וכדאי להסתכל עליהם:`, ...state.skipped.slice(0, 30).map(whereIs)] : []),
      'https://www.1lev1.com/reports'
    ].join('\n')
  );
  return state;
}

let working = false;

/** From the cron: starts the next stretch if it is wanted, and says where it is. Never throws. */
export function startPast(site: typeof fetch): Omit<Past, 'skipped'> | 'off' | 'nowhere to keep the place' | 'unreadable' {
  if (!publishScanOpen() || String(env.PUBLISH_SCAN_PAST ?? '').trim().toLowerCase() !== 'on') return 'off';
  const dir = stateDir();
  if (!dir) return 'nowhere to keep the place';
  try {
    const { skipped: _, ...at } = loadPast(dir);
    if (!working && !at.done) {
      working = true;
      void acting({ user: null, via: null, action: 'publishScanPast' }, async () => goOn(dir, await depsOf(site)))
        .then((s) => console.log(`[publish scan] past: kind ${Math.min(s.step + 1, WALK.length)} of ${WALK.length}, ${s.read} read, ${s.hidden} hidden, ${s.doubts} in doubt`))
        .catch((e) => console.error('[publish scan] past: stopped, and goes on at the next run', e))
        .finally(() => (working = false));
    }
    return at;
  } catch (e) {
    console.error('[publish scan] past: its place could not be read', e);
    return 'unreadable';
  }
}
