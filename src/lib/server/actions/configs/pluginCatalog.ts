/**
 * Action: registerCatalogPlugin — offer a plugin to the shared catalog
 * (docs/inprogress/PLAN_PLUGINS.md, "The catalog").
 *
 * Anyone signed in may register a plugin, once, by its page. The row is kept as
 * `pending` (it holds the key for its registrant) and a `plugin` Decision opens
 * in the catalog rikma with one `list` step: the members approve it, counter it,
 * or let silence approve it when the rikma's restime runs out. Only then does
 * the plugin show in every rikma's tools screen. A registrant who is a member
 * of the catalog rikma signs their own proposal; anyone else's waits for the
 * members alone.
 *
 * The same call by the same registrant on a listed plugin proposes new terms for
 * it (its page, its words); the listed terms stay until the rikma agrees.
 */
import { noticeSubject } from '$lib/notices/links';
import type { ActionConfig, ActionExecutionHandler } from '../types';
import { ActionError } from '../errors.js';
import { calcDeadlineMs } from './actionUtils.js';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';
import { runAs } from '$lib/server/haluka/splitSchedule';
import { catalogKey, MAX_PENDING_PER_USER, normalizeCatalogEntry, sameEntry } from '$lib/plugins/catalog';
import { normalizeChanges } from '$lib/plugins/toolset';
import { applyChanges } from '$lib/server/plugins/installs';
import { clearCatalogCache, isCatalogRikma } from '$lib/server/plugins/catalog';

const unavailable = (e: unknown) => {
  console.warn('[registerCatalogPlugin] backend refused — plugin catalog not deployed?', (e as Error)?.message ?? '');
  return new ActionError('UNAVAILABLE', 'The plugin catalog is not available on this server yet');
};

const handler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const projectId = String(params.projectId);
  const userId = String(context.userId);
  const run = runAs(strapi, context.fetch);
  const now = new Date();

  if (!isCatalogRikma(projectId)) throw new ActionError('VALIDATION_FAILED', 'Plugins are registered with the catalog rikma');
  const key = catalogKey(params.slug);
  if (!key) throw new ActionError('VALIDATION_FAILED', 'slug: 3-30 lowercase letters, digits or -', { field: 'slug' });
  const entry = normalizeCatalogEntry({ ...params, key });
  if (!entry) throw new ActionError('VALIDATION_FAILED', 'A name and an https page outside 1lev1 are needed', { field: 'page' });

  let mine: any[], found: any, rikma: any;
  try {
    const [m, f, r] = await Promise.all([
      run('pluginCatalogOfUser', { uid: userId }),
      run('pluginCatalogFind', { key }),
      run('pluginRikmaRead', { pid: projectId })
    ]);
    mine = m?.data?.plugins?.data;
    found = f?.data?.plugins?.data;
    rikma = r?.data?.project?.data?.attributes;
    if (!Array.isArray(mine) || !Array.isArray(found)) throw new Error('plugin catalog unreadable');
  } catch (e) {
    throw unavailable(e);
  }
  if (!rikma) throw new ActionError('NOT_FOUND', 'The catalog rikma was not found');

  const row = found[0] ?? null;
  const a = row?.attributes ?? {};
  if (row && String(a.registeredBy?.data?.id ?? '') !== userId) {
    throw new ActionError('CONFLICT', 'This short name is taken by another plugin', { field: 'slug', reason: 'taken' });
  }
  if (row && a.state !== 'pending') {
    const listed = normalizeCatalogEntry({ ...a, key });
    if (listed && sameEntry(listed, entry)) {
      return { success: true, data: { key, unchanged: true }, updateStrategy: { type: 'none' as const } };
    }
  }
  const waiting = mine.filter((r: any) => r?.attributes?.state === 'pending' && r?.attributes?.key !== key).length;
  if (waiting >= MAX_PENDING_PER_USER) {
    throw new ActionError('VALIDATION_FAILED', `Up to ${MAX_PENDING_PER_USER} plugins may wait for the catalog rikma at once`, {
      reason: 'tooMany'
    });
  }

  // The same plugin twice on the table would leave the last answer to win.
  const standing = (rikma.decisions?.data ?? []).find((d: any) =>
    (normalizeChanges(d?.attributes?.pluginChange) ?? []).some((c) => c.key === key)
  );
  if (standing) {
    throw new ActionError('CONFLICT', 'A proposal about this plugin is already open in the catalog rikma', {
      reason: 'onTable',
      decisionId: String(standing.id)
    });
  }

  // The row holds the key for its registrant. A listed row keeps its terms
  // until the rikma agrees to the new ones.
  const { kind: _kind, ...fields } = entry;
  let rowId = row ? String(row.id) : null;
  try {
    if (!row) {
      const res = await run('pluginCatalogCreate', {
        data: { ...fields, state: 'pending', registeredBy: userId, stateChangedAt: now.toISOString() }
      });
      rowId = res?.data?.createPlugin?.data?.id ? String(res.data.createPlugin.data.id) : null;
      if (!rowId) throw new Error('plugin row not created');
    } else if (a.state === 'pending') {
      await run('pluginCatalogUpdate', { id: rowId, data: fields });
    }
  } catch (e) {
    throw unavailable(e);
  } finally {
    clearCatalogCache();
  }

  const change = [{ op: 'list' as const, key, entry }];
  const members: string[] = (rikma.user_1s?.data ?? []).map((u: any) => String(u.id));
  const member = members.includes(userId);
  if (member && members.length <= 1) {
    await applyChanges(run, projectId, change, { userId }, now);
    return { success: true, data: { key, applied: true }, updateStrategy: { type: 'none' as const } };
  }

  let decisionId: string | undefined;
  try {
    const res = await run('pluginDecisionCreate', {
      projectIds: [projectId],
      publishedAt: now.toISOString(),
      change,
      vots: member
        ? [{ what: true, users_permissions_user: userId, ide: parseInt(userId, 10), zman: now.toISOString(), order: 0 }]
        : []
    });
    decisionId = res?.data?.createDecision?.data?.id;
  } catch (e) {
    throw unavailable(e);
  }
  if (!decisionId) throw new ActionError('ACTION_FAILED', 'Could not open the proposal');
  const deadline = new Date(now.getTime() + calcDeadlineMs(String(rikma.restime ?? 'feh')));
  await run('32createTimeGrama', { whatami: 'decision', decision: String(decisionId), date: deadline.toISOString() });
  await run('pluginCatalogUpdate', { id: rowId, data: { decision: String(decisionId) } }).catch((e: unknown) =>
    console.warn('[registerCatalogPlugin] decision not linked to the row:', (e as Error)?.message)
  );

  return {
    success: true,
    data: { key, applied: false, decisionId: String(decisionId), deadline: deadline.toISOString() },
    updateStrategy: { type: 'none' as const }
  };
};

export const registerCatalogPluginConfig: ActionConfig = {
  key: 'registerCatalogPlugin',
  description:
    "Offer a plugin to the shared catalog: projectId = the catalog rikma, slug (3-30 lowercase letters, digits or -; the key becomes p-<slug>), name, description, page (https outside 1lev1), icon and source (https, optional), door. Keeps the row as pending and opens a 'plugin' Decision with a 'list' step in the catalog rikma; it is listed when that matures (consent or restime silence). The registrant of a listed plugin can propose new terms the same way.",
  graphqlOperation: handler,
  paramSchema: {
    projectId: { type: 'string', required: true },
    slug: { type: 'string', required: true },
    name: { type: 'string', required: true },
    description: { type: 'string', required: false },
    page: { type: 'string', required: true },
    icon: { type: 'string', required: false },
    source: { type: 'string', required: false },
    door: { type: 'string', required: false }
  },
  authRules: [{ type: 'jwt', errorMessage: 'Must be authenticated' }],
  notification: {
    when: (_p, r) => !!r?.data?.decisionId,
    recipients: { type: 'projectMembers', config: { projectIdParam: 'projectId', excludeSender: true } },
    templates: {
      title: { he: 'תוסף חדש מבקש להיכנס לקטלוג', en: 'A new plugin asks to join the catalog', ar: 'إضافة جديدة تطلب الانضمام إلى الكتالوج' },
      body: {
        he: 'מישהו רשם תוסף לקטלוג התוספים של 1lev1. אחרי שהרקמה תסכים, כל רקמה תוכל להוסיף אותו מהכלים שלה. אפשר לאשר, להציע גרסה אחרת או לדבר על זה. בלי תגובה ההצעה תאושר בתום זמן התגובה של הרקמה.',
        en: "Someone registered a plugin for the 1lev1 plugin catalog. Once the rikma agrees, any rikma can add it from its tools. Approve it, propose another version, or talk it over. Without an answer it is approved when the rikma's response time ends.",
        ar: 'سجّل أحدهم إضافة في كتالوج إضافات 1lev1. بعد موافقة الريكما ستتمكن أي ريكما من إضافتها من أدواتها. يمكنك الموافقة أو اقتراح نسخة أخرى أو مناقشة الأمر. بدون رد ستُعتمد عند انتهاء وقت الرد في الريكما.'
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
