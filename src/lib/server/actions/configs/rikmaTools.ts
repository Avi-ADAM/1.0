/**
 * Action: proposeRikmaTools — choose the rikma's tools
 * (docs/inprogress/PLAN_PLUGINS.md): put one away, bring one back, or add a
 * tool of the rikma's own. Several steps make one proposal, answered as one.
 *
 * A `plugin` Decision like any other: the proposer's yes, the rikma's restime,
 * silence is consent, and whoever wants something else counters through
 * `counterDecision`. A rikma of one changes its tools directly.
 */
import { noticeSubject } from '$lib/notices/links';
import type { ActionConfig, ActionExecutionHandler } from '../types';
import { ActionError } from '../errors.js';
import { calcDeadlineMs } from './actionUtils.js';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';
import { runAs } from '$lib/server/haluka/splitSchedule';
import { applyChanges, readInstalls } from '$lib/server/plugins/installs';
import { effectiveChanges, normalizeChanges, resolveToolset, tooManyCustom, touchesCatalog } from '$lib/plugins/toolset';
import { CATALOG_KEY } from '$lib/plugins/catalog';
import { isCatalogRikma, readCatalogRows } from '$lib/server/plugins/catalog';

const unavailable = (e: unknown) => {
  console.warn('[rikmaTools] backend refused — 1.0b not deployed?', (e as Error)?.message ?? '');
  return new ActionError('UNAVAILABLE', 'Choosing tools is not available on this server yet');
};

const handler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const projectId = String(params.projectId);
  const userId = String(context.userId);
  const run = runAs(strapi, context.fetch);
  const now = new Date();

  const asked = normalizeChanges(params.changes);
  if (!asked || asked.length === 0) throw new ActionError('VALIDATION_FAILED', 'Not a valid change to the tools');
  // Listing, suspending and restoring a catalog plugin are the catalog rikma's alone.
  if (touchesCatalog(asked) && !isCatalogRikma(projectId)) {
    throw new ActionError('FORBIDDEN', 'Only the catalog rikma changes the plugin catalog');
  }

  let set, rikma;
  try {
    const [installs, res, catalog] = await Promise.all([
      readInstalls(run, projectId),
      run('pluginRikmaRead', { pid: projectId }),
      asked.some((c) => CATALOG_KEY.test(c.key)) ? readCatalogRows(run) : Promise.resolve([])
    ]);
    set = resolveToolset(installs, catalog);
    rikma = res?.data?.project?.data?.attributes;
  } catch (e) {
    throw unavailable(e);
  }
  if (!rikma) throw new ActionError('NOT_FOUND', 'Rikma not found');

  const changes = effectiveChanges(set, asked);
  if (changes.length === 0) {
    return { success: true, data: { applied: false, unchanged: true }, updateStrategy: { type: 'none' as const } };
  }
  if (tooManyCustom(set, changes)) {
    throw new ActionError('VALIDATION_FAILED', 'The rikma already has as many tools of its own as it may');
  }

  // The same tool twice on the table would leave the last answer to win:
  // whoever wants it otherwise counters the proposal that is already there.
  const keys = new Set(changes.map((c) => c.key));
  const standing = (rikma.decisions?.data ?? []).find((d: any) =>
    (normalizeChanges(d?.attributes?.pluginChange) ?? []).some((c) => keys.has(c.key))
  );
  if (standing) {
    throw new ActionError('CONFLICT', 'A proposal about this tool is already open — answer it instead', {
      decisionId: String(standing.id)
    });
  }

  const members: unknown[] = rikma.user_1s?.data ?? [];
  if (members.length <= 1) {
    await applyChanges(run, projectId, changes, { userId }, now);
    return { success: true, data: { applied: true, changes }, updateStrategy: { type: 'none' as const } };
  }

  let decisionId: string | undefined;
  try {
    const res = await run('pluginDecisionCreate', {
      projectIds: [projectId],
      publishedAt: now.toISOString(),
      change: changes,
      vots: [{ what: true, users_permissions_user: userId, ide: parseInt(userId, 10), zman: now.toISOString(), order: 0 }]
    });
    decisionId = res?.data?.createDecision?.data?.id;
  } catch (e) {
    throw unavailable(e);
  }
  if (!decisionId) throw new ActionError('ACTION_FAILED', 'Could not open the proposal');
  const deadline = new Date(now.getTime() + calcDeadlineMs(String(rikma.restime ?? 'feh')));
  await run('32createTimeGrama', { whatami: 'decision', decision: String(decisionId), date: deadline.toISOString() });

  return {
    success: true,
    data: { applied: false, decisionId: String(decisionId), changes, deadline: deadline.toISOString() },
    updateStrategy: { type: 'none' as const }
  };
};

export const proposeRikmaToolsConfig: ActionConfig = {
  key: 'proposeRikmaTools',
  description:
    "Propose which tools the rikma has: changes = [{ op:'off'|'on', key }] to put a built-in, custom or catalog (p-…) tool away or bring/add it, and { op:'add', key, manifest:{ name, description, page, door } } for a tool of its own (an https page shown inside the rikma). In the catalog rikma only: { op:'list', key, entry } to list a plugin in the shared catalog, { op:'suspend'|'restore', key } to turn one off in every rikma or back on. Applied directly in a one-member rikma; otherwise opens a 'plugin' Decision that matures on consent or restime silence.",
  graphqlOperation: handler,
  paramSchema: {
    projectId: { type: 'string', required: true },
    changes: { type: 'array', required: true }
  },
  authRules: [
    { type: 'jwt', errorMessage: 'Must be authenticated' },
    { type: 'projectMember', config: { projectIdParam: 'projectId' }, errorMessage: 'Must be a member of the rikma' }
  ],
  notification: {
    when: (_p, r) => !!r?.data?.decisionId,
    recipients: { type: 'projectMembers', config: { projectIdParam: 'projectId', excludeSender: true } },
    templates: {
      title: { he: 'הצעה לשינוי בכלים של הרקמה', en: "A change to the rikma's tools", ar: 'اقتراح لتغيير أدوات الريكما' },
      body: {
        he: 'חבר ברקמה הציע להוסיף כלי או להניח אחד בצד. אפשר לאשר, להציע גרסה אחרת או לדבר על זה. בלי תגובה ההצעה תאושר בתום זמן התגובה של הרקמה.',
        en: 'A member proposed adding a tool or putting one away. Approve it, propose another version, or talk it over. Without an answer it is approved when the rikma’s response time ends.',
        ar: 'اقترح عضو في الريكما إضافة أداة أو وضع إحداها جانبًا. يمكنك الموافقة أو اقتراح نسخة أخرى أو مناقشة الأمر. بدون رد ستُعتمد عند انتهاء وقت الرد في الريكما.'
      }
    },
    intent: 'consent',
    subject: (p, r) => (r?.data?.decisionId ? noticeSubject('decision', r.data.decisionId, p.projectId, 'hachla') : null),
    metadata: { type: 'base', url: '/moach/{{projectId}}/tools' }
  },
  updateStrategy: { type: 'none' },
  realtime: {
    scopes: (p, r) => scopeList([scope('project', p.projectId), decisionScope('decision', r?.data?.decisionId)])
  }
};
