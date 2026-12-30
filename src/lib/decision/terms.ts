/**
 * The terms of a rikma-settings Decision — pure (docs/inprogress/PLAN_NEGOTIATION_EVERYWHERE.md N2).
 *
 * The version on the table lives where it always did, in the Decision's own
 * `new*` fields, so every applier (projectAmend, the vote, the TIMEGRAMA)
 * reads it unchanged. A counter-proposal rewrites those fields; the version it
 * replaced is kept in `Decision.negodes` (a repeatable component 1.0b already
 * has), one entry per superseded round, as JSON in `rechdes`.
 *
 * "Keep it as it is today" is a version too: the rikma's current value. It is
 * not a veto — it can be signed, countered again, or mature by silence, and
 * maturing it writes what is already there.
 */

import { normalizeLicenseChange, effectiveLicense } from '$lib/codeLicense/codeLicense';
import { isNameKindChoice, nameKindChoice, type NameKindChoice } from '$lib/projectDetails/nameKind';
import { validateSlug } from '$lib/rikmaAddress/slug.js';
import { normalizeChanges } from '$lib/plugins/toolset';
import type { PluginChange } from '$lib/plugins/types';
import { normalizeAnswer, readQuestion, type Answer } from './question';

/** The kinds a member may counter from the decision card. */
export const COUNTERABLE_KINDS = [
  'name',
  'pubdes',
  'prides',
  'newFlink',
  'newWlink',
  'timtoM',
  'codeLicense',
  'nameKind',
  'vallueadd',
  'vallueles',
  'pic',
  // N3: the rikma's address, its public look, and a playbook.
  'address',
  'look',
  'playbook',
  // PLAN_PLUGINS: which tools the rikma has.
  'plugin',
  // What a tool or a connected site asks the rikma.
  'question'
] as const;
export type CounterableKind = (typeof COUNTERABLE_KINDS)[number];

export const isCounterable = (kind: unknown): kind is CounterableKind =>
  (COUNTERABLE_KINDS as readonly string[]).includes(String(kind));

export const RESTIME_CODES = ['feh', 'sth', 'nsh', 'sevend'] as const;

export type Terms =
  | { text: string }
  | { restime: string }
  | { license: string; openYears: number | null }
  | { nameKind: NameKindChoice }
  | { ids: string[] }
  | { picId: string | null }
  | { look: unknown }
  | { changes: PluginChange[] }
  | { answer: Answer };

/** How a kind's value is edited, which is what the counter form needs. */
export function shapeOf(
  kind: CounterableKind
): 'text' | 'longText' | 'plainLong' | 'url' | 'slug' | 'restime' | 'license' | 'nameKind' | 'ids' | 'pic' | 'look' | 'plugins' | 'question' {
  switch (kind) {
    case 'question':
      return 'question';
    case 'plugin':
      return 'plugins';
    case 'address':
      return 'slug';
    case 'playbook':
      // Markdown the agents read — edited as plain text, not through the rich editor.
      return 'plainLong';
    case 'look':
      return 'look';
    case 'name':
      return 'text';
    case 'pubdes':
    case 'prides':
      return 'longText';
    case 'newFlink':
    case 'newWlink':
      return 'url';
    case 'timtoM':
      return 'restime';
    case 'codeLicense':
      return 'license';
    case 'nameKind':
      return 'nameKind';
    case 'vallueadd':
    case 'vallueles':
      return 'ids';
    case 'pic':
      return 'pic';
  }
}

const TEXT_FIELD: Partial<Record<CounterableKind, string>> = {
  name: 'newname',
  pubdes: 'newpubdes',
  prides: 'newprides',
  newFlink: 'newFlink',
  newWlink: 'newWlink',
  address: 'newSlug',
  playbook: 'newPlaybook'
};

const PROJECT_TEXT_FIELD: Partial<Record<CounterableKind, string>> = {
  name: 'projectName',
  pubdes: 'publicDescription',
  prides: 'descripFor',
  newFlink: 'fblink',
  newWlink: 'linkToWebsite',
  address: 'slug'
};

const MAX_TEXT: Partial<Record<CounterableKind, number>> = {
  name: 120,
  newFlink: 500,
  newWlink: 500,
  pubdes: 20000,
  prides: 20000,
  playbook: 60000
};

const relId = (r: any): string | null => {
  const id = r?.data?.id ?? r?.id ?? (typeof r === 'string' || typeof r === 'number' ? r : null);
  return id == null || id === '' ? null : String(id);
};
const relIds = (r: any): string[] => {
  const list = Array.isArray(r) ? r : Array.isArray(r?.data) ? r.data : [];
  return list.map(relId).filter((x: string | null): x is string => !!x);
};
const sortedIds = (ids: string[]) => [...new Set(ids.map(String))].sort((a, b) => Number(a) - Number(b));

/** The version on the table, read from the Decision's `new*` fields. */
export function termsFromDecision(kind: CounterableKind, a: Record<string, any>): Terms {
  const tf = TEXT_FIELD[kind];
  if (tf) return { text: String(a?.[tf] ?? '') };
  switch (kind) {
    case 'timtoM':
      return { restime: String(a?.timtoM ?? '') };
    case 'codeLicense': {
      const n = normalizeLicenseChange(a?.newCodeLicense, a?.newCodeLicenseYears);
      return { license: n?.license ?? String(a?.newCodeLicense ?? ''), openYears: n?.openYears ?? null };
    }
    case 'nameKind':
      return { nameKind: nameKindChoice(a?.newNameKind) };
    case 'vallueadd':
      return { ids: sortedIds(relIds(a?.valluesadd)) };
    case 'vallueles':
      return { ids: sortedIds(relIds(a?.valluesles)) };
    case 'look':
      return { look: a?.newLook ?? null };
    case 'plugin':
      return { changes: normalizeChanges(a?.pluginChange) ?? [] };
    case 'question':
      return { answer: readQuestion(a?.question)?.answer ?? { go: false, values: {} } };
    default:
      return { picId: relId(a?.newpic) };
  }
}

/**
 * "Keep it as it is today": the rikma's current value, as terms of this kind.
 * A playbook's current text is not on the rikma but on the doc the Decision
 * points at, so that kind reads the Decision.
 */
export function keepTerms(kind: CounterableKind, project: Record<string, any>, decision?: Record<string, any>): Terms {
  if (kind === 'playbook') return { text: String(decision?.playbookDoc?.data?.attributes?.body ?? '') };
  if (kind === 'look') return { look: project?.look ?? null };
  if (kind === 'plugin') return { changes: [] }; // no step at all
  if (kind === 'question') return { answer: { go: false, values: {} } };
  const pf = PROJECT_TEXT_FIELD[kind];
  if (pf) return { text: String(project?.[pf] ?? '') };
  switch (kind) {
    case 'timtoM':
      return { restime: String(project?.restime ?? 'feh') };
    case 'codeLicense': {
      const n = normalizeLicenseChange(effectiveLicense(project?.codeLicense), project?.codeLicenseOpenYears);
      return { license: n?.license ?? 'none', openYears: n?.openYears ?? null };
    }
    case 'nameKind':
      return { nameKind: nameKindChoice(project?.nameKind) };
    case 'vallueadd':
    case 'vallueles':
      // Nothing added, nothing removed.
      return { ids: [] };
    default:
      return { picId: relId(project?.profilePic) };
  }
}

/**
 * A counter's terms as sent by a client, validated; null = not valid for this kind.
 * A question's fields are its own, so that kind reads the Decision.
 */
export function normalizeTerms(kind: CounterableKind, raw: unknown, decision?: Record<string, any>): Terms | null {
  const r: any = raw ?? {};
  const shape = shapeOf(kind);
  if (shape === 'question') {
    const q = readQuestion(decision?.question);
    if (!q || !r.answer) return null;
    try {
      return { answer: normalizeAnswer(q.fields, r.answer) };
    } catch {
      return null;
    }
  }
  if (shape === 'slug') {
    // The address's form only; whether it is free is checked when it is applied.
    if (typeof r.text !== 'string') return null;
    const v = validateSlug(r.text);
    return v.ok ? { text: v.slug } : null;
  }
  // A look is answered with "keep it as it is today" only (keepTerms); another
  // look is designed in the look editor.
  if (shape === 'look') return null;
  if (shape === 'plugins') {
    const changes = normalizeChanges(r.changes);
    return changes ? { changes } : null;
  }
  if (shape === 'text' || shape === 'longText' || shape === 'plainLong' || shape === 'url') {
    if (typeof r.text !== 'string') return null;
    const text = r.text.trim();
    if (text.length > (MAX_TEXT[kind] ?? 20000)) return null;
    if (kind === 'name' && !text) return null; // a rikma always has a name
    if (shape === 'url' && text && !/^https?:\/\/\S+$/i.test(text)) return null;
    return { text };
  }
  if (shape === 'restime') {
    return (RESTIME_CODES as readonly string[]).includes(r.restime) ? { restime: r.restime } : null;
  }
  if (shape === 'license') {
    const n = normalizeLicenseChange(r.license, r.openYears);
    return n ? { license: n.license, openYears: n.openYears } : null;
  }
  if (shape === 'nameKind') return isNameKindChoice(r.nameKind) ? { nameKind: r.nameKind } : null;
  if (shape === 'ids') {
    if (!Array.isArray(r.ids) || r.ids.length > 50) return null;
    if (!r.ids.every((x: unknown) => /^\d+$/.test(String(x)))) return null;
    return { ids: sortedIds(r.ids.map(String)) };
  }
  // pic: only an uploaded file id, or the current one (keep).
  if (r.picId == null) return null;
  return /^\d+$/.test(String(r.picId)) ? { picId: String(r.picId) } : null;
}

export function sameTerms(a: Terms, b: Terms): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** The Decision fields a version is written to (variables of `decisionRoundCounter`). */
export function termsToDecisionVars(
  kind: CounterableKind,
  terms: Terms,
  decision?: Record<string, any>
): Record<string, unknown> {
  const t: any = terms;
  const tf = TEXT_FIELD[kind];
  if (tf) return { [tf]: t.text };
  switch (kind) {
    case 'timtoM':
      return { timtoM: t.restime };
    case 'codeLicense':
      return { newCodeLicense: t.license, newCodeLicenseYears: t.openYears };
    case 'nameKind':
      return { newNameKind: t.nameKind };
    case 'vallueadd':
      return { valluesadd: t.ids };
    case 'vallueles':
      return { valluesles: t.ids };
    case 'look':
      return { newLook: t.look };
    case 'plugin':
      // Its own qid (`pluginDecisionCounter`), so the shared one works on a backend without the field.
      return { change: t.changes };
    case 'question':
      return { question: { ...decision?.question, answer: t.answer } };
    default:
      return { newpic: t.picId };
  }
}

// ── The record of superseded versions (Decision.negodes) ─────────────────────

export type RoundRecord = {
  order: number;
  /** who put this version on the table (the proposer, or a counter's author) */
  by: string | null;
  at: string | null;
  terms: Terms;
  why?: string | null;
};

/** One `negodes` entry for a version that is leaving the table. */
export function encodeRound(kind: CounterableKind, rec: RoundRecord): { name: string; rechdes: string } {
  return { name: `${kind}:r${rec.order}`, rechdes: JSON.stringify(rec) };
}

/** The superseded versions, oldest first. Entries that are not ours are skipped. */
export function decodeRounds(negodes: any[] | null | undefined): RoundRecord[] {
  const out: RoundRecord[] = [];
  for (const n of negodes ?? []) {
    try {
      const rec = JSON.parse(String(n?.rechdes ?? ''));
      if (rec && typeof rec.order === 'number' && rec.terms) out.push(rec);
    } catch {
      /* not a round record */
    }
  }
  return out.sort((a, b) => a.order - b.order);
}

/**
 * `negodes` as a component input. The list is rewritten whole, so every field
 * an entry carries goes back as it was (ids dropped: Strapi recreates them).
 */
export function negodesInput(negodes: any[] | null | undefined): Record<string, unknown>[] {
  return (negodes ?? []).map((n) => ({
    name: n?.name ?? null,
    des: n?.des ?? null,
    rechdes: n?.rechdes ?? null,
    newHours: n?.newHours ?? null,
    pic: relId(n?.pic)
  }));
}
