/**
 * Members finding members, on the site (docs/inprogress/PLAN_DISCOVERY_NETWORK.md
 * stage 4). Every action works on `context.userId`; the rules live in
 * src/lib/server/discovery/people.ts. Before the 1.0b `outreach` collection is
 * deployed each answers `{ ready: false }`.
 *
 * `sendPartnerInvite` and `foundRikmaWithPartner` are the only ones that reach
 * another person, and each is the sender's own click: the note may be an AI
 * draft (`draftPartnerInvite`), but the draft only fills the sender's text box.
 */
import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { createWeaveConfig } from './createWeave.js';
import { createMissionConfig } from './createMission.js';
import { scope, scopeList } from '$lib/realtime/scopes.js';
import { env } from '$env/dynamic/private';
import { strapiExec } from '$lib/server/opportunities/strapi';
import { smallModel } from '$lib/server/opportunities/reasonModel';
import { invitePartnerToOpenEntities } from '$lib/server/matching/engine';
import {
  peopleForMe,
  passPerson,
  inviteTargets,
  sendInvite,
  incomingInvites,
  setIncomingStatus,
  draftContext,
  outreachReady,
  precheckInvite,
  invitablePerson,
  NOTE_MAX
} from '$lib/server/discovery/people';
import { draftInvite, draftsEnabled, DRAFT_SYSTEM } from '$lib/server/discovery/draft';

const own = {
  scopes: (_p: any, _r: any, ctx: any) => scopeList([scope('user', ctx.userId)]),
  audience: 'self' as const
};
const jwt = [{ type: 'jwt' as const, errorMessage: 'Must be signed in' }];
const idList = { type: 'array' as const, required: false, validate: (v: unknown) => v == null || (Array.isArray(v) && v.length <= 30) };
const notReady = { success: true, data: { ready: false } };

export const getPeopleForMeConfig: ActionConfig = {
  key: 'getPeopleForMe',
  description: 'Up to three members who chose to be found and fit what I seek, both ways',
  graphqlOperation: async (_p, context) => {
    const r = await peopleForMe(String(context.userId), strapiExec(context.fetch));
    if (r.ok === false) return notReady;
    return {
      success: true,
      data: { ready: true, state: r.state, people: r.people, drafts: draftsEnabled(env) }
    };
  },
  paramSchema: {},
  authRules: jwt,
  updateStrategy: { type: 'none' }
};

export const passSuggestedPersonConfig: ActionConfig = {
  key: 'passSuggestedPerson',
  description: '"Not for me" on a suggested person — they never see it',
  graphqlOperation: async (params, context) => {
    const r = await passPerson(String(context.userId), String(params.personId), strapiExec(context.fetch));
    if (r.ok === false) {
      if (r.code === 'NOT_READY') return notReady;
      throw new Error(r.message);
    }
    return { success: true, data: { ready: true } };
  },
  paramSchema: { personId: { type: 'string', required: true } },
  authRules: jwt,
  updateStrategy: { type: 'none' },
  realtime: own
};

export const getMyInviteTargetsConfig: ActionConfig = {
  key: 'getMyInviteTargets',
  description: 'My rikmas and what is open in each — what I can invite someone to',
  graphqlOperation: async (_p, context) => {
    const exec = strapiExec(context.fetch);
    if (!(await outreachReady(exec))) return notReady;
    return { success: true, data: { ready: true, rikmas: await inviteTargets(String(context.userId), exec) } };
  },
  paramSchema: {},
  authRules: jwt,
  updateStrategy: { type: 'none' }
};

export const getInvitablePersonConfig: ActionConfig = {
  key: 'getInvitablePerson',
  description: 'One member who chose to be found, for a prepared invitation link. Never an email.',
  graphqlOperation: async (params, context) => {
    const r = await invitablePerson(String(context.userId), String(params.personId), strapiExec(context.fetch));
    if (r.ok === false) {
      if (r.code === 'NOT_READY') return notReady;
      return { success: true, data: { ready: true, person: null } };
    }
    return { success: true, data: { ready: true, person: r.person, drafts: draftsEnabled(env) } };
  },
  paramSchema: { personId: { type: 'string', required: true } },
  authRules: jwt,
  updateStrategy: { type: 'none' }
};

export const draftPartnerInviteConfig: ActionConfig = {
  key: 'draftPartnerInvite',
  description: 'A first draft of the invitation note, for the sender to edit. Sends nothing.',
  graphqlOperation: async (params, context) => {
    if (!draftsEnabled(env)) return { success: true, data: { ready: true, enabled: false, text: '' } };
    const generate = smallModel('PartnerInviteDraftAgent', DRAFT_SYSTEM, env.GEMINI_API_KEY);
    if (!generate) return { success: true, data: { ready: true, enabled: false, text: '' } };
    const exec = strapiExec(context.fetch);
    if (!(await outreachReady(exec))) return notReady;
    const ctx = await draftContext(String(context.userId), params as any, exec);
    if (!ctx) throw new Error('No such person or rikma.');
    const text = await draftInvite({ ...ctx, lang: String(context.lang || 'he') }, generate);
    return { success: true, data: { ready: true, enabled: true, text } };
  },
  paramSchema: {
    personId: { type: 'string', required: true },
    projectId: { type: 'string', required: true },
    missionIds: idList,
    resourceIds: idList
  },
  authRules: jwt,
  updateStrategy: { type: 'none' }
};

export const sendPartnerInviteConfig: ActionConfig = {
  key: 'sendPartnerInvite',
  description: 'Invite a member who chose to be found to open work in my rikma. My click; it assigns nothing.',
  graphqlOperation: async (params, context, { strapi }) => {
    const r = await sendInvite(
      String(context.userId),
      params as any,
      strapiExec(context.fetch),
      (email, targets, projectName, meta) =>
        invitePartnerToOpenEntities(email, targets, projectName, {
          strapi,
          fetch: context.fetch,
          lang: context.lang,
          ...meta
        })
    );
    if (r.ok === false) {
      if (r.code === 'NOT_READY') return notReady;
      // A refusal is an answer the page explains, not a crash.
      return { success: true, data: { ready: true, sent: false, code: r.code, reason: 'reason' in r ? r.reason : null } };
    }
    return { success: true, data: { ready: true, sent: true, result: r.result } };
  },
  paramSchema: {
    personId: { type: 'string', required: true },
    projectId: { type: 'string', required: true },
    missionIds: idList,
    resourceIds: idList,
    note: { type: 'string', required: false, validate: (v) => v == null || String(v).length <= NOTE_MAX * 2 },
    noteByAi: { type: 'boolean', required: false }
  },
  authRules: jwt,
  updateStrategy: { type: 'none' },
  realtime: {
    // The sender's own page, and the recipient's heart (their invitation cards).
    scopes: (p: any, _r: any, ctx: any) => scopeList([scope('user', ctx.userId), scope('user', p.personId)]),
    audience: 'parties' as const,
    partiesFrom: (p: any) => [p.personId]
  }
};

/**
 * "Let's start something together" — for a member who has no rikma to invite
 * to yet (stage 4b). Founds a rikma with the sender as its only member, opens
 * one mission in it, and invites the person to that mission, in one click.
 *
 * The same three steps the sender could take by hand (createWeave,
 * createMission, sendPartnerInvite), so the same rules hold: the invitation
 * assigns nothing, the person offers themselves through the ordinary candidacy,
 * and once they join the rikma is two and every later decision is shared. The
 * person's email stays on the server, as it does for every invitation.
 *
 * Whether the invitation could go out is checked before anything is created, so
 * a refusal leaves no empty rikma behind. If a step after the rikma fails, the
 * rikma stays (it is the sender's own) and the answer names it.
 */
export const foundRikmaWithPartnerConfig: ActionConfig = {
  key: 'foundRikmaWithPartner',
  description: 'Found a rikma of my own with one open mission and invite a member who chose to be found to it. My click; it assigns nothing.',
  graphqlOperation: async (params, context, util) => {
    const uid = String(context.userId);
    const exec = strapiExec(context.fetch);
    const pre = await precheckInvite(uid, String(params.personId), exec);
    if (pre.ok === false) {
      if (pre.code === 'NOT_READY') return notReady;
      return { success: true, data: { ready: true, sent: false, code: pre.code, reason: 'reason' in pre ? pre.reason : null } };
    }

    const weave = await (createWeaveConfig.graphqlOperation as ActionExecutionHandler)(
      {
        projectName: String(params.projectName).trim(),
        publicDescription: params.publicDescription ? String(params.publicDescription) : null
      },
      context,
      util
    );
    const projectId = String(weave?.data?.projectId ?? '');
    if (!projectId) throw new Error('The rikma was not created.');

    let openMissionId: string | null = null;
    try {
      const mission = await (createMissionConfig.graphqlOperation as ActionExecutionHandler)(
        {
          projectId,
          missionName: String(params.missionName).trim(),
          descrip: params.descrip ? String(params.descrip) : undefined,
          nhours: params.nhours == null ? undefined : Number(params.nhours),
          valph: params.valph == null ? undefined : Number(params.valph)
        },
        context,
        util
      );
      if (mission?.data?.createdEntityType === 'openMission') openMissionId = String(mission.data.createdEntityId);
    } catch (e) {
      console.warn('[foundRikmaWithPartner] mission not created:', (e as Error)?.message);
    }
    if (!openMissionId) {
      return { success: true, data: { ready: true, sent: false, code: 'MISSION_FAILED', reason: null, projectId } };
    }

    const r = await sendInvite(
      uid,
      { personId: String(params.personId), projectId, missionIds: [openMissionId], note: params.note, noteByAi: params.noteByAi },
      exec,
      (email, targets, projectName, meta) =>
        invitePartnerToOpenEntities(email, targets, projectName, {
          strapi: util.strapi,
          fetch: context.fetch,
          lang: context.lang,
          ...meta
        })
    );
    if (r.ok === false) {
      return {
        success: true,
        data: { ready: true, sent: false, code: r.code, reason: 'reason' in r ? r.reason : null, projectId, openMissionId }
      };
    }
    return { success: true, data: { ready: true, sent: true, result: r.result, projectId, openMissionId } };
  },
  paramSchema: {
    personId: { type: 'string', required: true },
    projectName: { type: 'string', required: true, validate: (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 120 },
    publicDescription: { type: 'string', required: false, validate: (v) => v == null || String(v).length <= 600 },
    missionName: { type: 'string', required: true, validate: (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 120 },
    descrip: { type: 'string', required: false, validate: (v) => v == null || String(v).length <= 4000 },
    nhours: { type: 'number', required: false, validate: (v) => v == null || (Number(v) >= 0 && Number(v) <= 10000) },
    valph: { type: 'number', required: false, validate: (v) => v == null || (Number(v) >= 0 && Number(v) <= 100000) },
    note: { type: 'string', required: false, validate: (v) => v == null || String(v).length <= NOTE_MAX * 2 },
    noteByAi: { type: 'boolean', required: false }
  },
  authRules: jwt,
  updateStrategy: { type: 'none' },
  realtime: {
    scopes: (p: any, r: any, ctx: any) =>
      scopeList([scope('user', ctx.userId), scope('user', p.personId), scope('project', r?.data?.projectId)]),
    audience: 'parties' as const,
    partiesFrom: (p: any) => [p.personId]
  }
};

export const getIncomingInvitesConfig: ActionConfig = {
  key: 'getIncomingInvites',
  description: 'Invitations other members sent me through discovery (reading marks them seen)',
  graphqlOperation: async (_p, context) => {
    const r = await incomingInvites(String(context.userId), strapiExec(context.fetch));
    if (r.ok === false) return { success: true, data: { ready: false, rows: [] } };
    return { success: true, data: { ready: true, rows: r.rows } };
  },
  paramSchema: {},
  authRules: jwt,
  updateStrategy: { type: 'none' },
  realtime: own
};

export const setIncomingInviteStatusConfig: ActionConfig = {
  key: 'setIncomingInviteStatus',
  description: 'My own label on an invitation I received: not for me, or back to seen',
  graphqlOperation: async (params, context) => {
    const r = await setIncomingStatus(String(context.userId), String(params.outreachId), String(params.status), strapiExec(context.fetch));
    if (r.ok === false) {
      if (r.code === 'NOT_READY') return notReady;
      throw new Error(r.message);
    }
    return { success: true, data: { ready: true, id: r.id, status: r.status } };
  },
  paramSchema: {
    outreachId: { type: 'string', required: true },
    status: { type: 'string', required: true, validate: (v) => v === 'notRelevant' || v === 'seen' }
  },
  authRules: jwt,
  updateStrategy: { type: 'none' },
  realtime: own
};

export const discoveryActionConfigs: ActionConfig[] = [
  getPeopleForMeConfig,
  passSuggestedPersonConfig,
  getMyInviteTargetsConfig,
  getInvitablePersonConfig,
  draftPartnerInviteConfig,
  sendPartnerInviteConfig,
  foundRikmaWithPartnerConfig,
  getIncomingInvitesConfig,
  setIncomingInviteStatusConfig
];
