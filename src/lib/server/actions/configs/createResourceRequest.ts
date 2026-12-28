import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { STRAPI_GRAPHQL } from '$lib/server/strapiUrl.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';

const handler: ActionExecutionHandler = async (params, context) => {
  const { mashaabimId, name, descrip, kindOf, hm, spnot, price, myp, linkto, sdate, fdate } = params;
  const userId = context.userId as string;
  const jwt = context.jwt as string;
  const f = context.fetch as typeof fetch;
  const now = new Date().toISOString();

  const spData: Record<string, unknown> = {
    name,
    descrip:                 descrip || '',
    kindOf:                  kindOf  || 'total',
    unit:                    hm != null ? hm : 1,
    spnot:                   spnot  || '',
    price:                   price  != null ? price : 0,
    myp:                     myp    != null ? myp   : 0,
    linkto:                  linkto || '',
    users_permissions_user:  userId,
    publishedAt:             now
  };
  // An open need does not have to carry a `mashaabim` template (a stipend
  // funding request has none), and sending `mashaabim: null` would clear it.
  if (mashaabimId) spData.mashaabim = mashaabimId;
  if (sdate) spData.sdate = sdate;
  if (fdate) spData.fdate = fdate;

  const res = await f(STRAPI_GRAPHQL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt}` },
    body: JSON.stringify({
      query: `mutation CreateSp($data: SpInput!) {
        createSp(data: $data) {
          data { id attributes { name } }
        }
      }`,
      variables: { data: spData }
    })
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
  return json.data.createSp.data;
};

export const createResourceRequestConfig: ActionConfig = {
  key: 'createResourceRequest',
  description: 'Create a personal resource offering (Sp)',
  graphqlOperation: handler,
  paramSchema: {
    mashaabimId: { type: 'string',  required: false, description: 'Mashaabim template ID (omitted when the need carries none)' },
    name:        { type: 'string',  required: true,  description: 'Resource name' },
    descrip:     { type: 'string',  required: false, description: 'Description' },
    kindOf:      { type: 'string',  required: false, description: 'Type (total/daily/monthly/yearly/perUnit)' },
    hm:          { type: 'number',  required: false, description: 'Quantity/unit' },
    spnot:       { type: 'string',  required: false, description: 'Notes' },
    price:       { type: 'number',  required: false, description: 'Price' },
    myp:         { type: 'number',  required: false, description: 'Investment value' },
    linkto:      { type: 'string',  required: false, description: 'Link to product details' },
    sdate:       { type: 'string',  required: false, description: 'Start date (ISO)' },
    fdate:       { type: 'string',  required: false, description: 'End date (ISO)' }
  },
  authRules: [{ type: 'jwt', errorMessage: 'You must be logged in to create resources' }],
  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (_p, r, ctx) =>
      scopeList([scope('user', ctx.userId), scope('resource', r?.id)]),
    audience: 'self',
  },
};
