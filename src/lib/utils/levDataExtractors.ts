/**
 * Data extraction functions for lev page
 * These functions extract and transform raw GraphQL data into typed data structures
 * for use in the lev page stores.
 * 
 * These functions are pure - they take raw GraphQL data and return typed arrays
 * without side effects or mutations.
 */

import { rikmaCurrency } from '$lib/money/resolve.js';
import type {
  PendMissionData,
  InProgressMissionData,
  ApprovalData,
  AskData,
  AskedResourceData,
  SuggestionData,
  ProjectData,
  PendResourceData,
  ResourceRequestData,
  HalukaData,
  HalukaSiteShare,
  WelcomeData,
  TransferData,
  DecisionData,
  ResourceSuggestionData,
  ProductRequestData,
  SaleData,
  WishOfferData
} from '$lib/stores/levStores';
import { buildArchiveDecisionView } from '$lib/archive/decisionView.js';
import { dateMatchFrom } from '$lib/resources/dateMatchView.js';
import { buildStipendDecisionView } from '$lib/stipend/decisionView.js';
import { buildPromoDecisionView } from '$lib/shop/promoDecisionView';
import { calculateScore } from './suggestionMatchers';
import { isStockReceiptMaap, receiptPriceOf } from '$lib/fulfillment/stock';
import { applicationTerms, byGiver, lastRound, sidesOf } from '$lib/resources/value';
import { readDelivery } from '$lib/resources/delivery';
import { nameFieldsOf } from '$lib/translation/displayName.js';
import { askOpening, askmOpening } from '$lib/candidacy/openingMessage';

/**
 * Extract pending missions (pendms) from GraphQL user data
 * 
 * @param userData - Raw GraphQL response data
 * @returns Array of pending mission data
 * 
 * **Validates: Requirements 1.1, 1.4**
 */
export function extractPends(userData: any): PendMissionData[] {
  const pends: PendMissionData[] = [];

  if (!userData?.attributes?.projects_1s?.data) {
    return pends;
  }

  const projects = userData.attributes.projects_1s.data;

  for (const project of projects) {
    if (!project?.attributes?.pendms?.data) {
      continue;
    }

    for (const pend of project.attributes.pendms.data) {
      if (!pend?.id || !pend?.attributes) {
        continue;
      }

      pends.push({
        id: pend.id,
        projectId: project.id,
        name: pend.attributes.name || '',
        users: pend.attributes.users || [],
        messages: pend.attributes.diun || [],
        priority: 1 + (pend.attributes.users?.length || 0),
        myid: userData.id, // Add viewer ID for "already voted" logic
        // Additional fields
        createdAt: pend.attributes.createdAt,
        iskvua: pend.attributes.iskvua || false,
        // Headcount + staffing (PLAN_SHIFTS §2, §13.6) — terms the rikma votes on.
        howMeny: pend.attributes.howMeny ?? null,
        isshift: pend.attributes.isshift === true,
        hearotMeyuchadot: pend.attributes.hearotMeyuchadot || '',
        descrip: pend.attributes.descrip || '',
        noofhours: pend.attributes.noofhours || 0,
        perhour: pend.attributes.perhour || 0,
        baseRate: pend.attributes.baseRate ?? null,
        sqadualed: pend.attributes.sqadualed || '',
        privatlinks: pend.attributes.privatlinks || '',
        publicklinks: pend.attributes.publicklinks || '',
        dates: pend.attributes.dates || null,
        location: pend.attributes.location || null,
        diun: pend.attributes.diun || [],
        skills: pend.attributes.skills || { data: [] },
        tafkidims: pend.attributes.tafkidims || { data: [] },
        workways: pend.attributes.work_ways || { data: [] },
        vallues: pend.attributes.vallues || { data: [] },
        missionId: pend.attributes.mission?.data?.id,
        timegramaId: pend.attributes.timegrama?.data?.id,
        timegramaDate: pend.attributes.timegrama?.data?.attributes?.date,
        acts: pend.attributes.acts || { data: [] },
        negopendmissions: pend.attributes.negopendmissions?.data || [],
        rishonId: pend.attributes.rishon?.data?.id
      });
    }
  }

  return pends;
}

/**
 * Extract missions in progress (mesimabetahaliches) from GraphQL user data
 * 
 * @param userData - Raw GraphQL response data
 * @returns Array of in-progress mission data
 * 
 * **Validates: Requirements 1.1, 1.4**
 */
export function extractMtaha(userData: any): InProgressMissionData[] {
  const mtaha: InProgressMissionData[] = [];

  if (!userData?.attributes?.mesimabetahaliches?.data) {
    return mtaha;
  }

  for (const mission of userData.attributes.mesimabetahaliches.data) {
    if (!mission?.id || !mission?.attributes) {
      continue;
    }

    mtaha.push({
      id: mission.id,
      projectId: mission.attributes.project?.data?.id || '',
      name: mission.attributes.name || '',
      assignedTo: '', // Will be computed in processor
      progress: mission.attributes.howmanyhoursalready || 0,
      priority: 150,
      myusername: userData.attributes.username, // Current user's username
      // Additional fields
      missionId: mission.attributes.mission?.data?.id,
      stname: mission.attributes.stname || '',
      status: mission.attributes.status || '',
      descrip: mission.attributes.descrip || '',
      hearotMeyuchadot: mission.attributes.hearotMeyuchadot || '',
      hoursassinged: mission.attributes.hoursassinged || 0,
      perhour: mission.attributes.perhour || 0,
      howmanyhoursalready: mission.attributes.howmanyhoursalready || 0,
      iskvua: mission.attributes.iskvua || false,
      privatlinks: mission.attributes.privatlinks || [],
      publicklinks: mission.attributes.publicklinks || [],
      dates: mission.attributes.dates || [],
      timer: mission.attributes.timer,
      forumId: mission.attributes.forums?.data[0]?.id || -1,
      activeTimer: mission.attributes.activeTimer, // Add activeTimer for checks
      admaticedai: mission.attributes.admaticedai,
      acts: mission.attributes.acts || { data: [] }
    });
  }

  return mtaha;
}

/**
 * Extract approval requests (finiapruvals) from GraphQL user data
 * 
 * @param userData - Raw GraphQL response data
 * @returns Array of approval data
 * 
 * **Validates: Requirements 1.1, 1.4**
 */
export function extractFiapp(userData: any): ApprovalData[] {
  const fiapp: ApprovalData[] = [];

  if (!userData?.attributes?.projects_1s?.data) {
    return fiapp;
  }

  const projects = userData.attributes.projects_1s.data;

  for (const project of projects) {
    if (!project?.attributes?.finiapruvals?.data) {
      continue;
    }

    for (const approval of project.attributes.finiapruvals.data) {
      if (!approval?.id || !approval?.attributes) {
        continue;
      }

      fiapp.push({
        id: approval.id,
        projectId: project.id,
        type: 'approval',
        priority: 2,
        myid: userData.id, // Add viewer ID
        // Additional fields
        missname: approval.attributes.missname || '',
        noofhours: approval.attributes.noofhours || 0,
        // The value the hours were worked at (src/lib/timers/rate.ts): the
        // approval's own stamp, else its timer's. Null on legacy rows.
        perhour: approval.attributes.perhour ?? approval.attributes.timer?.data?.attributes?.rate ?? null,
        why: approval.attributes.why || '',
        what: approval.attributes.what || { data: [] },
        // A timer save files its links on the timer (Finiapruval has no column
        // for them) and copies its files onto `what` above — so the card needs
        // both sides to show the member's full account of the work.
        saveLinks: approval.attributes.timer?.data?.attributes?.saveLinks ?? '',
        // The member's whole note (`why` is a 250-char copy of it) and every
        // sitting the hours were measured from — what a voter signs against.
        saveText: approval.attributes.timer?.data?.attributes?.saveText ?? '',
        timerIntervals: approval.attributes.timer?.data?.attributes?.timers ?? [],
        vots: approval.attributes.vots || [],
        timegramaId: approval.attributes.timegrama?.data?.id,
        timegramaDate: approval.attributes.timegrama?.data?.attributes?.date,
        mesimabetahlichId: approval.attributes.mesimabetahalich?.data?.id,
        mesimabetahlichData: approval.attributes.mesimabetahalich?.data?.attributes,
        userId: approval.attributes.users_permissions_user?.data?.id
      });
    }
  }

  return fiapp;
}

/**
 * Extract join requests (asks) from GraphQL user data
 * 
 * @param userData - Raw GraphQL response data
 * @returns Array of ask data
 * 
 * **Validates: Requirements 1.1, 1.4**
 */
export function extractAsked(userData: any): AskData[] {
  const asked: AskData[] = [];

  if (!userData?.attributes?.projects_1s?.data) {
    return asked;
  }

  const projects = userData.attributes.projects_1s.data;

  for (const project of projects) {
    if (!project?.attributes?.asks?.data) {
      continue;
    }

    for (const ask of project.attributes.asks.data) {
      if (!ask?.id || !ask?.attributes) {
        continue;
      }

      asked.push({
        id: ask.id,
        projectId: project.id,
        userId: ask.attributes.users_permissions_user?.data?.id || '',
        viewerId: userData.id, // Current user / viewer ID
        priority: 3,
        // Additional fields
        createdAt: ask.attributes.createdAt,
        vots: ask.attributes.vots || [],
        chat: ask.attributes.chat || [],
        timegramaId: ask.attributes.timegrama?.data?.id,
        timegramaDate: ask.attributes.timegrama?.data?.attributes?.date,
        timegramaDone: ask.attributes.timegrama?.data?.attributes?.done,
        // Negotiation rounds (latest first) + current max round, for the card's
        // Nego dialog (whose turn / latest proposed terms).
        negopendmissions: ask.attributes.negopendmissions?.data || [],
        orderon: (ask.attributes.negopendmissions?.data || []).reduce(
          (m: number, r: any) => Math.max(m, Number(r.attributes?.ordern ?? 0)),
          0
        ),
        openMissionId: ask.attributes.open_mission?.data?.id,
        openMissionData: ask.attributes.open_mission?.data?.attributes,
        userAttributes: ask.attributes.users_permissions_user?.data?.attributes,
        users: ask.attributes.vots || [],
        nhours: ask.attributes.open_mission?.data?.attributes?.noofhours || 0,
        perhour: ask.attributes.open_mission?.data?.attributes?.perhour || 0,
        src: ask.attributes.project?.data?.attributes?.profilePic?.data?.attributes?.url || 'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png',
        forumId: (ask.attributes.forums?.data && ask.attributes.forums.data.length > 0) ? ask.attributes.forums.data[0].id : null,
        // What the candidate wrote with the request, shown on the card.
        openingMessage: askOpening(ask.attributes.forums, ask.attributes.users_permissions_user?.data?.id)
      });
    }
  }

  return asked;
}



/**
 * Extract suggested missions (open_missions from skills/tafkidims) from GraphQL user data
 * Implements complex scoring and matching logic:
 * 1. Iterates Tafkidims (Roles) -> Base score 1
 * 2. Iterates Skills -> Base score 2 (or +2 if already found)
 * 3. Filters out declined missions
 * 4. Includes asked missions (if data available)
 * 5. Sorts by score
 * 6. Populates project details for display
 * 
 * @param userData - Raw GraphQL response data
 * @returns Array of suggestion data sorted by relevance
 * 
 * **Validates: Requirements 1.1, 1.4, Matching Logic**
 */
export function extractSuggestions(userData: any): SuggestionData[] {
  const suggestions: SuggestionData[] = [];
  const missionDataMap = new Map<string, any>();
  const scores = new Map<string, number>();

  if (!userData?.attributes) {
    return suggestions;
  }

  // Map of asked missions for lookup (from asks)
  const askedMap = new Map<string, any>();
  // Map to store mission data from asks (for askeds that don't come from filters)
  const askedMissionsFromAsks = new Map<string, any>();
  if (userData.attributes.asks?.data) {
    for (const ask of userData.attributes.asks.data) {
      const missionId = ask.attributes?.open_mission?.data?.id;
      if (missionId) {
        askedMap.set(missionId, ask);
        // Store the mission data from ask if available
        if (ask.attributes?.open_mission?.data) {
          askedMissionsFromAsks.set(missionId, ask.attributes.open_mission.data);
        }
      }
    }
  }

  // extract user capabilities (IDs)
  const userWorkWays = userData.attributes.work_ways?.data?.map((x: any) => x.id) || [];
  const userSkills = userData.attributes.skills?.data?.map((x: any) => x.id) || [];
  const userRoles = userData.attributes.tafkidims?.data?.map((x: any) => x.id) || [];

  // extract lists
  const declinedIds = userData.attributes.declined?.data?.map((x: any) => x.id) || [];
  const askedIds = userData.attributes.askeds?.data?.map((x: any) => x.id) || []; // from 'askeds' relation

  const userCaps = { workWays: userWorkWays, skills: userSkills, roles: userRoles };

  // Helper to extract mission requirements
  const getMissionReqs = (m: any) => ({
    id: m.id,
    workWays: m.attributes.work_ways?.data?.map((x: any) => x.id) || [],
    skills: m.attributes.skills?.data?.map((x: any) => x.id) || [],
    roles: m.attributes.tafkidims?.data?.map((x: any) => x.id) || []
  });

  // Loop 1: Tafkidims (Roles)
  if (userData.attributes.tafkidims?.data) {
    for (const role of userData.attributes.tafkidims.data) {
      if (!role.attributes?.open_missions?.data) continue;
      for (const mission of role.attributes.open_missions.data) {
        if (!mission?.id || !mission.attributes) continue;

        // Cache data
        if (!missionDataMap.has(mission.id)) {
          missionDataMap.set(mission.id, mission);
        }

        const currentScore = scores.get(mission.id);
        if (currentScore !== undefined) {
          scores.set(mission.id, currentScore + 1);
        } else {
          const score = calculateScore(getMissionReqs(mission), userCaps, 1);
          scores.set(mission.id, score);
        }
      }
    }
  }

  // Loop 2: Skills
  if (userData.attributes.skills?.data) {
    for (const skill of userData.attributes.skills.data) {
      if (!skill.attributes?.open_missions?.data) continue;
      for (const mission of skill.attributes.open_missions.data) {
        if (!mission?.id || !mission.attributes) continue;

        // Cache data (in case partially unique to skills)
        if (!missionDataMap.has(mission.id)) {
          missionDataMap.set(mission.id, mission);
        }

        const currentScore = scores.get(mission.id);
        if (currentScore !== undefined) {
          scores.set(mission.id, currentScore + 2);
        } else {
          const score = calculateScore(getMissionReqs(mission), userCaps, 2);
          scores.set(mission.id, score);
        }
      }
    }
  }

  // Add Unfiltered Asked Missions (with default score 2)
  // These are missions the user asked to join but didn't come from filters
  for (const askedId of askedIds) {
    // Skip if already in scores (from filters)
    if (!scores.has(askedId)) {
      // Try to get mission data from asks map first
      let missionData = missionDataMap.get(askedId);
      if (!missionData) {
        missionData = askedMissionsFromAsks.get(askedId);
        // If we found it in asks, add it to missionDataMap for later use
        if (missionData) {
          missionDataMap.set(askedId, missionData);
        }
      }

      // Only add if we have some data (from filters or from asks)
      if (missionData) {
        scores.set(askedId, 2);
      } else {
        // If we don't have data at all, we can't display it properly
        // This case would require a secondary fetch which is not in current architecture
      }
    } else {
      // Mission is already in scores from filters, ensure it's marked as asked
      // The askedMap check later will set alreadyAsked: true
    }
  }

  // Filter Declined
  for (const declinedId of declinedIds) {
    scores.delete(declinedId);
  }

  // Sort by score
  const sortedIds = Array.from(scores.keys()).sort((a, b) => {
    return (scores.get(b) || 0) - (scores.get(a) || 0);
  });

  // Build Result
  // Create a Set for quick lookup of asked IDs
  const askedIdsSet = new Set(askedIds);

  for (const id of sortedIds) {
    const mission = missionDataMap.get(id);
    if (!mission) continue;

    const score = scores.get(id) || 0;
    const askData = askedMap.get(id);

    // Mission is "already asked" if:
    // 1. It has askData (user sent a join request) OR
    // 2. It's in askeds list (user asked to do this mission)
    const isAlreadyAsked = !!askData || askedIdsSet.has(id);

    // Self-nominated missions are personal proposals (PLAN_SELF_NOMINATION §4.3):
    // they surface only for the candidate who authored them, never as a
    // suggestion for anyone else.
    if (mission.attributes.source === 'selfNomination' && !isAlreadyAsked) continue;

    // Map to SuggestionData
    suggestions.push({
      id: mission.id,
      projectId: mission.attributes.project?.data?.id || '',
      content: 'suggestion',
      priority: -score,

      // Additional fields
      type: 'suggestion',
      score: score,
      alreadyAsked: isAlreadyAsked,
      askId: askData?.id,
      // Candidate's own pending application + the rikma's latest response, so the
      // suggestion card can offer accept / counter-back (Path B2). myRoundProposedBy
      // === 'project' means the rikma countered and it's the candidate's turn.
      myAskId: askData?.id,
      myAskUsers: askData?.attributes?.vots || [],
      myRoundProposedBy: askData?.attributes?.negopendmissions?.data?.[0]?.attributes?.proposedBy ?? null,
      myOrdern: askData?.attributes?.negopendmissions?.data?.[0]?.attributes?.ordern ?? 0,
      // Full latest round (terms the candidate / rikma actually proposed), so the
      // suggestion card can show the candidate their own counter-offer rather than
      // only the rikma's baseline mission terms.
      myRound: askData?.attributes?.negopendmissions?.data?.[0]?.attributes ?? null,
      myRounds: askData?.attributes?.negopendmissions?.data ?? [],
      chat: askData?.attributes?.chat,
      forumId: (askData?.attributes?.forums?.data && askData.attributes.forums.data.length > 0) ? askData.attributes.forums.data[0].id : null,

      // Project details extracted from mission attributes
      // Project details extracted from mission attributes
      projectDetails: mission.attributes.project?.data?.attributes ? {
        name: mission.attributes.project.data.attributes.projectName,
        src: mission.attributes.project.data.attributes.profilePic?.data?.attributes?.url,
        membersCount: mission.attributes.project.data.attributes.user_1s?.data?.length || 0,
        memberIds: mission.attributes.project.data.attributes.user_1s?.data?.map((u: any) => u.id) || [],
        restime: mission.attributes.project.data.attributes.restime
      } : undefined,

      // Fields for cards - may be missing in initial fetch
      name: mission.attributes.name || 'Loading...',
      descrip: mission.attributes.descrip || '',
      hearotMeyuchadot: mission.attributes.hearotMeyuchadot || '',
      noofhours: mission.attributes.noofhours || 0,
      perhour: mission.attributes.perhour || 0,
      baseRate: mission.attributes.baseRate ?? null,
      sqadualed: mission.attributes.sqadualed || '',
      location: mission.attributes.location ?? null,
      dates: mission.attributes.dates || '',

      acts: mission.attributes.acts || { data: [] },

      // Self-nomination badge / withdraw (PLAN_SELF_NOMINATION §4.2)
      source: mission.attributes.source,

      // Pass arrays for completeness
      skills: mission.attributes.skills || { data: [] },
      tafkidims: mission.attributes.tafkidims || { data: [] },
      work_ways: mission.attributes.work_ways || { data: [] }
    });
  }

  return suggestions;
}

/**
 * Build lev suggestions from precomputed match-suggestion records
 * (qid 209levMatchSuggestions) instead of matching client-side.
 *
 * The records carry the full open-mission card payload and a server-computed
 * score; user-side state (my pending ask / negotiation round, declined list)
 * still comes from the main user data (query 83), so the resulting objects are
 * drop-in replacements for extractSuggestions output.
 *
 * @param matchRecords - matchSuggestions.data array from qid 209
 * @param userData - Raw user data from query 83 (asks / askeds / declined)
 */
export function buildSuggestionsFromMatchRecords(
  matchRecords: any[],
  userData: any
): SuggestionData[] {
  const suggestions: SuggestionData[] = [];
  if (!Array.isArray(matchRecords)) matchRecords = [];

  // My pending asks per open mission (same merge as extractSuggestions)
  const askedMap = new Map<string, any>();
  const askedMissionsFromAsks = new Map<string, any>();
  if (userData?.attributes?.asks?.data) {
    for (const ask of userData.attributes.asks.data) {
      const missionId = ask.attributes?.open_mission?.data?.id;
      if (missionId) {
        askedMap.set(String(missionId), ask);
        if (ask.attributes?.open_mission?.data) {
          askedMissionsFromAsks.set(String(missionId), ask.attributes.open_mission.data);
        }
      }
    }
  }

  const declinedIds = new Set<string>(
    (userData?.attributes?.declined?.data || []).map((x: any) => String(x.id))
  );
  const askedIds = new Set<string>(
    (userData?.attributes?.askeds?.data || []).map((x: any) => String(x.id))
  );

  const seen = new Set<string>();

  const pushMission = (mission: any, score: number) => {
    const missionId = String(mission.id);
    if (seen.has(missionId) || declinedIds.has(missionId)) return;

    const askData = askedMap.get(missionId);
    const isAlreadyAsked = !!askData || askedIds.has(missionId);

    // Self-nominated missions surface only for their author (PLAN_SELF_NOMINATION §4.3).
    if (mission.attributes?.source === 'selfNomination' && !isAlreadyAsked) return;
    seen.add(missionId);

    suggestions.push({
      id: mission.id,
      projectId: mission.attributes?.project?.data?.id || '',
      content: 'suggestion',
      priority: -score,

      type: 'suggestion',
      score,
      alreadyAsked: isAlreadyAsked,
      askId: askData?.id,
      myAskId: askData?.id,
      myAskUsers: askData?.attributes?.vots || [],
      myRoundProposedBy: askData?.attributes?.negopendmissions?.data?.[0]?.attributes?.proposedBy ?? null,
      myOrdern: askData?.attributes?.negopendmissions?.data?.[0]?.attributes?.ordern ?? 0,
      myRound: askData?.attributes?.negopendmissions?.data?.[0]?.attributes ?? null,
      myRounds: askData?.attributes?.negopendmissions?.data ?? [],
      chat: askData?.attributes?.chat,
      forumId: (askData?.attributes?.forums?.data && askData.attributes.forums.data.length > 0) ? askData.attributes.forums.data[0].id : null,

      projectDetails: mission.attributes?.project?.data?.attributes ? {
        name: mission.attributes.project.data.attributes.projectName,
        src: mission.attributes.project.data.attributes.profilePic?.data?.attributes?.url,
        membersCount: mission.attributes.project.data.attributes.user_1s?.data?.length || 0,
        memberIds: mission.attributes.project.data.attributes.user_1s?.data?.map((u: any) => u.id) || [],
        restime: mission.attributes.project.data.attributes.restime
      } : undefined,

      name: mission.attributes?.name || 'Loading...',
      descrip: mission.attributes?.descrip || '',
      hearotMeyuchadot: mission.attributes?.hearotMeyuchadot || '',
      noofhours: mission.attributes?.noofhours || 0,
      perhour: mission.attributes?.perhour || 0,
      baseRate: mission.attributes?.baseRate ?? null,
      // The stipend the mission was published with (PLAN_STIPEND §13). Two
      // different numbers reach the card: what the work is worth (perhour) and
      // what someone will pay you to live on while you do it (stipendRate).
      stipendRate: mission.attributes?.stipendRate || 0,
      stipendCostShare:
        mission.attributes?.stipendCostShare != null
          ? Number(mission.attributes.stipendCostShare)
          : 1,
      stipendMode: mission.attributes?.stipendMode || 'equity',
      stipendFunderName:
        mission.attributes?.stipendFunder?.data?.attributes?.username || '',
      sqadualed: mission.attributes?.sqadualed || '',
      location: mission.attributes?.location ?? null,
      dates: mission.attributes?.dates || '',
      // Recurring (monthly) or one-off; undefined when the query did not ask.
      iskvua: mission.attributes?.iskvua ?? null,

      acts: mission.attributes?.acts || { data: [] },

      // Source identity (PLAN_CONCIERGE §5.2, PLAN_HUB_LEV_DEMAND_SYNC r2): a
      // project-less open-mission carries a `ratson` (wish/concierge) or a
      // `maagad` (demand pool) link → processSuggestions brands it accordingly.
      source: mission.attributes?.source,
      ratsonId: mission.attributes?.ratson?.data?.id,
      ratsonName: mission.attributes?.ratson?.data?.attributes?.name,
      maagadId: mission.attributes?.maagad?.data?.id,
      maagadName: mission.attributes?.maagad?.data?.attributes?.name,

      skills: mission.attributes?.skills || { data: [] },
      tafkidims: mission.attributes?.tafkidims || { data: [] },
      work_ways: mission.attributes?.work_ways || { data: [] }
    });
  };

  // 1. Precomputed records, already sorted by score desc on the server
  for (const record of matchRecords) {
    const mission = record?.attributes?.open_mission?.data;
    if (!mission?.id || !mission.attributes) continue;
    pushMission(mission, record.attributes?.score ?? 0);
  }

  // 2. Missions I applied to that have no stored suggestion (legacy behavior:
  //    surfaced with score 2 so the negotiation state stays visible)
  for (const [missionId, missionData] of askedMissionsFromAsks) {
    if (!seen.has(missionId)) {
      pushMission(missionData, 2);
    }
  }

  // Keep highest score first (records are sorted, ask-only entries appended)
  suggestions.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

  return suggestions;
}

/**
 * Extract projects from GraphQL user data
 * Helper function to get project data for use in processors
 * 
 * @param userData - Raw GraphQL response data
 * @returns Array of project data
 */
export function extractProjects(userData: any): ProjectData[] {
  if (!userData?.attributes?.projects_1s?.data) {
    return [];
  }

  return userData.attributes.projects_1s.data.map((project: any) => ({
    id: project.id,
    attributes: {
      projectName: project.attributes?.projectName || '',
      // The rikma's own books (PLAN_MULTI_CURRENCY): the heart shows cards from
      // several rikmas at once, so each amount needs to know which one it is in.
      currencyCode: project.attributes?.currencyCode ?? null,
      restime: project.attributes?.restime,
      profilePic: project.attributes?.profilePic,
      user_1s: project.attributes?.user_1s,
      src: project.attributes?.profilePic?.data?.attributes?.url,
      noof: project.attributes?.user_1s?.data?.length || 0
    }
  }));
}

/**
 * Extract pending resources (pmashes) from GraphQL user data
 * 
 * @param userData - Raw GraphQL response data
 * @returns Array of pending resource data
 * 
 * **Validates: Requirements 1.1, 1.4**
 */
export function extractPmashes(userData: any): PendResourceData[] {
  const pmashes: PendResourceData[] = [];

  if (!userData?.attributes?.projects_1s?.data) {
    return pmashes;
  }

  const projects = userData.attributes.projects_1s.data;

  for (const project of projects) {
    if (!project?.attributes?.pmashes?.data) {
      continue;
    }

    for (const pmash of project.attributes.pmashes.data) {
      if (!pmash?.id || !pmash?.attributes) {
        continue;
      }

      // Recurring expense? The flag lives on the Pmash so it stays negotiable.
      const isRecurring = Boolean(pmash.attributes.recurring);
      const recurringEnd = pmash.attributes.sqadualedf ?? null;

      pmashes.push({
        id: pmash.id,
        projectId: project.id,
        resourceType: pmash.attributes.kindOf || '',
        priority: 5,
        myid: userData.id, // Add viewer ID for voting logic
        // Additional fields
        name: pmash.attributes.name || '',
        descrip: pmash.attributes.descrip || '',
        hm: pmash.attributes.hm || 0,
        price: pmash.attributes.price || 0,
        easy: pmash.attributes.easy || false,
        spnot: pmash.attributes.spnot || '',
        sqadualed: pmash.attributes.sqadualed || '',
        sqadualedf: pmash.attributes.sqadualedf || '',
        linkto: pmash.attributes.linkto || '',
        location: pmash.attributes.location || null,
        createdAt: pmash.attributes.createdAt,
        users: pmash.attributes.users || [],
        diun: pmash.attributes.diun || [],
        mashaabimId: pmash.attributes.mashaabim?.data?.id,
        timegramaId: pmash.attributes.timegrama?.data?.id,
        timegramaDate: pmash.attributes.timegrama?.data?.attributes?.date,
        nego_mashes: pmash.attributes.nego_mashes || { data: [] },
        // Recurring expense flags. pricePerUnit is the LIVE (possibly negotiated)
        // per-cycle cost taken straight from the pmash's easy/price.
        recurring: isRecurring,
        recurringNoEnd: isRecurring && !recurringEnd,
        cycleSize: pmash.attributes.cycleSize ?? 1,
        pricePerUnit: pmash.attributes.easy || pmash.attributes.price || 0
      });
    }
  }

  return pmashes;
}

/**
 * Extract resource requests (wegets/maaps and askms) from GraphQL user data
 * 
 * @param userData - Raw GraphQL response data
 * @returns Array of resource request data
 * 
 * **Validates: Requirements 1.1, 1.4**
 */
export function extractWegets(userData: any): ResourceRequestData[] {
  const wegets: ResourceRequestData[] = [];

  if (!userData?.attributes?.projects_1s?.data) {
    return wegets;
  }

  const projects = userData.attributes.projects_1s.data;

  for (const project of projects) {
    // Extract maaps (resource approval requests)
    if (project?.attributes?.maaps?.data) {
      for (const maap of project.attributes.maaps.data) {
        if (!maap?.id || !maap?.attributes) {
          continue;
        }

        // Recurring monthly resource cycle? (Maap linked to a mashabetahalich engine)
        const mashab = maap.attributes.mashabetahalich?.data;
        const mashabAttrs = mashab?.attributes;
        const isRecurringCycle = Boolean(mashab?.id);
        // The very terms voteOnMaap files, from the same function: what was agreed,
        // whether it answers an open resource or is a member's own proposal.
        const agreed = isRecurringCycle
          ? null
          : applicationTerms({
              sp: maap.attributes.sp?.data?.attributes,
              open: maap.attributes.open_mashaabim?.data?.attributes,
              pmash: maap.attributes.pmash?.data?.attributes
            });

        wegets.push({
          id: maap.id,
          projectId: project.id,
          requestType: 'maap',
          priority: 6,
          // Additional fields
          name: maap.attributes.name || mashabAttrs?.name || '',
          createdAt: maap.attributes.createdAt,
          vots: maap.attributes.vots || [],
          spId: maap.attributes.sp?.data?.id,
          spData: maap.attributes.sp?.data?.attributes,
          spName: maap.attributes.sp?.data?.attributes?.name || mashabAttrs?.name,
          pics: maap.attributes.sp?.data?.attributes?.pics ?? null,
          openMashaabimId: maap.attributes.open_mashaabim?.data?.id,
          openMashaabimData: maap.attributes.open_mashaabim?.data?.attributes,
          users: maap.attributes.vots || [],
          src: maap.attributes.project?.data?.attributes?.profilePic?.data?.attributes?.url || 'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png',
          // Extract fields from open_mashaabim
          easy: maap.attributes.open_mashaabim?.data?.attributes?.easy,
          price: maap.attributes.open_mashaabim?.data?.attributes?.price ?? mashabAttrs?.pricePerUnit,
          sqadualed: agreed ? agreed.start : maap.attributes.open_mashaabim?.data?.attributes?.sqadualed,
          sqadualedf: agreed ? agreed.end : maap.attributes.open_mashaabim?.data?.attributes?.sqadualedf,
          spnot: maap.attributes.open_mashaabim?.data?.attributes?.spnot,
          kindOf: agreed ? agreed.kindOf : (maap.attributes.open_mashaabim?.data?.attributes?.kindOf ?? mashabAttrs?.kindOf),
          unit: agreed ? agreed.units : maap.attributes.sp?.data?.attributes?.unit,
          openName: maap.attributes.open_mashaabim?.data?.attributes?.name || mashabAttrs?.name,
          userId:
            maap.attributes.sp?.data?.attributes?.users_permissions_user?.data?.id ||
            mashabAttrs?.users_permissions_user?.data?.id,
          ...nameFieldsOf(maap.attributes.sp?.data?.attributes?.users_permissions_user?.data?.attributes), username: maap.attributes.sp?.data?.attributes?.users_permissions_user?.data?.attributes?.username,
          // Where a one-off resource stands on its way ($lib/resources/delivery), and who brings it.
          delivery: agreed ? readDelivery(agreed, maap.attributes) : null,
          giverId: agreed ? (maap.attributes.sp?.data?.attributes?.users_permissions_user?.data?.id ?? null) : null,
          // What both sides agreed on, and what the giver first asked for it (counted
          // the same way, or it says nothing beside it).
          standing: agreed,
          asked:
            agreed && [null, undefined, '', agreed.kindOf].includes(maap.attributes.sp?.data?.attributes?.kindOf)
              ? Number(maap.attributes.sp?.data?.attributes?.myp) || null
              : null,
          myp: maap.attributes.sp?.data?.attributes?.myp,
          myid: userData.id,
          // Recurring cycle fields (only present on recurring cycle Maaps)
          isRecurringCycle,
          // A supply portion on a stock resource (receiveStock, PLAN_SHOP_OPERATIONS
          // A3): units, not money — the card must not show "50" as a month's spend.
          isStockReceipt: isStockReceiptMaap(maap.attributes, isRecurringCycle),
          receiptUnitPrice: receiptPriceOf(maap.attributes.name),
          mashabetahalichId: mashab?.id,
          cycleIndex: maap.attributes.cycleIndex,
          cycleStart: maap.attributes.cycleStart,
          cycleEnd: maap.attributes.cycleEnd,
          quantityDelivered: maap.attributes.quantityDelivered,
          // Has the responsible user reported this month's actual spend yet?
          // null quantityDelivered ⇒ still planned-only; members can't approve.
          cycleReported: maap.attributes.quantityDelivered != null,
          pricePerUnit: mashabAttrs?.pricePerUnit,
          responsibleUserId: mashabAttrs?.users_permissions_user?.data?.id,
          // Deadline clock for the cycle: when it elapses (and not done) clients
          // auto-approve the reported amount; a counter-offer resets the date.
          timegramaId: maap.attributes.timegrama?.data?.id,
          timegramaDate: maap.attributes.timegrama?.data?.attributes?.date,
          timegramaDone: maap.attributes.timegrama?.data?.attributes?.done
        });
      }
    }
  }

  return wegets;
}

/**
 * Extract profit distribution requests (halukas) from GraphQL user data
 * 
 * @param userData - Raw GraphQL response data
 * @returns Array of haluka (tosplit) data
 * 
 * **Validates: Requirements 1.1, 1.4**
 */
/**
 * Sum a tosplit's site-share transfer halukas into a single display line.
 * Defensive: returns `undefined` when there are none (or the field is absent
 * because the cross-rikma schema isn't live yet). Status flags are aggregated
 * conservatively — `confirmed`/`senderconf` are true only when ALL transfers are.
 */
function extractSiteShare(nodes: any): HalukaSiteShare | undefined {
  if (!Array.isArray(nodes) || nodes.length === 0) {
    return undefined;
  }

  let amount = 0;
  let proposed = 0;
  let hasProposed = false;
  let allConfirmed = true;
  let allSent = true;
  let adjustDirection: string | undefined;
  let adjustReason: string | null | undefined;

  for (const node of nodes) {
    const a = node?.attributes;
    if (!a) continue;
    amount += a.amount || 0;
    if (typeof a.proposedAmount === 'number') {
      proposed += a.proposedAmount;
      hasProposed = true;
    }
    if (a.confirmed !== true) allConfirmed = false;
    if (a.senderconf !== true) allSent = false;
    // Carry the adjustment from the first transfer that has one (one proposal,
    // one direction in practice).
    if (adjustDirection === undefined && a.adjustDirection) {
      adjustDirection = a.adjustDirection;
      adjustReason = a.adjustReason ?? null;
    }
  }

  if (amount <= 0) {
    return undefined;
  }

  return {
    amount,
    confirmed: allConfirmed,
    senderconf: allSent,
    ...(hasProposed ? { proposedAmount: proposed } : {}),
    ...(adjustDirection ? { adjustDirection, adjustReason } : {})
  };
}

export function extractHalukas(userData: any): HalukaData[] {
  const halukas: HalukaData[] = [];

  if (!userData?.attributes?.projects_1s?.data) {
    return halukas;
  }

  const projects = userData.attributes.projects_1s.data;

  for (const project of projects) {
    // Note: iterating 'tosplits' to match old 'rashbi' logic which tracks Distribution Requests
    if (!project?.attributes?.tosplits?.data) {
      continue;
    }

    for (const tosplit of project.attributes.tosplits.data) {
      if (!tosplit?.id || !tosplit?.attributes) {
        continue;
      }

      const attrs = tosplit.attributes;

      // Site share (1💗1) — the platform service-share transfer(s) deducted from
      // this proposal, summed for display. These are NOT in `halukas` (they don't
      // gate the partners' confirmation, see SITE_SHARE_TRANSFER_SPEC.md §0.2/§7);
      // they surface via the separate `siteShareHalukas` relation. Defensive: the
      // field only exists once the cross-rikma schema is live, otherwise undefined.
      const siteShare = extractSiteShare(attrs.siteShareHalukas?.data);

      halukas.push({
        id: tosplit.id,
        projectId: project.id,
        amount: 0, // Will be calculated or is purely display
        priority: 1 + (attrs.vots?.length || 0), // Base priority from rashbi logic
        myid: userData.id, // For voting logic

        // Data needed for rashbi logic
        name: attrs.name || '',
        users: attrs.vots || [],
        halukot: attrs.halukas?.data || [],
        hervach: attrs.hervachti || [],
        pendId: tosplit.id,
        ...(siteShare ? { siteShare } : {}),

        // Additional metadata that might be useful
        createdAt: attrs.createdAt,
        // When the proposal's amounts close (PLAN_SPLIT_SCHEDULE §4); null = when proposed.
        closesAt: attrs.closesAt ?? null
      });
    }
  }

  return halukas;
}

/**
 * Extract welcome messages (welcom_tops) from GraphQL user data
 * 
 * @param userData - Raw GraphQL response data
 * @returns Array of welcome data
 * 
 * **Validates: Requirements 1.1, 1.4**
 */
export function extractWelcome(userData: any): WelcomeData[] {
  const welcome: WelcomeData[] = [];

  if (!userData?.attributes?.welcom_tops?.data) {
    return welcome;
  }

  for (const welcom of userData.attributes.welcom_tops.data) {
    if (!welcom?.id || !welcom?.attributes) {
      continue;
    }

    // Extract projectId - this is the key field needed
    // Project details (name, pic) will be fetched via createProjectInfo in processor
    const projectId = welcom.attributes.project?.data?.id || '';

    // Try to get data from nested project if available (might be in query)
    // But don't rely on it - processor will use createProjectInfo for reliable data
    const projectData = welcom.attributes.project?.data?.attributes;

    welcome.push({
      id: welcom.id,
      welcomeId: welcom.id, // Add welcomeId explicitly as old code used it
      projectId: projectId,
      message: projectData?.descripFor || projectData?.publicDescription || '',
      priority: 1, // Restored priority to 1 as per original makeWalcom
      // Additional fields - some might come from GraphQL, some from processor
      details: projectData?.publicDescription || '',
      pd: projectData?.descripFor || '',
      ...nameFieldsOf(userData?.attributes), username: userData?.attributes?.username || '',
      clicked: welcom.attributes.clicked || false,
      // Note: projectName and src will be populated by processor using createProjectInfo
      // We don't set them here since the nested data might not be reliable
    });
  }

  return welcome;
}

/**
 * Extract money transfers (halukas) from GraphQL user data
 * 
 * @param userData - Raw GraphQL response data
 * @returns Array of transfer data
 * 
 * **Validates: Requirements 1.1, 1.4**
 */
export function extractTransfers(userData: any): TransferData[] {
  const transfers: TransferData[] = [];

  if (!userData?.attributes?.projects_1s?.data) {
    return transfers;
  }

  const myid = userData.id;
  const projects = userData.attributes.projects_1s.data;

  for (const project of projects) {
    if (!project?.attributes?.halukas?.data) {
      continue;
    }

    // Create a lookup map for project users to get names and pics
    const projectUsers = new Map<string, { name: string; pic: string }>();
    if (project.attributes.user_1s?.data) {
      project.attributes.user_1s.data.forEach((u: any) => {
        if (u.id) {
          projectUsers.set(u.id, {
            name: u.attributes?.username || '',
            pic: u.attributes?.profilePic?.data?.attributes?.url || ''
          });
        }
      });
    }

    // Add current user to lookup if not present
    if (myid && !projectUsers.has(myid)) {
      projectUsers.set(myid, {
        name: userData.attributes?.username || '',
        pic: userData.attributes?.profilePic?.data?.attributes?.url || ''
      });
    }

    for (const el of project.attributes.halukas.data) {
      if (!el?.id || !el?.attributes) {
        continue;
      }

      const attrs = el.attributes;
      const sendId = attrs.usersend?.data?.id;
      const recId = attrs.userrecive?.data?.id;

      // Filter: user must be either sender or receiver
      if (sendId === myid || recId === myid) {
        const sendDetails = sendId ? projectUsers.get(sendId) : null;
        const recDetails = recId ? projectUsers.get(recId) : null;
        // A partner rikma's share (PLAN_RIKMA_AS_PARTNER §1.3): paid to the rikma,
        // through the member who holds it for them — nobody yet, until one does.
        const toRikma = !attrs.isSiteShare && attrs.recive_project?.data ? attrs.recive_project.data.attributes?.projectName || '' : null;
        const holderName = attrs.userrecive?.data?.attributes?.username || '';

        transfers.push({
          id: el.id,
          projectId: project.id,
          amount: attrs.amount || 0,
          priority: 1, // Matches 'pl: 1' from tveria

          // Replicated fields from old logic (tveria)
          kind: sendId === myid ? 'send' : 'recive',
          send: sendId,
          recive: recId,

          sendname: sendDetails?.name || '',
          sendpropic: sendDetails?.pic || 'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png',

          resname: toRikma !== null ? [holderName, toRikma].filter(Boolean).join(' · ') : recDetails?.name || holderName,
          toRikma,
          awaitsHolder: toRikma !== null && !recId,
          respropic: recDetails?.pic || 'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png',

          projectName: project.attributes.projectName || '',
          src: project.attributes.profilePic?.data?.attributes?.url || '',

          myid: myid,
          forumId: attrs.forum?.data?.id,
          pendId: el.id,
          chat: attrs.chatre || [],
          // האם הנותן (usersend) אישר שהעביר — נשאב מהשרת (Haluka.senderconf)
          senderconf: attrs.senderconf || false,
          // האם המקבל (userrecive) אישר שקיבל — נשאב מהשרת (Haluka.confirmed)
          confirmed: attrs.confirmed || false,

          // Nested tosplit data if available
          shear: attrs.tosplit?.data?.attributes?.halukas?.data || [],
          hervachti: attrs.tosplit?.data?.attributes?.hervachti || [],
          // The split this transfer came from — a scheduled or agreed-date one ran by
          // itself, with nothing to approve (PLAN_SPLIT_SCHEDULE §3.1).
          splitId: attrs.tosplit?.data?.id ?? null,
          splitTrigger: attrs.tosplit?.data?.attributes?.trigger ?? null,
          splitClosesAt: attrs.tosplit?.data?.attributes?.closesAt ?? null,

          // Processor metadata
          ani: 'vidu',
          azmi: 'vidu'
        });
      }
    }
  }

  return transfers;
}

/**
 * Extract decisions (hachlatot) from GraphQL user data
 *
 * @param userData - Raw GraphQL response data
 * @param opts.includeNotMyTurn - keep the consent kinds (archive/edit, saleClaim)
 *   even when I have already signed the standing round. The heart shows what
 *   awaits *me*, so it stays false there; a focused vote page addresses one
 *   decision by id and must still render it — read-only — for whoever opened
 *   the link, including the member who proposed it.
 * @returns Array of decision data
 *
 * **Validates: Requirements 1.1, 1.4**
 */
export function extractDecisions(
  userData: any,
  opts: { includeNotMyTurn?: boolean } = {}
): DecisionData[] {
  const includeNotMyTurn = opts.includeNotMyTurn === true;
  const decisions: DecisionData[] = [];

  if (!userData?.attributes?.projects_1s?.data) {
    return decisions;
  }

  const projects = userData.attributes.projects_1s.data;

  for (const project of projects) {
    // 1. Process Decisions
    if (project?.attributes?.decisions?.data) {
      const _decs = project.attributes.decisions.data;
      const _saleClaims = _decs.filter(
        (d: any) => d?.attributes?.kind === 'saleClaim'
      );
      if (_saleClaims.length > 0) {
        console.log(
          `[saleClaim][extract] project ${project.id} has ${_decs.length} decision(s); kinds:`,
          _decs.map((d: any) => d?.attributes?.kind),
          `- ${_saleClaims.length} saleClaim(s)`
        );
      }
      for (const decision of project.attributes.decisions.data) {
        if (!decision?.id || !decision?.attributes) continue;

        const kind = decision.attributes.kind || '';
        const vots = decision.attributes.vots || [];

        // Archive/edit proposals (PLAN_OBJECT_ARCHIVAL). Same pipeline as the
        // other decision kinds, with a payload the card needs: which version
        // is on the table, what it costs in hours, and whether approving also
        // ends someone's membership of the rikma.
        if (kind === 'archiveObject' || kind === 'editObject') {
          const memberIds = (project.attributes?.user_1s?.data ?? []).map((u: any) =>
            String(u.id)
          );
          const view = buildArchiveDecisionView(decision, memberIds, String(userData.id));
          if (!view) continue; // malformed proposal — nothing to decide on
          // Only surface it while it is actually my move; once I have signed
          // the standing round the ball is in someone else's court.
          if (!view.myTurn && !includeNotMyTurn) continue;

          decisions.push({
            id: decision.id,
            projectId: project.id,
            decision: 'archObject',
            priority: 10,
            myid: userData.id,
            kind,
            createdAt: decision.attributes.createdAt,
            vots,
            users: vots,
            timegramaId: decision.attributes.timegrama?.data?.id,
            timegramaDate: decision.attributes.timegrama?.data?.attributes?.date,
            archive: view
          } as any);
          continue;
        }

        // Subsistence stipend proposals (PLAN_STIPEND). A pledge is bilateral
        // (funder + recipient); a program is rikma-wide because it raises the
        // rikma's total value and so dilutes everyone. `buildStipendDecisionView`
        // derives which of the two applies, so this branch handles both.
        if (kind === 'stipendProgram' || kind === 'stipendPledge') {
          const memberIds = (project.attributes?.user_1s?.data ?? []).map((u: any) =>
            String(u.id)
          );
          const view = buildStipendDecisionView(decision, memberIds, String(userData.id));
          if (!view) continue; // no terms on the table — nothing to decide on
          // Not my proposal to answer, or I already signed the standing round.
          if (!view.signerIds.includes(String(userData.id))) continue;
          if (!view.myTurn && !includeNotMyTurn) continue;

          decisions.push({
            id: decision.id,
            projectId: project.id,
            decision: 'stipend',
            priority: 10,
            myid: userData.id,
            kind,
            createdAt: decision.attributes.createdAt,
            vots,
            users: vots,
            timegramaId: decision.attributes.timegrama?.data?.id,
            timegramaDate: decision.attributes.timegrama?.data?.attributes?.date,
            stipend: view
          } as any);
          continue;
        }

        // Shop promotions and the rikma's envelope (PLAN_SHOP_PROMOTIONS §3.3).
        // Rikma-wide, counted on the standing round; on the heart only while
        // it is my move.
        if (kind === 'promotion' || kind === 'promoPolicy') {
          const memberIds = (project.attributes?.user_1s?.data ?? []).map((u: any) =>
            String(u.id)
          );
          const timegramaDate = decision.attributes.timegrama?.data?.attributes?.date;
          const view = buildPromoDecisionView(decision, memberIds, String(userData.id), { timegramaDate });
          if (!view) continue; // no version on the table — nothing to decide on
          if (!view.myTurn && !includeNotMyTurn) continue;

          decisions.push({
            id: decision.id,
            projectId: project.id,
            decision: 'promotion',
            priority: 10,
            myid: userData.id,
            kind,
            createdAt: decision.attributes.createdAt,
            vots,
            users: vots,
            timegramaId: decision.attributes.timegrama?.data?.id,
            timegramaDate,
            promo: view,
            memberCount: memberIds.length
          } as any);
          continue;
        }

        // Bilateral sale-holder consent (PLAN_sale_holder_consent). Only two
        // parties (reporter + holder), and it belongs on *my* heart only when
        // it is my turn to respond (I'm a party and haven't signed the standing
        // round yet).
        if (kind === 'saleClaim') {
          const sale = decision.attributes.sale?.data;
          if (!sale) {
            console.warn(
              `[saleClaim][extract] decision ${decision.id} SKIPPED - no linked sale`,
              { decisionId: decision.id, projectId: project.id }
            );
            continue; // malformed claim — nothing to consent to
          }
          const holderId = String(sale.attributes?.users_permissions_user?.data?.id ?? '');
          const reporterId = String(sale.attributes?.reporter?.data?.id ?? '');
          const myid = String(userData.id);
          const isParty = myid === holderId || myid === reporterId;
          const negom = decision.attributes.negom || [];
          const standingOrder = negom.length + 1;
          const iSignedStanding = vots.some(
            (v: any) =>
              String(v.users_permissions_user?.data?.id ?? v.ide ?? '') === myid &&
              Number(v.order) === standingOrder &&
              v.what
          );
          console.log(`[saleClaim][extract] decision ${decision.id}`, {
            myid,
            holderId,
            reporterId,
            isParty,
            negomLen: negom.length,
            standingOrder,
            iSignedStanding,
            holderStatus: sale.attributes?.holderStatus,
            votOrders: vots.map((v: any) => ({
              id: String(v.users_permissions_user?.data?.id ?? v.ide ?? ''),
              order: v.order,
              what: v.what
            }))
          });
          if (!isParty) {
            console.log(
              `[saleClaim][extract] decision ${decision.id} SKIPPED - I am not a party (reporter/holder)`
            );
            continue;
          }
          if (iSignedStanding && !includeNotMyTurn) {
            console.log(
              `[saleClaim][extract] decision ${decision.id} SKIPPED - I already signed standing round ${standingOrder}; waiting on the other side`
            );
            continue; // waiting on the other side, not my move
          }
          console.log(
            `[saleClaim][extract] decision ${decision.id} → PUSHED to my heart (my turn, round ${standingOrder})`
          );

          const lastNegom = negom.length > 0 ? negom[negom.length - 1] : null;
          decisions.push({
            id: decision.id,
            projectId: project.id,
            decision: 'saleClaim',
            priority: 10,
            myid,
            kind: 'saleClaim',
            createdAt: decision.attributes.createdAt,
            vots,
            users: vots,
            timegramaId: decision.attributes.timegrama?.data?.id,
            timegramaDate: decision.attributes.timegrama?.data?.attributes?.date,
            // saleClaim-specific payload for the card + negotiation drawer.
            saleClaim: {
              saleId: String(sale.id),
              holderId,
              reporterId,
              iAmHolder: myid === holderId,
              iAmReporter: myid === reporterId,
              standingOrder,
              negom,
              holderName: sale.attributes?.users_permissions_user?.data?.attributes?.username ?? '',
              reporterName: sale.attributes?.reporter?.data?.attributes?.username ?? '',
              productName: sale.attributes?.matanot?.data?.attributes?.name ?? '',
              current: {
                unit: sale.attributes?.unit,
                in: sale.attributes?.in,
                startDate: sale.attributes?.startDate,
                finishDate: sale.attributes?.finishDate,
                note: sale.attributes?.note ?? null
              },
              // The version currently on the table (last negom round, or the
              // original sale values for round 1).
              standing: lastNegom
                ? {
                    hm: lastNegom.hm,
                    price: lastNegom.price,
                    kindOf: lastNegom.kindOf,
                    sqadualed: lastNegom.sqadualed,
                    sqadualedf: lastNegom.sqadualedf,
                    notes: lastNegom.notes ?? null
                  }
                : {
                    hm: sale.attributes?.unit,
                    price:
                      sale.attributes?.unit && Number(sale.attributes.unit) !== 0
                        ? Number(sale.attributes.in) / Number(sale.attributes.unit)
                        : sale.attributes?.in,
                    kindOf: null,
                    sqadualed: sale.attributes?.startDate,
                    sqadualedf: sale.attributes?.finishDate,
                    notes: sale.attributes?.note ?? null
                  }
            }
          } as any);
          continue;
        }

        decisions.push({
          id: decision.id,
          projectId: project.id,
          decision: kind,
          priority: 10,
          myid: userData.id,
          // Additional fields
          kind,
          createdAt: decision.attributes.createdAt,
          vots,
          users: vots, // normalize for processor
          timegramaId: decision.attributes.timegrama?.data?.id,
          timegramaDate: decision.attributes.timegrama?.data?.attributes?.date,
          newpic: decision.attributes.newpic?.data?.attributes?.url, // Matches hachla logic extracting url
          newpicid: decision.attributes.newpic?.data?.id,
          // What a tool or a site asked says its own name; every other kind is named by its label.
          // Until a first member approves it, running out of time decides nothing: no deadline to show.
          ...(kind === 'question'
            ? { name: decision.attributes.decisionName ?? '', ...(vots.some((v: any) => v.what) ? {} : { timegramaDate: undefined }) }
            : {})
        });
      }
    }

    // 2. Requests to receive one of the rikma's services (askwant, D2 /
    // TIMEGRAMA_REMINDERS R2). Taking a customer on needs one member's yes, so
    // each open request is a vote card; `addVote` type 'askwant' answers it.
    // A service that is not published (or was archived) cannot be joined, so
    // its requests have nothing to vote on.
    for (const aw of project?.attributes?.askwants?.data ?? []) {
      if (!aw?.id || !aw?.attributes) continue;
      const sheirut = aw.attributes.sheirut?.data;
      if (!sheirut || sheirut.attributes?.isApruved !== true || sheirut.attributes?.archived === true) continue;
      const vots = aw.attributes.vots || [];
      const clock = aw.attributes.timegrama?.data;
      decisions.push({
        id: aw.id,
        projectId: project.id,
        decision: 'askwants',
        priority: 10,
        myid: userData.id,
        kind: 'askwants',
        askwant: {
          requesterId: aw.attributes.users_permissions_user?.data?.id ?? null,
          requesterName: aw.attributes.users_permissions_user?.data?.attributes?.username ?? '',
          sheirutName: sheirut.attributes?.name ?? '',
          sheirutDescrip: sheirut.attributes?.descrip ?? ''
        },
        createdAt: aw.attributes.createdAt,
        vots,
        users: vots,
        timegramaId: clock?.id,
        // A clock that already ran out has no deadline to count down to; the
        // first yes on it opens a fresh one.
        timegramaDate: clock?.attributes?.done === true ? undefined : clock?.attributes?.date
      } as any);
    }

    // 3. Process Service Requests (Sheirut Pends)
    /*
    if (project?.attributes?.sheirutpends?.data) {
      for (const sp of project.attributes.sheirutpends.data) {
        if (!sp?.id || !sp?.attributes) continue;

        decisions.push({
          id: sp.id,
          projectId: project.id,
          decision: 'sheirutpends', // Differentiate/Group under decisions
          priority: 10,
          myid: userData.id,
          // Additional fields
          kind: 'sheirutpends',
          spdata: sp.attributes,
          createdAt: sp.attributes.createdAt,
          vots: sp.attributes.vots || [],
          users: sp.attributes.vots || [], // normalize
          timegramaId: sp.attributes.timegrama?.data?.id,
          timegramaDate: sp.attributes.timegrama?.data?.attributes?.date
        });
      }
    }
    */
  }

  return decisions;
}

/**
 * Extract resource suggestions (huca) from GraphQL user data
 * 
 * @param userData - Raw GraphQL response data
 * @returns Array of resource suggestion data
 * 
 * **Validates: Requirements 1.1, 1.4**
 */
/**
 * Append the candidate's own pending resource offers (Askms) that no suggestion
 * row surfaced — a self-nominated resource, or any external offer whose
 * open_mashaabim has no match record / sps-walk hit. Without this the candidate
 * has NO lev card for their pending offer: no chat, no view of the rikma's
 * counter (B2). Mirrors the mission-side askedMissionsFromAsks merge.
 *
 * Entries are pushed with `already: true` (it's a pending application, not an
 * open suggestion) and carry myAskId / myRound so the huca card's existing
 * chat + accept/counter flows work unchanged.
 */
function appendMyPendingAskmEntries(
  userData: any,
  huca: ResourceSuggestionData[],
  seenOmIds: Set<string>
): void {
  const mySpById = new Map<string, any>();
  for (const sp of userData?.attributes?.sps?.data || []) {
    if (sp?.id) mySpById.set(String(sp.id), sp?.attributes);
  }

  for (const askm of userData?.attributes?.askms?.data || []) {
    const attrs = askm?.attributes;
    const om = attrs?.open_mashaabim?.data;
    if (!om?.id || !om.attributes) continue;
    // Member self-proposals live in the member view (askedm cards), not here.
    if (attrs.isSelfProposal === true) continue;
    const omId = String(om.id);
    if (seenOmIds.has(omId)) continue;

    const project = attrs.project?.data;
    if (!project) continue;
    seenOmIds.add(omId);

    const omAttrs = om.attributes;
    const projectAttrs = project.attributes ?? {};
    const spId = attrs.sp?.data?.id ? String(attrs.sp.data.id) : '';
    const latest = attrs.nego_mashes?.data?.[0]?.attributes ?? null;

    huca.push({
      id: om.id,
      projectId: project.id,
      projectName: projectAttrs.projectName,
      srcb:
        projectAttrs.profilePic?.data?.attributes?.formats?.thumbnail?.url ||
        projectAttrs.profilePic?.data?.attributes?.url,

      mashname: omAttrs.name,
      price: omAttrs.price,
      easy: omAttrs.easy,
      kindOf: omAttrs.kindOf,
      spnot: omAttrs.spnot,
      descrip: omAttrs.descrip,
      sqadualed: omAttrs.sqadualed,
      sqadualedf: omAttrs.sqadualedf,
      sqedualed: omAttrs.sqadualed,
      sqedualedf: omAttrs.sqadualedf,

      recurring: omAttrs.recurring === true,
      cycleSize: omAttrs.cycleSize ?? 1,
      location: omAttrs.location ?? null,

      hm: omAttrs.hm,
      myp: spId ? mySpById.get(spId)?.myp : undefined,
      mySp: spId ? mySpById.get(spId) ?? null : null,
      oid: spId,
      declineddarra: [],
      already: true,
      alreadyAsked: true,
      priority: 6,

      ani: 'huca',
      azmi: 'hazaa',

      myAskId: askm.id,
      myAskUsers: attrs.vots || [],
      myRoundProposedBy: byGiver(latest) ? 'candidate' : (latest?.proposedBy ?? null),
      myOrdern: latest?.ordern ?? 0,
      myRound: latest,
      myRounds: attrs.nego_mashes?.data ?? [],

      // Self-nomination badge / withdraw (PLAN_SELF_NOMINATION §4.2)
      source: omAttrs.source,

      openMashaabimId: om.id,
      spId
    });
  }
}

export function extractResourceSuggestions(userData: any): ResourceSuggestionData[] {
  const huca: ResourceSuggestionData[] = [];

  if (!userData?.attributes?.sps?.data) {
    // No sps to walk — but the candidate's own pending offers must still surface.
    appendMyPendingAskmEntries(userData, huca, new Set());
    return huca;
  }

  // Get all declined suggestions IDs for filtering (handled partly in loop)
  // Replicating logic: declineddarra per SP

  const sps = userData.attributes.sps.data;

  // Lookup the candidate's own pending Askm per open resource, so a suggestion the
  // candidate already applied to can surface the rikma's latest response (Path B2).
  const myAskmByOm = new Map<string, any>();
  for (const askm of (userData.attributes.askms?.data || [])) {
    const omId = askm?.attributes?.open_mashaabim?.data?.id;
    if (omId) myAskmByOm.set(String(omId), askm);
  }

  for (const sp of sps) {
    if (!sp?.attributes?.mashaabim?.data?.attributes?.open_mashaabims?.data) {
      continue;
    }

    // Check if open_mashaabims exists
    const omList = sp.attributes.mashaabim.data.attributes.open_mashaabims.data;
    if (omList.length === 0) continue;

    const myp = sp.attributes.myp;
    const spId = sp.id;

    for (const om of omList) {
      if (!om?.id || !om?.attributes) continue;

      const omAttrs = om.attributes;
      const project = omAttrs.project?.data;

      if (!project) continue; // Must have project

      const projectAttrs = project.attributes;

      // Check declined list
      const declineds = omAttrs.declinedsps?.data?.map((d: any) => d.id) || [];

      // If NOT declined (logic: !declineddarra.includes(id)) - ID of open_mashaabim or SP?
      // Old code: declineddarra.includes(om[t].id) where declineddarra = x.declinedsps.data.map(c=>c.id)
      // Wait, declinedsps relate to SPs or OM IDs?
      // "declineddarra = x.declinedsps.data.map((c) => c.id)" -> X is om[t].attributes. So 'declinedsps' is a relation on OM.
      // Logic: if (!declineddarra.includes(om[t].id))... wait, declineddarra are IDs from declinedsps.
      // If OM ID is in its OWN declined list? That seems circular unless declinedsps points to OTHER entities (maybe SPs?).
      // Let's assume the old code meant "If THIS SP ID is not in the declined list of the suggestion".
      // But old code: "declineddarra.includes(y.mashaabim.data.attributes.open_mashaabims.data[t].id)"
      // This literally checks if the OM ID is in the list of IDs derived from... declinedsps relation of THAT SAME OM.
      // It implies declinedsps might hold IDs of... something else?
      // Let's implement strict translation: declinedsps returns objects with IDs.
      // If the *current* OM ID is in that list... which is weird.
      // BUT, maybe declinedsps is a relation to *User* or *SP*? 
      // If it's a relation to SPs (Service Providers/Users), then we should check if *our* SP ID is in it.

      // Let's look at old code:
      // declineddarra = x.declinedsps.data.map((c) => c.id);
      // if (!declineddarra.includes(omData[t].id)) ...
      // This looks like it checks if the OM ID itself is in 'declinedsps'.
      // This implies 'declinedsps' contains OM entities? Or maybe it's a list of blocked/declined items.
      // Wait, if it checks `omData[t].id` (the ID of the suggestion being iterated), it filters it out if found.
      // So if 'declinedsps' relation on OM contains ITSELF? Unlikely.

      // More likely interpretation:
      // "declineds" is a list of SPs (User personas) that declined this resource.
      // The verification `includes(omId)` is suspicious. 
      // Maybe it meant: `!declineddarra.includes(currentSpId)`?
      // Re-reading user request code:
      // `const declineddarra = x.declinedsps.data.map((c) => c.id);`
      // `if (!declineddarra.includes(y.mashaabim.data.attributes.open_mashaabims.data[t].id))`
      // Where `y` is the user's SP. 
      // It compares the ID of the OM (open_mashaabims[t].id) against the IDs in `declinedsps`.
      // If `declinedsps` holds *other* OMs, then it checks if THIS OM is in the declined list.
      // We will preserve this logic exactly as written for now.

      const declinedIds = declineds; // Array of IDs

      if (!declinedIds.includes(om.id)) {
        huca.push({
          id: om.id,
          projectId: project.id,
          projectName: projectAttrs.projectName,
          srcb: projectAttrs.profilePic?.data?.attributes?.formats?.thumbnail?.url || projectAttrs.profilePic?.data?.attributes?.url,

          mashname: omAttrs.name,
          price: omAttrs.price,
          easy: omAttrs.easy,
          kindOf: omAttrs.kindOf,
          spnot: omAttrs.spnot,
          descrip: omAttrs.descrip,
          // Strapi field is `sqadualed`/`sqadualedf` (start/end). Expose under the
          // `sqadualed*` keys the cards read; keep the legacy `sqedualed*` keys
          // populated from the same source for any older consumers.
          sqadualed: omAttrs.sqadualed,
          sqadualedf: omAttrs.sqadualedf,
          sqedualed: omAttrs.sqadualed,
          sqedualedf: omAttrs.sqadualedf,

          // Recurring expense terms (open-ended monthly/yearly cost, approved
          // each cycle). Copied onto the OpenMashaabim at pmash approval.
          recurring: omAttrs.recurring === true,
          cycleSize: omAttrs.cycleSize ?? 1,
          location: omAttrs.location ?? null,

          hm: omAttrs.hm,
          myp: myp,
          mySp: sp.attributes,
          oid: spId,
          declineddarra: declinedIds,
          already: false,
          priority: 6,

          // Additional fields
          ani: 'huca', // Identifiers for processor/UI
          azmi: 'hazaa',

          // Candidate's own pending application + rikma's latest response (Path B2).
          myAskId: myAskmByOm.get(String(om.id))?.id,
          myAskUsers: myAskmByOm.get(String(om.id))?.attributes?.vots || [],
          myRoundProposedBy: byGiver(myAskmByOm.get(String(om.id))?.attributes?.nego_mashes?.data?.[0]?.attributes)
            ? 'candidate'
            : (myAskmByOm.get(String(om.id))?.attributes?.nego_mashes?.data?.[0]?.attributes?.proposedBy ?? null),
          myOrdern:
            myAskmByOm.get(String(om.id))?.attributes?.nego_mashes?.data?.[0]?.attributes?.ordern ?? 0,
          // Full latest round (terms the candidate / rikma actually proposed), so the
          // resource suggestion card can show the candidate their own counter-offer
          // rather than only the rikma's baseline resource terms.
          myRound:
            myAskmByOm.get(String(om.id))?.attributes?.nego_mashes?.data?.[0]?.attributes ?? null,
          myRounds: myAskmByOm.get(String(om.id))?.attributes?.nego_mashes?.data ?? [],

          // Pass raw attrs if needed
          openMashaabimId: om.id,
          spId: spId
        });
      }
    }
  }

  // Surface my pending offers (incl. self-nominated resources) that the
  // sps → mashaabim walk could not reach.
  appendMyPendingAskmEntries(userData, huca, new Set(huca.map((h) => String(h.id))));

  return huca;
}

/**
 * Build lev resource suggestions (huca) from precomputed match-suggestion
 * records (qid 212levResourceMatchSuggestions) instead of walking
 * sps → mashaabim → open_mashaabims client-side.
 *
 * The user's own sp (myp price + sp id) is looked up from the main user data
 * (query 83 sps block) by the shared mashaabim id, and the candidate's pending
 * Askm state is merged exactly like extractResourceSuggestions does, so the
 * resulting objects are drop-in replacements.
 *
 * @param matchRecords - matchSuggestions.data array from qid 212
 * @param userData - Raw user data from query 83 (sps / askms)
 */
export function buildResourceSuggestionsFromMatchRecords(
  matchRecords: any[],
  userData: any
): ResourceSuggestionData[] {
  const huca: ResourceSuggestionData[] = [];
  if (!Array.isArray(matchRecords)) matchRecords = [];

  // My sp per mashaabim id (for myp / oid on the card)
  const spByMashaabim = new Map<string, any>();
  for (const sp of (userData?.attributes?.sps?.data || [])) {
    const mashId = sp?.attributes?.mashaabim?.data?.id;
    if (mashId) spByMashaabim.set(String(mashId), sp);
  }

  // My pending Askm per open resource (Path B2 — same merge as legacy)
  const myAskmByOm = new Map<string, any>();
  for (const askm of (userData?.attributes?.askms?.data || [])) {
    const omId = askm?.attributes?.open_mashaabim?.data?.id;
    if (omId) myAskmByOm.set(String(omId), askm);
  }

  const seen = new Set<string>();

  for (const record of matchRecords) {
    const om = record?.attributes?.open_mashaabim?.data;
    if (!om?.id || !om.attributes) continue;
    const omId = String(om.id);
    if (seen.has(omId)) continue;

    const omAttrs = om.attributes;
    const project = omAttrs.project?.data;
    // A needed resource may also come from a wish (concierge) or a demand
    // pool (maagad) instead of a rikma (PLAN_HUB_LEV_DEMAND_SYNC r2) — keep
    // those; drop only records with no identifiable source at all.
    const ratsonNode = omAttrs.ratson?.data;
    const maagadNode = omAttrs.maagad?.data;
    if (!project && !ratsonNode && !maagadNode && omAttrs.source !== 'concierge') continue;

    const mashId = omAttrs.mashaabim?.data?.id ? String(omAttrs.mashaabim.data.id) : null;
    const mySp = mashId ? spByMashaabim.get(mashId) : undefined;
    const spId = mySp?.id;
    const declinedIds = omAttrs.declinedsps?.data?.map((d: any) => d.id) || [];

    // My sp was declined by the rikma → not a live suggestion for me
    if (spId && declinedIds.map(String).includes(String(spId))) continue;

    // Self-nominated resources surface only for their author (PLAN_SELF_NOMINATION §4.3).
    if (omAttrs.source === 'selfNomination' && !myAskmByOm.has(omId)) continue;

    seen.add(omId);
    const projectAttrs = project?.attributes;
    const myAskm = myAskmByOm.get(omId);

    huca.push({
      id: om.id,
      projectId: project?.id ?? '',
      projectName: projectAttrs?.projectName,
      srcb: projectAttrs?.profilePic?.data?.attributes?.formats?.thumbnail?.url || projectAttrs?.profilePic?.data?.attributes?.url,

      // Source identity for project-less needs (wish / demand pool)
      source: omAttrs.source,
      ratsonId: ratsonNode?.id,
      ratsonName: ratsonNode?.attributes?.name,
      maagadId: maagadNode?.id,
      maagadName: maagadNode?.attributes?.name,

      mashname: omAttrs.name,
      price: omAttrs.price,
      easy: omAttrs.easy,
      kindOf: omAttrs.kindOf,
      spnot: omAttrs.spnot,
      descrip: omAttrs.descrip,
      sqadualed: omAttrs.sqadualed,
      sqadualedf: omAttrs.sqadualedf,
      sqedualed: omAttrs.sqadualed,
      sqedualedf: omAttrs.sqadualedf,

      recurring: omAttrs.recurring === true,
      cycleSize: omAttrs.cycleSize ?? 1,
      location: omAttrs.location ?? null,

      hm: omAttrs.hm,
      myp: mySp?.attributes?.myp,
      mySp: mySp?.attributes ?? null,
      oid: spId,
      declineddarra: declinedIds,
      already: false,
      priority: 6,

      ani: 'huca',
      azmi: 'hazaa',

      myAskId: myAskm?.id,
      myAskUsers: myAskm?.attributes?.vots || [],
      myRoundProposedBy: byGiver(myAskm?.attributes?.nego_mashes?.data?.[0]?.attributes)
        ? 'candidate'
        : (myAskm?.attributes?.nego_mashes?.data?.[0]?.attributes?.proposedBy ?? null),
      myOrdern: myAskm?.attributes?.nego_mashes?.data?.[0]?.attributes?.ordern ?? 0,
      myRound: myAskm?.attributes?.nego_mashes?.data?.[0]?.attributes ?? null,
      myRounds: myAskm?.attributes?.nego_mashes?.data ?? [],

      // (`source` is already set above — it drives both the wish/maagad
      // identity and the self-nomination badge, PLAN_SELF_NOMINATION §4.2.)

      // The date-overlap line (PLAN_RESOURCE_CALENDAR §6.4). Null whenever the
      // holder's window already covers the request, so the card stays quiet.
      dateMatch: dateMatchFrom(record?.attributes?.matchedOn, omAttrs, mySp?.attributes),

      openMashaabimId: om.id,
      spId: spId
    });
  }

  // Surface my pending offers (incl. self-nominated resources) that have no
  // stored match record — otherwise the candidate has no card, no chat, no
  // view of the rikma's counter.
  appendMyPendingAskmEntries(userData, huca, seen);

  return huca;
}

/**
 * Extract asked resources (askedResources) - askms resource requests you've received
 * These come from askms in projects
 * 
 * @param userData - Raw GraphQL response data
 * @returns Array of asked resource data
 * 
 * **Validates: Requirements 1.1, 1.4**
 */
export function extractAskedResources(userData: any): AskedResourceData[] {
  const askedResources: AskedResourceData[] = [];

  if (!userData?.attributes?.projects_1s?.data) {
    return askedResources;
  }

  const projects = userData.attributes.projects_1s.data;

  for (const project of projects) {
    if (!project?.attributes?.askms?.data) {
      continue;
    }

    for (const askm of project.attributes.askms.data) {
      if (!askm?.id || !askm?.attributes) {
        continue;
      }

      const askAttributes = askm.attributes;
      const openMashaabimAttrs = askAttributes.open_mashaabim?.data?.attributes || {};
      const pmashAttrs         = askAttributes.pmash?.data?.attributes || {};
      const spAttrs            = askAttributes.sp?.data?.attributes || {};
      const spUserData         = spAttrs.users_permissions_user?.data;
      const spUserAttrs        = spUserData?.attributes || {};

      // For Scenario 2 (isSelfProposal), users_permissions_user is NOT set on the askm —
      // the proposer identity lives on the linked `sp`.
      const userAttrs = askAttributes.users_permissions_user?.data?.attributes || {};
      const userId    = askAttributes.users_permissions_user?.data?.id || spUserData?.id || '';

      // Prefer pmash data (actual resource) over open_mashaabim (the open need template)
      // when both exist. For Scenario 2, pmash is the only source; omData is empty.
      const omData = {
        name:      pmashAttrs.name      || openMashaabimAttrs.name      || '',
        descrip:   pmashAttrs.descrip   || openMashaabimAttrs.descrip   || '',
        spnot:     pmashAttrs.spnot     || openMashaabimAttrs.spnot     || '',
        price:     pmashAttrs.price     || openMashaabimAttrs.price     || 0,
        easy:      pmashAttrs.easy      || openMashaabimAttrs.easy      || '',
        hm:        pmashAttrs.hm        || openMashaabimAttrs.hm        || '',
        kindOf:    pmashAttrs.kindOf    || openMashaabimAttrs.kindOf    || '',
        sqadualed: pmashAttrs.sqadualed || openMashaabimAttrs.sqadualed || '',
        // End date + recurring terms. Prefer the (possibly negotiated) pmash; the
        // pmash is the live source of truth that the recurring engine reads from.
        sqadualedf: pmashAttrs.sqadualedf || openMashaabimAttrs.sqadualedf || '',
        recurring:  pmashAttrs.recurring ?? openMashaabimAttrs.recurring ?? false,
        cycleSize:  pmashAttrs.cycleSize ?? openMashaabimAttrs.cycleSize ?? 1,
      };

      // Profile pic: prefer the askm's own users_permissions_user, fall back to sp owner
      const profilePic =
        userAttrs?.profilePic?.data?.attributes?.formats?.thumbnail?.url ||
        userAttrs?.profilePic?.data?.attributes?.url ||
        spUserAttrs?.profilePic?.data?.attributes?.formats?.thumbnail?.url ||
        spUserAttrs?.profilePic?.data?.attributes?.url || '';

      // Username: prefer askm user, fall back to sp owner
      const resolvedUsername = userAttrs.username || spUserAttrs.username || '';

      const projectAttrs = project.attributes;

      askedResources.push({
        id: askm.id,
        projectId: project.id,
        uid: userId,
        username: resolvedUsername,
        requestType: 'askm',
        priority: 2,
        // Core display info (merged from pmash + open_mashaabim)
        src: profilePic,
        price: omData.price,
        easy: omData.easy,
        spnot: omData.spnot,
        descrip: omData.descrip,
        hm: omData.hm,
        myp: spAttrs.myp || 0,
        pics: spAttrs.pics ?? null,
        kindOf: omData.kindOf,
        // What is recorded if this is approved as it stands — the last round over the
        // offer, from the same function the books use ($lib/resources/value) — and the
        // number each side named.
        standing: applicationTerms({
          sp: spAttrs,
          open: askAttributes.open_mashaabim?.data?.attributes,
          pmash: pmashAttrs,
          round: lastRound(askAttributes.nego_mashes?.data)
        }),
        ...sidesOf({
          open: askAttributes.open_mashaabim?.data?.attributes ?? pmashAttrs,
          sp: spAttrs,
          rounds: askAttributes.nego_mashes?.data
        }),
        spid: askAttributes.sp?.data?.id,
        deadline: omData.sqadualed,
        sqadualedf: omData.sqadualedf,
        recurring: omData.recurring === true,
        cycleSize: omData.cycleSize ?? 1,
        // Past cycles the proposer paid, signed with this request
        // ($lib/recurring/backfill): on the pmash of a self-proposal, on the
        // open resource when it was offered to another member.
        backfill: pmashAttrs.backfill ?? askAttributes.open_mashaabim?.data?.attributes?.backfill ?? null,
        openName: omData.name,
        omid: askAttributes.open_mashaabim?.data?.id,
        pmashId: askAttributes.pmash?.data?.id,
        askId: askm.id,
        // Voting and user info
        users: askAttributes.vots || [],
        name: omData.name,  // merged: pmash.name ?? open_mashaabim.name
        projectName: projectAttrs.projectName || '',
        noof: (project.attributes.user_1s?.data?.length || 0),
        src2: projectAttrs?.profilePic?.data?.attributes?.url ||
          'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png',
        myid: userData.id,
        pid: project.attributes.user_1s?.data?.map((u: any) => u.id) || [],
        ani: 'askedm',
        azmi: 'ziruf',
        // A resource offered TO a member carries no Sp until they choose what
        // they bring (docs/done/PLAN_RESOURCE_ASSIGNMENT.md). Their own card
        // asks them to; the others' cards say whom it waits for.
        assignedOffer: !askAttributes.sp?.data?.id && !askAttributes.isSelfProposal,
        awaitingMyResource:
          !askAttributes.sp?.data?.id &&
          !askAttributes.isSelfProposal &&
          String(userId) !== '' &&
          String(userId) === String(userData.id),
        omMashaabimId: openMashaabimAttrs.mashaabim?.data?.id ?? null,
        // Self-proposal flags (set by createResource when a project member self-assigns)
        isSelfProposal: askAttributes.isSelfProposal ?? false,
        pendingMainVote: askAttributes.pendingMainVote ?? false,
        // Additional fields for compatibility
        createdAt: askAttributes.createdAt,
        chat: askAttributes.chat || [],
        // What the candidate wrote with the request, shown on the card.
        openingMessage: askmOpening(askAttributes.chat, userId),
        vots: askAttributes.vots || [],
        timegramaId: askAttributes.timegrama?.data?.id,
        timegramaDate: askAttributes.timegrama?.data?.attributes?.date,
        timegramaDone: askAttributes.timegrama?.data?.attributes?.done,
        // Resource negotiation rounds (NegoMash, latest first) + current max round.
        // Exposed under `negopendmissions`/`orderon` to match reqtom's generic prop names.
        negopendmissions: askAttributes.nego_mashes?.data || [],
        orderon: (askAttributes.nego_mashes?.data || []).reduce(
          (m: number, r: any) => Math.max(m, Number(r.attributes?.ordern ?? 0)),
          0
        ),
        spData: askAttributes.sp?.data?.attributes,
        openMashaabimData: askAttributes.open_mashaabim?.data?.attributes,
        userAttributes: userAttrs
      });
    }
  }

  return askedResources;
}
/**
 * Extract product requests (sheirutpends) from GraphQL user data
 * 
 * @param userData - Raw GraphQL response data
 * @returns Array of product request data
 */
export function extractProductRequests(userData: any): ProductRequestData[] {
  const requests: ProductRequestData[] = [];

  if (!userData?.attributes?.projects_1s?.data) {
    return requests;
  }

  const projects = userData.attributes.projects_1s.data;

  for (const project of projects) {
    if (!project?.attributes?.sheirutpends?.data) {
      continue;
    }

    for (const req of project.attributes.sheirutpends.data) {
      if (!req?.id || !req?.attributes) {
        continue;
      }
      console.log(req, "req");
      const attrs = req.attributes;
      const sheirut = attrs.sheirut?.data?.attributes;
      const firstMatana = attrs.matanots?.data?.[0]?.attributes;
      const requester = attrs.users_permissions_user?.data;

      requests.push({
        id: req.id,
        projectId: project.id,
        projectName: project.attributes.projectName,
        projectSrc: project.attributes.profilePic?.data?.attributes?.url,

        // Requester
        userId: requester?.id || '',
        ...nameFieldsOf(requester?.attributes), username: requester?.attributes?.username || '',
        userSrc: requester?.attributes?.profilePic?.data?.attributes?.url,

        // Details
        name: firstMatana?.name || sheirut?.name || '',
        descrip: firstMatana?.desc || sheirut?.descrip || '',
        price: attrs.price || firstMatana?.price || 0,
        quant: attrs.quant || firstMatana?.quant || 0,
        total: attrs.total || 0,
        // A product request with no price is priced by quote: the shop names it
        // on the request page (PLAN_CONCIERGE_LOCAL_PROVIDERS §6). A service
        // proposal carries `sheirut` and never had a price.
        openPrice: attrs.price == null && !sheirut,
        kindOf: firstMatana?.kindOf || sheirut?.kindOf || '',
        pricingMode: firstMatana?.pricingMode,
        src: firstMatana?.pic?.data?.attributes?.url,
        startDate: attrs.startDate,
        finishDate: attrs.finnishDate,

        // Metadata
        vots: attrs.votes?.data?.map((v: any) => ({
          id: v.id,
          what: v.attributes?.what,
          order: v.attributes?.order,
          why: v.attributes?.why,
          users_permissions_user: v.attributes?.users_permissions_user
        })) || [],
        createdAt: attrs.createdAt,
        myid: userData.id,

        // Forum / chat
        forumId: attrs.forum?.data?.id || null,

        // Relations
        sheirutId: attrs.sheirut?.data?.id,
        matanots: attrs.matanots?.data || [],
        timegramaId: attrs.timegrama?.data?.id,
        timegramaDate: attrs.timegrama?.data?.attributes?.date,

        // Processor metadata
        ani: 'sheirutp',
        azmi: 'sheirutp'
      });
    }
  }

  return requests;
}

/**
 * Helper to map raw sheirut data to SaleData structure
 */
export function mapSaleData(sheirut: any, projectId: string, userData: any, mode: 'sale' | 'buy'): SaleData {
  const attrs = sheirut.attributes;
  // Several people may pay for one deal (PLAN_GROUP_BUYERS): each of them follows their own
  // transfer, and the seller the one that still waits, with whoever sent it.
  const customers = attrs.users_permissions_users?.data ?? [];
  const transfers = attrs.halukas?.data ?? [];
  const senderOf = (h: any) => String(h?.attributes?.usersend?.data?.id ?? '');
  const halukaData =
    customers.length < 2
      ? transfers[0]
      : mode === 'buy'
        ? transfers.find((h: any) => senderOf(h) === String(userData.id))
        : (transfers.find((h: any) => h.attributes?.confirmed !== true) ?? transfers[0]);
  const shown = mode === 'buy' ? String(userData.id) : senderOf(halukaData);
  const customer = customers.find((u: any) => String(u.id) === shown) || customers[0];
  const firstMatana = attrs.matanots?.data?.[0]?.attributes;
  const productId = attrs.matanot?.data?.id ?? attrs.matanots?.data?.[0]?.id;
  const forumData = attrs.forums?.data?.[0];

  // Extract iCanGetMonay users (manyToMany - array)
  const iCanGetMonayData = attrs.iCanGetMonay?.data;
  const iCanGetMonay = Array.isArray(iCanGetMonayData)
    ? iCanGetMonayData.map((u: any) => ({
        id: u.id,
        ...nameFieldsOf(u.attributes), username: u.attributes?.username || '',
        profilePic: u.attributes?.profilePic?.data?.attributes?.url
      }))
    : iCanGetMonayData
      ? [{ id: iCanGetMonayData.id, ...nameFieldsOf(iCanGetMonayData.attributes), username: iCanGetMonayData.attributes?.username || '', profilePic: iCanGetMonayData.attributes?.profilePic?.data?.attributes?.url }]
      : [];

  // Extract iTransferedTo user (from sheirut field, fallback)
  const iTransferedToUser = attrs.iTransferedTo?.data;
  const iTransferedToFromSheirut = iTransferedToUser ? {
    id: iTransferedToUser.id,
    ...nameFieldsOf(iTransferedToUser.attributes), username: iTransferedToUser.attributes?.username || '',
    profilePic: iTransferedToUser.attributes?.profilePic?.data?.attributes?.url
  } : undefined;

  // Extract haluka (sheirut money transfer tracking)
  const halukaId = halukaData?.id ? String(halukaData.id) : null;
  const halukaAttrs = halukaData?.attributes;
  const halukaForumId = halukaAttrs?.forum?.data?.id ? String(halukaAttrs.forum.data.id) : null;
  const senderconf = halukaAttrs?.senderconf || false;
  const halukaConfirmed = halukaAttrs?.confirmed || false;
  const halukaReceiverData = halukaAttrs?.userrecive?.data;
  const iTransferedTo = halukaReceiverData
    ? {
        id: halukaReceiverData.id,
        ...nameFieldsOf(halukaReceiverData.attributes), username: halukaReceiverData.attributes?.username || '',
        profilePic: halukaReceiverData.attributes?.profilePic?.data?.attributes?.url
      }
    : iTransferedToFromSheirut;

  // Site-share income: the platform rikma receives one transfer Haluka per
  // contributing member (giver → chosen volunteer). Surface them ALL so each
  // pair confirms the money moved via SheirutHalukaCard (vs. a normal sale,
  // which only ever has a single haluka above).
  const transferHalukas = (attrs.halukas?.data || []).map((h: any) => {
    const ha = h.attributes || {};
    const send = ha.usersend?.data;
    const recv = ha.userrecive?.data;
    return {
      id: String(h.id),
      amount: ha.amount ?? null,
      senderconf: ha.senderconf || false,
      confirmed: ha.confirmed || false,
      forumId: ha.forum?.data?.id ? String(ha.forum.data.id) : null,
      sender: send
        ? {
            id: String(send.id),
            ...nameFieldsOf(send.attributes), username: send.attributes?.username || '',
            profilePic: send.attributes?.profilePic?.data?.attributes?.url
          }
        : null,
      receiver: recv
        ? {
            id: String(recv.id),
            ...nameFieldsOf(recv.attributes), username: recv.attributes?.username || '',
            profilePic: recv.attributes?.profilePic?.data?.attributes?.url
          }
        : null
    };
  });

  // Extract weFinnish votes
  const weFinnish = attrs.weFinnish?.data?.map((v: any) => ({
    id: v.id,
    what: v.attributes?.what,
    order: v.attributes?.order,
    why: v.attributes?.why,
    users_permissions_user: v.attributes?.users_permissions_user
  })) || [];

  // Extract forum messages
  const messages = forumData?.attributes?.messages?.data?.map((m: any) => ({
    id: m.id,
    content: m.attributes?.content,
    createdAt: m.attributes?.createdAt,
    userId: m.attributes?.users_permissions_user?.data?.id,
    ...nameFieldsOf(m.attributes?.users_permissions_user?.data?.attributes), username: m.attributes?.users_permissions_user?.data?.attributes?.username,
    userPic: m.attributes?.users_permissions_user?.data?.attributes?.profilePic?.data?.attributes?.url
  })) || [];

  // Fetch project details either from param or nested data
  const projectInfo = attrs.project?.data;
  const projectName = projectInfo?.attributes?.projectName || userData.attributes?.projects_1s?.data?.find((p: any) => p.id === projectId)?.attributes?.projectName;
  const projectSrc = projectInfo?.attributes?.profilePic?.data?.attributes?.url || userData.attributes?.projects_1s?.data?.find((p: any) => p.id === projectId)?.attributes?.profilePic?.data?.attributes?.url;

  return {
    id: sheirut.id,
    projectId: projectId,
    projectName: projectName,
    projectSrc: projectSrc,
    currency: projectInfo?.attributes?.currencyCode ?? userData.attributes?.projects_1s?.data?.find((p: any) => p.id === projectId)?.attributes?.currencyCode ?? null,
    members: projectInfo?.attributes?.user_1s?.data?.map((u: any) => ({
      id: u.id,
      ...nameFieldsOf(u.attributes), username: u.attributes?.username,
      profilePic: u.attributes?.profilePic?.data?.attributes?.url
    })) || userData.attributes?.projects_1s?.data?.find((p: any) => p.id === projectId)?.attributes?.user_1s?.data?.map((u: any) => ({
      id: u.id,
      ...nameFieldsOf(u.attributes), username: u.attributes?.username,
      profilePic: u.attributes?.profilePic?.data?.attributes?.url
    })) || [],

    // Customer info
    // Fallback to the viewer only on a purchase (they are its customer). A sale with no
    // customer account is a deal for someone off the site (PLAN_OFFSITE_CLIENT) — the
    // member selling it is not its customer.
    customers: customers.map((u: any) => ({ id: String(u.id), username: u.attributes?.username ?? '' })),
    customerId: customer?.id || (mode === 'buy' ? userData.id : ''),
    customerName: customer?.attributes?.username || (mode === 'buy' ? userData.attributes?.username : ''),
    customerSrc: customer?.attributes?.profilePic?.data?.attributes?.url,

    // Product details
    productId: productId == null ? null : String(productId),
    name: firstMatana?.name || attrs.name || '',
    descrip: firstMatana?.desc || attrs.descrip || '',
    price: attrs.price || firstMatana?.price || 0,
    quant: attrs.quant || firstMatana?.quant || 0,
    total: attrs.total || 0,
    kindOf: firstMatana?.kindOf || '',
    startDate: attrs.startDate,
    finnishDate: attrs.finnishDate,
    productPic: firstMatana?.pic?.data?.attributes?.url,

    // Status flags
    isApruved: attrs.isApruved || false,
    iGotIt: attrs.iGotIt || false,
    iTransferMoney: !!halukaId || attrs.iTransferMoney || false,
    moneyTransfered: attrs.moneyTransfered || false,
    productExepted: attrs.productExepted || false,
    isSiteShareIncome: attrs.isSiteShareIncome || false,

    // Money handling
    iCanGetMonay,
    iTransferedTo,
    iGotMoney: attrs.iGotMoney || [],

    // Haluka (money transfer tracking)
    halukaId,
    halukaForumId,
    senderconf,
    halukaConfirmed,
    transferHalukas,

    // Delivery confirmation voting
    weFinnish,

    // Communication
    forumId: forumData?.id || -1,
    messages,

    // Additional fields
    matanots: attrs.matanots?.data || [],
    equaliSplited: attrs.equaliSplited || false,
    oneTime: attrs.oneTime || false,
    myid: userData.id,
    myUsername: userData.attributes?.username || '',
    myProfilePic: userData.attributes?.profilePic?.data?.attributes?.url,

    // Processor metadata
    ani: mode,
    azmi: mode
  };
}

/**
 * Extract approved sales (sheiruts) from GraphQL user data
 * These are active sales that project members need to manage
 */
export function extractSales(userData: any): SaleData[] {
  const sales: SaleData[] = [];

  if (!userData?.attributes?.projects_1s?.data) {
    return sales;
  }

  for (const project of userData.attributes.projects_1s.data) {
    if (!project?.attributes?.sheiruts?.data) {
      continue;
    }

    for (const sheirut of project.attributes.sheiruts.data) {
      if (!sheirut?.id || !sheirut?.attributes) continue;

      const attrs = sheirut.attributes;
      if (attrs.archived || !attrs.isApruved) continue;
      if (attrs.moneyTransfered && attrs.productExepted) continue;

      sales.push(mapSaleData(sheirut, project.id, userData, 'sale'));
    }
  }

  return sales;
}

/**
 * Extract purchases (sheiruts where user is customer) from GraphQL user data
 */
export function extractPurchases(userData: any): SaleData[] {
  const purchases: SaleData[] = [];

  if (!userData?.attributes?.sheiruts?.data) {
    return purchases;
  }

  for (const sheirut of userData.attributes.sheiruts.data) {
    if (!sheirut?.id || !sheirut?.attributes) continue;

    const attrs = sheirut.attributes;
    if (attrs.archived || !attrs.isApruved) continue;
    
    // For purchases, we might want to keep the card even if completed for a while, 
    // but follow similar logic as seller side for now to prevent clutter.
    if (attrs.moneyTransfered && attrs.productExepted) continue;

    const projectId = attrs.project?.data?.id || '';
    purchases.push(mapSaleData(sheirut, projectId, userData, 'buy'));
  }

  return purchases;
}

/**
 * Extract community volunteer offers on wishes the user OWNS (concierge).
 *
 * Walks the user's owned ratsons → ratson_proposals and surfaces the ones that
 * are a pending community volunteer offer: status `suggested` AND linked to an
 * `open_mission` (the published need). These are created by applyToMission when
 * a member responds positively to a need the wisher published to the community.
 * The wisher accepts/rejects them from the lev feed.
 *
 * Pure + defensive — returns [] on missing data, never throws.
 *
 * @param userData - Raw GraphQL response data (usersPermissionsUser.data)
 * @returns Array of wish-offer data
 */
export function extractWishOffers(userData: any): WishOfferData[] {
  const offers: WishOfferData[] = [];

  const ratsons = userData?.attributes?.ratsons?.data;
  if (!Array.isArray(ratsons)) {
    return offers;
  }

  for (const ratson of ratsons) {
    const rAttrs = ratson?.attributes;
    if (!ratson?.id || !rAttrs) continue;

    const ratsonName = rAttrs.name || '';
    const ratsonDesc = rAttrs.desc || '';
    const ratsonLogo = rAttrs.logo?.data?.attributes?.url;
    const extractedMissions = Array.isArray(rAttrs.extracted_missions)
      ? rAttrs.extracted_missions
      : [];

    const proposals = rAttrs.ratson_proposals?.data;
    if (!Array.isArray(proposals)) continue;

    for (const proposal of proposals) {
      const pAttrs = proposal?.attributes;
      if (!proposal?.id || !pAttrs) continue;

      // Only pending community-volunteer offers: still suggested + has an
      // open_mission link (distinguishes them from project/matanot proposals).
      const openMission = pAttrs.open_mission?.data;
      if (pAttrs.status_proposal !== 'suggested' || !openMission?.id) continue;

      const omAttrs = openMission.attributes || {};
      const volunteer = pAttrs.proposer_users?.data?.[0];

      // Resolve the offered need's display name: prefer the matched extracted
      // mission (via covered_missions idx), fall back to the openMission name.
      // `extracted_mission_idx` is either the stable extracted-component id
      // (rename-proof, written at publish) or — for older offers — the array
      // index. Resolve by id first, then fall back to index, then openMission name.
      const covered = Array.isArray(pAttrs.covered_missions) ? pAttrs.covered_missions[0] : null;
      const coveredIdx = covered?.extracted_mission_idx ?? null;
      let missionName = omAttrs.name || '';
      if (coveredIdx != null) {
        const byId = extractedMissions.find((m: any) => String(m?.id) === String(coveredIdx));
        const idx = Number(coveredIdx);
        const byIdx = !Number.isNaN(idx) ? extractedMissions[idx] : null;
        const match = byId || byIdx;
        if (match?.name) {
          missionName = match.name;
        }
      }

      offers.push({
        id: proposal.id,
        projectId: '', // concierge wishes are project-less
        priority: 2,

        ratsonId: ratson.id,
        ratsonName,
        ratsonDesc,
        ratsonLogo,

        volunteerId: volunteer?.id || '',
        volunteerName: volunteer?.attributes?.username || '',
        volunteerSrc: volunteer?.attributes?.profilePic?.data?.attributes?.url,

        missionName,
        hours: covered?.hours ?? omAttrs.noofhours ?? null,
        price: covered?.price ?? pAttrs.total_price ?? omAttrs.perhour ?? null,
        currency: pAttrs.entryCurrency ?? (pAttrs.project?.data ? rikmaCurrency(pAttrs.project.data) : rAttrs.entryCurrency),
        coveredIdx,

        // Coordination chat forum, if one has already been opened
        forumId: pAttrs.forum?.data?.id ?? null,

        createdAt: pAttrs.createdAt,
        myid: userData.id,

        // Processor metadata
        ani: 'wishoffer',
        azmi: 'wishoffer'
      });
    }
  }

  return offers;
}
