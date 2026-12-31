/**
 * Action: getDecisionDetails
 *
 * Read-only action for the decision card display.
 * Fetches Decision new-value fields AND the project's current values for that
 * field in a single server round-trip, then returns a structured
 * { kind, fieldLabel, currentValue, newValue } object for the UI.
 *
 * Supported kinds (from updateProjectDetails multi-user flow):
 *   name, nameKind, pubdes, prides, newFlink, newWlink, timtoM, vallueadd, vallueles, pic
 */

import { vocabNames } from '$lib/server/translation/vocabMap.js';
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { effectiveLicense, isDelayedLicense } from '$lib/codeLicense/codeLicense.js';
import { nameKindChoice } from '$lib/projectDetails/nameKind';
import { translatorFor } from '$lib/translations';
import { readIdentity, type Run } from '$lib/server/rikmaIdentity/identity.js';
import { displayAddress, rikmaPath } from '$lib/rikmaAddress/rikmaUrl.js';
import { eventPath } from '$lib/events/model';
import { parseLook } from '$lib/rikmaLook/look.js';
import { ruleOf } from '$lib/haluka/splitRule';
import { standingOrder } from '$lib/decision/rounds';
import { readToolset } from '$lib/server/plugins/installs';
import { readQuestionRow } from '$lib/server/decision/question';
import { decodeRounds, isCounterable, keepTerms, shapeOf, termsFromDecision, type CounterableKind } from '$lib/decision/terms';

const RESTIME_LABELS: Record<string, { he: string; en: string }> = {
  feh:    { he: '48 שעות', en: '48 hours' },
  sth:    { he: '72 שעות', en: '72 hours' },
  nsh:    { he: '96 שעות', en: '96 hours' },
  sevend: { he: 'שבוע', en: '1 week' },
};

const KIND_LABELS: Record<string, { he: string; en: string }> = {
  name:      { he: 'שינוי שם הפרויקט', en: 'Project name change' },
  pubdes:    { he: 'שינוי תיאור ציבורי', en: 'Public description change' },
  prides:    { he: 'שינוי תיאור פנימי', en: 'Private description change' },
  newFlink:  { he: 'שינוי קישור פייסבוק', en: 'Facebook link change' },
  newWlink:  { he: 'שינוי אתר הפרויקט', en: 'Website change' },
  timtoM:    { he: 'שינוי זמן הצבעה', en: 'Voting duration change' },
  vallueadd: { he: 'הוספת ערכים', en: 'Adding values' },
  vallueles: { he: 'הסרת ערכים', en: 'Removing values' },
  pic:       { he: 'שינוי לוגו הפרויקט', en: 'Project logo change' },
  codeLicense: { he: 'שינוי רישיון הקוד', en: 'Code license change' },
  nameKind:  { he: 'איך לתרגם את שם הרקמה', en: "How the rikma's name is translated" },
  address:   { he: 'כתובת חדשה לרקמה', en: 'A new address for the rikma' },
  look:      { he: 'מראה חדש לדף הציבורי', en: 'A new look for the public page' },
  event:     { he: 'פרסום אירוע של הרקמה', en: 'Publishing a rikma event' },
  playbook:  { he: 'עדכון ספר העבודה של הרקמה', en: "Updating the rikma's playbook" },
  plugin:    { he: 'שינוי בכלים של הרקמה', en: "A change to the rikma's tools" },
};

const LICENSE_LABELS: Record<string, { he: string; en: string }> = {
  none:         { he: 'לא הוגדר', en: 'Not set' },
  mit:          { he: 'MIT (קוד פתוח)', en: 'MIT (open source)' },
  apache:       { he: 'Apache 2.0 (קוד פתוח)', en: 'Apache 2.0 (open source)' },
  rikma:        { he: 'רישיון רקמה', en: 'Rikma license' },
  rikmaDelayed: { he: 'רישיון רקמה שנפתח אחרי', en: 'Rikma license, opens after' },
  rikmaShared: { he: 'רקמה שיתופית - יוצרים יחד', en: 'Shared rikma - create with us' },
  rikmaSharedDelayed: { he: 'רקמה שיתופית שנפתחת אחרי', en: 'Shared rikma, opens after' },
};

function licenseLabel(license: unknown, years: unknown): string {
  const l = effectiveLicense(license);
  const base = LICENSE_LABELS[l].he;
  return isDelayedLicense(l) && years ? `${base} ${years} שנים` : base;
}

const handler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const { decisionId, projectId } = params;

  const combined = await strapi.execute(
    '161getDecisionDisplayInfo',
    { id: decisionId, pid: projectId },
    context.jwt,
    context.fetch,
  );

  const decAttrs = combined?.data?.decision?.data?.attributes;
  const projAttrs = combined?.data?.project?.data?.attributes;

  // The project rides along so a miss in the logs says which card asked.
  if (!decAttrs) throw new Error(`Decision ${decisionId} not found (project ${projectId})`);

  const kind: string = decAttrs.kind ?? 'unknown';
  const fieldLabel = KIND_LABELS[kind] ?? { he: kind, en: kind };
  // N3 — the kinds that return early below are countered too, so they carry
  // their rounds like the rest.
  const roundsOf = () =>
    isCounterable(kind)
      ? readRounds(strapi, context, String(decisionId), String(projectId), kind, decAttrs, projAttrs)
      : Promise.resolve(null);

  // PLAN_SPLIT_SCHEDULE — the rule as data; the card words it in the reader's
  // language (splitRuleText). Read apart from 161, which predates the field.
  if (kind === 'splitRule') {
    const res = await strapi
      .execute('splitRuleDecisionRead', { id: String(decisionId) }, undefined, context.fetch)
      .catch(() => null);
    const d = res?.data?.decision?.data?.attributes;
    const project = (d?.projects?.data ?? []).find((p: any) => String(p.id) === String(projectId));
    return {
      data: {
        kind: 'splitRule',
        fieldLabel: { he: 'מתי מחלקים רווחים', en: 'When profits are split' },
        currentValue: '',
        newValue: '',
        currentRule: project ? ruleOf(project.attributes?.splitRule) : null,
        newRule: d ? ruleOf(d.newSplitRule) : null,
      },
      updateStrategy: { type: 'none' },
    };
  }

  // PLAN_RIKMA_SUBDOMAINS — read apart from 161, which does not select the
  // new fields (and must keep working on a backend that lacks them).
  const kindRes = kind === 'address' || kind === 'look'
    ? await strapi.execute('rikmaIdentityDecision', { id: String(decisionId) }, undefined, context.fetch).catch(() => null)
    : null;
  const idDec = kindRes?.data?.decision?.data?.attributes;
  const onThisRikma = (idDec?.projects?.data ?? []).some((p: any) => String(p.id) === String(projectId));
  if (onThisRikma && (idDec.kind === 'address' || idDec.kind === 'look')) {
    const read: Run = (qid, vars) => strapi.execute(qid, vars, undefined, context.fetch);
    const current = await readIdentity(read, String(projectId));
    const base = rikmaPath({ id: projectId, slug: current?.slug });
    if (idDec.kind === 'address') {
      return {
        data: {
          kind: 'address',
          fieldLabel: KIND_LABELS.address,
          currentValue: current?.slug ? displayAddress(current.slug) : '',
          newValue: idDec.newSlug ? displayAddress(idDec.newSlug) : '',
          rounds: await roundsOf(),
        },
        updateStrategy: { type: 'none' },
      };
    }
    const proposed = parseLook(idDec.newLook);
    return {
      data: {
        kind: 'look',
        fieldLabel: KIND_LABELS.look,
        currentValue: '',
        newValue: '',
        look: proposed
          ? { focus: proposed.focus, hue: proposed.style.hue, hue2: proposed.style.hue2, cover: proposed.media.cover?.url ?? null }
          : null,
        // The public page renders the proposal for members only (loadRikmaPage).
        previewHref: `${base}?lookPreview=${encodeURIComponent(String(decisionId))}`,
        rounds: await roundsOf(),
      },
      updateStrategy: { type: 'none' },
    };
  }


  // PLAN_EVENTS_WEBINARS — what is about to go public, and a way to look at it
  // (the event page renders a draft or proposal for the rikma's members only).
  if (kind === 'event') {
    const evRes = await strapi
      .execute('eventDecision', { id: String(decisionId) }, undefined, context.fetch)
      .catch(() => null);
    const d = evRes?.data?.decision?.data?.attributes;
    const ev = d?.rikma_event?.data;
    const onRikma = (d?.projects?.data ?? []).some((p: any) => String(p.id) === String(projectId));
    if (onRikma && ev?.id) {
      const read: Run = (qid, vars) => strapi.execute(qid, vars, undefined, context.fetch);
      const current = await readIdentity(read, String(projectId));
      return {
        data: {
          kind: 'event',
          fieldLabel: KIND_LABELS.event,
          currentValue: '',
          newValue: String(ev.attributes?.title ?? ''),
          previewHref: eventPath({ id: String(projectId), slug: current?.slug }, String(ev.attributes?.slug ?? '')),
        },
        updateStrategy: { type: 'none' },
      };
    }
  }

  // PLAN_PLUGINS — the steps as data; the card words them in the reader's
  // language (describeChange), and the toolset names a tool of the rikma's own.
  if (kind === 'plugin') {
    const read: Run = (qid, vars) => strapi.execute(qid, vars, undefined, context.fetch);
    const [rounds, toolset] = await Promise.all([roundsOf(), readToolset(read, String(projectId), { fresh: true })]);
    return {
      data: { kind: 'plugin', fieldLabel: KIND_LABELS.plugin, currentValue: '', newValue: '', rounds, toolset },
      updateStrategy: { type: 'none' },
    };
  }

  // What a member, a tool or a connected site asked: its own title, its fields, and the version on the table.
  if (kind === 'question') {
    const read: Run = (qid, vars) => strapi.execute(qid, vars, undefined, context.fetch);
    const [rounds, row] = await Promise.all([roundsOf(), readQuestionRow(read, String(decisionId)).catch(() => null)]);
    if (row?.projectIds.includes(String(projectId))) {
      return {
        data: { kind: 'question', fieldLabel: row.question.title, currentValue: '', newValue: '', rounds, question: row.question },
        updateStrategy: { type: 'none' },
      };
    }
  }

  // PLAN_AGENT_WORK AW2 — the playbook as it is, and the text on the table.
  if (kind === 'playbook') {
    const pbRes = await strapi
      .execute('playbookDecision', { id: String(decisionId) }, undefined, context.fetch)
      .catch(() => null);
    const d = pbRes?.data?.decision?.data?.attributes;
    const onRikma = (d?.projects?.data ?? []).some((p: any) => String(p.id) === String(projectId));
    if (onRikma) {
      return {
        data: {
          kind: 'playbook',
          fieldLabel: KIND_LABELS.playbook,
          currentValue: String(d.playbookDoc?.data?.attributes?.body ?? ''),
          newValue: String(d.newPlaybook ?? ''),
          roleName: (await vocabNames([d.playbookRole?.data], 'roleDescription', context.lang, context.fetch as typeof fetch))[0] ?? null,
          rounds: await roundsOf(),
        },
        updateStrategy: { type: 'none' },
      };
    }
  }

  let currentValue = '';
  let newValue = '';

  switch (kind) {
    case 'name':
      currentValue = projAttrs?.projectName ?? '';
      newValue = decAttrs.newname ?? '';
      break;

    case 'pubdes':
      currentValue = projAttrs?.publicDescription ?? '';
      newValue = decAttrs.newpubdes ?? '';
      break;

    case 'prides':
      currentValue = projAttrs?.descripFor ?? '';
      newValue = decAttrs.newprides ?? '';
      break;

    case 'newFlink':
      currentValue = projAttrs?.fblink ?? '';
      newValue = decAttrs.newFlink ?? '';
      break;

    case 'newWlink':
      currentValue = projAttrs?.linkToWebsite ?? '';
      newValue = decAttrs.newWlink ?? '';
      break;

    case 'timtoM': {
      const cur: string = projAttrs?.restime ?? '';
      const nxt: string = decAttrs.timtoM ?? '';
      currentValue = RESTIME_LABELS[cur]?.he ?? cur;
      newValue = RESTIME_LABELS[nxt]?.he ?? nxt;
      break;
    }

    case 'vallueadd': {
      const adding: any[] = decAttrs.valluesadd?.data ?? [];
      newValue = (await vocabNames(adding, 'valueName', context.lang, context.fetch as typeof fetch)).join(', ');
      currentValue = '';
      break;
    }

    case 'vallueles': {
      const removing: any[] = decAttrs.valluesles?.data ?? [];
      currentValue = (await vocabNames(removing, 'valueName', context.lang, context.fetch as typeof fetch)).join(', ');
      newValue = '';  // removing → no "new" value
      break;
    }

    case 'codeLicense':
      currentValue = licenseLabel(projAttrs?.codeLicense, projAttrs?.codeLicenseOpenYears);
      newValue = licenseLabel(decAttrs.newCodeLicense, decAttrs.newCodeLicenseYears);
      break;

    case 'nameKind': {
      const say = await translatorFor(context.lang);
      currentValue = say(`lev.decisionCounter.nameKind.${nameKindChoice(projAttrs?.nameKind)}`);
      newValue = say(`lev.decisionCounter.nameKind.${nameKindChoice(decAttrs.newNameKind)}`);
      break;
    }

    case 'pic':
      // pic handled separately in decisionMaking via src/src2 props
      currentValue = '';
      newValue = '';
      break;

    default:
      currentValue = '';
      newValue = '';
  }

  // PLAN_NEGOTIATION_EVERYWHERE N2 — what the card needs to answer with
  // another version instead of a no: the version on the table as data, what
  // "keep it as it is today" would be, and the versions it already replaced.
  const rounds = isCounterable(kind) ? await readRounds(strapi, context, String(decisionId), String(projectId), kind, decAttrs, projAttrs) : null;

  return {
    data: { kind, fieldLabel, currentValue, newValue, rounds },
    updateStrategy: { type: 'none' },
  };
};

async function readRounds(
  strapi: any,
  context: any,
  decisionId: string,
  projectId: string,
  kind: CounterableKind,
  decAttrs: any,
  projAttrs: any,
) {
  const res = await strapi
    .execute('decisionRoundRead', { id: decisionId }, undefined, context.fetch)
    .catch(() => null);
  const d = res?.data?.decision?.data?.attributes;
  const project = (d?.projects?.data ?? []).find((p: any) => String(p.id) === projectId);
  if (!d || !project) return null;
  if (kind === 'plugin') {
    const p = await strapi.execute('pluginDecisionRead', { id: decisionId }, undefined, context.fetch).catch(() => null);
    if (!p) return null;
    d.pluginChange = p.data?.decision?.data?.attributes?.pluginChange;
  }
  if (kind === 'question') {
    const row = await readQuestionRow((qid, vars) => strapi.execute(qid, vars, undefined, context.fetch), decisionId).catch(() => null);
    if (!row) return null;
    d.question = row.question;
  }
  // Names for every value id a version may mention: the proposal's own and
  // the rikma's current ones.
  const valueNames: Record<string, string> = {};
  for (const v of [
    ...(decAttrs?.valluesadd?.data ?? []),
    ...(decAttrs?.valluesles?.data ?? []),
    ...(projAttrs?.vallues?.data ?? []),
  ]) {
    if (v?.id) valueNames[String(v.id)] = v.attributes?.valueName ?? String(v.id);
  }
  return {
    shape: shapeOf(kind),
    standingOrder: standingOrder(d.vots ?? []),
    terms: termsFromDecision(kind, d),
    keep: keepTerms(kind, project.attributes ?? {}, d),
    history: decodeRounds(d.negodes),
    valueNames,
  };
}

export const getDecisionDetailsConfig: ActionConfig = {
  key: 'getDecisionDetails',
  description:
    'Read-only: fetch Decision new-value fields + project current values. Returns { kind, fieldLabel, currentValue, newValue } for the decision vote card display.',
  graphqlOperation: handler,

  paramSchema: {
    decisionId: { type: 'string', required: true, description: 'Decision entity ID' },
    projectId:  { type: 'string', required: true, description: 'Project ID (for current field values)' },
  },

  authRules: [
    { type: 'jwt' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId' },
      errorMessage: 'Must be a project member to view decision details',
    },
  ],

  updateStrategy: { type: 'none' },
};
