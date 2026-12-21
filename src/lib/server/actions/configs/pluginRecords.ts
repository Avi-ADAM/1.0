/**
 * Actions: listPluginRecords / putPluginRecord / deletePluginRecord — the
 * records a rikma's own tool keeps (docs/inprogress/PLAN_PLUGINS.md, plugin-record).
 *
 * Reached only from /api/v1/plugin-records, which has already checked the
 * plugin's frame token (who, which rikma, which tool, for which origin):
 * `access: ['serviceAdmin']` keeps them off /api/action. Here the member is
 * checked again (`projectMember`, so a member who left stops at once, token or
 * not) and the tool must still be on in the rikma, at the same page origin the
 * token was made for. 1lev1 never reads a record's body.
 */
import type { ActionConfig, ActionExecutionHandler } from '../types';
import { ActionError } from '../errors.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { runAs } from '$lib/server/haluka/splitSchedule';
import { readToolset } from '$lib/server/plugins/installs';
import { customTool } from '$lib/plugins/toolset';
import { pageOrigin } from '$lib/server/plugins/frameToken';
import {
  deleteRecord,
  listRecords,
  putRecord,
  recordBody,
  RecordLimitError,
  validKind,
  validRecordId,
  type Scope
} from '$lib/server/plugins/records';

const unavailable = (e: unknown) => {
  console.warn('[pluginRecords] backend refused — plugin-record not deployed?', (e as Error)?.message ?? '');
  return new ActionError('UNAVAILABLE', 'Plugin records are not available on this server yet');
};

/** The tool is on in this rikma, at the origin the token was made for. */
async function toolScope(params: Record<string, any>, run: ReturnType<typeof runAs>): Promise<Scope> {
  const projectId = String(params.projectId);
  const pluginKey = String(params.pluginKey);
  if (!validKind(params.kind)) throw new ActionError('VALIDATION_FAILED', 'kind: 1-32 lowercase letters, digits, _ or -');
  const set = await readToolset(run, projectId, { fresh: true });
  const tool = customTool(set, `x/${pluginKey}`);
  if (!tool || !tool.on || pageOrigin(tool.page) !== params.aud) {
    throw new ActionError('UNAUTHORIZED', 'This tool is not on in the rikma');
  }
  return { projectId, pluginKey, kind: params.kind };
}

const listHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const run = runAs(strapi, context.fetch);
  const s = await toolScope(params, run);
  try {
    const page = await listRecords(run, s, Number(params.start) || 0);
    return { success: true, data: page, updateStrategy: { type: 'none' as const } };
  } catch (e) {
    throw unavailable(e);
  }
};

const putHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const run = runAs(strapi, context.fetch);
  const s = await toolScope(params, run);
  if (!validRecordId(params.recordId)) throw new ActionError('VALIDATION_FAILED', 'id: 1-120 letters, digits or _.:@~-');
  const data = recordBody(params.data);
  if (!data) throw new ActionError('VALIDATION_FAILED', 'data: a JSON object of at most 16 KB');
  try {
    const out = await putRecord(run, s, params.recordId, data, String(context.userId));
    return { success: true, data: out, updateStrategy: { type: 'none' as const } };
  } catch (e) {
    if (e instanceof RecordLimitError) throw new ActionError('VALIDATION_FAILED', e.message);
    throw unavailable(e);
  }
};

const deleteHandler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const run = runAs(strapi, context.fetch);
  const s = await toolScope(params, run);
  if (!validRecordId(params.recordId)) throw new ActionError('VALIDATION_FAILED', 'id: 1-120 letters, digits or _.:@~-');
  try {
    const deleted = await deleteRecord(run, s, params.recordId);
    return { success: true, data: { deleted }, updateStrategy: { type: 'none' as const } };
  } catch (e) {
    throw unavailable(e);
  }
};

const common = {
  access: ['serviceAdmin' as const],
  authRules: [
    { type: 'jwt' as const, errorMessage: 'Must be authenticated' },
    { type: 'projectMember' as const, config: { projectIdParam: 'projectId' }, errorMessage: 'Must be a member of the rikma' }
  ],
  updateStrategy: { type: 'none' as const }
};

const scopeParams = {
  projectId: { type: 'string' as const, required: true },
  pluginKey: { type: 'string' as const, required: true },
  aud: { type: 'string' as const, required: true },
  kind: { type: 'string' as const, required: true }
};

// Only the member's own screens: a plugin's records are not the moach's news.
const realtime = { scopes: (p: Record<string, any>) => scopeList([scope('project', p.projectId)]), audience: 'self' as const };

export const listPluginRecordsConfig: ActionConfig = {
  key: 'listPluginRecords',
  description: "Read one kind of a rikma's own tool's records, 500 at a time (start = offset). Server-only: /api/v1/plugin-records.",
  graphqlOperation: listHandler,
  paramSchema: { ...scopeParams, start: { type: 'number', required: false } },
  ...common
};

export const putPluginRecordConfig: ActionConfig = {
  key: 'putPluginRecord',
  description: "Create or replace one record of a rikma's own tool (JSON object, at most 16 KB). Server-only: /api/v1/plugin-records.",
  graphqlOperation: putHandler,
  paramSchema: { ...scopeParams, recordId: { type: 'string', required: true }, data: { type: 'object', required: true } },
  ...common,
  realtime
};

export const deletePluginRecordConfig: ActionConfig = {
  key: 'deletePluginRecord',
  description: "Delete one record of a rikma's own tool. Server-only: /api/v1/plugin-records.",
  graphqlOperation: deleteHandler,
  paramSchema: { ...scopeParams, recordId: { type: 'string', required: true } },
  ...common,
  realtime
};
