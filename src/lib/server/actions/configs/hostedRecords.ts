/**
 * Actions: saveHostedRecords / deleteHostedRecord — what a hosted plugin keeps
 * in a rikma (docs/HOWTO_ADD_PLUGIN.md). One pair for every hosted plugin: the
 * plugin's own gate ($lib/plugins/hosted) says what a record may hold.
 *
 * Any member of the rikma, at once and with no vote, the way members share a
 * document. Only while the plugin is on there; reading what it kept stays open
 * after it is put away.
 *
 * refreshPromoYoutube is the promo tracker's own: public numbers from YouTube.
 */
import type { ActionConfig, ActionExecutionHandler } from '../types';
import { ActionError } from '../errors.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { runAs } from '$lib/server/haluka/splitSchedule';
import { readToolset } from '$lib/server/plugins/installs';
import { deleteHosted, NotARecordError, readHosted, saveHosted } from '$lib/server/plugins/hosted';
import { RecordLimitError } from '$lib/server/plugins/records';
import { fetchYoutube, youtubeKey } from '$lib/server/plugins/youtube';
import { isPluginOn } from '$lib/plugins/toolset';
import { hostedPlugin } from '$lib/plugins/hosted';
import { hostedId } from '$lib/plugins/hosted/scope';
import { MAX_SAVE, type HostedPlugin } from '$lib/plugins/hosted/types';
import { PROMO_KEY, promoData, promoPlugin } from '$lib/plugins/hosted/promo/plugin';
import { planStats, type StatsReport } from '$lib/plugins/hosted/promo/plan';
import { today } from '$lib/plugins/hosted/promo/model';

type RunFn = ReturnType<typeof runAs>;

function fail(e: unknown): ActionError {
  if (e instanceof ActionError) return e;
  if (e instanceof NotARecordError || e instanceof RecordLimitError) return new ActionError('VALIDATION_FAILED', e.message);
  console.warn('[hostedRecords] backend refused — plugin-record not deployed?', (e as Error)?.message ?? '');
  return new ActionError('UNAVAILABLE', 'This tool cannot be saved to right now');
}

async function pluginHere(params: Record<string, any>, run: RunFn): Promise<HostedPlugin> {
  const plugin = hostedPlugin(String(params.pluginKey));
  if (!plugin) throw new ActionError('NOT_FOUND', 'No such tool');
  if (!isPluginOn(await readToolset(run, String(params.projectId)), plugin.key)) {
    throw new ActionError('TOOL_OFF', 'This tool is not on in the rikma. Propose adding it, or bringing it back.', {
      plugin: plugin.key,
      projectId: String(params.projectId)
    });
  }
  return plugin;
}

const saveHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const run = runAs(strapi, context.fetch);
  const plugin = await pluginHere(params, run);
  const records = params.records as { kind: string; data: unknown }[];
  if (!records.length || records.length > MAX_SAVE) throw new ActionError('VALIDATION_FAILED', `records: 1 to ${MAX_SAVE} at a time`);
  try {
    const data = await saveHosted(run, String(params.projectId), plugin, records, String(context.userId));
    return { success: true, data, updateStrategy: { type: 'none' as const } };
  } catch (e) {
    throw fail(e);
  }
};

const deleteHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const run = runAs(strapi, context.fetch);
  const plugin = await pluginHere(params, run);
  if (!Object.hasOwn(plugin.kinds, params.kind)) throw new ActionError('VALIDATION_FAILED', 'Not a kind this tool keeps');
  try {
    const deleted = await deleteHosted(run, String(params.projectId), plugin, { kind: params.kind, id: String(params.recordId) });
    return { success: true, data: { deleted }, updateStrategy: { type: 'none' as const } };
  } catch (e) {
    throw fail(e);
  }
};

const youtubeHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const key = youtubeKey();
  if (!key) throw new ActionError('UNAVAILABLE', 'YouTube numbers are not connected on this server');
  const run = runAs(strapi, context.fetch);
  const projectId = String(params.projectId);
  try {
    const have = promoData(await readHosted(run, projectId, promoPlugin));
    const pubs = have.pubs.filter((p) => p.platform.startsWith('youtube') && p.externalId);
    // The plain fetch: this request leaves the site, so none of the caller's session goes with it.
    const stats = await fetchYoutube(pubs.map((p) => p.externalId!), key);
    const reports: StatsReport[] = [];
    const dated: { kind: string; data: unknown }[] = [];
    for (const p of pubs) {
      const s = stats.get(p.externalId!);
      if (!s) continue;
      reports.push({ publicationId: p.id, views: s.views, likes: s.likes, comments: s.comments });
      if (!p.publishedOn && s.publishedOn) dated.push({ kind: 'pub', data: { ...p, publishedOn: s.publishedOn } });
    }
    const { snaps } = planStats(reports, have, 'api', today());
    const records = [...dated, ...snaps.map((data) => ({ kind: 'snap', data }))];
    if (records.length) await saveHosted(run, projectId, promoPlugin, records, String(context.userId));
    return {
      success: true,
      data: { measured: snaps.length, missing: pubs.filter((p) => !stats.has(p.externalId!)).map((p) => p.id) },
      updateStrategy: { type: 'none' as const }
    };
  } catch (e) {
    if (/^YouTube answered/.test((e as Error)?.message ?? '')) {
      console.warn('[refreshPromoYoutube]', (e as Error).message);
      throw new ActionError('UNAVAILABLE', 'YouTube did not answer. Try again later.');
    }
    throw fail(e);
  }
};

const common = {
  authRules: [
    { type: 'jwt' as const, errorMessage: 'Must be authenticated' },
    { type: 'projectMember' as const, config: { projectIdParam: 'projectId' }, errorMessage: 'Must be a member of the rikma' }
  ],
  updateStrategy: { type: 'none' as const }
};

/** The members who have the plugin's screen open re-read it; nothing else in the rikma does. */
const realtime = (keyOf: (p: Record<string, any>) => string) => ({
  scopes: (p: Record<string, any>) => scopeList([scope('project', p.projectId), scope('plugin', hostedId(p.projectId, keyOf(p)))])
});

export const saveHostedRecordsConfig: ActionConfig = {
  key: 'saveHostedRecords',
  description:
    'Create or replace up to 200 records of a hosted plugin in a rikma: records = [{ kind, data: { id, … } }]. The plugin checks each one; nothing is saved when one is not valid.',
  graphqlOperation: saveHandler,
  paramSchema: {
    projectId: { type: 'string', required: true },
    pluginKey: { type: 'string', required: true },
    records: { type: 'array', required: true }
  },
  ...common,
  realtime: realtime((p) => String(p.pluginKey))
};

export const deleteHostedRecordConfig: ActionConfig = {
  key: 'deleteHostedRecord',
  description: 'Delete one record of a hosted plugin in a rikma, with what goes away with it (an item takes its publications and their numbers).',
  graphqlOperation: deleteHandler,
  paramSchema: {
    projectId: { type: 'string', required: true },
    pluginKey: { type: 'string', required: true },
    kind: { type: 'string', required: true },
    recordId: { type: 'string', required: true }
  },
  ...common,
  realtime: realtime((p) => String(p.pluginKey))
};

export const refreshPromoYoutubeConfig: ActionConfig = {
  key: 'refreshPromoYoutube',
  description: "Read the public views, likes and comments of the YouTube videos in a rikma's promo tracker and save them as today's measurement.",
  graphqlOperation: youtubeHandler,
  paramSchema: { projectId: { type: 'string', required: true } },
  ...common,
  realtime: realtime(() => PROMO_KEY)
};
