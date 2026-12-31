/**
 * prepareResourceTool — the resource twin of prepareMissionTool.
 *
 * Nothing is created here. It returns a link that opens the rikma's resource
 * form (ResourceCreator) pre-filled with everything the form can hold — kind,
 * prices, dates, a recurring cycle, who brings it, the past cycles already paid,
 * currency, location, an invite — and the member reviews and publishes it
 * themselves. Publishing then goes through createResource, which re-checks
 * every rule (past cycles only for a recurring resource someone named brings,
 * at most 60 of them, …) and opens the rikma's vote as usual.
 *
 * URL: /moach/{projectId}/create?action=createresource&draft=…
 */

import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { MAX_DRAFT_PARAM, SITE_ORIGIN } from '../../lib/prefill/draftCodec';
import { encodeResourceDraft, RESOURCE_KINDS, RESOURCE_LOCATION_MODES } from '../../lib/prefill/resourceDraft';
import { MAX_BACKFILL_CYCLES } from '../../lib/recurring/backfill';

export const prepareResourceTool = createTool({
  id: 'prepareResourceTool',
  description:
    'Prepare the rikma\'s resource form and return a link that opens it pre-filled; the user reviews and publishes it. ' +
    'A resource is something a partner brings - equipment, money, a service, a space, a running expense such as a server or rent. ' +
    'Use it for a need the rikma is looking for (open resource), for something the user brings themselves (assignTo "self"), ' +
    'or to offer it to another member (assignTo = their user id from getProjectMembersTool; their own yes is needed, silence is not). ' +
    'A running expense (server, hosting, rent, subscription): kindOf "monthly" or "yearly", recurring true, startDate = the first cycle paid. ' +
    'When that start is in the past, `backfill` lists what each past cycle actually cost (the receipts) - only for a recurring resource someone named brings, ' +
    `at most ${MAX_BACKFILL_CYCLES} cycles, and only at creation: it cannot be added to a resource that already exists. ` +
    'The rikma signs the resource and the whole table in one vote; the current cycle is reported later in the monthly cycle, not here. ' +
    'Check listProjectResourcesTool first: when the rikma already has this resource, point the user to it instead of preparing a duplicate. ' +
    'Nothing is created yet: status is "prepared" until the user opens the link and publishes. ' +
    'Give the user `url` exactly as returned - do not decode, shorten or rebuild it. ' +
    'Requires a projectId - use findUserProjectsTool first if not known.',
  inputSchema: z.object({
    projectId: z.string().describe('ID of the rikma (project) the resource belongs to.'),
    name: z.string().describe('Resource name (required), e.g. "Server hosting".'),
    descrip: z
      .string()
      .optional()
      .describe(
        'Description as rich HTML (h1, h3, p, ul, ol, li, strong, em, a, br). Do NOT HTML-escape it (send `<p>`, not `&lt;p&gt;`).'
      ),
    kindOf: z
      .enum(RESOURCE_KINDS)
      .optional()
      .describe(
        'How it is priced: "total" one-time (default), "daily" per day or night (a room, a drill; need startDate and endDate, 5th to 7th is two), "monthly" / "yearly" per cycle (need startDate; endDate unless recurring), ' +
          '"perUnit" price x quantity.'
      ),
    price: z.number().nonnegative().optional().describe('Price - in total, per unit, or per cycle by kindOf. Without any risk premium.'),
    risk: z
      .number()
      .nonnegative()
      .optional()
      .describe('Risk premium (תוספת סיכון), added ON TOP of `price` and counted as it is (once, per unit or per cycle), while income is not certain; send the two apart, never one sum. Its value in the rikma is the two together. Only when the user asked for it.'),
    quantity: z.number().positive().optional().describe('Units, for kindOf "perUnit", or how many at once for "daily" (three rooms).'),
    recurring: z
      .boolean()
      .optional()
      .describe('Monthly/yearly expense that renews every cycle until marked done (no endDate needed).'),
    cycleSize: z.number().int().min(1).optional().describe('Recurring every N months/years. Default 1.'),
    startDate: z.string().optional().describe('YYYY-MM-DD. First cycle for monthly/yearly; may be in the past.'),
    endDate: z.string().optional().describe('YYYY-MM-DD. Required for daily, and for a fixed-term (not recurring) monthly/yearly resource.'),
    currency: z
      .string()
      .optional()
      .describe('ISO-4217 code the prices are written in (e.g. "USD"). Omit to use the rikma\'s currency; the rikma converts.'),
    linkto: z.string().optional().describe('Link to the item (product page, supplier, invoice).'),
    spnot: z.string().optional().describe('Short note on the specific item the provider brings.'),
    assignTo: z
      .string()
      .optional()
      .describe(
        '"self" = the user brings it; a member\'s user id = offered to that member. Omit for an open resource the rikma is looking for.'
      ),
    alreadyReceived: z
      .boolean()
      .optional()
      .describe('With assignTo "self": already in the rikma\'s hands. Only a one-member rikma can use it; the form ignores it otherwise.'),
    backfill: z
      .array(
        z.object({
          key: z.string().describe('Cycle start as YYYY-MM (for yearly: YYYY-01 style, the year\'s first cycle month).'),
          amount: z.number().nonnegative().describe('What that cycle actually cost, in `currency`. 0 = not paid.')
        })
      )
      .max(MAX_BACKFILL_CYCLES)
      .optional()
      .describe(
        'Past cycles already paid, before the current one. Needs recurring + monthly/yearly + assignTo + a past startDate. ' +
          'A past cycle not listed opens at 0 in the form - list every cycle the user paid, with the receipt amount.'
      ),
    location: z
      .object({
        mode: z.enum(RESOURCE_LOCATION_MODES).optional(),
        hint: z.string().optional().describe('Place in words, e.g. a city.'),
        lat: z.number().optional(),
        lng: z.number().optional(),
        radiusKm: z.number().positive().optional()
      })
      .optional()
      .describe('Where the resource is needed or delivered. Omit when it does not matter.'),
    invite: z
      .object({ email: z.string().optional().describe('Email from the user - never guess one.') })
      .optional()
      .describe('Invite someone new to bring this open resource. Not with assignTo. A rikma with several members needs the email.')
  }),
  outputSchema: z.object({
    success: z.boolean().describe('The link was prepared. It does NOT mean the resource exists.'),
    status: z.enum(['prepared', 'tooLong']),
    url: z.string().optional().describe('Absolute link that opens the pre-filled form. Pass it on verbatim.'),
    message: z.string(),
    dropped: z
      .array(z.string())
      .optional()
      .describe('Fields left out of the draft because they do not fit together (e.g. backfill without recurring + assignTo).'),
    navigation: z.object({ url: z.string(), pageName: z.string() }).optional()
  }),
  execute: async (inputData) => {
    const { projectId, ...resource } = inputData;
    const draft = await encodeResourceDraft(resource as any);

    // Say what did not make it, so the agent can fix it instead of the user
    // finding a half-filled form.
    const dropped: string[] = [];
    const periodic = resource.kindOf === 'monthly' || resource.kindOf === 'yearly';
    if (resource.recurring && !periodic) dropped.push('recurring (only for kindOf monthly/yearly)');
    if (resource.backfill?.length && !(periodic && resource.recurring && resource.assignTo)) {
      dropped.push('backfill (needs kindOf monthly/yearly, recurring true and assignTo)');
    }
    if (resource.invite && resource.assignTo) dropped.push('invite (an assigned resource is not open)');
    if (resource.alreadyReceived && resource.assignTo !== 'self') dropped.push('alreadyReceived (only with assignTo "self")');

    if (draft.length > MAX_DRAFT_PARAM) {
      return {
        success: false,
        status: 'tooLong' as const,
        message:
          `The draft is too long to fit in a link (${draft.length} > ${MAX_DRAFT_PARAM} encoded characters). ` +
          'Shorten `descrip` and call prepareResourceTool again; the user can add more text in the form afterwards.'
      };
    }

    const path = `/moach/${encodeURIComponent(projectId)}/create?${new URLSearchParams({ action: 'createresource', draft })}`;
    console.log(`[prepareResourceTool] Prepared resource form for: "${resource.name}" in project ${projectId} (${path.length} chars)`);

    return {
      success: true,
      status: 'prepared' as const,
      url: `${SITE_ORIGIN}${path}`,
      message:
        'Form prepared, nothing created yet. Ask the user to open the link, review the fields and publish the resource; ' +
        'in a rikma with several members publishing opens the rikma\'s vote.',
      ...(dropped.length ? { dropped } : {}),
      navigation: { url: path, pageName: 'Create Resource' }
    };
  }
});
