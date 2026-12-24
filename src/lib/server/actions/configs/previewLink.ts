/**
 * Action: previewLink — the name and the pictures a site gives itself, for a
 * member adding a link to the rikma. Reads the site; stores nothing.
 */
import type { ActionConfig, ActionExecutionHandler } from '../types';
import { readLinkPreview } from '$lib/server/links/linkPreview';

const handler: ActionExecutionHandler = async (params) => {
  const preview = await readLinkPreview(String(params.url));
  if (!preview) throw new Error('The link must be a full http(s) address');
  return { data: preview, updateStrategy: { type: 'none' } };
};

export const previewLinkConfig: ActionConfig = {
  key: 'previewLink',
  description: 'Read-only: the name, icon and share picture (og:image) a public web page gives itself.',
  graphqlOperation: handler,
  paramSchema: {
    projectId: { type: 'string', required: true },
    url: { type: 'string', required: true }
  },
  authRules: [
    { type: 'jwt', errorMessage: 'Must be authenticated' },
    {
      type: 'projectMember',
      config: { projectIdParam: 'projectId' },
      errorMessage: 'Must be a member of the rikma'
    }
  ],
  access: ['user', 'serviceAdmin'],
  updateStrategy: { type: 'none' }
};
