/**
 * Actions: bringToConsent / proposeQuestion / askRikma — a question a member, a
 * tool or a site puts to the rikma ($lib/decision/question,
 * $lib/server/decision/question).
 *
 * bringToConsent — a member brings whatever they choose to, from the votes page
 * (docs/inprogress/PLAN_BRING_TO_CONSENT.md). Their yes is on it. Nothing has to
 * go through it, so nothing here counts, reminds or marks what did not.
 *
 * proposeQuestion — a member brings something of a store plugin to the rikma,
 * from its screen or through their agent. Their yes is on it.
 *
 * askRikma — code outside 1lev1 asks: a site's server with the rikma's API key,
 * or a tool from its frame. Reached only from /api/v1/r/<rikma>/decisions, which
 * checked the key or the token (`access: ['serviceAdmin']` keeps it off
 * /api/action). Nobody's yes is on it.
 *
 * Asking the same thing again (`externalId`) answers with the decision that is
 * already there, so a retry is safe; `again: true` puts it to the rikma anew,
 * once the last one was decided.
 */
import { noticeSubject } from '$lib/notices/links';
import type { ActionConfig, ActionContext, ActionExecutionHandler, NotificationConfig } from '../types';
import { ActionError } from '../errors.js';
import { decisionScope, scope, scopeList } from '$lib/realtime/scopes.js';
import { runAs } from '$lib/server/haluka/splitSchedule';
import { EXTERNAL_ID, QuestionError, normalizeDraft, type LinkCard, type QuestionDraft, type QuestionSource } from '$lib/decision/question';
import { findQuestion, openQuestion, questionView, readQuestionRow, rikmaOf, settleQuestion, type Run } from '$lib/server/decision/question';
import { readLinkPreview, storeLinkPicture } from '$lib/server/links/linkPreview';
import { readToolset } from '$lib/server/plugins/installs';
import { pageOrigin } from '$lib/server/plugins/frameToken';
import { customTool, isPluginOn } from '$lib/plugins/toolset';
import { hostedPlugin } from '$lib/plugins/hosted';

const unavailable = (e: unknown) => {
  console.warn('[questions] backend refused — Decision.question not deployed?', (e as Error)?.message ?? '');
  return new ActionError('UNAVAILABLE', 'Bringing a decision to the rikma is not available on this server yet');
};

function draftOf(raw: unknown): QuestionDraft {
  try {
    return normalizeDraft(raw);
  } catch (e) {
    if (e instanceof QuestionError) throw new ActionError('VALIDATION_FAILED', e.message, { field: e.field });
    throw e;
  }
}

async function ask(
  params: Record<string, any>,
  context: ActionContext,
  strapi: any,
  source: QuestionSource,
  signedBy: string | null,
  /** What our server adds to a question that is really opened, not to one that is already there. Never throws. */
  complete?: (run: Run, draft: QuestionDraft) => Promise<{ name: string; preview: LinkCard | null }>
) {
  const projectId = String(params.projectId);
  const externalId = String(params.externalId ?? '');
  if (!EXTERNAL_ID.test(externalId)) throw new ActionError('VALIDATION_FAILED', 'externalId: 1-120 letters, digits or _.:@~-', { field: 'externalId' });
  const draft = draftOf(params.question);
  const run = runAs(strapi, context.fetch);
  const none = { type: 'none' as const };

  try {
    const [rikma, there] = await Promise.all([rikmaOf(run, projectId), findQuestion(run, projectId, source, externalId)]);
    if (!rikma) throw new ActionError('NOT_FOUND', 'Rikma not found');
    if (there && !(there.archived && params.again === true)) {
      return { success: true, data: { created: false, decision: questionView(there, rikma.memberIds, projectId) }, updateStrategy: none };
    }
    const more = await complete?.(run, draft);
    const { decisionId, decided } = await openQuestion(run, {
      projectId,
      source: more ? { ...source, name: more.name } : source,
      externalId,
      draft,
      preview: more?.preview,
      signedBy,
      rikma
    });
    const decision = decided
      ? await settleQuestion(run, decisionId, projectId, 'vote', { fetch: context.fetch, memberIds: rikma.memberIds })
      : questionView((await readQuestionRow(run, decisionId))!, rikma.memberIds, projectId);
    return { success: true, data: { created: true, decision }, updateStrategy: none };
  } catch (e) {
    throw e instanceof ActionError ? e : unavailable(e);
  }
}

/** The linked page's name and picture. A page that says nothing leaves a plain link. */
async function linkCard(link: string): Promise<LinkCard | null> {
  try {
    const page = await readLinkPreview(link);
    if (!page) return null;
    // The share picture shows the thing itself (a design, a document); the icon only its site.
    const from = page.pictures.find((p) => p.kind === 'share') ?? page.pictures[0];
    const picture = from ? await storeLinkPicture(from.url).catch(() => null) : null;
    return { name: page.name, ...(picture ? { picture: picture.url } : {}) };
  } catch (e) {
    console.warn('[questions] link not read', (e as Error)?.message ?? '');
    return null;
  }
}

const bringHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  // Members agree to what will change, so it has to be said (§5: consent without understanding).
  if (!draftOf(params.question).text) {
    throw new ActionError('VALIDATION_FAILED', 'text: say what will change and why, in words anyone in the rikma understands', { field: 'text' });
  }
  const me = String(context.userId);
  return ask(params, context, strapi, { kind: 'member', key: me, name: '' }, me, async (run, draft) => {
    const [user, preview] = await Promise.all([
      run('rikmaApiUserName', { uid: me }).catch(() => null),
      draft.link ? linkCard(draft.link) : null
    ]);
    return { name: String(user?.data?.usersPermissionsUser?.data?.attributes?.username ?? ''), preview };
  });
};

const proposeHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const plugin = hostedPlugin(String(params.pluginKey));
  if (!plugin?.onDecision) throw new ActionError('NOT_FOUND', 'This tool brings no decisions');
  if (!isPluginOn(await readToolset(runAs(strapi, context.fetch), String(params.projectId)), plugin.key)) {
    throw new ActionError('TOOL_OFF', 'This tool is not on in the rikma. Propose adding it, or bringing it back.', {
      plugin: plugin.key,
      projectId: String(params.projectId)
    });
  }
  return ask(params, context, strapi, { kind: 'plugin', key: plugin.key, name: '' }, String(context.userId));
};

const askHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  if (!params.pluginKey) {
    return ask(params, context, strapi, { kind: 'site', key: 'site', name: String(params.askedBy ?? '').slice(0, 80) }, null);
  }
  const set = await readToolset(runAs(strapi, context.fetch), String(params.projectId), { fresh: true });
  const tool = customTool(set, `x/${params.pluginKey}`);
  if (!tool?.on || pageOrigin(tool.page) !== params.aud) throw new ActionError('UNAUTHORIZED', 'This tool is not on in the rikma');
  return ask(params, context, strapi, { kind: 'tool', key: tool.key, name: tool.name }, null);
};

const opened = (r: any) => r?.data?.created === true && r.data.decision?.status === 'open';

const BODY = {
  he: 'אפשר לאשר, להציע גרסה אחרת או לדבר על זה. אחרי שחבר אחד מאשר, שתיקה עד תום זמן התגובה של הרקמה נחשבת הסכמה.',
  en: 'Approve it, propose another version, or talk it over. Once one member has approved, silence until the rikma’s response time ends counts as consent.',
  ar: 'يمكنك الموافقة أو اقتراح نسخة أخرى أو مناقشة الأمر. بعد موافقة عضو واحد، يُعدّ الصمت حتى نهاية وقت الرد في الريكما موافقة.'
};

const notification = (config: Record<string, unknown>): NotificationConfig => ({
  when: (_p, r) => opened(r),
  recipients: { type: 'projectMembers', config: { projectIdParam: 'projectId', ...config } },
  templates: { title: { he: 'החלטה חדשה ברקמה', en: 'A new decision in the rikma', ar: 'قرار جديد في الريكما' }, body: BODY },
  templatesFor: (_p, r) => {
    const title = r?.data?.decision?.title;
    return title ? { title: { he: `החלטה חדשה: ${title}`, en: `A new decision: ${title}`, ar: `قرار جديد: ${title}` }, body: BODY } : undefined;
  },
  intent: 'consent',
  subject: (p, r) => (opened(r) ? noticeSubject('decision', r.data.decision.decisionId, p.projectId, 'hachla') : null),
  // The subject's own link takes its place.
  metadata: { type: 'base', url: '/lev' }
});

const authRules: ActionConfig['authRules'] = [
  { type: 'jwt', errorMessage: 'Must be authenticated' },
  { type: 'projectMember', config: { projectIdParam: 'projectId' }, errorMessage: 'Must be a member of the rikma' }
];

const question = {
  type: 'object' as const,
  required: true,
  description:
    "{ title, text?, link?, fields?: [{ key, label, type: text|longText|number|choice|choices|yesNo|date|url, options?, min?, max?, unit?, value?, today? }] } - with fields the members can agree on another version, not only yes or 'leave it'"
};

export const bringToConsentConfig: ActionConfig = {
  key: 'bringToConsent',
  description:
    "A member brings something to the rikma's consent, by choice, with their yes on it: question.title and question.text (what will change and why, required), an optional link, and fields for what exactly is agreed (a wording, a price, a date) so the others can propose another version. Decided at once in a one-member rikma; otherwise it matures on consent or restime silence. externalId is a new id the caller makes for this proposal: sending the same one again returns the decision that is already there.",
  graphqlOperation: bringHandler,
  paramSchema: {
    projectId: { type: 'string', required: true },
    externalId: { type: 'string', required: true },
    question
  },
  authRules,
  notification: notification({ excludeSender: true }),
  updateStrategy: { type: 'none' },
  realtime: {
    scopes: (p, r) => scopeList([scope('project', p.projectId), decisionScope('decision', r?.data?.decision?.decisionId)])
  }
};

export const proposeQuestionConfig: ActionConfig = {
  key: 'proposeQuestion',
  description:
    "Bring something of a store plugin to the rikma's decision, with the caller's yes on it: externalId = the plugin's own id of it, question = what is asked and its parameters. Decided at once in a one-member rikma; otherwise it matures on consent or restime silence, and the plugin's record follows what was decided. Asking the same externalId again returns the decision that is already there; again:true reopens it once decided.",
  graphqlOperation: proposeHandler,
  paramSchema: {
    projectId: { type: 'string', required: true },
    pluginKey: { type: 'string', required: true },
    externalId: { type: 'string', required: true },
    question,
    again: { type: 'boolean', required: false }
  },
  authRules,
  notification: notification({ excludeSender: true }),
  updateStrategy: { type: 'none' },
  realtime: {
    scopes: (p, r) => scopeList([scope('project', p.projectId), decisionScope('decision', r?.data?.decision?.decisionId)])
  }
};

export const askRikmaConfig: ActionConfig = {
  key: 'askRikma',
  description:
    "Server-only: a connected site or a tool in its frame puts a question to the rikma. Nobody's yes is on it; it waits for a first member before silence can complete it.",
  graphqlOperation: askHandler,
  access: ['serviceAdmin'],
  paramSchema: {
    projectId: { type: 'string', required: true },
    externalId: { type: 'string', required: true },
    question,
    again: { type: 'boolean', required: false },
    askedBy: { type: 'string', required: false, description: "The site's name (the API key's)" },
    pluginKey: { type: 'string', required: false, description: 'A tool of the rikma, by its frame token' },
    aud: { type: 'string', required: false, description: 'The page origin the token was made for' }
  },
  authRules,
  // The key's owner did not ask this themselves: they are told like everybody else.
  notification: notification({ notifyActorOffSite: true }),
  updateStrategy: { type: 'none' },
  realtime: {
    scopes: (p, r) => scopeList([scope('project', p.projectId), decisionScope('decision', r?.data?.decision?.decisionId)])
  }
};
