import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { STRAPI_GRAPHQL } from '$lib/server/strapiUrl.js';
import { localizeVocabRows } from '$lib/server/translation/vocabMap.js';

const CATALOG: Record<string, string> = {
  mashaabims: 'name',
  skills:     'skillName',
  workWays:   'workWayName',
  vallues:    'valueName',
  tafkidims:  'roleDescription'
};

const handler: ActionExecutionHandler = async (params, context) => {
  const { linkp, lang } = params;
  const field = CATALOG[linkp as string];
  if (!field) throw new Error(`Invalid catalog type: ${linkp}`);

  const jwt = context.jwt  as string;
  const f   = context.fetch as typeof fetch;

  // A resource template also completes the form it is picked in
  // ($lib/resources/personalResource), so its row carries what it can fill.
  const extra = linkp === 'mashaabims' ? 'descrip kindOf price linkto' : '';
  const said = linkp === 'mashaabims' ? `locale ${field} descrip` : field;
  const more = lang !== 'en' ? `localizations { data { attributes { ${said} } } }` : '';

  const res = await f(STRAPI_GRAPHQL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt}` },
    body: JSON.stringify({
      // Explicit limit: without one Strapi applies its default page size, so
      // the picker this feeds silently showed only the first slice of the
      // catalog — and a member whose resource sat past the cut-off would
      // "create" a duplicate template for something that already existed.
      // 500 matches qid 204getAllMashaabims, which reads the same collection.
      query: `query { ${linkp}(pagination: { limit: 500 }) { data { id attributes { ${field} ${extra} ${more} } } } }`
    })
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
  const rows = json.data[linkp as string].data;
  // Skills, roles, work-ways and values read in the member's language, like
  // everywhere else; the resource templates are not part of that catalog.
  return linkp === 'mashaabims' ? rows : localizeVocabRows(rows, field, lang, f);
};

export const loadCatalogConfig: ActionConfig = {
  key: 'loadCatalog',
  description: 'Load a whitelisted catalog collection (mashaabims, skills, work_ways, vallues, tafkidims)',
  graphqlOperation: handler,
  paramSchema: {
    linkp: { type: 'string', required: true,  description: 'Collection name (whitelisted)' },
    lang:  { type: 'string', required: false, description: 'Language the names are returned in' }
  },
  authRules: [{ type: 'jwt', errorMessage: 'You must be logged in to load catalog data' }],
  updateStrategy: { type: 'none' }
};
