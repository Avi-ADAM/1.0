/**
 * Action Configuration Index
 * 
 * This file imports and registers all action configurations.
 * Actions are registered at module load time.
 */

import { registerAction } from '../registry.js';
import { updateTaskAction } from './updateTask.js';
import { approveHalukaConfig } from './approveHaluka.js';
import { createHalukaConfig } from './createHaluka.js';
import { createTosplitConfig } from './createTosplit.js';
import { createSheirutpendConfig } from './createSheirutpend.js';
import { proposeSheirutConfig } from './proposeSheirut.js';
import { requestSheirutJoinConfig } from './requestSheirutJoin.js';
import { renewSheirutJoinConfig } from './renewSheirutJoin.js';
import { createNewMeetingConfig } from './createNewMeeting.js';
import { approveMeetingConfig } from './approveMeeting.js';
import { toggleOnlineConfig } from './toggleOnline.js';
import { startMeetingConfig } from './startMeeting.js';
import { joinMeetingConfig } from './joinMeeting.js';
import { leaveMeetingConfig } from './leaveMeeting.js';
import { sendMeetingMessageConfig } from './sendMeetingMessage.js';
import { sendAskMessageConfig } from './sendAskMessage.js';
import { timerStartConfig } from './timerStart.js';
import { timerStopConfig } from './timerStop.js';
import { timerSaveConfig } from './timerSave.js';
import { timerLogUpdateConfig } from './timerLogUpdate.js';
import { timerKeepRunningConfig } from './timerKeepRunning.js';
import { approveSheirutpendConfig } from './approveSheirutpend.js';
import { rejectSheirutpendConfig } from './rejectSheirutpend.js';
import { addVoteConfig } from './addVote.js';
import { ensureSheirutForumConfig } from './ensureSheirutForum.js';
import { ensureSheirutpendForumConfig } from './ensureSheirutpendForum.js';
import { ensureRatsonProposalForumConfig } from './ensureRatsonProposalForum.js';
import { ensureVoteForumConfig } from './ensureVoteForum.js';
import { createProcessConfig } from './createProcess.js';
import {
  createConsensusDiscussionConfig,
  addConsensusOpinionConfig,
  addConsensusIssueConfig
} from './consensusDiscussion.js';
import { attachEntityToProcessConfig } from './attachEntityToProcess.js';
import { ensureProcessForumConfig } from './ensureProcessForum.js';
import { ensureProjectForumConfig } from './ensureProjectForum.js';
import { ensureStageForumConfig } from './ensureStageForum.js';
import { ensureMissionForumConfig } from './ensureMissionForum.js';
import { linkTelegramConfig } from './linkTelegram.js';
import { getForumTypingTicketConfig } from './getForumTypingTicket.js';
import { updateTosplitProposalConfig } from './updateTosplitProposal.js';
import { closeFiniapruvalConfig } from './closeFiniapruval.js';
import { counterFiniapruvalConfig } from './counterFiniapruval.js';
import { updateProjectDetailsConfig } from './updateProjectDetails.js';
import { proposeRikmaIdentityConfig } from './proposeRikmaIdentity.js';
import { proposeSplitRuleConfig, counterSplitRuleConfig, counterTosplitDateConfig, getSplitCalendarConfig } from './splitSchedule.js';
import { proposeRikmaToolsConfig } from './rikmaTools.js';
import { registerCatalogPluginConfig } from './pluginCatalog.js';
import { bringToConsentConfig, proposeQuestionConfig, askRikmaConfig } from './questions.js';
import { listPluginRecordsConfig, putPluginRecordConfig, deletePluginRecordConfig } from './pluginRecords.js';
import { saveHostedRecordsConfig, deleteHostedRecordConfig, refreshPromoYoutubeConfig } from './hostedRecords.js';
import { deleteOwnAiKeyConfig, saveOwnAiKeyConfig, testOwnAiKeyConfig } from './ownAiKey.js';
import { counterDecisionConfig } from './counterDecision.js';
import { checkRikmaSlugConfig } from './checkRikmaSlug.js';
import { previewLinkConfig } from './previewLink.js';
import { setRikmaCurrencyConfig } from './setRikmaCurrency.js';
import { completeMissionConfig } from './completeMission.js';
import { chatActions } from './chat.js';
import { agentTaskActions } from './agentTasks.js';
import { playbookActions } from './playbooks.js';
import { taskIssueActions } from './taskIssue.js';
import { assistantActions } from './assistantSessions.js';
import { wishPlanAnsweredConfig } from './wishPlanAnswered.js';
import { wishPayNewsConfig } from './wishPayNews.js';
import { wishPlanMovedConfig } from './wishPlanMoved.js';
import { wishPlanSaidConfig } from './wishPlanSaid.js';
import { saveWishFromPlanConfig } from './saveWishFromPlan.js';
import { maagadActions } from './maagad.js';
import { departurePricingActions } from './departurePricing.js';

import { createTaskAction } from './createTask.js';
import { linkActToMissionAction } from './linkActToMission.js';
import { createResourceAction } from './createResource.js';
import { toggleMoneyReceiverConfig } from './toggleMoneyReceiver.js';
import { createSheirutHalukaConfig } from './createSheirutHaluka.js';
import { getDealDueConfig } from './getDealDue.js';
import { signDealEditConfig } from './signDealEdit.js';
import { counterDealEditConfig } from './counterDealEdit.js';
import { counterDealRecipeConfig } from './counterDealRecipe.js';
import { releaseBomAssignmentConfig } from './releaseBomAssignment.js';
import { signBomAssignmentConfig } from './signBomAssignment.js';
import { confirmSheirutHalukaConfig } from './confirmSheirutHaluka.js';
import { updateSheirutConfig } from './updateSheirut.js';
import { ensureHalukaForumConfig } from './ensureHalukaForum.js';
import { forumReadActions } from './forum.js';
import { createComplexMatanotConfig } from './createComplexMatanot.js';
import { approveMatanotConfig } from './approveMatanot.js';
import { createRatsonConfig } from './createRatson.js';
import { matchRatsonConfig } from './matchRatson.js';
import { refreshWishMatchesConfig } from './refreshWishMatches.js';
import { fetchExternalOffersConfig, saveFoundOffersConfig, dismissExternalOfferConfig } from './fetchExternalOffers.js';
import {
  quoteSheirutpendConfig,
  acceptSheirutQuoteConfig,
  getSheirutpendQuoteConfig,
  noteSheirutpendConfig
} from './sheirutQuote.js';
import { acceptRatsonProposalConfig } from './acceptRatsonProposal.js';
import { rejectRatsonProposalConfig } from './rejectRatsonProposal.js';
import { updateRatsonExtractionConfig } from './updateRatsonExtraction.js';
import { updateRatsonDraftConfig } from './updateRatsonDraft.js';
import {
  createPlanBoardAction,
  updatePlanBoardAction,
  createPlanItemAction,
  updatePlanItemAction,
  markPlanItemCreatedAction
} from './planningBoards.js';
import {
  scanProjectDirectionsAction,
  expandPlanBoardAction,
  createPlanBoardFromTextAction,
  createPlanBoardFromItemsAction,
  seedPlanBoardsAction
} from './planningRuns.js';
import { cacheTranslationsConfig } from './cacheTranslations.js';
import { reviewTranslationsConfig } from './reviewTranslations.js';
import { mergeVocabConfig } from './mergeVocab.js';
import { requestSuggestionConfig } from './requestSuggestion.js';
import { requestWishMissionConfig } from './requestWishMission.js';
import { requestWishResourceConfig } from './requestWishResource.js';
import { counterRatsonProposalConfig } from './counterRatsonProposal.js';
import { setWishRestimeConfig } from './setWishRestime.js';
import { setWishGuestViewConfig } from './setWishGuestView.js';
import { updateWishTermsConfig } from './updateWishTerms.js';
import { draftDirectOfferConfig } from './draftDirectOffer.js';
import {
  claimDirectOfferConfig,
  issueDirectOfferLinkConfig,
  revokeDirectOfferLinkConfig,
  updateDirectOfferConfig
} from './directOffer.js';
import { hideRatsonProposalConfig } from './hideRatsonProposal.js';
import { dismissNoticeConfig, restoreNoticeConfig, saveNoticePrefsConfig } from './noticePrefs.js';
import { acceptWishOfferConfig } from './acceptWishOffer.js';
import { declineWishOfferConfig } from './declineWishOffer.js';
import { materializeWishConfig } from './materializeWish.js';
import { signDealOfferConfig } from './signDealOffer.js';
import { deliverDealConfig } from './deliverDeal.js';
import { answerDealReceiptConfig } from './answerDealReceipt.js';
import { markDealLineAtCustomerConfig } from './markDealLineAtCustomer.js';
import { confirmDealPartReceivedConfig } from './confirmDealPartReceived.js';
import { publishWishNeedToCommunityConfig } from './publishWishNeedToCommunity.js';
import { finalizeAskAcceptanceConfig } from './finalizeAskAcceptance.js';
import { finalizeJoinAcceptanceConfig } from './finalizeJoinAcceptance.js';
import { updateWelcomeCardConfig } from './updateWelcomeCard.js';
import { createMashaabimRequestConfig } from './createMashaabimRequest.js';
import { declineSpForMashaabimConfig } from './declineSpForMashaabim.js';
import { applyToMissionConfig } from './applyToMission.js';
import { nominateSelfMissionConfig } from './nominateSelfMission.js';
import { nominateSelfResourceConfig } from './nominateSelfResource.js';
import { dismissSelfNominationConfig } from './dismissSelfNomination.js';
import { declineOpenMissionConfig } from './declineOpenMission.js';
import { declineMissionRequestConfig } from './declineMissionRequest.js';
import { finalizeAskmAcceptanceConfig } from './finalizeAskmAcceptance.js';
import { provideAssignedResourceConfig } from './provideAssignedResource.js';
import { releaseAssignedResourceConfig } from './releaseAssignedResource.js';
import { declineAskmRequestConfig } from './declineAskmRequest.js';
import { voteOnAskmConfig } from './voteOnAskm.js';
import { voteOnPendmConfig } from './voteOnPendm.js';
import { voteOnPmashConfig } from './voteOnPmash.js';
import { addDiunEntryConfig } from './addDiunEntry.js';
import { voteOnMaapConfig } from './voteOnMaap.js';
import { updateMissionStatusConfig } from './updateMissionStatus.js';
import { updateMissionTimerStateConfig } from './updateMissionTimerState.js';
import { confirmHalukaConfig } from './confirmHaluka.js';
import { transferActConfig, getTransferConfig } from './transferAct.js';
import { addHalukaChatEntryConfig } from './addHalukaChatEntry.js';
import { voteOnDecisionConfig } from './voteOnDecision.js';
import { getDecisionDetailsConfig } from './getDecisionDetails.js';
import { getMissionForEditConfig } from './getMissionForEdit.js';
import { getPlatformProjectConfig } from './getPlatformProject.js';
import { createPlatformSaleConfig } from './createPlatformSale.js';
import { decideSiteShareConfig } from './decideSiteShare.js';
import { getSiteShareDecisionConfig } from './getSiteShareDecision.js';
import { getSiteShareAggregateConfig } from './getSiteShareAggregate.js';
import { getOpenSiteShareDecisionsConfig } from './getOpenSiteShareDecisions.js';
import { seedSiteShareDecisionsConfig } from './seedSiteShareDecisions.js';
import { createSiteShareTransferConfig } from './createSiteShareTransfer.js';
import { getSiteSharePayablesConfig } from './getSiteSharePayables.js';
import { getSiteShareArchiveConfig } from './getSiteShareArchive.js';
import { getRikmaSplitsArchiveConfig } from './getRikmaSplitsArchive.js';
import { getSplitCoverConfig } from './getSplitCover.js';
import { getRikmaMissingConfig } from './getRikmaMissing.js';
import { createWorkWayConfig } from './createWorkWay.js';
import { createMissionConfig } from './createMission.js';
import { submitNegoMissionConfig } from './submitNegoMission.js';
import { submitNegoMashConfig } from './submitNegoMash.js';
import { submitNegoMaapConfig } from './submitNegoMaap.js';
import { proposeDeliveryConfig } from './proposeDelivery.js';
import { withdrawDeliveryConfig } from './withdrawDelivery.js';
import { proposeOnOpenMashaabimConfig } from './proposeOnOpenMashaabim.js';
import { counterOnAskmConfig } from './counterOnAskm.js';
import { proposeOnOpenMissionConfig } from './proposeOnOpenMission.js';
import { counterOnAskConfig } from './counterOnAsk.js';
import { acceptCounterOnAskmConfig } from './acceptCounterOnAskm.js';
import { acceptCounterOnAskConfig } from './acceptCounterOnAsk.js';
import { reviveLapsedAskConfig } from './reviveLapsedAsk.js';
import { withdrawCandidacyConfig } from './withdrawCandidacy.js';
import { getMyApplicationsConfig } from './getMyApplications.js';
import { candidateCounterOnAskmConfig } from './candidateCounterOnAskm.js';
import { candidateCounterOnAskConfig } from './candidateCounterOnAsk.js';
import { customizeOpenMashaabimConfig } from './customizeOpenMashaabim.js';
import { customizeOpenMissionConfig } from './customizeOpenMission.js';
import { updateResourceRequestConfig } from './updateResourceRequest.js';
import { createResourceRequestConfig } from './createResourceRequest.js';
import { createPersonalResourceConfig } from './createPersonalResource.js';
import { createMashaabimConfig } from './createMashaabim.js';
import { updateUserRelationConfig } from './updateUserRelation.js';
import { refreshMySuggestionsConfig } from './refreshMySuggestions.js';
import { loadCatalogConfig } from './loadCatalog.js';
import { toggleGuideStatusConfig } from './toggleGuideStatus.js';
import { registerPushDeviceConfig } from './registerPushDevice.js';
import { createMissionTemplateConfig } from './createMissionTemplate.js';
import { offerWishHelpConfig } from './offerWishHelp.js';
import { offerNewProductsToWishesConfig } from './offerNewProductsToWishes.js';
import { addAskmChatEntryConfig } from './addAskmChatEntry.js';
import { addAskChatEntryConfig } from './addAskChatEntry.js';
import { createSaleConfig } from './createSale.js';
import { createPaidOrderConfig } from './createPaidOrder.js';
import { createLeadConfig } from './createLead.js';
import { growthConfigs } from './growth.js';
import {
  saveEventConfig,
  proposeEventConfig,
  registerForEventConfig,
  cancelEventRegistrationConfig,
  joinEventSessionConfig,
  linkEventSignupConfig,
  notifyEventRegistrationsConfig
} from './events.js';
import { logLeadActivityConfig } from './logLeadActivity.js';
import { updateLeadStatusConfig } from './updateLeadStatus.js';
import { updateLeadPlanConfig } from './updateLeadPlan.js';
import { mergeLeadsConfig } from './mergeLeads.js';
import { exportLeadContactsConfig } from './exportLeadContacts.js';
import { sendLeadOfferConfig } from './sendLeadOffer.js';
import { startOffsiteDealConfig } from './startOffsiteDeal.js';
import { messageLeadOnSiteConfig } from './messageLeadOnSite.js';
import { ensureLeadForumConfig } from './ensureLeadForum.js';
import { confirmOrderPaymentConfig } from './confirmOrderPayment.js';
import { cancelOrderConfig, markOrderShippedConfig, markOrderFulfilledConfig, setOrderTrackingConfig } from './orderLifecycle.js';
import { setSaleCustomerRefConfig } from './setSaleCustomerRef.js';
import { setShopStockConfig } from './shopStock.js';
import { saveProductVariantsConfig, saveProductOptionsConfig } from './shopProductEditor.js';
import { reportRecurringSaleCycleConfig } from './reportRecurringSaleCycle.js';
import { customerReportRecurringSaleCycleConfig } from './customerReportRecurringSaleCycle.js';
import { counterSaleClaimConfig } from './counterSaleClaim.js';
import { setSupportPageConfig } from './setSupportPage.js';
import { createDonationSaleConfig } from './createDonationSale.js';
import { requestDonationConfig } from './requestDonation.js';
import { updateUserProfilePicConfig } from './updateUserProfilePic.js';
import { updateUserBasicConfig } from './updateUserBasic.js';
import { archiveUserResourceConfig } from './archiveUserResource.js';
import { createWeaveConfig } from './createWeave.js';
import { markResourceDoneConfig } from './markResourceDone.js';
import { createResourceBookingConfig } from './createResourceBooking.js';
import { confirmResourceBookingConfig } from './confirmResourceBooking.js';
import { cancelResourceBookingConfig } from './cancelResourceBooking.js';
import { blockResourceDatesConfig } from './blockResourceDates.js';
import { shiftActionConfigs } from './shifts.js';
import { opportunityActionConfigs } from './opportunityActions.js';
import { discoveryActionConfigs } from './discoveryActions.js';
import { fulfillmentActionConfigs } from './fulfillment.js';
import { stockResourceActionConfigs } from './stockResource.js';
import { shippingActionConfigs } from './shipping.js';
import { promotionActionConfigs } from './promotions.js';
import {
  linkGithubAccountConfig,
  unlinkGithubAccountConfig,
  syncProjectReposConfig,
  setGithubInstallationStatusConfig,
  disconnectProjectRepoConfig,
  githubIssueClosedConfig,
  githubWorkClaimableConfig,
  claimGithubWorkConfig
} from './githubActions.js';
import { releaseResourceBookingConfig } from './releaseResourceBooking.js';
import {
  createSpaceDocConfig,
  updateSpaceDocConfig,
  archiveSpaceDocConfig
} from './spaceDocs.js';
import { ensurePersonalRikmaConfig } from './ensurePersonalRikma.js';
import { publishUserResourceAsProductConfig } from './publishUserResourceAsProduct.js';
import { createMissionOfferConfig } from './createMissionOffer.js';
import { updateMissionOfferConfig } from './updateMissionOffer.js';
import { createPersonalMatanotConfig } from './createPersonalMatanot.js';
import { archivePersonalMatanotConfig } from './archivePersonalMatanot.js';
import { proposeObjectArchiveConfig } from './proposeObjectArchive.js';
import { proposeObjectEditConfig } from './proposeObjectEdit.js';
import { counterObjectChangeConfig } from './counterObjectChange.js';
import { previewArchiveMembershipConfig } from './previewArchiveMembership.js';
import { setMatanotDiscoveryConfig } from './setMatanotDiscovery.js';
import { proposeStipendPledgeConfig } from './proposeStipendPledge.js';
import { proposeStipendProgramConfig } from './proposeStipendProgram.js';
import { counterStipendTermsConfig } from './counterStipendTerms.js';
import { proposeRikmaStakeConfig, signRikmaStakeConfig, counterRikmaStakeConfig } from './rikmaStake.js';
import { getRikmaStakesConfig } from './getRikmaStakes.js';
import { createStakeTransferConfig, holdStakeTransferConfig, confirmStakeIncomeConfig, getStakeIncomeConfig } from './stakeShare.js';
import { settleStipendCycleConfig } from './settleStipendCycle.js';
import { resolveStipendOverCapConfig } from './resolveStipendOverCap.js';
import { confirmStipendPaymentConfig } from './confirmStipendPayment.js';
import { markStipendTransferSentConfig } from './markStipendTransferSent.js';
import { publishStipendFundingRequestConfig } from './publishStipendFundingRequest.js';
import { getStipendWorkConfig } from './getStipendWork.js';
import { getStipendOverviewConfig } from './getStipendOverview.js';


/**
 * Register all actions
 * 
 * This function is called automatically when the module is imported.
 * It registers all action configurations with the action registry.
 */
export function registerAllActions(): void {
  // Register all actions
  registerAction(createTaskAction);
  registerAction(linkActToMissionAction);
  registerAction(createResourceAction);

  registerAction(updateTaskAction);
  registerAction(approveHalukaConfig);
  registerAction(createHalukaConfig);
  registerAction(createTosplitConfig);
  registerAction(createSheirutpendConfig);
  // Service catalogue — the two flows that used to run as raw GraphQL from the
  // browser (PLAN_TIMEGRAMA B6), each with a timegrama finalizer behind it.
  registerAction(proposeSheirutConfig);
  registerAction(requestSheirutJoinConfig);
  registerAction(renewSheirutJoinConfig);
  registerAction(createNewMeetingConfig);
  registerAction(approveMeetingConfig);
  registerAction(toggleOnlineConfig);
  registerAction(startMeetingConfig);
  registerAction(joinMeetingConfig);
  registerAction(leaveMeetingConfig);
  registerAction(sendMeetingMessageConfig);
  registerAction(sendAskMessageConfig);

  // Timer actions
  registerAction(timerStartConfig);
  registerAction(timerStopConfig);
  registerAction(timerSaveConfig);
  registerAction(timerLogUpdateConfig);
  registerAction(timerKeepRunningConfig);

  // Sheirutpend actions
  registerAction(approveSheirutpendConfig);
  registerAction(rejectSheirutpendConfig);
  registerAction(addVoteConfig);

  // Sheirut forum helpers
  registerAction(ensureSheirutForumConfig);
  registerAction(ensureSheirutpendForumConfig);
  registerAction(ensureRatsonProposalForumConfig);
  registerAction(ensureVoteForumConfig);
  registerAction(createProcessConfig);
  registerAction(createConsensusDiscussionConfig);
  registerAction(addConsensusOpinionConfig);
  registerAction(addConsensusIssueConfig);
  registerAction(attachEntityToProcessConfig);
  registerAction(ensureProcessForumConfig);
  registerAction(ensureProjectForumConfig);
  registerAction(ensureStageForumConfig);
  registerAction(ensureMissionForumConfig);
  registerAction(linkTelegramConfig);
  registerAction(getForumTypingTicketConfig);
  registerAction(updateTosplitProposalConfig);
  registerAction(completeMissionConfig);

  // Finiapruval voting and closing
  registerAction(closeFiniapruvalConfig);
  // …and the way to disagree with one: a counter, never a veto
  registerAction(counterFiniapruvalConfig);
  registerAction(updateProjectDetailsConfig);
  registerAction(proposeRikmaIdentityConfig);
  // When the rikma splits its profits (PLAN_SPLIT_SCHEDULE)
  registerAction(proposeSplitRuleConfig);
  registerAction(counterSplitRuleConfig);
  // Which tools the rikma has (PLAN_PLUGINS)
  registerAction(proposeRikmaToolsConfig);
  // The shared plugin catalog (PLAN_PLUGINS, catalog)
  registerAction(registerCatalogPluginConfig);
  // What a member brings to the rikma's consent (docs/inprogress/PLAN_BRING_TO_CONSENT.md),
  // and what a tool or a connected site asks it (docs/HOWTO_CONNECT_SITE.md)
  registerAction(bringToConsentConfig);
  registerAction(proposeQuestionConfig);
  registerAction(askRikmaConfig);
  // What a rikma's own tool keeps (PLAN_PLUGINS, plugin-record)
  registerAction(listPluginRecordsConfig);
  registerAction(putPluginRecordConfig);
  registerAction(saveHostedRecordsConfig);
  registerAction(deleteHostedRecordConfig);
  registerAction(refreshPromoYoutubeConfig);
  registerAction(deletePluginRecordConfig);
  registerAction(saveOwnAiKeyConfig);
  registerAction(testOwnAiKeyConfig);
  registerAction(deleteOwnAiKeyConfig);
  // A counter-proposal on a rikma-settings Decision (PLAN_NEGOTIATION_EVERYWHERE N2)
  registerAction(counterDecisionConfig);
  registerAction(counterTosplitDateConfig);
  registerAction(getSplitCalendarConfig);
  registerAction(checkRikmaSlugConfig);
  registerAction(setRikmaCurrencyConfig);

  // Chat actions
  chatActions.forEach(registerAction);

  // Taking and reporting on a task, for agents (PLAN_AGENT_WORK AW1)
  agentTaskActions.forEach(registerAction);

  // Rikma playbooks, changed only by consent (PLAN_AGENT_WORK AW2)
  playbookActions.forEach(registerAction);
  taskIssueActions.forEach(registerAction);

  // Assistant sessions — rikma import, living lists (PLAN_AI_SIGNUP_CONCIERGE)
  assistantActions.forEach(registerAction);
  registerAction(wishPlanAnsweredConfig);
  registerAction(wishPayNewsConfig);
  registerAction(wishPlanMovedConfig);
  registerAction(wishPlanSaidConfig);
  registerAction(saveWishFromPlanConfig);
  maagadActions.forEach(registerAction);
  // A departure's moving price (PLAN_POOL_PRODUCT §4.2)
  departurePricingActions.forEach(registerAction);
  forumReadActions.forEach(registerAction);

  // Sheirut money receiver
  registerAction(toggleMoneyReceiverConfig);

  // Sheirut haluka (money transfer tracking)
  registerAction(createSheirutHalukaConfig);
  registerAction(getDealDueConfig);
  registerAction(signDealEditConfig);
  registerAction(counterDealEditConfig);
  registerAction(counterDealRecipeConfig);
  registerAction(releaseBomAssignmentConfig);
  registerAction(signBomAssignmentConfig);
  registerAction(confirmSheirutHalukaConfig);
  registerAction(ensureHalukaForumConfig);

  // Sheirut milestones: customer "got it" / receiver "money arrived"
  registerAction(updateSheirutConfig);

  // Complex matanot (BOM products)
  registerAction(createComplexMatanotConfig);
  registerAction(approveMatanotConfig);

  // Mission acceptance finalizer (reqtosherut solo/allVoted cases)
  registerAction(finalizeAskAcceptanceConfig);

  // Member join finalizer (reqtojoin — adds user to project.user_1s)
  registerAction(finalizeJoinAcceptanceConfig);

  // Welcome card dismiss
  registerAction(updateWelcomeCardConfig);

  // Mashaabim (resource) request
  registerAction(createMashaabimRequestConfig);
  registerAction(declineSpForMashaabimConfig);

  // Open mission: apply / decline
  registerAction(applyToMissionConfig);
  registerAction(declineOpenMissionConfig);

  // Self-nomination (PLAN_SELF_NOMINATION): join a rikma on your own terms
  registerAction(nominateSelfMissionConfig);
  registerAction(nominateSelfResourceConfig);
  registerAction(dismissSelfNominationConfig);

  // Mission request: project-member decline / Askm accept+decline
  registerAction(declineMissionRequestConfig);
  registerAction(finalizeAskmAcceptanceConfig);
  registerAction(provideAssignedResourceConfig);
  registerAction(releaseAssignedResourceConfig);
  registerAction(declineAskmRequestConfig);
  registerAction(voteOnAskmConfig);

  // Pendm / Pmash vote actions + discussion
  registerAction(voteOnPendmConfig);
  registerAction(voteOnPmashConfig);
  registerAction(addDiunEntryConfig);

  // Maap (resource application) vote
  registerAction(voteOnMaapConfig);

  // Mission in-progress: status slider + legacy timer save/clear
  registerAction(updateMissionStatusConfig);
  registerAction(updateMissionTimerStateConfig);

  // Haluka (money transfer) confirmation + chat
  registerAction(confirmHalukaConfig);
  registerAction(transferActConfig);
  registerAction(getTransferConfig);
  registerAction(addHalukaChatEntryConfig);

  // Askm chat entry
  registerAction(addAskmChatEntryConfig);

  // Ask chat entry (reqtosherut.svelte)
  registerAction(addAskChatEntryConfig);

  // Decision (project-level vote: logo change, etc.)
  registerAction(voteOnDecisionConfig);

  // Concierge / Ratson (wish flow — PLAN_CONCIERGE)
  registerAction(createRatsonConfig);
  registerAction(matchRatsonConfig);
  registerAction(refreshWishMatchesConfig);
  registerAction(fetchExternalOffersConfig);
  registerAction(saveFoundOffersConfig);
  registerAction(dismissExternalOfferConfig);

  // Price quotes on product requests (PLAN_CONCIERGE_LOCAL_PROVIDERS §6)
  registerAction(quoteSheirutpendConfig);
  registerAction(acceptSheirutQuoteConfig);
  registerAction(getSheirutpendQuoteConfig);
  registerAction(noteSheirutpendConfig);
  registerAction(acceptRatsonProposalConfig);
  registerAction(rejectRatsonProposalConfig);
  registerAction(updateRatsonExtractionConfig);
  registerAction(updateRatsonDraftConfig);

  // Planning boards (PLAN_PROJECT_PLANNING_BOARDS)
  registerAction(createPlanBoardAction);
  registerAction(updatePlanBoardAction);
  registerAction(createPlanItemAction);
  registerAction(updatePlanItemAction);
  registerAction(markPlanItemCreatedAction);
  registerAction(scanProjectDirectionsAction);
  registerAction(expandPlanBoardAction);
  registerAction(createPlanBoardFromTextAction);
  registerAction(createPlanBoardFromItemsAction);
  registerAction(seedPlanBoardsAction);

  // UGC translation cache (PLAN_UGC_TRANSLATION P2) - service principal only
  registerAction(cacheTranslationsConfig);
  registerAction(reviewTranslationsConfig);
  registerAction(mergeVocabConfig);
  registerAction(requestSuggestionConfig);
  registerAction(requestWishMissionConfig);
  registerAction(requestWishResourceConfig);
  registerAction(acceptWishOfferConfig);
  // …and the way to say "not on these terms": a counter, never a veto
  registerAction(counterRatsonProposalConfig);
  // the wish's own pace — how long the other side has before silence answers for them
  registerAction(setWishRestimeConfig);
  registerAction(setWishGuestViewConfig);
  registerAction(updateWishTermsConfig);
  // Direct offers (PLAN_DIRECT_OFFER P3–P4)
  registerAction(draftDirectOfferConfig);
  registerAction(updateDirectOfferConfig);
  registerAction(issueDirectOfferLinkConfig);
  registerAction(revokeDirectOfferLinkConfig);
  registerAction(claimDirectOfferConfig);
  registerAction(hideRatsonProposalConfig);
  // Smart notices (PLAN_SMART_NOTICES §4): the viewer's own hidden notices and preferences
  registerAction(dismissNoticeConfig);
  registerAction(restoreNoticeConfig);
  registerAction(saveNoticePrefsConfig);
  registerAction(declineWishOfferConfig);
  registerAction(materializeWishConfig);
  // QA C-19: the customer co-signs the open parts of her deal; "paid" waits for every provider
  registerAction(signDealOfferConfig);
  registerAction(deliverDealConfig);
  registerAction(answerDealReceiptConfig);
  registerAction(markDealLineAtCustomerConfig);
  registerAction(confirmDealPartReceivedConfig);
  registerAction(publishWishNeedToCommunityConfig);
  registerAction(offerWishHelpConfig);
  registerAction(offerNewProductsToWishesConfig);

  // Decision card display (read action — current vs. proposed values)
  registerAction(getDecisionDetailsConfig);

  // Site share — resolve the platform project and create income Sale
  registerAction(getPlatformProjectConfig);
  registerAction(createPlatformSaleConfig);
  // Site share (per-member) — record a member's decided/skipped contribution
  registerAction(decideSiteShareConfig);
  // Site share (per-member) — load a member's existing decision (prefill)
  registerAction(getSiteShareDecisionConfig);
  // Site share (per-member) — split-card aggregate (running sum + how many decided)
  registerAction(getSiteShareAggregateConfig);
  // Site share (per-member) — gate 3 reminder: a member's open (pending) decisions
  registerAction(getOpenSiteShareDecisionsConfig);
  // Site share (per-member) — seed pending decisions for a new tosplit's members
  registerAction(seedSiteShareDecisionsConfig);
  // Site share (per-member) — M4 receiving side: create the member→volunteer transfer
  registerAction(createSiteShareTransferConfig);
  // Site share (per-member) — M4: a member's committed-but-unpaid contributions
  registerAction(getSiteSharePayablesConfig);
  // Site share (per-member) — M5: standing archive for the split screen (both sides)
  registerAction(getSiteShareArchiveConfig);
  // M5: comprehensive distribution archive — all tosplits + per-member all-time totals
  registerAction(getRikmaSplitsArchiveConfig);
  registerAction(getSplitCoverConfig);
  registerAction(getRikmaMissingConfig);

  // Mission creation (all 4 branches) + supporting read/create actions
  registerAction(getMissionForEditConfig);
  registerAction(createWorkWayConfig);
  registerAction(createMissionConfig);

  // Negotiation submission (pendm / openMission nego flow)
  registerAction(submitNegoMissionConfig);

  // Negotiation submission (pmash / resource nego flow)
  registerAction(submitNegoMashConfig);
  registerAction(submitNegoMaapConfig);
  registerAction(proposeDeliveryConfig);
  registerAction(withdrawDeliveryConfig);
  registerAction(proposeOnOpenMashaabimConfig);
  registerAction(counterOnAskmConfig);
  registerAction(proposeOnOpenMissionConfig);
  registerAction(counterOnAskConfig);
  registerAction(acceptCounterOnAskmConfig);
  registerAction(acceptCounterOnAskConfig);
  registerAction(reviveLapsedAskConfig);
  registerAction(withdrawCandidacyConfig);
  registerAction(getMyApplicationsConfig);
  registerAction(candidateCounterOnAskmConfig);
  registerAction(candidateCounterOnAskConfig);
  registerAction(customizeOpenMashaabimConfig);
  registerAction(customizeOpenMissionConfig);

  // User profile: create / update personal resource (Sp)
  registerAction(createResourceRequestConfig);
  registerAction(createPersonalResourceConfig);
  registerAction(updateResourceRequestConfig);

  // Mashaabim template creation (addNewNeed form)
  registerAction(createMashaabimConfig);

  // User profile relation update + catalog loader (edit.svelte)
  registerAction(updateUserRelationConfig);
  registerAction(loadCatalogConfig);

  // Match-suggestion backfill/refresh for the current user (lev page)
  registerAction(refreshMySuggestionsConfig);

  // Onboarding guide visibility toggle (editBasic.svelte)
  registerAction(toggleGuideStatusConfig);
  registerAction(registerPushDeviceConfig);

  // Standalone mission catalog entry (addNewMission.svelte)
  registerAction(createMissionTemplateConfig);

  // Sale reporting (SaleComponent — shared by gift/[id] and sales-center)
  registerAction(createSaleConfig);
  registerAction(createPaidOrderConfig);
  // Leads — the first stage of a sale (PLAN_LEADS L1)
  registerAction(createLeadConfig);
  // Lev Growth Agent — business acquisition (docs/inprogress/PLAN_GROWTH_AGENT.md)
  for (const c of growthConfigs) registerAction(c);
  // Rikma events — webinars, workshops (PLAN_EVENTS_WEBINARS W2)
  registerAction(saveEventConfig);
  registerAction(proposeEventConfig);
  registerAction(registerForEventConfig);
  registerAction(cancelEventRegistrationConfig);
  registerAction(joinEventSessionConfig);
  registerAction(linkEventSignupConfig);
  registerAction(notifyEventRegistrationsConfig);
  registerAction(logLeadActivityConfig);
  registerAction(updateLeadStatusConfig);
  registerAction(updateLeadPlanConfig);
  registerAction(mergeLeadsConfig);
  registerAction(exportLeadContactsConfig);
  registerAction(sendLeadOfferConfig);
  registerAction(startOffsiteDealConfig);
  registerAction(messageLeadOnSiteConfig);
  registerAction(ensureLeadForumConfig);
  registerAction(confirmOrderPaymentConfig);
  registerAction(cancelOrderConfig);
  registerAction(markOrderShippedConfig);
  registerAction(setOrderTrackingConfig);
  registerAction(setSaleCustomerRefConfig);
  registerAction(markOrderFulfilledConfig);
  // Stock from the moach's sales screens (PLAN_SHOP_CUSTOMER_EXPERIENCE S5)
  registerAction(setShopStockConfig);
  // The seller's product editor (PLAN_SHOP_CUSTOMER_EXPERIENCE S4)
  registerAction(saveProductVariantsConfig);
  registerAction(saveProductOptionsConfig);
  // Recurring sales (PLAN_RECURRING_SALES): monthly cycle reporting
  registerAction(reportRecurringSaleCycleConfig);
  registerAction(customerReportRecurringSaleCycleConfig);
  // Bilateral holder-consent negotiation on a saleClaim Decision
  registerAction(counterSaleClaimConfig);

  // Volunteer-rikma (PLAN_VOLUNTEER_RIKMA): support-page gate + donations
  registerAction(setSupportPageConfig);
  registerAction(createDonationSaleConfig);
  registerAction(requestDonationConfig);

  // User profile (me page): picture, basic info, resource archive
  registerAction(updateUserProfilePicConfig);
  registerAction(updateUserBasicConfig);
  registerAction(archiveUserResourceConfig);

  // Weave creation (baci.svelte — "יצירת רקמה", reusable project creation)
  registerAction(createWeaveConfig);

  // User offerings (PLAN_USER_OFFERINGS): home rikma + publish Sp as product
  registerAction(ensurePersonalRikmaConfig);
  registerAction(publishUserResourceAsProductConfig);

  // User offerings M2: priced mission offers ("missions I do")
  registerAction(createMissionOfferConfig);
  registerAction(updateMissionOfferConfig);

  // User offerings M3: personal products (matanot origin=personal)
  registerAction(createPersonalMatanotConfig);
  registerAction(archivePersonalMatanotConfig);

  // Products discovery directory: per-product opt-out of the public /gift list
  registerAction(setMatanotDiscoveryConfig);

  // Recurring monthly resources: close a mashabetahalich engine (mark done)
  registerAction(markResourceDoneConfig);

  // The resource booking ledger — when a resource is taken, and by whom
  // (PLAN_RESOURCE_CALENDAR). All five no-op while RESOURCE_BOOKINGS=off.
  registerAction(createResourceBookingConfig);
  registerAction(confirmResourceBookingConfig);
  registerAction(cancelResourceBookingConfig);
  registerAction(blockResourceDatesConfig);
  // Shifts and shared staffing (docs/inprogress/PLAN_SHIFTS.md §8). All no-op while SHIFTS=off.
  for (const config of shiftActionConfigs) registerAction(config);
  // The member's own opportunity box (PLAN_DISCOVERY_NETWORK stage 2).
  for (const config of opportunityActionConfigs) registerAction(config);
  // Members finding members (PLAN_DISCOVERY_NETWORK stage 4).
  for (const config of discoveryActionConfigs) registerAction(config);
  // Order automation — steps, consent, the heart’s fulfil cards (PLAN_SHOP_OPERATIONS A1–A2).
  for (const config of fulfillmentActionConfigs) registerAction(config);
  // Stock from a resource — receipts, thresholds, product links (PLAN_SHOP_OPERATIONS A3).
  for (const config of stockResourceActionConfigs) registerAction(config);
  // Shipping — zones, rates, pickup points (PLAN_SHOP_SHIPPING).
  for (const config of shippingActionConfigs) registerAction(config);
  // Shop promotions — proposals, counters, the brake, the envelope (PLAN_SHOP_PROMOTIONS P3).
  for (const config of promotionActionConfigs) registerAction(config);
  // Code rikma — GitHub connection (PLAN_CODE_RIKMA S2)
  registerAction(linkGithubAccountConfig);
  registerAction(unlinkGithubAccountConfig);
  registerAction(syncProjectReposConfig);
  registerAction(setGithubInstallationStatusConfig);
  registerAction(disconnectProjectRepoConfig);
  // Code rikma — issues become tasks (PLAN_CODE_RIKMA S3)
  registerAction(githubIssueClosedConfig);
  // Merged PRs and reviews → claimable hours (PLAN_CODE_RIKMA S4)
  registerAction(githubWorkClaimableConfig);
  registerAction(claimGithubWorkConfig);
  registerAction(releaseResourceBookingConfig);

  // The rikma's shared library — documents, images, links
  // (PLAN_RIKMA_SHARED_INFO stage 1)
  registerAction(createSpaceDocConfig);
  registerAction(updateSpaceDocConfig);
  registerAction(archiveSpaceDocConfig);
  registerAction(previewLinkConfig);

  // Object archival & edit consent flow (PLAN_OBJECT_ARCHIVAL)
  registerAction(proposeObjectArchiveConfig);
  registerAction(proposeObjectEditConfig);
  registerAction(counterObjectChangeConfig);
  registerAction(previewArchiveMembershipConfig);

  // Subsistence stipend — a partner funding a partner (PLAN_STIPEND)
  registerAction(proposeStipendPledgeConfig);
  registerAction(proposeStipendProgramConfig);
  registerAction(counterStipendTermsConfig);
  registerAction(proposeRikmaStakeConfig);
  registerAction(signRikmaStakeConfig);
  registerAction(counterRikmaStakeConfig);
  registerAction(getRikmaStakesConfig);
  registerAction(createStakeTransferConfig);
  registerAction(holdStakeTransferConfig);
  registerAction(confirmStakeIncomeConfig);
  registerAction(getStakeIncomeConfig);
  registerAction(settleStipendCycleConfig);
  registerAction(resolveStipendOverCapConfig);
  registerAction(confirmStipendPaymentConfig);
  registerAction(markStipendTransferSentConfig);
  registerAction(publishStipendFundingRequestConfig);
  registerAction(getStipendWorkConfig);
  registerAction(getStipendOverviewConfig);

  // Future actions will be registered here
  // registerAction(createTaskAction);
  // etc.
}

// Auto-register actions when module is imported
registerAllActions();

// Export individual actions for testing
export {
  updateTaskAction,
  approveHalukaConfig,
  createHalukaConfig,
  createTosplitConfig,
  approveMeetingConfig,
  toggleOnlineConfig,
  startMeetingConfig,
  joinMeetingConfig,
  leaveMeetingConfig,
  sendMeetingMessageConfig,
  sendAskMessageConfig,
  timerStartConfig,
  timerStopConfig,
  timerSaveConfig,
  timerLogUpdateConfig,
  timerKeepRunningConfig,
  approveSheirutpendConfig,
  rejectSheirutpendConfig,
  addVoteConfig,
  ensureSheirutForumConfig,
  ensureSheirutpendForumConfig,
  ensureRatsonProposalForumConfig,
  closeFiniapruvalConfig,
  counterFiniapruvalConfig,
  updateProjectDetailsConfig,
  proposeRikmaIdentityConfig,
  proposeSplitRuleConfig,
  counterSplitRuleConfig,
  proposeRikmaToolsConfig,
  registerCatalogPluginConfig,
  bringToConsentConfig,
  proposeQuestionConfig,
  askRikmaConfig,
  listPluginRecordsConfig,
  putPluginRecordConfig,
  saveHostedRecordsConfig,
  deleteHostedRecordConfig,
  refreshPromoYoutubeConfig,
  deletePluginRecordConfig,
  saveOwnAiKeyConfig,
  testOwnAiKeyConfig,
  deleteOwnAiKeyConfig,
  counterDecisionConfig,
  counterTosplitDateConfig,
  getSplitCalendarConfig,
  checkRikmaSlugConfig,
  previewLinkConfig,
  setRikmaCurrencyConfig,
  createProcessConfig,
  createConsensusDiscussionConfig,
  addConsensusOpinionConfig,
  addConsensusIssueConfig,
  attachEntityToProcessConfig,
  ensureProcessForumConfig,
  ensureProjectForumConfig,
  ensureStageForumConfig,
  ensureMissionForumConfig,
  linkTelegramConfig,
  getForumTypingTicketConfig,
  updateTosplitProposalConfig,
  completeMissionConfig,
  chatActions,
  agentTaskActions,
  playbookActions,
  taskIssueActions,
  maagadActions,
  departurePricingActions,
  forumReadActions,
  createComplexMatanotConfig,
  approveMatanotConfig,
  createRatsonConfig,
  matchRatsonConfig,
  refreshWishMatchesConfig,
  fetchExternalOffersConfig,
  saveFoundOffersConfig,
  dismissExternalOfferConfig,
  quoteSheirutpendConfig,
  acceptSheirutQuoteConfig,
  getSheirutpendQuoteConfig,
  noteSheirutpendConfig,
  acceptRatsonProposalConfig,
  rejectRatsonProposalConfig,
  finalizeJoinAcceptanceConfig,
  confirmHalukaConfig,
  addHalukaChatEntryConfig,
  voteOnDecisionConfig,
  getDecisionDetailsConfig,
  proposeSheirutConfig,
  requestSheirutJoinConfig,
  renewSheirutJoinConfig,
  cacheTranslationsConfig,
  reviewTranslationsConfig,
  mergeVocabConfig
};
