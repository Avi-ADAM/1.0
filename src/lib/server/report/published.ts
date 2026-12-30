/**
 * What somebody just published is read by an AI, beside the writing and never before it
 * (docs/inprogress/PLAN_PUBLISH_SCAN.md). Severe content is hidden until a person decides; a doubt
 * stays shown, and the team hears of it.
 *
 * It stands on the server's `fetch`, as the write door does: a rikma, a wish or a template is
 * written from some sixty places, actions, agents and imports among them, and a list of those
 * would be missing the next one. Which writes count is `WATCHED`; whether everyone may see the
 * thing is asked after, when it is read (`readPublished`).
 *
 * What waits is kept in memory. A restart loses it, and the next edit of the thing brings it back.
 */
import { parse, type OperationDefinitionNode } from 'graphql';
import { NATIVE_NAMES, isLocale } from '$lib/i18n/locales.js';
import type { ContentTarget, ContentType } from '$lib/report/targets.js';
import { acting, actor } from '$lib/server/dataLayer/actor';
import { addresses, graphqlCall } from '$lib/server/dataLayer/call';
import he from '$lib/translations/he/report.json';
import { fileScan, seenAs, settledBefore, type Tell } from './content.js';
import { pageOf, readPublished, type ItemCopy, type Run } from './items.js';
import { publishScanOpen, scanWithGroq, type ScanLook } from './review.js';

type Fetch = typeof globalThis.fetch;

/** The type's name in GraphQL → what it is here, and the fields whose change is a reason to read it (again). */
const WATCHED: Record<string, { type: ContentType; fields: string[] }> = {
  Project: { type: 'project', fields: ['projectName', 'publicDescription', 'profilePic', 'linkToWebsite', 'fblink', 'twiterlink', 'discordlink', 'githublink'] },
  OpenMission: { type: 'openMission', fields: ['name', 'descrip', 'hearotMeyuchadot', 'publicklinks'] },
  OpenMashaabim: { type: 'openMashaabim', fields: ['name', 'descrip', 'spnot', 'linkto'] },
  Matanot: { type: 'matanot', fields: ['name', 'desc', 'pic', 'hideFromDiscovery'] },
  UsersPermissionsUser: { type: 'user', fields: ['username', 'bio', 'profilePic'] },
  // A draft or a personal wish becomes everyone's by its status and its access.
  Ratson: { type: 'ratson', fields: ['name', 'desc', 'longDes', 'link', 'status_ratson', 'access_mode'] },
  Maagad: { type: 'maagad', fields: ['name', 'canonical_desc'] },
  Mission: { type: 'mission', fields: ['missionName', 'descrip'] },
  Mashaabim: { type: 'mashaabim', fields: ['name', 'descrip', 'linkto'] },
  Skill: { type: 'skill', fields: ['skillName', 'descrip'] },
  Tafkidim: { type: 'tafkidim', fields: ['roleDescription', 'descrip'] },
  WorkWay: { type: 'workWay', fields: ['workWayName'] },
  Vallue: { type: 'vallue', fields: ['valueName', 'descrip'] },
  Sp: { type: 'sp', fields: ['name', 'descrip', 'linkto'] },
  MissionOffer: { type: 'missionOffer', fields: ['name', 'descrip', 'active'] },
  RikmaEvent: { type: 'rikmaEvent', fields: ['title', 'tagline', 'description', 'outcomes', 'audience', 'agenda', 'faq', 'cover', 'status'] }
};
/**
 * Before anything is parsed: most of what passes here is not one of these. No word boundary in
 * front: in the JSON a tab before the name is the two characters `\t`, and the t joins it.
 */
const MAYBE = new RegExp(`(create|update)(${Object.keys(WATCHED).join('|')})\\b`);

/** `key`: where the answer holds it. `id`: what an update named, should the answer not say. */
export type Written = { key: string; type: ContentType; id: string | null };

/** What of a mutation is a publishing, or an edit of published words. Empty for everything else. */
export function writtenBy(body: string): Written[] {
  if (!body.includes('mutation') || !MAYBE.test(body)) return [];
  try {
    const { query, variables = {} } = JSON.parse(body) as { query: string; variables?: Record<string, unknown> };
    const op = parse(query, { noLocation: true }).definitions.find((d): d is OperationDefinitionNode => d.kind === 'OperationDefinition');
    if (op?.operation !== 'mutation') return [];
    return op.selectionSet.selections.flatMap((f) => {
      if (f.kind !== 'Field') return [];
      const [, verb, name] = /^(create|update)(\w+)$/.exec(f.name.value) ?? [];
      const watched = name && Object.hasOwn(WATCHED, name) ? WATCHED[name] : null;
      if (!watched) return [];
      const arg = (n: string) => f.arguments?.find((a) => a.name.value === n)?.value;
      const data = arg('data');
      const sent =
        data?.kind === 'Variable'
          ? Object.keys((variables[data.name.value] as object) ?? {})
          : data?.kind === 'ObjectValue'
            ? data.fields.filter((x) => x.value.kind !== 'Variable' || variables[x.value.name.value] !== undefined).map((x) => x.name.value)
            : [];
      if (verb === 'update' && !sent.some((s) => watched.fields.includes(s))) return [];
      const id = arg('id');
      const named = id?.kind === 'Variable' ? variables[id.name.value] : id && 'value' in id ? id.value : null;
      return [{ key: f.alias?.value ?? f.name.value, type: watched.type, id: named == null ? null : String(named) }];
    });
  } catch {
    return [];
  }
}

/** Wraps the server's `fetch`. The caller gets its own answer, at once; the reading comes after. */
export function withPublishScan(inner: Fetch, graphqlUrls: string[], soon: typeof scanSoon = scanSoon): Fetch {
  const strapi = addresses(graphqlUrls);
  return async (input, init) => {
    const call = publishScanOpen() ? await graphqlCall(input, init, strapi) : null;
    const written = call ? writtenBy(call.init.body) : [];
    const res = await inner(input, init);
    if (written.length && res.ok) {
      // Whose it is, and how to write to them: known only while their request is served.
      const { user, fetch: site } = actor();
      void res
        .clone()
        .json()
        .then((said) => {
          for (const w of written) {
            const id = said?.data?.[w.key]?.data?.id ?? (said?.data?.[w.key] ? w.id : null);
            if (id != null) soon({ type: w.type, id: String(id) }, user ?? null, site ?? globalThis.fetch);
          }
        })
        .catch(() => {});
    }
    return res;
  };
}

// ── Reading one ────────────────────────────────────────────────────────────

export type ScanDeps = { run: Run; look: ScanLook; tell: Tell; tellTeam: (text: string) => Promise<void> };
/**
 * `asked`: the AI was. `wait`: there is no quota for so long. `failed`: it could not be read this
 * time, and with `unseen` only its picture could not. `filed`: something was found.
 */
export type ScanEnd = { asked?: boolean; wait?: number; failed?: boolean; unseen?: boolean; filed?: 'hidden' | 'shown' };

/** Words that were found fine since the server started. An update that changes nothing sends them again. */
const fine = new Set<string>();
const FINE_MAX = 5000;
export function markFine(copy: ItemCopy): void {
  if (fine.size >= FINE_MAX) fine.clear();
  // By the words alone: a mission and the template it left in the catalog are read once.
  fine.add(seenAs(copy));
}
/** Nothing to ask about: found fine as it is, or already with a person. */
export const needsNoLook = async (target: ContentTarget, copy: ItemCopy, run: Run): Promise<boolean> =>
  fine.has(seenAs(copy)) || (await settledBefore(target, copy, run));

const kindName = (kind: string) => (he.content.found as Record<string, string>)[kind] ?? kind;
export const typeName = (type: string) => (he.content.type as Record<string, string>)[type] ?? type;

export async function scanOne(target: ContentTarget, by: string | null, { run, look, tell, tellTeam }: ScanDeps, now = () => new Date()): Promise<ScanEnd> {
  const item = await readPublished(target, run, now());
  if (!item) return {};
  if (await needsNoLook(target, item.copy, run)) return {};

  // Where the row does not say who stands behind it, it is whoever published it.
  const authors = item.authors.length ? item.authors : by ? [by] : [];
  const reader = by && authors.includes(by) ? by : authors[0];
  const people = reader ? await run('reportMailbox', { ids: [reader] }).catch(() => null) : null;
  const said = people?.data?.usersPermissionsUsers?.data?.[0]?.attributes?.lang;
  const lang = isLocale(said) ? said : 'he';

  const found = await look(item.copy, NATIVE_NAMES[lang]);
  if (!found) return { asked: true, failed: true };
  if ('wait' in found) return { wait: found.wait };
  if ('unseen' in found) return { asked: true, failed: true, unseen: true };
  if (found.verdict === 'clear') {
    markFine(item.copy);
    return { asked: true };
  }
  const filed = await fileScan(target, { copy: item.copy, authors }, found, lang, run, tell, now());
  if (filed) {
    const what = `${typeName(target.type)} · ${kindName(found.kind ?? 'other')}`;
    const head =
      found.verdict === 'doubt'
        ? `🤔 סריקת הפרסומים בספק, והתוכן נשאר באוויר: ${what}`
        : filed.hidden
          ? `🙈 סריקת הפרסומים הסירה תוכן, והוא מחכה לבדיקה של אדם: ${what}`
          : `🚨 סריקת הפרסומים מצאה תוכן חמור ולא הצליחה להסתיר אותו: ${what}`;
    await tellTeam(`${head}\nhttps://www.1lev1.com/reports/content/${filed.id}`);
  }
  return { asked: true, ...(filed ? { filed: filed.hidden ? 'hidden' : 'shown' } : {}) };
}

// ── The line ───────────────────────────────────────────────────────────────

/** A thing is written in a few steps, its picture last. Each new write of it starts this again. */
const SETTLE_MS = 8_000;
/** Groq's free plan answers ten times a minute, and reports ask it too. */
const APART_MS = 8_000;
const AGAIN_MS = [60_000, 10 * 60_000, 60 * 60_000];
const MAX_WAITING = 500;
const DAY = 86_400_000;

type Job = { target: ContentTarget; by: string | null; site: Fetch; at: number; tries: number };
const waiting = new Map<string, Job>();
const unread = new Set<string>();
let timer: ReturnType<typeof setTimeout> | null = null;
let working = false;
let saidAt = 0;

export function scanSoon(target: ContentTarget, by: string | null, site: Fetch): void {
  if (!publishScanOpen()) return;
  const key = `${target.type}:${target.id}`;
  if (!waiting.has(key) && waiting.size >= MAX_WAITING) {
    unread.add(key);
    return;
  }
  waiting.set(key, { target, by: by ?? waiting.get(key)?.by ?? null, site, at: Date.now() + SETTLE_MS, tries: 0 });
  wake();
}

function wake(atLeast = 0): void {
  if (working || !waiting.size) return;
  const next = Math.min(...[...waiting.values()].map((j) => j.at));
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void work(), Math.max(atLeast, next - Date.now(), 0));
  timer.unref?.();
}

export async function depsOf(site: Fetch): Promise<ScanDeps> {
  const [{ strapiClient }, { senders, teller }, { tellTeam }] = await Promise.all([
    import('$lib/server/actions/index.js'),
    import('./tell.js'),
    import('./telegram.js')
  ]);
  const run: Run = (qid, vars) => strapiClient.execute(qid, vars);
  return { run, look: scanWithGroq, tell: teller(run, senders(site)), tellTeam };
}

async function work(): Promise<void> {
  timer = null;
  const [key, job] = [...waiting].reduce((a, b) => (b[1].at < a[1].at ? b : a));
  working = true;
  waiting.delete(key);
  let end: ScanEnd = { failed: true };
  let tellTeam: ScanDeps['tellTeam'] | null = null;
  try {
    // What it writes is recorded as its own, and not as the person's whose words it reads.
    end = await acting({ user: null, via: null, action: 'publishScan' }, async () => {
      const deps = await depsOf(job.site);
      tellTeam = deps.tellTeam;
      return scanOne(job.target, job.by, deps);
    });
  } catch (e) {
    console.error(`[publish scan] ${key} not read`, e);
  }

  // Written again meanwhile: the newer write is already in the line.
  const later = (ms: number, tries: number) => !waiting.has(key) && waiting.set(key, { ...job, at: Date.now() + ms, tries });
  if (end.wait !== undefined) {
    later(0, job.tries);
    const until = Date.now() + Math.max(end.wait, 1000);
    for (const j of waiting.values()) j.at = Math.max(j.at, until);
  } else if (end.failed) {
    if (job.tries < AGAIN_MS.length) later(AGAIN_MS[job.tries], job.tries + 1);
    else unread.add(key);
  }
  if (tellTeam) await sayUnread(tellTeam, end.wait ?? 0);
  working = false;
  wake(end.asked ? APART_MS : 0);
}

/** `type:id` → its page, or its name where it has none. */
export function whereIs(key: string): string {
  const [type, id] = key.split(':');
  const page = pageOf(type, id);
  return page ? `https://www.1lev1.com${page}` : `${typeName(type)} #${id}`;
}

/** A check that stopped working must not look like a site with nothing to find. Once a day at most. */
async function sayUnread(tellTeam: ScanDeps['tellTeam'], wait: number): Promise<void> {
  const spent = wait > 60 * 60_000;
  if ((!unread.size && !spent) || Date.now() - saidAt < DAY) return;
  saidAt = Date.now();
  const names = [...unread].slice(0, 10).map(whereIs);
  await tellTeam(
    [
      '⚠️ סריקת הפרסומים לא קראה הכול.',
      ...(spent ? [`המכסה של היום נגמרה, ו-${waiting.size} פריטים מחכים למחר.`] : []),
      ...(names.length ? [`לא נקראו ${unread.size}, וכדאי להסתכל עליהם:`, ...names] : [])
    ].join('\n')
  );
  unread.clear();
}

/** Tests only. */
export function forgetPublished(): void {
  if (timer) clearTimeout(timer);
  timer = null;
  working = false;
  saidAt = 0;
  waiting.clear();
  unread.clear();
  fine.clear();
}
