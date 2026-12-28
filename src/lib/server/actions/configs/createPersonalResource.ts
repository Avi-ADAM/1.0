/**
 * Create a resource of the caller's own (`Sp`), in one step: tie it to the shared
 * catalog, save it, and, when it is offered to customers too, put it on sale.
 *
 * The three used to be separate calls the profile form made one after the other, so a
 * failure in the middle left a template with no resource, and the page was refreshed
 * between the calls (see `docs/done/PLAN_USER_OFFERINGS.md` §4.1.1).
 */
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { ActionError } from '../errors.js';
import { actionTranslator } from '../actionErrors.js';
import { STRAPI_GRAPHQL } from '$lib/server/strapiUrl.js';
import { warmVocab } from '$lib/server/translation/vocabImport.js';
import { findVocabByName } from '$lib/server/translation/vocabMap.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { OFFER_SCOPES, RESOURCE_KINDS } from '$lib/resources/personalResource';
import { pictureIds } from '$lib/resources/pictures';

async function gql(f: typeof fetch, jwt: string, query: string, variables: Record<string, unknown>) {
  const res = await f(STRAPI_GRAPHQL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt}` },
    body: JSON.stringify({ query, variables })
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
  return json.data;
}

/**
 * The catalog row the resource hangs off. The person never deals with it, but the
 * matching engine finds a resource only through it. A new row carries the name and the
 * kind of price alone: the catalog is everybody's, and this person's description,
 * price and link are theirs.
 */
async function catalogRow(
  f: typeof fetch,
  jwt: string,
  given: string | null,
  name: string,
  kindOf: string,
  now: string
): Promise<string> {
  if (given) return given;
  const found = await gql(
    f,
    jwt,
    `query PersonalResourceFindTemplate($name: String!) {
      mashaabims(filters: { name: { eqi: $name } }, pagination: { limit: 1 }) { data { id } }
    }`,
    { name }
  );
  const known = found?.mashaabims?.data?.[0]?.id;
  if (known) return String(known);
  // The same thing typed in another language.
  const translated = await findVocabByName('name', name, f);
  if (translated) return translated.id;

  const made = await gql(
    f,
    jwt,
    `mutation PersonalResourceCreateTemplate($data: MashaabimInput!) {
      createMashaabim(data: $data) { data { id } }
    }`,
    { data: { name, kindOf, descrip: '', price: 0, linkto: '', publishedAt: now } }
  );
  const id = made?.createMashaabim?.data?.id;
  if (!id) throw new Error('Failed to create the resource template');
  void warmVocab([name], f);
  return String(id);
}

const handler: ActionExecutionHandler = async (params, context) => {
  const t = actionTranslator(context.lang);
  const jwt = context.jwt as string;
  const f = context.fetch as typeof fetch;
  const now = new Date().toISOString();

  const name = String(params.name ?? '').trim();
  const price = Math.max(0, Number(params.price) || 0);
  const kindOf = String(params.kindOf || 'total');
  const offerScope = String(params.offerScope || 'rikma');
  const goesOnSale = offerScope !== 'rikma';

  // Checked before anything is written.
  if (!name) throw new ActionError('VALIDATION_FAILED', t('server.error.nameRequired'));
  if (goesOnSale && price <= 0) {
    throw new ActionError('VALIDATION_FAILED', t('server.error.resourcePriceRequired'));
  }

  const given = params.mashaabimId ? String(params.mashaabimId) : null;
  const mashaabim = await catalogRow(f, jwt, given, name, kindOf, now);

  const data: Record<string, unknown> = {
    name,
    descrip: String(params.descrip ?? '').trim(),
    kindOf,
    unit: Math.max(1, Number(params.quantity) || 1),
    price,
    myp: Math.max(0, Number(params.myp ?? price) || 0),
    spnot: String(params.spnot ?? '').trim(),
    linkto: String(params.linkto ?? '').trim(),
    mashaabim,
    users_permissions_user: String(context.userId),
    publishedAt: now
  };
  if (params.startDate) data.sdate = params.startDate;
  if (params.endDate) data.fdate = params.endDate;
  const pics = pictureIds(params.picIds);
  if (pics.length) data.pics = pics;

  const made = await gql(
    f,
    jwt,
    `mutation PersonalResourceCreate($data: SpInput!) {
      createSp(data: $data) { data { id attributes { name } } }
    }`,
    { data }
  );
  const spId = made?.createSp?.data?.id;
  if (!spId) throw new Error('Failed to create the resource');

  // The resource is saved by now. If putting it on sale fails (a name the public
  // screen refuses, say), that is said beside the resource, not instead of it: an
  // error here would have the person create it a second time.
  let matanotId: string | null = null;
  let saleError: string | null = null;
  if (goesOnSale) {
    const { actionService } = await import('../index.js');
    const sale = await actionService.executeAction(
      'publishUserResourceAsProduct',
      { spId: String(spId), offerScope, price },
      context
    );
    if (sale.success) matanotId = (sale.data as any)?.matanotId ?? null;
    else saleError = sale.error?.message || t('server.error.resourceProductCreateFailed');
  }

  return {
    data: { id: String(spId), name, mashaabimId: mashaabim, matanotId, saleError },
    updateStrategy: { type: 'partialUpdate', config: { dataKeys: ['app:meProfile'] } }
  };
};

export const createPersonalResourceConfig: ActionConfig = {
  key: 'createPersonalResource',
  description:
    'Create a resource the caller owns (Sp), tied to a catalog template found or made by its name, and optionally offered to customers as a product.',
  graphqlOperation: handler,
  paramSchema: {
    name: { type: 'string', required: true, description: 'Resource name' },
    descrip: { type: 'string', required: false, description: 'Description' },
    kindOf: {
      type: 'string',
      required: false,
      description: `One of ${RESOURCE_KINDS.join(' | ')}`,
      validate: (v: any) => (RESOURCE_KINDS as readonly string[]).includes(v)
    },
    quantity: { type: 'number', required: false, description: 'How many units (perUnit)' },
    price: { type: 'number', required: false, description: 'Price; above zero when offered to customers' },
    myp: { type: 'number', required: false, description: 'The value asked for it as an investment in a rikma (default: price)' },
    linkto: { type: 'string', required: false, description: 'Link to details' },
    spnot: { type: 'string', required: false, description: 'Notes' },
    startDate: { type: 'string', required: false, description: 'Available from (ISO)' },
    endDate: { type: 'string', required: false, description: 'Available until (ISO)' },
    offerScope: {
      type: 'string',
      required: false,
      description: `One of ${OFFER_SCOPES.join(' | ')} (default: rikma)`,
      validate: (v: any) => (OFFER_SCOPES as readonly string[]).includes(v)
    },
    mashaabimId: { type: 'string', required: false, description: 'The template picked in the form; found or made by name when absent' },
    picIds: { type: 'array', required: false, description: 'Upload ids of its pictures, the main one first (at most 5)' }
  },
  authRules: [{ type: 'jwt', errorMessage: 'You must be logged in to create resources' }],
  updateStrategy: { type: 'partialUpdate', config: { dataKeys: ['app:meProfile'] } },

  realtime: {
    scopes: (_p, r, ctx) => scopeList([scope('user', ctx.userId), scope('resource', r?.data?.id)]),
    audience: 'self'
  }
};
