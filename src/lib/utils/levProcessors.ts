import { standingVotes as decisionStandingVotes } from '$lib/decision/rounds';
import { resolveRate } from '$lib/timers/rate.js';
import type {
  PendMissionData,
  InProgressMissionData,
  ApprovalData,
  AskData,
  AskedResourceData,
  SuggestionData,
  ResourceSuggestionData,
  PendResourceData,
  ResourceRequestData,
  HalukaData,
  WelcomeData,
  TransferData,
  DecisionData,
  ProjectData,
  ProductRequestData,
  SaleData,
  SiteSharePayableData,
  OpenSiteShareDecisionData,
  StipendPayableData,
  StipendConfirmationData,
  StipendAccrualData,
  StipendTransferData,
  WishOfferData
} from '$lib/stores/levStores';
// @ts-ignore
import { createProjectInfo, createUserInfo, getProjectMembers, getProjectUsers, getProjectRestime } from '$lib/utils/projectHelpers.js';
import { applyLocalization } from './localizationUtils';
// @ts-ignore
import { checkStb, checkHst, txx, letters } from '$lib/utils/levDataProcessors.js';
import { normalizeSaveLinks } from '$lib/timers/saveLinks';
import { readSaveFiles } from '$lib/timers/saveFiles';
import { counterHistory, standingOrder, standingVotes, voterId } from '$lib/finiapruval/rounds';
import { claimSessions } from '$lib/finiapruval/sessions';
import { nameFieldsOf } from '$lib/translation/displayName.js';
import { waitsOnOthers } from '$lib/notices/fold';
import { wordsOf } from '$lib/resources/delivery';
import { cycleValue, resourceValue } from '$lib/resources/value';
import { readableText } from '$lib/nego/textDiff';

/** Translator callback (`$t` from `$lib/translations`), passed in by reactive stores so processors stay pure. */
export type TranslateFn = (key: string, payload?: Record<string, any>) => string;

const identityT: TranslateFn = (key, payload) => {
  if (!payload) return key;
  const args = Object.entries(payload)
    .map(([k, v]) => `${k}=${v}`)
    .join(',');
  return args ? `${key}(${args})` : key;
};

function escHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function resourceKindLabel(kind: unknown, t: TranslateFn): string {
  switch (kind) {
    case 'total':
      return t('mash.total');
    case 'perUnit':
      return t('mash.perUnit');
    case 'daily':
      return t('mash.daily');
    case 'monthly':
      return t('mash.monthly');
    case 'yearly':
      return t('mash.yearly');
    case 'rent':
      return t('mash.rent');
    default:
      return String(kind ?? '');
  }
}


/**
 * Common interface for all display items.
 * This is what gets rendered in both coin and card views.
 */
export interface DisplayItem {
  ani: string;           // Type identifier (pends, mtaha, fiapp, etc.)
  azmi: string;          // Category (mesima, harchava, etc.)
  pl: number;            // Priority for sorting
  coinlapach: string;    // Unique identifier
  projectId: string;     // Project ID
  projectName: string;   // Project name
  src: string;           // Project image URL
  when?: ItemWhen;       // When this item reached me (PLAN_LEV_TIMESTAMPS)
  [key: string]: any;    // Additional type-specific fields
}

/**
 * The moment an item reached the user — a request sent, a mission proposed, a
 * decision opened. Read by `rowWhen`/`whenLabel` in cardKinds.js.
 */
export interface ItemWhen {
  at: string; // ISO
}

/**
 * `when` for a DisplayItem, or undefined when the source has no usable date.
 *
 * Never falls back to "now": several message builders in this file do
 * `new Date(x || new Date())`, which is harmless for sorting a chat but would
 * make a card claim it arrived this minute. A missing date shows nothing.
 */
export function itemWhen(at: unknown): ItemWhen | undefined {
  if (typeof at !== 'string' && typeof at !== 'number' && !(at instanceof Date)) return undefined;
  if (at === '') return undefined;
  const d = at instanceof Date ? at : new Date(at);
  return Number.isFinite(d.getTime()) ? { at: d.toISOString() } : undefined;
}

/**
 * Card ordering priority bands (lower `pl` = shown earlier).
 *
 * The merged feed is sorted ascending by `pl` (see mergeAndSort / levDerived).
 * Desired user-facing order:
 *   1. In-progress missions with a RUNNING timer    (I'm working on it right now)
 *   2. Votes / approvals awaiting MY action          (a decision is needed from me)
 *   3. In-progress missions without a running timer
 *   4. New mission / resource suggestions
 *   5. Welcome / transfers / misc
 *   6. Votes I already cast on the current version   (no longer actionable)
 *
 * Within a band a small modifier sub-sorts items (e.g. by votes already cast).
 */
export const PRIORITY_BAND = {
  ACTIVE_TIMER: 0, // in-progress mission, timer running
  VOTE_PENDING: 100, // vote/approval awaiting my action
  IN_PROGRESS: 300, // in-progress mission, timer not running
  SUGGESTION: 400, // new mission / resource suggestion
  OTHER: 500, // welcome, transfers, anything else
  VOTE_DONE: 700 // I already voted on the current version
} as const;

/**
 * Priority for a vote-style card.
 * Cards I haven't voted on yet sit in the VOTE_PENDING band; once I've voted on
 * the current version they drop to the VOTE_DONE band so they stop competing
 * with actionable items. `votesCast` nudges items with more existing votes
 * slightly later within the band.
 */
function votePriority(already: boolean, votesCast = 0): number {
  return (already ? PRIORITY_BAND.VOTE_DONE : PRIORITY_BAND.VOTE_PENDING) + votesCast;
}

/**
 * Helper function to get project data by ID
 */
function getProjectById(projects: ProjectData[], projectId: string): ProjectData | undefined {
  return projects.find(p => p.id === projectId);
}

/**
 * Helper function to get project name
 */
function getProjectName(projects: ProjectData[], projectId: string): string {
  const project = getProjectById(projects, projectId);
  return project?.attributes.projectName ?? '';
}

/**
 * Helper function to get project image URL
 */
function getProjectImageUrl(projects: ProjectData[], projectId: string): string {
  const project = getProjectById(projects, projectId);
  return project?.attributes.profilePic?.data?.attributes?.url ?? '';
}

/**
 * Helper function to get project member count
 */
function getProjectMemberCount(projects: ProjectData[], projectId: string): number {
  const project = getProjectById(projects, projectId);
  return project?.attributes.user_1s?.data?.length ?? 0;
}

/**
 * Process pending missions into display items
 * 
 * Pure function that transforms raw pending mission data into display items.
 * Does not modify input data.
 * 
 * @param pends - Array of pending mission data
 * @param projects - Array of project data for lookups
 * @returns Array of display items ready for rendering
 */
export function processPends(
  pends: PendMissionData[],
  projects: ProjectData[],
  t: TranslateFn = identityT
): DisplayItem[] {
  if (!pends || !Array.isArray(pends)) {
    return [];
  }

  return pends.map(pend => {
    // 1. Basic Info
    const projectInfo = createProjectInfo(pend.projectId);
    const myid = pend.myid; // Added in extractor

    const users = pend.users || []; // Votes
    const diun = pend.diun || []; // Chat
    // The extractor hands over the list itself; a raw row still wraps it in `data`.
    const rounds: any = pend.negopendmissions;
    const negos: any[] = Array.isArray(rounds) ? rounds : rounds?.data || [];

    // 2. Logic: Already voted? Vote Counts?
    // orderon is the current negotiation round. Only a negotiation advances it
    // (it casts a vote at ordern+1), so the highest vote order already reflects
    // the latest round. Counting negopendmissions here would over-count when two
    // members negotiate the same round before refreshing, pushing orderon past
    // every real vote so consensus can never be reached. Must match the
    // server-authoritative calc in voteOnPendm.ts.
    const orderon = users.reduce((max, u) => Math.max(max, u.order || 0), 0);

    let already = false;
    let mypos = null;
    let cv = 0;
    let noofusersOk = 0;
    let noofusersNo = 0;

    // Group votes by user
    const votersMap = new Map<string, any[]>();
    for (const u of users) {
      const uid = u.users_permissions_user?.data?.id;
      if (uid) {
        if (!votersMap.has(uid)) votersMap.set(uid, []);
        votersMap.get(uid)?.push(u);
      }
    }

    // Ensure the proposer (rishonId) is counted as 'Favor' for the current version
    // if they haven't voted differently or at all on the high order.
    if (pend.rishonId && !votersMap.has(pend.rishonId)) {
      votersMap.set(pend.rishonId, [{
        what: true,
        order: orderon,
        users_permissions_user: { data: { id: pend.rishonId } },
        zman: pend.createdAt
      }]);
    }

    // Process each unique voter
    votersMap.forEach((votes, uid) => {
      // Find the vote for the current version
      const currentVote = votes.find(v => (v.order || 0) == orderon);

      if (currentVote) {
        cv++;
        if (currentVote.what === true) noofusersOk++;
        else if (currentVote.what === false) noofusersNo++;

        if (uid === myid) {
          already = true;
          mypos = currentVote.what;
        }
      } else {
        // Voted on old but not current -> Count as 'No' in current context
        cv++;
        noofusersNo++;

        if (uid === myid) {
          already = false; // Need to vote on new version
          mypos = null;
        }
      }
    });

    const restime = getProjectRestime(pend.projectId);
    const user_1s = getProjectUsers(pend.projectId) || [];
    const noofusers = projectInfo.noof;

    const uids = (projectInfo.pid || []).filter(id => id !== myid);
    const noofusersWaiting = noofusers - cv;

    // 3. Messages Construction
    const messege: any[] = [];

    // 3.1 Votes - Show only the most recent vote for each user to avoid confusion
    votersMap.forEach((votes, uid) => {
      // Sort user votes by order desc to get the latest
      const sortedUserVotes = [...votes].sort((a, b) => (b.order || 0) - (a.order || 0));
      const latestVote = sortedUserVotes[0];

      const voterInfo = createUserInfo(pend.projectId, uid);
      const voterName = voterInfo.username || t('lev.feed.someone');
      const voterPic = voterInfo.src || projectInfo.src2;
      const uOrder = latestVote.order || 0;

      // Logic: If it's an old version vote, it's effectively 'Against' the current version
      const isCurrentVersion = uOrder == orderon;
      const isFavor = isCurrentVersion ? latestVote.what === true : false;

      let msgText = isFavor
        ? t('lev.feed.voteFavor', { name: escHtml(voterName) })
        : t('lev.feed.voteAgainst', { name: escHtml(voterName) });
      if (!isCurrentVersion) {
        msgText += ` ${t('lev.feed.oldVersion')}`;
      }

      messege.push({
        message: msgText,
        what: isCurrentVersion ? latestVote.what : false,
        pic: voterPic,
        timestamp: new Date(latestVote.zman || latestVote.createdAt || new Date()),
        sentByMe: uid === myid,
        changed: uOrder < orderon
      });
    });

    // 3.2 Diun (Chat)
    for (const d of diun) {
      const uid = d.users_permissions_user?.data?.id;
      const senderInfo = createUserInfo(pend.projectId, uid);
      const senderPic = senderInfo.src || projectInfo.src2;

      messege.push({
        message: d.why,
        what: d.what,
        pic: senderPic,
        timestamp: new Date(d.zman || d.createdAt || new Date()),
        sentByMe: uid === myid
      });
    }

    // 3.3 Forum messages (Migrated Chat)
    // forums is not typed in PendMissionData interface yet but will be available from query
    // @ts-ignore
    const forums = pend.forums?.data;
    if (forums && Array.isArray(forums)) {
      for (const forum of forums) {
        const forumMessages = forum.attributes?.messages?.data;
        if (forumMessages && Array.isArray(forumMessages)) {
          for (const msg of forumMessages) {
            const attr = msg.attributes;
            const msgUser = attr.users_permissions_user?.data;
            const msgUserId = msgUser?.id;
            let msgUserPic = projectInfo.src2;

            if (msgUser?.attributes?.profilePic?.data?.attributes?.url) {
              msgUserPic = msgUser.attributes.profilePic.data.attributes.url;
            } else if (msgUser?.attributes?.profilePic?.data?.attributes?.formats?.thumbnail?.url) {
              msgUserPic = msgUser.attributes.profilePic.data.attributes.formats.thumbnail.url;
            }

            messege.push({
              message: attr.content,
              what: true,
              pic: msgUserPic,
              timestamp: new Date(attr.createdAt),
              sentByMe: msgUserId === myid
            });
          }
        }
      }
    }

    // 3.3 Negotiations. A round holds what its author replaced, so walking back from
    // today, each one is compared with the version it led to and not with the last one.
    let after: any = {
      name: pend.name,
      descrip: pend.descrip,
      hearotMeyuchadot: pend.hearotMeyuchadot,
      noofhours: pend.noofhours,
      perhour: pend.perhour,
      isMonth: pend.iskvua
    };
    const newestFirst = [...negos].sort(
      (a, b) => new Date(b.attributes?.createdAt || 0).getTime() - new Date(a.attributes?.createdAt || 0).getTime()
    );
    for (const n of newestFirst) {
      const attr = n.attributes ?? {};
      const uid = attr.users_permissions_user?.data?.id;
      const negoInfo = createUserInfo(pend.projectId, uid);
      const negoName = negoInfo.username || t('lev.feed.someone');
      const negoPic = negoInfo.src || projectInfo.src2;

      const before: any = { ...after };
      for (const key of Object.keys(after)) if (attr[key] != null) before[key] = attr[key];
      const moved = (key: string) => before[key] !== after[key];
      const lines: string[] = [];
      const say = (key: string, current: unknown, previous: unknown) =>
        lines.push(`<br>⚙️ ${escHtml(t(`lev.feed.${key}`, { current, previous }))}`);

      if (moved('noofhours')) say('diffHours', after.noofhours, before.noofhours);
      if (moved('perhour')) say('diffPerHour', after.perhour, before.perhour);
      if (moved('noofhours') || moved('perhour')) {
        const total = (v: any) => (v.perhour || 0) * (v.noofhours || 0);
        say('diffTotal', total(after), total(before));
      }
      if (moved('name')) say('diffName', after.name, before.name);
      if (readableText(after.descrip) !== readableText(before.descrip)) {
        say('diffDescription', readableText(after.descrip), readableText(before.descrip));
      }
      if (readableText(after.hearotMeyuchadot) !== readableText(before.hearotMeyuchadot)) {
        say('diffNotes', readableText(after.hearotMeyuchadot), readableText(before.hearotMeyuchadot));
      }
      if (!!after.isMonth !== !!before.isMonth) {
        const pace = (v: any) => (v.isMonth ? t('lev.feed.monthly') : t('lev.feed.oneTime'));
        say('diffValue', pace(after), pace(before));
      }
      after = before;

      messege.push({
        message: `<span class="underline">${escHtml(t('lev.feed.didNego', { name: negoName }))}</span>${lines.join('')}`,
        what: true,
        pic: negoPic,
        timestamp: new Date(attr.createdAt || new Date()),
        sentByMe: uid === myid
      });
    }

    // Sort messages: Descending timestamp first, then reverse -> Ascending (Oldest first)
    messege.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    messege.reverse();

    // 4. Priority Calculation
    const priority = votePriority(already, users.length);

    const { src2, ...projectInfoWithoutSrc2 } = projectInfo;

    return {
      // Common display fields
      ani: 'pends',
      azmi: 'harchava',
      pl: priority,
      coinlapach: `pend-${pend.id}`,
      // Pass project info without src2
      ...projectInfoWithoutSrc2,
      src: src2 || '',

      // Pend-specific fields
      pendId: pend.id,
      name: pend.name,
      users: users,
      noofusersOk,
      noofusersNo,
      noofusersWaiting,
      messege: messege,
      cv,
      mdate: null,
      noofusers,
      restime,
      user_1s,
      uids,

      already,
      mypos,
      orderon,

      forumId: (pend.forums?.data && pend.forums.data.length > 0) ? pend.forums.data[0].id : null,

      // Pass through all other fields from raw data
      ...pend,
      // Map and localize fields for component compatibility
      skills: applyLocalization(pend.skills),
      tafkidims: applyLocalization(pend.tafkidims),
      workways: applyLocalization(pend.workways),
      vallues: applyLocalization(pend.vallues),

      // The cards read camelCase `isKavua`; the store keeps Strapi's `iskvua`
      // (a negotiation patches that one), so derive it here on every pass.
      isKavua: pend.iskvua === true,
      howMeny: Math.max(1, Math.floor(Number(pend.howMeny) || 1)),
      isshift: pend.isshift === true,

      sqadualed: pend.sqadualed || null,
      dates: pend.dates || null,
      when: itemWhen(pend.createdAt)
    };
  });
}

/**
 * Process missions in progress into display items
 * 
 * Pure function that transforms raw in-progress mission data into display items.
 * Timer data is now pulled from the timers store for real-time updates.
 * 
 * @param mtaha - Array of in-progress mission data
 * @param projects - Array of project data for lookups
 * @param timersData - Array of timer data from timers store for real-time timer info
 * @returns Array of display items ready for rendering
 */
export function processMtaha(
  mtaha: InProgressMissionData[],
  projects: ProjectData[],
  timersData?: any[]
): DisplayItem[] {
  if (!mtaha || !Array.isArray(mtaha)) {
    return [];
  }

  return mtaha.map(mission => {
    // Use projectHelpers to get project info
    const projectInfo = createProjectInfo(mission.projectId);

    // Priority is decided below once we know whether a timer is running:
    // an actively-timed mission jumps to the very top, otherwise it sits in
    // the in-progress band (after pending votes, before suggestions).

    // Timer Logic - Try to get from timers store first (for real-time updates)
    let totalMilliseconds = 0;
    let isActive = false;

    // Look for this mission in the timers store
    // Use loose equality (==) to handle string/number type mismatches
    const timerFromStore = timersData?.find((t: any) => t.id == mission.id || t.mId == mission.id);

    if (timerFromStore) {
      // Use timer data from store (real-time, updated via WebSocket)
      totalMilliseconds = timerFromStore.zman || 0;
      isActive = timerFromStore.running || false;
    } else if (mission.activeTimer) {
      // Fallback to local calculation if not in timers store
      isActive = mission.activeTimer.isActive;
      totalMilliseconds = mission.activeTimer.totalHours || 0;

      if (mission.activeTimer.timers) {
        mission.activeTimer.timers.forEach((timer: any) => {
          if (timer.start && timer.stop) {
            totalMilliseconds += new Date(timer.stop).getTime() - new Date(timer.start).getTime();
          }
        });
      }
    }

    return {
      // Common display fields
      ani: 'mtaha',
      azmi: 'mesima',
      pl: isActive ? PRIORITY_BAND.ACTIVE_TIMER : PRIORITY_BAND.IN_PROGRESS,
      coinlapach: `mtaha-${mission.id}`,
      // Pass project info from helper
      ...projectInfo,
      src: projectInfo.src2 || '',
      restime: getProjectRestime(mission.projectId),

      // Mtaha-specific fields
      missionId: mission.id,
      name: mission.name,
      assignedTo: mission.assignedTo,
      progress: mission.progress,

      // Timer fields - from store or calculated
      zman: totalMilliseconds,
      running: isActive,

      // Legacy fields
      pu: getProjectMembers(mission.projectId), // Replaces getProjectData(..., 'us')
      tx: txx(mission.name || ''),
      usernames: mission.myusername,

      // Pass through all other fields from raw data
      ...mission
    };
  });
}

export function processFiapp(
  fiapp: ApprovalData[],
  projects: ProjectData[]
): DisplayItem[] {
  if (!fiapp || !Array.isArray(fiapp)) {
    return [];
  }

  return fiapp.map(approval => {
    // Use projectHelpers to get project info
    const projectInfo = createProjectInfo(approval.projectId);
    const myid = approval.myid;

    // Logic from ishursium
    // `letters()` only sizes the name now; it used to also reverse it for
    // SVG <text>, which turned out to run bidi like every other surface.
    const rawName = approval.missname || '';
    const rt = letters(rawName);

    // Access nested data safely
    // Note: extractFiapp puts attributes in mesimabetahlichData
    const mbData = approval.mesimabetahlichData || {};
    const mbId = approval.mesimabetahlichId;

    // Voting logic
    const users = approval.vots || [];
    let uids: string[] = [];
    let already = false;
    let mypos = null;
    let noofusersOk = 0;
    let noofusersNo = 0;
    let whyno: string[] = [];
    let whyes: string[] = [];

    // Only the version on the table counts (src/lib/finiapruval/rounds.ts): after a
    // counter, a member who signed the old hours has not signed the new ones, and
    // must see the buttons again. Earlier rounds are history, shown by `counters`.
    const round = standingOrder(users);
    const standing = standingVotes(users);

    // Process votes
    for (const u of standing) {
      const voter = voterId(u);
      if (voter) {
        uids.push(voter);
      }

      if (u.what === true) {
        noofusersOk++;
        if (u.why) whyes.push(u.why);
      } else if (u.what === false) {
        noofusersNo++;
        if (u.why) whyno.push(u.why);
      }
    }

    // Check if I voted
    if (myid && uids.includes(String(myid))) {
      already = true;
      // Find my position
      const myVote = standing.find((u: any) => voterId(u) === String(myid));
      if (myVote) {
        mypos = myVote.what;
      }
    }

    const memberCount = projectInfo.noof || 0;
    const noofusersWaiting = memberCount - standing.length;

    // Priority calc
    const basePriority = votePriority(already);

    // Everything the member filed with the hours: the files copied onto the
    // approval, and the links that stayed on the timer it came from. `whatt` /
    // `whattid` below are the pre-list single-file fields, kept so nothing that
    // still reads them breaks.
    const evidenceFiles = readSaveFiles(approval.what);
    const evidenceLinks = normalizeSaveLinks(approval.saveLinks);

    // Prepare whatt link
    let whatt = null;
    let whattid = null;
    // Check if 'what' (approval.what) is array or object and extract url/id
    if (approval.what) {
      // extractFiapp passes it as approval.attributes.what.data which could be array or object
      // ishursium accessed: .what?.data?.attributes?.url (implying single object)
      // or .what?.data?.id
      // If it's an array in some versions, we might need a check.
      // Assuming single media object for now based on ishursium access pattern.
      if (Array.isArray(approval.what) && approval.what.length > 0) {
        whatt = approval.what[0].attributes?.url;
        whattid = approval.what[0].id;
      } else if (approval.what.attributes) {
        whatt = approval.what.attributes.url;
        whattid = approval.what.id;
      }
    }

    // User info (requester)
    const requesterId = approval.userId;
    const requesterInfo = createUserInfo(approval.projectId, requesterId);

    return {
      // Common display fields
      ani: 'fiapp',
      azmi: 'ishrur', // 'approval' in English, 'ishrur' in old code
      pl: basePriority,
      coinlapach: `fiapp-${approval.id}`,
      // Pass project info from helper
      ...projectInfo,
      src: requesterInfo.src || '',

      // Fiapp-specific fields
      approvalId: approval.id,
      type: approval.type,

      // Mapped fields
      name: rt[0],
      // The untouched original. `name` is the same string now that
      // `letters()` no longer reverses, but HTML surfaces still read this.
      nameRaw: rawName,
      stylef: rt[1],
      st: rt[2],

      uid: requesterId,
      ...nameFieldsOf(requesterInfo), username: requesterInfo.username,
      srcUser: requesterInfo.src, // Used as src22 in old code? No, old code mapped it to 'src' of item?

      hearotMeyuchadot: mbData.hearotMeyuchadot,
      missionDetails: mbData.descrip,
      nhours: approval.noofhours,
      mId: mbId,
      // What these hours are filed at — not the mission's value today: an
      // approval opened when the rikma changed the hourly value carries the
      // old one, and the vote must show the price it will actually book.
      perhour: resolveRate(approval.perhour, mbData.perhour),
      missId: mbData.mission?.data?.id,
      openName: approval.missname,
      omid: approval.id,
      askId: approval.id,
      why: approval.why,
      whatt,
      whattid,
      evidenceFiles,
      evidenceLinks,
      // Every sitting behind the hours, and the member's whole note about them.
      sessions: claimSessions(approval.timerIntervals),
      saveText: approval.saveText || '',
      users,

      timegramaDate: approval.timegramaDate,
      timegramaId: approval.timegramaId,

      // Voting
      uids,
      already,
      mypos,
      noofusersOk,
      noofusersNo,
      whyno,
      whyes,
      noofusersWaiting,
      // The negotiation: which round the claim is on, and every counter so far.
      round,
      counters: counterHistory(users),

      // Pass through all other fields from raw data
      ...approval
    };
  });
}

/**
 * Process join/ask requests into display items
 * 
 * Pure function that transforms raw ask/join request data into display items.
 * Does not modify input data.
 * 
 * @param asked - Array of ask/join request data
 * @param projects - Array of project data for lookups
 * @returns Array of display items ready for rendering
 */
/**
 * Process join/ask requests into display items
 * 
 * Pure function that transforms raw ask/join request data into display items.
 * Does not modify input data.
 * 
 * Includes restored logic for:
 * - User details (pic, username, skills, etc.)
 * - Voting calculations (votes count, did I vote?)
 * - Message history construction (including chat and negotiations)
 * - Negotiation diffs visualization
 * 
 * @param asked - Array of ask/join request data
 * @param projects - Array of project data for lookups
 * @returns Array of display items ready for rendering
 */
export function processAsked(
  asked: AskData[],
  projects: ProjectData[],
  t: TranslateFn = identityT
): DisplayItem[] {
  if (!asked || !Array.isArray(asked)) {
    return [];
  }

  return asked.map(ask => {
    // 1. Basic Project Info
    const projectInfo = createProjectInfo(ask.projectId);

    // 2. User Info (Requester)
    const userAttrs = ask.userAttributes || {};
    const userId = ask.userId;
    const viewerId = ask.viewerId; // From extraction

    // Determine user profile picture (src)
    // Old logic: src22 (user pic) -> src, src21 (project pic) -> src2
    let userPic = 'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png';
    if (userAttrs.profilePic?.data?.attributes?.formats?.thumbnail?.url) {
      userPic = userAttrs.profilePic.data.attributes.formats.thumbnail.url;
    } else if (userAttrs.profilePic?.data?.attributes?.url) {
      userPic = userAttrs.profilePic.data.attributes.url;
    }

    // 3. Open Mission Data or Resource Data
    const omData = ask.openMissionData || ask.openMashaabimData || {};
    const isResource = !!ask.openMashaabimData;
    const missionId = omData.mission?.data?.id || ask.openMashaabimId;

    // 4. Voting Logic
    // orderon is the current negotiation round. Only a negotiation advances it
    // (submitNegoMission casts a vote at ordern+1), so the highest vote order
    // already reflects the latest round. Counting negopendmissions here would
    // over-count when two members negotiate the same round before refreshing,
    // pushing orderon past every real vote so consensus can never be reached.
    const allVotes = ask.vots || [];
    const orderon = allVotes.reduce((max, v) => Math.max(max, v.order || 0), 0);

    let noofusersOk = 0;
    let noofusersNo = 0;
    let cv = 0; // counted votes
    let already = false;
    let mypos = null;

    // Group votes by user
    const votersMap = new Map<string, any[]>();
    for (const v of allVotes) {
      const uid = v.users_permissions_user?.data?.id;
      if (uid) {
        if (!votersMap.has(uid)) votersMap.set(uid, []);
        votersMap.get(uid)?.push(v);
      }
    }

    // Process each unique voter for counts
    votersMap.forEach((votes, uid) => {
      const currentVote = votes.find(v => (v.order ?? 0) == orderon);
      if (currentVote) {
        cv++;
        if (currentVote.what === true) noofusersOk++;
        else if (currentVote.what === false) noofusersNo++;

        if (uid === viewerId) {
          already = true;
          mypos = currentVote.what;
        }
      } else {
        // Voted on old but not current
        cv++;
        noofusersNo++;
        if (uid === viewerId) {
          already = false;
          mypos = null;
        }
      }
    });

    const noofusersWaiting = (projectInfo.noof || 0) - cv;

    const restime = getProjectRestime(ask.projectId);
    const user_1s = getProjectUsers(ask.projectId) || [];
    const noofusers = projectInfo.noof;
    const uids = (projectInfo.pid || []).filter(id => id !== viewerId);

    // 5. Build Message History (Messages + Negotiations)
    const messages: any[] = [];

    // 5.1 Initial "Asked to join" message
    messages.push({
      message: escHtml(
        t('lev.feed.askedToJoin', {
          name: userAttrs.username || t('lev.feed.someone'),
          mission: omData.name || t('lev.feed.unnamedMission')
        })
      ),
      what: true,
      pic: userPic,
      timestamp: new Date(ask.createdAt),
      sentByMe: false,
      changed: false
    });

    // 5.2 Vote messages - Show only the most recent vote for each user
    votersMap.forEach((votes, uid) => {
      const sortedUserVotes = [...votes].sort((a, b) => (b.order || 0) - (a.order || 0));
      const latestVote = sortedUserVotes[0];

      const voterInfo = createUserInfo(ask.projectId, uid);
      const voterName = voterInfo.username || t('lev.feed.someone');
      const voterPic = voterInfo.src || projectInfo.src2;
      const uOrder = latestVote.order || 0;

      const isCurrentVersion = uOrder == orderon;
      const isFavor = isCurrentVersion ? latestVote.what === true : false;
      const voteBase = isFavor
        ? t('lev.feed.voteFavor', { name: voterName })
        : t('lev.feed.voteAgainst', { name: voterName });

      messages.push({
        message: escHtml(`${voteBase}${!isCurrentVersion ? ` ${t('lev.feed.oldVersion')}` : ''}`),
        what: isCurrentVersion ? latestVote.what : false,
        pic: voterPic,
        timestamp: new Date(latestVote.zman || latestVote.createdAt || new Date()),
        sentByMe: uid === viewerId,
        changed: (latestVote.order || 0) < orderon
      });
    });

    // 5.3 Chat messages
    if (ask.chat && Array.isArray(ask.chat)) {
      for (const chatMsg of ask.chat) {
        // Use helper to get chat user info (mainly pic)
        let chatUserPic = projectInfo.src2;
        if (chatMsg.ide) {
          const chatUserInfo = createUserInfo(ask.projectId, chatMsg.ide);
          if (chatUserInfo.src) chatUserPic = chatUserInfo.src;
        }

        messages.push({
          message: chatMsg.why || '',
          what: true,
          pic: chatUserPic,
          timestamp: new Date(chatMsg.zman || new Date()),
          sentByMe: chatMsg.ide === viewerId, // 'ide' was used in old code
          changed: false
        });
      }
    }

    // 5.5 Forum messages (Migrated Chat)
    const forums = ask.forums?.data;
    if (forums && Array.isArray(forums)) {
      for (const forum of forums) {
        const forumMessages = forum.attributes?.messages?.data;
        if (forumMessages && Array.isArray(forumMessages)) {
          for (const msg of forumMessages) {
            const attr = msg.attributes;
            const msgUser = attr.users_permissions_user?.data;
            const msgUserId = msgUser?.id;
            let msgUserPic = projectInfo.src2;

            // Try to get user pic
            if (msgUser?.attributes?.profilePic?.data?.attributes?.url) {
              msgUserPic = msgUser.attributes.profilePic.data.attributes.url;
            } else if (msgUser?.attributes?.profilePic?.data?.attributes?.formats?.thumbnail?.url) {
              msgUserPic = msgUser.attributes.profilePic.data.attributes.formats.thumbnail.url;
            }

            messages.push({
              message: attr.content,
              what: true,
              pic: msgUserPic,
              timestamp: new Date(attr.createdAt),
              sentByMe: msgUserId === viewerId,
              changed: false
            });
          }
        }
      }
    }

    // 5.4 Negotiation messages
    // Extract negotiation logic
    const negos = omData.negopendmissions?.data || [];
    if (negos.length > 0) {
      for (const nego of negos) {
        const negoAttrs = nego.attributes;
        const negoUserId = negoAttrs.users_permissions_user?.data?.id;

        // Use helper to get up-to-date member info
        const negoUserInfo = createUserInfo(ask.projectId, negoUserId);
        const negoUser =
          negoUserInfo.username ||
          negoAttrs.users_permissions_user?.data?.attributes?.username ||
          t('lev.feed.someone');
        const negoUserPic = negoUserInfo.src || projectInfo.src2;

        let negoMsg = `<span class="underline">${escHtml(t('lev.feed.didNego', { name: negoUser }))}</span>`;

        // Compare the negotiation proposal (negoAttrs) with the current values (omData).
        const currentHours = omData.noofhours || 0;
        const currentPerhour = omData.perhour || 0;
        const currentName = omData.name;
        const currentDesc = omData.descrip;

        if (negoAttrs.noofhours && negoAttrs.noofhours !== currentHours) {
          negoMsg += `<br>⚙️ ${escHtml(t('lev.feed.diffHours', { current: currentHours, previous: negoAttrs.noofhours }))}`;
        }
        if (negoAttrs.perhour && negoAttrs.perhour !== currentPerhour) {
          negoMsg += `<br>⚙️ ${escHtml(t('lev.feed.diffPerHour', { current: currentPerhour, previous: negoAttrs.perhour }))}`;
        }
        // Total calculation
        if (
          (negoAttrs.perhour && negoAttrs.perhour !== currentPerhour) ||
          (negoAttrs.noofhours && negoAttrs.noofhours !== currentHours)
        ) {
          const originalTotal = currentPerhour * currentHours;
          const negoTotal = (negoAttrs.perhour || currentPerhour) * (negoAttrs.noofhours || currentHours);
          negoMsg += `<br>⚙️ ${escHtml(t('lev.feed.diffTotal', { current: originalTotal, previous: negoTotal }))}`;
        }

        if (negoAttrs.name && negoAttrs.name !== currentName) {
          negoMsg += `<br>⚙️ ${escHtml(t('lev.feed.diffName', { current: currentName, previous: negoAttrs.name }))}`;
        }
        if (negoAttrs.descrip && negoAttrs.descrip !== currentDesc) {
          negoMsg += `<br>⚙️ ${escHtml(t('lev.feed.diffDescription', { current: currentDesc, previous: negoAttrs.descrip }))}`;
        }

        messages.push({
          message: negoMsg,
          what: true,
          pic: negoUserPic,
          timestamp: new Date(negoAttrs.createdAt),
          sentByMe: negoUserId === viewerId,
          changed: false
        });
      }
    }

    // Sort messages: Chronological (Oldest first) to match original behavior
    messages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());


    // 6. Priority Calculation
    const priority = votePriority(already);

    const rawName = omData.name || '';
    const rt = letters(rawName);

    return {
      // Common display fields
      name: rt[0],
      // The untouched original. `name` is the same string now that
      // `letters()` no longer reverses, but HTML surfaces still read this.
      nameRaw: rawName,
      stylef: rt[1],
      st: rt[2],
      ani: isResource ? 'askedm' : 'askedcoin',
      azmi: 'ziruf',
      pl: priority,
      coinlapach: `asked-${ask.id}`,

      // Project Info
      ...projectInfo,

      // Fix: 'src' should be USER Requesting Pic, 'src2' is Project Pic.
      src: userPic,
      src2: projectInfo.src2,

      // Data fields
      askId: ask.id,
      userId: userId,
      uid: userId,
      missId: missionId,
      forumId: (ask.forums?.data && ask.forums.data.length > 0) ? ask.forums.data[0].id : null,

      // Restored Logic Fields
      ...nameFieldsOf(userAttrs), username: userAttrs.username,
      userSkills: applyLocalization(userAttrs.skills?.data ? userAttrs.skills : { data: [] }),
      userRole: applyLocalization(userAttrs.tafkidims?.data ? userAttrs.tafkidims : { data: [] }),
      userWorkway: applyLocalization(userAttrs.work_ways?.data ? userAttrs.work_ways : { data: [] }),
      email: userAttrs.email,

      // Mission fields
      myid: viewerId,
      missionDetails: omData.descrip,
      hearotMeyuchadot: omData.hearotMeyuchadot,
      nhours: omData.noofhours,
      perhour: omData.perhour,
      baseRate: omData.baseRate ?? null,
      openName: omData.name,
      omid: omData.id ?? ask.openMissionId,
      iskvua: omData.iskvua,
      skills: applyLocalization(omData.skills?.data ? omData.skills : { data: [] }),
      workways: applyLocalization(omData.work_ways?.data ? omData.work_ways : { data: [] }),
      role: applyLocalization(omData.tafkidims?.data ? omData.tafkidims : { data: [] }),
      deadline: omData.dates,
      acts: omData.acts,
      decid: omData.declined?.data ?? [],
      negopendmissions: omData.negopendmissions?.data || [],
      sqedualed: omData.sqadualed,
      publicklinks: omData.publicklinks,
      privatlinks: omData.privatlinks,

      // Voting & Status
      users: allVotes, // The raw votes array
      noofusersOk,
      noofusersNo,
      noofusersWaiting,
      cv,
      already,
      mypos,
      orderon,
      mdate: null,
      restime,
      user_1s,
      uids,
      noofusers,

      // Messages
      messeges: messages,
      chat: ask.chat,

      // Raw data fallback
      ...ask,
      when: itemWhen(ask.createdAt)
    };
  });
}

/**
 * Process asked resources (askms) into display items
 * 
 * @param askedResources - Array of asked resource data
 * @param projects - Array of project data for lookups
 * @returns Array of display items ready for rendering
 */
export function processAskedResources(
  askedResources: AskedResourceData[],
  projects: ProjectData[]
): DisplayItem[] {
  if (!askedResources || !Array.isArray(askedResources)) {
    return [];
  }

  return askedResources.map(res => {
    // Destructure src so the final ...passThrough spread doesn't overwrite the computed fallback
    const { src: rawSrc, ...passThrough } = res;
    const projectInfo = createProjectInfo(res.projectId);
    const myid = res.myid;

    // Voting Logic
    const users = res.users || [];

    let noofusersOk = 0;
    let noofusersNo = 0;
    let already = false;
    let mypos = null;
    let uids: string[] = [];

    for (const u of users) {
      if (u.users_permissions_user?.data?.id) {
        uids.push(u.users_permissions_user.data.id);
      }

      if (u.what === true) {
        noofusersOk++;
      } else if (u.what === false) {
        noofusersNo++;
      }
    }

    if (myid && uids.includes(myid)) {
      already = true;
      const myVote = users.find((u: any) => u.users_permissions_user?.data?.id === myid);
      if (myVote) mypos = myVote.what;
    }
    // A resource offered to me that I have not answered: a counter of mine
    // puts my vote on its round, but my answer — what I bring — is still owed,
    // so the card stays open for me (docs/done/PLAN_RESOURCE_ASSIGNMENT.md).
    if ((res as any).awaitingMyResource === true) already = false;

    const noofusersWaiting = (projectInfo.noof || 0) - users.length;

    const basePriority = votePriority(already);

    // Letters styling
    const rawName = res.openName || '';
    const rt = letters(rawName);

    return {
      // Common
      ani: 'askedm',
      azmi: 'ziruf',
      pl: basePriority,
      coinlapach: `askm-${res.id}`,

      ...projectInfo,
      // rawSrc is the requester's profile pic URL (may be empty if no pic set);
      // fall back to project pic, then the generic placeholder
      src: rawSrc || projectInfo.src2 || 'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png',
      src2: projectInfo.src2, // project pic

      // Fields
      askId: res.id,
      uid: res.uid,
      ...nameFieldsOf(res), username: res.username,

      // Resource specific
      price: res.price,
      easy: res.easy,
      spnot: res.spnot,
      descrip: res.descrip,
      hm: res.hm,
      myp: res.myp,
      standing: res.standing,
      asked: res.asked,
      offered: res.offered,
      kindOf: res.kindOf,
      spid: res.spid,
      deadline: res.deadline,
      openName: res.openName,
      omid: res.omid,

      // Helper fields
      name: rt[0],
      // The untouched original. `name` is the same string now that
      // `letters()` no longer reverses, but HTML surfaces still read this.
      nameRaw: rawName,
      stylef: rt[1],
      st: rt[2],

      users: users,
      uids: uids,
      already: already,
      mypos: mypos,
      noofusersOk: noofusersOk,
      noofusersNo: noofusersNo,
      noofusersWaiting: noofusersWaiting,


      // Pass through (src excluded to preserve the fallback computed above)
      ...passThrough,
      when: itemWhen(res.createdAt)
    };
  });
}

/**
 * Process suggestions into display items
 * 
 * Pure function that transforms raw suggestion data into display items.
 * Does not modify input data.
 * 
 * @param suggestions - Array of suggestion data
 * @param projects - Array of project data for lookups
 * @returns Array of display items ready for rendering
 */
export function processSuggestions(
  suggestions: SuggestionData[],
  projects: ProjectData[],
  t: TranslateFn = identityT
): DisplayItem[] {
  if (!suggestions || !Array.isArray(suggestions)) {
    return [];
  }

  if (!projects || !Array.isArray(projects)) {
    return [];
  }

  return suggestions.map(suggestion => {
    // Try to find project in user's projects store
    const project = getProjectById(projects, suggestion.projectId);

    // Use stored project data if available (member), otherwise use embedded details (non-member)
    const projectInfo = createProjectInfo(suggestion.projectId);
    // Project-less suggestions belong to no rikma — they carry a `maagad`
    // (demand pool) or a `ratson` (wish → concierge, PLAN_CONCIERGE §5.2)
    // link. Brand them accordingly (PLAN_HUB_LEV_DEMAND_SYNC r2).
    const isMaagad = !!(suggestion.maagadId || suggestion.maagadName || suggestion.source === 'maagad');
    const isConcierge =
      !isMaagad && !!(suggestion.ratsonName || suggestion.ratsonId || suggestion.source === 'concierge');
    const projectName = isMaagad
      ? suggestion.maagadName
        ? t('lev.feed.maagadNamed', { name: suggestion.maagadName })
        : t('lev.feed.maagad')
      : isConcierge
        ? t('lev.feed.concierge')
        : (project?.attributes.projectName || suggestion.projectDetails?.name || '');
    const projectImageUrl = isConcierge
      ? '/logo-concierge.png'
      : isMaagad
        ? ''
        : (project?.attributes.profilePic?.data?.attributes?.url || suggestion.projectDetails?.src || '');
    const memberCount = project?.attributes.user_1s?.data?.length || suggestion.projectDetails?.membersCount || 0;
    const restime = project?.attributes.restime || suggestion.projectDetails?.restime;

    // Where the card's identity click should land for project-less sources
    // (a rikma suggestion keeps the in-page rikma dialog), and where an offer
    // is made when applyToMission can't serve it (maagad needs are answered
    // with a threshold offer on the pool page).
    const sourceHref = isMaagad && suggestion.maagadId
      ? `/maagad/${suggestion.maagadId}`
      : isConcierge && suggestion.ratsonId
        ? `/wish/${suggestion.ratsonId}`
        : null;
    const offerHref = isMaagad && suggestion.maagadId ? `/maagad/${suggestion.maagadId}` : null;

    // Suggestions sit below actionable votes but above already-voted items —
    // unless the rikma countered the candidate's application (Path B2), in which
    // case it's actionable for the candidate and jumps to the VOTE_PENDING band.
    const awaitingMyResponse = suggestion.myRoundProposedBy === 'project';
    const basePriority = awaitingMyResponse
      ? PRIORITY_BAND.VOTE_PENDING
      : PRIORITY_BAND.SUGGESTION;

    // UI Styling helpers
    const hst = checkHst(projectName || '');
    const stb = checkStb(suggestion.name || '');

    return {
      // Common display fields
      ani: 'meData',
      azmi: 'hazaa', // Legacy category 'hazaa'
      pl: basePriority,
      coinlapach: `suggestion-${suggestion.id}`,
      projectId: projectInfo.projectId || suggestion.projectId,
      pid: projectInfo.pid || suggestion.projectDetails?.memberIds || [],
      projectName,
      src: projectImageUrl,

      // Suggestion-specific fields
      suggestionId: suggestion.id,
      content: suggestion.content,
      noOfusers: memberCount,
      restime: restime,
      sourceHref,
      offerHref,

      // Pass through all other fields from raw data
      ...suggestion,

      // UI Styling helpers
      hst,
      stb,
      askId: suggestion.askId,
      chat: suggestion.chat,
      forumId: suggestion.forumId,
      alreadyi: suggestion.alreadyAsked,

      // Map and localize fields for component compatibility
      // We ensure we get a flat array for the UI components
      skills: (() => {
        const res = applyLocalization(suggestion.skills);
        return Array.isArray(res) ? res : res?.data || [];
      })(),
      role: (() => {
        const res = applyLocalization(suggestion.tafkidims);
        return Array.isArray(res) ? res : res?.data || [];
      })(),
      workways: (() => {
        const res = applyLocalization(suggestion.work_ways);
        return Array.isArray(res) ? res : res?.data || [];
      })(),

      // Overwrite original fields so UI components that still use mapping 
      // (like newcoinui.svelte passing tafkidims -> role) get the localized version.
      tafkidims: (() => {
        const res = applyLocalization(suggestion.tafkidims);
        return Array.isArray(res) ? res : res?.data || [];
      })(),
      work_ways: (() => {
        const res = applyLocalization(suggestion.work_ways);
        return Array.isArray(res) ? res : res?.data || [];
      })()
    };
  });
}

/**
 * Process resource suggestions (huca) into display items
 * 
 * @param resourceSuggestions - Array of resource suggestions
 * @param projects - Array of project data for lookups
 * @returns Array of display items ready for rendering
 */
export function processResourceSuggestions(
  resourceSuggestions: ResourceSuggestionData[],
  projects: ProjectData[],
  t: TranslateFn = identityT
): DisplayItem[] {
  if (!resourceSuggestions || !Array.isArray(resourceSuggestions)) {
    return [];
  }

  return resourceSuggestions.map(huca => {
    // Basic info
    const projectId = huca.projectId;
    // Check if we have project data in store, if not rely on huca embedded data
    // Usually extracting uses 'projectHelper' which looks up by ID.
    // But huca extraction embedded 'projectName' and 'srcb'.

    // We try to get "real" project info if available to ensure consistency (like member counts)
    const projectInfo = createProjectInfo(projectId);

    // Fallback/Override with huca specific embedded data. Project-less needs
    // carry a wish (concierge) or demand-pool (maagad) identity instead
    // (PLAN_HUB_LEV_DEMAND_SYNC r2).
    const isMaagad = !!(huca.maagadId || huca.maagadName || huca.source === 'maagad');
    const isConcierge =
      !isMaagad && !projectId && !!(huca.ratsonId || huca.ratsonName || huca.source === 'concierge');
    const finalProjectName = isMaagad
      ? huca.maagadName
        ? t('lev.feed.maagadNamed', { name: huca.maagadName })
        : t('lev.feed.maagad')
      : isConcierge
        ? t('lev.feed.concierge')
        : (huca.projectName || projectInfo.projectName);
    const finalSrc = isConcierge
      ? '/logo-concierge.png'
      : (huca.srcb || projectInfo.src || projectInfo.profilePic?.data?.attributes?.url || '');

    // The resource Askm flow needs a rikma — wish/maagad needs are answered
    // on their source page instead.
    const sourceHref = isMaagad && huca.maagadId
      ? `/maagad/${huca.maagadId}`
      : isConcierge && huca.ratsonId
        ? `/wish/${huca.ratsonId}`
        : null;
    const offerHref = !projectId ? sourceHref : null;

    const restime = getProjectRestime(projectId);

    // A rikma counter on the candidate's own application (Path B2) is actionable
    // for the candidate → jumps from the suggestion band to VOTE_PENDING.
    const awaitingMyResponse = huca.myRoundProposedBy === 'project';
    const basePriority = awaitingMyResponse
      ? PRIORITY_BAND.VOTE_PENDING
      : PRIORITY_BAND.SUGGESTION;

    return {
      ani: 'huca',
      azmi: 'hazaa',
      pl: basePriority,
      coinlapach: `huca-${huca.id}`,

      ...projectInfo,

      // Huca specific
      id: huca.id,
      price: huca.price,
      mashname: huca.mashname,
      myp: huca.myp,
      easy: huca.easy,
      kindOf: huca.kindOf,
      sqedualed: huca.sqedualed,
      sqedualedf: huca.sqedualedf,
      restime: restime, // from helper
      spnot: huca.spnot,
      descrip: huca.descrip,
      oid: huca.oid,
      already: huca.already,
      declineddarra: huca.declineddarra,

      // Pass through
      ...huca,

      // Source identity — set AFTER the passthrough so the branded values win
      // over huca's raw (possibly empty) projectName/srcb for wish/maagad needs.
      projectName: finalProjectName,
      src: finalSrc, // project pic for huca logic is 'srcb'
      srcb: finalSrc, // the card wiring reads srcb directly
      sourceHref,
      offerHref
    };
  });
}

/**
 * Process pending resources (pmashes) into display items
 * 
 * Pure function that transforms raw pending resource data into display items.
 * Includes complete logic for:
 * - Voting calculations (already voted, vote counts, orderon logic)
 * - Message history construction (votes, diun/chat, negotiations)
 * - Negotiation diffs visualization (comparing nego proposals with current values)
 * - Priority calculation based on voting status
 * 
 * @param pmashes - Array of pending resource data
 * @param projects - Array of project data for lookups
 * @returns Array of display items ready for rendering
 */
export function processPmashes(
  pmashes: PendResourceData[],
  projects: ProjectData[],
  t: TranslateFn = identityT
): DisplayItem[] {
  if (!pmashes || !Array.isArray(pmashes)) {
    return [];
  }

  return pmashes.map(pmash => {
    // 1. Basic Project Info
    const projectInfo = createProjectInfo(pmash.projectId);
    const myid = pmash.myid; // Viewer ID from extraction

    // 2. Voting Logic
    const users = pmash.users || [];
    const diun = pmash.diun || [];
    const nego_mashes = pmash.nego_mashes?.data || [];
    // Current round = highest existing vote order. Only a negotiation advances
    // it (submitNegoMash casts a vote at ordern+1), so the votes already reflect
    // the latest round. Counting nego_mashes here would over-count when two
    // members negotiate the same round before refreshing, pushing orderon past
    // every real vote so consensus can never be reached. Matches voteOnPmash.ts.
    const orderon = users.reduce((max: number, v: any) => Math.max(max, v.order || 0), 0);

    // Extract user IDs who voted
    const uids: string[] = [];
    for (const vote of users) {
      const voterId = vote.users_permissions_user?.data?.id;
      if (voterId) {
        uids.push(voterId);
      }
    }

    // Voting calculations
    let already = false;
    let mypos = null;
    let noofusersOk = 0;
    let noofusersNo = 0;
    let cv = 0; // counted votes

    // Check if viewer voted on current version
    if (myid && uids.includes(myid)) {
      for (const vote of users) {
        if (vote.users_permissions_user?.data?.id === myid) {
          if (vote.order == orderon) {
            already = true;
            mypos = vote.what;
          }
        }
      }
    }

    // Count votes for current version (orderon)
    // Complex logic from old code to handle re-voting scenarios
    for (const vote of users) {
      const voterId = vote.users_permissions_user?.data?.id;

      if (vote.order == orderon) {
        cv += 1;
        if (vote.what === true) {
          noofusersOk += 1;
        } else if (vote.what === false) {
          noofusersNo += 1;
        }
      } else {
        // Check for duplicate votes (user voted on old version and new version)
        const occurrences = uids.filter(id => id === voterId).length;

        if (occurrences > 1) {
          // User has multiple votes, check if they voted on current version
          const hasCurrentVote = users.some(
            u => u.users_permissions_user?.data?.id === voterId && u.order === orderon
          );

          if (!hasCurrentVote) {
            cv += 1;
            noofusersNo += 1;
          }
        } else {
          // User only voted on old version
          cv += 1;
          noofusersNo += 1;
        }
      }
    }

    const restime = getProjectRestime(pmash.projectId);
    const user_1s = getProjectUsers(pmash.projectId) || [];
    const noofusers = projectInfo.noof;

    // uids = all ids beside my id in flat array
    const uids_members = (projectInfo.pid || []).filter(id => id !== myid);

    const noofusersWaiting = noofusers - cv;

    // 3. Build Message History
    const messege: any[] = [];

    // 3.1 Vote messages
    if (users.length > 0) {
      for (const vote of users) {
        const voterId = vote.users_permissions_user?.data?.id;
        const voterInfo = createUserInfo(pmash.projectId, voterId);
        const voterName = voterInfo.username || t('lev.feed.someone');
        const voteBase =
          vote.what === false
            ? t('lev.feed.voteAgainst', { name: voterName })
            : t('lev.feed.voteFavor', { name: voterName });

        messege.push({
          message: escHtml(`${voteBase}${vote.order != orderon ? ` ${t('lev.feed.oldVersionParen')}` : ''}`),
          what: vote.what,
          pic: voterInfo.src,
          sentByMe: voterId === myid,
          changed: vote.order < orderon
        });
      }
    }

    // 3.2 Diun (chat) messages
    if (diun.length > 0) {
      for (const chat of diun) {
        const chatUserId = chat.users_permissions_user?.data?.id;
        const chatUserInfo = createUserInfo(pmash.projectId, chatUserId);

        messege.push({
          message: chat.why || '',
          what: chat.what,
          pic: chatUserInfo.src,
          sentByMe: chatUserId === myid
        });
      }
    }

    // 3.3 Negotiation messages with detailed diffs
    if (nego_mashes.length > 0) {
      for (const nego of nego_mashes) {
        const negoAttrs = nego.attributes;
        const negoUserId = negoAttrs.users_permissions_user?.data?.id;
        const negoUserInfo = createUserInfo(pmash.projectId, negoUserId);

        // Build negotiation message with field-by-field comparison
        const negoName = negoUserInfo.username || t('lev.feed.someone');
        let negoMsg = `<span class="underline">${escHtml(t('lev.feed.didNego', { name: negoName }))}</span>`;

        // Compare hm (quantity)
        if (negoAttrs.hm && negoAttrs.hm !== pmash.hm) {
          negoMsg += `<br>⚙️ ${escHtml(t('lev.feed.diffResQty', { current: pmash.hm ?? 0, previous: negoAttrs.hm ?? 0 }))}`;
        }

        // Compare price
        if (negoAttrs.price && negoAttrs.price !== pmash.price) {
          negoMsg += `<br>⚙️ ${escHtml(t('lev.feed.diffResPrice', { current: pmash.price ?? 0, previous: negoAttrs.price ?? 0 }))}`;
        }

        // Compare easy (offered value)
        if (negoAttrs.easy && negoAttrs.easy !== pmash.easy) {
          negoMsg += `<br>⚙️ ${escHtml(t('lev.feed.diffResOffered', { current: pmash.easy ?? 0, previous: negoAttrs.easy ?? 0 }))}`;
        }

        // Totals by the books' own function ($lib/resources/value): the terms now, and before.
        const worth = (each: any, terms: any) => {
          const at = {
            kindOf: terms.kindOf || pmash.resourceType,
            price: Number(each) || 0,
            units: terms.hm || pmash.hm,
            start: terms.sqadualed || pmash.sqadualed,
            end: terms.sqadualedf || pmash.sqadualedf
          };
          return Math.round(100 * (pmash.recurring ? cycleValue(at) : resourceValue(at))) / 100;
        };

        // Total price calculation
        if (negoAttrs.price !== pmash.price || negoAttrs.hm !== pmash.hm) {
          const currentTotal = worth(pmash.price, {});
          const negoTotal = worth(negoAttrs.price || pmash.price, negoAttrs);
          negoMsg += `<br>⚙️ ${escHtml(t('lev.feed.diffResTotal', { current: currentTotal, previous: negoTotal }))}`;
        }

        // Total easy calculation
        if (negoAttrs.easy !== pmash.easy || negoAttrs.hm !== pmash.hm) {
          const currentEasyTotal = worth(pmash.easy, {});
          const negoEasyTotal = worth(negoAttrs.easy || pmash.easy, negoAttrs);
          negoMsg += `<br>⚙️ ${escHtml(t('lev.feed.diffTotal', { current: currentEasyTotal, previous: negoEasyTotal }))}`;
        }

        // Compare name
        if (negoAttrs.name && negoAttrs.name !== pmash.name) {
          negoMsg += `<br>⚙️ ${escHtml(t('lev.feed.diffName', { current: pmash.name, previous: negoAttrs.name }))}`;
        }

        // Compare description
        if (negoAttrs.descrip && negoAttrs.descrip !== pmash.descrip) {
          negoMsg += `<br>⚙️ ${escHtml(t('lev.feed.diffDescription', { current: pmash.descrip, previous: negoAttrs.descrip }))}`;
        }

        // Compare special notes (spnot/hearotMeyuchadot)
        if (negoAttrs.spnot && negoAttrs.spnot !== pmash.spnot) {
          negoMsg += `<br>⚙️ ${escHtml(t('lev.feed.diffNotes', { current: pmash.spnot, previous: negoAttrs.spnot }))}`;
        }

        // Compare kindOf (resource type)
        if (negoAttrs.kindOf && negoAttrs.kindOf !== pmash.resourceType) {
          negoMsg += `<br>⚙️ ${escHtml(
            t('lev.feed.diffResKind', {
              current: resourceKindLabel(pmash.resourceType, t),
              previous: resourceKindLabel(negoAttrs.kindOf, t)
            })
          )}`;
        }

        messege.push({
          message: negoMsg,
          what: true,
          pic: negoUserInfo.src,
          timestamp: new Date(negoAttrs.createdAt),
          sentByMe: negoUserId === myid
        });
      }
    }

    // Sort messages chronologically (oldest first)
    messege.sort((a, b) => {
      const timeA = a.timestamp ? a.timestamp.getTime() : 0;
      const timeB = b.timestamp ? b.timestamp.getTime() : 0;
      return timeA - timeB;
    });

    // 4. Priority Calculation
    const priority = votePriority(already, users.length);

    const { src2, ...projectInfoWithoutSrc2 } = projectInfo;
    const { nego_mashes: _rawNego, ...pmashRest } = pmash;

    return {
      // Common display fields
      ani: 'pmashes',
      azmi: 'harchava',
      pl: priority,
      coinlapach: `pmash-${pmash.id}`,

      // Project Info without src2
      ...projectInfoWithoutSrc2,
      src: src2 || '',

      // Pmash-specific fields
      pendId: pmash.id,
      name: pmash.name,
      descrip: pmash.descrip,
      hearotMeyuchadot: pmash.spnot,
      kindOf: pmash.resourceType,
      hm: pmash.hm,
      price: pmash.price,
      easy: pmash.easy,
      linkto: pmash.linkto,
      location: pmash.location,
      sqadualed: pmash.sqadualed,
      sqadualedf: pmash.sqadualedf,

      // Recurring expense flags (open-ended monthly/yearly cost, approved monthly)
      recurring: pmash.recurring === true,
      recurringNoEnd: pmash.recurringNoEnd === true,
      cycleSize: pmash.cycleSize ?? 1,
      pricePerUnit: pmash.pricePerUnit,

      // Timegrama
      timegramaId: pmash.timegramaId,
      timeGramaDate: pmash.timegramaDate,

      // Voting & Status
      users,
      uids: uids_members,
      already,
      mypos,
      cv,
      mdate: null,
      noofusers,
      restime,
      user_1s,
      noofusersOk,
      noofusersNo,
      noofusersWaiting,
      orderon,

      // Messages
      messege,
      diun,
      nego_mashes,

      // Additional fields
      myid,
      mshaabId: pmash.mashaabimId,
      created_at: pmash.createdAt,

      // Pass through all other fields from raw data
      ...pmashRest,
      when: itemWhen(pmash.createdAt)
    };
  });
}

/**
 * Process resource requests into display items
 * 
 * Pure function that transforms raw resource request data into display items.
 * Does not modify input data.
 * 
 * @param wegets - Array of resource request data
 * @param projects - Array of project data for lookups
 * @returns Array of display items ready for rendering
 */
export function processWegets(
  wegets: ResourceRequestData[],
  projects: ProjectData[]
): DisplayItem[] {
  if (!wegets || !Array.isArray(wegets)) {
    return [];
  }

  return wegets.map(weget => {
    // Use projectHelpers to get project info
    const projectInfo = createProjectInfo(weget.projectId);

    // Use helper for user info (Fixes src, username, uid consistency)
    const userInfo = createUserInfo(weget.projectId, weget.userId);

    const myid = weget.myid;

    // Logic from crMaap - letters function for name styling
    const rawName = weget.spName || '';
    const rt = letters(rawName);

    // Voting logic from crMaap
    const delivery = (weget as any).delivery ?? null;
    const users = delivery
      ? (weget.vots || []).map((v: any) => ({ ...v, why: wordsOf(v.why) }))
      : weget.vots || [];
    let uids: string[] = [];
    let already = false;
    let mypos = null;
    let noofusersOk = 0;
    let noofusersNo = 0;
    let whyno: string[] = [];
    let whyes: string[] = [];
    let what: boolean[] = [];

    // Vote rounds: a counter-offer (submitNegoMaap, proposeDelivery) casts the
    // proposer's vote at order+1, so the highest order is the current round. A one-off
    // resource nobody said was brought has no round yet: the next one will be the first.
    const orderon =
      users.reduce((max: number, u: any) => Math.max(max, u.order || 0), 0) +
      (delivery?.stage === 'waiting' ? 1 : 0);
    const votesThisRound = users.filter((u: any) => (u.order || 0) === orderon);

    // Process votes - first pass to collect uids and what array (current round)
    for (const u of votesThisRound) {
      if (u.users_permissions_user?.data?.id) {
        uids.push(u.users_permissions_user.data.id);
      }
      what.push(u.what);
    }

    // Check if I voted in the current round
    if (myid && uids.includes(myid)) {
      already = true;
      const myVote = votesThisRound.find((u: any) => u.users_permissions_user?.data?.id === myid);
      if (myVote) {
        mypos = myVote.what;
      }
    }

    // Count votes (current round only)
    for (const u of votesThisRound) {
      if (u.what === true) {
        noofusersOk++;
        if (u.why) whyes.push(u.why);
      } else if (u.what === false) {
        noofusersNo++;
        if (u.why) whyno.push(u.why);
      }
    }

    const memberCount = projectInfo.noof || 0;
    const noofusersWaiting = memberCount - votesThisRound.length;

    // Votes awaiting my action; drop to the done band once I've voted — or
    // while the cycle cannot be signed until its responsible member reports
    // (PLAN_INSIDE_EXPERIENCE I1: nothing for me to do, so not first).
    const cycleBlocked = waitsOnOthers({
      ani: 'wegets',
      isRecurringCycle: weget.isRecurringCycle === true,
      responsibleUserId: weget.responsibleUserId,
      myid,
      cycleReported: (weget as any).cycleReported,
      delivery,
      giverId: (weget as any).giverId
    });
    const basePriority = votePriority(already || cycleBlocked, users.length);

    return {
      // Pass through all other fields from raw data FIRST so they can be overridden
      ...weget,

      // Common display fields
      ani: 'wegets',
      azmi: 'ishrur', // Keep 'ishrur' to match old code
      pl: basePriority,
      coinlapach: `weget-${weget.id}`,

      // Pass project info from helper (overwrites fields if needed)
      ...projectInfo,

      // User Info from Helper (Fixes src, username, uid consistency)
      // This MUST be after ...weget to overwrite the default src from extractor
      src: userInfo.src || '',
      uid: userInfo.uid,
      ...nameFieldsOf(userInfo), username: userInfo.username,

      // Weget-specific fields from crMaap
      myp: weget.myp,
      spid: weget.spId,
      omid: weget.openMashaabimId,
      askId: weget.id,
      users,
      hm: weget.unit,
      openName: weget.openName,
      easy: weget.easy,
      price: weget.price,
      sqadualed: weget.sqadualed,
      sqadualedf: weget.sqadualedf,
      spnot: weget.spnot,
      kindOf: weget.kindOf,
      name: rt[0],
      // The untouched original. `name` is the same string now that
      // `letters()` no longer reverses, but HTML surfaces still read this.
      nameRaw: rawName,
      stylef: rt[1],
      st: rt[2],
      projectId: weget.projectId,
      projectName: projectInfo.projectName,
      noof: projectInfo.noof,
      src2: projectInfo.src2,
      myid: myid,

      // Voting fields
      uids,
      what,
      already,
      mypos,
      noofusersOk,
      noofusersNo,
      whyno,
      whyes,
      noofusersWaiting,

      // Current voting round (advanced by a counter-offer)
      orderon,

      // Recurring monthly resource cycle fields
      isRecurringCycle: weget.isRecurringCycle === true,
      mashabetahalichId: weget.mashabetahalichId,
      cycleIndex: weget.cycleIndex,
      cycleStart: weget.cycleStart,
      cycleEnd: weget.cycleEnd,
      quantityDelivered: weget.quantityDelivered,
      pricePerUnit: weget.pricePerUnit,
      responsibleUserId: weget.responsibleUserId,
      timegramaId: weget.timegramaId,
      timegramaDate: weget.timegramaDate,
      timegramaDone: weget.timegramaDone,
      when: itemWhen(weget.createdAt)
    };
  });
}

/**
 * Process profit distribution requests into display items
 * 
 * Pure function that transforms raw haluka data into display items.
 * Does not modify input data.
 * 
 * @param halukas - Array of haluka (tosplit) data
 * @param projects - Array of project data for lookups
 * @returns Array of display items ready for rendering
 */
export function processHalukas(
  halukas: HalukaData[],
  projects: ProjectData[]
): DisplayItem[] {
  if (!halukas || !Array.isArray(halukas)) {
    return [];
  }

  return halukas.map(haluka => {
    // Use projectHelpers to get project info
    const projectInfo = createProjectInfo(haluka.projectId);
    const myid = haluka.myid;

    // --- Rashbi Logic Implementation ---

    const users = haluka.users || [];
    let already = false;
    let noofusersOk = 0;
    let noofusersNo = 0;

    // 1. Prepare arrays for UI (rashbi: uids, what)
    // Note: In the new system we pass the full 'users' array, 
    // but we can compute derived stats here.
    const uids: string[] = [];

    for (const vote of users) {
      if (vote?.users_permissions_user?.data?.id) {
        uids.push(vote.users_permissions_user.data.id);
      }
    }

    // 2. Voting counts and 'already' status
    if (myid && uids.includes(myid)) {
      already = true;
    }

    for (const vote of users) {
      if (vote.what === true) {
        noofusersOk += 1;
      } else if (vote.what === false) {
        noofusersNo += 1;
      }
    }

    // 3. Waiting count
    const memberCount = projectInfo.noof || 0;
    const noofusersWaiting = memberCount - users.length;

    // 4. Priority Logic
    const basePriority = votePriority(already, users.length);

    return {
      // Common display fields
      ani: 'haluk',
      azmi: 'hachla', // Matched rashbi: 'azmi: hachla'
      pl: basePriority,
      coinlapach: `haluka-${haluka.id}`,

      // Pass project info from helper
      ...projectInfo,
      src: projectInfo.src2 || '',
      noofusers: projectInfo.noof,
      // Haluka/Tosplit fields
      pendId: haluka.id, // mapped from rashbi: pendId: projects[i].attributes.tosplits.data[j].id
      name: haluka.name,

      // Data Arrays
      users: users,
      uids: uids,
      halukot: haluka.halukot,
      hervach: haluka.hervach,
      // Platform (1💗1) service-share line for this proposal, if present
      // (SITE_SHARE_TRANSFER_SPEC.md §7). undefined when the cross-rikma schema
      // isn't live — the card then shows no platform row.
      siteShare: haluka.siteShare,

      // Status
      already,
      noofusersOk,
      noofusersNo,
      noofusersWaiting,

      // Raw data fallback
      ...haluka
    };
  });
}

/**
 * Process welcome messages into display items
 * 
 * Pure function that transforms raw welcome message data into display items.
 * Does not modify input data.
 * 
 * @param welcome - Array of welcome message data
 * @param projects - Array of project data for lookups
 * @returns Array of display items ready for rendering
 */
export function processWelcome(
  welcome: WelcomeData[],
  projects: ProjectData[]
): DisplayItem[] {
  if (!welcome || !Array.isArray(welcome)) {
    return [];
  }

  return welcome.map(welcomeMsg => {
    // Use projectHelpers to get project info
    const projectInfo = createProjectInfo(welcomeMsg.projectId);

    // Welcome messages have high priority in original (pl: 1)
    const basePriority = welcomeMsg.priority ?? 1;

    return {
      // Common display fields
      ani: 'walcomen',
      azmi: 'mesima', // Restored to 'mesima' to match old logic (was 'welcome')
      pl: basePriority,
      coinlapach: `welcome-${welcomeMsg.id}`,
      // Pass project info from helper
      ...projectInfo,
      src: projectInfo.src2 || '',
      projectName: projectInfo.projectName,

      // Welcome-specific fields
      welcomeId: welcomeMsg.id,
      message: welcomeMsg.message,
      details: welcomeMsg.details, // Restored field
      pd: welcomeMsg.pd,           // Restored field
      ...nameFieldsOf(welcomeMsg), username: welcomeMsg.username, // Restored field

      // Pass through all other fields from raw data
      ...welcomeMsg
    };
  });
}

/**
 * Process money transfers into display items
 * 
 * Pure function that transforms raw transfer data into display items.
 * Does not modify input data.
 * 
 * @param transfers - Array of transfer data
 * @param projects - Array of project data for lookups
 * @returns Array of display items ready for rendering
 */
export function processTransfers(
  transfers: TransferData[],
  projects: ProjectData[]
): DisplayItem[] {
  if (!transfers || !Array.isArray(transfers)) {
    return [];
  }

  return transfers.map(transfer => {
    // Use projectHelpers to get project info
    const projectInfo = createProjectInfo(transfer.projectId);

    // A transfer that waits for my confirmation opens the deck (pl 1 from the
    // extractor). Once my side is confirmed it waits for the other party, so it
    // drops with the cards I already voted on (PLAN_INSIDE_EXPERIENCE I1).
    const basePriority = waitsOnOthers({ ani: 'vidu', ...transfer })
      ? PRIORITY_BAND.VOTE_DONE
      : (transfer.priority ?? 90);

    // Process Chat Logic
    const messege: any[] = [];
    const chat = transfer.chat || [];
    const myid = transfer.myid;

    if (Array.isArray(chat)) {
      for (const c of chat) {
        const senderId = c.send?.data?.id;
        // Helper to get user info (pic)
        const userInfo = createUserInfo(transfer.projectId, senderId);

        messege.push({
          message: c.freetext,
          when: c.when,
          pic: userInfo.src || 'https://res.cloudinary.com/love1/image/upload/v1653053361/image_s1syn2.png',
          sentByMe: senderId === myid,
          seen: c.seen
        });
      }
    }

    return {
      // Common display fields
      ani: 'vidu',
      azmi: 'vidu',
      pl: basePriority,
      coinlapach: `transfer-${transfer.id}`,
      // Pass project info from helper
      ...projectInfo,
      src: projectInfo.src2 || '',

      // Transfer-specific fields
      transferId: transfer.id,
      amount: transfer.amount,
      messege: messege, // Add processed messages

      // Pass through all other fields from raw data
      ...transfer
    };
  });
}

/**
 * Process decisions into display items
 * 
 * Pure function that transforms raw decision data into display items.
 * Does not modify input data.
 * 
 * @param decisions - Array of decision data
 * @param projects - Array of project data for lookups
 * @returns Array of display items ready for rendering
 */
export function processDecisions(
  decisions: DecisionData[],
  projects: ProjectData[],
  t: TranslateFn = identityT
): DisplayItem[] {
  if (!decisions || !Array.isArray(decisions)) {
    return [];
  }

  return decisions.map(decision => {
    // 1. Basic Info
    const projectInfo = createProjectInfo(decision.projectId);
    const myid = decision.myid;
    const users = decision.users || []; // Votes

    // 2. Voting Logic
    let already = false;
    let mypos = null;
    let noofusersOk = 0;
    let noofusersNo = 0;
    let cv = 0;

    // My answer and the counts are on the *standing round* ($lib/decision/rounds):
    // a counter-proposal opens a new one, and a yes to the version it replaced
    // is not a yes to this one. A decision nobody countered is round 0, which
    // leaves out the legacy order-1 ("changed") votes exactly as before.
    const standing = decisionStandingVotes(users as any[]);
    if (myid) {
      const myVote = standing.find((u: any) => String(u?.users_permissions_user?.data?.id ?? u?.ide ?? '') === String(myid));
      if (myVote) {
        already = true;
        mypos = myVote.what;
      }
    }

    // Count votes
    for (const u of standing) {
      cv++;
      if (u.what === true) noofusersOk++;
      else if (u.what === false) noofusersNo++;
    }

    const memberCount = projectInfo.noof || 0;
    const noofusersWaiting = memberCount - cv;

    // 3. Priority Logic
    const basePriority = votePriority(already, users.length);

    // 4. Message Construction
    const messege: any[] = [];
    for (const u of users) {
      const uid = u.users_permissions_user?.data?.id;
      const voterInfo = createUserInfo(decision.projectId, uid);
      const voterName = voterInfo.username || t('lev.feed.someone');

      const isFavor = u.what === true;

      let msgText = escHtml(
        isFavor
          ? t('lev.feed.voteFavor', { name: voterName })
          : t('lev.feed.voteAgainst', { name: voterName })
      );
      if (u.why) {
        msgText += `<br>${escHtml(t('lev.feed.reason', { reason: u.why }))}`;
      }

      messege.push({
        message: msgText,
        what: u.what,
        pic: '', // hachla used empty string or src22 (which was empty string in hachla loop logic?)
        // hachla: let src22 = ''; ... pic: src22
        sentByMe: uid === myid,
        changed: u.order == 1
      });
    }

    // Common fields
    const commonFields = {
      ani: 'hachla',
      azmi: 'hachla',
      pl: basePriority,
      coinlapach: `decision-${decision.id}`,
      ...projectInfo,
      src: projectInfo.src2 || '',
      users,
      myid,
      already,
      mypos,
      cv,
      noofusersOk,
      noofusersNo,
      noofusersWaiting,
      messege,
      // Before `...decision` in every branch below, and the decision carries no
      // `when` of its own, so this survives the spread.
      when: itemWhen(decision.createdAt)
    };

    // Specific mapping based on Type
    if (decision.kind === 'saleClaim') {
      // Bilateral consensus: exactly two participants (reporter + holder).
      // Counts reflect signatures on the *standing* round, not rikma-wide votes.
      const sc = (decision as any).saleClaim;
      const standingOrder = sc?.standingOrder ?? 1;
      const signedIds = new Set(
        (users as any[])
          .filter((u) => Number(u.order) === standingOrder && u.what === true)
          .map((u) => String(u?.users_permissions_user?.data?.id ?? u?.ide ?? ''))
      );
      const ok = signedIds.size;
      console.log(`[saleClaim][process] decision ${decision.id} → card`, {
        standingOrder,
        signedOnStanding: ok,
        noofusersWaiting: Math.max(0, 2 - ok),
        holderId: sc?.holderId,
        reporterId: sc?.reporterId,
        iAmHolder: sc?.iAmHolder,
        iAmReporter: sc?.iAmReporter,
        hasStanding: !!sc?.standing,
        negomLen: (sc?.negom ?? []).length
      });
      return {
        ...commonFields,
        ...decision,
        pendId: decision.id,
        restime: getProjectRestime(decision.projectId),
        created_at: decision.createdAt,
        noof: 2,
        noofusersOk: ok,
        noofusersNo: 0,
        noofusersWaiting: Math.max(0, 2 - ok),
        // The extractor already gated this to "my turn", so I can act now.
        already: false,
        // …which also means high priority: commonFields.pl was computed as
        // VOTE_DONE (the round-1 signature counts as "already voted"), burying
        // the card at the end of the scroll. It genuinely awaits my action.
        pl: PRIORITY_BAND.VOTE_PENDING
      };
    } else if (decision.kind === 'archiveObject' || decision.kind === 'editObject') {
      // Archive/edit proposal (PLAN_OBJECT_ARCHIVAL). Rikma-wide consensus, but
      // counted on the *standing round* only — a signature on round 1 says
      // nothing about the counter that replaced it.
      const av = (decision as any).archive;
      const signedOnStanding = (av?.signedIds ?? []).length;
      const noof = av?.memberCount ?? (projectInfo.noof || 0);
      return {
        ...commonFields,
        ...decision,
        ani: 'archObject',
        azmi: 'hachla',
        pendId: decision.id,
        restime: getProjectRestime(decision.projectId),
        created_at: decision.createdAt,
        noof,
        noofusersOk: signedOnStanding,
        noofusersNo: 0,
        noofusersWaiting: Math.max(0, noof - signedOnStanding),
        // On the heart the extractor only emits it while it is my move, so it
        // is never "already handled" — and it must not sink to the end of the
        // scroll. A focused vote page can also show one I have already signed
        // (`includeNotMyTurn`), and there `already` is what turns the card
        // read-only.
        already: av ? av.myTurn === false : false,
        pl: av && av.myTurn === false ? PRIORITY_BAND.VOTE_DONE : PRIORITY_BAND.VOTE_PENDING
      };
    } else if (decision.kind === 'stipendProgram' || decision.kind === 'stipendPledge') {
      // Subsistence stipend (PLAN_STIPEND). Counted on the standing round, and
      // against the *signers* — two people for a pledge, the whole rikma for a
      // program — because that is who the terms actually affect.
      const sv = (decision as any).stipend;
      const signed = (sv?.signedIds ?? []).length;
      const noof = sv?.signerCount ?? (projectInfo.noof || 0);
      return {
        ...commonFields,
        ...decision,
        ani: 'stipend',
        azmi: 'hachla',
        pendId: decision.id,
        restime: getProjectRestime(decision.projectId),
        created_at: decision.createdAt,
        noof,
        noofusersOk: signed,
        noofusersNo: 0,
        noofusersWaiting: Math.max(0, noof - signed),
        // The extractor only emits it while it is my move; a focused vote page
        // can also show one I signed (`includeNotMyTurn`), and there `already`
        // is what turns the card read-only.
        already: sv ? sv.myTurn === false : false,
        pl: sv && sv.myTurn === false ? PRIORITY_BAND.VOTE_DONE : PRIORITY_BAND.VOTE_PENDING
      };
    } else if (decision.kind === 'promotion' || decision.kind === 'promoPolicy') {
      // Shop promotion / envelope (PLAN_SHOP_PROMOTIONS §3.3). Rikma-wide,
      // counted on the standing round only.
      const pv = (decision as any).promo;
      const signed = (pv?.signedIds ?? []).length;
      const noof = (decision as any).memberCount ?? (projectInfo.noof || 0);
      return {
        ...commonFields,
        ...decision,
        ani: 'promotion',
        azmi: 'hachla',
        pendId: decision.id,
        restime: getProjectRestime(decision.projectId),
        created_at: decision.createdAt,
        noof,
        noofusersOk: signed,
        noofusersNo: 0,
        noofusersWaiting: Math.max(0, noof - signed),
        already: pv ? pv.myTurn === false : false,
        pl: pv && pv.myTurn === false ? PRIORITY_BAND.VOTE_DONE : PRIORITY_BAND.VOTE_PENDING
      };
    } else if (decision.kind === 'sheirutpends') {
      return {
        ...commonFields,
        ...decision, // includes spdata
        pendId: decision.id,
        newpic: ""
      };
    } else {
      // Standard Decision (pic or other)
      return {
        ...commonFields,
        ...decision,
        pendId: decision.id,
        restime: getProjectRestime(decision.projectId),
        // newpic, newpicid are passed from decision extract
        created_at: decision.createdAt
      };
    }
  });
}

/**
 * Process product requests (sheirutpends) into display items
 * 
 * @param sheirutpends - Array of product request data
 * @param projects - Array of project data for lookups
 * @returns Array of display items ready for rendering
 */
export function processProductRequests(
  sheirutpends: ProductRequestData[],
  projects: ProjectData[],
  t: TranslateFn = identityT
): DisplayItem[] {
  if (!sheirutpends || !Array.isArray(sheirutpends)) {
    return [];
  }

  return sheirutpends.map(request => {
    const projectInfo = createProjectInfo(request.projectId);

    // Priority is set in the return once we know whether I've already voted.
    const myid = request.myid;
    const users = request.vots || [];
    const user_1s = getProjectUsers(request.projectId) || [];

    // Calculate max order for "Active" vote version
    const maxOrder = users.reduce((max: number, v: any) => Math.max(max, v.order || 0), 0);
    const orderon = maxOrder; // Active order

    let noofusersOk = 0;
    let noofusersNo = 0;
    let already = false;
    let mypos = null;
    let cv = 0;
    const uids: string[] = [];

    // Collect all unique uids
    for (const v of users) {
      if (v.users_permissions_user?.data?.id) {
        uids.push(v.users_permissions_user.data.id);
      }
    }

    // Check my status on CURRENT version
    if (myid) {
      const myVote = users.find((v: any) => v.users_permissions_user?.data?.id === myid && (v.order || 0) === orderon);
      if (myVote) {
        already = true;
        mypos = myVote.what;
      }
    }

    // Count effective votes (current order)
    for (const v of users) {
      if ((v.order || 0) === orderon) {
        cv++;
        if (v.what === true) noofusersOk++;
        else if (v.what === false) noofusersNo++;
      }
    }

    // Helper for waiting count
    const memberCount = projectInfo.noof || 0;
    const noofusersWaiting = memberCount - cv;

    // Build Messages (Optional but consistent)
    const messege: any[] = [];
    for (const v of users) {
      const uid = v.users_permissions_user?.data?.id;
      const info = createUserInfo(request.projectId, uid);
      const isCurrent = (v.order || 0) === orderon;
      const voterName = info.username || t('lev.feed.someone');
      const voteBase = v.what
        ? t('lev.feed.voteFavor', { name: voterName })
        : t('lev.feed.voteAgainst', { name: voterName });

      messege.push({
        message: escHtml(`${voteBase}${!isCurrent ? ` ${t('lev.feed.oldVersionParen')}` : ''}`),
        what: v.what,
        pic: info.src,
        timestamp: new Date() // Date not always available in extracted vots, could add to extractor
      });
    }

    return {
      // Common display fields
      ani: 'sheirutp',
      azmi: 'sheirut',
      pl: votePriority(already),
      coinlapach: `sheirutp-${request.id}`,

      // Project Info
      ...projectInfo,
      src: projectInfo.src2 || '',

      // Status Fields
      users,
      user_1s,
      uids, // All voters (history included)
      already,
      mypos,
      noofusersOk,
      noofusersNo,
      noofusersWaiting,
      orderon,
      messege, // For chat icon history if needed

      // Request-specific fields
      ...request,
      when: itemWhen(request.createdAt)
    };
  });
}

/**
 * Process approved sales into display items
 * 
 * Pure function that transforms raw sale data into display items.
 * Includes delivery confirmation voting, money transfer status, and chat.
 * 
 * @param sales - Array of sale data
 * @param projects - Array of project data for lookups
 * @returns Array of display items ready for rendering
 */
export function processSales(
  sales: SaleData[],
  projects: ProjectData[]
): DisplayItem[] {
  if (!sales || !Array.isArray(sales)) {
    return [];
  }

  return sales.map(sale => {
    const projectInfo = createProjectInfo(sale.projectId);
    const myid = sale.myid;
    const weFinnishVotes = sale.weFinnish || [];

    // Calculate delivery confirmation status
    let deliveryConfirmedCount = 0;
    let alreadyVoted = false;
    let myDeliveryVote = null;

    for (const vote of weFinnishVotes) {
      const voterId = vote.users_permissions_user?.data?.id;
      if (vote.what === true) {
        deliveryConfirmedCount++;
      }
      if (voterId === myid) {
        alreadyVoted = true;
        myDeliveryVote = vote.what;
      }
    }

    const memberCount = projectInfo.noof || 0;
    const deliveryPending = memberCount - deliveryConfirmedCount;

    // Check if current user can receive money (iCanGetMonay is now an array)
    const moneyReceivers = sale.iCanGetMonay || [];
    const isMoneyRecipient = moneyReceivers.some((u: any) => String(u.id) === String(myid));

    // Check if money was transferred to current user
    const moneyTransferredToMe = sale.iTransferedTo?.id === myid && sale.iTransferMoney;

    // Priority calculation:
    // - Higher priority if money needs to be received and user is recipient
    // - Higher if delivery needs confirmation
    // - Lower if already fully processed
    // Pending while I still owe a delivery vote; drops to the done band once I've voted.
    let basePriority = votePriority(alreadyVoted);
    if (moneyTransferredToMe && !sale.moneyTransfered) {
      basePriority = PRIORITY_BAND.VOTE_PENDING; // money still needs confirmation
    }

    // Build status indicators
    const status = {
      customerConfirmedDelivery: sale.iGotIt,
      customerSaysTransferred: sale.iTransferMoney,
      projectConfirmedMoney: sale.moneyTransfered,
      productDelivered: sale.productExepted,
      deliveryVoteCount: deliveryConfirmedCount,
      totalMembers: memberCount
    };

    return {
      // Common display fields
      ani: 'sale',
      azmi: 'sale',
      pl: basePriority,
      coinlapach: `sale-${sale.id}`,

      // Project Info
      ...projectInfo,
      src: projectInfo.src2 || '',

      // Sale-specific status
      status,
      alreadyVoted,
      myDeliveryVote,
      deliveryConfirmedCount,
      deliveryPending,
      isMoneyRecipient,
      moneyTransferredToMe,

      // Pass through all sale data
      ...sale
    };
  });
}

/**
 * Process approved purchases into display items
 * 
 * @param purchases - Array of purchase data
 * @param projects - Array of project data for lookups
 * @returns Array of display items ready for rendering
 */
export function processPurchases(
  purchases: SaleData[],
  projects: ProjectData[]
): DisplayItem[] {
  if (!purchases || !Array.isArray(purchases)) {
    return [];
  }

  return purchases.map(purchase => {
    const projectInfo = createProjectInfo(purchase.projectId);
    const myid = purchase.myid;
    
    // Pending while I still owe an action (receive / pay); once both are done
    // it's just waiting on the seller, so drop it to the done band.
    const awaitingSeller = purchase.iGotIt && purchase.iTransferMoney;
    const basePriority = awaitingSeller
      ? PRIORITY_BAND.VOTE_DONE
      : PRIORITY_BAND.VOTE_PENDING;

    const status = {
      iGotIt: purchase.iGotIt,
      iTransferMoney: purchase.iTransferMoney,
      sellerConfirmedMoney: purchase.moneyTransfered,
      sellerSaysDelivered: purchase.productExepted
    };

    return {
      // Common display fields
      ani: 'buy',
      azmi: 'buy',
      pl: basePriority,
      coinlapach: `buy-${purchase.id}`,

      // Project Info
      ...projectInfo,
      src: projectInfo.src2 || '',

      // Purchase-specific status
      status,

      // Pass through all data
      ...purchase
    };
  });
}

/**
 * Stipend cycles I owe as a funder (PLAN_STIPEND §8).
 *
 * "המחזור נסגר: 42 שעות × ₪50 = ₪2,100 — לשלם". These need my action, so they
 * sit in the VOTE_PENDING band alongside the site-share payables. The amount
 * arrives already computed from approved hours — the card never does the math.
 *
 * Pure function; does not modify input.
 */
export function processStipendPayables(
  payables: StipendPayableData[],
  projects: ProjectData[]
): DisplayItem[] {
  if (!payables || !Array.isArray(payables)) {
    return [];
  }

  return payables.map(p => {
    const projectInfo = createProjectInfo(p.projectId);
    return {
      ani: 'stipendpay',
      azmi: 'stipendpay',
      pl: PRIORITY_BAND.VOTE_PENDING + 22,
      coinlapach: `stipendpay-${p.pledgeId}-${p.cycleEnd}`,
      ...projectInfo,
      projectId: p.projectId,
      src: projectInfo.src2 || '',
      ...p
    };
  });
}

/**
 * Stipend money sent to me, awaiting my "it arrived" (PLAN_STIPEND §6).
 *
 * The highest-value card in the feature: nothing moves in the equity books
 * until this is answered — and silence for the rikma's restime answers it the
 * same way, so the card is a courtesy, not a gate.
 *
 * Pure function; does not modify input.
 */
export function processStipendConfirmations(
  confirmations: StipendConfirmationData[],
  projects: ProjectData[]
): DisplayItem[] {
  if (!confirmations || !Array.isArray(confirmations)) {
    return [];
  }

  return confirmations.map(c => {
    const projectInfo = createProjectInfo(c.projectId ?? '');
    return {
      ani: 'stipendconfirm',
      azmi: 'stipendconfirm',
      pl: PRIORITY_BAND.VOTE_PENDING + 23,
      coinlapach: `stipendconfirm-${c.paymentId}`,
      ...projectInfo,
      projectId: c.projectId ?? '',
      projectName: c.projectName || projectInfo.projectName || '',
      src: projectInfo.src2 || '',
      ...c
    };
  });
}

/**
 * A settled stipend cycle whose money has not moved yet (PLAN_STIPEND §6).
 *
 * Both sides get the card, because arranging a transfer is a conversation:
 * the funder needs somewhere to say "sent", the recipient somewhere to say
 * where to send it. It sits with the other money cards that need an answer —
 * a stipend nobody transfers is the one failure this whole feature exists to
 * prevent.
 *
 * Keyed on the payment, so it disappears the moment the payment leaves
 * `pending` on the next load.
 *
 * Pure function; does not modify input.
 */
export function processStipendTransfers(
  transfers: StipendTransferData[],
  projects: ProjectData[]
): DisplayItem[] {
  if (!transfers || !Array.isArray(transfers)) {
    return [];
  }

  return transfers.map(tr => {
    const projectInfo = createProjectInfo(tr.projectId ?? '');
    return {
      ani: 'stipendtransfer',
      azmi: 'stipendtransfer',
      pl: PRIORITY_BAND.VOTE_PENDING + 21,
      coinlapach: `stipendtransfer-${tr.paymentId}`,
      ...projectInfo,
      projectId: tr.projectId ?? '',
      projectName: tr.projectName || projectInfo.projectName || '',
      src: projectInfo.src2 || '',
      ...tr
    };
  });
}

/**
 * Stipend I have earned this cycle and nobody has settled yet (PLAN_STIPEND §6).
 *
 * Informational, not a to-do: the next move belongs to the funder, so it sits
 * *below* the action bands rather than competing with cards that need an
 * answer. It is here at all because the recipient had no way to see the month
 * adding up — the funder's pay card carried the only copy of this number
 * (docs/inprogress/FIXES.md §10).
 *
 * Keyed on the cycle window, so a new month is a new card and a settled one
 * disappears on the next load.
 *
 * Pure function; does not modify input.
 */
export function processStipendAccruals(
  accruals: StipendAccrualData[],
  projects: ProjectData[]
): DisplayItem[] {
  if (!accruals || !Array.isArray(accruals)) {
    return [];
  }

  return accruals.map(a => {
    const projectInfo = createProjectInfo(a.projectId ?? '');
    return {
      ani: 'stipendaccrued',
      azmi: 'stipendaccrued',
      pl: PRIORITY_BAND.OTHER + 12,
      coinlapach: `stipendaccrued-${a.pledgeId}-${a.cycleEnd}`,
      ...projectInfo,
      projectId: a.projectId ?? '',
      projectName: a.projectName || projectInfo.projectName || '',
      src: projectInfo.src2 || '',
      ...a
    };
  });
}

/**
 * Merge multiple arrays of display items and sort by priority
 * 
 * Pure function that combines arrays and sorts them.
 * Does not modify input arrays.
 * 
 * @param arrays - Variable number of display item arrays to merge
 * @returns Single sorted array of all display items
 */
/**
 * Process committed-but-unpaid site-share contributions into display items.
 *
 * Each payable becomes a card prompting the member to pick a volunteer receiver
 * and send the transfer. These need the member's action, so they sit in the
 * VOTE_PENDING band (just after votes awaiting me). The card uses the GIVING
 * rikma's branding (rikmaName/rikmaLogo) since that's where the obligation arose.
 *
 * Pure function; does not modify input.
 */
export function processSiteSharePayables(
  payables: SiteSharePayableData[],
  projects: ProjectData[]
): DisplayItem[] {
  if (!payables || !Array.isArray(payables)) {
    return [];
  }

  return payables.map(p => {
    const projectInfo = createProjectInfo(p.projectId);

    return {
      // Common display fields
      ani: 'sitesharepay',
      azmi: 'sitesharepay',
      pl: PRIORITY_BAND.VOTE_PENDING + 20,
      coinlapach: `sitesharepay-${p.contributionId}`,
      // Project info (falls back to the payload's rikma branding)
      ...projectInfo,
      projectId: p.projectId,
      projectName: p.rikmaName || projectInfo.projectName || '',
      src: p.rikmaLogo || projectInfo.src2 || '',

      // Pass through all payable fields (contributionId, amount, volunteers, …)
      ...p
    };
  });
}

/**
 * Open (pending) site-share decisions whose split is NO LONGER shown as a haluka
 * card (it auto-approved by time). Each surfaces as a dedicated swiper card that
 * explains the already-approved split and asks the member to ratify their giving.
 *
 * `activeHalukaTosplitIds` is the set of tosplit ids currently rendered as haluka
 * cards (their gate-2 decision row already covers the member). We EXCLUDE any
 * decision whose tosplit is in that set, so the member never sees the same
 * decision twice — only the orphaned ones get this card.
 *
 * Pure function; does not modify input.
 */
export function processOpenSiteShareDecisions(
  decisions: OpenSiteShareDecisionData[],
  projects: ProjectData[],
  activeHalukaTosplitIds: Set<string> = new Set()
): DisplayItem[] {
  if (!decisions || !Array.isArray(decisions)) {
    return [];
  }

  return decisions
    .filter(d => !activeHalukaTosplitIds.has(String(d.tosplitId)))
    .map(d => {
      const projectInfo = createProjectInfo(d.projectId);

      return {
        // Common display fields
        ani: 'sitesharedecide',
        azmi: 'sitesharedecide',
        // Just after votes awaiting me, alongside the payables band.
        pl: PRIORITY_BAND.VOTE_PENDING + 21,
        coinlapach: `sitesharedecide-${d.contributionId}`,
        // Project info (falls back to the decision's rikma branding)
        ...projectInfo,
        projectId: d.projectId,
        projectName: d.projectName || projectInfo.projectName || '',
        src: d.projectLogo || projectInfo.src2 || '',

        // Pass through decision fields (contributionId, tosplitId, amounts, …)
        ...d
      };
    });
}

/**
 * Process community volunteer offers on wishes I own (concierge) into display
 * items. Each is an ask-like card awaiting my accept/reject, so it sits in the
 * VOTE_PENDING band. These wishes are project-less, so project info is empty —
 * the card renders the wish + volunteer + offered need directly off the item.
 */
export function processWishOffers(
  offers: WishOfferData[],
  _projects: ProjectData[]
): DisplayItem[] {
  if (!offers || !Array.isArray(offers)) {
    return [];
  }

  return offers.map((offer) => ({
    // Common display fields
    ani: 'wishoffer',
    azmi: 'wishoffer',
    pl: PRIORITY_BAND.VOTE_PENDING,
    coinlapach: `wishoffer-${offer.id}`,

    projectId: offer.projectId || '',
    projectName: offer.ratsonName || '',
    src: offer.ratsonLogo || offer.volunteerSrc || '',

    // Pass through all wish-offer fields (ratsonId, volunteer, missionName, …)
    ...offer,
    when: itemWhen(offer.createdAt)
  }));
}

export function mergeAndSort(...arrays: DisplayItem[][]): DisplayItem[] {
  // Flatten all arrays into one
  const merged = arrays.flat();

  // Sort by priority (pl field), lower numbers = higher priority
  return merged.sort((a, b) => {
    const priorityA = a.pl ?? 999;
    const priorityB = b.pl ?? 999;
    return priorityA - priorityB;
  });
}
