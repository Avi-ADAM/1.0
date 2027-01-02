// GENERATED DRAFT — created by scripts/build-qids-access.mjs, then human-reviewed.
// Maps every qid in qids.js to the principal kinds allowed to run it via /api/send.
// Kinds: 'user' (cookie JWT) | 'serviceAdmin' (isSer + internal secret) |
//        'serviceConsensus' (isSer + x-consensus-secret) | 'apiKey' (Bearer 1lev1_…).
// A qid missing here fails the coverage test (qidsAccess.test.ts) — classify it consciously.
// NOTE: /api/send has out-of-repo consumers (magik-meetings proxies here). Before tightening a
// qid to serviceAdmin as "unreferenced", grep those repos too — a repo-local grep is not enough.
// MUTATIONS ARE NEVER 'user': a member's write goes through an action, which checks the row before
// it writes (the actions' StrapiClient does not pass here). The only exceptions are the consensus
// site's own writes, which guards.js checks one by one; memberWrites.test.ts holds the list.
// Enforcement mode is controlled by AUTHZ_MODE (off | log | enforce; default enforce), see src/lib/server/authz/.

export const qidsAccess = {
  '85levHubSummary': { allow: ['user', 'serviceAdmin'] },
  'myWishesInMotion': { allow: ['user', 'serviceAdmin'] }, // $idL is rebound to the signed-in user: her own wishes
  // Daily digest (PLAN_DAILY_DIGEST, qidsDigest.js). The `$idL` reads answer
  // only "me" (/api/send rebinds idL to the session), so they may be `user`.
  // The `$uid` twins take any id and 346 enumerates the site's users — they are
  // serviceAdmin only, and must never be widened to user or apiKey.
  '340digestWork': { allow: ['user', 'serviceAdmin'] },
  '341digestSuggestions': { allow: ['user', 'serviceAdmin'] },
  '342digestWhatsNew': { allow: ['user', 'serviceAdmin'] },
  '343digestWorkFor': { allow: ['serviceAdmin'] },
  '344digestSuggestionsFor': { allow: ['serviceAdmin'] },
  '345digestWhatsNewFor': { allow: ['serviceAdmin'] },
  '346digestAudience': { allow: ['serviceAdmin'] },
  '347digestHubSummaryFor': { allow: ['serviceAdmin'] },
  '348digestLeads': { allow: ['user', 'serviceAdmin'] },
  '493digestBacked': { allow: ['user', 'serviceAdmin'] },
  '494digestBackedFor': { allow: ['serviceAdmin'] },
  '349digestLeadsFor': { allow: ['serviceAdmin'] },
  // getMyUpdates (MCP, no session): the `$uid` twins of 421/394/423/123 — serviceAdmin only.
  '428myWishNoticesFor': { allow: ['serviceAdmin'] },
  '429hiddenWishProposalsFor': { allow: ['serviceAdmin'] },
  '430myNoticePrefsFor': { allow: ['serviceAdmin'] },
  '431dealsForUserFor': { allow: ['serviceAdmin'] },
  // What a notification about one rikma vote says (subjectNotice.ts) — read by the orchestrator only.
  '460noticeSubject': { allow: ['serviceAdmin'] },
  'mcpUnconfirmedTransfers': { allow: ['serviceAdmin'] }, // MCP getRikmaLedgerTool (members-only via the manifest)
  '461hubAsks': { allow: ['user', 'serviceAdmin'] }, // $idL is rebound to the signed-in user — her own rikmas' candidacies
  '462hubAsksFor': { allow: ['serviceAdmin'] }, // getMyUpdates for an MCP key; the tool passes the key owner
  '87levSliceSheirutp': { allow: ['user', 'serviceAdmin'] },
  '87levSliceSales': { allow: ['user', 'serviceAdmin'] },
  '87levSliceFiapp': { allow: ['user', 'serviceAdmin'] },
  '87levSliceDecisions': { allow: ['user', 'serviceAdmin'] },
  '87levSlicePends': { allow: ['user', 'serviceAdmin'] },
  '87levSliceWegets': { allow: ['user', 'serviceAdmin'] },
  '87levSliceAskedResources': { allow: ['user', 'serviceAdmin'] },
  '87levSliceHalukas': { allow: ['user', 'serviceAdmin'] },
  '87levSliceMtaha': { allow: ['user', 'serviceAdmin'] },
  '87levSlicePurchases': { allow: ['user', 'serviceAdmin'] },
  '200findMissionsBySkill': { allow: ['user', 'serviceAdmin'] },
  '201findUsersBySkill': { allow: ['user', 'serviceAdmin'] },
  '202findAvailableSp': { allow: ['user', 'serviceAdmin'] },
  '203findMatanotByText': { allow: ['user', 'serviceAdmin'] },
  '204getAllMashaabims': { allow: ['user', 'serviceAdmin'] },
  '205getMashaabimsByIds': { allow: ['user', 'serviceAdmin'] },
  '206getSpForEdit': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '220mapJoinableRatsons': { allow: ['user', 'serviceAdmin'] },
  '221mapOpenMissions': { allow: ['user', 'serviceAdmin'] },
  '222mapOpenMashaabims': { allow: ['user', 'serviceAdmin'] },
  '223mapMaagadim': { allow: ['user', 'serviceAdmin'] },
  // Maagad writes run only inside the maagad actions (maagad.ts), under the
  // service token — a direct /api/send call could fake a quorum or an activation.
  '224crMaagad': { allow: ['serviceAdmin'] },
  '225crMaagadMember': { allow: ['serviceAdmin'] },
  '226updateMaagadMember': { allow: ['serviceAdmin'] },
  '235crMaagadSheirutpend': { allow: ['serviceAdmin'] },
  '227crMaagadOffer': { allow: ['serviceAdmin'] },
  '228updateMaagadOffer': { allow: ['serviceAdmin'] },
  '229queryMaagadFull': { allow: ['user', 'serviceAdmin'] },
  '230updateMaagad': { allow: ['serviceAdmin'] },
  '232listExpiredOpenOffers': { allow: ['user', 'serviceAdmin'] },
  '231queryMyMaagadMember': { allow: ['user', 'serviceAdmin'] },
  // PLAN_POOL_PRODUCT §4 — departures. Pricing and a participant's ceiling are
  // written only by the maagad actions, never by a client (see 445 in qids.js).
  '443matanotForPoolOffer': { allow: ['serviceAdmin'] },
  '444myPoolableProducts': { allow: ['serviceAdmin'] }, // $uid bound by the /maagad/[id] loader
  '445setMaagadOfferPricing': { allow: ['serviceAdmin'] },
  '446setMaagadMemberEnvelope': { allow: ['serviceAdmin'] },
  // Each signer's ceiling and consent window — read only by the price settlement.
  '447listLiveDepartures': { allow: ['serviceAdmin'] },
  '448queryDeparture': { allow: ['serviceAdmin'] },
  '449repriceDeparturePend': { allow: ['serviceAdmin'] },
  '450archiveDeparturePend': { allow: ['serviceAdmin'] },
  '440wishMaagadMembership': { allow: ['serviceAdmin'] }, // server-only: /concierge/[id] pool panel
  '233listOpenRatsonsForClustering': { allow: ['user', 'serviceAdmin'] },
  '234getProjectLocation': { allow: ['user', 'serviceAdmin'] },
  '250getUserPersonalProject': { allow: ['user', 'serviceAdmin'] },
  // A prepared product draft — server-only: the /me loader, createPersonalMatanot, ensurePersonalRikma.
  'homeRikmaOf': { allow: ['serviceAdmin'] },
  'rikmasOfMemberByName': { allow: ['serviceAdmin'] },
  'productByDraftKey': { allow: ['serviceAdmin'] },
  'createDraftProduct': { allow: ['serviceAdmin'] },
  '251setUserPersonalProject': { allow: ['serviceAdmin'] },
  '252getSpForPublish': { allow: ['user', 'serviceAdmin'] },
  '253createPersonalMatanotFromSp': { allow: ['serviceAdmin'] },
  '254updateSpOfferState': { allow: ['serviceAdmin'] },
  '255setMatanotArchived': { allow: ['serviceAdmin'] },
  '258listMyMissionOffers': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '259createMissionOffer': { allow: ['serviceAdmin'] },
  '260updateMissionOffer': { allow: ['serviceAdmin'] },
  '261findMissionByName': { allow: ['user', 'serviceAdmin'] },
  '262getUserMissionsICanDo': { allow: ['user', 'serviceAdmin'] },
  '263setUserMissionsICanDo': { allow: ['serviceAdmin'] },
  '264getMissionOffer': { allow: ['user', 'serviceAdmin'] },
  '265listMyPersonalMatanots': { allow: ['user', 'serviceAdmin'] },
  '276myOfferingsViaUser': { allow: ['user', 'serviceAdmin'] },
  '277myMissionOffersViaUser': { allow: ['user', 'serviceAdmin'] },
  '495myRegalia': { allow: ['user', 'serviceAdmin'] }, // self-only on the JWT path — PRE guard in guards.js
  '496myEarningsBySplit': { allow: ['user', 'serviceAdmin'] }, // self-only on the JWT path — PRE guard in guards.js
  '308myResourcesViaUser': { allow: ['user', 'serviceAdmin'] }, // self-only on the JWT path — PRE guard in guards.js
  '309myResourceOccupancy': { allow: ['user', 'serviceAdmin'] }, // self-only on the JWT path — PRE guard in guards.js
  '501myResourceBookings': { allow: ['user', 'serviceAdmin'] }, // self-only on the JWT path — PRE guard in guards.js
  '310projectResourceOccupancy': { allow: ['user', 'serviceAdmin'] }, // members only — PRE guard in guards.js
  '325projectSpaceDocs': { allow: ['user', 'serviceAdmin'] }, // members only — PRE guard in guards.js
  'rikmaLinks': { allow: ['serviceAdmin'] }, // any rikma's links, members' ones too → the moach layout checks membership
  'rikmaPublicLinks': { allow: ['serviceAdmin'] }, // server-only: the public rikma page
  'ivoryWorkStatus': { allow: ['user'] }, // Ivory Tower, as the member; members only — PRE guard in guards.js
  '326spaceDocForServe': { allow: ['serviceAdmin'] }, // any doc id → the serve endpoint decides membership against locals.uid
  '278myMissionsViaUser': { allow: ['user', 'serviceAdmin'] },
  '274getProjectMembers': { allow: ['user', 'serviceAdmin'] },
  '275myRikmasLite': { allow: ['user', 'serviceAdmin'] },
  'presenceHiddenFor': { allow: ['serviceAdmin'] }, // `$uid` read by /api/v1/presence/ticket only
  'typingNameFor': { allow: ['serviceAdmin'] }, // `$uid` read by the getForumTypingTicket action only
  '271findMissionOffersByText': { allow: ['serviceAdmin'] }, // server-only callers
  '270findMissionOffersByMission': { allow: ['user', 'serviceAdmin'] },
  '269mapProducts': { allow: ['user', 'serviceAdmin'] },
  '268getUserStorefront': { allow: ['serviceAdmin'] }, // server-only callers
  '267setMaagadOfferProposerProject': { allow: ['serviceAdmin'] }, // maagad.ts activateOffer only
  '266getMatanotSellerMeta': { allow: ['user', 'serviceAdmin'] },
  '257getSpForEditWithOffer': { allow: ['user', 'serviceAdmin'] },
  '256syncPersonalMatanotFromSp': { allow: ['serviceAdmin'] },
  'createSaleRecord': { allow: ['serviceAdmin'] },
  'updateMatanotQuant': { allow: ['serviceAdmin'] },
  'createMonterForSale': { allow: ['serviceAdmin'] },
  // Recurring sales (PLAN_RECURRING_SALES) — every write is serviceAdmin: monthi
  // sends it as the service, and the report/confirm actions check holder/customer
  // and then write with StrapiClient, which does not pass through this list.
  'mrsListRecurringSaleEngines': { allow: ['serviceAdmin'] },
  'mrsCreateCycleSale': { allow: ['serviceAdmin'] },
  'mrsCloseRecurringSale': { allow: ['serviceAdmin'] },
  'mrsGetCycleForReport': { allow: ['user', 'serviceAdmin'] },
  'mrsReportCycleSale': { allow: ['serviceAdmin'] },
  'mrsCustomerReportCycle': { allow: ['serviceAdmin'] },
  'saleCenterPendingCycles': { allow: ['user', 'serviceAdmin'] },
  'dealsCustomerPendingCycles': { allow: ['user', 'serviceAdmin'] },
  'mrsFindCustomer': { allow: ['user', 'serviceAdmin'] },
  'saleClaimProjectInfo': { allow: ['user', 'serviceAdmin'] },
  'updateProjectSupportPage': { allow: ['serviceAdmin'] }, // server-only callers (setSupportPage action via StrapiClient)
  'createDonationSaleRecord': { allow: ['serviceAdmin'] }, // server-only callers (createDonationSale action via StrapiClient)
  'donationProjectInfo': { allow: ['serviceAdmin'] }, // server-only callers (donation actions via StrapiClient)
  'missionDonationTarget': { allow: ['serviceAdmin'] }, // server-only: requestDonation reads the earmarked mission
  'createSaleClaimDecision': { allow: ['serviceAdmin'] },
  'updateSaleHolderLink': { allow: ['serviceAdmin'] },
  'archivedObjects': { allow: ['user', 'serviceAdmin'] },
  'getSaleClaimDecision': { allow: ['user', 'serviceAdmin'] },
  'updateSaleClaimNego': { allow: ['serviceAdmin'] },
  'applySaleVersion': { allow: ['serviceAdmin'] },
  'saleCenterUserProducts': { allow: ['user', 'serviceAdmin'] },
  'meProfile': { allow: ['user', 'serviceAdmin'] },
  '200matchOpenMissionContext': { allow: ['user', 'serviceAdmin'] },
  '201matchCandidateUsers': { allow: ['user', 'serviceAdmin'] },
  '202matchUserContext': { allow: ['user', 'serviceAdmin'] },
  '203matchOpenMissionsForUser': { allow: ['user', 'serviceAdmin'] },
  '204matchOpenMashaabimContext': { allow: ['user', 'serviceAdmin'] },
  '205matchUsersByMashaabim': { allow: ['user', 'serviceAdmin'] },
  '206matchOpenMashaabimsForUser': { allow: ['user', 'serviceAdmin'] },
  '207createMatchSuggestion': { allow: ['serviceAdmin'] },
  '208updateMatchSuggestion': { allow: ['serviceAdmin'] },
  '209levMatchSuggestions': { allow: ['user', 'serviceAdmin'] },
  '210findMatchSuggestionsByMission': { allow: ['user', 'serviceAdmin'] },
  '211findMatchSuggestionsByMashaabim': { allow: ['user', 'serviceAdmin'] },
  '212levResourceMatchSuggestions': { allow: ['user', 'serviceAdmin'] },
  '1chatsend': { allow: ['serviceAdmin'] },
  '1chatsendVia': { allow: ['serviceAdmin'] },
  // Guest chat: only /api/guest/message calls it, with the admin token and after
  // checking the forum really belongs to the guest's meeting. A browser reaching it
  // directly could post as any guest name into any forum, so `user` is not granted.
  '1chatsendGuest': { allow: ['serviceAdmin'] },
  '2forumCr': { allow: ['serviceAdmin'] },
  '2forumCrHaluka': { allow: ['serviceAdmin'] },
  '2forumCrBasic': { allow: ['serviceAdmin'] },
  '2linkForumToSheirut': { allow: ['serviceAdmin'] },
  '2linkForumToSheirutpend': { allow: ['serviceAdmin'] },
  'getPendmChatForum': { allow: ['user', 'serviceAdmin'] },
  'getPmashChatForum': { allow: ['user', 'serviceAdmin'] },
  'linkForumToPendm': { allow: ['serviceAdmin'] },
  'linkForumToPmash': { allow: ['serviceAdmin'] },
  'getMaapChatForum': { allow: ['serviceAdmin'] },
  'linkForumToMaap': { allow: ['serviceAdmin'] },
  'deliveryRead': { allow: ['serviceAdmin'] },
  'deliveryOthers': { allow: ['serviceAdmin'] },
  'deliveryOpenNeed': { allow: ['serviceAdmin'] },
  'deliveryUpdateNeed': { allow: ['serviceAdmin'] },
  'deliveryCreateSpec': { allow: ['serviceAdmin'] },
  'getDecisionChatForum': { allow: ['user', 'serviceAdmin'] },
  'linkForumToDecision': { allow: ['serviceAdmin'] },
  '2cGetMoneyReceivers': { allow: ['user', 'serviceAdmin'] },
  '2aSetMoneyReceivers': { allow: ['serviceAdmin'] },
  '3projectJSONQue': { allow: ['user', 'serviceAdmin'] },
  '4crtask': { allow: ['serviceAdmin'] },
  '5crratson': { allow: ['serviceAdmin'] },
  '6addTelegram': { allow: ['serviceAdmin'] },
  '7getTelegramIds': { allow: ['serviceAdmin'] }, // server-only callers
  '8getMissionsOnProgress': { allow: ['user', 'serviceAdmin'] },
  'myMissionClocks': { allow: ['user'] },
  '9startTimer': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '10stopTimer': { allow: ['serviceAdmin'] },
  '11saveTimer': { allow: ['serviceAdmin'] },
  '12mission': { allow: ['user', 'serviceAdmin'] },
  '13missionById': { allow: ['serviceAdmin'] }, // server-only callers
  '15createPgishauser': { allow: ['serviceAdmin'] }, // meeting qid — magik-meetings surface
  '16createPgisha': { allow: ['serviceAdmin'] }, // meeting qid — magik-meetings surface
  '17getUsers': { allow: ['user', 'serviceAdmin'] },
  '170getMyCoMembers': { allow: ['user', 'serviceAdmin'] }, // called by magik-meetings (createNewMeeting.svelte) — not unreferenced
  '171findUserByExact': { allow: ['user', 'serviceAdmin'] }, // called by magik-meetings (createNewMeeting.svelte) — not unreferenced
  '18createNewMeeting': { allow: ['serviceAdmin'] },
  '19CreatePendMeeting': { allow: ['serviceAdmin'] },
  '20CreateUserMeeting': { allow: ['serviceAdmin'] },
  '21createMission': { allow: ['serviceAdmin'] },
  '22setOnline': { allow: ['serviceAdmin'] },
  '23myUserMeeting': { allow: ['user', 'serviceAdmin'] },
  'availabilityToExpire': { allow: ['serviceAdmin'] },
  '24userJSONQue': { allow: ['user', 'serviceAdmin'] },
  '25UserArr1': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '26addUserArr1': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '27getFiniApp': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '27GetOpenMissionsRegTr': { allow: ['user', 'serviceAdmin'] },
  '28GetOpenMissionsReg': { allow: ['user', 'serviceAdmin'] },
  '29GetOpenMissionsNonregTr': { allow: ['user', 'serviceAdmin'] },
  '30GetOpenMissionsNonreg': { allow: ['user', 'serviceAdmin'] },
  '31updateTask': { allow: ['serviceAdmin'] },
  '32createTimeGrama': { allow: ['serviceAdmin'] },
  '33CreateTimer': { allow: ['serviceAdmin'] },
  '33CreateManualTimer': { allow: ['serviceAdmin'] },
  '34UpdateTimer': { allow: ['serviceAdmin'] },
  '35updateTimeGrama': { allow: ['serviceAdmin'] },
  '36getMissionTimer': { allow: ['user', 'serviceAdmin'] },
  '37getUserTimers': { allow: ['user', 'serviceAdmin'] }, // self-only on the JWT path — PRE guard in guards.js
  '38getProjectTimers': { allow: ['user', 'serviceAdmin'] },
  '39GetNegotiation': { allow: ['user', 'serviceConsensus'] }, // consensus
  '40CreateNegotiation': { allow: ['user', 'serviceConsensus'] }, // consensus
  '41CreatePosition': { allow: ['user', 'serviceConsensus'] }, // consensus
  '42UpdatePosition': { allow: ['user', 'serviceConsensus'] }, // consensus
  'GetNegotiationByToken': { allow: ['user', 'serviceConsensus'] }, // consensus
  'GetNegotiationBySource': { allow: ['user'] }, // consensus bridge — party to the source only (guards.js)
  '43SetNegotiationResolution': { allow: ['user'] }, // consensus bridge — party to the source only (guards.js)
  'GetNegotiationResolutionBySource': { allow: ['user', 'serviceAdmin'] },
  'ListLocalNegotiations': { allow: ['user', 'serviceConsensus'] }, // consensus
  'ListArguments': { allow: ['user', 'serviceConsensus'] }, // consensus
  'CreateArgument': { allow: ['user', 'serviceConsensus'] }, // consensus
  'UpdateArgument': { allow: ['user', 'serviceConsensus'] }, // consensus
  'ListIssues': { allow: ['user', 'serviceConsensus'] }, // consensus
  'ListClauses': { allow: ['user', 'serviceConsensus'] }, // consensus
  'CreateIssue': { allow: ['user', 'serviceConsensus'] }, // consensus
  'CreateClause': { allow: ['user', 'serviceConsensus'] }, // consensus
  'UpdateClause': { allow: ['user', 'serviceConsensus'] }, // consensus
  // MCP consensus tools: the tool's access rule ($lib/consensus/discussion) decides what leaves.
  'mcpConsensusDiscussion': { allow: ['serviceAdmin'] },
  'mcpConsensusDiscussionByToken': { allow: ['serviceAdmin'] },
  'mcpMyConsensusDiscussions': { allow: ['serviceAdmin'] },
  'ListPlaces': { allow: ['user', 'serviceConsensus'] }, // consensus
  'ConsensusMyPlaces': { allow: ['user'] }, // consensus — own places, uid pinned in guards.js
  '43updateProfilePic': { allow: ['serviceAdmin'] },
  '44updateWelcomeCard': { allow: ['serviceAdmin'] },
  '45deleteMachshir': { allow: ['serviceAdmin'] }, // server-only callers
  '46getUserMachshirs': { allow: ['serviceAdmin'] }, // registerPushDevice dedupe
  '467createMachshir': { allow: ['serviceAdmin'] }, // registerPushDevice — user bound server-side
  '47GetGiftById': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '48GetServiceById': { allow: ['user', 'serviceAdmin'] },
  '49GetProjectById': { allow: ['user', 'serviceAdmin'] },
  // Public, like 49 — the same open missions plus the open resources, for the
  // join page's "what the rikma is looking for" board. Guests reach it through
  // the SSR service token.
  '311projectOpenBoardPublic': { allow: ['user', 'serviceAdmin'] },
  '50GetOpenMashaabimById': { allow: ['user', 'serviceAdmin'] },
  '51GetOpenMissionById': { allow: ['user', 'serviceAdmin'] },
  'getOpenMissionExtractedKey': { allow: ['user', 'serviceAdmin'] },
  '52GetUserById': { allow: ['user', 'serviceAdmin'] },
  '61ApproveAct': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '62MarkActDone': { allow: ['serviceAdmin'] },
  '63SetActStatus': { allow: ['serviceAdmin'] },
  '64getUserProjectList': { allow: ['user', 'serviceAdmin'] },
  '65checkProjectMembership': { allow: ['user', 'serviceAdmin'] },
  '65checkSheirutpendRequester': { allow: ['user', 'serviceAdmin'] },
  '65checkSheirutCustomer': { allow: ['user', 'serviceAdmin'] },
  '66getProjectsCount': { allow: ['serviceAdmin'] }, // server-only callers
  '205getPlatformProject': { allow: ['user', 'serviceAdmin'] },
  '206createPlatformSale': { allow: ['serviceAdmin'] },
  '207createSiteShareContribution': { allow: ['serviceAdmin'] },
  '208updateSiteShareContribution': { allow: ['serviceAdmin'] },
  '209getSiteShareContributionByUserTosplit': { allow: ['user', 'serviceAdmin'] },
  '210getSiteShareContributionsByTosplit': { allow: ['user', 'serviceAdmin'] },
  '211getOpenSiteShareDecisions': { allow: ['user', 'serviceAdmin'] },
  '212getSiteShareIncomeSheirutByTosplit': { allow: ['user', 'serviceAdmin'] },
  '213updateSheirut': { allow: ['serviceAdmin'] },
  '214getSiteShareContributionById': { allow: ['user', 'serviceAdmin'] },
  '215getSiteSharePayables': { allow: ['user', 'serviceAdmin'] },
  '216getSiteShareContributionsByGivingProject': { allow: ['user', 'serviceAdmin'] },
  '217getSiteShareContributionsByReciveProject': { allow: ['user', 'serviceAdmin'] },
  '218getRikmaSplitsArchive': { allow: ['user', 'serviceAdmin'] },
  '67getMembersCount': { allow: ['serviceAdmin'] }, // server-only callers
  '279getChezinNames': { allow: ['serviceAdmin'] }, // server-only callers
  '280createChezin': { allow: ['serviceAdmin'] }, // server-only callers
  // The "continue your signup" mail: its continue route and the cron.
  'chezinsAwaitingNudge': { allow: ['serviceAdmin'] },
  'chezinClaimNudge': { allow: ['serviceAdmin'] },
  'chezinEmailHasAccount': { allow: ['serviceAdmin'] },
  'chezinForContinue': { allow: ['serviceAdmin'] },
  'chezinSetNoMail': { allow: ['serviceAdmin'] },
  '281createTikunolam': { allow: ['serviceAdmin'] }, // server-only callers
  '282createTranslate': { allow: ['serviceAdmin'] }, // server-only callers
  '283getSkillsRolesWorkways': { allow: ['user', 'serviceAdmin'] },
  // Take a whole TosplitInput, `cover` included, which only the server may compute
  // (PLAN_COVER_THEN_SURPLUS §4): the actions run them, no screen does.
  '68updateTosplit': { allow: ['serviceAdmin'] },
  '71createSheirutpend': { allow: ['serviceAdmin'] },
  '69createHaluka': { allow: ['serviceAdmin'] },
  '70updateHaluka': { allow: ['serviceAdmin'] },
  '70.5createTosplit': { allow: ['serviceAdmin'] }, // as 68updateTosplit
  '71updateSaleSplited': { allow: ['serviceAdmin'] },
  '71.5getHaluka': { allow: ['user', 'serviceAdmin'] },
  '71.6confirmHaluka': { allow: ['serviceAdmin'] },
  '72createMesimabetahalich': { allow: ['serviceAdmin'] },
  'getFinnishedMission': { allow: ['user', 'serviceAdmin'] },
  '73archiveOpenMission': { allow: ['serviceAdmin'] },
  '74addUserToProject': { allow: ['serviceAdmin'] },
  '75createWelcomeTop': { allow: ['serviceAdmin'] },
  '76archiveAsk': { allow: ['serviceAdmin'] },
  '77createMonter': { allow: ['serviceAdmin'] },
  '79approveTosplit': { allow: ['serviceAdmin'] },
  '173getTosplitForFinalize': { allow: ['serviceAdmin'] }, // cron-side read only (timegrama finalizer)
  'getTosplitForUpdate': { allow: ['serviceAdmin'] }, // read by the updateTosplitProposal action only
  '72getSheirutpendById': { allow: ['user', 'serviceAdmin'] },
  '80updateSale': { allow: ['serviceAdmin'] },
  '81updateHaluka': { allow: ['serviceAdmin'] },
  '124addVoteToTosplit': { allow: ['serviceAdmin'] },
  '73updateSheirutpend': { allow: ['serviceAdmin'] },
  '142getPendmForVote': { allow: ['user', 'serviceAdmin'] },
  '143archivePendmWithVotes': { allow: ['serviceAdmin'] },
  '144getPmashForVote': { allow: ['user', 'serviceAdmin'] },
  // Invites waiting on a vote (pendingInvites.ts) — the invitee's email never reaches a client.
  '461pendmPendingInvites': { allow: ['serviceAdmin'] },
  '462setPendmPendingInvites': { allow: ['serviceAdmin'] },
  '463pmashPendingInvites': { allow: ['serviceAdmin'] },
  '464setPmashPendingInvites': { allow: ['serviceAdmin'] },
  '145archivePmashWithVotes': { allow: ['serviceAdmin'] },
  '146addVoteToPmash': { allow: ['serviceAdmin'] },
  '147getPendmDiun': { allow: ['user', 'serviceAdmin'] },
  '148getPmashDiun': { allow: ['user', 'serviceAdmin'] },
  '149updatePendmDiun': { allow: ['serviceAdmin'] },
  '150updatePmashDiun': { allow: ['serviceAdmin'] },
  '154updateMissionStatus': { allow: ['serviceAdmin'] },
  '151getMaapForVote': { allow: ['user', 'serviceAdmin'] },
  // The cycles page (C1.2): the same reach as 151 — a member's own JWT, the moach layout checks membership.
  'cycleMaapsForSign': { allow: ['user', 'serviceAdmin'] },
  '152archiveMaapWithVotes': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '153addVoteToMaap': { allow: ['serviceAdmin'] },
  '155getHalukaForReceive': { allow: ['user', 'serviceAdmin'] },
  '156getHalukaChatre': { allow: ['user', 'serviceAdmin'] },
  '157updateHalukaChatre': { allow: ['serviceAdmin'] },
  '158updateUserHervachti': { allow: ['serviceAdmin'] },
  '159getDecisionForVote': { allow: ['user', 'serviceAdmin'] },
  '160archiveDecision': { allow: ['serviceAdmin'] },
  '161getDecisionDisplayInfo': { allow: ['user', 'serviceAdmin'] },
  '85addVoteToPend': { allow: ['serviceAdmin'] },
  '86addVoteToSheirutpend': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '53GetPendingMeetings': { allow: ['user', 'serviceAdmin'] },
  '54ApprovePendMeeting': { allow: ['serviceAdmin'] },
  '55CheckMeetingStatus': { allow: ['user', 'serviceAdmin'] },
  '56SetMeetingSet': { allow: ['serviceAdmin'] },
  '57StartMeeting': { allow: ['serviceAdmin'] },
  '58CreateMeetingForum': { allow: ['serviceAdmin'] },
  '59GetMeetingDetails': { allow: ['user', 'serviceAdmin', 'serviceMeetings'] }, // magik-meetings renders a guest's meeting page through this (x-meetings-secret); qidsAccess.test.ts is the tripwire that keeps the grant to this one read
  '60EndMeeting': { allow: ['serviceAdmin'] }, // meeting qid — magik-meetings surface
  '61RequestMeetingStart': { allow: ['serviceAdmin'] },
  '62SetUserReadyForStart': { allow: ['serviceAdmin'] },
  '63CheckMeetingReadyStatus': { allow: ['user', 'serviceAdmin'] },
  '64ClearPendingStart': { allow: ['serviceAdmin'] },
  '172getMeetingMemberIds': { allow: ['user', 'serviceAdmin'] }, // meeting qid — magik-meetings guest-invite membership check
  '465meetingInviteesByIds': { allow: ['user', 'serviceAdmin'] }, // called by magik-meetings (createNewMeeting.svelte, golden-meeting prefill) — not unreferenced
  '466rikmaMeetingGroups': { allow: ['user', 'serviceAdmin'] }, // GoldenMeetingMenu.svelte
  'updateMeetingAvailability': { allow: ['serviceAdmin'] },
  // leaveMeeting's writes — the action picks which one from who is on the meeting.
  '488archiveMeeting': { allow: ['serviceAdmin'] },
  '489withdrawMeetingInvite': { allow: ['serviceAdmin'] },
  '490leaveMeeting': { allow: ['serviceAdmin'] },
  '491meetingGuests': { allow: ['user', 'serviceAdmin'] }, // magik-meetings host's guest list — names and times only
  '492setMeetingGuests': { allow: ['serviceAdmin'] }, // /api/guest/presence only, after verifying the guest's invite
  '65GetAskById': { allow: ['user', 'serviceAdmin'] },
  '66CreateForumForAsk': { allow: ['serviceAdmin'] },
  '67UpdateAskForum': { allow: ['serviceAdmin'] },
  '80usersPermissionsUserWithAskeds': { allow: ['user', 'serviceAdmin'] },
  '81updateAskeds': { allow: ['serviceAdmin'] },
  '81.5createAsk': { allow: ['serviceAdmin'] },
  '82createTimegramaForAsk': { allow: ['serviceAdmin'] },
  '128getProjectMembersAndRestime': { allow: ['user', 'serviceAdmin'] },
  'getRolesHolders': { allow: ['user', 'serviceAdmin'] },
  'getProjectPeopleAndRoles': { allow: ['user', 'serviceAdmin'] },
  '125createAskm': { allow: ['serviceAdmin'] },
  '126updateSpDeclined': { allow: ['serviceAdmin'] },
  '127createTimegramaForAskm': { allow: ['serviceAdmin'] },
  '129updateUserDeclined': { allow: ['serviceAdmin'] },
  '130updateOpenMissionDeclined': { allow: ['serviceAdmin'] },
  '131archiveOpenMashaabim': { allow: ['serviceAdmin'] },
  '131bArchiveAskm': { allow: ['serviceAdmin'] },
  '132archiveAskmWithVotes': { allow: ['serviceAdmin'] },
  '133addVoteToAskm': { allow: ['serviceAdmin'] },
  '83levMainUserQuery': { allow: ['user', 'serviceAdmin'] },
  // 83 in parts (qidsLevParts.js): the same reads, with the same $idL door.
  '83levPartBase': { allow: ['user', 'serviceAdmin'] },
  '83levPartCandidates': { allow: ['user', 'serviceAdmin'] },
  '83levPartSales': { allow: ['user', 'serviceAdmin'] },
  '83levPartOffers': { allow: ['user', 'serviceAdmin'] },
  '83levPartResources': { allow: ['user', 'serviceAdmin'] },
  '83levPartVotes': { allow: ['user', 'serviceAdmin'] },
  '83levPartMine': { allow: ['user', 'serviceAdmin'] },
  '84levOpenMissionsQuery': { allow: ['user', 'serviceAdmin'] },
  '86addVoteToSheirutpend_v2': { allow: ['serviceAdmin'] },
  '87createSheirut': { allow: ['serviceAdmin'] },
  '88GetMissionTimersForRecalc': { allow: ['user', 'serviceAdmin'] },
  '89getUsersCount': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '90myActsQuery': { allow: ['user', 'serviceAdmin'] },
  '91createPartof': { allow: ['serviceAdmin'] },
  '92updateForumSubject': { allow: ['serviceAdmin'] },
  '93updateOpenMissionPartofs': { allow: ['serviceAdmin'] },
  '94updateOpenMashaabimPartofs': { allow: ['serviceAdmin'] },
  '95updateMesimabetahalichPartofs': { allow: ['serviceAdmin'] },
  '96updateMaapPartofs': { allow: ['serviceAdmin'] },
  '97getOpenMissionPartofs': { allow: ['user', 'serviceAdmin'] },
  '327getOpenMissionHeadcount': { allow: ['user', 'serviceAdmin'] },
  '98getAskForums': { allow: ['user', 'serviceAdmin'] },
  '99updateAskForums': { allow: ['serviceAdmin'] },
  '100getMesimabetahalichForums': { allow: ['user', 'serviceAdmin'] },
  '101updateMesimabetahalichForums': { allow: ['serviceAdmin'] },
  '102projectProcessesQuery': { allow: ['user', 'serviceAdmin'] }, // members only — PRE guard in guards.js
  '102getMesimabetahalichForFinish': { allow: ['user', 'serviceAdmin'] },
  '103createFinnishedMission': { allow: ['serviceAdmin'] },
  '104createFiniapruval': { allow: ['serviceAdmin'] },
  '105updateMesimabetahalichForFinish': { allow: ['serviceAdmin'] },
  '110getMissionForTimerSave': { allow: ['user', 'serviceAdmin'] },
  '111createFiniapruvalForTimer': { allow: ['serviceAdmin'] },
  '112updateMissionMonthlyHours': { allow: ['serviceAdmin'] },
  '113createFinnishedMissionForTimerSave': { allow: ['serviceAdmin'] },
  '114updateFinnishedMissionHours': { allow: ['serviceAdmin'] },
  '115updateMissionTotalHoursSaved': { allow: ['serviceAdmin'] },
  '116monthlyReset': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '118updateFiniapruvalVots': { allow: ['serviceAdmin'] },
  '119createFinnishedMissionFinal': { allow: ['serviceAdmin'] },
  '117getFiniapruvalForClose': { allow: ['user', 'serviceAdmin'] },
  '120addVoteToAsk': { allow: ['serviceAdmin'] },
  '121addVoteToDecision': { allow: ['serviceAdmin'] },
  '122addWeFinnishVote': { allow: ['serviceAdmin'] },
  '123dealsForUser': { allow: ['user', 'serviceAdmin'] },
  '125userPendingForMatanot': { allow: ['user', 'serviceAdmin'] },
  '124sheirutForDeal': { allow: ['user', 'serviceAdmin'] },
  '125createMatanotRecipeMission': { allow: ['serviceAdmin'] },
  '126updateMatanotRecipeMission': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '127deleteMatanotRecipeMission': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '128createMatanotRecipeResource': { allow: ['serviceAdmin'] },
  // PLAN_POOL_PRODUCT — written only by createComplexMatanot, after its membership rule.
  '441setRecipeMissionCostShape': { allow: ['serviceAdmin'] },
  '442setRecipeResourceCostShape': { allow: ['serviceAdmin'] },
  '129updateMatanotRecipeResource': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '130deleteMatanotRecipeResource': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '131createSheirutFulfillment': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '132updateSheirutFulfillment': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '134updateMatanotStatus': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  '135approveMatanot': { allow: ['serviceAdmin'] },
  '136createMatanot': { allow: ['serviceAdmin'] },
  '137createPendmForRecipe': { allow: ['serviceAdmin'] },
  '138createPmashForRecipe': { allow: ['serviceAdmin'] },
  '384getRecipeOpenMission': { allow: ['user', 'serviceAdmin'] },
  '385getRecipeOpenMashaabim': { allow: ['user', 'serviceAdmin'] },
  '139createMesimabetahalich': { allow: ['serviceAdmin'] },
  '140createAct': { allow: ['serviceAdmin'] },
  '141createMaap': { allow: ['serviceAdmin'] },
  'mrFindOpenAcceptanceMaap': { allow: ['user', 'serviceAdmin'] },
  'mrFindOpenSelfAcceptanceMaap': { allow: ['user', 'serviceAdmin'] },
  '105queryRatsonWithProposals': { allow: ['user', 'serviceAdmin'] },
  '106listMyRatsons': { allow: ['user', 'serviceAdmin'] },
  '100updateRatson': { allow: ['serviceAdmin'] },
  '101createRatsonProposal': { allow: ['serviceAdmin'] },
  '102updateRatsonProposal': { allow: ['serviceAdmin'] },
  '107listRatsonsForProject': { allow: ['user', 'serviceAdmin'] },
  '108createRatsonMatchJob': { allow: ['serviceAdmin'] },
  '110listCandidateMatanots': { allow: ['user', 'serviceAdmin'] },
  '109listOpenRatsons': { allow: ['user', 'serviceAdmin'] },
  '111listMyWishInvitations': { allow: ['user', 'serviceAdmin'] },
  '139createWishMatanot': { allow: ['serviceAdmin'] },
  '141listMyWeavesDetailed': { allow: ['user', 'serviceAdmin'] },
  '143assignRecipeMissionMember': { allow: ['serviceAdmin'] },
  '144assignRecipeResourceMember': { allow: ['serviceAdmin'] },
  '166crWishWeave': { allow: ['serviceAdmin'] },
  '167hostWishMatanot': { allow: ['serviceAdmin'] },
  '168wishRecipeForMaterialize': { allow: ['user', 'serviceAdmin'] },
  'baciFormData': { allow: ['user', 'serviceAdmin'] },
  'crVallue': { allow: ['serviceAdmin'] },
  'crWeaveFull': { allow: ['serviceAdmin'] },
  '169crWishOpenMission': { allow: ['serviceAdmin'] },
  '170crWishOpenMashaabim': { allow: ['serviceAdmin'] },
  '172resolveSkillsByName': { allow: ['user', 'serviceAdmin'] },
  '112commitWishWillingness': { allow: ['serviceAdmin'] },
  '162getMissionForEdit': { allow: ['user', 'serviceAdmin'] },
  '163createPendm': { allow: ['serviceAdmin'] },
  '164createOpenMission': { allow: ['serviceAdmin'] },
  '165createTimegramaForPendm': { allow: ['serviceAdmin'] },
  '166createWorkWay': { allow: ['serviceAdmin'] },
  '167getUserHervachti': { allow: ['user', 'serviceAdmin'] },
  'negoCreateNegopendmission': { allow: ['serviceAdmin'] },
  'negoUpdatePendm': { allow: ['serviceAdmin'] },
  'negoUpdateOpenMission': { allow: ['serviceAdmin'] },
  'negoUpdateAskVots': { allow: ['serviceAdmin'] },
  'negoCreateNegoMash': { allow: ['serviceAdmin'] },
  'negoUpdatePmash': { allow: ['serviceAdmin'] },
  'negoCreateNegoMashRound': { allow: ['serviceAdmin'] },
  'getAskmNegoRounds': { allow: ['user', 'serviceAdmin'] },
  'getResourceAskTerms': { allow: ['user', 'serviceAdmin'] },
  'applyRoundToOpenMashaabim': { allow: ['serviceAdmin'] },
  'negoCreateNegopendmissionRound': { allow: ['serviceAdmin'] },
  'getAskNegoRounds': { allow: ['user', 'serviceAdmin'] },
  'applyRoundToOpenMission': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  'getAskmForFinalize': { allow: ['user', 'serviceAdmin'] },
  'archiveAskmSimple': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  'getActiveTimegramaForAsk': { allow: ['user', 'serviceAdmin'] },
  'markAskLapsed': { allow: ['serviceAdmin'] },
  'lapsedAskForRevival': { allow: ['user', 'serviceAdmin'] },
  'reviveLapsedAsk': { allow: ['serviceAdmin'] },
  'projectLapsedAsks': { allow: ['user', 'serviceAdmin'] },
  'standingAskByUserAndMission': { allow: ['serviceAdmin'] },
  // withdrawCandidacy only: the action checks the candidate from the row itself.
  'askForWithdrawal': { allow: ['serviceAdmin'] },
  'askmForWithdrawal': { allow: ['serviceAdmin'] },
  'withdrawAsk': { allow: ['serviceAdmin'] },
  'withdrawAskm': { allow: ['serviceAdmin'] },
  'getActiveTimegramaForAskm': { allow: ['user', 'serviceAdmin'] },
  'getAskProjectRestime': { allow: ['user', 'serviceAdmin'] },
  'getAskmProjectRestime': { allow: ['user', 'serviceAdmin'] },
  // Recurring resources: every write here takes any id, so none is open to a member through /api/send.
  // The actions check whose row it is and write with StrapiClient, which does not pass through this list.
  'mrCreateMashabetahalich': { allow: ['serviceAdmin'] },
  'mrUpdateMashabetahalich': { allow: ['serviceAdmin'] },
  'mrGetMashabetahalich': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  'mrGetRecurringForMonthi': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  // Past months of a recurring mission: the writes book equity, so only the
  // actions reach them (StrapiClient.execute does not pass through /api/send).
  'setOpenMissionBackfill': { allow: ['serviceAdmin'] },
  'settleMissionBackfill': { allow: ['serviceAdmin'] },
  'getOpenMissionBackfill': { allow: ['user', 'serviceAdmin'] }, // the vote card shows the table to the rikma
  'mrCreateCycleMaap': { allow: ['serviceAdmin'] }, // past cycles of a recurring resource (settleBackfill)
  'mrGetRikmashForDelivery': { allow: ['user', 'serviceAdmin'] },
  'mrCreateRikmash': { allow: ['serviceAdmin'] },
  'mrUpdateRikmash': { allow: ['serviceAdmin'] },
  'mrLinkRikmashToMashabetahalich': { allow: ['serviceAdmin'] },
  'mrGetPmashRecurringTerms': { allow: ['user', 'serviceAdmin'] },
  'mrGetOpenMashaabimRecurringTerms': { allow: ['user', 'serviceAdmin'] },
  'mrUpdateCycleMaap': { allow: ['serviceAdmin'] },
  'mrCreateCycleTimegrama': { allow: ['serviceAdmin'] },
  'mrLinkMaapTimegrama': { allow: ['serviceAdmin'] },
  'mrCreateNego': { allow: ['serviceAdmin'] },
  'mrGetMashabForum': { allow: ['serviceAdmin'] }, // unreferenced in codebase (2026-07-18) — tightened to serviceAdmin-only
  'mrCreateForumMashab': { allow: ['serviceAdmin'] },
  'mrGetProjectRestime': { allow: ['user', 'serviceAdmin'] },
  'mrSetTimegramaDone': { allow: ['serviceAdmin'] },
  'mrResetTimegrama': { allow: ['serviceAdmin'] },
  'getProjectBaseInfo': { allow: ['user', 'serviceAdmin'] },
  'getProjectBaseInfoWithAuth': { allow: ['user', 'serviceAdmin'] },
  'chainExtraData': { allow: ['user', 'serviceAdmin'] },
  'chainDetailProjectData': { allow: ['user', 'serviceAdmin'] }, // members only — PRE guard in guards.js
  'processLifecycleData': { allow: ['user', 'serviceAdmin'] }, // members only — PRE guard in guards.js
  'getProjectMissions': { allow: ['user', 'serviceAdmin'] }, // members only — PRE guard in guards.js
  'projectMissionTimerSegments': { allow: ['user', 'serviceAdmin'] },
  'missionTimerSessions': { allow: ['user', 'serviceAdmin'] }, // the per-session timer log on a mission's page
  'getMissionTemplates': { allow: ['user', 'serviceAdmin'] },
  'getProjectFinancials': { allow: ['user', 'serviceAdmin'] }, // members only — PRE guard in guards.js
  'getProjectValueSummary': { allow: ['user', 'serviceAdmin'] }, // mission-equity preview, aggregates only — open to non-members on purpose (lev suggestion cards); serviceAdmin path serves the public availableMission page
  'getMemberValueTotal': { allow: ['user', 'serviceAdmin'] }, // "my share" numerator for the stipend dilution line; members only — PRE guard in guards.js
  'getProjectVotes': { allow: ['user', 'serviceAdmin'] },
  'getOpenVoteCounts': { allow: ['user', 'serviceAdmin'] },
  'getOpenWishCounts': { allow: ['user', 'serviceAdmin'] },
  'getPendmForVote': { allow: ['user', 'serviceAdmin'] },
  'getPmashForVote': { allow: ['user', 'serviceAdmin'] },
  'getAskForVote': { allow: ['user', 'serviceAdmin'] },
  'getAskmForVote': { allow: ['user', 'serviceAdmin'] },
  'getTosplitForVote': { allow: ['user', 'serviceAdmin'] },
  'getFiniapruvalForVote': { allow: ['user', 'serviceAdmin'] },
  'getMissionInProgress': { allow: ['user', 'serviceAdmin'] },
  'getVote': { allow: ['user', 'serviceAdmin'] },
  'getAct': { allow: ['user', 'serviceAdmin'] },
  'getAllVallues': { allow: ['user', 'serviceAdmin'] },
  'updateProjectDetails': { allow: ['serviceAdmin'] },
  // Code rikma — GitHub connection (PLAN_CODE_RIKMA S2). Service only: these
  // write GitHub-verified facts (identity, installation repos); a client that
  // could run them could claim another member's GitHub account.
  'githubUserByGithubId': { allow: ['serviceAdmin'] },
  'githubLinkUser': { allow: ['serviceAdmin'] },
  'githubProjectMembers': { allow: ['serviceAdmin'] },
  'githubRepoByRepoId': { allow: ['serviceAdmin'] },
  'githubUsersByGithubIds': { allow: ['serviceAdmin'] },
  'githubReposByRepoIds': { allow: ['serviceAdmin'] },
  'githubReposByInstallation': { allow: ['serviceAdmin'] },
  'githubProjectRepoById': { allow: ['serviceAdmin'] },
  'githubProjectRepos': { allow: ['serviceAdmin'] },
  'githubCreateProjectRepo': { allow: ['serviceAdmin'] },
  'githubUpdateProjectRepo': { allow: ['serviceAdmin'] },
  'githubContributorsByGithubIds': { allow: ['serviceAdmin'] },
  'githubUserById': { allow: ['serviceAdmin'] },
  'githubClaimMissions': { allow: ['serviceAdmin'] },
  'githubProjectLinkedTimers': { allow: ['serviceAdmin'] },
  'githubCreateClaimTimer': { allow: ['serviceAdmin'] },
  'badgeProject': { allow: ['serviceAdmin'] },
  'createProjectDecision': { allow: ['serviceAdmin'] },
  // Rikma address & look (PLAN_RIKMA_SUBDOMAINS). The address and the look are
  // what the public page shows anyway, so reading them is open; everything that
  // writes, or that sees another rikma's open proposals, runs only server-side
  // (proposeRikmaIdentity / $lib/server/rikmaIdentity).
  'rikmaIdentityByProject': { allow: ['user', 'serviceAdmin'] },
  'rikmaProjectBySlug': { allow: ['user', 'serviceAdmin'] },
  'rikmaProjectByFormerSlug': { allow: ['user', 'serviceAdmin'] },
  'rikmaOpenAddressProposals': { allow: ['serviceAdmin'] }, // server-only: availability check
  'rikmaOpenIdentityDecisions': { allow: ['serviceAdmin'] }, // server-only: the look editor's loader, after the moach membership check
  'rikmaIdentityDecision': { allow: ['serviceAdmin'] }, // server-only: apply + look preview (member-checked)
  'rikmaHiddenProductIds': { allow: ['serviceAdmin'] }, // server-only: the public rikma page drops these for non-members
  'rikmaUpdateIdentity': { allow: ['serviceAdmin'] }, // server-only: applyRikmaIdentity re-validates the slug and the look
  'rikmaCreateIdentityDecision': { allow: ['serviceAdmin'] }, // server-only: proposeRikmaIdentity
  'rikmaUploadFile': { allow: ['serviceAdmin'] }, // server-only: resolveLookImages re-reads url + mime by id
  '103getForumThreadById': { allow: ['user', 'serviceAdmin'] },
  '105getForumSummaryById': { allow: ['user', 'serviceAdmin'] },
  '104getUserForumSources': { allow: ['user', 'serviceAdmin'] },
  '104getUserProjectForumSources': { allow: ['user', 'serviceAdmin'] },
  'getMashaabims': { allow: ['user', 'serviceAdmin'] },
  'getUserSpByMashaabim': { allow: ['user', 'serviceAdmin'] },
  'getUserSpsAvailable': { allow: ['user', 'serviceAdmin'] },

  // ─── Manually classified (added after the script's last run — see
  //     docs/done/PLAN_API_PERMISSIONS.md §2 "נשאר לביקורת ידנית") ──────────

  // hub/+page.server.ts: svc = !uid — same public/registered split as the
  // qids below; aggregate counts only, nothing per-user or sensitive.
  '279demandCounts': { allow: ['user', 'serviceAdmin'] },
  '280maagadDemandCounts': { allow: ['user', 'serviceAdmin'] },

  // (regandnon)/project + (regandnon)/gift index pages: public discovery
  // directories, same svc = !uid split as the map qids; the loads reduce
  // relation slices to aggregate counts before returning data.
  '281discoverProjects': { allow: ['user', 'serviceAdmin'] },
  '282discoverProducts': { allow: ['user', 'serviceAdmin'] },
  '283discoverMissions': { allow: ['user', 'serviceAdmin'] },
  '284discoverResources': { allow: ['user', 'serviceAdmin'] },

  // Discovery-visibility write: server-only caller (the setMatanotDiscovery
  // action via StrapiClient, which checks rikma membership / personal-product
  // ownership first). A client must never flip another seller's flag.
  '285setMatanotDiscovery': { allow: ['serviceAdmin'] },
  '386counterFiniapruval': { allow: ['serviceAdmin'] }, // server-only: counterFiniapruval checks membership + turn
  '387counterRatsonProposal': { allow: ['serviceAdmin'] }, // server-only: counterRatsonProposal checks party + turn
  '388getRatsonRestime': { allow: ['user', 'serviceAdmin'] }, // the wish's pace — read by whoever sees its proposals
  '389setRatsonRestime': { allow: ['serviceAdmin'] }, // server-only: setWishRestime checks the owner
  'wishGuestView': { allow: ['serviceAdmin'] }, // server-only: a guest's read of the page and its card, and the owner's own page
  'setRatsonGuestView': { allow: ['serviceAdmin'] }, // server-only: setWishGuestView checks the owner
  'guestOpenWishes': { allow: ['serviceAdmin'] }, // the public map and the sitemap; ids only
  '390createTimegramaForRatsonProposal': { allow: ['serviceAdmin'] }, // server-only: the actions that sign a version arm the clock
  '391ratsonOfProposal': { allow: ['serviceAdmin'] }, // the silence cron
  '392getOpenMissionArchived': { allow: ['serviceAdmin'] }, // the silence cron
  '393hideRatsonProposal': { allow: ['serviceAdmin'] }, // server-only: hideRatsonProposal checks the owner and that nothing is being negotiated
  '394hiddenWishProposals': { allow: ['user', 'serviceAdmin'] }, // $idL is the signed-in user — only her own hidden rows
  '395sheirutPaymentContext': { allow: ['serviceAdmin'] }, // server-only: confirmSheirutHaluka, once both sides confirmed
  '396createSheirutPaymentSale': { allow: ['serviceAdmin'] }, // server-only: writes the rikma's income — never from a browser
  // QA C-19 — a customer's deal and its open parts (410–418)
  '410openMissionDeal': { allow: ['serviceAdmin'] }, // server-only: who co-signs an offer (negoGate.clientIds)
  '411openMashaabimDeal': { allow: ['serviceAdmin'] },
  '412askOfferDeal': { allow: ['serviceAdmin'] },
  '413askmOfferDeal': { allow: ['serviceAdmin'] },
  '414fillRecipeMission': { allow: ['serviceAdmin'] }, // server-only: a taken gap joins the deal — never from a browser
  '415fillRecipeResource': { allow: ['serviceAdmin'] },
  '416wishPublishedNeeds': { allow: ['serviceAdmin'] }, // server-only: materializeWish moves orphaned needs into the rikma
  '417dealOpenOffers': { allow: ['user', 'serviceAdmin'] }, // read: the deal page checks the role, like 124
  '418dealPartsReceived': { allow: ['user', 'serviceAdmin'] }, // read: the deal page checks the role, like 124
  '420dealProgressUpdates': { allow: ['serviceAdmin'] }, // server-only: the deal page reads it after checking the viewer is a party (C-21)
  '421myWishNotices': { allow: ['user', 'serviceAdmin'] }, // $idL is the signed-in user — only proposals she is a side of
  '422wishRestimes': { allow: ['user', 'serviceAdmin'] }, // the wishes' pace — read by whoever sees their proposals, like 388
  '423myNoticePrefs': { allow: ['user', 'serviceAdmin'] }, // $idL is the signed-in user — only her own rows
  '424createNoticeDismissal': { allow: ['serviceAdmin'] }, // server-only: dismissNotice writes it for context.userId
  '425deleteNoticeDismissal': { allow: ['serviceAdmin'] }, // server-only: restoreNotice deletes only rows it read as the caller's
  '426createNoticePref': { allow: ['serviceAdmin'] }, // server-only: saveNoticePrefs
  '427updateNoticePref': { allow: ['serviceAdmin'] }, // server-only: saveNoticePrefs, on the caller's own row
  '428dealChainFromSheirut': { allow: ['serviceAdmin'] }, // server-only: a deal's stages, read after the page checked the viewer is a party (PLAN_DIRECT_OFFER P1)
  '429dealChainFromSheirutpend': { allow: ['serviceAdmin'] },
  '430dealChainFromRatson': { allow: ['serviceAdmin'] },
  '431updateWishTerms': { allow: ['serviceAdmin'] }, // server-only: updateWishTerms, after checking the caller owns the wish
  // Direct offers (PLAN_DIRECT_OFFER P3–P4): every one server-only. The actions check
  // authorship / the claim; /offer/[key] checks the link's signature before it reads.
  '432createDirectOffer': { allow: ['serviceAdmin'] },
  '433directOfferById': { allow: ['serviceAdmin'] },
  '434updateDirectOffer': { allow: ['serviceAdmin'] },
  '435myDirectOffers': { allow: ['serviceAdmin'] },
  '436accountEmail': { allow: ['serviceAdmin'] }, // an email, never to a browser
  // A deal's payment as the rikma's split carries it ($lib/server/deal/splitCarriage).
  '437dealSplitCarriage': { allow: ['user', 'serviceAdmin'] }, // read: the deal page checks the role, like 124
  '438reduceDealPaymentSale': { allow: ['serviceAdmin'] }, // server-only: carving a part a provider already holds — never from a browser
  '439tosplitDeals': { allow: ['serviceAdmin'] }, // server-only: confirmHaluka, which deals a split carries
  '397sheirutDealDue': { allow: ['user', 'serviceAdmin'] }, // read: what a wish deal's customer owes (C-14); the deal page checks the role, like 124
  '398missionDeals': { allow: ['serviceAdmin'] }, // server-only: which deal a mission is a part of (archive vote + silence clock)
  '399updateDealLineTerms': { allow: ['serviceAdmin'] }, // server-only: a part's ceiling follows terms the customer signed — never from a browser
  '400dealEdits': { allow: ['user', 'serviceAdmin'] }, // read: open requests for more hours on a deal; the deal page checks the role, like 124
  '468missionOpenFiniapruvals': { allow: ['serviceAdmin'] }, // server-only: approvals held above a deal part's ceiling, released when it is raised
  '469ratsonPricingTrack': { allow: ['user', 'serviceAdmin'] }, // the tracks of a wish and its proposals (as 105, which it narrows)
  '470setRatsonPricingTrack': { allow: ['serviceAdmin'] }, // server-only: createRatson / updateRatsonDraft, owner checked there
  '471setProposalPricingTrack': { allow: ['serviceAdmin'] }, // server-only: counterRatsonProposal checks party + turn
  '472sheirutPricingTracks': { allow: ['serviceAdmin'] }, // server-only: who co-signs a deal change ($lib/server/sheirut/dealTrack)
  // P6 receipt of a fixed-price deal — server-only: deliverDeal / answerDealReceipt check party.
  '473dealReceipt': { allow: ['serviceAdmin'] },
  '474createDealReceipt': { allow: ['serviceAdmin'] },
  '475updateDealReceipt': { allow: ['serviceAdmin'] },
  '476dealReceiptClock': { allow: ['serviceAdmin'] },
  '477dealReceiptDecision': { allow: ['serviceAdmin'] },
  // §3.4 "work at your place" — server-only: markDealLineAtCustomer checks she is the customer.
  '478recipeLinesAtCustomer': { allow: ['serviceAdmin'] },
  '479setRecipeMissionAtCustomer': { allow: ['serviceAdmin'] },
  '480setRecipeResourceAtCustomer': { allow: ['serviceAdmin'] },

  // matching/engine.ts: always run through StrapiClient with the admin
  // token, never with a user JWT — writes suggestion data for *other* users.
  '213recentSuggestionEmailCounts': { allow: ['serviceAdmin'] },

  // Self-nomination action configs (nominateSelfMission/Resource.ts,
  // dismissSelfNomination.ts) — executed via strapi.execute(..., context.jwt),
  // i.e. with the calling user's own token, same trust boundary as a direct
  // /api/send call from that user.
  '214createSelfNomOpenMission': { allow: ['serviceAdmin'] },
  '215createSelfNomOpenMashaabim': { allow: ['serviceAdmin'] },
  '216getSelfNomMissionContext': { allow: ['user', 'serviceAdmin'] },
  '217getSelfNomMashaabimContext': { allow: ['user', 'serviceAdmin'] },
  '218createSelfNomSp': { allow: ['serviceAdmin'] },

  // project/[id]/support/+page.server.js: public rikma homepage, deliberately
  // readable without a login (isSer = tok === false); the handler strips raw
  // money rows before they reach the client, so exposure to serviceAdmin here
  // is safe.
  '213publicSupportPage': { allow: ['user', 'serviceAdmin'] },

  // availableMission/[id] & availiableResorce/[id] +page.server.js: same
  // public/registered split (isSer = tok === false).
  'getOpenMissionMaagad': { allow: ['user', 'serviceAdmin'] },
  'getOpenMashaabimMaagad': { allow: ['user', 'serviceAdmin'] },

  // api/v1/sales/+server.ts (External Sales API): looked up with ADMIN_TOKEN
  // directly via strapiClient.execute, bypassing /api/send entirely — never
  // reachable with a user JWT or a plain apiKey principal.
  'salesApiProductInfo': { allow: ['serviceAdmin'] },
  'saleByExternalId': { allow: ['serviceAdmin'] },

  // Leads (PLAN_LEADS L1): contact details — run only inside the lead actions
  // with the ADMIN token, after their projectMember rule. Never widen these.
  'leadById': { allow: ['serviceAdmin'] },
  'leadByExternalId': { allow: ['serviceAdmin'] },
  'rikmaApiLeadsSchema': { allow: ['serviceAdmin'] },
  'leadOrderLinks': { allow: ['serviceAdmin'] },
  'leadMoneyOrders': { allow: ['serviceAdmin'] },
  'leadMoneySales': { allow: ['serviceAdmin'] },
  'leadsByContact': { allow: ['serviceAdmin'] },
  'leadCreate': { allow: ['serviceAdmin'] },
  'leadUpdate': { allow: ['serviceAdmin'] },
  'leadActivityCreate': { allow: ['serviceAdmin'] },
  'leadProjectSettings': { allow: ['serviceAdmin'] },
  'moachPipelineLeads': { allow: ['serviceAdmin'] },
  'moachPipelineProposals': { allow: ['serviceAdmin'] },
  'moachLeadPage': { allow: ['serviceAdmin'] },
  'leadOfForum': { allow: ['serviceAdmin'] },
  'leadForumOf': { allow: ['serviceAdmin'] },
  'leadForumsOfCustomer': { allow: ['serviceAdmin'] },
  // PLAN_OFFSITE_CLIENT P1 — run inside startOffsiteDeal (after projectMember) and
  // the deal page (after fetchSingleDeal said the viewer is a member).
  'offsiteDealProduct': { allow: ['serviceAdmin'] },
  'offsiteDealLead': { allow: ['serviceAdmin'] },
  'offsiteDealSide': { allow: ['serviceAdmin'] },
  'offsiteDealFulfillment': { allow: ['serviceAdmin'] },
  'offsiteDealOwnMissions': { allow: ['serviceAdmin'] },
  'leadsByCustomer': { allow: ['serviceAdmin'] },
  'leadAskProduct': { allow: ['serviceAdmin'] },
  'moachCustomerLeads': { allow: ['serviceAdmin'] },
  'leadMergeSide': { allow: ['serviceAdmin'] },
  'leadContactsForExport': { allow: ['serviceAdmin'] },

  // api/v1/tasks/+server.ts + the webhook dispatcher (External Tasks API):
  // same story — executed with the ADMIN_TOKEN through strapiClient, never
  // reachable with a user JWT or a plain apiKey principal.
  'tasksApiActByExternalId': { allow: ['serviceAdmin'] },
  'tasksApiProjectRefs': { allow: ['serviceAdmin'] },
  'tasksApiActStatus': { allow: ['serviceAdmin'] },
  'tasksApiWebhookTargets': { allow: ['serviceAdmin'] },

  // Public read API — a rikma's catalog (PLAN_HEADLESS_PRODUCTS_API, Phase 0/1):
  // executed with the ADMIN_TOKEN through strapiClient by
  // src/lib/server/apiPublic/*, never through /api/send. The endpoint does its
  // own key verification + scope check (products:read), so an apiKey principal
  // must NOT be able to reach these rows directly — `rikmaApiProducts` takes a
  // raw filter, which is exactly what a scoped key is supposed to be saved from.
  'rikmaApiProducts': { allow: ['serviceAdmin'] },
  'rikmaApiProduct': { allow: ['serviceAdmin'] },
  'rikmaApiCategories': { allow: ['serviceAdmin'] },
  'rikmaApiRef': { allow: ['serviceAdmin'] },
  'rikmaApiProject': { allow: ['serviceAdmin'] },
  'rikmaApiUserName': { allow: ['serviceAdmin'] },
  // The shop layer (PLAN_SHOP_CUSTOMER_EXPERIENCE §6.8) — same reasoning as the
  // read API above: reached only with the admin token by `apiPublic/*`, never
  // through /api/send, so nobody's session may call them directly.
  'rikmaApiShopSchema': { allow: ['serviceAdmin'] },
  'rikmaApiShopAttrs': { allow: ['serviceAdmin'] },
  'rikmaApiShopVariants': { allow: ['serviceAdmin'] },
  'rikmaApiShopAxes': { allow: ['serviceAdmin'] },
  'rikmaApiOptions': { allow: ['serviceAdmin'] },
  // Paid orders (S3): the `createPaidOrder` action and `/orders` with the
  // admin token. An order carries the buyer's phone and address — it is never
  // reachable with a user JWT through /api/send.
  'ordersApiProject': { allow: ['serviceAdmin'] },
  'ordersApiProducts': { allow: ['serviceAdmin'] },
  'ordersApiVariants': { allow: ['serviceAdmin'] },
  'rikmaApiOrdersSchema': { allow: ['serviceAdmin'] },
  'rikmaApiOrdersCustomerRefSchema': { allow: ['serviceAdmin'] },
  'rikmaApiOrdersList': { allow: ['serviceAdmin'] },
  'rikmaApiSalesCustomerRefSchema': { allow: ['serviceAdmin'] },
  'rikmaApiSalesList': { allow: ['serviceAdmin'] },
  'saleCustomerRefById': { allow: ['serviceAdmin'] },
  'saleSetCustomerRef': { allow: ['serviceAdmin'] },
  'moachShopSalesCustomerRef': { allow: ['serviceAdmin'] },
  'rikmaApiOrderByRef': { allow: ['serviceAdmin'] },
  'orderMailByRef': { allow: ['serviceAdmin'] },
  'rikmaApiOrderCreate': { allow: ['serviceAdmin'] },
  'rikmaApiOrderLineCreate': { allow: ['serviceAdmin'] },
  'rikmaApiOrderUpdate': { allow: ['serviceAdmin'] },
  'ordersLapsedArranged': { allow: ['serviceAdmin'] },
  'saleRefundReset': { allow: ['serviceAdmin'] },
  // Run by `createSale` itself (strapiClient, not /api/send) — so no session
  // ever needs them here, whoever reported the sale.
  'saleProductHasVariants': { allow: ['serviceAdmin'] },
  'saleVariantInfo': { allow: ['serviceAdmin'] },
  'rikmaApiVariantQuant': { allow: ['serviceAdmin'] },
  'saleLinkShop': { allow: ['serviceAdmin'] },
  // The `unlimited` stock flag ($lib/server/shop/stockFlags.ts) — run by the
  // stock-moving actions and the moach stock screen, never through /api/send.
  'stockFlagsSchema': { allow: ['serviceAdmin'] },
  'stockFlagsVariants': { allow: ['serviceAdmin'] },
  'stockFlagsMatanots': { allow: ['serviceAdmin'] },
  'stockWriteVariant': { allow: ['serviceAdmin'] },
  'stockWriteMatanot': { allow: ['serviceAdmin'] },
  'moachShopStockFlags': { allow: ['serviceAdmin'] },
  // Managing the shop from the moach (S5): read by the sales/* loaders after the
  // moach layout's membership check. Orders carry the buyer's phone and address.
  'moachShopOrders': { allow: ['serviceAdmin'] },
  'moachShopProducts': { allow: ['serviceAdmin'] },
  'moachManageFacts': { allow: ['serviceAdmin'] },
  'moachShopLowStock': { allow: ['serviceAdmin'] },
  'moachShopSales': { allow: ['serviceAdmin'] },
  // The seller's product editor (S4, qidsShopEditor.js): the editor's loader and
  // the saveProductVariants / saveProductOptions actions only.
  'shopEditorProduct': { allow: ['serviceAdmin'] },
  'shopEditorProductExtras': { allow: ['serviceAdmin'] },
  'productLiveDeals': { allow: ['serviceAdmin'] },
  'dealRecipeEdits': { allow: ['user', 'serviceAdmin'] }, // read: like 400dealEdits; the deal page checks the role
  'shopEditorRikmaOptions': { allow: ['serviceAdmin'] },
  'shopEditorRikmaSkus': { allow: ['serviceAdmin'] },
  'shopOptionCreate': { allow: ['serviceAdmin'] },
  'shopOptionUpdate': { allow: ['serviceAdmin'] },
  'shopVariantCreate': { allow: ['serviceAdmin'] },
  'shopVariantUpdate': { allow: ['serviceAdmin'] },
  'shopProductUpdate': { allow: ['serviceAdmin'] },
  'shopProductLowStock': { allow: ['serviceAdmin'] },
  // The MCP storefront tools (shopCatalogTools.ts) and the /upload/<token> page:
  // the rikma's categories and the pictures an upload session stored.
  'shopRikmaCategories': { allow: ['serviceAdmin'] },
  'mediaUploadsByCaption': { allow: ['serviceAdmin'] },
  'mediaUploadsByIds': { allow: ['serviceAdmin'] },
  // Order automation (PLAN_SHOP_OPERATIONS A1, qidsFulfillment.js): the fulfillment
  // actions and the engine only — a rule switched on through /api/send would land
  // work on someone who never agreed to it.
  // Lev Growth Agent (PLAN_GROWTH_AGENT §10.1, qidsGrowth.js): a prospect holds a
  // business's phone and email — only the growth actions, after the operator check.
  // Opportunities a member's own agent brought in (PLAN_DISCOVERY_NETWORK §3.2,
  // qidsOpportunities.js): private to whoever imported them — only the server,
  // which passes the verified caller as $uid (src/lib/server/opportunities/).
  'opportunitiesSchema': { allow: ['serviceAdmin'] },
  'opportunityByKeys': { allow: ['serviceAdmin'] },
  'opportunityCountSince': { allow: ['serviceAdmin'] },
  'opportunityCreate': { allow: ['serviceAdmin'] },
  'myOpportunities': { allow: ['serviceAdmin'] },
  'discoveryPrefFor': { allow: ['serviceAdmin'] },
  'opportunityOwner': { allow: ['serviceAdmin'] },
  'opportunityUpdate': { allow: ['serviceAdmin'] },
  'discoveryPrefCreate': { allow: ['serviceAdmin'] },
  'discoveryPrefUpdate': { allow: ['serviceAdmin'] },
  'opportunityFitProfile': { allow: ['serviceAdmin'] },
  'opportunityRatedSince': { allow: ['serviceAdmin'] },
  // Active discovery between members (PLAN_DISCOVERY_NETWORK stage 4, qidsDiscovery.js):
  // only the server, with the verified caller. Recipient emails never leave it.
  'outreachSchema': { allow: ['serviceAdmin'] },
  'discoveryCandidates': { allow: ['serviceAdmin'] },
  'discoveryRecipient': { allow: ['serviceAdmin'] },
  'outreachSentSince': { allow: ['serviceAdmin'] },
  'outreachToCount': { allow: ['serviceAdmin'] },
  'outreachCreate': { allow: ['serviceAdmin'] },
  'outreachUpdate': { allow: ['serviceAdmin'] },
  'outreachOwner': { allow: ['serviceAdmin'] },
  'outreachIncoming': { allow: ['serviceAdmin'] },
  'outreachQueued': { allow: ['serviceAdmin'] },
  'discoveryInviteTargets': { allow: ['serviceAdmin'] },
  'discoveryPerson': { allow: ['serviceAdmin'] },
  'growthProspectsSchema': { allow: ['serviceAdmin'] },
  'growthProspects': { allow: ['serviceAdmin'] },
  'growthProspectByUid': { allow: ['serviceAdmin'] },
  'growthProspectKeys': { allow: ['serviceAdmin'] },
  'growthRikmaProspects': { allow: ['serviceAdmin'] },
  'growthRikmaProspectKeys': { allow: ['serviceAdmin'] },
  'growthProspectCreate': { allow: ['serviceAdmin'] },
  'growthProspectUpdate': { allow: ['serviceAdmin'] },
  // Open wishes reduced to counts for the growth operators (server/growth/demand.ts).
  'growthDemandWishes': { allow: ['serviceAdmin'] },
  // Totals for a joined business's rikma — the active-provider signal (server/growth/activeProviders.ts).
  'growthRikmaActivity': { allow: ['serviceAdmin'] },
  // Shipping (PLAN_SHOP_SHIPPING, qidsShipping.js): run by the shipping actions,
  // the quote endpoint and the orders API after their own checks. An order's
  // shipping record sits beside the buyer's address — never a session's to read.
  'rikmaApiShippingSchema': { allow: ['serviceAdmin'] },
  'shippingConfigGet': { allow: ['serviceAdmin'] },
  'shippingConfigSet': { allow: ['serviceAdmin'] },
  'shippingVariantWeights': { allow: ['serviceAdmin'] },
  'shippingProducts': { allow: ['serviceAdmin'] },
  'rikmaApiOrderSetShipping': { allow: ['serviceAdmin'] },
  'moachShopOrdersShipping': { allow: ['serviceAdmin'] },
  'moachShopOrdersCustomerRef': { allow: ['serviceAdmin'] },
  'orderShippingById': { allow: ['serviceAdmin'] },
  'fulfillmentSteps': { allow: ['serviceAdmin'] },
  'fulfillmentStep': { allow: ['serviceAdmin'] },
  'fulfillmentStepCreate': { allow: ['serviceAdmin'] },
  'fulfillmentStepUpdate': { allow: ['serviceAdmin'] },
  'fulfillmentMissions': { allow: ['serviceAdmin'] },
  // PLAN_AGENT_WORK AW2 (qidsPlaybooks.js): the playbook action, its maturation and the MCP tools only.
  'playbooksOfProject': { allow: ['serviceAdmin'] },
  'playbookOpenDecisions': { allow: ['serviceAdmin'] },
  'playbookDecision': { allow: ['serviceAdmin'] },
  'playbookCreate': { allow: ['serviceAdmin'] },
  'playbookUpdate': { allow: ['serviceAdmin'] },
  'playbookDecisionCreate': { allow: ['serviceAdmin'] },
  'playbookDecisionArchive': { allow: ['serviceAdmin'] },
  // PLAN_AGENT_WORK AW1 (qidsAgentTasks.js): the MCP task tools and claimTask/reportTask only.
  'agentTasksFor': { allow: ['serviceAdmin'] },
  'agentTaskById': { allow: ['serviceAdmin'] },
  'agentRecentDoneTasks': { allow: ['serviceAdmin'] },
  'agentActForumCreate': { allow: ['serviceAdmin'] },
  'agentActForumMessages': { allow: ['serviceAdmin'] },
  // whereAmIWorkingTool: narrowed to the key owner's rikmas inside the query.
  'agentRikmasForRepo': { allow: ['serviceAdmin'] },
  // AW3 — the act's work log. agentAct* only inside reportTask/returnTask and the
  // MCP task tools; actHandoffs is the act page's read, same reach as getAct.
  'agentActHandoffs': { allow: ['serviceAdmin'] },
  'agentActHandoffsSet': { allow: ['serviceAdmin'] },
  'agentRelatedActs': { allow: ['serviceAdmin'] },
  'actHandoffs': { allow: ['user', 'serviceAdmin'] },
  // AW6 — the context tab's metrics, server-side after the layout's membership check.
  'agentShiftActs': { allow: ['serviceAdmin'] },
  // AW4 — only openIssueFromTask, after it opened the issue.
  'actSetExternalId': { allow: ['serviceAdmin'] },
  'agentActValidationState': { allow: ['serviceAdmin'] },
  'agentActOpenClocks': { allow: ['serviceAdmin'] },
  'agentActClockCreate': { allow: ['serviceAdmin'] },
  'agentClockClose': { allow: ['serviceAdmin'] },
  'agentTimerActs': { allow: ['serviceAdmin'] },
  'agentTimerSetActs': { allow: ['serviceAdmin'] },
  'agentMissionDetails': { allow: ['serviceAdmin'] },
  'fulfillmentOrder': { allow: ['serviceAdmin'] },
  'fulfillmentOrderActs': { allow: ['serviceAdmin'] },
  'fulfillmentActClose': { allow: ['serviceAdmin'] },
  'fulfillmentOrderEffectActs': { allow: ['serviceAdmin'] },
  'fulfillmentOrderFlag': { allow: ['serviceAdmin'] },
  'fulfillmentAct': { allow: ['serviceAdmin'] },
  'fulfillmentMyActs': { allow: ['serviceAdmin'] },
  'fulfillmentActTake': { allow: ['serviceAdmin'] },
  // A2 — chains, routing, reminders, hand-off and the fulfillmentRule Decision;
  // A3 — stock from a resource (qidsFulfillment.js). Same story: only the
  // actions, the engine and the timegrama finalizers run them, after their checks.
  'fulfillmentOrderCategories': { allow: ['serviceAdmin'] },
  'fulfillmentProducts': { allow: ['serviceAdmin'] },
  'fulfillmentChoices': { allow: ['serviceAdmin'] },
  'fulfillmentRoutingActs': { allow: ['serviceAdmin'] },
  'fulfillmentReminderCreate': { allow: ['serviceAdmin'] },
  'fulfillmentReminderAct': { allow: ['serviceAdmin'] },
  'fulfillmentActRoles': { allow: ['serviceAdmin'] },
  'fulfillmentActRelease': { allow: ['serviceAdmin'] },
  'fulfillmentOrdersShipping': { allow: ['serviceAdmin'] },
  'fulfillmentRuleDecisions': { allow: ['serviceAdmin'] },
  'fulfillmentRuleDecision': { allow: ['serviceAdmin'] },
  'fulfillmentRuleDecisionCreate': { allow: ['serviceAdmin'] },
  'fulfillmentRuleDecisionUpdate': { allow: ['serviceAdmin'] },
  'fulfillmentRuleClock': { allow: ['serviceAdmin'] },
  'fulfillmentMyRuleSteps': { allow: ['serviceAdmin'] },
  'fulfillmentMyMissions': { allow: ['serviceAdmin'] },
  'fulfillmentRuleDeadlines': { allow: ['serviceAdmin'] },
  'stockRecipesForProducts': { allow: ['serviceAdmin'] },
  'stockResources': { allow: ['serviceAdmin'] },
  'stockResource': { allow: ['serviceAdmin'] },
  'stockResourcesByIds': { allow: ['serviceAdmin'] },
  'stockResourceSet': { allow: ['serviceAdmin'] },
  'orderStockMoves': { allow: ['serviceAdmin'] },
  'orderStockMovesSet': { allow: ['serviceAdmin'] },
  'stockRecipeCreate': { allow: ['serviceAdmin'] },
  'stockRecipeArchive': { allow: ['serviceAdmin'] },
  'stockRecipe': { allow: ['serviceAdmin'] },
  'stockProduct': { allow: ['serviceAdmin'] },
  'stockReceiptCreate': { allow: ['serviceAdmin'] },
  'stockReceiptMaap': { allow: ['serviceAdmin'] },
  'stockLinksExist': { allow: ['serviceAdmin'] },
  'fulfillmentStockActs': { allow: ['serviceAdmin'] },

  // Site reports mirrored into the central rikma — same story, and a report
  // carries the reporter's email, so it is never reachable with a user JWT.
  'siteReportStatus': { allow: ['serviceAdmin'] },
  'updateSiteReportStatus': { allow: ['serviceAdmin'] },
  'createSiteReport': { allow: ['serviceAdmin'] },
  'createSiteReportWithContext': { allow: ['serviceAdmin'] },
  'siteReportsList': { allow: ['serviceAdmin'] },
  'siteReportFull': { allow: ['serviceAdmin'] },
  'siteReportsWithContext': { allow: ['serviceAdmin'] },
  'siteReportsPastContext': { allow: ['serviceAdmin'] },
  'setSiteReportContext': { allow: ['serviceAdmin'] },
  'clearSiteReportContext': { allow: ['serviceAdmin'] },
  'centralRikmaMembers': { allow: ['serviceAdmin'] },

  // Planning boards (PLAN_PROJECT_PLANNING_BOARDS). Reads are done by project
  // members from the moach create page; writes go exclusively through the
  // planning actions (projectMember-gated) via StrapiClient, so the mutations
  // are serviceAdmin-only and never reachable with a raw user JWT or apiKey.
  '285getProjectPlanBoards': { allow: ['user', 'serviceAdmin'] },
  '286getPlanBoard': { allow: ['user', 'serviceAdmin'] },
  '287createPlanBoard': { allow: ['serviceAdmin'] },
  '288updatePlanBoard': { allow: ['serviceAdmin'] },
  '289createPlanItem': { allow: ['serviceAdmin'] },
  '290updatePlanItem': { allow: ['serviceAdmin'] },
  '291getProjectPlanningContext': { allow: ['user', 'serviceAdmin'] },

  // Chat/forum bootstrap (src/lib/stores/pendMisMes.js). '292initialForumAll'
  // reads $idL, which +server.js overwrites with the `id` cookie, so a user can
  // only ever pull their own forums. '293initialForumByIds' takes forum ids the
  // client already learned from that first query.
  '292initialForumAll': { allow: ['user', 'serviceAdmin'] },
  '293initialForumByIds': { allow: ['user', 'serviceAdmin'] },

  // Reached only through the `linkActToMission` action, which checks the caller
  // is a member of the act's project before executing. Not exposed to direct
  // client calls: /api/send has no way to tell whether this caller may touch
  // this act, and the mutation moves a chore under a mission.
  '294linkActToMission': { allow: ['serviceAdmin'] },

  // TIMEGRAMA phase 4.3/4.4 (docs/inprogress/PLAN_TIMEGRAMA.md). Every one of these is
  // reached only through an Action (`proposeSheirut`, `requestSheirutJoin`)
  // or through the cron's finalizers — never from a client. /api/send has no
  // way to tell whether a given caller may approve a service or subscribe a
  // user to one, so these stay serviceAdmin-only. The raw-GraphQL client code
  // they replace (addSheirut.svelte, sheirutShow.svelte) is what B6 was about.
  '295getSheirutpendForFinalize': { allow: ['serviceAdmin'] },
  '296createSheirutpendProposal': { allow: ['serviceAdmin'] },
  '297createTimegramaForSheirutpend': { allow: ['serviceAdmin'] },
  '360getSheirutpendQuote': { allow: ['serviceAdmin'] },
  '361createSheirutnego': { allow: ['serviceAdmin'] },
  '362getActiveTimegramaForSheirutpend': { allow: ['serviceAdmin'] },
  '298getAskwantForFinalize': { allow: ['serviceAdmin'] },
  '299createAskwant': { allow: ['serviceAdmin'] },
  '300createTimegramaForAskwant': { allow: ['serviceAdmin'] },
  '301updateAskwant': { allow: ['serviceAdmin'] },
  '302createWant': { allow: ['serviceAdmin'] },
  '303findWantForUser': { allow: ['serviceAdmin'] },
  '304getProjectMembersAndRestime': { allow: ['serviceAdmin'] },

  // SSR loads that used to reach Strapi directly (PLAN_PROXY_SECURITY §11).
  // /api/love-map is anonymous — no cookie, so it can only run as the service.
  '305loveCountryAgreement': { allow: ['serviceAdmin'] },
  '306moachChainsExtra': { allow: ['user', 'serviceAdmin'] }, // members only — PRE guard in guards.js

  // The member's own income history. JWT only in practice — the guard in
  // guards.js pins `uid` to the caller, so 'user' here means "yourself".
  '307myIncomeHistory': { allow: ['user', 'serviceAdmin'] },
  // Read-only lookup into the UGC translation cache (PLAN_UGC_TRANSLATION §4.1).
  // Called server-side from `$lib/server/translation/store.ts` with isSer:true —
  // the public discovery pages are read by anonymous visitors who have no JWT,
  // and a cache row is not anyone's private data. `user` stays allowed so a
  // logged-in client path can read it too. An API key gets nothing: a
  // translation of someone's bio is not API surface. Writes go through the
  // `cacheTranslations` action (P2), never through a qid.
  '312translationsByHash': { allow: ['user', 'serviceAdmin'] },
  // The write half of the UGC translation cache. serviceAdmin only, and not
  // because it is unreferenced: whoever can write this cache can put words in
  // another member's mouth on every page that renders their text. Reached only
  // through the `cacheTranslations` action (PLAN_UGC_TRANSLATION §5.4).
  '313translationsByKeys': { allow: ['serviceAdmin'] },
  '314createTextTranslation': { allow: ['serviceAdmin'] },
  '501reviewTextTranslation': { allow: ['serviceAdmin'] }, // the reviewTranslations action
  // Two rows of the catalog into one (the mergeVocab action): moves names between members' profiles.
  '502skillLinks': { allow: ['serviceAdmin'] },
  '503roleLinks': { allow: ['serviceAdmin'] },
  '504workWayLinks': { allow: ['serviceAdmin'] },
  '505valueLinks': { allow: ['serviceAdmin'] },
  '506updateSkillLinks': { allow: ['serviceAdmin'] },
  '507updateRoleLinks': { allow: ['serviceAdmin'] },
  '508updateWorkWayLinks': { allow: ['serviceAdmin'] },
  '509updateValueLinks': { allow: ['serviceAdmin'] },
  // The backfill walker's corpus query (PLAN_UGC_TRANSLATION §15.3). Same
  // rows the public directory already shows, but paged over the whole corpus —
  // a batch job's query, not a page's, so it stays closed to members.
  '315backfillMissions': { allow: ['serviceAdmin'] },
  '316translationCoverage': { allow: ['serviceAdmin'] },
  // The P4 corpora — resources, rikmot, products. Same rule as 315.
  '317backfillResources': { allow: ['serviceAdmin'] },
  '318backfillProjects': { allow: ['serviceAdmin'] },
  '319backfillProducts': { allow: ['serviceAdmin'] },
  // Read by the server before a cache lookup and by the backfill (§21).
  '590rikmaNameKinds': { allow: ['serviceAdmin'] },
  // PLAN_MCP_TOOLS_V2 — read only by the MCP project tools, behind the MCP guard.
  '320mcpProjectDetails': { allow: ['serviceAdmin'] },
  '321mcpProjectStats': { allow: ['serviceAdmin'] },
  '322mcpMyWishOffers': { allow: ['serviceAdmin'] },
  '323projectGeneralForum': { allow: ['user', 'serviceAdmin'] },
  // ensureMissionForum only, after its own projectMember rule and mission↔rikma check.
  missionForumOf: { allow: ['user', 'serviceAdmin'] },
  // getSubjectTimeline only, after its own membership rule, subject↔rikma check and per-forum filter.
  timelineMissionByProgress: { allow: ['serviceAdmin'] },
  timelineMissionByOpen: { allow: ['serviceAdmin'] },
  timelineMissionByProposal: { allow: ['serviceAdmin'] },
  timelineForumMessages: { allow: ['serviceAdmin'] },
  // Membership is inside the query's own filters; still service-only, like the
  // other MCP reads, because the MCP guard is what stands in front of it.
  '324mcpSearchMine': { allow: ['serviceAdmin'] },
  // Assistant sessions (qidsAssistant.js) — only the assistant actions, which
  // check ownership, may touch the collection; never a user or an api key.
  '363createAssistantSession': { allow: ['serviceAdmin'] },
  '364getAssistantSession': { allow: ['serviceAdmin'] },
  '365updateAssistantSession': { allow: ['serviceAdmin'] },
  '366findMyAssistantSessions': { allow: ['serviceAdmin'] },
  '367findPendingAssistantByChezin': { allow: ['serviceAdmin'] },
  '369listExpiredPendingAssistant': { allow: ['serviceAdmin'] },
  '380deleteAssistantSession': { allow: ['serviceAdmin'] },
  '378getChezinForClaim': { allow: ['serviceAdmin'] },
  '386getChezinForAgentSign': { allow: ['serviceAdmin'] },
  // Profile sessions (§6): read / write the caller's own profile, with the
  // user id bound by the action — never a client param.
  '381getUserProfileForAssistant': { allow: ['serviceAdmin'] },
  '382projectsForNearby': { allow: ['serviceAdmin'] },
  '383setUserProfileRelations': { allow: ['serviceAdmin'] },
  '379getUserChezin': { allow: ['serviceAdmin'] },
  // Exact-email lookup for a partner named in a rikma import. Returns contact
  // fields, so it must never be widened beyond the materialize step.
  '370findUserForInvite': { allow: ['serviceAdmin'] },
  // Written only by createComplexMatanot, after its rikma-membership check. Open
  // to `user` it would let anyone rewrite any product's keywords via /api/send.
  '371setMatanotDiscoveryKeywords': { allow: ['serviceAdmin'] },
  '372assistantProjectContext': { allow: ['serviceAdmin'] },
  // Product domains for a rikma import: minting a Category is a vocabulary
  // write, and setting one is the same product write as 371.
  '373listCategories': { allow: ['serviceAdmin'] },
  '374createCategory': { allow: ['serviceAdmin'] },
  '375setMatanotCategories': { allow: ['serviceAdmin'] },
  // A new supplier meets open wishes (offerNewProductsToWishes): reads every
  // open wish's needs and place, so never a user's own query.
  '376listOpenWishesForMatching': { allow: ['serviceAdmin'] },
  '377matanotsForWishOffer': { allow: ['serviceAdmin'] },
  // Rikma events (PLAN_EVENTS_WEBINARS, qidsEvents.js): a session carries the
  // join link and a registration a person's email and phone. Run only inside
  // the event actions and loaders, after membership or the registrant's own
  // token. Never widen these.
  'eventsSchemaLive': { allow: ['serviceAdmin'] },
  'eventById': { allow: ['serviceAdmin'] },
  'eventBySlug': { allow: ['serviceAdmin'] },
  'eventsOfProject': { allow: ['serviceAdmin'] },
  'eventCreate': { allow: ['serviceAdmin'] },
  'eventUpdate': { allow: ['serviceAdmin'] },
  'eventSeats': { allow: ['serviceAdmin'] },
  'eventRegistrationsOfEvent': { allow: ['serviceAdmin'] },
  'eventRegistrationFind': { allow: ['serviceAdmin'] },
  'eventRegistrationByToken': { allow: ['serviceAdmin'] },
  'eventRegistrationCreate': { allow: ['serviceAdmin'] },
  'eventRegistrationUpdate': { allow: ['serviceAdmin'] },
  'eventCreateDecision': { allow: ['serviceAdmin'] },
  'eventDecision': { allow: ['serviceAdmin'] },
  'eventsForCron': { allow: ['serviceAdmin'] },
  'eventRegistrationsForCron': { allow: ['serviceAdmin'] },
  'eventLeadCustomer': { allow: ['serviceAdmin'] },
  '481backfillEvents': { allow: ['serviceAdmin'] },
  '482vocabSkills': { allow: ['serviceAdmin'] },
  '483vocabRoles': { allow: ['serviceAdmin'] },
  '484vocabWorkWays': { allow: ['serviceAdmin'] },
  '485vocabValues': { allow: ['serviceAdmin'] },
  '510vocabResources': { allow: ['serviceAdmin'] },
  '486backfillRatsons': { allow: ['serviceAdmin'] },
  '487backfillMaagadim': { allow: ['serviceAdmin'] },
  '497wishPayers': { allow: ['serviceAdmin'] }, // $lib/server/wish/payers; others' ceilings
  '498createWishPayer': { allow: ['serviceAdmin'] },
  '499updateWishPayer': { allow: ['serviceAdmin'] },
  '500wishPayerCounts': { allow: ['serviceAdmin'] }, // counts alone reach a supplier
  'mcpMyApplications': { allow: ['serviceAdmin'] }, // MCP listMyApplicationsTool; the tool passes the key owner
  'findableByAgentsFor': { allow: ['serviceAdmin'] }, // /me/settings/mcp loader, with locals.uid
  'valueNoticeSeenFor': { allow: ['serviceAdmin'] }, // /api/value-notice, with locals.uid
  // The personal declaration. Server-only: a client must not write that someone agreed.
  'declarationFor': { allow: ['serviceAdmin'] }, // $lib/server/declaration, with locals.uid
  'declarationConfirm': { allow: ['serviceAdmin'] }, // same; the uid of a new account, or locals.uid
  // The worldwide agreement beside it. Server-only for the same reason.
  'worldwideReady': { allow: ['serviceAdmin'] }, // $lib/server/worldwide; matches no user
  'worldwideFor': { allow: ['serviceAdmin'] }, // same, with locals.uid
  'worldwideSignature': { allow: ['serviceAdmin'] }, // same, with locals.uid
  'worldwideJoin': { allow: ['serviceAdmin'] }, // same; the uid of a new account, or locals.uid
  'nameScriptsFor': { allow: ['serviceAdmin'] }, // /me/settings loader, with locals.uid
  'mcpPartnerTerms': { allow: ['serviceAdmin'] }, // MCP findPartnersTool step 1; catalogue ids only, no people
  'mcpFindPartners': { allow: ['serviceAdmin'] }, // MCP findPartnersTool; names only of the opted-in
  'mcpCountPartners': { allow: ['serviceAdmin'] }, // MCP findPartnersTool fallback; a count, no people
  // PLAN_SPLIT_SCHEDULE — server-only: the split-rule actions and the TIMEGRAMA run.
  'splitRunFinancials': { allow: ['serviceAdmin'] },
  'splitCoverRead': { allow: ['serviceAdmin'] }, // $lib/server/haluka/coverFirst
  'splitOpeningWrite': { allow: ['serviceAdmin'] }, // $lib/server/haluka/coverFirst
  'splitLegsRead': { allow: ['serviceAdmin'] }, // $lib/server/haluka/coverFirst
  'splitHoursWaiting': { allow: ['serviceAdmin'] }, // $lib/server/haluka/coverFirst
  'splitPlanRead': { allow: ['serviceAdmin'] },
  'splitPlanUpdate': { allow: ['serviceAdmin'] },
  'splitWaitingOfProject': { allow: ['serviceAdmin'] },
  'splitRuleWrite': { allow: ['serviceAdmin'] },
  'splitRuleDecisionCreate': { allow: ['serviceAdmin'] },
  'splitRuleDecisionRead': { allow: ['serviceAdmin'] },
  'splitRuleDecisionCounter': { allow: ['serviceAdmin'] },
  'decisionRoundRead': { allow: ['serviceAdmin'] },
  'decisionRoundCounter': { allow: ['serviceAdmin'] },
  'splitCalendarRead': { allow: ['serviceAdmin'] },
  // PLAN_PLUGINS — server-only: $lib/server/plugins/installs.
  'pluginInstallsOfProject': { allow: ['serviceAdmin'] },
  'pluginChoicesOfUser': { allow: ['serviceAdmin'] },
  'pluginStoreOfUser': { allow: ['serviceAdmin'] },
  'pluginInstallCreate': { allow: ['serviceAdmin'] },
  'pluginInstallUpdate': { allow: ['serviceAdmin'] },
  'pluginRikmaRead': { allow: ['serviceAdmin'] },
  'pluginDecisionCreate': { allow: ['serviceAdmin'] },
  'pluginDecisionRead': { allow: ['serviceAdmin'] },
  'pluginDecisionCounter': { allow: ['serviceAdmin'] },
  // Decision kind `question` — server-only: $lib/server/decision/question.
  'questionRead': { allow: ['serviceAdmin'] },
  'questionFind': { allow: ['serviceAdmin'] },
  'questionsOfAsker': { allow: ['serviceAdmin'] },
  'questionCreate': { allow: ['serviceAdmin'] },
  'questionCounter': { allow: ['serviceAdmin'] },
  'questionSettle': { allow: ['serviceAdmin'] },
  // PLAN_PLUGINS catalog — server-only: $lib/server/plugins/catalog and registerCatalogPlugin.
  'pluginCatalogList': { allow: ['serviceAdmin'] },
  'pluginCatalogFind': { allow: ['serviceAdmin'] },
  'pluginCatalogOfUser': { allow: ['serviceAdmin'] },
  'pluginCatalogCreate': { allow: ['serviceAdmin'] },
  'pluginCatalogUpdate': { allow: ['serviceAdmin'] },
  // PLAN_PLUGINS plugin-record — server-only: $lib/server/plugins/records.
  'pluginRecordsList': { allow: ['serviceAdmin'] },
  'pluginRecordFind': { allow: ['serviceAdmin'] },
  'pluginRecordsByIds': { allow: ['serviceAdmin'] },
  'pluginRecordCount': { allow: ['serviceAdmin'] },
  'pluginRecordCreate': { allow: ['serviceAdmin'] },
  'pluginRecordUpdate': { allow: ['serviceAdmin'] },
  'pluginRecordDelete': { allow: ['serviceAdmin'] },
  // PLAN_OWN_AI_KEY — server-only: $lib/server/ai/ownKey/store. Never `user`: the read returns the envelope.
  'ownAiKeyRead': { allow: ['serviceAdmin'] },
  'ownAiKeyCreate': { allow: ['serviceAdmin'] },
  'ownAiKeyUpdate': { allow: ['serviceAdmin'] },
  'ownAiKeyDelete': { allow: ['serviceAdmin'] },
  // PLAN_AMANA_BASE — server-only: $lib/server/amana/store. Never `user`: a signature carries a name, an answer an opinion.
  'amanaCurrentText': { allow: ['serviceAdmin'] },
  'amanaIntentions': { allow: ['serviceAdmin'] },
  'amanaIntentionCreate': { allow: ['serviceAdmin'] },
  'amanaVersionByKey': { allow: ['serviceAdmin'] },
  'amanaVersionCreate': { allow: ['serviceAdmin'] },
  'amanaTextCreate': { allow: ['serviceAdmin'] },
  'amanaSignatureByKey': { allow: ['serviceAdmin'] },
  'amanaSignatureCreate': { allow: ['serviceAdmin'] },
  'amanaSignatureUpdate': { allow: ['serviceAdmin'] },
  'amanaAnswersByKeys': { allow: ['serviceAdmin'] },
  'amanaAnswerCreate': { allow: ['serviceAdmin'] },
  'amanaAnswerUpdate': { allow: ['serviceAdmin'] },
  'amanaCounts': { allow: ['serviceAdmin'] },
  'amanaPointCounts': { allow: ['serviceAdmin'] },
  'amanaProposalsOpen': { allow: ['serviceAdmin'] },
  'amanaProposalCreate': { allow: ['serviceAdmin'] },
  'amanaProposalTally': { allow: ['serviceAdmin'] },
  'amanaSayingCreate': { allow: ['serviceAdmin'] },
  'amanaSayingsShown': { allow: ['serviceAdmin'] },
  // PLAN_REPORTS §5 — server-only: $lib/server/report/{content,items}. Never `user`: a row says who reported whom.
  'contentReportCreate': { allow: ['serviceAdmin'] },
  'contentReportUpdate': { allow: ['serviceAdmin'] },
  'contentReportById': { allow: ['serviceAdmin'] },
  'contentReportOpenCase': { allow: ['serviceAdmin'] },
  'contentReportItemCases': { allow: ['serviceAdmin'] },
  'contentReportCases': { allow: ['serviceAdmin'] },
  'contentReportJoined': { allow: ['serviceAdmin'] },
  'contentReportsHeld': { allow: ['serviceAdmin'] },
  'contentReportsWaiting': { allow: ['serviceAdmin'] },
  'contentReportsDue': { allow: ['serviceAdmin'] },
  'reportItemProject': { allow: ['serviceAdmin'] },
  'reportItemOpenMission': { allow: ['serviceAdmin'] },
  'reportItemOpenMashaabim': { allow: ['serviceAdmin'] },
  'reportItemMatanot': { allow: ['serviceAdmin'] },
  'reportItemUser': { allow: ['serviceAdmin'] },
  'reportItemRatson': { allow: ['serviceAdmin'] },
  'reportItemMaagad': { allow: ['serviceAdmin'] },
  'reportItemMission': { allow: ['serviceAdmin'] },
  'reportItemMashaabim': { allow: ['serviceAdmin'] },
  'reportItemSkill': { allow: ['serviceAdmin'] },
  'reportItemTafkidim': { allow: ['serviceAdmin'] },
  'reportItemWorkWay': { allow: ['serviceAdmin'] },
  'reportItemVallue': { allow: ['serviceAdmin'] },
  'reportItemSp': { allow: ['serviceAdmin'] },
  'reportItemMissionOffer': { allow: ['serviceAdmin'] },
  'reportItemRikmaEvent': { allow: ['serviceAdmin'] },
  'contentShowMission': { allow: ['serviceAdmin'] },
  'contentShowMashaabim': { allow: ['serviceAdmin'] },
  'contentShowSkill': { allow: ['serviceAdmin'] },
  'contentShowTafkidim': { allow: ['serviceAdmin'] },
  'contentShowWorkWay': { allow: ['serviceAdmin'] },
  'contentShowVallue': { allow: ['serviceAdmin'] },
  'scanIdsProject': { allow: ['serviceAdmin'] },
  'scanIdsRatson': { allow: ['serviceAdmin'] },
  'scanIdsMatanot': { allow: ['serviceAdmin'] },
  'scanIdsOpenMission': { allow: ['serviceAdmin'] },
  'scanIdsOpenMashaabim': { allow: ['serviceAdmin'] },
  'scanIdsMaagad': { allow: ['serviceAdmin'] },
  'scanIdsRikmaEvent': { allow: ['serviceAdmin'] },
  'scanIdsUser': { allow: ['serviceAdmin'] },
  'scanIdsMission': { allow: ['serviceAdmin'] },
  'scanIdsMashaabim': { allow: ['serviceAdmin'] },
  'scanIdsSp': { allow: ['serviceAdmin'] },
  'scanIdsMissionOffer': { allow: ['serviceAdmin'] },
  'scanIdsSkill': { allow: ['serviceAdmin'] },
  'scanIdsTafkidim': { allow: ['serviceAdmin'] },
  'scanIdsVallue': { allow: ['serviceAdmin'] },
  'scanIdsWorkWay': { allow: ['serviceAdmin'] },
  'reportMailbox': { allow: ['serviceAdmin'] },
};
