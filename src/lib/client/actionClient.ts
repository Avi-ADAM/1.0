/**
 * Client-side Action Helper for Unified Action System
 * 
 * This module provides a simple interface for executing actions from the client.
 * It handles API calls, error handling, and update strategies.
 * 
 * Usage:
 * ```typescript
 * import { executeAction, updateTask } from '$lib/client/actionClient';
 * 
 * // Generic action execution
 * const result = await executeAction('updateTask', {
 *   id: '123',
 *   projectId: '456',
 *   myIshur: true
 * });
 * 
 * // Type-safe action helper
 * const result = await updateTask({
 *   id: '123',
 *   projectId: '456',
 *   myIshur: true
 * });
 * 
 * if (result.success) {
 *   console.log('Task updated:', result.data);
 * } else {
 *   console.error('Error:', result.error);
 * }
 * ```
 */

import { browser } from '$app/env';
import { invalidate } from '$app/navigation';
import type { Shown } from '$lib/consent/specs/s2b';

// ============================================================================
// Type Definitions
// ============================================================================

/**
 * Action response from the server
 */
export interface ActionResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  updateStrategy?: {
    type: 'fullRefresh' | 'partialUpdate' | 'refetchScope' | 'optimistic' | 'none';
    config?: {
      dataKeys?: string[];
      updateFunction?: string;
      projectId?: string;
    };
  };
}

/**
 * Options for executing an action
 */
export interface ExecuteActionOptions {
  /** Fetch function (required in SSR context) */
  fetch?: typeof globalThis.fetch;

  /** Callback on successful action */
  onSuccess?: (data: any) => void;

  /** Callback on action error */
  onError?: (error: any) => void;

  /** Skip automatic update strategy execution */
  skipUpdateStrategy?: boolean;

  /** Show success toast notification */
  showSuccessToast?: boolean;

  /** Success message for toast */
  successMessage?: string;

  /** Show error toast notification */
  showErrorToast?: boolean;

  /** The numbers on the screen when the member pressed: what their device signs for
   *  hours, a resource or a stipend ($lib/consent/specs/s2b). Not sent. */
  shown?: Shown;
}

// ============================================================================
// Action Parameter Types
// ============================================================================

/**
 * Parameters for updateTask action
 */
export interface UpdateTaskParams {
  /** ID of the task (Act) to update */
  id: string;

  /** ID of the project containing the task */
  projectId: string;

  /** Task approval status by assignee */
  myIshur?: boolean;

  /** Task approval status by validator */
  valiIshur?: boolean;

  /** Whether the task is assigned */
  isAssigned?: boolean;

  /** Array of user IDs assigned to the task */
  uid?: string[];

  /** Array of mission IDs associated with the task */
  mesimabetahaliches?: string[];

  /** Mark the task as done */
  naasa?: boolean;

  /** Progress status (0–100) */
  status?: number;
}

/**
 * Parameters for createHaluka action
 */
export interface CreateHalukaParams {
  data: {
    project: string;
    usersend: string;
    userrecive: string;
    amount: number;
    matbea: string;
    confirmed: boolean;
    publishedAt: string;
  };
}

/**
 * Parameters for createTosplit action
 */
export interface CreateTosplitParams {
  data: {
    publishedAt: string;
    project: string;
    vots: Array<{
      what: boolean;
      users_permissions_user: string;
    }>;
    halukas: number[];
    hervachti: Array<{
      users_permissions_user: number;
      amount: number;
      mekabel: boolean;
      noten: boolean;
    }>;
    sales?: number[];
  };
}

/**
 * Parameters for timerStart action
 */
export interface TimerStartParams {
  /** ID of the mission to start timer for */
  missionId: string;

  /** ID of the project containing the mission */
  projectId: string;

  /** ID of the user starting the timer */
  userId: string;

  /** ID of existing timer to resume (optional) */
  timerId?: string;
}

/**
 * Parameters for timerStop action
 */
export interface TimerStopParams {
  /** ID of the timer to stop */
  timerId: string;

  /** ID of the project containing the mission */
  projectId: string;

  /** ID of the user stopping the timer */
  userId: string;

  /** Total accumulated hours (optional) */
  totalHours?: number;
}

/**
 * Parameters for timerSave action
 */
export interface TimerSaveParams {
  /** ID of the mission to save timer for */
  missionId: string;

  /** ID of the timer to save */
  timerId: string;

  /** ID of the project containing the mission */
  projectId: string;

  /** ID of the user saving the timer */
  userId: string;

  /** Total hours to commit */
  totalHours: number;

  /**
   * The acts (tasks) these hours are attributed to. Omitting the field leaves
   * whatever is already linked to the timer alone; sending an empty array is
   * how "unlink them all" is expressed.
   */
  tasks?: string[];
}

export interface CreateProcessParams {
  projectId: string;
  name: string;
  description?: string;
}

export interface AttachEntityToProcessParams {
  processId: string;
  projectId: string;
  entityType: 'pendm' | 'pmash' | 'openMission' | 'openMashaabim' | 'mesimabetahalich' | 'maap';
  entityId: string;
  name?: string;
}

export interface EnsureProcessForumParams {
  processId: string;
  projectId: string;
  forumId?: string;
  name?: string;
}

export interface EnsureStageForumParams {
  processId: string;
  projectId: string;
  entityType: 'ask' | 'mesimabetahalich';
  entityId: string;
  forumId?: string;
  name?: string;
}

export interface SubmitNegoMissionParams {
  pendId: string;
  projectId: string;
  timegramaId: string;
  isAsk: number;
  restime?: string;
  isOriginal?: boolean;
  ordern?: number;
  newValues?: Record<string, any>;
  originalValues?: Record<string, any>;
  newActs?: Array<{ shem: string; des?: string | null; link?: string | null; dateS?: string | null; dateF?: string | null }>;
  existingActsIds?: string[];
  snapshotActIds?: string[];
  actsChanged?: boolean;
  users?: Array<{ what: boolean; users_permissions_user: string; order?: number; zman?: string; ide?: number }>;
}

export interface SubmitNegoMashParams {
  pmashId: string;
  projectId: string;
  timegramaId?: string;
  restime?: string;
  isOriginal?: boolean;
  ordern?: number;
  newValues?: Record<string, any>;
  originalValues?: Record<string, any>;
  users?: Array<{ what: boolean; users_permissions_user: string; order?: number; zman?: string; ide?: number }>;
}

export interface ProposeOnOpenMashaabimParams {
  openMashaabimId: string;
  projectId: string;
  spId: string;
  missionName?: string;
  newValues?: Record<string, any>;
  originalValues?: Record<string, any>;
}

export interface CounterOnAskmParams {
  askmId: string;
  openMashaabimId?: string;
  projectId: string;
  ordern?: number;
  candidateUserId?: string;
  newValues?: Record<string, any>;
  users?: Array<{ what: boolean; users_permissions_user: any; order?: number; zman?: string; ide?: number }>;
}

export interface ProposeOnOpenMissionParams {
  openMissionId: string;
  projectId: string;
  newValues?: Record<string, any>;
  originalValues?: Record<string, any>;
}

export interface CounterOnAskParams {
  askId: string;
  openMissionId?: string;
  projectId: string;
  ordern?: number;
  candidateUserId?: string;
  newValues?: Record<string, any>;
  newActs?: Array<{ shem: string; des?: string | null; link?: string | null; dateS?: string | null; dateF?: string | null }>;
  existingActsIds?: Array<string | number>;
  actsChanged?: boolean;
  users?: Array<{ what: boolean; users_permissions_user: any; order?: number; zman?: string; ide?: number }>;
}

export interface AcceptCounterOnAskmParams {
  askmId: string;
  projectId: string;
  ordern?: number;
  users?: Array<{ what: boolean; users_permissions_user: any; order?: number; zman?: string; ide?: number }>;
}

export interface AcceptCounterOnAskParams {
  askId: string;
  projectId: string;
  ordern?: number;
  users?: Array<{ what: boolean; users_permissions_user: any; order?: number; zman?: string; ide?: number }>;
}

export interface CandidateCounterOnAskmParams {
  askmId: string;
  openMashaabimId?: string;
  projectId: string;
  ordern?: number;
  newValues?: Record<string, any>;
  users?: Array<{ what: boolean; users_permissions_user: any; order?: number; zman?: string; ide?: number }>;
}

export interface CandidateCounterOnAskParams {
  askId: string;
  openMissionId?: string;
  projectId: string;
  ordern?: number;
  newValues?: Record<string, any>;
  newActs?: Array<{ shem: string; des?: string | null; link?: string | null; dateS?: string | null; dateF?: string | null }>;
  existingActsIds?: Array<string | number>;
  actsChanged?: boolean;
  users?: Array<{ what: boolean; users_permissions_user: any; order?: number; zman?: string; ide?: number }>;
}

export interface CustomizeOpenMashaabimParams {
  openMashaabimId: string;
  projectId: string;
  spId: string;
  missionName?: string;
  newValues?: Record<string, any>;
}

export interface CustomizeOpenMissionParams {
  openMissionId: string;
  projectId: string;
  newValues?: Record<string, any>;
}

export type ActionKey =
  | 'createTask'
  | 'linkActToMission'
  | 'updateTask'
  | 'claimTask'
  | 'reportTask'
  | 'returnTask'
  | 'taskIssueRepos'
  | 'openIssueFromTask'
  | 'createMission'
  | 'completeMission'
  | 'counterFiniapruval'
  | 'createHaluka'
  | 'createTosplit'
  | 'updateTosplitProposal'
  | 'approveHaluka'
  | 'timerStart'
  | 'timerStop'
  | 'timerSave'
  | 'addVote'
  | 'approveSheirutpend'
  | 'rejectSheirutpend'
  | 'proposeSheirut'
  | 'requestSheirutJoin'
  | 'renewSheirutJoin'
  | 'createProcess'
  | 'attachEntityToProcess'
  | 'ensureProcessForum'
  | 'ensureStageForum'
  | 'updateProjectDetails'
  | 'proposeRikmaIdentity'
  // When the rikma splits its profits (PLAN_SPLIT_SCHEDULE)
  | 'proposeSplitRule'
  | 'proposeRikmaTools'
  | 'registerCatalogPlugin'
  // Whatever a member chooses to bring to the rikma's consent
  | 'bringToConsent'
  // Something of a store plugin, brought to the rikma's decision
  | 'proposeQuestion'
  // What a hosted store plugin keeps in a rikma (docs/HOWTO_ADD_PLUGIN.md)
  | 'saveHostedRecords'
  | 'deleteHostedRecord'
  | 'refreshPromoYoutube'
  | 'counterSplitRule'
  | 'counterDecision'
  | 'getDecisionDetails'
  | 'counterTosplitDate'
  | 'getSplitCalendar'
  | 'checkRikmaSlug'
  | 'createResource'
  | 'setRikmaCurrency'
  | 'submitNegoMission'
  | 'submitNegoMash'
  | 'submitNegoMaap'
  | 'proposeDelivery'
  | 'withdrawDelivery'
  | 'proposeOnOpenMashaabim'
  | 'counterOnAskm'
  | 'proposeOnOpenMission'
  | 'counterOnAsk'
  | 'acceptCounterOnAskm'
  | 'acceptCounterOnAsk'
  | 'reviveLapsedAsk'
  | 'withdrawCandidacy'
  | 'getMyApplications'
  | 'candidateCounterOnAskm'
  | 'candidateCounterOnAsk'
  | 'customizeOpenMashaabim'
  | 'customizeOpenMission'
  | 'getUserForums'
  | 'getForumThread'
  | 'getSubjectTimeline'
  | 'createChatMessage'
  | 'ensureVoteForum'
  | 'ensureHalukaForum'
  | 'ensureMissionForum'
  | 'ensureProjectForum'
  | 'linkTelegram'
  | 'getForumTypingTicket'
  | 'getPlatformProject'
  | 'createPlatformSale'
  | 'decideSiteShare'
  | 'getSiteShareDecision'
  | 'getSiteShareAggregate'
  | 'getOpenSiteShareDecisions'
  | 'seedSiteShareDecisions'
  | 'createSiteShareTransfer'
  | 'getSiteSharePayables'
  | 'getSiteShareArchive'
  | 'getRikmaSplitsArchive'
  | 'getSplitCover'
  | 'getRikmaMissing'
  | 'toggleGuideStatus'
  | 'registerPushDevice'
  | 'createMissionTemplate'
  | 'updateUserProfilePic'
  | 'updateUserBasic'
  | 'archiveUserResource'
  | 'addAskmChatEntry'
  | 'sendAskMessage'
  | 'addAskChatEntry'
  | 'createWeave'
  | 'markResourceDone'
  // Resource booking ledger (PLAN_RESOURCE_CALENDAR)
  | 'createResourceBooking'
  | 'confirmResourceBooking'
  | 'cancelResourceBooking'
  | 'blockResourceDates'
  | 'releaseResourceBooking'
  // Shifts (docs/inprogress/PLAN_SHIFTS.md §8)
  | 'declareShiftAvailability'
  | 'createShiftPlan'
  | 'updateShiftPlan'
  | 'setShiftPlanStatus'
  | 'releaseShiftAssignment'
  | 'getShiftWork'
  | 'saveFoundOffers'
  | 'saveFulfillmentStep'
  | 'saveShippingConfig'
  | 'respondFulfillmentStep'
  | 'setFulfillmentStepPaused'
  | 'archiveFulfillmentStep'
  | 'getFulfillmentWork'
  | 'takeFulfillmentAct'
  | 'completeFulfillmentAct'
  | 'completeFulfillmentWave'
  | 'handOffFulfillmentAct'
  | 'retryOrderFulfillment'
  // Stock from a resource (PLAN_SHOP_OPERATIONS A3)
  | 'receiveStock'
  | 'setResourceStock'
  | 'linkProductResource'
  | 'unlinkProductResource'
  | 'getPendmShiftPlan'
  | 'claimShiftHole'
  | 'reopenForShiftHole'
  | 'proposeShiftSwap'
  | 'decideShiftSwap'
  | 'logShiftHours'
  | 'linkShiftTimer'
  | 'setShiftRules'
  // Code rikma — GitHub connection (PLAN_CODE_RIKMA S2)
  | 'unlinkGithubAccount'
  | 'disconnectProjectRepo'
  // Merged PRs and reviews → hours for approval (PLAN_CODE_RIKMA S4)
  | 'claimGithubWork'
  // Registered since the unified action system landed, but never listed here —
  // which is why `weget.svelte` had three type errors on its own vote calls.
  | 'voteOnMaap'
  | 'finalizeJoinAcceptance'
  | 'finalizeAskmAcceptance'
  | 'provideAssignedResource'
  | 'releaseAssignedResource'
  | 'voteOnAskm'
  | 'dismissNotice'
  | 'restoreNotice'
  | 'saveNoticePrefs'
  | 'saveOwnAiKey'
  | 'testOwnAiKey'
  | 'deleteOwnAiKey'
  | 'dismissSelfNomination'
  | 'declineAskmRequest'
  | 'createSale'
  | 'setSupportPage'
  | 'createDonationSale'
  | 'requestDonation'
  | 'voteOnDecision'
  | 'counterSaleClaim'
  | 'createResourceRequest'
  | 'createPersonalResource'
  | 'createMashaabimRequest'
  | 'updateResourceRequest'
  | 'createMashaabim'
  | 'loadCatalog'
  | 'ensurePersonalRikma'
  | 'publishUserResourceAsProduct'
  | 'createMissionOffer'
  | 'updateMissionOffer'
  | 'createPersonalMatanot'
  | 'archivePersonalMatanot'
  | 'proposeObjectArchive'
  | 'proposeObjectEdit'
  | 'counterObjectChange'
  | 'previewArchiveMembership'
  // Subsistence stipend (PLAN_STIPEND)
  | 'proposeStipendPledge'
  | 'proposeStipendProgram'
  | 'counterStipendTerms'
  // Rikma as a partner (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md K3)
  | 'proposeRikmaStake'
  | 'signRikmaStake'
  | 'counterRikmaStake'
  | 'getRikmaStakes'
  | 'createStakeTransfer'
  | 'holdStakeTransfer'
  | 'confirmStakeIncome'
  | 'getStakeIncome'
  | 'settleStipendCycle'
  | 'resolveStipendOverCap'
  | 'confirmStipendPayment'
  | 'markStipendTransferSent'
  // Money transfer clock (docs/inprogress/PLAN_MONEY_TRANSFER_CONSENT.md T2)
  | 'confirmHaluka'
  | 'transferAct'
  | 'getTransfer'
  | 'publishStipendFundingRequest'
  | 'getStipendWork'
  | 'getStipendOverview'
  // Shop promotions (PLAN_SHOP_PROMOTIONS P3)
  | 'proposePromotion'
  | 'counterPromotion'
  | 'pausePromotion'
  | 'endPromotion'
  | 'proposePromoPolicy'
  | 'setMatanotDiscovery'
  | 'refreshMySuggestions'
  // The member's own opportunity box (PLAN_DISCOVERY_NETWORK stage 2)
  | 'submitOpportunities'
  | 'listMyOpportunities'
  | 'setOpportunityStatus'
  | 'setOpportunityFeedback'
  | 'getDiscoveryPrefs'
  | 'saveDiscoveryPrefs'
  // Members finding members (PLAN_DISCOVERY_NETWORK stage 4)
  | 'getPeopleForMe'
  | 'passSuggestedPerson'
  | 'getMyInviteTargets'
  | 'getInvitablePerson'
  | 'draftPartnerInvite'
  | 'sendPartnerInvite'
  | 'foundRikmaWithPartner'
  | 'getIncomingInvites'
  | 'setIncomingInviteStatus'
  | 'declineSpForMashaabim'
  | 'reportRecurringSaleCycle'
  | 'customerReportRecurringSaleCycle'
  // Planning boards (PLAN_PROJECT_PLANNING_BOARDS)
  | 'scanProjectDirections'
  | 'expandPlanBoard'
  | 'createPlanBoardFromText'
  | 'createPlanBoard'
  | 'updatePlanBoard'
  | 'createPlanItem'
  | 'updatePlanItem'
  | 'markPlanItemCreated'
  // Leads (PLAN_LEADS)
  | 'createLead'
  // Rikma events (PLAN_EVENTS_WEBINARS) — the member's side; the registrant's
  // actions are serviceAdmin-only and never called from the browser.
  | 'saveEvent'
  | 'proposeEvent'
  | 'logLeadActivity'
  | 'updateLeadStatus'
  | 'updateLeadPlan'
  | 'mergeLeads'
  | 'exportLeadContacts'
  | 'sendLeadOffer'
  | 'startOffsiteDeal'
  | 'messageLeadOnSite'
  | 'ensureLeadForum'
  // Onboarding: the starter boards a new rikma is born with (PLAN_ONBOARDING Track B)
  | 'seedPlanBoards'
  // Products — newmatana.svelte has always called this; the key was just missing here.
  | 'createComplexMatanot'
  // Mission progress percentage — the lev card and the moach progress board.
  | 'updateMissionStatus'
  // The rikma's shared library — documents, images, links
  // (PLAN_RIKMA_SHARED_INFO stage 1). No vault key here on purpose: a secret
  // never travels through this path.
  | 'createSpaceDoc'
  | 'updateSpaceDoc'
  | 'archiveSpaceDoc'
  | 'previewLink'
  // Assistant sessions — rikma import review screen (PLAN_AI_SIGNUP_CONCIERGE §4.5)
  | 'proposeRikmaBlueprint'
  | 'getAssistantSession'
  | 'setAssistantItems'
  | 'undoAssistantRevision'
  | 'materializeRikmaBlueprint'
  | 'importPlanBoardRows'
  | 'shareRikmaPreview'
  | 'claimAssistantSession'
  | 'startAssistantSession'
  | 'reviseAssistantSession'
  | 'applyAssistantSession'
  // Registered in $lib/server/actions/configs but missing from this list, so every
  // call to them was a svelte-check error. Added Dec 2026; keep it in step with
  // the registry when an action is added.
  | 'acceptRatsonProposal'
  | 'acceptSheirutQuote'
  | 'acceptWishOffer'
  | 'addConsensusIssue'
  | 'addConsensusOpinion'
  | 'addDiunEntry'
  | 'addHalukaChatEntry'
  | 'answerDealReceipt'
  | 'applyToMission'
  | 'approveMatanot'
  | 'approveMeeting'
  | 'cacheTranslations'
  | 'cancelEventRegistration'
  | 'cancelOrder'
  | 'claimDirectOffer'
  | 'closeFiniapruval'
  | 'clusterRatsons'
  | 'confirmDealPartReceived'
  | 'confirmDeparturePrice'
  | 'confirmMaagadQuorum'
  | 'confirmOrderPayment'
  | 'confirmSheirutHaluka'
  | 'counterDealEdit'
  | 'counterDealRecipe'
  | 'counterRatsonProposal'
  | 'createConsensusDiscussion'
  | 'createMaagadOffer'
  | 'createMessage'
  | 'createNewMeeting'
  | 'createPaidOrder'
  | 'createPlanBoardFromItems'
  | 'createRatson'
  | 'createSheirutFromPending'
  | 'createSheirutHaluka'
  | 'createSheirutpend'
  | 'createWorkWay'
  | 'declineMissionRequest'
  | 'declineOpenMission'
  | 'declineWishOffer'
  | 'deliverDeal'
  | 'dismissExternalOffer'
  | 'draftDirectOffer'
  | 'ensureRatsonProposalForum'
  | 'ensureSheirutForum'
  | 'ensureSheirutpendForum'
  | 'expireMaagadOffers'
  | 'fetchExternalOffers'
  | 'finalizeAskAcceptance'
  | 'getDealDue'
  | 'getMissionForEdit'
  | 'getSheirutpendQuote'
  | 'githubIssueClosed'
  | 'githubWorkClaimable'
  | 'growthCheckActive'
  | 'growthImportProspects'
  | 'growthLogActivity'
  | 'growthOutreach'
  | 'growthPrepareOnboarding'
  | 'growthProfile'
  | 'growthResearch'
  | 'growthSaveProspect'
  | 'growthSetStage'
  | 'hideRatsonProposal'
  | 'issueDirectOfferLink'
  | 'joinEventSession'
  | 'joinMaagad'
  | 'joinMeeting'
  | 'leaveMaagad'
  | 'leaveMeeting'
  | 'linkEventSignup'
  | 'linkGithubAccount'
  | 'markDealLineAtCustomer'
  | 'markOrderFulfilled'
  | 'markOrderShipped'
  | 'matchRatson'
  | 'materializeWish'
  | 'mergeVocab'
  | 'nominateSelfMission'
  | 'nominateSelfResource'
  | 'noteSheirutpend'
  | 'notifyEventRegistrations'
  | 'offerNewProductsToWishes'
  | 'offerWishHelp'
  | 'openMaagad'
  | 'proposePlaybookUpdate'
  | 'publishWishNeedToCommunity'
  | 'quoteSheirutpend'
  | 'receivePreparedRikma'
  | 'refreshWishMatches'
  | 'registerForEvent'
  | 'rejectRatsonProposal'
  | 'releaseBomAssignment'
  | 'requestSuggestion'
  | 'requestWishMission'
  | 'requestWishResource'
  | 'reviewTranslations'
  | 'revokeDirectOfferLink'
  | 'saveProductOptions'
  | 'saveProductVariants'
  | 'sendMeetingMessage'
  | 'setGithubInstallationStatus'
  | 'setOrderTracking'
  | 'setSaleCustomerRef'
  | 'setShopStock'
  | 'setWishRestime'
  | 'setWishGuestView'
  | 'settleDeparturePrices'
  | 'signBomAssignment'
  | 'signDealEdit'
  | 'signDealOffer'
  | 'signMaagadOffer'
  | 'startMeeting'
  | 'syncProjectRepos'
  | 'timerKeepRunning'
  | 'timerLogUpdate'
  | 'toggleMoneyReceiver'
  | 'toggleOnline'
  | 'unsignMaagadOffer'
  | 'updateDirectOffer'
  | 'updateMissionTimerState'
  | 'updateRatsonDraft'
  | 'updateRatsonExtraction'
  | 'updateSheirut'
  | 'updateUserRelation'
  | 'updateWelcomeCard'
  | 'updateWishTerms'
  | 'voteOnPendm'
  | 'voteOnPmash'
  ;


export interface CreateTaskParams {
  projectId: string;
  name: string;
  description?: string;
  link?: string;
  isAssigned?: boolean;
  assignedUserId?: string;
  missionId?: string;
  tafkidims?: string[];
  hashivut?: string;
  dateS?: string;
  dateF?: string;
}

/**
 * Attach an act to the mission that was just published from it.
 * `missionType` is what `createMission` reported — each maps to a different
 * relation on `Act`. See `src/lib/acts/publishAsMission.ts`.
 */
export interface LinkActToMissionParams {
  /** ID of the act (Act) to link */
  actId: string;

  /** ID of the project the act belongs to */
  projectId: string;

  /** ID of the entity createMission produced */
  missionId: string;

  /** Which kind of entity that was */
  missionType: 'pendm' | 'openMission' | 'mesimabetahalich';
}

export interface ActionParamsMap {
  createTask: CreateTaskParams;
  linkActToMission: LinkActToMissionParams;
  createProcess: CreateProcessParams;
  attachEntityToProcess: AttachEntityToProcessParams;
  ensureProcessForum: EnsureProcessForumParams;
  ensureStageForum: EnsureStageForumParams;
  timerSave: TimerSaveParams;
  addVote: {
    // The same seven the server's addVote accepts.
    type: 'pend' | 'sheirutpend' | 'ask' | 'decision' | 'weFinnish' | 'tosplit' | 'askwant';
    id: string;
    projectId: string;
    existingComponentData?: any[];
    order?: number;
    what?: boolean;
    why?: string;
    expectRound?: number;
  };
  /**
   * Propose a service for the rikma's catalogue. The server decides whether it
   * publishes at once (solo rikma) or opens a vote with a clock.
   */
  proposeSheirut: {
    projectId: string;
    name: string;
    descrip?: string;
    oneTime?: boolean;
    equaliSplited?: boolean;
  };
  /** Ask to receive one of a rikma's services. Requester = the session user. */
  requestSheirutJoin: {
    projectId: string;
    sheirutId: string;
  };
  /** Ask again on a service request whose clock ran out with no answer (TIMEGRAMA_REMINDERS R3). */
  renewSheirutJoin: {
    askwantId: string;
  };
  approveSheirutpend: {
    id: string;
    projectId: string;
  };
  rejectSheirutpend: {
    id: string;
    projectId: string;
  };
  createResource: {
    projectId: string;
    name: string;
    description?: string;
    price?: number;
    kindOf?: string;
    hm?: number;
    spnot?: string;
    easy?: number;
    linkto?: string;
    mashaabimId?: string;
    startDate?: string;
    endDate?: string;
    isAssigned?: boolean;
    /** Offer it to a member: yourself, or another member who answers on their heart page. */
    assignedUserId?: string;
    isReceived?: boolean;
    recurring?: boolean;
    cycleSize?: number;
    /** Past cycles already paid, at creation only — src/lib/recurring/backfill.ts */
    backfill?: Array<{ key: string; amount: number }>;
    existingSpId?: string;
    restime?: string;
    isOnline?: boolean;
    lat?: number | null;
    lng?: number | null;
    radius?: number | null;
    location_hint?: string | null;
    /** ISO code `price`/`easy` were typed in (PLAN_MULTI_CURRENCY); absent = the rikma's. */
    entryCurrency?: string;
    /** Invite someone new to the open resource (solo rikma, not with `isAssigned`). */
    invite?: { email?: string };
  };
  submitNegoMission: SubmitNegoMissionParams;
  submitNegoMash: SubmitNegoMashParams;
  proposeDelivery: {
    askId: string;
    projectId: string;
    amount: number;
    rest?: 'more' | 'other' | 'none';
    note?: string;
    order?: number;
  };
  withdrawDelivery: {
    askId: string;
    projectId: string;
    note?: string;
    preview?: boolean;
  };
  submitNegoMaap: {
    askId: string;
    projectId: string;
    newAmount: number;
    reason?: string;
  };
  proposeOnOpenMashaabim: ProposeOnOpenMashaabimParams;
  counterOnAskm: CounterOnAskmParams;
  proposeOnOpenMission: ProposeOnOpenMissionParams;
  counterOnAsk: CounterOnAskParams;
  acceptCounterOnAskm: AcceptCounterOnAskmParams;
  acceptCounterOnAsk: AcceptCounterOnAskParams;
  candidateCounterOnAskm: CandidateCounterOnAskmParams;
  candidateCounterOnAsk: CandidateCounterOnAskParams;
  customizeOpenMashaabim: CustomizeOpenMashaabimParams;
  customizeOpenMission: CustomizeOpenMissionParams;
  getUserForums: {
    /** Only this rikma's conversations - a far smaller read. */
    projectId?: string;
  };
  getForumThread: {
    forumId: string;
    preferTimeline?: boolean;
  };
  getSubjectTimeline: {
    projectId: string;
    kind: 'mission';
    id: string;
    /** An earlier page: the last `nextBefore`, and the conversations of the first page. */
    before?: string;
    forumIds?: string[];
  };
  createChatMessage: {
    forumId: string;
    message: string;
    md?: Record<string, any>;
    username?: string;
  };
  ensureVoteForum: {
    entityType: 'pendm' | 'pmash' | 'decision' | 'maap';
    entityId: string;
    projectId?: string;
    forumId?: string;
  };
  setMatanotDiscovery: {
    matanotId: string;
    /** true = keep this product out of the public /gift directory. */
    hideFromDiscovery: boolean;
  };
}


// ============================================================================
// Core Action Execution
// ============================================================================

/**
 * Execute an action via the Action API
 * 
 * This is the main function for executing actions. It handles:
 * - API communication
 * - Error handling
 * - Update strategy execution
 * - User feedback (toasts)
 * 
 * @param actionKey - The unique identifier for the action
 * @param params - Parameters for the action
 * @param options - Additional options
 * @returns Promise with the action result
 * 
 * @example
 * ```typescript
 * const result = await executeAction('updateTask', {
 *   id: '123',
 *   projectId: '456',
 *   myIshur: true
 * }, {
 *   showSuccessToast: true,
 *   successMessage: 'Task updated successfully!'
 * });
 * ```
 */
/**
 * The sentence to show the user when an action fails.
 *
 * `/api/action` answers a thrown handler with a generic
 * `message: "An unexpected error occurred"` and puts the real reason — the one
 * the handler wrote for this person to read ("the stipend rate is higher than
 * the mission's market rate") — in `details`. Reading `message` alone turned
 * every validation into "something went wrong", and `String(res.error)` on the
 * object turned it into `[object Object]` (docs/inprogress/FIXES.md §9). Details first,
 * then message, then a caller-supplied fallback.
 */
export function actionErrorText(res: unknown, fallback = 'failed'): string {
  const err = (res as ActionResponse | undefined)?.error as
    | { message?: string; details?: unknown }
    | string
    | undefined;
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  const detail = typeof err.details === 'string' ? err.details.trim() : '';
  if (detail) return detail;
  const message = typeof err.message === 'string' ? err.message.trim() : '';
  return message || fallback;
}

/** Parameters as the console may show them: a member's own AI key is never printed. */
export function printableParams(actionKey: string, params: unknown): unknown {
  return actionKey.endsWith('OwnAiKey') && params && typeof params === 'object' && 'key' in params
    ? { ...params, key: '[hidden]' }
    : params;
}

export async function executeAction<K extends ActionKey>(
  actionKey: K,
  params: K extends keyof ActionParamsMap ? ActionParamsMap[K] : Record<string, any>,
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  if (!browser && !options.fetch) {
    throw new Error('executeAction requires fetch function in SSR context');
  }

  const fetchFn = options.fetch || fetch;

  try {
    console.log(`[ActionClient] Executing action: ${actionKey}`, printableParams(actionKey, params));

    const response = await fetchFn('/api/action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // This tab's id (set by socketClient): realtime changes carry it back
        // so this tab skips its own echo and the user's other tabs still update.
        ...(browser && (window as any).__timerClientId
          ? { 'x-client-id': String((window as any).__timerClientId) }
          : {})
      },
      body: JSON.stringify({
        actionKey,
        params
      })
    });

    const result: ActionResponse = await response.json();

    if (!response.ok || !result.success) {
      // The door itself refuses with `{ message }` and no `error` (a session that ended, an
      // address that may not). Without one the caller, and the person, were told nothing.
      result.error ??= {
        code: response.status === 401 ? 'SIGNED_OUT' : response.status === 403 ? 'FORBIDDEN' : 'INTERNAL_ERROR',
        message: String((result as { message?: unknown }).message ?? '')
      };
      console.error(`[ActionClient] Action failed:`, result.error);
      if (browser) noteTrouble(result.error);

      // Show error toast if requested
      if (options.showErrorToast !== false) {
        displayActionError(result.error);
      }

      if (options.onError) {
        options.onError(result.error);
      }

      return result;
    }

    console.log(`[ActionClient] Action succeeded:`, result.data);

    // S2b shadow-sign (HANDOFF T4 step 6) — fire-and-forget parallel
    // ConsentEvent for actions registered in the shadow registry. Never
    // blocks or fails the action; addVote/createSale keep their existing
    // per-call-site signing and are NOT in the registry.
    if (browser) {
      import('./shadowSignRegistry')
        .then(({ shadowSignForAction }) =>
          shadowSignForAction(actionKey, params as Record<string, unknown>, result.data, options.shown)
        )
        .catch(() => {});
    }

    // Execute update strategy if not skipped
    if (!options.skipUpdateStrategy && result.updateStrategy) {
      await executeUpdateStrategy(result.updateStrategy, result.data);
    }

    // Show success toast if requested
    if (options.showSuccessToast && options.successMessage) {
      displayActionSuccess(options.successMessage);
    }

    if (options.onSuccess) {
      options.onSuccess(result.data);
    }

    return result;
  } catch (error) {
    console.error(`[ActionClient] Network error:`, error);

    const errorResponse: ActionResponse = {
      success: false,
      error: {
        // An answer that is not JSON came from something in front of the site, not from no network.
        code: error instanceof SyntaxError ? 'BAD_ANSWER' : 'NETWORK_ERROR',
        message: error instanceof Error ? error.message : 'Unknown network error'
      }
    };

    // Show error toast if requested
    if (options.showErrorToast !== false) {
      displayActionError(errorResponse.error);
    }

    if (options.onError) {
      options.onError(errorResponse.error);
    }

    return errorResponse;
  }
}

/**
 * Execute an update strategy after an action completes
 * 
 * This function handles different update strategies to keep the UI in sync
 * with the server state after an action completes.
 */
async function executeUpdateStrategy(
  strategy: NonNullable<ActionResponse['updateStrategy']>,
  data: any
): Promise<void> {
  console.log(`[ActionClient] Executing update strategy: ${strategy.type}`, {
    config: strategy.config,
    hasData: !!data
  });

  try {
    switch (strategy.type) {
      case 'fullRefresh':
        // Invalidate all data to trigger a full page refresh
        // This is the safest but slowest option
        if (browser) {
          console.log('[ActionClient] Performing full refresh');
          await invalidate(() => true);
        }
        break;

      case 'partialUpdate':
        // Invalidate specific data keys to refresh only affected data
        // This is more efficient than full refresh
        if (browser && strategy.config?.dataKeys) {
          console.log('[ActionClient] Performing partial update', {
            keys: strategy.config.dataKeys
          });

          for (const key of strategy.config.dataKeys) {
            await invalidate(key);
          }
        } else if (browser) {
          // If no specific keys provided, fall back to full refresh
          console.warn('[ActionClient] No data keys specified for partial update, falling back to full refresh');
          await invalidate(() => true);
        }
        break;

      case 'optimistic':
        // Apply optimistic update using custom function
        // This provides immediate UI feedback without waiting for server
        if (strategy.config?.updateFunction) {
          const updateFn = getUpdateFunction(strategy.config.updateFunction);

          if (updateFn) {
            console.log('[ActionClient] Applying optimistic update', {
              function: strategy.config.updateFunction
            });

            await updateFn(data, strategy.config);
          } else {
            console.warn(`[ActionClient] Update function not found: ${strategy.config.updateFunction}`);

            // Fall back to partial or full refresh if function not found
            if (strategy.config?.dataKeys) {
              await invalidate(strategy.config.dataKeys[0]);
            } else {
              await invalidate(() => true);
            }
          }
        } else {
          console.warn('[ActionClient] No update function specified for optimistic strategy');
        }
        break;

      case 'refetchScope':
        // Lev slices, not page loads: every other screen re-reads them from
        // the action's realtime scopes ($lib/realtime/adapters/lev.ts). The
        // acting card has already updated itself.
        break;

      case 'none':
        // No update needed - action doesn't affect client state
        console.log('[ActionClient] No update strategy applied');
        break;

      default:
        console.warn(`[ActionClient] Unknown update strategy: ${(strategy as any).type}`);
    }
  } catch (error) {
    console.error('[ActionClient] Error executing update strategy:', error);

    // On error, try to fall back to full refresh to ensure consistency
    if (browser) {
      console.log('[ActionClient] Falling back to full refresh due to error');
      await invalidate(() => true);
    }
  }
}

/**
 * Get an update function by name
 * 
 * Update functions can be registered globally or in specific stores.
 * They receive the action result data and strategy config.
 */
function getUpdateFunction(name: string): UpdateFunction | null {
  if (!browser) return null;

  // Check global window object
  if ((window as any)[name] && typeof (window as any)[name] === 'function') {
    return (window as any)[name];
  }

  // Check updateStrategies namespace
  if ((window as any).updateStrategies?.[name]) {
    return (window as any).updateStrategies[name];
  }

  return null;
}

/**
 * Type for update functions
 */
type UpdateFunction = (data: any, config?: any) => void | Promise<void>;

// ============================================================================
// Type-Safe Action Helpers
// ============================================================================

/**
 * Update a task (Act) in a project
 * 
 * This is a type-safe wrapper around executeAction for the updateTask action.
 * 
 * @param params - Task update parameters
 * @param options - Execution options
 * @returns Promise with the action result
 * 
 * @example
 * ```typescript
 * const result = await updateTask({
 *   id: '123',
 *   projectId: '456',
 *   myIshur: true
 * }, {
 *   showSuccessToast: true,
 *   successMessage: 'Task approved!'
 * });
 * ```
 */
export async function updateTask(
  params: UpdateTaskParams,
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('updateTask', params, options);
}

/**
 * Start or resume a timer for a mission
 * 
 * This action notifies relevant users via WebSocket when a timer is started.
 * 
 * @param params - Timer start parameters
 * @param options - Execution options
 * @returns Promise with the action result
 * 
 * @example
 * ```typescript
 * const result = await timerStart({
 *   missionId: '123',
 *   projectId: '456',
 *   userId: '789'
 * });
 * ```
 */
export async function timerStart(
  params: TimerStartParams,
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('timerStart', params, options);
}

/**
 * Stop a timer for a mission
 * 
 * This action notifies relevant users via WebSocket when a timer is stopped.
 * 
 * @param params - Timer stop parameters
 * @param options - Execution options
 * @returns Promise with the action result
 * 
 * @example
 * ```typescript
 * const result = await timerStop({
 *   timerId: '123',
 *   projectId: '456',
 *   userId: '789'
 * });
 * ```
 */
export async function timerStop(
  params: TimerStopParams,
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('timerStop', params, options);
}

/**
 * Save a timer and commit hours to mission
 * 
 * This action notifies project members via WebSocket when a timer is saved.
 * 
 * @param params - Timer save parameters
 * @param options - Execution options
 * @returns Promise with the action result
 * 
 * @example
 * ```typescript
 * const result = await timerSave({
 *   missionId: '123',
 *   timerId: '456',
 *   projectId: '789',
 *   userId: '101',
 *   totalHours: 2.5
 * });
 * ```
 */
export async function timerSave(
  params: TimerSaveParams,
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('timerSave', params, options);
}

/**
 * Add a vote to a pend or sheirutpend item
 * 
 * @param params - Vote parameters
 * @param options - Execution options
 */
export async function addVote(
  params: ActionParamsMap['addVote'],
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('addVote', params, options);
}

/**
 * Propose a new service for a rikma's catalogue (PLAN_TIMEGRAMA 4.3).
 */
export async function proposeSheirut(
  params: ActionParamsMap['proposeSheirut'],
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('proposeSheirut', params, options);
}

/**
 * Ask to receive one of a rikma's services (PLAN_TIMEGRAMA 4.4 / D2).
 */
export async function requestSheirutJoin(
  params: ActionParamsMap['requestSheirutJoin'],
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('requestSheirutJoin', params, options);
}

/**
 * Approve a product request
 */
export async function approveSheirutpend(
  params: { id: string; projectId: string },
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('approveSheirutpend', params, options);
}

/**
 * Reject a product request
 */
export async function rejectSheirutpend(
  params: { id: string; projectId: string },
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('rejectSheirutpend', params, options);
}

export async function createProcess(
  params: CreateProcessParams,
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('createProcess', params, options);
}

export async function attachEntityToProcess(
  params: AttachEntityToProcessParams,
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('attachEntityToProcess', params, options);
}

export async function ensureProcessForum(
  params: EnsureProcessForumParams,
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('ensureProcessForum', params, options);
}

export async function ensureStageForum(
  params: EnsureStageForumParams,
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('ensureStageForum', params, options);
}

export async function createResource(
  params: ActionParamsMap['createResource'],
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('createResource', params, options);
}

export async function createTask(
  params: CreateTaskParams,
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('createTask', params, options);
}

export async function submitNegoMission(
  params: SubmitNegoMissionParams,
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('submitNegoMission', params, options);
}

export async function submitNegoMash(
  params: SubmitNegoMashParams,
  options: ExecuteActionOptions = {}
): Promise<ActionResponse> {
  return executeAction('submitNegoMash', params, options);
}


// ============================================================================
// User Feedback Helpers
// ============================================================================

/**
 * Tells the person that an action failed: in their language, naming the field where there is
 * one, with a way to report it (docs/inprogress/PLAN_REPORTS.md §4.1).
 *
 * The browser's own `alert()` is only for when the message itself could not be loaded.
 *
 * @param error - Error object from action response
 */
export function displayActionError(error: ActionResponse['error']): void {
  if (!error) return;
  if (!browser) {
    console.error('[ActionClient]', error.code, error.message);
    return;
  }
  import('$lib/report/showActionError')
    .then(({ showActionError }) => showActionError(error))
    .catch(() => alert(getUserFriendlyErrorMessage(error)));
}

/** Marks the bot, also where the caller shows the failure itself. */
function noteTrouble(error: ActionResponse['error']): void {
  Promise.all([import('$lib/report/actionError'), import('$lib/report/state.svelte')])
    .then(([{ explain }, { troubleHappened }]) => {
      if (explain(error, 'en').stay) troubleHappened();
    })
    .catch(() => {});
}

/**
 * Helper to display action success to the user
 * 
 * Uses toast notifications if available, falls back to console.log.
 * 
 * @param message - Success message to display
 */
export function displayActionSuccess(message: string): void {
  // Try to use toast if available
  if (browser && (window as any).toast) {
    (window as any).toast.success(message);
  } else {
    console.log('[ActionClient]', message);
  }
}

/**
 * Get a user-friendly error message based on error code
 * 
 * @param error - Error object from action response
 * @returns User-friendly error message
 */
function getUserFriendlyErrorMessage(error: ActionResponse['error']): string {
  if (!error) return 'An unknown error occurred';

  // Map error codes to user-friendly messages
  const errorMessages: Record<string, string> = {
    'VALIDATION_FAILED': 'Invalid input. Please check your data and try again.',
    'UNAUTHORIZED': 'You do not have permission to perform this action.',
    'NOT_FOUND': 'The requested resource was not found.',
    'STRAPI_ERROR': 'A server error occurred. Please try again later.',
    'INTERNAL_ERROR': 'An unexpected error occurred. Please try again later.',
    'NETWORK_ERROR': 'Network error. Please check your connection and try again.',
    'UNKNOWN_ACTION': 'This action is not available.'
  };

  // Return mapped message or original message
  return errorMessages[error.code] || error.message || 'An error occurred';
}
