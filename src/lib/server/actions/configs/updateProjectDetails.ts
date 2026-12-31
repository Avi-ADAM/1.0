import { noticeSubject } from '$lib/notices/links';
import type { ActionConfig, ActionExecutionHandler } from '../types';
import { calcDeadlineMs } from './actionUtils.js';
import { licenseChanged, normalizeLicenseChange } from '$lib/codeLicense/codeLicense.js';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';
import { decisionToAmend, directEditAmends, type Amend } from '$lib/consent/specs/projectAmend';
import { isNameKindChoice, nameKindChoice, storedNameKind } from '$lib/projectDetails/nameKind';
import { alreadyProposed, sameName, sameRichText, splitByOpenVote, type OpenDecision } from '$lib/projectDetails/detailProposals';

const toVal = (v: string | undefined | null): string | null =>
  v && v.trim() !== '' ? v.trim() : null;

/**
 * The create-time `extra` in the shape a stored Decision reads back (relations
 * as {data}), so decisionToAmend reads a proposal exactly as it will read the
 * matured Decision.
 */
function asStoredDecision(extra: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...extra };
  for (const k of ['valluesadd', 'valluesles']) {
    if (Array.isArray(extra[k])) out[k] = { data: (extra[k] as unknown[]).map((id) => ({ id })) };
  }
  if (extra.newpic != null) out.newpic = { data: { id: extra.newpic } };
  return out;
}

interface DecisionSpec {
  kind: string;
  extra: Record<string, unknown>;
}

const handler: ActionExecutionHandler = async (params, context, util) => {
  const { strapi } = util;
  const {
    projectId,
    projectName,
    publicDescription,
    descripFor,
    linkToWebsite,
    githublink,
    fblink,
    discordlink,
    drivelink,
    twiterlink,
    watsapplink,
    restime,
    vallueIds = [],
    newPicId,
    codeLicense,
    codeLicenseOpenYears,
    nameKind
  } = params;

  // PLAN_CODE_RIKMA §2.2 — an unknown license is refused, not guessed.
  const nextLicense =
    codeLicense !== undefined ? normalizeLicenseChange(codeLicense, codeLicenseOpenYears) : null;
  if (codeLicense !== undefined && !nextLicense) {
    throw new Error(`Unknown code license: ${codeLicense}`);
  }
  if (nameKind !== undefined && !isNameKindChoice(nameKind)) throw new Error(`Unknown kind of name: ${nameKind}`);

  const projectRes = await strapi.execute(
    'getProjectBaseInfo',
    { pid: projectId },
    context.jwt,
    context.fetch
  );

  const project = projectRes?.data?.project?.data;
  if (!project) throw new Error('Project not found');

  const attrs = project.attributes;
  const memberCount: number = attrs.user_1s?.data?.length ?? 1;
  const currentRestime: string = attrs.restime ?? 'feh';
  const currentVallueIds: string[] = (attrs.vallues?.data ?? []).map((v: { id: string }) => String(v.id));
  const licenseDiff =
    nextLicense &&
    licenseChanged({ license: attrs.codeLicense, openYears: attrs.codeLicenseOpenYears }, nextLicense)
      ? nextLicense
      : null;
  // Undefined = not asked, or as it is today.
  const nextNameKind = nameKind !== undefined && nameKind !== nameKindChoice(attrs.nameKind) ? nameKind : undefined;

  if (memberCount <= 1) {
    const text = {
      projectName: projectName?.trim() || attrs.projectName,
      publicDescription: toVal(publicDescription),
      descripFor: toVal(descripFor),
      linkToWebsite: toVal(linkToWebsite),
      githublink: toVal(githublink),
      fblink: toVal(fblink),
      discordlink: toVal(discordlink),
      drivelink: toVal(drivelink),
      twiterlink: toVal(twiterlink),
      watsapplink: toVal(watsapplink)
    };
    const result = await strapi.execute(
      'updateProjectDetails',
      {
        id: projectId,
        ...text,
        restime: restime || currentRestime,
        vallues: vallueIds.map(String),
        // Omitted (not null) when unchanged, so the since-date is kept.
        ...(licenseDiff
          ? {
              codeLicense: licenseDiff.license,
              codeLicenseOpenYears: licenseDiff.openYears,
              codeLicenseSince: new Date().toISOString()
            }
          : {}),
        ...(nextNameKind ? { nameKind: storedNameKind(nextNameKind) } : {})
      },
      context.jwt,
      context.fetch
    );

    if (newPicId) {
      await strapi.execute(
        '43updateProfilePic',
        { projectId, imageId: newPicId },
        context.jwt,
        context.fetch
      );
    }

    // A rikma of one decides alone: what was written took effect now, and the
    // client signs it as project.amend ($lib/consent/specs/projectAmend, A2b).
    const amends: Amend[] = directEditAmends(attrs, {
      text,
      restime: restime || currentRestime,
      valueIds: vallueIds.map(String),
      picId: newPicId,
      license: licenseDiff ? { license: licenseDiff.license, openYears: licenseDiff.openYears } : null,
      nameKind: nextNameKind ? storedNameKind(nextNameKind) : undefined
    });
    return {
      data: { ...(result.data?.updateProject?.data?.attributes ?? {}), amends },
      updateStrategy: { type: 'fullRefresh' }
    };
  }

  // Multi-user: create decisions for changed key fields, update minor links directly
  const now = new Date().toISOString();
  const userId = context.userId;
  const initialVot = [{ what: true, users_permissions_user: userId }];
  const deadlineDate = new Date(Date.now() + calcDeadlineMs(currentRestime)).toISOString();

  const decisionsToCreate: DecisionSpec[] = [];

  // The form sends the name trimmed and the descriptions as editor HTML; a
  // stored "סתיו " or a plain-text description is not a change.
  if (projectName?.trim() && !sameName(projectName, attrs.projectName)) {
    decisionsToCreate.push({ kind: 'name', extra: { newname: projectName.trim() } });
  }
  if (publicDescription !== undefined && !sameRichText(toVal(publicDescription), attrs.publicDescription)) {
    decisionsToCreate.push({ kind: 'pubdes', extra: { newpubdes: toVal(publicDescription) } });
  }
  if (descripFor !== undefined && !sameRichText(toVal(descripFor), attrs.descripFor)) {
    decisionsToCreate.push({ kind: 'prides', extra: { newprides: toVal(descripFor) } });
  }
  if (fblink !== undefined && toVal(fblink) !== toVal(attrs.fblink)) {
    decisionsToCreate.push({ kind: 'newFlink', extra: { newFlink: toVal(fblink) } });
  }
  if (linkToWebsite !== undefined && toVal(linkToWebsite) !== toVal(attrs.linkToWebsite)) {
    decisionsToCreate.push({ kind: 'newWlink', extra: { newWlink: toVal(linkToWebsite) } });
  }
  if (restime && restime !== currentRestime) {
    decisionsToCreate.push({ kind: 'timtoM', extra: { timtoM: restime } });
  }
  if (newPicId) {
    decisionsToCreate.push({ kind: 'pic', extra: { newpic: newPicId } });
  }
  if (licenseDiff) {
    decisionsToCreate.push({
      kind: 'codeLicense',
      extra: { newCodeLicense: licenseDiff.license, newCodeLicenseYears: licenseDiff.openYears }
    });
  }

  if (nextNameKind) decisionsToCreate.push({ kind: 'nameKind', extra: { newNameKind: nextNameKind } });

  const newVallueIds = vallueIds.map(String);
  const addedIds = newVallueIds.filter((id: string) => !currentVallueIds.includes(id));
  const removedIds = currentVallueIds.filter((id) => !newVallueIds.includes(id));
  if (addedIds.length > 0) {
    decisionsToCreate.push({ kind: 'vallueadd', extra: { valluesadd: addedIds } });
  }
  if (removedIds.length > 0) {
    decisionsToCreate.push({ kind: 'vallueles', extra: { valluesles: removedIds } });
  }

  // Submitting the form again while the first votes are open re-sends the same
  // changes against a project that has not changed yet — skip what is already
  // on the table with the same value.
  //
  // A field that already has an open vote with ANOTHER value never gets a
  // second one: two votes on one field both mature and the later one silently
  // overwrites the earlier (rikma 76, 2.12). That change belongs on the open
  // vote as a counter-proposal (counterDecision) — reported back, not opened.
  const openDecisions: OpenDecision[] = attrs.openDetailDecisions?.data ?? [];
  const { toCreate, onOpenVote } = splitByOpenVote(decisionsToCreate, openDecisions, (kind, extra) =>
    alreadyProposed(kind, asStoredDecision(extra), openDecisions, { currentValueIds: currentVallueIds })
  );

  const createdDecisions = await Promise.all(
    toCreate.map(async ({ kind, extra }) => {
      const decRes = await strapi.execute(
        'createProjectDecision',
        {
          projectIds: [projectId],
          publishedAt: now,
          decisionName: kind,
          kind,
          vots: initialVot,
          ...extra
        },
        context.jwt,
        context.fetch
      );

      const decisionId = decRes?.data?.createDecision?.data?.id;
      if (!decisionId) return null;

      await strapi.execute(
        '32createTimeGrama',
        { whatami: 'decision', decision: decisionId, date: deadlineDate },
        context.jwt,
        context.fetch
      );

      // The path and value it would change, for the signed decision.create.
      const proposed = decisionToAmend(kind, asStoredDecision(extra), { currentValueIds: currentVallueIds });
      return { kind, id: decisionId, path: proposed?.path, value: proposed?.value };
    })
  ).then((results) =>
    results.filter((r): r is { kind: string; id: string; path: Amend['path'] | undefined; value: Amend['value'] | undefined } => r !== null)
  );

  const minorLinksChanged =
    toVal(githublink) !== toVal(attrs.githublink) ||
    toVal(discordlink) !== toVal(attrs.discordlink) ||
    toVal(drivelink) !== toVal(attrs.drivelink) ||
    toVal(twiterlink) !== toVal(attrs.twiterlink) ||
    toVal(watsapplink) !== toVal(attrs.watsapplink);

  if (minorLinksChanged) {
    await strapi.execute(
      'updateProjectDetails',
      {
        id: projectId,
        projectName: attrs.projectName,
        publicDescription: attrs.publicDescription,
        descripFor: attrs.descripFor,
        linkToWebsite: attrs.linkToWebsite,
        githublink: toVal(githublink),
        fblink: attrs.fblink,
        discordlink: toVal(discordlink),
        drivelink: toVal(drivelink),
        twiterlink: toVal(twiterlink),
        watsapplink: toVal(watsapplink),
        restime: currentRestime,
        vallues: currentVallueIds
      },
      context.jwt,
      context.fetch
    );
  }

  // Minor links skip the Decision and took effect now — signed as project.amend.
  const amends: Amend[] = minorLinksChanged
    ? directEditAmends(attrs, {
        text: {
          githublink: toVal(githublink),
          discordlink: toVal(discordlink),
          drivelink: toVal(drivelink),
          twiterlink: toVal(twiterlink),
          watsapplink: toVal(watsapplink)
        }
      })
    : [];

  return {
    data: { decisionsCreated: createdDecisions.length, decisions: createdDecisions, amends, onOpenVote },
    updateStrategy: createdDecisions.length > 0 ? { type: 'none' } : { type: 'fullRefresh' }
  };
};

export const updateProjectDetailsConfig: ActionConfig = {
  key: 'updateProjectDetails',
  description: 'Update project basic details (direct for single-user, vote for multi-user)',
  graphqlOperation: handler,

  paramSchema: {
    projectId: { type: 'string', required: true },
    projectName: { type: 'string', required: false },
    publicDescription: { type: 'string', required: false },
    descripFor: { type: 'string', required: false },
    linkToWebsite: { type: 'string', required: false },
    githublink: { type: 'string', required: false },
    fblink: { type: 'string', required: false },
    discordlink: { type: 'string', required: false },
    drivelink: { type: 'string', required: false },
    twiterlink: { type: 'string', required: false },
    watsapplink: { type: 'string', required: false },
    restime: { type: 'string', required: false },
    vallueIds: { type: 'array', required: false },
    newPicId: { type: 'string', required: false },
    codeLicense: { type: 'string', required: false },
    codeLicenseOpenYears: { type: 'number', required: false },
    nameKind: { type: 'string', required: false, description: 'Is the name a brand (kept as written) or a description (translated): auto | brand | descriptive' }
  },

  authRules: [
    { type: 'jwt', errorMessage: 'Must be authenticated' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId' },
      errorMessage: 'Must be a project member'
    }
  ],

  notification: {
    recipients: {
      type: 'projectMembers',
      config: { projectIdParam: 'projectId', excludeSender: true }
    },
    templates: {
      title: { he: 'פרטי הרקמה עודכנו', en: 'Rikma details updated', ar: 'تم تحديث تفاصيل الريكما' },
      body: { he: 'פרטי הרקמה עודכנו', en: 'The rikma details have been updated', ar: 'تم تحديث تفاصيل الريكما' }
    },
    // In a rikma of several members nothing changed yet: each edited field
    // opened a Decision with a silence clock (REALTIME_TRACKING B14). That is a
    // request for consent, worded as one, on every channel.
    templatesFor: (_p, r) =>
      (r?.data?.decisionsCreated ?? 0) > 0
        ? {
            title: {
              he: 'הוצע שינוי בפרטי הרקמה',
              en: 'A change to the rikma details was proposed',
              ar: 'تم اقتراح تغيير في تفاصيل الريكما'
            },
            body: {
              he: 'אפשר לאשר, לשוחח או להציע נגדית. בלי תגובה עד שהשעון נגמר - השינוי מאושר.',
              en: 'You can approve, discuss or counter-propose. With no response before the clock runs out, the change is approved.',
              ar: 'يمكنك الموافقة أو النقاش أو تقديم اقتراح مضاد. إذا لم يكن هناك رد قبل انتهاء الوقت، يُعتمد التغيير.'
            }
          }
        : undefined,
    intent: (_p, r) => ((r?.data?.decisionsCreated ?? 0) > 0 ? 'consent' : 'ambient'),
    subject: (p, r) => (r?.data?.decisions?.length === 1 ? noticeSubject('decision', r.data.decisions[0].id, p.projectId, 'hachla') : null),
    metadata: { type: 'base', url: '/lev?focus=hachla&project={{projectId}}' }
  },

  realtime: {
    scopes: (p, r) =>
      scopeList([
        scope('project', p.projectId),
        ...(r?.data?.decisions ?? []).map((d: { id: string }) => decisionScope('decision', d.id)),
      ]),
  },
};
