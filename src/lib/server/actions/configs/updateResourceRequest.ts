import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { STRAPI_GRAPHQL } from '$lib/server/strapiUrl.js';
import { pictureIds } from '$lib/resources/pictures';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { ownsResourceIn } from '$lib/server/resources/bookingAccess.js';

const handler: ActionExecutionHandler = async (params, context) => {
  const { id, name, descrip, kindOf, hm, spnot, price, myp, linkto, sdate, fdate } = params;
  const userId = context.userId as string;
  const jwt = context.jwt as string;
  const f = context.fetch as typeof fetch;

  const spData: Record<string, unknown> = {
    name,
    descrip,
    kindOf,
    unit: hm != null ? hm : 1,
    spnot: spnot || '',
    price: price != null ? price : 0,
    myp: myp != null ? myp : 0,
    linkto: linkto || '',
    users_permissions_user: userId
  };
  if (sdate) spData.sdate = sdate;
  if (fdate) spData.fdate = fdate;
  // Sent whole by the edit form; left out by a caller that knows nothing of pictures.
  if (Array.isArray(params.picIds)) spData.pics = pictureIds(params.picIds);

  const res = await f(STRAPI_GRAPHQL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt}` },
    body: JSON.stringify({
      query: `mutation UpdateSp($id: ID!, $data: SpInput!) {
        updateSp(id: $id, data: $data) {
          data { id attributes { name } }
        }
      }`,
      variables: { id, data: spData }
    })
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
  return json.data.updateSp.data;
};

export const updateResourceRequestConfig: ActionConfig = {
  key: 'updateResourceRequest',
  description: 'Update a personal resource offering (Sp)',
  graphqlOperation: handler,
  paramSchema: {
    id:      { type: 'string',  required: true,  description: 'Sp ID to update' },
    name:    { type: 'string',  required: true,  description: 'Resource name' },
    descrip: { type: 'string',  required: false, description: 'Description' },
    kindOf:  { type: 'string',  required: false, description: 'Type (total/daily/monthly/yearly/perUnit)' },
    hm:      { type: 'number',  required: false, description: 'Quantity/unit' },
    spnot:   { type: 'string',  required: false, description: 'Notes' },
    price:   { type: 'number',  required: false, description: 'Price' },
    myp:     { type: 'number',  required: false, description: 'Investment value' },
    linkto:  { type: 'string',  required: false, description: 'Link to product details' },
    sdate:   { type: 'string',  required: false, description: 'Start date (ISO)' },
    fdate:   { type: 'string',  required: false, description: 'End date (ISO)' },
    picIds: { type: 'array', required: false, description: 'Upload ids of its pictures, the main one first (at most 5)' }
  },
  authRules: [
    { type: 'jwt', errorMessage: 'You must be logged in to update resources' },
    { type: 'custom', config: { checkFunction: ownsResourceIn('id') } }
  ],
  updateStrategy: { type: 'none' },

  realtime: {
    scopes: (p, _r, ctx) =>
      scopeList([scope('user', ctx.userId), scope('resource', p.id)]),
    audience: 'self',
  },
};
