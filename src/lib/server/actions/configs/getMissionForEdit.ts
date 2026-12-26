/**
 * Action: getMissionForEdit
 *
 * Read-only action. Fetches an existing Mission entity's editable fields
 * for the mission creation form (when id !== 0).
 *
 * Returns skill names, role names, workway names already resolved to the
 * requested language (as typed when there is no translation).
 */

import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { localizeVocabRows } from '$lib/server/translation/vocabMap.js';

const handler: ActionExecutionHandler = async (params, context, { strapi }) => {
  const { missionId, lang = 'en' } = params;

  const res = await strapi.execute(
    '162getMissionForEdit',
    { id: missionId },
    context.jwt,
    context.fetch,
  );

  const data = res?.data?.mission?.data;
  if (!data) throw new Error(`Mission ${missionId} not found`);

  const attrs = data.attributes;

  /** The names as the reader sees them everywhere else. */
  const namesOf = async (rows: unknown[] | undefined, field: string): Promise<string[]> =>
    (await localizeVocabRows(rows as any[], field, lang, context.fetch as typeof fetch)).map((r) => r.attributes[field]);

  const [skillNames, roleNames, workwayNames] = await Promise.all([
    namesOf(attrs.skills?.data, 'skillName'),
    namesOf(attrs.tafkidims?.data, 'roleDescription'),
    namesOf(attrs.work_ways?.data, 'workWayName'),
  ]);

  return {
    data: {
      missionId: data.id,
      missionName: attrs.missionName ?? '',
      descrip: attrs.descrip ?? '',
      skillNames,
      roleNames,
      workwayNames,
    },
    updateStrategy: { type: 'none' },
  };
};

export const getMissionForEditConfig: ActionConfig = {
  key: 'getMissionForEdit',
  description:
    'Read mission entity fields for the edit form: name, description, skills, roles, workways (already resolved to requested language).',
  graphqlOperation: handler,

  paramSchema: {
    missionId: { type: 'string', required: true, description: 'Mission entity ID' },
    lang:      { type: 'string', required: false, description: 'Language the names are returned in' },
  },

  authRules: [{ type: 'jwt' }],

  updateStrategy: { type: 'none' },
};
