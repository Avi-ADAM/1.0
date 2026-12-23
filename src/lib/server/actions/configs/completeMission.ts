import type { ActionConfig, ActionExecutionHandler } from '../types.js';
import { completeMissionConsentSpec } from '$lib/consent/specs/s2b';
import { hoursStillToFile } from '$lib/server/timers/unfiledHours.js';
import { roundHours, workValue } from '$lib/timers/precision.js';
import { isFinishApproval } from '$lib/finiapruval/kind.js';
import { execFromContext } from '$lib/server/archive/exec.js';
import { approvalVoterIds } from '$lib/server/finiapruval/voters.js';
import { noticeSubject } from '$lib/notices/links';
import { calcDeadlineMs, restimeLabel, voteUrl } from './actionUtils.js';
import { scope, decisionScope, scopeList } from '$lib/realtime/scopes.js';

/**
 * Custom handler for completing a mission
 */
const completeMissionHandler: ActionExecutionHandler = async (params, context, { strapi, notifier }) => {
  const { missionId, why, what, hoursdon } = params;
  const { userId, jwt, lang, fetch } = context;
  const d = new Date();
  const publishedAt = d.toISOString();

  // 1. Fetch mission details to get all required info
  const missionRes = await strapi.execute(
    '102getMesimabetahalichForFinish',
    { id: missionId },
    jwt,
    fetch
  );

  const missionData = missionRes?.data?.mesimabetahalich?.data?.attributes;
  if (!missionData) {
    throw new Error('Mission not found');
  }

  // Extract mission data
  const missionName = missionData.name;
  const missionDetails = missionData.descrip;
  const howmanyhoursalready = missionData.howmanyhoursalready ?? 0;
  const hoursassinged = missionData.hoursassinged ?? 0;
  const perhour = missionData.perhour ?? 0;
  // The mission's running total is NOT what this completion files: every timer
  // save already filed its own hours, and filing the total again approved and
  // credited them twice (QA_CONCIERGE_E2E C-13). Carry only the remainder —
  // usually zero, since completion is the claim "this is done".
  const runningTotal = hoursdon !== undefined ? Number(hoursdon) : howmanyhoursalready;
  const finalHoursdon = roundHours(hoursStillToFile(runningTotal, missionData));

  // Extract project data
  const project = missionData.project?.data;
  const projectId = project?.id;
  const projectName = project?.attributes?.projectName;
  const restime = project?.attributes?.restime;
  const profilePic = project?.attributes?.profilePic?.data?.attributes?.url ?? 'coin.png';
  const user1s = project?.attributes?.user_1s?.data || [];
  const noofpu = user1s.length;

  // Extract mission relation
  const missId = missionData.mission?.data?.id;

  // Extract mission owner
  const missionOwnerId = missionData.users_permissions_user?.data?.id;

  // Authorization check: user must be project member
  const memberIds = user1s.map((u: any) => String(u.id));
  if (!memberIds.includes(String(userId))) {
    throw new Error('User is not a member of this project');
  }

  // 2. Validation: must have why or what
  const hasWhy = why && String(why).trim().length > 0;
  const hasWhat = what && String(what).length > 0;
  if (!hasWhy && !hasWhat) {
    throw new Error('Missing required proof: please upload a file or describe completion');
  }

  // 2b. Validation: one finish per mission. A finished mission has nothing left
  // to finish, and a finish already on the table is answered by voting on it.
  // Without this a second submission wrote `finnished: false` back over a
  // mission whose finish had already been approved (mission 187, 2026-09-01) —
  // it reappeared on the in-progress board with its work already credited.
  if (missionData.finnished === true) {
    throw new Error('This mission is already finished');
  }
  const openFinish = (missionData.finiapruvals?.data ?? []).some(
    (f: any) => f?.attributes?.archived !== true && isFinishApproval(f?.attributes)
  );
  if (openFinish) {
    throw new Error('A finish approval for this mission is already waiting for the rikma');
  }

  // 3. Validation: timer must not be running
  const isTimerActive = missionData.activeTimer?.data?.attributes?.isActive === true;
  if (isTimerActive) {
    throw new Error('Timer is still running. Please stop and save the timer before submitting.');
  }

  // 4. Determine path based on number of project users
  let createdId: string | null = null;
  let createdType: 'finnishedMission' | 'finiapruval' | null = null;

  if (noofpu === 1) {
    // Direct completion: create FinnishedMission
    const finnishedVars: Record<string, any> = {
      missionName,
      why: why ?? '',
      noofhours: finalHoursdon,
      mesimabetahalich: missionId,
      perhour,
      total: workValue(finalHoursdon, perhour),
      project: projectId,
      descrip: missionDetails ?? '',
      users_permissions_user: userId,
      publishedAt,
      mission: missId
    };
    if (hasWhat) {
      finnishedVars.what = [what];
    }

    const finnishedRes = await strapi.execute(
      '103createFinnishedMission',
      finnishedVars,
      jwt,
      fetch
    );
    createdId = finnishedRes?.data?.createFinnishedMission?.data?.id ?? null;
    createdType = 'finnishedMission';

    // Update mesimabetahalich: set finnished=true
    await strapi.execute(
      '105updateMesimabetahalichForFinish',
      { id: missionId, finnished: true, forappruval: false },
      jwt,
      fetch
    );
  } else {
    // Multi-user: create Finiapruval with initial vote
    const vots = [
      {
        what: true,
        users_permissions_user: userId
      }
    ];

    const finiapruvalVars: Record<string, any> = {
      missname: missionName,
      why: why ?? '',
      noofhours: finalHoursdon,
      mesimabetahalich: missionId,
      project: projectId,
      publishedAt,
      users_permissions_user: userId,
      vots
    };
    if (hasWhat) {
      finiapruvalVars.what = [what];
    }

    const finiapruvalRes = await strapi.execute(
      '104createFiniapruval',
      finiapruvalVars,
      jwt,
      fetch
    );
    createdId = finiapruvalRes?.data?.createFiniapruval?.data?.id ?? null;
    createdType = 'finiapruval';

    // Update mesimabetahalich: set forappruval=true
    await strapi.execute(
      '105updateMesimabetahalichForFinish',
      { id: missionId, forappruval: true, finnished: false },
      jwt,
      fetch
    );

    // 5. Create timegrama for voting deadline
    if (createdId && restime) {
      const x = calcDeadlineMs(restime);
      const fd = new Date(Date.now() + x);
      await strapi.execute(
        '32createTimeGrama',
        {
          whatami: 'finiapruval',
          finiapruval: createdId,
          date: fd.toISOString()
        },
        jwt,
        fetch
      );
    }

    // 6. The vote is open: tell everyone who signs it, but the one who opened it
    if (notifier) {
      const otherIds = (await approvalVoterIds(execFromContext(context), projectId, memberIds)).filter((id: string) => id !== String(userId));
      if (otherIds.length > 0) {
        await notifier.notify(
          {
            recipients: {
              type: 'specificUsers',
              config: { userIdsParam: 'recipients' }
            },
            templates: {
              title: {
                he: 'סיום משימה בהצלחה ממתין לאישור',
                en: 'Mission completion awaiting approval',
                ar: 'إنهاء مهمة بانتظار الموافقة'
              },
              body: {
                he: `המשימה "${missionName}" הושלמה ברקמה "${projectName}" וממתינה לאישורך. יש לך עד ${restimeLabel(restime, 'he')} לעבור על הגשת הסיום ולאשר, לשוחח או להציע גרסה אחרת.`,
                en: `Mission "${missionName}" in the rikma "${projectName}" has been completed and is awaiting your approval. You have ${restimeLabel(restime, 'en')} to review the submission and approve, discuss or propose another version.`,
                ar: `اكتملت المهمة "${missionName}" في الريكما "${projectName}" وهي بانتظار موافقتك. لديك ${restimeLabel(restime, 'ar')} للموافقة أو النقاش أو اقتراح نسخة أخرى.`
              }
            },
            // The finish waits for the rikma's approval, with a silence clock.
            intent: 'consent',
            // Says who finished what and until when, and links to this very vote.
            subject: () => noticeSubject('fini', createdId, projectId),
            metadata: {
              type: 'finiappmi',
              url: createdId ? voteUrl(projectId, 'fini', createdId) : `/lev?project=${projectId}`,
              missionName,
              projectName,
              priority: 'normal'
            }
          },
          { recipients: otherIds, missionId, projectId, missionName, projectName },
          finiapruvalRes,
          context
        );
      }
    }
  }

  return {
    success: true,
    data: {
      missionId,
      createdType,
      createdId,
      noofpu,
      projectId,
      hoursdon: finalHoursdon,
      runningTotal,
      // What this finish files, for the reporter's own signature
      // ($lib/consent/specs/workTerms).
      terms: { hours: finalHoursdon, perhour }
    },
    updateStrategy: {
      type: 'partialUpdate',
      config: {
        dataKeys: ['arr1']
      }
    }
  };
};

export const completeMissionConfig: ActionConfig = {
  key: 'completeMission',
  // S2b shadow event (mission.complete) — signed client-side via
  // shadowSignRegistry; the worker's sovereign completion report.
  consentSpec: completeMissionConsentSpec,
  description: 'Submit a mission for completion or approval. Single-user projects finish immediately; multi-user projects create a voting request.',
  graphqlOperation: completeMissionHandler,

  paramSchema: {
    missionId: {
      type: 'string',
      required: true,
      description: 'ID of the mesimabetahalich mission to complete'
    },
    why: {
      type: 'string',
      required: false,
      description: 'Text description of how the mission was completed'
    },
    what: {
      type: 'string',
      required: false,
      description: 'Uploaded file/media ID (proof of completion)'
    },
    hoursdon: {
      type: 'number',
      required: false,
      description: 'Hours worked (defaults to howmanyhoursalready from DB)'
    }
  },

  authRules: [
    {
      type: 'jwt',
      errorMessage: 'You must be logged in to complete missions'
    }
  ],

  updateStrategy: {
    type: 'partialUpdate',
    config: {
      dataKeys: ['arr1']
    }
  },

  realtime: {
    scopes: (p, r) =>
      scopeList([
        scope('project', r?.data?.projectId),
        scope('mission', p.missionId),
        decisionScope('finiapruval', r?.data?.createdType === 'finiapruval' ? r?.data?.createdId : null),
      ]),
  },
};
