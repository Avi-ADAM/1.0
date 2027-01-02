import { digestQids, serviceTwin } from './qidsDigest.js';
import { levPartQids } from './qidsLevParts.js';
import { assistantQids } from './qidsAssistant.js';
import { shopEditorQids } from './qidsShopEditor.js';
import { fulfillmentQids } from './qidsFulfillment.js';
import { agentTaskQids } from './qidsAgentTasks.js';
import { playbookQids } from './qidsPlaybooks.js';
import { shippingQids } from './qidsShipping.js';
import { eventsQids } from './qidsEvents.js';
import { growthQids } from './qidsGrowth.js';
import { opportunityQids } from './qidsOpportunities.js';
import { discoveryQids } from './qidsDiscovery.js';
import { splitScheduleQids } from './qidsSplitSchedule.js';
import { decisionRoundQids } from './qidsDecisionRounds.js';
import { deliveryQids } from './qidsDelivery.js';
import { pluginQids } from './qidsPlugins.js';
import { questionQids } from './qidsQuestions.js';
import { ownAiKeyQids } from './qidsOwnAiKey.js';
import { regaliaQids } from './qidsRegalia.js';
import { payersQids } from './qidsPayers.js';
import { ledgerQids } from './qidsLedger.js';
import { productDraftQids } from './qidsProductDraft.js';
import { vocabMergeQids } from './qidsVocabMerge.js';
import { amanaQids } from './qidsAmana.js';
import { contentReportQids } from './qidsContentReports.js';

// The stages of one mission, for its timeline (the `timelineMissionBy*` qids).
const TIMELINE_PERSON =
  'id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } }';
const TIMELINE_VOTS = 'id what why order zman users_permissions_user { data { id } }';
const TIMELINE_CLOCK = 'timegrama { data { id attributes { date done } } }';
const TIMELINE_FORUM_IDS = 'forums(pagination: { limit: 100 }) { data { id } }';
const TIMELINE_ACTS = `acts(pagination: { limit: 500 }) { data { id attributes {
      shem naasa myIshur valiIshur createdAt
      my { data { ${TIMELINE_PERSON} } }
      ${TIMELINE_FORUM_IDS}
    } } }`;
const TIMELINE_ROUNDS = `negopendmissions(pagination: { limit: 200 }) { data { id attributes {
      ordern createdAt name noofhours perhour howMany date dates descrip hearotMeyuchadot
      users_permissions_user { data { id } }
    } } }`;
const TIMELINE_CHANGES = `archive_decisions(pagination: { limit: 200 }) { data { id attributes {
      kind archived createdAt archWhy archEndsMembership
      archMember { data { ${TIMELINE_PERSON} } }
      negoarch { ordern mode name descrip hm price howMany sqadualed sqadualedf why zman proposedBy { data { id } } }
      vots { ${TIMELINE_VOTS} }
      ${TIMELINE_CLOCK}
      ${TIMELINE_FORUM_IDS}
    } } }`;
const TIMELINE_FRAGMENTS = `
  fragment TimelineProject on ProjectEntity {
    id attributes { currencyCode user_1s(pagination: { limit: 500 }) { data { ${TIMELINE_PERSON} } } }
  }
  fragment TimelinePendm on PendmEntity {
    id attributes {
      name descrip hearotMeyuchadot noofhours perhour howMeny sqadualed dates archived createdAt
      project { data { id } }
      open_mission { data { id } }
      rishon { data { ${TIMELINE_PERSON} } }
      users { ${TIMELINE_VOTS} }
      ${TIMELINE_ROUNDS}
      ${TIMELINE_CLOCK}
      ${TIMELINE_FORUM_IDS}
      ${TIMELINE_ACTS}
    }
  }
  fragment TimelineOpenMission on OpenMissionEntity {
    id attributes {
      name descrip hearotMeyuchadot noofhours perhour howMeny sqadualed dates archived lifecycle createdAt
      project { data { id } }
      asks(pagination: { limit: 200 }) { data { id attributes {
        archived lapsedAt createdAt
        users_permissions_user { data { ${TIMELINE_PERSON} } }
        vots { ${TIMELINE_VOTS} }
        chat { ${TIMELINE_VOTS} }
        ${TIMELINE_ROUNDS}
        ${TIMELINE_CLOCK}
        ${TIMELINE_FORUM_IDS}
      } } }
      ${TIMELINE_ACTS}
      ${TIMELINE_CHANGES}
    }
  }
  fragment TimelineMission on MesimabetahalichEntity {
    id attributes {
      name descrip hearotMeyuchadot hoursassinged perhour dates createdAt
      project { data { id } }
      users_permissions_user { data { ${TIMELINE_PERSON} } }
      ${TIMELINE_FORUM_IDS}
      ${TIMELINE_ACTS}
      ${TIMELINE_CHANGES}
      timers(sort: ["start:desc"], pagination: { limit: 300 }) { data { id attributes {
        saveText
        timers { id start stop }
        users_permissions_user { data { id } }
      } } }
      finiapruvals(sort: ["createdAt:desc"], pagination: { limit: 300 }) { data { id attributes {
        noofhours perhour month why archived createdAt
        users_permissions_user { data { id } }
        finnished_mission { data { id attributes { createdAt } } }
        vots { ${TIMELINE_VOTS} }
        ${TIMELINE_CLOCK}
        forum { data { id } }
      } } }
      finnished_missions(pagination: { limit: 300 }) { data { id attributes {
        noofhours perhour total createdAt
        users_permissions_user { data { id } }
      } } }
    }
  }`;

/**
 * "Not archived by a rikma decision" (PLAN_OBJECT_ARCHIVAL).
 *
 * `lifecycle` is a NEW field, so every object that predates the archival flow
 * carries NULL — and in SQL `lifecycle <> 'archived'` is NULL for those rows,
 * i.e. every existing mission/resource/product would silently vanish from the
 * lists. The null branch is what keeps legacy objects visible; do not
 * "simplify" it away. Same idiom as the `source` filter below.
 *
 * Note this is deliberately separate from `archived`, which already means
 * "taken/assigned" on an open mission, not "removed".
 */
const NOT_ARCHIVED = `{ or: [{ lifecycle: { null: true } }, { lifecycle: { ne: "archived" } }] }`;

/**
 * A running deal on the home ($lib/digest/hubSummary, `trade`): what it is called, and what
 * `dealStatus` needs to say where it stands.
 */
const HOME_DEAL = `
  name createdAt moneyTransfered productExepted iGotIt iTransferMoney
  matanot { data { attributes { name } } }
  weFinnish { data { attributes { users_permissions_user { data { id } } } } }
  users_permissions_users { data { id } }
  halukas(filters: { ushar: { eq: true } }) { data { attributes { usersend { data { id } } } } }`;

/**
 * A sale (Sheirut) still in motion: published, not archived, and not both paid
 * and delivered — the rows `extractSales` / `extractPurchases`
 * (levDataExtractors.ts) keep. Asked for here rather than dropped there: every
 * closed sale of every rikma used to be read with its buyers, conversation and
 * transfers, only for the heart to throw it away. NULL arms as above.
 */
const SALE_IN_MOTION = `{ and: [
  { isApruved: { eq: true } },
  { or: [{ archived: { null: true } }, { archived: { eq: false } }] },
  { or: [
    { moneyTransfered: { null: true } }, { moneyTransfered: { eq: false } },
    { productExepted: { null: true } }, { productExepted: { eq: false } }
  ] }
] }`;

/**
 * A product the rikma still sells — the same three flags `productStatusOf`
 * (apiPublic/dto.ts) reads as "archived", so the sale form offers exactly the
 * products the manage table lists. Each branch keeps its NULL arm for the
 * same reason as above.
 */
const PRODUCT_LIVE = `{ and: [
  { or: [{ archived: { null: true } }, { archived: { eq: false } }] },
  { or: [{ lifecycle: { null: true } }, { lifecycle: { notIn: ["archived", "released"] } }] },
  { or: [{ status_of_voting: { null: true } }, { status_of_voting: { ne: "archived" } }] }
] }`;

/**
 * What the public read API reads from a product row (PLAN_HEADLESS_PRODUCTS_API).
 *
 * The list, the single-product and the categories queries all interpolate this
 * one string, so a field can never appear in one and be missing in another —
 * the DTO is built from exactly these attributes and nothing else.
 *
 * Note what is deliberately **absent**: `matanot_recipe_missions` /
 * `matanot_recipe_resources` (the rikma's cost sheet), `marginPct`,
 * `estimatedPrice`, `entryCurrency`/`entryRate`, `tosplits`, `holderStatus`,
 * `ratson`/`nego`/`decision`/`timegrama`, `discoveryKeywords`. Reading a field
 * the DTO does not carry is how it ends up leaking later; the projector's
 * whitelist and its test are the other half of this decision.
 */
/**
 * Bounds for the shop-layer queries (PLAN_SHOP_CUSTOMER_EXPERIENCE §6.8).
 *
 * `SHOP_ATTRS_LIMIT` matches the public API's page cap (§5.5): one page of
 * products, whichever way it was reached. `SHOP_VARIANTS_LIMIT` is the
 * deliberate ceiling on one variants fetch — a product with more SKUs than this
 * is a catalogue that wants its own pagination, and today it would be a payload
 * nobody asked for.
 */
const SHOP_ATTRS_LIMIT = 100;
const SHOP_VARIANTS_LIMIT = 1000;

const API_PRODUCT_ATTRS = `
        name desc price pricingMode quant kindOf origin locale
        createdAt updatedAt startDate finnishDate
        status_of_voting archived lifecycle
        lat lng radius
        location { lat lng radius location_hint location_mode }
        pic { data { attributes { url alternativeText formats } } }
        categories { data { id attributes { name } } }
        currency { data { id attributes { code name } } }
        owner_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
        projectcreates { data { id attributes {
          projectName slug currencyCode
          location { lat lng radius location_hint location_mode }
          profilePic { data { attributes { url formats } } }
        } } }`;

/**
 * A departure as its price settlement reads it (PLAN_POOL_PRODUCT §4.2): the
 * stored curve, what the participants were last told, and each signer's own
 * ceiling. Shared by 447 (all live) and 448 (one).
 */
const DEPARTURE_FIELDS = `
        title status_offer signed_count min_participants max_participants
        sign_deadline price_lock_at unit_price price_tiers
        price_current price_envelope price_announced price_notice_until
        maagad { data { id } }
        matanot { data { id } }
        proposer_user { data { id } }
        proposer_project { data { id attributes { restime currencyCode } } }
        signed_members(pagination: { limit: 500 }) { data { id attributes {
          status_member envelope_at_sign price_window_until
          user { data { id } }
          sheirutpend { data { id attributes { price archived } } }
        } } }`;

/**
 * The deal an open offer belongs to (QA C-19, `$lib/server/deal/offerDeal`): offer →
 * its spec (pendm / pmash) → the BOM line on that spec → the product → the deals sold
 * of it, each with its customers. Product-scoped, so a rikma selling several products
 * to several customers asks each offer's own customers. Read by `readOfferDeal`.
 */
const OFFER_DEAL_SALES = `sheiruts(pagination: { limit: 50 }) { data { id attributes {
            archived quant total
            project { data { id } }
            users_permissions_users { data { id } }
          } } }`;
const OFFER_DEAL_MISSION = `
      name noofhours perhour archived
      project { data { id } }
      pendm { data { id attributes {
        matanot_recipe_missions { data { id attributes {
          hoursPerUnit ratePerHour unitsPerProduct
          assignedMember { data { id } }
          matanot { data { id attributes { name ${OFFER_DEAL_SALES} } } }
        } } }
      } } }`;
const OFFER_DEAL_RESOURCE = `
      name hm price archived
      project { data { id } }
      pmash { data { id attributes {
        matanot_recipe_resources { data { id attributes {
          quantityPerUnit pricePerUnit priceMode
          assignedMember { data { id } }
          matanot { data { id attributes { name ${OFFER_DEAL_SALES} } } }
        } } }
      } } }`;

/**
 * The archive/edit half of a Decision (PLAN_OBJECT_ARCHIVAL).
 *
 * `buildArchiveDecisionView` returns null — and the lev extractor then drops
 * the card entirely — when `targetKind` or the target relation is missing. So
 * every query that feeds decisions into the lev pipeline must select these,
 * not just the ones written for the flow: the full lev load overwrites the
 * slice store, and a thinner selection there makes the card appear and then
 * vanish. Keep this one fragment as the single source.
 */
const ARCH_DECISION_FIELDS = `
                    targetKind
                    archScope
                    archSource
                    archWhy
                    archEndsMembership
                    archMember { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                    negoarch {
                      ordern
                      mode
                      why
                      zman
                      name
                      descrip
                      hm
                      price
                      kindOf
                      sqadualed
                      sqadualedf
                      hoursOutcome
                      hoursToCredit
                      effectiveFrom
                      shiftsMin
                      shiftsMax
                      howMany
                      bom
                      proposedBy { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                      transferTo { data { id attributes { name } } }
                    }
                    archOpenMission {
                      data { id attributes { name descrip noofhours perhour sqadualed dates howMeny } }
                    }
                    archMesimabetahalich {
                      data { id attributes {
                        name descrip howmanyhoursalready hoursassinged perhour start dates
                        shiftsMin shiftsMax
                        users_permissions_user { data { id attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } }
                        } } }
                      } }
                    }
                    archOpenMashaabim {
                      data { id attributes { name descrip hm price kindOf sqadualed sqadualedf } }
                    }
                    archMashabetahalich {
                      data { id attributes {
                        name descrip quantityAssigned pricePerUnit kindOf recurring start end
                        users_permissions_user { data { id attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } }
                        } } }
                      } }
                    }
                    archMatanot {
                      data { id attributes { name desc price quant kindOf startDate finnishDate } }
                    }`;

/**
 * The subsistence-stipend half of a Decision (PLAN_STIPEND §5).
 *
 * Same rule as ARCH_DECISION_FIELDS above: `buildStipendDecisionView` returns
 * null — and the lev extractor then drops the card — when there are no rounds,
 * so every query that feeds decisions into the lev pipeline must select these.
 * A thinner selection anywhere makes the card appear and then vanish when the
 * full lev load overwrites the slice store.
 */
/**
 * The shop-promotion half of a Decision (PLAN_SHOP_PROMOTIONS §3.3–3.4).
 *
 * Same rule as the two fragments above: `buildPromoDecisionView` returns null
 * — and the lev extractor drops the card — without a version on the table, so
 * every query that feeds decisions into the lev pipeline selects these. The
 * rikma's envelope rides along on the promotion, so the card can say what in
 * the version goes beyond it.
 */
const PROMO_DECISION_FIELDS = `
                    newPromoPolicy
                    negopromo {
                      ordern mode why zman kind name scope rule startsAt endsAt capUnits capOrders perOrderMax
                      proposedBy { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                    }
                    promotion { data { id attributes {
                      status
                      project { data { id attributes { promoPolicy } } }
                    } } }`;

// One consensus discussion for the MCP consensus tools ($lib/consensus/discussion
// shapes it). Nested relations default to 10 rows, hence the explicit limits.
const MCP_CONSENSUS_DISCUSSION_FIELDS = `
            topic
            description
            status
            visibility
            shareToken
            sourceType
            sourceId
            currentRound
            maxRounds
            creator { data { id } }
            positions(pagination: { limit: 100 }, sort: ["order:asc"]) {
              data {
                id
                attributes {
                  heading
                  description
                  kind
                  location
                  votes
                  order
                  authorExternalId
                  author { data { id } }
                }
              }
            }
            issues(pagination: { limit: 100 }, sort: ["order:asc"]) {
              data { id attributes { title order origin } }
            }
            clauses(pagination: { limit: 500 }) {
              data {
                id
                attributes {
                  body
                  stanceValue
                  position { data { id } }
                  issue { data { id } }
                }
              }
            }
`;

const STIPEND_DECISION_FIELDS = `
                    negostip {
                      ordern
                      why
                      zman
                      mode
                      costShare
                      equityMultiplier
                      stipendRate
                      monthlyCap
                      totalCap
                      noticeCycles
                      revenueTrigger
                      recourse
                      scope
                      start
                      end
                      cycleSize
                      proposedBy { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                    }
                    stipFunder {
                      data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } }
                    }
                    stipRecipient {
                      data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } }
                    }
                    stipendProgram { data { id attributes { name totalCap monthlyCap spent status seekingFunder } } }
                    stipendPledge {
                      data {
                        id
                        attributes {
                          status paidTotal scope
                          # Which work is being funded, and what that work is
                          # worth - a voter cannot judge a stipend without it
                          # (hoursassigned × perhour is the mission's market
                          # value, the same M×H the equity math uses).
                          mesimabetahaliches(pagination: { limit: 20 }) {
                            data {
                              id
                              attributes {
                                name descrip hoursassinged howmanyhoursalready perhour iskvua
                                users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                              }
                            }
                          }
                          # The same link before anyone has taken the work: a
                          # stipend can be agreed on an open mission, and then
                          # the card must still be able to name it.
                          open_missions(pagination: { limit: 20 }) {
                            data {
                              id
                              attributes { name descrip noofhours perhour iskvua }
                            }
                          }
                        }
                      }
                    }`;

/**
 * "Not the engine of a subsistence-stipend pledge" (PLAN_STIPEND §5).
 *
 * A stipend pledge rides a recurring `mashabetahalich` purely for its life
 * cycle — cycles, dormancy, "stop at the end of the cycle". The money's effect
 * on the books is the `stipend-payment` ledger row and nothing else, so any
 * query that turns recurring resources into rikma **value** (the monthly sweep,
 * the equity preview) must skip it, or the same shekels are counted twice.
 *
 * `isStipend` is a new field, so existing rows carry NULL — and `ne: false` is
 * NULL for those in SQL, which would hide every pre-existing resource. Same
 * idiom as NOT_ARCHIVED above; do not "simplify" the null branch away.
 */
const NOT_STIPEND_ENGINE = `{ or: [{ isStipend: { null: true } }, { isStipend: { eq: false } }] }`;

/** The open-mashaabim twin: a request to fund stipends is not pipeline value. */
const NOT_STIPEND_REQUEST = `{ or: [{ source: { null: true } }, { source: { ne: "stipend" } }] }`;

const qids_base = {
  '1chatsend': `mutation  CreateMessage($fid : ID, $fidn: Int, $idL: ID , $da: DateTime, $mes: String)
    {createMessage(
       data: {
        forum: $fid,
        fid: $fidn,
        users_permissions_user: $idL,
        when: $da,
        publishedAt: $da,
        content: $mes
        }
        ){data{id attributes{
          forum{data{id}}
        }
            }
        }
        
    }`,
  /**
   * The agent twin of 1chatsend (PLAN_MCP_TOOLS_V2 §M4).
   *
   * `via` says a message was written through an agent on the member's behalf.
   * It is a separate qid, not a field on 1chatsend, because the Message field
   * only exists once the backend (1.0b) is deployed: until then this query
   * would fail, while plain chat keeps working untouched. `createChatMessage`
   * picks it only when CHAT_VIA_ENABLED is on.
   */
  '1chatsendVia': `mutation CreateMessageVia($fid: ID, $fidn: Int, $idL: ID, $da: DateTime, $mes: String, $via: ENUM_MESSAGE_VIA) {
    createMessage(
      data: {
        forum: $fid,
        fid: $fidn,
        users_permissions_user: $idL,
        when: $da,
        publishedAt: $da,
        content: $mes,
        via: $via
      }
    ) { data { id attributes { forum { data { id } } } } }
  }`,
  /**
   * The guest twin of 1chatsend.
   *
   * A meeting guest has no Strapi account, so there is no
   * users_permissions_user to attach; the message carries their display name
   * instead (message.guestName, added 2026-08). A message with guestName set
   * and no user is exactly how a guest message is recognised when the forum
   * is read back.
   *
   * Server-only: reached through /api/guest/message, which verifies the
   * guest's signed invitation and that the forum really belongs to the
   * meeting that invitation names. Never expose it on /api/send.
   */
  '1chatsendGuest': `mutation CreateGuestMessage($fid: ID, $fidn: Int, $da: DateTime, $mes: String, $guestName: String)
    {createMessage(
       data: {
        forum: $fid,
        fid: $fidn,
        when: $da,
        publishedAt: $da,
        content: $mes,
        guestName: $guestName
        }
        ){data{id attributes{
          forum{data{id}}
        }
            }
        }
    }`,

  '2forumCr': `mutation  CreateForum($pid : ID, $mbId: [ID] , $da: DateTime)
   { createForum(
       data: {
        project:$pid,
        mesimabetahaliches:$mbId,
        publishedAt:$da
       }
        ){data{id}}
      }`,
  '2forumCrHaluka': `mutation  CreateForumHaluka($pid : ID, $halukId: ID , $da: DateTime)
   { createForum(
       data: {
        project:$pid,
        haluka:$halukId,
        publishedAt:$da
       }
        ){data{id}}
      }`,
  '2forumCrBasic': `mutation CreateForumBasic($pid: ID, $da: DateTime) {
    createForum(data: { project: $pid, publishedAt: $da }) {
      data { id }
    }
  }`,
  '2linkForumToSheirut': `mutation LinkForumToSheirut($id: ID!, $forumId: ID!) {
    updateSheirut(id: $id, data: { forums: [$forumId] }) {
      data { id }
    }
  }`,
  '2linkForumToSheirutpend': `mutation LinkForumToSheirutpend($id: ID!, $forumId: ID!) {
    updateSheirutpend(id: $id, data: { forum: $forumId }) {
      data { id }
    }
  }`,
  // ── Pendm / Pmash chat forum (realtime discussion) ─────────────────────────
  'getPendmChatForum': `query GetPendmChatForum($id: ID!) {
    pendm(id: $id) {
      data {
        id
        attributes {
          name
          project { data { id } }
          forums(pagination: { limit: 1 }) { data { id } }
        }
      }
    }
  }`,
  'getPmashChatForum': `query GetPmashChatForum($id: ID!) {
    pmash(id: $id) {
      data {
        id
        attributes {
          name
          project { data { id } }
          forums(pagination: { limit: 1 }) { data { id } }
        }
      }
    }
  }`,
  'linkForumToPendm': `mutation LinkForumToPendm($id: ID!, $forumId: ID!) {
    updatePendm(id: $id, data: { forums: [$forumId] }) {
      data { id }
    }
  }`,
  'linkForumToPmash': `mutation LinkForumToPmash($id: ID!, $forumId: ID!) {
    updatePmash(id: $id, data: { forums: [$forumId] }) {
      data { id }
    }
  }`,
  'getDecisionChatForum': `query GetDecisionChatForum($id: ID!) {
    decision(id: $id) {
      data {
        id
        attributes {
          decisionName
          projects(pagination: { limit: 1 }) { data { id } }
          forums(pagination: { limit: 1 }) { data { id } }
        }
      }
    }
  }`,
  'linkForumToDecision': `mutation LinkForumToDecision($id: ID!, $forumId: ID!) {
    updateDecision(id: $id, data: { forums: [$forumId] }) {
      data { id }
    }
  }`,
  '2cGetMoneyReceivers': `query GetMoneyReceivers($id: ID!) {
    sheirut(id: $id) {
      data {
        attributes {
          iCanGetMonay {
            data { id }
          }
        }
      }
    }
  }`,
  '2aSetMoneyReceivers': `mutation SetMoneyReceivers($id: ID!, $userIds: [ID]) {
    updateSheirut(id: $id, data: { iCanGetMonay: $userIds }) {
      data { id }
    }
  }`,
  '3projectJSONQue': `query GetProjectJSON($pid: ID!) {
  project(id: $pid) {
    data {
      attributes {
        profilePic{data{attributes{url formats}}}
        user_1s{
          data{
            id
            attributes{
              telegramId
              lang 
              email
              username nameLatin nameArabic nameCyrillic nameHebrew
              noMail
              machshirs{data{id attributes{jsoni}}}
            }
          }
        }
       }
    }
  }
}
`,
  '4crtask': `mutation CreateAct($pendm:ID ,$open_mission:ID,$dateS:DateTime, $dateF:DateTime,$myIshur:Boolean ,$shem: String,$des:String,$link:String, $pid : ID, $askId: ID, $assignedId:[ID], $mbId: [ID] , $publishedAt: DateTime)
                        { createAct(
      data: {project:$pid,
             des: $des,
             my: $assignedId,
             shem: $shem,
             vali: $askId,
             mesimabetahaliches: $mbId,
             link: $link,
             publishedAt:$publishedAt,
             myIshur:$myIshur,
             dateF:$dateF,
             dateS:$dateS,
             pendm:$pendm,
             open_mission:$open_mission
                  }
    
  ) {data{id attributes{ shem my {data{id}}}}}
}
`,
  '5crratson': `mutation CreateRatson($logo:ID ,
                                      $startDate:DateTime,
                                       $finnishDate:DateTime,
                                       $fulfilled:Boolean,
                                       $name: String,
                                       $des:String,
                                       $allowJoin : Boolean,
                                       $vallues: [ID],
                                       $longDes:String,
                                       $bounti: Boolean,
                                       $totalbounti: Float,
                                       $users_permissions_users: [ID],
                                       $missions:[ID],
                                       $mashaabims:[ID],
                                       $link: String,
                                       $publishedAt: DateTime,
                                       $status_ratson: ENUM_RATSON_STATUS_RATSON,
                                       $access_mode: ENUM_RATSON_ACCESS_MODE,
                                       $categories: [ID],
                                       $sub_category: String,
                                       $language: String,
                                       $lat: Float,
                                       $lng: Float,
                                       $radius: Long,
                                       $location_hint: String,
                                       $frequency: String,
                                       $isOnline: Boolean,
                                       $age_group: String,
                                       $ai_meta: JSON,
                                       $chat_forum: ID,
                                       $process: ID,
                                       $joinKind: ENUM_RATSON_JOINKIND,
                                       $minJoiners: Int,
                                       $maxJoiners: Int,
                                       $joinDeadline: DateTime,
                                       $share_status: ENUM_RATSON_SHARE_STATUS,
                                       $extracted_missions: [ComponentNewExtractedMissionsInput],
                                       $extracted_resources: [ComponentNewExtractedResourcesInput])
                        { createRatson(
      data: {startDate:$startDate,
             desc: $des,
             longDes: $longDes,
             name: $name,
             link:$link,
             fulfilled: $fulfilled,
             logo: $logo,
             publishedAt:$publishedAt,
             allowJoin:$allowJoin,
             finnishDate:$finnishDate,
             vallues:$vallues,
             bounti:$bounti,
             totalbounti:$totalbounti,
             users_permissions_users:$users_permissions_users,
             missions: $missions,
             mashaabims:$mashaabims,
             status_ratson: $status_ratson,
             access_mode: $access_mode,
             categories: $categories,
             sub_category: $sub_category,
             language: $language,
             lat: $lat,
             lng: $lng,
             radius: $radius,
             location_hint: $location_hint,
             frequency: $frequency,
             isOnline: $isOnline,
             age_group: $age_group,
             ai_meta: $ai_meta,
             chat_forum: $chat_forum,
             process: $process,
             joinKind: $joinKind,
             minJoiners: $minJoiners,
             maxJoiners: $maxJoiners,
             joinDeadline: $joinDeadline,
             share_status: $share_status,
             extracted_missions: $extracted_missions,
             extracted_resources: $extracted_resources
                  }

  ) {data{id}}
}`,
  '6addTelegram': `mutation UpdateUsersPermissionsUser($telegramId:String ,
                                      $uid:ID!,
                                  )
                        { updateUsersPermissionsUser(
                          id:$uid
      data: {
        telegramId:$telegramId
                  }
    
  ) {data{id}}
}`,
  '7getTelegramIds': `query GetTelegramIds {
        usersPermissionsUsers{
          data{
            id
            attributes{
              username nameLatin nameArabic nameCyrillic nameHebrew
              telegramId
              lang 
            }
          }
        }
       }
`,
  '8getMissionsOnProgress': `query GetMissionsOnProgress($id: ID!) {
        usersPermissionsUser(id: $id) {
          data{
            id
            attributes{
              username nameLatin nameArabic nameCyrillic nameHebrew
              telegramId
              lang 
              mesimabetahaliches(filters:{ and: [ { finnished:{ne: true },forappruval: { ne: true } }, ${NOT_ARCHIVED} ] }) {data{id
               attributes{name stname timer howmanyhoursalready hoursassinged perhour baseRate
              users_permissions_user{data{id}}
              acts{data{id attributes{shem myIshur link hashivut valiIshur des dateF dateS status naasa}}}
               activeTimer{data{id
                attributes{start totalHours rate timers{start stop} acts{data{id}} isActive saved saveText saveLinks
                timegrama{data{id attributes{date done}}}
                saveFiles{data{id attributes{url name mime size}}}}}}
                project{data{id attributes{projectName profilePic{data{attributes{formats url}}}}}} }}}
            }
          }
        }
       }
`,
  // The clock and the name of each mission in progress — what the browser
  // extension's timer button shows (/api/timer-widget). It asks every minute
  // while a clock runs, and 8getMissionsOnProgress answers with every task,
  // person, picture and file of every mission: ~110 KB read to show ~9.
  // Same rows, same field names, so $lib/timers/widget reads either.
  'myMissionClocks': `query MyMissionClocks($id: ID!) {
    usersPermissionsUser(id: $id) {
      data {
        id
        attributes {
          mesimabetahaliches(filters: { and: [ { finnished: { ne: true }, forappruval: { ne: true } }, ${NOT_ARCHIVED} ] }) {
            data {
              id
              attributes {
                name
                activeTimer { data { id attributes { start totalHours isActive saved timers { start stop } } } }
                project { data { id attributes { projectName } } }
              }
            }
          }
        }
      }
    }
  }`,
  '9startTimer': `mutation StartTimer($x: Float, $stname: String, $mId: ID!)
                        { 
 updateMesimabetahalich(
  id: $mId
  data: {
 stname: $stname,
 timer: $x
  }
 ) {data{id attributes{ stname timer}}}
 }`,
  '10stopTimer': `mutation StopTimer($mId: ID!, $stname: String, $x: Float){
 updateMesimabetahalich(
  id: $mId
  data: {
 stname: $stname,
 timer: $x
  }
 ) {data{id attributes{ stname timer}}}
 }`,
  '11saveTimer': `mutation SaveTimer( $mId: ID!, $stname: String, $x: Float,$howmanyhoursalready: Float){
 updateMesimabetahalich(
  id: $mId
  data: {
 howmanyhoursalready:$howmanyhoursalready,
 stname: $stname,
 timer: $x,
 activeTimer:null
  }
 ) {data{id attributes{ stname timer}}}
 }`,
  '12mission': `query GetMissions {
         missions {data{id attributes{
                        descrip   missionName 
                            } }}
       }
`,
  '13missionById': `query GetMissionsByid($ids:[ID]) {
         missions(filters: {id:{in: $ids}}) {data{id attributes{
                        descrip   missionName 
                            } }}
       }
`,
  "15createPgishauser": `mutation CreatePgishauser($id: ID!) {
  createPgishauser(data: {users_permissions_user: $id}) {data{id}}
}`, '16createPgisha': `mutation CreatePgisha($ids: [ID],$name: String, $desc: String,$pendIds:[ID]) {
  createPgisha(data: {pgishausers: $ids,pgishauserpends:$pendIds, name: $name, desc: $desc}) {data{id}}
}` , '17getUsers': `query GetUsers {
  usersPermissionsUsers{
    data{
      id
      attributes{
        username nameLatin nameArabic nameCyrillic nameHebrew
        lang 
      }
    }
  }
 }
`,

  // ── Meeting participant selection (privacy-preserving) ─────────────────────
  // Co-members: the users the current user shares at least one project with.
  // Used to populate the "add participants" dropdown so it never exposes the
  // whole user base — only people you already collaborate with.
  '170getMyCoMembers': `query GetMyCoMembers($uid: ID!) {
  usersPermissionsUser(id: $uid) {
    data {
      id
      attributes {
        username nameLatin nameArabic nameCyrillic nameHebrew
        projects_1s {
          data {
            id
            attributes {
              projectName
              user_1s {
                data {
                  id
                  attributes { username nameLatin nameArabic nameCyrillic nameHebrew }
                }
              }
            }
          }
        }
      }
    }
  }
}`,

  // Exact lookup used when inviting someone who is NOT a co-member: the inviter
  // must know the person's full username or email. Matches are exact (eq), so
  // this can't be used to enumerate/guess users. Returns minimal fields only.
  '171findUserByExact': `query FindUserByExact($q: String!) {
  usersPermissionsUsers(
    filters: { or: [ { username: { eq: $q } }, { email: { eq: $q } } ] }
    sort: ["id:asc"]
    pagination: { limit: 1 }
  ) {
    data {
      id
      attributes { username nameLatin nameArabic nameCyrillic nameHebrew }
    }
  }
}`,

  "18createNewMeeting": `mutation CreateNewMeeting( $outpot: String, $name: String,$publishedAt:DateTime) {
  createPgisha(data: 
    {name: $name, desc: $outpot,publishedAt:$publishedAt})
     {data{id}}
  }`,
  "19CreatePendMeeting": `mutation CreatePgishauserPend($id: ID!,$pgishaId:ID) {
  createPgishauserpend(data: {users_permissions_user: $id,pgisha: $pgishaId}) {data{id}}
  }`,
  "20CreateUserMeeting": `mutation CreateUserMeeting($id: ID!,$pgishaId:[ID],$uid:String,$publishedAt:DateTime) {
  createPgishauser(data: {users_permissions_user: $id,pgishas: $pgishaId,uid:$uid,
               publishedAt:$publishedAt
}) {data{id}}
  }`,
  '21createMission': `mutation CreateMission($descrip: String, $missionName: String, $publishedAt: DateTime, $skills: [ID], $tafkidims: [ID]) {
  createMission(data: {descrip: $descrip, missionName: $missionName, publishedAt: $publishedAt, skills: $skills, tafkidims: $tafkidims}) {data{id}}
  }`,
  '22setOnline': `mutation SetOnline($id:ID!,$online:Boolean,$until:DateTime) {
    updatePgishauser(id: $id, data: {available: $online, availableUntil: $until}){
      data{id attributes{available availableUntil}}}
  }`,
  // Availability rows to sweep: on and past their availableUntil, or on with
  // none at all (set before the auto-off existed). Read by /api/cron/availability.
  'availabilityToExpire': `query AvailabilityToExpire($now: DateTime!) {
    pgishausers(
      filters: { available: { eq: true }, or: [{ availableUntil: { lte: $now } }, { availableUntil: { null: true } }] }
      pagination: { limit: 500 }
    ) {
      data {
        id
        attributes {
          availableUntil
          users_permissions_user { data { id attributes { lang } } }
          pgishas { data { id } }
        }
      }
    }
  }`,
  "23myUserMeeting": `query GetMyUserMeeting($id: ID!) {
    pgishausers(filters: {users_permissions_user: {id: {eq: $id}}}) {
      data {
        id
        attributes {
          available
          availableUntil
          readyForStart
          uid
          users_permissions_user {
            data {
              id
              attributes {
                username nameLatin nameArabic nameCyrillic nameHebrew
              }
            }
          }
          # An archived meeting is off every list (leaveMeeting). A bare ne alone
          # would also drop rows from before the field existed (NULL).
          pgishas(filters: { or: [{ archived: { null: true } }, { archived: { eq: false } }] }) {
            data {
              id
              attributes {
                name
                isLive
                available
                pendingStart
                publishedAt
                pgishausers {
                  data {
                    id
                    attributes {
                      available
                      readyForStart
                      users_permissions_user {
                        data {
                          id
                          attributes {
                            username nameLatin nameArabic nameCyrillic nameHebrew
                            profilePic { data { attributes { url } } }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }`,
  '24userJSONQue': `query GetUserJSON($uid: ID!) {	
  usersPermissionsUser(id: $uid) {
   data{
            id
            attributes{
              telegramId
              lang 
              email
              noMail
              username nameLatin nameArabic nameCyrillic nameHebrew
              machshirs{data{id attributes{jsoni}}}
            }
          }
}
}`,
  '25UserArr1': `query GetUserArr1($uid: ID!) {	
  usersPermissionsUser(id: $uid) {
   data{
            id
            attributes{
              arr1
              arrdate
               }
          }
}
}`,
  '26addUserArr1': `mutation AddUserArr1($uid: ID!, $arr: JSON, $arrDate: DateTime) {
  updateUsersPermissionsUser(id: $uid, data: { arr1: $arr, arrdate: $arrDate}) 
  {data{id}}
}`,
  '27getFiniApp': `query GetFiniApp($id: ID!) {
    finiapruval(id: $id) {
      data {
        id
        attributes {
          missname archived createdAt month noofhours perhour why iskvua isTimerSave
          vots { id what why order zman users_permissions_user { data { id } } }
          users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          project { data { id attributes { projectName } } }
          mesimabetahalich { data { id } }
          timegrama { data { id attributes { date done } } }
        }
      }
    }
}`,
  "27GetOpenMissionsRegTr": `query GetOpenMissionsRegTr($start: Int, $limit: Int)
{  openMissions(filters: { and: [ { or: [{ source: { null: true } }, { source: { ne: "selfNomination" } }] }, ${NOT_ARCHIVED} ] }, pagination: { start: $start, limit: $limit }) {
    data{
      id 
      attributes{ 
        sqadualed
        archived
        users{data{id}}
        project {data{ id attributes{ projectName user_1s{data{id}} restime timeToP profilePic {data{ attributes{url  }}}}}}
        tafkidims {data{attributes{roleDescription localizations{data{attributes{ roleDescription }}}}}}
        skills {data{attributes{skillName localizations{data{attributes{skillName }}}}}}
        descrip
        hearotMeyuchadot
        name dates iskvua
        work_ways {data{attributes{workWayName localizations{data{attributes{workWayName }}}}}}
        noofhours perhour   
      }
    }
    meta {
      pagination {
        total
        pageSize
        page
        pageCount
      }
    }
  }
}`,
  "28GetOpenMissionsReg": `query GetOpenMissionsReg($start: Int, $limit: Int)
{  openMissions(filters: { and: [ { or: [{ source: { null: true } }, { source: { ne: "selfNomination" } }] }, ${NOT_ARCHIVED} ] }, pagination: { start: $start, limit: $limit }) {
    data{
      id 
      attributes{ 
        sqadualed
        archived
        users{data{id}}
        project {data{ id attributes{ projectName user_1s{data{id}} restime timeToP profilePic {data{ attributes{url  }}}}}}
        tafkidims {data{attributes{roleDescription}}}
        skills {data{attributes{skillName}}}
        descrip
        hearotMeyuchadot
        name dates iskvua
        work_ways {data{attributes{workWayName}}}
        noofhours perhour   
      }
    }
    meta {
      pagination {
        total
        pageSize
        page
        pageCount
      }
    }
  }
}`,
  "29GetOpenMissionsNonregTr": `query GetOpenMissionsNonregTr($start: Int, $limit: Int)
{  openMissions(filters: { and: [ { or: [{ source: { null: true } }, { source: { ne: "selfNomination" } }] }, ${NOT_ARCHIVED} ] }, pagination: { start: $start, limit: $limit }) {
    data{
      id
      attributes{ 
        descrip
        archived noofhours perhour iskvua sqadualed dates
        tafkidims {data{attributes{roleDescription localizations{data{attributes{ roleDescription }}}}}}
        skills {data{attributes{skillName localizations{data{attributes{skillName }}}}}}
        work_ways {data{attributes{workWayName localizations{data{attributes{workWayName }}}}}}
        name project {data{ id attributes{ projectName profilePic {data{ attributes{url  }}}}}}
      }
    }
    meta {
      pagination {
        total
        pageSize
        page
        pageCount
      }
    }
  }
}`,
  "30GetOpenMissionsNonreg": `query GetOpenMissionsNonreg($start: Int, $limit: Int)
{  openMissions(filters: { and: [ { or: [{ source: { null: true } }, { source: { ne: "selfNomination" } }] }, ${NOT_ARCHIVED} ] }, pagination: { start: $start, limit: $limit }) {
    data{
      id
      attributes{ 
        descrip
        archived noofhours perhour iskvua sqadualed dates
        tafkidims {data{attributes{roleDescription}}}
        skills {data{attributes{skillName}}}
        work_ways {data{attributes{workWayName}}}
        name project {data{ id attributes{ projectName profilePic {data{ attributes{url  }}}}}}
      }
    }
    meta {
      pagination {
        total
        pageSize
        page
        pageCount
      }
    }
  }
}`,
  "31updateTask": `mutation UpdateTask($id: ID!,$myIshur: Boolean,$valiIshur: Boolean, $isAssigned: Boolean, $uid: [ID], $mesimabetahaliches: [ID], $naasa: Boolean, $status: Int) {
     updateAct(id: $id,
      data: {
             isAssigned: $isAssigned,
             myIshur: $myIshur,
             valiIshur: $valiIshur,
              my:$uid,
              mesimabetahaliches: $mesimabetahaliches,
              naasa: $naasa,
              status: $status
                  }

  ) {data{id attributes{ shem my {data{id}}}}}
}`,
  "32createTimeGrama": `mutation CreateTimegrama($date: DateTime,$decision: ID,$tosplit: ID, $finiapruval: ID, $whatami: String, $ask: ID) {
  createTimegrama(data: {date: $date, whatami: $whatami, ask: $ask, finiapruval: $finiapruval,decision:$decision,tosplit:$tosplit}) {
    data {
      id
    }   
  }
}`,
  // $rate stamps the mission's hourly value onto the timer at the moment the
  // work starts, so an approved change to that value later cannot re-price
  // hours that were worked under the old one (src/lib/timers/rate.ts).
  '33CreateTimer': `
        mutation CreateTimer($missionId: ID!, $start: DateTime!, $userId: ID!, $projectId: ID!, $rate: Float) {
          createTimer(
            data: {
              activeMesimabetahalich: $missionId,
              mesimabetahalich: $missionId,
              users_permissions_user: $userId,
              project: $projectId,
              start: $start,
              rate: $rate,
              isActive: true,
              totalHours: 0,
              timers: [{ start: $start }]
            }
          ) {
            data {
              id
              attributes {
              start totalHours rate timers{start stop} acts{data{id}} isActive saved
              }
            }
          }
        }
      `,
  // A timer for hours typed in by hand: created already stopped and empty, in
  // one write. It used to be a `33CreateTimer` + stop pair, and when the stop
  // was lost to a flaky Strapi the "manual" timer was left running for real.
  '33CreateManualTimer': `
        mutation CreateManualTimer($missionId: ID!, $start: DateTime!, $userId: ID!, $projectId: ID!, $rate: Float) {
          createTimer(
            data: {
              activeMesimabetahalich: $missionId,
              mesimabetahalich: $missionId,
              users_permissions_user: $userId,
              project: $projectId,
              start: $start,
              rate: $rate,
              isActive: false,
              totalHours: 0,
              timers: []
            }
          ) {
            data {
              id
              attributes {
              start totalHours rate timers{start stop} acts{data{id}} isActive saved
              }
            }
          }
        }
      `,
  // `saveLinks` / `saveFiles` are the evidence that rides with `saveText`: the
  // member's own account of a stretch of work is often a link (a PR, a doc, a
  // design) or a file, not only a sentence. Both are optional variables — an
  // absent one leaves what is stored alone, so an edit that only touches the
  // note cannot wipe the attachments (and vice versa).
  '34UpdateTimer': `
      mutation UpdateTimer($saved: Boolean,$timerId: ID!,$tasks: [ID], $newStart: DateTime , $timers:[ComponentNewTimesInput], $totalHours:Float, $isActive: Boolean, $saveText: String, $saveLinks: String, $saveFiles: [ID]) {
        updateTimer(id: $timerId,
          data: {
            saved: $saved,
            start: $newStart,
            isActive: $isActive,
            timers: $timers,
            totalHours: $totalHours,
            acts: $tasks,
            saveText: $saveText,
            saveLinks: $saveLinks,
            saveFiles: $saveFiles
          }
        ) {
          data {
            id
            attributes {
             start totalHours rate timers{start stop} acts{data{id}} isActive saved saveText saveLinks
             saveFiles{data{id attributes{url name mime size}}}
            }
          }
        }
      }
    `,
  "35updateTimeGrama": `mutation UpdateTimegrama($date: DateTime,$done: Boolean, $id: ID!) {
  updateTimegrama(id: $id, data: {date: $date, done: $done}) {
    data {
      id
    }   
  }
}`,
  '36getMissionTimer': `query GetMissionTimer($missionId: ID!) {
  mesimabetahalich(id: $missionId) {
    data {
      id
      attributes {
        name
        # saveTimer files this month's share onto the counter, so it has to read
        # the counter it is adding to - without it the bot's save reset the
        # mission's monthly hours to just the session that was being saved.
        howmanyhoursalready
         users_permissions_user{data{id}}
         project{data{id}}
        activeTimer {
          data {
            id
            attributes {
              start
              totalHours
              timers {
                start
                stop
              }
              acts {
                data {
                  id
                }
              }
              isActive
              saved
              saveText
              saveLinks
              saveFiles { data { id attributes { url name mime size } } }
            }
          }
        }
      }
    }
  }
}
`,
  // A member's own timers, for "my month" (/me/calendar, docs/inprogress/PLAN_MY_MONTH.md).
  // Newest first and with a limit of its own: Strapi's default is 250 rows in no order,
  // so a busy member's latest work was the part that went missing.
  // Self-only: `id` is pinned to the caller in guards.js.
  '37getUserTimers': `query GetUserTimers($id: ID!) {
  usersPermissionsUser(id: $id) {
    data{
      id
      attributes{
       timers(sort: ["createdAt:desc"], pagination: { limit: 2000 }){
        data{
          id
          attributes{
          start finnish totalHours rate isActive saved saveText saveLinks
          timers{start stop}
          acts(pagination: { limit: 20 }){data{id attributes{shem}}}
          finiapruvals(pagination: { limit: 20 }){data{id attributes{archived}}}
          mesimabetahalich{data{id
         attributes{name perhour howmanyhoursalready hoursassinged
}}}
          project{data{id attributes{projectName currencyCode profilePic{data{attributes{formats url}}}}}} 
          }
          }
       }
        lang 
        
      }
    }
  }
 }
`,
  '38getProjectTimers': `query GetProjectTimers($id: ID!) {
  project(id: $id) {
    data{
      id
      attributes{
       timers{
        data{
          id
          attributes{
          start totalHours timers{start stop} isActive saved saveText saveLinks
          saveFiles{data{id attributes{url name mime size}}}
          acts{data{id attributes{
                  shem
                  } }}
          mesimabetahalich{data{id
         attributes{
           name  
           howmanyhoursalready 
           hoursassinged
           users_permissions_user{
             data{
               id
             }
           }
         }
       }}
          }
          }
       }        
      }
    }
  }
 }
`,
  // ── Consensus / Negotiation qids ──────────────────────────────────────────
  // Note: voters is a JSON field (array of voter-ids), not a relation.
  // New fields added in Strapi migration: visibility, shareToken, isLocal,
  // scaleMin, scaleMax, places (→Cuntry), isAnchor, pole, kind,
  // relativePlacement, authorExternalId, authorType on Position,
  // and the Argument content-type.

  '39GetNegotiation': `
    query GetNegotiation($id: ID!) {
      negotiation(id: $id) {
        data {
          id
          attributes {
            topic
            description
            status
            maxRounds
            currentRound
            visibility
            shareToken
            isLocal
            scaleMin
            scaleMax
            sourceType
            sourceId
            sourceMeta
            cuntries {
              data {
                id
                attributes { name }
              }
            }
            ownerExternalId
            creator {
              data {
                id
                attributes {
                  username nameLatin nameArabic nameCyrillic nameHebrew
                  email
                }
              }
            }
            positions {
              data {
                id
                attributes {
                  heading
                  description
                  aiMeta
                  author {
                    data {
                      id
                      attributes {
                        username nameLatin nameArabic nameCyrillic nameHebrew
                        email
                      }
                    }
                  }
                  authorEmail
                  authorExternalId
                  authorType
                  votes
                  voters
                  location
                  intensity
                  tags
                  order
                  isAnchor
                  pole
                  kind
                  relativePlacement
                  selfPlacement
                }
              }
            }
            participants {
              data {
                id
                attributes {
                  username nameLatin nameArabic nameCyrillic nameHebrew
                  email
                }
              }
            }
          }
        }
      }
    }
  `,

  // arg: { uid } — pinned to the caller in guards.js. The consensus site's
  // local map opens on the places a member belongs to: the countries on their
  // account and the ones they picked when signing the agreement (their chezin).
  // For a signed-in member only, asked with the service token (OWN_ROWS_BY_SERVICE
  // in +server.js): a charter signatory's countries come from the `country`
  // cookie that /api/chezin leaves on .1lev1.com.
  'ConsensusMyPlaces': `
    query ConsensusMyPlaces($uid: ID!) {
      usersPermissionsUser(id: $uid) {
        data {
          id
          attributes {
            cuntries { data { id attributes { name } } }
            chezin {
              data {
                id
                attributes { countries { data { id attributes { name } } } }
              }
            }
          }
        }
      }
    }
  `,

  // arg: { topic, description, maxRounds, status, currentRound, createdBy,
  //        createdByEmail, ownerExternalId, visibility, shareToken, isLocal,
  //        placeIds, sourceType, sourceId, sourceMeta, publishedAt }
  // sourceType/sourceId/sourceMeta tie a bridge discussion to a main-app object
  // (pmash / mission negotiation card) — see consensus1lev1 main-repo-bridge-spec.
  // Registered users only (no service token).
  '40CreateNegotiation': `
    mutation CreateNegotiation(
      $topic: String!,
      $description: String,
      $status: ENUM_NEGOTIATION_STATUS,
      $maxRounds: Int,
      $currentRound: Int,
      $createdBy: ID,
      $createdByEmail: String,
      $ownerExternalId: String,
      $visibility: ENUM_NEGOTIATION_VISIBILITY,
      $shareToken: String,
      $isLocal: Boolean,
      $placeIds: [ID],
      $sourceType: String,
      $sourceId: String,
      $sourceMeta: JSON,
      $publishedAt: DateTime
    ) {
      createNegotiation(data: {
        topic: $topic,
        description: $description,
        status: $status,
        maxRounds: $maxRounds,
        currentRound: $currentRound,
        creator: $createdBy,
        createdByEmail: $createdByEmail,
        ownerExternalId: $ownerExternalId,
        visibility: $visibility,
        shareToken: $shareToken,
        isLocal: $isLocal,
        cuntries: $placeIds,
        sourceType: $sourceType,
        sourceId: $sourceId,
        sourceMeta: $sourceMeta,
        publishedAt: $publishedAt
      }) {
        data {
          id
          attributes {
            topic
            shareToken
          }
        }
      }
    }
  `,

  // arg: { negotiationId, heading, description, author (ID), authorEmail,
  //        location, order, intensity, votes, voters (JSON), aiMeta, tags,
  //        kind, pole, isAnchor, relativePlacement, publishedAt,
  //        __identity (service path only — injected by server) }
  // Server injects authorEmail/authorExternalId/authorType from __identity for service calls.
  '41CreatePosition': `
    mutation CreatePosition(
      $negotiationId: ID!,
      $heading: String!,
      $description: String,
      $author: ID,
      $authorEmail: String,
      $authorExternalId: String,
      $authorType: ENUM_POSITION_AUTHORTYPE,
      $location: Float,
      $order: Int,
      $intensity: Int,
      $votes: Int,
      $voters: JSON,
      $aiMeta: JSON,
      $tags: JSON,
      $kind: ENUM_POSITION_KIND,
      $pole: ENUM_POSITION_POLE,
      $isAnchor: Boolean,
      $relativePlacement: JSON,
      $publishedAt: DateTime
    ) {
      createPosition(data: {
        negotiation: $negotiationId,
        heading: $heading,
        description: $description,
        author: $author,
        authorEmail: $authorEmail,
        authorExternalId: $authorExternalId,
        authorType: $authorType,
        location: $location,
        order: $order,
        intensity: $intensity,
        votes: $votes,
        voters: $voters,
        aiMeta: $aiMeta,
        tags: $tags,
        kind: $kind,
        pole: $pole,
        isAnchor: $isAnchor,
        relativePlacement: $relativePlacement,
        publishedAt: $publishedAt
      }) {
        data {
          id
          attributes {
            heading
            description
            votes
            voters
            location
            order
            kind
            pole
            isAnchor
            authorType
            authorExternalId
          }
        }
      }
    }
  `,

  // Editing only (heading / description / location / selfPlacement by registered owner via JWT).
  // Voting (support: true) is intercepted by +server.js and handled server-side
  // with idempotent read-then-write logic — the qid string is never sent to Strapi.
  // selfPlacement: author's manual self-placement on 0..100 axis (AI hint, not displayed location).
  // location: derived value computed by consensus from clauses, written back via this qid.
  '42UpdatePosition': `
    mutation UpdatePosition($id: ID!, $heading: String, $description: String, $location: Float, $selfPlacement: Int) {
      updatePosition(id: $id, data: {
        heading: $heading,
        description: $description,
        location: $location,
        selfPlacement: $selfPlacement
      }) {
        data {
          id
          attributes {
            heading
            description
            location
            selfPlacement
            votes
            voters
          }
        }
      }
    }
  `,

  // ── New consensus qids ────────────────────────────────────────────────────

  // arg: { token }  — accessible to guests via share-link
  'GetNegotiationByToken': `
    query GetNegotiationByToken($token: String!) {
      negotiations(filters: { shareToken: { eq: $token } }) {
        data {
          id
          attributes {
            topic
            description
            status
            maxRounds
            currentRound
            visibility
            shareToken
            isLocal
            scaleMin
            scaleMax
            sourceType
            sourceId
            sourceMeta
            cuntries { data { id attributes { name } } }
            creator { data { attributes { username nameLatin nameArabic nameCyrillic nameHebrew email } } }
            positions {
              data {
                id
                attributes {
                  heading
                  description
                  aiMeta
                  authorEmail
                  authorExternalId
                  authorType
                  votes
                  voters
                  location
                  intensity
                  order
                  isAnchor
                  pole
                  kind
                  relativePlacement
                }
              }
            }
            participants { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew email } } }
          }
        }
      }
    }
  `,

  // arg: { sourceType, sourceId }  — find the bridge discussion for a main-app
  // object (a pmash / mission negotiation card). Registered users only: this qid
  // is intentionally NOT added to CONSENSUS_QIDS, so it runs on the caller's own
  // JWT and Strapi enforces access (no guest/charter service path). Returns the
  // most recent match (limit 1). See consensus1lev1 main-repo-bridge-spec §2.3.
  'GetNegotiationBySource': `
    query GetNegotiationBySource($sourceType: String!, $sourceId: String!) {
      negotiations(
        filters: { sourceType: { eq: $sourceType }, sourceId: { eq: $sourceId } }
        sort: ["createdAt:desc"]
        pagination: { limit: 1 }
      ) {
        data {
          id
          attributes {
            topic
            description
            status
            maxRounds
            currentRound
            visibility
            shareToken
            isLocal
            scaleMin
            scaleMax
            sourceType
            sourceId
            sourceMeta
            cuntries { data { id attributes { name } } }
            creator { data { attributes { username nameLatin nameArabic nameCyrillic nameHebrew email } } }
            positions {
              data {
                id
                attributes {
                  heading
                  description
                  aiMeta
                  authorEmail
                  authorExternalId
                  authorType
                  votes
                  voters
                  location
                  intensity
                  order
                  isAnchor
                  pole
                  kind
                  relativePlacement
                }
              }
            }
            participants { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew email } } }
          }
        }
      }
    }
  `,

  // arg: { id, resolution, status } — "sign" the bridge decision: persist the
  // agreed outcome on the Negotiation itself so every member sees it from the
  // source card (haluka / negoPend / …), not only whoever clicked the return
  // link. Registered users only: intentionally NOT in CONSENSUS_QIDS, so it
  // runs on the caller's own JWT and Strapi enforces access (requires the
  // authenticated role to have `update` on Negotiation). Requires the new
  // `resolution` (JSON) field on Negotiation — see consensus1lev1
  // main-repo-return-spec.md.
  '43SetNegotiationResolution': `
    mutation SetNegotiationResolution($id: ID!, $resolution: JSON, $status: ENUM_NEGOTIATION_STATUS) {
      updateNegotiation(id: $id, data: { resolution: $resolution, status: $status }) {
        data {
          id
          attributes {
            resolution
            status
          }
        }
      }
    }
  `,

  // arg: { sourceType, sourceId } — read back the signed decision for a bridged
  // main-app object. Same lookup key and access rules as GetNegotiationBySource
  // (registered only, most recent match). Kept separate from the existing read
  // qids so they keep working until the `resolution` field exists in Strapi.
  'GetNegotiationResolutionBySource': `
    query GetNegotiationResolutionBySource($sourceType: String!, $sourceId: String!) {
      negotiations(
        filters: { sourceType: { eq: $sourceType }, sourceId: { eq: $sourceId } }
        sort: ["createdAt:desc"]
        pagination: { limit: 1 }
      ) {
        data {
          id
          attributes {
            topic
            status
            shareToken
            resolution
          }
        }
      }
    }
  `,

  // arg: { placeId }
  'ListLocalNegotiations': `
    query ListLocalNegotiations($placeId: ID!) {
      negotiations(filters: {
        cuntries: { id: { eq: $placeId } },
        visibility: { in: ["local", "unlisted"] }
      }) {
        data {
          id
          attributes {
            topic
            description
            currentRound
            maxRounds
            visibility
            shareToken
            positions { data { id } }
          }
        }
      }
    }
  `,

  // arg: { positionId }
  'ListArguments': `
    query ListArguments($positionId: ID!) {
      arguments(
        filters: { position: { id: { eq: $positionId } } },
        sort: ["votes:desc"]
      ) {
        data {
          id
          attributes {
            body
            stance
            votes
            voters
            authorName
            authorType
            createdAt
          }
        }
      }
    }
  `,

  // arg: { negotiationId, positionId, stance, body, publishedAt,
  //        __identity (server injects authorName/Email/ExternalId/Type) }
  'CreateArgument': `
    mutation CreateArgument(
      $negotiationId: ID!,
      $positionId: ID!,
      $stance: ENUM_ARGUMENT_STANCE!,
      $body: String!,
      $authorName: String,
      $authorEmail: String,
      $authorExternalId: String,
      $authorType: ENUM_ARGUMENT_AUTHORTYPE,
      $publishedAt: DateTime
    ) {
      createArgument(data: {
        negotiation: $negotiationId,
        position: $positionId,
        stance: $stance,
        body: $body,
        authorName: $authorName,
        authorEmail: $authorEmail,
        authorExternalId: $authorExternalId,
        authorType: $authorType,
        votes: 0,
        voters: [],
        publishedAt: $publishedAt
      }) {
        data {
          id
          attributes {
            body
            stance
            votes
            voters
            authorName
            authorType
          }
        }
      }
    }
  `,

  // Voting (support: true) intercepted by server for idempotent handling.
  // Editing (body update) uses this qid directly — not in consensus spec yet.
  'UpdateArgument': `
    mutation UpdateArgument($id: ID!, $body: String) {
      updateArgument(id: $id, data: { body: $body }) {
        data {
          id
          attributes { votes voters body }
        }
      }
    }
  `,

  // ── Issue / Clause qids (spec 2.0) ────────────────────────────────────────

  // arg: { negotiationId }
  'ListIssues': `
    query ListIssues($negotiationId: ID!) {
      issues(
        filters: { negotiation: { id: { eq: $negotiationId } } }
        sort: ["order:asc"]
      ) {
        data {
          id
          attributes {
            title
            order
            origin
          }
        }
      }
    }
  `,

  // arg: { negotiationId }
  // Returns all clauses for a negotiation. Filter by positionId client-side if needed.
  'ListClauses': `
    query ListClauses($negotiationId: ID!) {
      clauses(
        filters: { negotiation: { id: { eq: $negotiationId } } }
      ) {
        data {
          id
          attributes {
            body
            stanceValue
            origin
            confirmedByAuthor
            position { data { id } }
            issue { data { id attributes { title } } }
          }
        }
      }
    }
  `,

  // ── MCP consensus tools (src/mastra/tools/consensusTools.ts) ─────────────
  // Server-only (serviceAdmin): one discussion with everything the access rule
  // in $lib/consensus/discussion needs — creator, visibility, share token,
  // bridge source, every opinion's author — plus its issues and clauses. The
  // tools never return the token or the authors to anyone the rule refuses.
  'mcpConsensusDiscussion': `
    query McpConsensusDiscussion($id: ID!) {
      negotiation(id: $id) {
        data { id attributes { ${MCP_CONSENSUS_DISCUSSION_FIELDS} } }
      }
    }
  `,
  // arg: { token } — the same, found by the share token of its link.
  'mcpConsensusDiscussionByToken': `
    query McpConsensusDiscussionByToken($token: String!) {
      negotiations(filters: { shareToken: { eq: $token } }, sort: ["id:asc"], pagination: { limit: 1 }) {
        data { id attributes { ${MCP_CONSENSUS_DISCUSSION_FIELDS} } }
      }
    }
  `,
  // arg: { uid, uidStr } — discussions the caller opened or wrote an opinion in.
  // Bridged ones (a rikma proposal's mediation) are left out: they are reached
  // from their card. `uidStr` is the same id as a string (authorExternalId).
  'mcpMyConsensusDiscussions': `
    query McpMyConsensusDiscussions($uid: ID!, $uidStr: String!) {
      negotiations(
        filters: {
          and: [
            { or: [{ creator: { id: { eq: $uid } } }, { positions: { authorExternalId: { eq: $uidStr } } }] },
            { or: [{ sourceType: { null: true } }, { sourceType: { eq: "" } }] }
          ]
        }
        sort: ["updatedAt:desc"]
        pagination: { limit: 50 }
      ) {
        data {
          id
          attributes {
            topic
            status
            visibility
            shareToken
            currentRound
            maxRounds
            updatedAt
            creator { data { id } }
            positions(pagination: { limit: 100 }) { data { id } }
            issues(pagination: { limit: 100 }) { data { id } }
          }
        }
      }
    }
  `,

  // arg: { negotiationId, title, order, origin, publishedAt }
  // origin: "ai" (AI-identified) | "human" (user-added manually)
  'CreateIssue': `
    mutation CreateIssue(
      $negotiationId: ID!,
      $title: String!,
      $order: Int,
      $origin: ENUM_ISSUE_ORIGIN,
      $publishedAt: DateTime
    ) {
      createIssue(data: {
        negotiation: $negotiationId,
        title: $title,
        order: $order,
        origin: $origin,
        publishedAt: $publishedAt
      }) {
        data { id }
      }
    }
  `,

  // arg: { negotiationId, positionId, issueId?, body, stanceValue, origin,
  //        publishedAt, __identity (server injects authorExternalId/authorType) }
  'CreateClause': `
    mutation CreateClause(
      $negotiationId: ID!,
      $positionId: ID!,
      $issueId: ID,
      $body: String!,
      $stanceValue: Float,
      $origin: ENUM_CLAUSE_ORIGIN,
      $authorExternalId: String,
      $authorType: ENUM_CLAUSE_AUTHORTYPE,
      $publishedAt: DateTime
    ) {
      createClause(data: {
        negotiation: $negotiationId,
        position: $positionId,
        issue: $issueId,
        body: $body,
        stanceValue: $stanceValue,
        origin: $origin,
        authorExternalId: $authorExternalId,
        authorType: $authorType,
        confirmedByAuthor: false,
        publishedAt: $publishedAt
      }) {
        data { id }
      }
    }
  `,

  // arg: { id, body?, stanceValue?, issueId?, confirmedByAuthor?, __identity }
  // body/issueId: JWT-only (registered owner). stanceValue/confirmedByAuthor: author via service path.
  // Server enforces authorship on both paths (pre-fetch check in guards.js):
  // __identity.externalId on the service path, locals.uid on the JWT path.
  'UpdateClause': `
    mutation UpdateClause(
      $id: ID!,
      $body: String,
      $stanceValue: Float,
      $issueId: ID,
      $confirmedByAuthor: Boolean
    ) {
      updateClause(id: $id, data: {
        body: $body,
        stanceValue: $stanceValue,
        issue: $issueId,
        confirmedByAuthor: $confirmedByAuthor
      }) {
        data {
          id
          attributes {
            body
            stanceValue
            confirmedByAuthor
            issue { data { id } }
          }
        }
      }
    }
  `,

  // arg: {}  — returns all Cuntry records as "places". The limit is spelled out:
  // there are more than the 250 rows a list gets when it names none.
  'ListPlaces': `
    query ListPlaces {
      cuntries(sort: "id:asc", pagination: { limit: -1 }) {
        data {
          id
          attributes { name }
        }
      }
    }
  `,
  "43updateProfilePic": `
mutation UpdateProjectProfilePic($projectId: ID!, $imageId: ID!) {
  updateProject(
    id: $projectId,
    data: { profilePic: $imageId }
  ) {
    data {
      id
      attributes {
        profilePic {
          data {
            attributes {
              url
              formats
            }
          }
        }
      }
    }
  }
}
`,
  "44updateWelcomeCard": `mutation UpdateWelcomeCard($id: ID!, $clicked: Boolean!) {
  updateWelcomTop(
    id: $id,
    data: { clicked: $clicked }
  ) {
    data {
      id
      attributes {
        clicked
      }
    }
  }
}`,
  '45deleteMachshir': `mutation deleteMachshir($id: ID!) {
    deleteMachshir(id: $id) {
      data {
        id
      }
    }
  }`,
  // registerPushDevice dedupe. Not a filter on jsoni: it is jsonb in Postgres,
  // and `contains` compiles to LIKE, which jsonb has no operator for (500).
  '46getUserMachshirs': `query getUserMachshirs($uid: ID!) {
    machshirs(filters: { users_permissions_user: { id: { eq: $uid } } }, pagination: { limit: 100 }) {
      data {
        id
        attributes { jsoni archived }
      }
    }
  }`
  ,
  // registerPushDevice only — the user is bound by the action, never a param.
  '467createMachshir': `mutation createMachshir($uid: ID!, $jsoni: JSON!, $publishedAt: DateTime!) {
    createMachshir(data: { users_permissions_user: $uid, jsoni: $jsoni, publishedAt: $publishedAt }) {
      data { id }
    }
  }`,
  '47GetGiftById': `query GetGiftById($id: ID!) {
    matanot(id: $id) {
      data {
        attributes {
          name
          desc
          price
          quant
          kindOf
          archived
          publishedAt
          startDate
          finnishDate
          pic { data { attributes { url } } }
          projectcreates { data { id attributes { projectName profilePic { data { attributes { url } } } } } }
        }
      }
    }
  }`,
  '48GetServiceById': `query GetServiceById($id: ID!) {
    matanot(id: $id) {
      data {
        attributes {
          name
          pic { data { attributes { url } } }
          price
          quant
          kindOf
          desc
          publishedAt
          archived
          startDate
          finnishDate
          pricingMode
          marginPct
          estimatedPrice
          status_of_voting
          appruved
          process {
            data {
              id
              attributes {
                forums { data { id attributes { subject spec } } }
              }
            }
          }
          matanot_recipe_missions {
            data {
              id
              attributes {
                hoursPerUnit unitsPerProduct ratePerHour costShape stepCapacity mode notes
                pendm { data { id attributes { name descrip } } }
                mesimabetahalich {
                  data {
                    id
                    attributes { name howmanyhoursalready hoursassinged }
                  }
                }
              }
            }
          }
          matanot_recipe_resources {
            data {
              id
              attributes {
                quantityPerUnit pricePerUnit priceMode kindOf costShape stepCapacity mode notes
                pmash { data { id attributes { name } } }
                mashabetahalich {
                  data {
                    id
                    attributes { name 
                        pricePerUnit
                        kindOf
                        descrip
                    }
                  }
                }
              }
            }
          }
          projectcreates {
            data {
              id
              attributes {
                projectName
                currencyCode
                user_1s { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                restime
                timeToP
                profilePic { data { attributes { url } } }
                open_missions {
                  data {
                    id
                    attributes {
                      sqadualed
                      archived
                      tafkidims { data { attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
                      skills { data { attributes { skillName localizations { data { attributes { skillName } } } } } }
                      descrip
                      hearotMeyuchadot
                      name
                      dates
                      iskvua
                      work_ways { data { attributes { workWayName localizations { data { attributes { workWayName } } } } } }
                      noofhours
                      perhour
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }`,
  '49GetProjectById': `query GetProjectById($id: ID!) {
    project(id: $id) {
      data {
        attributes {
          projectName
          currencyCode
          user_1s { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
          linkToWebsite
          restime
          matanotofs{data{id attributes{name price }}}
          githublink
          codeLicense
          codeLicenseOpenYears
          codeLicenseSince
          fblink
          discordlink
          twiterlink
          vallues { data { attributes { valueName localizations { data { attributes { valueName } } } } } }
          publicDescription
          profilePic { data { attributes { url formats } } }
          # dates = the mission's end date; a guest on the public page does not see an opening past it (PLAN_CONVERSION_FUNNEL C4.4).
          open_missions(filters: { and: [{ archived: { eq: false } }, { or: [{ source: { null: true } }, { source: { ne: "selfNomination" } }] }, ${NOT_ARCHIVED} ] }) { data { id attributes { name dates } } }
          # ne:true, not eq:false - OpenMashaabim.archived is nullable (same filter as the moach open board).
          open_mashaabims(filters: { and: [{ archived: { ne: true } }, { or: [{ source: { null: true } }, { source: { ne: "selfNomination" } }] }, ${NOT_ARCHIVED} ] }, pagination: { limit: 60 }) { data { id attributes { name } } }
        }
      }
    }
  }`,
  '50GetOpenMashaabimById': `query GetOpenMashaabimById($id: ID!) {
    openMashaabim(id: $id) {
      data {
        id
        attributes {
          archived
          price
          descrip
          spnot
          kindOf
          recurring
          cycleSize
          sqadualedf
          sqadualed
          linkto
          createdAt
          hm
          name
          easy
          source
          ratson { data { id attributes { name entryCurrency } } }
          declinedsps { data { id } }
          users { data { id } }
          mashaabim { data { id } }
          project {
            data {
              id
              attributes {
                restime
                projectName
                currencyCode
                user_1s { data { id } }
                restime
                timeToP
                profilePic { data { attributes { url } } }
              }
            }
          }
        }
      }
    }
  }`,
  '51GetOpenMissionById': `query GetOpenMissionById($id: ID!) {
    openMission(id: $id) {
      data {
        attributes {
          sqadualed
          archived
          source
          ratson { data { id attributes { name entryCurrency } } }
          acts { data { id attributes { shem des dateF dateS link } } }
          users { data { id } }
          mission { data { id } }
          project { data { id attributes { projectName currencyCode user_1s { data { id } } restime timeToP profilePic { data { attributes { url } } } } } }
          tafkidims { data { id attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
          skills { data { attributes { skillName localizations { data { attributes { skillName } } } } } }
          descrip
          hearotMeyuchadot
          name
          dates
          iskvua
          privatlinks
          publicklinks
          work_ways { data { attributes { workWayName localizations { data { attributes { workWayName } } } } } }
          noofhours
          perhour
          baseRate
          stipendRate
          stipendCostShare
          stipendMode
          stipendFunder { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          # "2 of 4 joined" for the candidate deciding whether to apply
          # (PLAN_SHIFTS §2.6). Seat state only - no user relation, because
          # a guest reads this page with the service token.
          howMeny
          isshift
          mesimabetahaliches { data { id attributes { lifecycle finnished } } }
        }
      }
    }
  }`,
  // Best-effort read of the stable extracted-need key persisted on a concierge
  // open mission at publish time. Kept separate from 51GetOpenMissionById so that
  // — until the `extractedKey` field is live in Strapi — selecting it can fail in
  // isolation (caught by the caller) without breaking the main open-mission load.
  'getOpenMissionExtractedKey': `query GetOpenMissionExtractedKey($id: ID!) {
    openMission(id: $id) {
      data { id attributes { extractedKey } }
    }
  }`,
  // Best-effort reads of the maagad a need originates from
  // (PLAN_HUB_LEV_DEMAND_SYNC round 2). Kept separate from 50/51 so that —
  // until the \`maagad\` relation is live in Strapi — selecting it fails in
  // isolation (caught by the caller) without breaking the detail pages.
  'getOpenMissionMaagad': `query GetOpenMissionMaagad($id: ID!) {
    openMission(id: $id) {
      data { id attributes { maagad { data { id attributes { name } } } } }
    }
  }`,
  'getOpenMashaabimMaagad': `query GetOpenMashaabimMaagad($id: ID!) {
    openMashaabim(id: $id) {
      data { id attributes { maagad { data { id attributes { name } } } } }
    }
  }`,
  '52GetUserById': `query GetUserById($id: ID!) {
    usersPermissionsUser(id: $id) {
      data {
        id
        attributes {
          fblink
          twiterlink
          discordlink
          githublink
          bio
          currency username nameLatin nameArabic nameCyrillic nameHebrew
          finnished_missions { data { attributes { missionName } } }
          profilePic { data { attributes { url formats } } }
          projects_1s { data { id attributes { projectName } } }
          sps(filters: { archived: { eq: false } }) { data { id attributes { name panui } } }
          skills { data { id attributes { skillName localizations { data { attributes { skillName } } } } } }
          tafkidims { data { id attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
          vallues { data { id attributes { valueName localizations { data { attributes { valueName } } } } } }
          work_ways { data { id attributes { workWayName localizations { data { attributes { workWayName } } } } } }
        }
      }
    }
  }`
  ,
  '61ApproveAct': `mutation ApproveAct($id: ID!, $myIshur: Boolean) {
    updateAct(
      id: $id,
      data: { myIshur: $myIshur }
    ) { data { id } }
  }`,
  '62MarkActDone': `mutation MarkActDone($id: ID!, $naasa: Boolean) {
    updateAct(
      id: $id,
      data: { naasa: $naasa }
    ) { data { id } }
  }`,
  '63SetActStatus': `mutation SetActStatus($id: ID!, $status: Int) {
    updateAct(
      id: $id,
      data: { status: $status }
    ) { data { id } }
  }`,
  "64getUserProjectList": `query GetUserProjectList($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data {
        id
        attributes {
          projects_1s {
            data {
              id
              attributes {
                projectName
                createdAt
                profilePic {
                  data {
                    attributes {
                      url
                      formats
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }`,

  "65checkProjectMembership": `query CheckProjectMembership($uid: ID!, $projectId: ID!) {
    usersPermissionsUser(id: $uid) {
      data {
        attributes {
          projects_1s(filters: { id: { eq: $projectId } }) {
            data {
              id
              attributes {
                projectName
                profilePic {
                  data {
                    attributes {
                      url
                    }
                  }
                }
                createdAt
              }
            }
          }
        }
      }
    }
  }`,

  // Returns the requester; the caller compares it to the session uid itself.
  "65checkSheirutpendRequester": `query CheckSheirutpendRequester($sheirutpendId: ID!) {
    sheirutpend(id: $sheirutpendId) {
      data {
        id
        attributes {
          users_permissions_user {
            data { id }
          }
        }
      }
    }
  }`,

  "65checkSheirutCustomer": `query CheckSheirutCustomer($uid: ID!, $sheirutId: ID!) {
    sheirutpends(filters: {
      sheirut: { id: { eq: $sheirutId } },
      users_permissions_user: { id: { eq: $uid } }
    }) {
      data {
        id
      }
    }
    sheirut(id: $sheirutId) { data { id attributes { users_permissions_users { data { id } } } } }
  }`,

  "66getProjectsCount": `query GetProjectsCount {
    projects {
      meta {
        pagination {
          total
        }
      }
    }
  }`,

  "205getPlatformProject": `query GetPlatformProject {
    projects(filters: { isPlatform: { eq: true } }, sort: ["id:asc"], pagination: { limit: 1 }) {
      data {
        id
        attributes {
          projectName
          profilePic { data { attributes { url } } }
          user_1s { data { id } }
        }
      }
    }
  }`,

  "206createPlatformSale": `mutation CreatePlatformSale($project: ID!, $userId: ID!, $amount: Float!, $publishedAt: DateTime!, $note: String, $product: ID) {
    createSale(data: {
      project: $project
      users_permissions_user: $userId
      matanot: $product
      in: $amount
      date: $publishedAt
      publishedAt: $publishedAt
      note: $note
    }) {
      data {
        id
        attributes { in note }
      }
    }
  }`,

  // ── Site share — per-member contribution (PLAN_SITE_SHARE_PER_MEMBER §1) ──────
  // The decision record (one per member+tosplit). des_status: pending|decided|skipped.
  // Passthrough SiteShareContributionInput! so all fields flow regardless of the
  // local generated schema. The personal transfer Haluka is created later (M4,
  // receiving side) and linked back via `haluka`.
  "207createSiteShareContribution": `mutation CreateSiteShareContribution($data: SiteShareContributionInput!) {
    createSiteShareContribution(data: $data) {
      data {
        id
        attributes { des_status amount direction }
      }
    }
  }`,

  "208updateSiteShareContribution": `mutation UpdateSiteShareContribution($id: ID!, $data: SiteShareContributionInput!) {
    updateSiteShareContribution(id: $id, data: $data) {
      data {
        id
        attributes { des_status amount direction }
      }
    }
  }`,

  // Upsert guard + aggregate source: the existing decision for this member+tosplit.
  "209getSiteShareContributionByUserTosplit": `query GetSiteShareContributionByUserTosplit($user: ID!, $tosplit: ID!) {
    siteShareContributions(
      filters: { and: [
        { users_permissions_user: { id: { eq: $user } } },
        { tosplit: { id: { eq: $tosplit } } }
      ] },
      sort: ["id:asc"]
      pagination: { limit: 1 }
    ) {
      data {
        id
        attributes { des_status amount direction proposedAmount basisAmount reason }
      }
    }
  }`,

  // Aggregate (§6): every member's decision for one tosplit — feeds the split
  // card's "members gave ₪X · Y/N decided" line.
  "210getSiteShareContributionsByTosplit": `query GetSiteShareContributionsByTosplit($tosplit: ID!) {
    siteShareContributions(
      filters: { tosplit: { id: { eq: $tosplit } } },
      pagination: { limit: 200 }
    ) {
      data {
        id
        attributes {
          des_status
          amount
          users_permissions_user { data { id } }
        }
      }
    }
  }`,

  // Reminder (gate 3, §3): every OPEN (pending) decision for one member, with
  // enough context to render the decision card inline (rikma name + basis).
  "211getOpenSiteShareDecisions": `query GetOpenSiteShareDecisions($user: ID!) {
    siteShareContributions(
      filters: { and: [
        { users_permissions_user: { id: { eq: $user } } },
        { des_status: { eq: "pending" } }
      ] },
      pagination: { limit: 100 }
    ) {
      data {
        id
        attributes {
          des_status
          proposedAmount
          basisAmount
          recive_project { data { id } }
          tosplit { data { id } }
          project {
            data {
              id
              attributes {
                projectName
                profilePic { data { attributes { url } } }
              }
            }
          }
        }
      }
    }
  }`,

  // M4 receiving side: the platform-income Sheirut for one source split (one per
  // source_tosplit — the aggregation key). Returns its running total + volunteers.
  "212getSiteShareIncomeSheirutByTosplit": `query GetSiteShareIncomeSheirutByTosplit($tosplit: ID!) {
    sheiruts(
      filters: { and: [
        { source_tosplit: { id: { eq: $tosplit } } },
        { isSiteShareIncome: { eq: true } }
      ] },
      sort: ["id:asc"]
      pagination: { limit: 1 }
    ) {
      data {
        id
        attributes {
          total
          price
          iCanGetMonay { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        }
      }
    }
  }`,

  // M4: generic Sheirut update (passthrough) — used to bump the income Sheirut's
  // running total/price and link members as it accumulates.
  "213updateSheirut": `mutation UpdateSheirut($id: ID!, $data: SheirutInput!) {
    updateSheirut(id: $id, data: $data) {
      data { id }
    }
  }`,

  // M4: one site-share contribution by id — identity + state for the transfer flow
  // (createSiteShareTransfer enforces decided & amount>0, idempotent on `haluka`).
  "214getSiteShareContributionById": `query GetSiteShareContributionById($id: ID!) {
    siteShareContribution(id: $id) {
      data {
        id
        attributes {
          des_status
          amount
          users_permissions_user { data { id } }
          tosplit { data { id } }
          project { data { id } }
          recive_project { data { id } }
          matbea { data { id } }
          sheirut { data { id } }
          haluka { data { id } }
        }
      }
    }
  }`,

  // M4: this member's payable site-share contributions — decided & amount>0, with
  // the income Sheirut + its volunteers, so the reminder can offer "pay now". The
  // action drops any that already have a transfer Haluka (0/skip never lands here).
  "215getSiteSharePayables": `query GetSiteSharePayables($user: ID!) {
    siteShareContributions(
      filters: { and: [
        { users_permissions_user: { id: { eq: $user } } },
        { des_status: { eq: "decided" } }
      ] },
      pagination: { limit: 100 }
    ) {
      data {
        id
        attributes {
          amount
          project { data { id } }
          recive_project { data { id } }
          haluka { data { id attributes {
            senderconf
            confirmed
            amount
            forum { data { id } }
            userrecive { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
          } } }
          tosplit {
            data { id attributes {
              project { data { id attributes { projectName profilePic { data { attributes { url } } } } } }
            } }
          }
          sheirut {
            data { id attributes {
              total
              iCanGetMonay { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
            } }
          }
        }
      }
    }
  }`,

  // M5 archive (giving side): every DECIDED contribution this rikma's members made
  // (project = the giving rikma) — committed `amount` + the transfer Haluka's settle
  // state — so the split-screen archive can show "what we gave to 1💗1", per member,
  // all-time. des_status quoted (StringFilterInput, per the backend gotcha).
  "216getSiteShareContributionsByGivingProject": `query GetSiteShareContributionsByGivingProject($project: ID!) {
    siteShareContributions(
      filters: { and: [
        { project: { id: { eq: $project } } },
        { des_status: { eq: "decided" } }
      ] },
      pagination: { limit: 500 }
    ) {
      data {
        id
        attributes {
          amount
          users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
          haluka { data { id attributes {
            senderconf
            confirmed
            amount
            userrecive { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
          } } }
        }
      }
    }
  }`,

  // M5 archive (receiving side): every DECIDED contribution whose recive_project is
  // the platform — for the main-rikma split screen: total in, who received how much
  // (grouped by the transfer Haluka's userrecive), and a per-source-rikma breakdown
  // (grouped by the giving `project`).
  "217getSiteShareContributionsByReciveProject": `query GetSiteShareContributionsByReciveProject($recive: ID!) {
    siteShareContributions(
      filters: { and: [
        { recive_project: { id: { eq: $recive } } },
        { des_status: { eq: "decided" } }
      ] },
      pagination: { limit: 500 }
    ) {
      data {
        id
        attributes {
          amount
          project { data { id attributes { projectName profilePic { data { attributes { url } } } } } }
          users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
          haluka { data { id attributes {
            senderconf
            confirmed
            amount
            userrecive { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
          } } }
        }
      }
    }
  }`,

  // M5 archive (all splits): every tosplit the rikma has had (finished + open),
  // newest first, with each member's fair-share allocation (`hervachti.amount` =
  // "מגיע") + the transfer halukas. Feeds the comprehensive distribution archive:
  // per-split "who got how much" + per-member all-time totals + grand total.
  "218getRikmaSplitsArchive": `query GetRikmaSplitsArchive($project: ID!) {
    project(id: $project) {
      data {
        id
        attributes {
          tosplits(pagination: { limit: 500 }, sort: ["createdAt:desc"]) {
            data {
              id
              attributes {
                name
                prectentage
                finished
                createdAt
                hervachti {
                  amount
                  noten
                  mekabel
                  users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
                }
                halukas {
                  data {
                    id
                    attributes {
                      amount
                      confirmed
                      senderconf
                      usersend { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
                      userrecive { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
                      recive_project { data { id attributes { projectName } } }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }`,

  "67getMembersCount": `query GetMembersCount {
    chezins {
      meta {
        pagination {
          total
        }
      }
    }
  }`,

  "279getChezinNames": `query GetChezinNames {
    chezins {
      data {
        attributes {
          name
        }
      }
      meta {
        pagination {
          total
        }
      }
    }
  }`,

  // `source` and `signupLang` (where the signature came from, for the signup
  // mail) and `invitedBy` (the chezin whose personal link brought this one,
  // agreement.1lev1.com `?by=`) ride the create itself. They used to be a
  // separate updateChezin, which the service token is not granted: every one
  // of those writes came back "Forbidden access" and was dropped in silence
  // (docs/inprogress/PLAN_CONVERSION_FUNNEL.md §5.1).
  "280createChezin": `mutation CreateChezin($name: String!, $email: String!, $countries: [ID]!, $publishedAt: DateTime, $fullAgreement: Boolean, $source: String, $signupLang: String, $invitedBy: String) {
    createChezin(data: { name: $name, email: $email, countries: $countries, publishedAt: $publishedAt, fullAgreement: $fullAgreement, source: $source, signupLang: $signupLang, invitedBy: $invitedBy }) {
      data {
        id
        attributes {
          name
          publishedAt
          email
          fullAgreement
        }
      }
    }
  }`,

  // Signatures that came here to join, have no account and were never mailed.
  "chezinsAwaitingNudge": `query ChezinsAwaitingNudge($after: DateTime!, $before: DateTime!, $limit: Int!) {
    chezins(
      filters: { and: [
        { createdAt: { gte: $after } },
        { createdAt: { lte: $before } },
        { source: { in: ["main", "agreement_from_main"] } },
        { signupNudgeAt: { null: true } },
        { users_permissions_user: { id: { null: true } } },
        { or: [{ noMail: { null: true } }, { noMail: { eq: false } }] }
      ] }
      sort: "createdAt:asc"
      pagination: { limit: $limit }
    ) {
      data { id attributes { name email signupLang } }
    }
  }`,

  "chezinClaimNudge": `mutation ChezinClaimNudge($id: ID!, $at: DateTime!) {
    updateChezin(id: $id, data: { signupNudgeAt: $at }) { data { id } }
  }`,

  "chezinEmailHasAccount": `query ChezinEmailHasAccount($email: String!) {
    usersPermissionsUsers(filters: { email: { eqi: $email } }, sort: ["id:asc"], pagination: { limit: 1 }) {
      data { id }
    }
  }`,

  "chezinForContinue": `query ChezinForContinue($id: ID!) {
    chezin(id: $id) { data { id attributes {
      name email
      countries { data { id } }
      users_permissions_user { data { id } }
    } } }
  }`,

  "chezinSetNoMail": `mutation ChezinSetNoMail($id: ID!) {
    updateChezin(id: $id, data: { noMail: true }) { data { id } }
  }`,

  "281createTikunolam": `mutation CreateTikunolam($amort: String, $amorts: String, $amortt: String, $amortf: String, $amorth: String, $more: String, $notes: String, $name: String, $email: String, $publishedAt: DateTime) {
    createTikunolam(data: { amort: $amort, amorts: $amorts, amortt: $amortt, amortf: $amortf, amorth: $amorth, more: $more, notes: $notes, name: $name, email: $email, publishedAt: $publishedAt }) {
      data {
        id
      }
    }
  }`,

  "282createTranslate": `mutation CreateTranslate($amort: String, $amorts: String, $amortt: String, $amortf: String, $amorth: String, $lang: String, $from: String, $notes: String, $name: String, $email: String, $publishedAt: DateTime) {
    createTranslate(data: { amort: $amort, amorts: $amorts, amortt: $amortt, amortf: $amortf, amorth: $amorth, lang: $lang, from: $from, notes: $notes, name: $name, email: $email, publishedAt: $publishedAt }) {
      data {
        id
      }
    }
  }`,

  "283getSkillsRolesWorkways": `query GetSkillsRolesWorkways {
    skills {
      data {
        id
        attributes {
          skillName
          localizations {
            data {
              attributes {
                skillName
              }
            }
          }
        }
      }
    }
    tafkidims {
      data {
        id
        attributes {
          roleDescription
          localizations {
            data {
              attributes {
                roleDescription
              }
            }
          }
        }
      }
    }
    workWays {
      data {
        id
        attributes {
          workWayName
          localizations {
            data {
              attributes {
                workWayName
              }
            }
          }
        }
      }
    }
  }`,

  "68updateTosplit": `mutation UpdateTosplit($id: ID!, $data: TosplitInput!) {
    updateTosplit(
      id: $id,
      data: $data
    ) {
      data {
        id
        attributes {
          halukas {
            data {
              id
              attributes {
                usersend { data { id } }
                userrecive { data { id } }
                amount
              }
            }
          }
          hervachti {
            users_permissions_user { data { id } }
            amount
            noten
            mekabel
          }
          sales {
            data {
              id
            }
          }
        }
      }
    }
  }`,

  "71createSheirutpend": `mutation CreateSheirutpend(
  $project: ID!,
  $userId: ID!,
  $matanots: [ID],
  $price: Float,
  $quant: Float,
  $total: Float,
  $startDate: DateTime,
  $finnishDate: DateTime,
  $appruved: Boolean
) {
  createSheirutpend(
    data: {
      project: $project,
      users_permissions_user: $userId,
      matanots: $matanots,
      price: $price,
      quant: $quant,
      total: $total,
      startDate: $startDate,
      finnishDate: $finnishDate,
      appruved: $appruved
    }
  ) {
    data {
      id
      attributes {
        price
        quant
        total
        startDate
        finnishDate
        appruved
      }
    }
  }
}`,

  "69createHaluka": `mutation CreateHaluka($data: HalukaInput!) {
    createHaluka(data: $data) {
      data {
        id
      }
    }
  }`,

  "70updateHaluka": `mutation UpdateHaluka($id: ID!, $amount: Float, $usersend: ID, $userrecive: ID) {
    updateHaluka(
      id: $id,
      data: {
        amount: $amount,
        usersend: $usersend,
        userrecive: $userrecive
      }
    ) {
      data {
        id
        attributes {
          amount
          usersend { data { id } }
          userrecive { data { id } }
          confirmed
        }
      }
    }
  }`,

  "70.5createTosplit": `mutation CreateTosplit($data: TosplitInput!) {
    createTosplit(data: $data) {
      data {
        id
        attributes {
          project { data { id } }
          halukas { data { id } }
          hervachti {
            users_permissions_user { data { id } }
            amount
            mekabel
            noten
          }
          vots {
            what
            users_permissions_user { data { id } }
          }
        }
      }
    }
  }`,

  "71updateSaleSplited": `mutation UpdateSaleSplited($id: ID!, $splited: Boolean, $pending: Boolean, $tosplits: [ID]) {
    updateSale(
      id: $id,
      data: {
        splited: $splited,
        pending: $pending,
        tosplits: $tosplits
      }
    ) {
      data {
        id
        attributes {
          splited
          pending
          tosplits { data { id } }
        }
      }
    }
  }`,

  "71.5getHaluka": `query GetHaluka($id: ID!) {
    haluka(id: $id) {
      data {
        id
        attributes {
          usersend { data { id } }
          userrecive { data { id } }
          senderconf
          confirmed
          forum { data { id } }
          amount
          ushar
          isSiteShare
          recive_project { data { id } }
          sheirut { data { id } }
        }
      }
    }
  }`,

  "71.6confirmHaluka": `mutation ConfirmHaluka($id: ID!, $senderconf: Boolean, $confirmed: Boolean) {
    updateHaluka(id: $id, data: { senderconf: $senderconf, confirmed: $confirmed }) {
      data {
        id
        attributes {
          senderconf
          confirmed
        }
      }
    }
  }`,

  "72createMesimabetahalich": `mutation CreateMesimabetahalich(
    $projectId: ID!,
    $missId: ID!,
    $userId: ID!,
    $openMid: [ID],
    $openmissionName: String!,
    $missionDetails: String,
    $nhours: Float!,
    $baseRate: Float,
    $valph: Float!,
    $iskvua: Boolean,
    $hearotMeyuchadot: String,
    $privatlinks: String,
    $publicklinks: String,
    $tafkidims: [ID],
    $deadline: DateTime,
    $sqedualed: DateTime,
    $stipendRate: Float,
    $stipendCostShare: Float,
    $stipendMode: ENUM_MESIMABETAHALICH_STIPENDMODE,
    $stipendFunder: ID,
    $entryCurrency: String,
    $entryRate: Float,
    $publishedAt: DateTime!
  ) {
    createMesimabetahalich(data: {
      project: $projectId,
      mission: $missId,
      hearotMeyuchadot: $hearotMeyuchadot,
      name: $openmissionName,
      descrip: $missionDetails,
      hoursassinged: $nhours,
      perhour: $valph,
      baseRate: $baseRate,
      iskvua: $iskvua,
      privatlinks: $privatlinks,
      publicklinks: $publicklinks,
      users_permissions_user: $userId,
      tafkidims: $tafkidims,
      publishedAt: $publishedAt,
      admaticedai: $deadline,
      start: $sqedualed,
      open_missions: $openMid,
      stipendRate: $stipendRate,
      stipendCostShare: $stipendCostShare,
      stipendMode: $stipendMode,
      stipendFunder: $stipendFunder,
      entryCurrency: $entryCurrency,
      entryRate: $entryRate
    }) {
      data {
        id
        attributes {
          project { data { id } }
        }
      }
    }
  }`,

  "getFinnishedMission": `query GetFinnishedMission($id: ID!) {
    finnishedMission(id: $id) {
      data {
        id
        attributes {
          missionName
          start
          finish
          why
          total
          noofhours
          perhour
          descrip
          hearotMeyuchadot
          createdAt
          mesimabetahalich { data { id } }
          users_permissions_user {
            data {
              id
              attributes {
                username nameLatin nameArabic nameCyrillic nameHebrew
                profilePic { data { attributes { url } } }
              }
            }
          }
        }
      }
    }
  }`,

  "73archiveOpenMission": `mutation ArchiveOpenMission($openMid: ID!) {
    updateOpenMission(id: $openMid, data: { archived: true }) {
      data {
        id
        attributes {
          archived
          acts { data { id } }
          asks { data { id } }
        }
      }
    }
  }`,

  "74addUserToProject": `mutation AddUserToProject($projectId: ID!, $userIds: [ID]!) {
    updateProject(id: $projectId, data: { user_1s: $userIds }) {
      data {
        id
        attributes {
          user_1s {
            data {
              id
              attributes {
                email
                lang
              }
            }
          }
        }
      }
    }
  }`,

  "75createWelcomeTop": `mutation CreateWelcomeTop($userId: ID!, $projectId: ID!, $publishedAt: DateTime!) {
    createWelcomTop(data: {
      users_permissions_user: $userId,
      project: $projectId,
      publishedAt: $publishedAt
    }) {
      data {
        id
      }
    }
  }`,

  "76archiveAsk": `mutation ArchiveAsk($askId: ID!, $vots: [ComponentProjectsVotsInput]) {
    updateAsk(id: $askId, data: { archived: true, vots: $vots }) {
      data {
        id
      }
    }
  }`,

  "77createMonter": `mutation CreateMonter($mesimabetahalikhId: ID!, $start: DateTime!, $finish: DateTime) {
    createMonter(data: {
      mesimabetahalich: $mesimabetahalikhId,
      ani: "mesimabetahalich",
      start: $start,
      finish: $finish
    }) {
      data {
        id
      }
    }
  }`,

  // Everything the timegrama finalizer needs to mature a split on silence:
  // whether it already closed, who voted, the transfers, and the earnings rows
  // it has to turn into balance deltas.
  // What editing a standing split proposal reconciles against — every transfer,
  // the site-share legs included, with both ends and whether it was confirmed.
  // Read by the updateTosplitProposal action only.
  'getTosplitForUpdate': `query GetTosplitForUpdate($id: ID!) {
    tosplit(id: $id) {
      data { id attributes {
        finished
        project { data { id } }
        sales { data { id } }
        halukas { data { id attributes {
          amount confirmed
          usersend { data { id } }
          userrecive { data { id } }
          recive_project { data { id } }
        } } }
        siteShareHalukas { data { id attributes {
          amount confirmed
          usersend { data { id } }
          userrecive { data { id } }
        } } }
      } }
    }
  }`,
  '173getTosplitForFinalize': `query GetTosplitForFinalize($id: ID!) {
    tosplit(id: $id) {
      data { id attributes {
        finished
        vots { what users_permissions_user { data { id } } }
        hervachti { amount noten mekabel users_permissions_user { data { id } } }
        halukas { data { id } }
        sales { data { id } }
        project { data { id } }
      } }
    }
  }`,
  "79approveTosplit": `mutation ApproveTosplit(
    $tosplitId: ID!
    $vots: [ComponentProjectsVotsInput]
  ) {
    updateTosplit(
      id: $tosplitId
      data: {
        vots: $vots
        finished: true
      }
    ) {
      data {
        id
        attributes {
          vots {
            what
            why
            users_permissions_user {
              data {
                id
              }
            }
          }
          sales {
            data {
              id
            }
          }
        }
      }
    }
  }`,

  "72getSheirutpendById": `query GetSheirutpendById($id: ID!) {
    sheirutpend(id: $id) {
      data {
        id
        attributes {
          project {
            data {
              id
              attributes {
                projectName currencyCode
                profilePic {
                  data {
                    attributes {
                      url
                      formats
                    }
                  }
                }
                user_1s {
                  data { id }
                }
              }
            }
          }
          sheirut {
            data {
              id
              attributes {
                name
                descrip
                equaliSplited
                oneTime
                price
                quant
              }
            }
          }
          startDate
          finnishDate
          price
          quant
          total
          users_permissions_user {
            data {
              id
              attributes {
                username nameLatin nameArabic nameCyrillic nameHebrew
                profilePic {
                  data {
                    attributes {
                      url
                      formats
                    }
                  }
                }
              }
            }
          }
          matanots {
            data {
              id
              attributes {
                name
                desc
                kindOf
                pricingMode
                estimatedPrice
                marginPct
                pic {
                  data {
                    attributes {
                      url
                      formats
                    }
                  }
                }
                matanot_recipe_missions {
                  data {
                    id
                    attributes {
                      hoursPerUnit
                      unitsPerProduct
                      ratePerHour
                      costShape
                      stepCapacity
                      mode
                      notes
                      assignedMember { data { id } }
                      pendm { data { id attributes { name descrip noofhours perhour archived project { data { id } } open_mission { data { id } } rishon { data { id } } mission { data { id } } } } }
                      mesimabetahalich { data { id attributes { name howmanyhoursalready hoursassinged } } }
                    }
                  }
                }
                matanot_recipe_resources {
                  data {
                    id
                    attributes {
                      quantityPerUnit
                      pricePerUnit priceMode
                      kindOf
                      costShape
                      stepCapacity
                      mode
                      notes
                      assignedMember { data { id } }
                      pmash { data { id attributes { name price easy hm kindOf descrip archived project { data { id } } open_mashaabim { data { id } } askm { data { id } } maap { data { id } } } } }
                      mashabetahalich { data { id attributes { name pricePerUnit kindOf descrip } } }
                    }
                  }
                }
              }
            }
          }
          forum {
            data {
              id
            }
          }
          votes { data {id attributes{
            what
            order
            users_permissions_user {
              data {
                id
              }
            }
}}}
          timegrama {
            data {
              id
              attributes {
                date
              }
            }
          }
          createdAt
        }
      }
    }
  }`,

  "80updateSale": `mutation UpdateSale($saleId: ID!) {
    updateSale(
      id: $saleId
      data: { 
        splited: true,
        pending: false
      }
    ) {
      data {
        id
      }
    }
  }`,

  '81updateHaluka': `mutation UpdateHaluka($halukaId: ID!) {
    updateHaluka(
      id: $halukaId
      data: { ushar: true }
    ) {
      data {
        id
      }
    }
  }`,
  '124addVoteToTosplit': `mutation AddVoteToTosplit($id: ID!, $vots: [ComponentProjectsVotsInput]) {
    updateTosplit(id: $id, data: { vots: $vots }) {
      data { id }
    }
  }`,
  '73updateSheirutpend': `mutation UpdateSheirutpend($id: ID!, $data: SheirutpendInput!) {
    updateSheirutpend(id: $id, data: $data) {
      data {
        id
      }
    }
  }`,
  // ── Pendm / Pmash vote actions ────────────────────────────────────────────
  '142getPendmForVote': `query GetPendmForVote($id: ID!) {
    pendm(id: $id) {
      data {
        id
        attributes {
          name descrip hearotMeyuchadot noofhours perhour baseRate iskvua privatlinks publicklinks sqadualed dates
          howMeny isshift
          stipendRate stipendCostShare stipendMode
          stipendFunder { data { id } }
          rishon { data { id } }
          mission { data { id } }
          skills { data { id } }
          tafkidims { data { id } }
          work_ways { data { id } }
          vallues { data { id } }
          negopendmissions { data { id } }
          timegrama { data { id } }
          users {
            what order ide zman why
            users_permissions_user { data { id } }
          }
        }
      }
    }
  }`,

  '143archivePendmWithVotes': `mutation ArchivePendmWithVotes($id: ID!, $users: [ComponentProjectsPendmnegoInput!]!) {
    updatePendm(id: $id, data: { archived: true, users: $users }) {
      data { id }
    }
  }`,

  '144getPmashForVote': `query GetPmashForVote($id: ID!) {
    pmash(id: $id) {
      data {
        id
        attributes {
          name descrip spnot kindOf hm price easy linkto sqadualed sqadualedf recurring cycleSize
          mashaabim { data { id } }
          askm { data { id } }
          maap { data { id } }
          timegrama { data { id } }
          users {
            what order ide zman why
            users_permissions_user { data { id } }
          }
        }
      }
    }
  }`,

  // "This proposal will invite a new partner" (PLAN_INVITE_PARTNER_TO_MISSION P2):
  // an invite made while the rikma still votes waits on the pendm / pmash and
  // is sent when it matures ($lib/server/invites/pendingInvites.ts). Kept out
  // of the vote qids above on purpose — the invitee's email is for the server
  // only, and a missing field before 1.0b deploys must not break a vote.
  // Server-only — run with the service token.
  '461pendmPendingInvites': `query PendmPendingInvites($id: ID!) {
    pendm(id: $id) {
      data { id attributes { name pendingInvites project { data { id attributes { projectName } } } } }
    }
  }`,

  '462setPendmPendingInvites': `mutation SetPendmPendingInvites($id: ID!, $invites: JSON) {
    updatePendm(id: $id, data: { pendingInvites: $invites }) {
      data { id }
    }
  }`,

  '463pmashPendingInvites': `query PmashPendingInvites($id: ID!) {
    pmash(id: $id) {
      data { id attributes { name pendingInvites project { data { id attributes { projectName } } } } }
    }
  }`,

  '464setPmashPendingInvites': `mutation SetPmashPendingInvites($id: ID!, $invites: JSON) {
    updatePmash(id: $id, data: { pendingInvites: $invites }) {
      data { id }
    }
  }`,

  '145archivePmashWithVotes': `mutation ArchivePmashWithVotes($id: ID!, $users: [ComponentProjectsVotsInput!]!) {
    updatePmash(id: $id, data: { archived: true, users: $users }) {
      data { id }
    }
  }`,

  '146addVoteToPmash': `mutation AddVoteToPmash($id: ID!, $users: [ComponentProjectsVotsInput!]!) {
    updatePmash(id: $id, data: { users: $users }) {
      data {
        id
        attributes {
          users {
            what order ide zman
            users_permissions_user { data { id } }
          }
        }
      }
    }
  }`,

  '147getPendmDiun': `query GetPendmDiun($id: ID!) {
    pendm(id: $id) {
      data {
        id
        attributes {
          diun {
            id what why order zman ide
            users_permissions_user { data { id } }
          }
        }
      }
    }
  }`,

  '148getPmashDiun': `query GetPmashDiun($id: ID!) {
    pmash(id: $id) {
      data {
        id
        attributes {
          diun {
            id what why order zman ide
            users_permissions_user { data { id } }
          }
        }
      }
    }
  }`,

  '149updatePendmDiun': `mutation UpdatePendmDiun($id: ID!, $diun: [ComponentProjectsVotsInput]) {
    updatePendm(id: $id, data: { diun: $diun }) {
      data {
        id
        attributes {
          diun {
            id what why order zman ide
            users_permissions_user { data { id } }
          }
        }
      }
    }
  }`,

  '150updatePmashDiun': `mutation UpdatePmashDiun($id: ID!, $diun: [ComponentProjectsVotsInput]) {
    updatePmash(id: $id, data: { diun: $diun }) {
      data {
        id
        attributes {
          diun {
            id what why order zman ide
            users_permissions_user { data { id } }
          }
        }
      }
    }
  }`,

  // ── Mission in-progress updates ──────────────────────────────────────────
  '154updateMissionStatus': `mutation UpdateMissionStatus($id: ID!, $status: Int) {
    updateMesimabetahalich(id: $id, data: { status: $status }) {
      data { id attributes { status } }
    }
  }`,

  // ── Maap (resource application) vote actions ──────────────────────────────
  '151getMaapForVote': `query GetMaapForVote($id: ID!) {
    maap(id: $id) {
      data {
        id
        attributes {
          name
          archived
          quantityDelivered
          cycleIndex
          cycleStart
          cycleEnd
          mashabetahalich {
            data {
              id
              attributes {
                name
                pricePerUnit
                kindOf
                quantityDelivered
                users_permissions_user { data { id } }
                rikmash { data { id } }
                project { data { id } }
                forums(pagination: { limit: 1 }) { data { id } }
              }
            }
          }
          timegrama { data { id attributes { date done } } }
          vots {
            id
            what
            why
            order
            users_permissions_user { data { id } }
          }
          sp {
            data {
              id
              attributes {
                unit
                myp
                kindOf price sdate fdate
                users_permissions_user { data { id } }
              }
            }
          }
          pmash { data { id attributes { name kindOf hm easy price spnot sqadualed sqadualedf askm { data { attributes { nego_mashes { data { attributes { ordern kindOf hm easy price sqadualed sqadualedf } } } } } } } } }
          open_mashaabim {
            data {
              id
              attributes {
                name
                easy
                price
                hm
                sqadualed
                sqadualedf
                spnot
                kindOf
              }
            }
          }
        }
      }
    }
  }`,

  '152archiveMaapWithVotes': `mutation ArchiveMaapWithVotes($id: ID!, $vots: [ComponentProjectsVotsInput]) {
    updateMaap(id: $id, data: { archived: true, vots: $vots }) {
      data { id }
    }
  }`,

  '153addVoteToMaap': `mutation AddVoteToMaap($id: ID!, $vots: [ComponentProjectsVotsInput]) {
    updateMaap(id: $id, data: { vots: $vots }) {
      data { id }
    }
  }`,

  // ── Haluka (money transfer) receiver-confirmation + chat ──────────────────
  '155getHalukaForReceive': `query GetHalukaForReceive($id: ID!) {
    haluka(id: $id) {
      data {
        id
        attributes {
          usersend { data { id } }
          userrecive { data { id } }
          recive_project { data { id } }
          isSiteShare
          senderconf
          confirmed
          tosplit {
            data {
              id
              attributes {
                halukas {
                  data {
                    id
                    attributes {
                      confirmed
                      isSiteShare
                      recive_project { data { id } }
                    }
                  }
                }
                hervachti {
                  users_permissions_user {
                    data {
                      id
                      attributes {
                        hervachti
                      }
                    }
                  }
                  noten
                  mekabel
                  amount
                }
              }
            }
          }
        }
      }
    }
  }`,

  '156getHalukaChatre': `query GetHalukaChatre($id: ID!) {
    haluka(id: $id) {
      data {
        id
        attributes {
          chatre {
            when
            send { data { id } }
            freetext
            seen
          }
        }
      }
    }
  }`,

  '157updateHalukaChatre': `mutation UpdateHalukaChatre($id: ID!, $chatre: [ComponentProjectsChatreInput]) {
    updateHaluka(id: $id, data: { chatre: $chatre }) {
      data {
        id
        attributes {
          chatre {
            freetext
            send { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
            when
            seen
          }
        }
      }
    }
  }`,

  '158updateUserHervachti': `mutation UpdateUserHervachti($id: ID!, $hervachti: Float) {
    updateUsersPermissionsUser(id: $id, data: { hervachti: $hervachti }) {
      data { id }
    }
  }`,

  // ── Decision (project vote) ────────────────────────────────────────────────
  '159getDecisionForVote': `query GetDecisionForVote($eid: ID!) {
    decision(id: $eid) {
      data {
        id
        attributes {
          kind
          archived
          createdAt
          decisionName
          projects { data { id } }
          newpic { data { id attributes { url } } }
          timegrama { data { id attributes { date done } } }
          newname
          newNameKind
          newpubdes
          newprides
          newFlink
          newWlink
          timtoM
          newCodeLicense
          newCodeLicenseYears
          valluesadd { data { id attributes { valueName } } }
          valluesles { data { id attributes { valueName } } }
          vots {
            id
            what
            why
            ide
            zman
            order
            users_permissions_user { data { id } }
          }
${ARCH_DECISION_FIELDS}
${STIPEND_DECISION_FIELDS}
${PROMO_DECISION_FIELDS}
        }
      }
    }
  }`,

  '160archiveDecision': `mutation ArchiveDecision($id: ID!, $vots: [ComponentProjectsVotsInput]) {
    updateDecision(id: $id, data: { archived: true, vots: $vots }) {
      data { id }
    }
  }`,

  // ── Decision display info (for card UI: shows current value vs. proposed) ──
  '161getDecisionDisplayInfo': `query GetDecisionDisplayInfo($id: ID!, $pid: ID!) {
    decision(id: $id) {
      data {
        attributes {
          kind
          newname
          newNameKind
          newpubdes
          newprides
          newFlink
          newWlink
          timtoM
          newCodeLicense
          newCodeLicenseYears
          valluesadd { data { id attributes { valueName } } }
          valluesles { data { id attributes { valueName } } }
        }
      }
    }
    project(id: $pid) {
      data {
        attributes {
          projectName
          nameKind
          publicDescription
          descripFor
          fblink
          linkToWebsite
          restime
          codeLicense
          codeLicenseOpenYears
          vallues { data { id attributes { valueName } } }
        }
      }
    }
  }`,

  '85addVoteToPend': `mutation AddVoteToPend($id: ID!, $users: [ComponentProjectsPendmnegoInput!]!) {
    updatePendm(id: $id, data: { users: $users }) {
      data {
        id
        attributes {
          users {
            what
            order
            ide
            zman
            users_permissions_user {
              data {
                id
              }
            }
          }
        }
      }
    }
  }`,
  '86addVoteToSheirutpend': `mutation AddVoteToSheirutpend($id: ID!, $vots: [ComponentProjectsVotsInput!]!) {
    updateSheirutpend(id: $id, data: { vots: $vots }) {
      data {
        id
        attributes {
          vots {
            what
            id
            order
            zman
            ide
            users_permissions_user {
              data {
                id
              }
            }
          }
        }
      }
    }
  }`,
  '53GetPendingMeetings': `query GetPendingMeetings($userId: ID!) {
    pgishauserpends(filters: { users_permissions_user: { id: { eq: $userId } }, archived: { ne: true } }) {
      data {
        id
        attributes {
          pgisha {
            data {
              id
              attributes {
                name
                desc
                publishedAt
                pgishausers {
                  data {
                    attributes {
                       users_permissions_user { data { attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }`,
  '54ApprovePendMeeting': `mutation ApprovePendMeeting($id: ID!) {
    updatePgishauserpend(id: $id, data: { approved: true, archived: true }) {
      data {
        id
      }
    }
  }`,
  '55CheckMeetingStatus': `query CheckMeetingStatus($pgishaId: ID!) {
    pgisha(id: $pgishaId) {
      data {
        id
        attributes {
          name
          set
          pgishauserpends(filters: { archived: { ne: true } }) {
            data {
              id
            }
          }
          pgishausers {
            data {
              attributes {
                users_permissions_user {
                  data {
                    id
                    attributes {
                      username nameLatin nameArabic nameCyrillic nameHebrew
                      email
                      lang
                      telegramId
                      machshirs { data { attributes { jsoni } } }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }`,
  '56SetMeetingSet': `mutation SetMeetingSet($id: ID!) {
    updatePgisha(id: $id, data: { set: true }) {
      data {
        id
        attributes {
          set
        }
      }
    }
  }`,
  '57StartMeeting': `mutation StartMeeting($id: ID!, $videoLink: String!, $isLive: Boolean!, $meetingStartedAt: DateTime!, $startedBy: ID!, $forum: ID) {
    updatePgisha(id: $id, data: { 
      videoLink: $videoLink, 
      isLive: $isLive, 
      meetingStartedAt: $meetingStartedAt,
      startedBy: $startedBy,
      forum: $forum
    }) {
      data {
        id
        attributes {
          videoLink
          isLive
          meetingStartedAt
          forum { data { id } }
        }
      }
    }
  }`,
  '58CreateMeetingForum': `mutation CreateMeetingForum($pgishaId: ID!, $publishedAt: DateTime!) {
    createForum(data: { 
      pgisha: $pgishaId,
      publishedAt: $publishedAt
    }) {
      data {
        id
      }
    }
  }`,
  '59GetMeetingDetails': `query GetMeetingDetails($id: ID!) {
    pgisha(id: $id) {
      data {
        id
        attributes {
          name
          desc
          available
          set
          isLive
          videoLink
          meetingStartedAt
          forum { 
            data { 
              id 
              attributes {
                messages {
                  data {
                    id
                    attributes {
                      content
                      createdAt
                      guestName
                      users_permissions_user {
                        data {
                          id
                          attributes {
                            username nameLatin nameArabic nameCyrillic nameHebrew
                            profilePic { data { attributes { url } } }
                          }
                        }
                      }
                    }
                  }
                }
              }
            } 
          }
          startedBy { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          pgishauserpends(filters: { archived: { ne: true } }) {
            data {
              id
              attributes {
                approved
                users_permissions_user {
                  data {
                    id
                    attributes {
                      username nameLatin nameArabic nameCyrillic nameHebrew
                      email
                      profilePic { data { attributes { url } } }
                    }
                  }
                }
              }
            }
          }
          pgishausers {
            data {
              id
              attributes {
                available
                users_permissions_user {
                  data {
                    id
                    attributes {
                      username nameLatin nameArabic nameCyrillic nameHebrew
                      email
                      lang
                      telegramId
                      profilePic { data { attributes { url } } }
                      machshirs { data { attributes { jsoni } } }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }`,
  '60EndMeeting': `mutation EndMeeting($id: ID!) {
    updatePgisha(id: $id, data: { isLive: false }) {
      data {
        id
        attributes {
          isLive
        }
      }
    }
  }`,
  '61RequestMeetingStart': `mutation RequestMeetingStart($id: ID!, $videoLink: String!, $pendingStart: Boolean!, $startRequestedAt: DateTime!, $startRequestedBy: ID!, $forum: ID) {
    updatePgisha(id: $id, data: { 
      videoLink: $videoLink, 
      pendingStart: $pendingStart, 
      startRequestedAt: $startRequestedAt,
      startRequestedBy: $startRequestedBy,
      forum: $forum
    }) {
      data {
        id
        attributes {
          videoLink
          pendingStart
          startRequestedAt
          forum { data { id } }
        }
      }
    }
  }`,
  '62SetUserReadyForStart': `mutation SetUserReadyForStart($id: ID!, $ready: Boolean!) {
    updatePgishauser(id: $id, data: { readyForStart: $ready }) {
      data {
        id
        attributes {
          readyForStart
        }
      }
    }
  }`,
  '63CheckMeetingReadyStatus': `query CheckMeetingReadyStatus($id: ID!) {
    pgisha(id: $id) {
      data {
        id
        attributes {
          name
          pendingStart
          isLive
          videoLink
          startRequestedAt
          startRequestedBy { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          forum { data { id } }
          pgishausers {
            data {
              id
              attributes {
                readyForStart
                available
                users_permissions_user {
                  data {
                    id
                    attributes {
                      username nameLatin nameArabic nameCyrillic nameHebrew
                      email
                      lang
                      telegramId
                      profilePic { data { attributes { url } } }
                      machshirs { data { attributes { jsoni } } }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }`,
  // magik-meetings: "is this user on this meeting?" — the guest-invite link is
  // minted locally there (signed token, no upstream write), so that app has to
  // do its own membership check before minting. Invitees who have not approved
  // yet count as members: they are legitimate participants of the meeting.
  '172getMeetingMemberIds': `query GetMeetingMemberIds($id: ID!) {
    pgisha(id: $id) {
      data {
        id
        attributes {
          name
          pgishausers {
            data {
              attributes {
                users_permissions_user { data { id } }
              }
            }
          }
          pgishauserpends(filters: { archived: { ne: true } }) {
            data {
              attributes {
                users_permissions_user { data { id } }
              }
            }
          }
        }
      }
    }
  }`,
  // magik-meetings: a golden-meeting link (src/lib/meetings/goldenMeeting.js)
  // arrives with participant ids; the create form needs their usernames to show
  // and select them. Only id → username, the same pair a public /user page shows.
  '465meetingInviteesByIds': `query MeetingInviteesByIds($ids: [ID]) {
    usersPermissionsUsers(filters: { id: { in: $ids } }, pagination: { limit: 50 }) {
      data {
        id
        attributes { username nameLatin nameArabic nameCyrillic nameHebrew }
      }
    }
  }`,
  // Who a golden meeting can be called with, from inside a rikma: every member,
  // and the holders of each running mission — grouped by mission and by role
  // (GoldenMeetingMenu.svelte).
  '466rikmaMeetingGroups': `query RikmaMeetingGroups($pid: ID!) {
    project(id: $pid) {
      data {
        id
        attributes {
          projectName
          user_1s { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          mesimabetahaliches(
            filters: { and: [ { or: [ { finnished: { null: true } }, { finnished: { eq: false } } ] }, ${NOT_ARCHIVED} ] }
            pagination: { limit: 200 }
          ) {
            data {
              id
              attributes {
                name
                users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                tafkidims { data { id attributes { roleDescription } } }
              }
            }
          }
        }
      }
    }
  }`,
  // leaveMeeting (magik-meetings "remove from my list"). Run inside the action
  // only: it decides archive vs leave from who is on the meeting.
  '488archiveMeeting': `mutation ArchiveMeeting($id: ID!) {
    updatePgisha(id: $id, data: { archived: true, available: false }) {
      data { id attributes { archived } }
    }
  }`,
  '489withdrawMeetingInvite': `mutation WithdrawMeetingInvite($id: ID!) {
    updatePgishauserpend(id: $id, data: { archived: true }) {
      data { id }
    }
  }`,
  // One pgishauser row per (user, meeting) — see 20CreateUserMeeting — so
  // emptying its meetings is leaving this one.
  '490leaveMeeting': `mutation LeaveMeeting($id: ID!) {
    updatePgishauser(id: $id, data: { pgishas: [], available: false, readyForStart: false }) {
      data { id }
    }
  }`,
  // Who came in through a guest link (meetingGuests.ts). The read is the
  // host's list in magik-meetings and /api/guest/presence's read-modify-write;
  // the write belongs to that endpoint alone.
  '491meetingGuests': `query MeetingGuests($id: ID!) {
    pgisha(id: $id) {
      data { id attributes { guests } }
    }
  }`,
  '492setMeetingGuests': `mutation SetMeetingGuests($id: ID!, $guests: JSON) {
    updatePgisha(id: $id, data: { guests: $guests }) {
      data { id }
    }
  }`,
  '64ClearPendingStart': `mutation ClearPendingStart($id: ID!) {
    updatePgisha(id: $id, data: { pendingStart: false }) {
      data {
        id
        attributes {
          pendingStart
        }
      }
    }
  }`,
  'updateMeetingAvailability': `mutation UpdateMeetingAvailability($id: ID!, $available: Boolean) {
    updatePgisha(id: $id, data: { available: $available }) {
      data {
        id
        attributes {
          available
        }
      }
    }
  }`,
  '65GetAskById': `query GetAskById($id: ID!) {
      ask(id: $id) {
        data {
          id
          attributes {
            users_permissions_user { data { id } }
            project { data { id attributes { projectName } } }
            forums { data { id } }
          }
        }
      }
    }`,
  '66CreateForumForAsk': `mutation CreateForumForAsk($publishedAt: DateTime, $subject: String, $pid: ID) {
      createForum(data: { publishedAt: $publishedAt, subject: $subject, project: $pid }) {
        data { id }
      }
    }`,
  '67UpdateAskForum': `mutation UpdateAskForum($id: ID!, $forumId: ID!) {
      updateAsk(id: $id, data: { forums: [$forumId] }) {
        data { id }
      }
    }`,
  '80usersPermissionsUserWithAskeds': `query GetUsersPermissionsUserWithAskeds($id: ID!) {
        usersPermissionsUser(id: $id) {
          data {
            id
            attributes {
              askeds {
                data {
                  id
                }
              }
            }
          }
        }
      }`,
  '81updateAskeds': `mutation UpdateAskeds(
      $userId: ID!,
      $askedsList: [ID]
    ) {
      updateUsersPermissionsUser(
        id: $userId
        data: { askeds: $askedsList }
      ) {
        data {
          id
          attributes {
            askeds {
              data {
                id
              }
            }
          }
        }
      }
    }`,
  '81.5createAsk': `mutation CreateAsk(
      $userId: ID!,
      $openMissionId: ID,
      $projectId: ID!,
      $publishedAt: DateTime,
      $vote: [ComponentProjectsVotsInput]
    ) {
      createAsk(
        data: {
          open_mission: $openMissionId,
          project: $projectId,
          users_permissions_user: $userId,
          publishedAt: $publishedAt,
          vots: $vote
        }
      ) {
        data {
          id
        }
      }
    }`,
  '82createTimegramaForAsk': `mutation CreateTimegramaForAsk($date: DateTime, $whatami: String, $askId: ID) {
      createTimegrama(
        data: {
          date: $date,
          whatami: $whatami,
          ask: $askId
        }
      ) {
        data {
          id
        }
      }
    }`,
  '128getProjectMembersAndRestime': `query GetProjectMembersAndRestime($pid: ID!) {
    project(id: $pid) {
      data {
        attributes {
          restime
          currencyCode
          projectName
          profilePic { data { attributes { url } } }
          user_1s { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        }
      }
    }
  }`,
  // Users who hold the given roles (tafkidim) — used to notify only the role
  // holders (intersected with project members) when a task is assigned to a role.
  'getRolesHolders': `query GetRolesHolders($ids: [ID]) {
    tafkidims(filters: { id: { in: $ids } }) {
      data {
        id
        attributes {
          users_permissions_users { data { id } }
        }
      }
    }
  }`,
  // People (members) and roles (tafkidim) of a project — used to resolve a task
  // assignee ("for a person or a role") by name when creating an Act via chat/MCP/Telegram.
  'getProjectPeopleAndRoles': `query GetProjectPeopleAndRoles($pid: ID!) {
    project(id: $pid) {
      data {
        id
        attributes {
          projectName
          user_1s { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          tafkidims { data { id attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
        }
      }
    }
  }`,
  '125createAskm': `mutation CreateAskm($publishedAt: DateTime!, $openMashaabimId: ID!, $projectId: ID!, $spId: ID!, $userId: ID!, $vots: [ComponentProjectsVotsInput], $archived: Boolean) {
    createAskm(data: {
      publishedAt: $publishedAt,
      open_mashaabim: $openMashaabimId,
      project: $projectId,
      sp: $spId,
      users_permissions_user: $userId,
      vots: $vots,
      archived: $archived
    }) { data { id } }
  }`,
  '126updateSpDeclined': `mutation UpdateSpDeclined($id: ID!, $openMashaabimId: ID!) {
    updateSp(id: $id, data: { declinedm: $openMashaabimId }) {
      data { id }
    }
  }`,
  '127createTimegramaForAskm': `mutation CreateTimegramaForAskm($date: DateTime!, $askmId: ID!) {
    createTimegrama(data: { date: $date, whatami: "askm", askm: $askmId }) {
      data { id }
    }
  }`,
  '129updateUserDeclined': `mutation UpdateUserDeclined($userId: ID!, $declinedList: [ID]) {
    updateUsersPermissionsUser(id: $userId, data: { declined: $declinedList }) {
      data { id }
    }
  }`,
  '130updateOpenMissionDeclined': `mutation UpdateOpenMissionDeclined($id: ID!, $declinedId: ID) {
    updateOpenMission(id: $id, data: { declined: $declinedId }) {
      data { id }
    }
  }`,
  '131archiveOpenMashaabim': `mutation ArchiveOpenMashaabim($id: ID!) {
    updateOpenMashaabim(id: $id, data: { archived: true }) {
      data { id attributes { askms { data { id } } } }
    }
  }`,
  '131bArchiveAskm': `mutation ArchiveAskm($id: ID!) {
    updateAskm(id: $id, data: { archived: true }) {
      data { id }
    }
  }`,
  '132archiveAskmWithVotes': `mutation ArchiveAskmWithVotes($id: ID!, $vots: [ComponentProjectsVotsInput]) {
    updateAskm(id: $id, data: { archived: true, vots: $vots }) {
      data { id }
    }
  }`,
  '133addVoteToAskm': `mutation AddVoteToAskm($id: ID!, $vots: [ComponentProjectsVotsInput]) {
    updateAskm(id: $id, data: { vots: $vots }) {
      data { id }
    }
  }`,
  '83levMainUserQuery': `query LevMainUserQuery($idL: ID!) {
  usersPermissionsUser(id: $idL) {
    data {
      id
      attributes {
        haskama
        ratsons {
          data {
            id
            attributes {
              name
              desc
              entryCurrency
              logo { data { attributes { url formats } } }
              extracted_missions { id name }
              extracted_resources { id name }
              ratson_proposals {
                data {
                  id
                  attributes {
                    kind
                    status_proposal
                    total_price
                    entryCurrency
                    project { data { attributes { currencyCode } } }
                    createdAt
                    proposer_users {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          profilePic { data { attributes { url formats } } }
                        }
                      }
                    }
                    open_mission {
                      data {
                        id
                        attributes { name noofhours perhour }
                      }
                    }
                    forum { data { id } }
                    covered_missions { id extracted_mission_idx hours price }
                  }
                }
              }
            }
          }
        }
        asks(filters: { archived: { eq: false } }) {
          data {
            id
            attributes {
              archived
              project {
                data {
                  id
                  attributes {
                    projectName
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              vots {
                what
                zman
                order
                id
                users_permissions_user {
                  data {
                    id
                  }
                }
              }
              timegrama {
                data {
                  id
                  attributes {
                    date
                    done
                  }
                }
              }
              negopendmissions(sort: "ordern:desc") {
                data {
                  id
                  attributes {
                    ordern
                    proposedBy
                    status
                    name
                    descrip
                    hearotMeyuchadot
                    noofhours
                    perhour
                    baseRate
                    date
                    dates
                    createdAt
                    location { location_mode lat lng radius location_hint }
                    users_permissions_user { data { id } }
                    skills { data { id attributes { skillName } } }
                    tafkidims { data { id attributes { roleDescription } } }
                    work_ways { data { id attributes { workWayName } } }
                    acts { data { id attributes { shem link des dateF dateS } } }
                  }
                }
              }
              createdAt
              open_mission {
                data {
                  id
                  attributes {
                    name
                    isRishon
                    source
                  }
                }
              }
              chat {
                why
                ide
                what
                zman
                id
                users_permissions_user {
                  data {
                    id
                    attributes {
                      username nameLatin nameArabic nameCyrillic nameHebrew
                      profilePic {
                        data {
                          attributes {
                            url
                            formats
                          }
                        }
                      }
                    }
                  }
                }
              }
              forums { data { id } }
            }
          }
        }
        askms(filters: { archived: { eq: false } }) {
          data {
            id
            attributes {
              vots {
                what
                why
                zman
                order
                id
                users_permissions_user {
                  data {
                    id
                  }
                }
              }
              timegrama {
                data {
                  id
                  attributes {
                    date
                    done
                  }
                }
              }
              nego_mashes(sort: "ordern:desc") {
                data {
                  id
                  attributes {
                    ordern
                    proposedBy
                    status
                    name
                    descrip
                    spnot
                    easy
                    hm
                    price
                    kindOf
                    sqadualed
                    sqadualedf
                    linkto
                    createdAt
                    location { location_mode lat lng radius location_hint }
                  }
                }
              }
              open_mashaabim {
                data {
                  id
                  attributes {
                    location { location_mode lat lng radius location_hint }
                    source
                    price
                    descrip
                    spnot
                    kindOf
                    sqadualedf
                    sqadualed
                    linkto
                    createdAt
                    hm
                    name
                    easy
                    recurring
                    cycleSize
                  }
                }
              }
              project {
                data {
                  id
                  attributes {
                    projectName
                    user_1s {
                      data {
                        id
                      }
                    }
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              users_permissions_user {
                data {
                  id
                  attributes {
                    haskama
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              isSelfProposal
              sp { data { id } }
              pmash { data { id } }
            }
          }
        }
        sps {
          data {
            id
            attributes {
              name
              unit
              kindOf
              price
              myp
              mashaabim {
                data {
                  id
                  attributes {
                    price
                  }
                }
              }
            }
          }
        }
        mesimabetahaliches(
          filters: { and: [ { forappruval: { eq: false }, finnished: { eq: false } }, ${NOT_ARCHIVED} ] }
        ) {
          data {
            id
            attributes {
              status
              stname
              timer
              hearotMeyuchadot
              name
              descrip
              hoursassinged
              perhour
              privatlinks
              publicklinks
              iskvua
              howmanyhoursalready
              admaticedai
              dates
              forums{ 
              data { id 
              }
              }
              mission {
                data {
                  id
                }
              }
              project {
                data {
                  id
                  attributes {
                    projectName
                  }
                }
              }
              acts {
                data {
                  id
                  attributes {
                    shem
                    myIshur
                    link
                    vali{data{id attributes{ username nameLatin nameArabic nameCyrillic nameHebrew profilePic {data{attributes{ url }}}}}}
                    hashivut
                    valiIshur
                    des
                    dateF
                    dateS
                    status
                    naasa
                  }
                }
              }
            }
          }
        }
        welcom_tops(filters: { clicked: { eq: false } }) {
          data {
            id
            attributes {
              project {
                data {
                  id
                  attributes {
                    descripFor
                    publicDescription
                  }
                }
              }
            }
          }
        }
        skills {
          data {
            id
          }
        }
        username nameLatin nameArabic nameCyrillic nameHebrew
        hervachti
        profilePic {
          data {
            attributes {
              url
              formats
            }
          }
        }
        askeds {
          data {
            id
          }
        }
        declined {
          data {
            id
          }
        }
        work_ways {
          data {
            id
          }
        }
        tafkidims {
          data {
            id
          }
        }
        projects_1s {
          data {
            id
            attributes {
              projectName
              currencyCode
              restime
              user_1s {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    haskamaz
                    haskamac
                    email
                    noMail
                    haskama
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              profilePic {
                data {
                  attributes {
                    url
                    formats
                  }
                }
              }
              sheiruts(filters: ${SALE_IN_MOTION}) {
                data {
                  id
                  attributes {
                    name
                    descrip
                    equaliSplited
                    oneTime
                    archived
                    isApruved
                    isItOnlyOneInProject
                    price
                    quant
                    startDate
                    finnishDate
                    total
                    iGotIt
                    iTransferMoney
                    iGotMoney { iGotMoney users_permissions_user { data { id } } }
                    moneyTransfered
                    productExepted
                    isSiteShareIncome
                    weFinnish {
                      data {
                        id
                        attributes {
                          what
                          order
                          why
                          users_permissions_user {
                            data {
                              id
                            }
                          }
                        }
                      }
                    }
                    iCanGetMonay {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          profilePic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    iTransferedTo {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          profilePic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    users_permissions_users {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          profilePic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    matanot {
                      data {
                        id
                        attributes {
                          name
                          desc
                          price
                          quant
                          kindOf
                          pic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    forums {
                      data {
                        id
                        attributes {
                          messages(pagination: { limit: 50 }) {
                            data {
                              id
                              attributes {
                                content
                                createdAt
                                users_permissions_user {
                                  data {
                                    id
                                    attributes {
                                      username nameLatin nameArabic nameCyrillic nameHebrew
                                      profilePic {
                                        data {
                                          attributes {
                                            url
                                            formats
                                          }
                                        }
                                      }
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                    halukas(filters: { ushar: { eq: true } }) {
                      data {
                        id
                        attributes {
                          senderconf
                          confirmed
                          amount
                          isSiteShare
                          forum { data { id } }
                          usersend {
                            data {
                              id
                              attributes {
                                username nameLatin nameArabic nameCyrillic nameHebrew
                                profilePic { data { attributes { url formats } } }
                              }
                            }
                          }
                          userrecive {
                            data {
                              id
                              attributes {
                                username nameLatin nameArabic nameCyrillic nameHebrew
                                profilePic { data { attributes { url formats } } }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
              sheirutpends(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    sheirut {
                      data {
                        id
                        attributes {
                          name
                          descrip
                          equaliSplited
                          oneTime
                        }
                      }
                    }
                    startDate
                    finnishDate
                    price
                    quant
                    total
                    users_permissions_user {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          profilePic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    matanots {
                      data {
                        id
                        attributes {
                          name
                          desc
                          price
                          quant
                          kindOf
                          pic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    createdAt
                    votes {
                      data {
                        id
                        attributes {
                          what
                          order
                          why
                          users_permissions_user {
                            data {
                              id
                            }
                          }
                        }
                      }
                    }
                    timegrama {
                      data {
                        id
                        attributes {
                          date
                        }
                      }
                    }
                  }
                }
              }
              decisions(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    kind
                    decisionName
                    createdAt
                    timegrama {
                      data {
                        id
                        attributes {
                          date
                        }
                      }
                    }
                    newpic {
                      data {
                        id
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                    vots {
                      what
                      why
                      id
                      order
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                    negom {
                      id
                      hm
                      price
                      kindOf
                      sqadualed
                      sqadualedf
                      notes
                    }
                    sale {
                      data {
                        id
                        attributes {
                          in
                          unit
                          date
                          startDate
                          finishDate
                          note
                          holderStatus
                          reporter { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                          users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                          matanot { data { id attributes { name quant } } }
                        }
                      }
                    }
${ARCH_DECISION_FIELDS}
${STIPEND_DECISION_FIELDS}
${PROMO_DECISION_FIELDS}
                  }
                }
              }
              tosplits(filters: { finished: { eq: false }, planState: { null: true } }) {
                data {
                  id
                  attributes {
                    name closesAt
                    halukas {
                      data {
                        id
                        attributes {
                          amount
                          confirmed
                          usersend { data { id } }
                          userrecive { data { id } }
                          recive_project { data { id attributes { projectName } } }
                        }
                      }
                    }
                    vots {
                      what
                      why
                      id
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                    hervachti {
                      amount
                      noten
                      mekabel
                      users_permissions_user {
                        data {
                          id
                          attributes {
                            hervachti
                          }
                        }
                      }
                    }
                    siteShareHalukas {
                      data {
                        id
                        attributes {
                          amount
                          confirmed
                          senderconf
                          proposedAmount
                          adjustDirection
                          adjustReason
                          usersend { data { id } }
                          userrecive { data { id } }
                          recive_project {
                            data {
                              id
                              attributes {
                                projectName
                                profilePic { data { attributes { url } } }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
              halukas(
                filters: { and: [{ ushar: { eq: true } }, { confirmed: { eq: false } }] }
              ) {
                data {
                  id
                  attributes {
                    amount
                    senderconf
                    forum {
                      data {
                        id
                      }
                    }
                    chatre {
                      freetext
                      send {
                        data {
                          id
                        }
                      }
                      when
                      seen
                    }
                    usersend {
                      data {
                        id
                      }
                    }
                    userrecive {
                      data {
                        id
                        attributes { username nameLatin nameArabic nameCyrillic nameHebrew }
                      }
                    }
                    isSiteShare
                    recive_project { data { id attributes { projectName } } }
                    tosplit {
                      data {
                        id
                        attributes { trigger closesAt
                          halukas {
                            data {
                              id
                              attributes {
                                confirmed
                              }
                            }
                          }
                          hervachti {
                            nirsham
                            amount
                            noten
                            mekabel
                            users_permissions_user {
                              data {
                                id
                                attributes {
                                  hervachti
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
              maaps(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    createdAt
                    name
                    quantityDelivered
                    cycleIndex
                    cycleStart
                    cycleEnd
                    unit
                    mashabetahalich {
                      data {
                        id
                        attributes {
                          name
                          pricePerUnit
                          kindOf
                          start
                          end
                          status_mashab
                          users_permissions_user { data { id } }
                        }
                      }
                    }
                    timegrama { data { id attributes { date done } } }
                    sp {
                      data {
                        id
                        attributes {
                          name
                          myp
                          unit
                          kindOf price sdate fdate
                          pics { data { id attributes { url formats } } }
                          users_permissions_user {
                            data {
                              id
                              attributes {
                                username nameLatin nameArabic nameCyrillic nameHebrew
                                profilePic {
                                  data {
                                    attributes {
                                      url
                                      formats
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                    pmash { data { id attributes { name kindOf hm easy price spnot sqadualed sqadualedf askm { data { attributes { nego_mashes { data { attributes { ordern kindOf hm easy price sqadualed sqadualedf } } } } } } } } }
                    open_mashaabim {
                      data {
                        id
                        attributes {
                          name
                          sqadualed
                          sqadualedf
                          kindOf
                          spnot
                          easy
                          price
                          hm
                        }
                      }
                    }
                    vots {
                      what
                      why
                      id
                      order
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                  }
                }
              }
              pmashes(filters: { archived: { eq: false }, matanot_recipe_resources: { id: { null: true } } }) {
                data {
                  id
                  attributes {
                    hm
                    sqadualedf
                    sqadualed
                    linkto
                    createdAt
                    name
                    descrip
                    easy
                    price
                    kindOf
                    spnot
                    recurring
                    cycleSize
                    location {
                      location_mode
                      lat
                      lng
                      radius
                      location_hint
                    }
                    nego_mashes {
                      data {
                        id
                        attributes {
                          hm
                          sqadualedf
                          sqadualed
                          linkto
                          createdAt
                          name
                          descrip
                          easy
                          price
                          kindOf
                          spnot
                          recurring
                          cycleSize
                          location {
                            location_mode
                            lat
                            lng
                            radius
                            location_hint
                          }
                          users_permissions_user {
                            data {
                              id
                            }
                          }
                        }
                      }
                    }
                    mashaabim {
                      data {
                        id
                      }
                    }
                    timegrama {
                      data {
                        id
                        attributes {
                          date
                        }
                      }
                    }
                    diun {
                      what
                      why
                      order
                      id
                      zman
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                    users {
                      what
                      order
                      why
                      id
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                  }
                }
              }
              askwants(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    createdAt
                    timegrama {
                      data {
                        id
                        attributes {
                          date
                          done
                        }
                      }
                    }
                    vots {
                      what
                      why
                      order
                      ide
                      zman
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                    users_permissions_user {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                        }
                      }
                    }
                    sheirut {
                      data {
                        id
                        attributes {
                          name
                          descrip
                          isApruved
                          archived
                        }
                      }
                    }
                  }
                }
              }
              askms(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    isSelfProposal
                    pendingMainVote
                    vots {
                      what
                      zman
                      why
                      id
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                    timegrama {
                      data {
                        id
                        attributes {
                          date
                          done
                        }
                      }
                    }
                    nego_mashes(sort: "ordern:desc") {
                      data {
                        id
                        attributes {
                          ordern
                          proposedBy
                          status
                          name
                          descrip
                          spnot
                          easy
                          hm
                          price
                          kindOf
                          sqadualed
                          sqadualedf
                          linkto
                          createdAt
                          location { location_mode lat lng radius location_hint }
                          users_permissions_user { data { id } }
                        }
                      }
                    }
                    createdAt
                    chat {
                      why
                      ide
                      what
                      zman
                      id
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                    users_permissions_user {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          profilePic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    open_mashaabim {
                      data {
                        id
                        attributes {
                          location { location_mode lat lng radius location_hint }
                          source
                          price
                          descrip
                          spnot
                          kindOf
                          sqadualedf
                          sqadualed
                          linkto
                          createdAt
                          hm
                          name
                          easy
                          recurring
                          cycleSize
                          backfill
                          mashaabim { data { id } }
                        }
                      }
                    }
                    pmash {
                      data {
                        id
                        attributes {
                          name
                          descrip
                          spnot
                          price
                          easy
                          hm
                          kindOf
                          sqadualed
                          sqadualedf
                          recurring
                          cycleSize
                          backfill
                        }
                      }
                    }
                    sp {
                      data {
                        id
                        attributes {
                          name
                          descrip
                          price
                          myp
                          unit
                          kindOf
                          sdate
                          fdate
                          spnot
                          pics { data { id attributes { url formats } } }
                          users_permissions_user {
                            data {
                              id
                              attributes {
                                username nameLatin nameArabic nameCyrillic nameHebrew
                                profilePic {
                                  data {
                                    attributes {
                                      url
                                      formats
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
              asks(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    vots {
                      what
                      why
                      zman
                      order
                      id
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                    timegrama {
                      data {
                        id
                        attributes {
                          date
                          done
                        }
                      }
                    }
                    negopendmissions(sort: "ordern:desc") {
                      data {
                        id
                        attributes {
                          ordern
                          proposedBy
                          status
                          name
                          descrip
                          hearotMeyuchadot
                          noofhours
                          perhour
                          baseRate
                          date
                          dates
                          createdAt
                          location { location_mode lat lng radius location_hint }
                          users_permissions_user { data { id } }
                          skills { data { id attributes { skillName } } }
                          tafkidims { data { id attributes { roleDescription } } }
                          work_ways { data { id attributes { workWayName } } }
                          acts { data { id attributes { shem link des dateF dateS } } }
                        }
                      }
                    }
                    createdAt
                    chat {
                      why
                      id
                      ide
                      what
                      zman
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                    forums {
                      data {
                        id
                        attributes {
                          # The opening message only - the earliest (askOpening).
                          messages(sort: "createdAt:asc", pagination: { limit: 1 }) {
                            data { id attributes { content createdAt users_permissions_user { data { id } } } }
                          }
                        }
                      }
                    }
                    open_mission {
                      data {
                        id
                        attributes {
                          location { location_mode lat lng radius location_hint }
                          source
                          acts {
                            data {
                              id
                              attributes {
                                shem
                                link
                                des
                                dateF
                                dateS
                              }
                            }
                          }
                          mission {
                            data {
                              id
                            }
                          }
                          negopendmissions(sort: "ordern:desc") {
                            data {
                              id
                              attributes {
                                name
                                hearotMeyuchadot
                                descrip
                                createdAt
                                ordern
                                proposedBy
                                noofhours
                                perhour
                                baseRate
                                isOriginal
                                date
                                dates
                                isMonth
                                users_permissions_user {
                                  data {
                                    id
                                    attributes {
                                      username nameLatin nameArabic nameCyrillic nameHebrew
                                    }
                                  }
                                }
                                skills {
                                  data {
                                    id
                                    attributes {
                                      skillName
                                      localizations {
                                        data {
                                          attributes {
                                            skillName
                                          }
                                        }
                                      }
                                    }
                                  }
                                }
                                tafkidims {
                                  data {
                                    id
                                    attributes {
                                      roleDescription
                                      localizations {
                                        data {
                                          attributes {
                                            roleDescription
                                          }
                                        }
                                      }
                                    }
                                  }
                                }
                                work_ways {
                                  data {
                                    id
                                    attributes {
                                      workWayName
                                      localizations {
                                        data {
                                          attributes {
                                            workWayName
                                          }
                                        }
                                      }
                                    }
                                  }
                                }
                                acts {
                                  data {
                                    id
                                    attributes {
                                      shem
                                      link
                                      des
                                      dateF
                                      dateS
                                    }
                                  }
                                }
                              }
                            }
                          }
                          declined {
                            data {
                              id
                            }
                          }
                          iskvua
                          isRishon
                          sqadualed
                          dates
                          publicklinks
                          skills {
                            data {
                              id
                              attributes {
                                skillName
                                localizations {
                                  data {
                                    attributes {
                                      skillName
                                    }
                                  }
                                }
                              }
                            }
                          }
                          work_ways {
                            data {
                              id
                              attributes {
                                workWayName
                                localizations {
                                  data {
                                    attributes {
                                      workWayName
                                    }
                                  }
                                }
                              }
                            }
                          }
                          tafkidims {
                            data {
                              id
                              attributes {
                                roleDescription
                                localizations {
                                  data {
                                    attributes {
                                      roleDescription
                                    }
                                  }
                                }
                              }
                            }
                          }
                          noofhours
                          perhour
                          baseRate
                          privatlinks
                          descrip
                          hearotMeyuchadot
                          name
                        }
                      }
                    }
                    project {
                      data {
                        id
                      }
                    }
                    users_permissions_user {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          skills {
                            data {
                              id
                              attributes {
                                skillName
                                localizations {
                                  data {
                                    attributes {
                                      skillName
                                    }
                                  }
                                }
                              }
                            }
                          }
                          work_ways {
                            data {
                              id
                              attributes {
                                workWayName
                                localizations {
                                  data {
                                    attributes {
                                      workWayName
                                    }
                                  }
                                }
                              }
                            }
                          }
                          tafkidims {
                            data {
                              id
                              attributes {
                                roleDescription
                                localizations {
                                  data {
                                    attributes {
                                      roleDescription
                                    }
                                  }
                                }
                              }
                            }
                          }
                          email
                          profilePic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
              finiapruvals(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    timegrama {
                      data {
                        id
                        attributes {
                          date
                        }
                      }
                    }
                    missname
                    noofhours
                    # the value these hours are filed at - stamped when they were
                    # worked, so it can differ from the mission's value today
                    perhour
                    why
                    what {
                      data {
                        id
                        attributes {
                          url
                          name
                          mime
                          formats
                        }
                      }
                    }
                    # A timer save carries its evidence on the timer itself:
                    # \`saveFiles\` is copied onto \`what\` above so the card can
                    # show it without a second hop, but \`saveLinks\` has no
                    # column on Finiapruval - the approval reads it through the
                    # timer it was opened from.
                    timer {
                      data {
                        id
                        attributes {
                          saveLinks
                          saveText
                          # every sitting behind the hours, so a voter sees when they were worked
                          timers { start stop }
                          rate
                        }
                      }
                    }
                    mesimabetahalich {
                      data {
                        id
                        attributes {
                          perhour
                          hearotMeyuchadot
                          descrip
                          mission {
                            data {
                              id
                            }
                          }
                        }
                      }
                    }
                    vots {
                      what
                      why
                      order
                      id
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                    project {
                      data {
                        id
                      }
                    }
                    users_permissions_user {
                      data {
                        id
                      }
                    }
                  }
                }
              }
              pendms(filters: { archived: { eq: false }, matanot_recipe_missions: { id: { null: true } } }) {
                data {
                  id
                  attributes {
                    name
                    createdAt
                    iskvua
                    howMeny
                    isshift
                    hearotMeyuchadot
                    descrip
                    noofhours
                    perhour
                    baseRate
                    sqadualed
                    privatlinks
                    publicklinks
                    dates
                    location {
                      location_mode
                      lat
                      lng
                      radius
                      location_hint
                    }
                    rishon {
                      data {
                        id
                      }
                    }
                    acts {
                      data {
                        id
                        attributes {
                          shem
                          link
                          des
                          dateF
                          dateS
                        }
                      }
                    }
                    negopendmissions(sort: "ordern:desc") {
                      data {
                        id
                        attributes {
                          name
                          hearotMeyuchadot
                          descrip
                          createdAt
                          ordern
                          proposedBy
                          noofhours
                          perhour
                          baseRate
                          isOriginal
                          date
                          dates
                          isMonth
                          howMany
                          location {
                            location_mode
                            lat
                            lng
                            radius
                            location_hint
                          }
                          users_permissions_user {
                            data {
                              id
                              attributes {
                                username nameLatin nameArabic nameCyrillic nameHebrew
                              }
                            }
                          }
                          skills {
                            data {
                              id
                              attributes {
                                skillName
                                localizations {
                                  data {
                                    attributes {
                                      skillName
                                    }
                                  }
                                }
                              }
                            }
                          }
                          tafkidims {
                            data {
                              id
                              attributes {
                                roleDescription
                                localizations {
                                  data {
                                    attributes {
                                      roleDescription
                                    }
                                  }
                                }
                              }
                            }
                          }
                          work_ways {
                            data {
                              id
                              attributes {
                                workWayName
                                localizations {
                                  data {
                                    attributes {
                                      workWayName
                                    }
                                  }
                                }
                              }
                            }
                          }
                          acts {
                            data {
                              id
                              attributes {
                                shem
                                link
                                des
                                dateF
                                dateS
                              }
                            }
                          }
                        }
                      }
                    }
                    skills {
                      data {
                        id
                        attributes {
                          skillName
                          localizations {
                            data {
                              attributes {
                                skillName
                              }
                            }
                          }
                        }
                      }
                    }
                    tafkidims {
                      data {
                        id
                        attributes {
                          roleDescription
                          localizations {
                            data {
                              attributes {
                                roleDescription
                              }
                            }
                          }
                        }
                      }
                    }
                    work_ways {
                      data {
                        id
                        attributes {
                          workWayName
                          localizations {
                            data {
                              attributes {
                                workWayName
                              }
                            }
                          }
                        }
                      }
                    }
                    mission {
                      data {
                        id
                      }
                    }
                    vallues {
                      data {
                        id
                      }
                    }
                    timegrama {
                      data {
                        id
                        attributes {
                          date
                        }
                      }
                    }
                    diun {
                      what
                      why
                      id
                      zman
                      order
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                    users {
                      what
                      order
                      why
                      zman
                      id
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
        sheiruts(filters: ${SALE_IN_MOTION}) {
          data {
            id
            attributes {
              project {
                data {
                  id
                  attributes {
                    projectName
                    user_1s {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          profilePic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              name
              descrip
              equaliSplited
              oneTime
              archived
              isApruved
              price
              quant
              startDate
              finnishDate
              total
              iGotIt
              iTransferMoney
              iGotMoney { iGotMoney users_permissions_user { data { id } } }
              moneyTransfered
              productExepted
              weFinnish {
                data {
                  id
                  attributes {
                    what
                    order
                    why
                    users_permissions_user {
                      data {
                        id
                      }
                    }
                  }
                }
              }
              iCanGetMonay {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              iTransferedTo {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              users_permissions_users {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              matanot {
                data {
                  id
                  attributes {
                    name
                    desc
                    price
                    quant
                    kindOf
                    pic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              forums {
                data {
                  id
                  attributes {
                    messages(pagination: { limit: 50 }) {
                      data {
                        id
                        attributes {
                          content
                          createdAt
                          users_permissions_user {
                            data {
                              id
                              attributes {
                                username nameLatin nameArabic nameCyrillic nameHebrew
                                profilePic {
                                  data {
                                    attributes {
                                      url
                                      formats
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
              halukas(filters: { ushar: { eq: true } }) {
                data {
                  id
                  attributes {
                    senderconf
                    confirmed
                    amount
                    forum { data { id } }
                    usersend { data { id } }
                    userrecive {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          profilePic { data { attributes { url formats } } }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}
`,
  '84levOpenMissionsQuery': `query LevOpenMissionsQuery($ids: [ID]) {
  openMissions(filters: { id: { in: $ids } }) {
    data {
      id
      attributes {
        project {
          data {
            id
            attributes {
              projectName
              restime
              timeToP
              user_1s {
                data {
                  id
                }
              }
              profilePic {
                data {
                  attributes {
                    url
                    formats
                  }
                }
              }
            }
          }
        }
        sqadualed
        acts {
          data {
            id
            attributes {
              shem
              des
            }
          }
        }
        tafkidims {
          data {
            attributes {
              roleDescription
              localizations {
                data {
                  attributes {
                    roleDescription
                  }
                }
              }
            }
          }
        }
        skills {
          data {
            attributes {
              skillName
              localizations {
                data {
                  attributes {
                    skillName
                  }
                }
              }
            }
          }
        }
        descrip
        hearotMeyuchadot
        name
        dates
        work_ways {
          data {
            attributes {
              workWayName
              localizations {
                data {
                  attributes {
                    workWayName
                  }
                }
              }
            }
          }
        }
        noofhours
        perhour
        baseRate
        source
        ratson {
          data {
            id
            attributes {
              name
              logo { data { attributes { url formats } } }
            }
          }
        }
      }
    }
  }
}
`,


  '86addVoteToSheirutpend_v2': `mutation CreateVote($sheirutpend: ID, $user: ID, $what: Boolean, $order: Int, $why: String) {
    createVote(data: { sheirutpend: $sheirutpend, users_permissions_user: $user, what: $what, order: $order, why: $why }) {
      data {
        id
      }
    }
  }`,
  '87createSheirut': `mutation CreateSheirut($data: SheirutInput!) {
    createSheirut(data: $data) {
      data {
        id
      }
    }
  }`,
  '88GetMissionTimersForRecalc': `query GetMissionTimers($missionId: ID!) {
        timers(filters: { mesimabetahalich: { id: { eq: $missionId } } }, pagination: { limit: -1 }) {
          data {
            id
            attributes {
              saved
              isActive
              timers {
                start
                stop
              }
            }
          }
        }
        mesimabetahalich(id: $missionId) {
          data {
            id
            attributes {
              name
              howmanyhoursalready
            }
          }
        }
      }`,
  '89getUsersCount': `query GetUsersCount {
    usersPermissionsUsers {
      meta {
        pagination {
          total
        }
      }
    }
  }`,
  '90myActsQuery': `query MyActs($idL: ID!) {
  usersPermissionsUser(id: $idL) {
    data {
      id
      attributes {
        mesimabetahaliches(
          filters: { and: [ { forappruval: { eq: false }, finnished: { eq: false } }, ${NOT_ARCHIVED} ] }
        ) {
          data {
            id
            attributes {
              name
              project {
                data {
                  id
                  attributes {
                  projectName
                  }
                }
              }
              acts {
                data {
                  id
                  attributes {
                    shem
                    myIshur
                    link
                    hashivut
                    valiIshur
                    vali{data{id attributes{ username nameLatin nameArabic nameCyrillic nameHebrew profilePic {data{attributes{ url }}}}}}
                    des
                    dateF
                    dateS
                    status
                    naasa
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}`,
  '91createPartof': `mutation CreatePartof($default: Boolean) {
    createPartof(data: { default: $default }) {
      data {
        id
        attributes {
          default
        }
      }
    }
  }`,
  '92updateForumSubject': `mutation UpdateForumSubject($id: ID!, $subject: String!, $spec: ENUM_FORUM_SPEC, $done: Boolean) {
    updateForum(
      id: $id
      data: {
        subject: $subject
        spec: $spec
        done: $done
      }
    ) {
      data {
        id
        attributes {
          subject
          spec
          done
        }
      }
    }
  }`,
  '93updateOpenMissionPartofs': `mutation UpdateOpenMissionPartofs($id: ID!, $partofIds: [ID]) {
    updateOpenMission(id: $id, data: { partofs: $partofIds }) {
      data {
        id
        attributes {
          partofs { data { id } }
        }
      }
    }
  }`,
  '94updateOpenMashaabimPartofs': `mutation UpdateOpenMashaabimPartofs($id: ID!, $partofIds: [ID]) {
    updateOpenMashaabim(id: $id, data: { partofs: $partofIds }) {
      data {
        id
        attributes {
          partofs { data { id } }
        }
      }
    }
  }`,
  '95updateMesimabetahalichPartofs': `mutation UpdateMesimabetahalichPartofs($id: ID!, $partofIds: [ID]) {
    updateMesimabetahalich(id: $id, data: { partofs: $partofIds }) {
      data {
        id
        attributes {
          partofs { data { id } }
        }
      }
    }
  }`,
  '96updateMaapPartofs': `mutation UpdateMaapPartofs($id: ID!, $partofIds: [ID]) {
    updateMaap(id: $id, data: { partofs: $partofIds }) {
      data {
        id
        attributes {
          partofs { data { id } }
        }
      }
    }
  }`,
  '97getOpenMissionPartofs': `query GetOpenMissionPartofs($id: ID!) {
    openMission(id: $id) {
      data {
        id
        attributes {
          partofs {
            data {
              id
            }
          }
        }
      }
    }
  }`,
  // How many seats this open mission still has (docs/inprogress/PLAN_SHIFTS.md §2).
  // `mesimabetahaliches` carries `lifecycle` and `finnished` because a seat is
  // freed by a member leaving, not only by the mission being deleted; `asks`
  // carries `archived` so the shortfall ("seats nobody is even applying for")
  // is derived from the same read. Computed by src/lib/missions/headcount.ts.
  '327getOpenMissionHeadcount': `query GetOpenMissionHeadcount($id: ID!) {
    openMission(id: $id) {
      data {
        id
        attributes {
          howMeny
          archived
          name
          mesimabetahaliches {
            data {
              id
              attributes {
                lifecycle
                finnished
              }
            }
          }
          asks {
            data {
              id
              attributes {
                archived
              }
            }
          }
        }
      }
    }
  }`,
  '98getAskForums': `query GetAskForums($id: ID!) {
    ask(id: $id) {
      data {
        id
        attributes {
          forums {
            data {
              id
            }
          }
        }
      }
    }
  }`,
  '99updateAskForums': `mutation UpdateAskForums($id: ID!, $forumIds: [ID]) {
    updateAsk(id: $id, data: { forums: $forumIds }) {
      data {
        id
        attributes {
          forums { data { id } }
        }
      }
    }
  }`,
  '100getMesimabetahalichForums': `query GetMesimabetahalichForums($id: ID!) {
    mesimabetahalich(id: $id) {
      data {
        id
        attributes {
          forums {
            data {
              id
            }
          }
        }
      }
    }
  }`,
  '101updateMesimabetahalichForums': `mutation UpdateMesimabetahalichForums($id: ID!, $forumIds: [ID]) {
    updateMesimabetahalich(id: $id, data: { forums: $forumIds }) {
      data {
        id
        attributes {
          forums { data { id } }
        }
      }
    }
  }`,
  '102projectProcessesQuery': `query ProjectProcessesQuery($projectId: ID!) {
    project(id: $projectId) {
      data {
        id
        attributes {
          projectName
          forums(sort: ["updatedAt:desc"]) {
            data {
              id
              attributes {
                subject
                spec
                done
                updatedAt
                messages(sort: ["when:asc"]) {
                  data {
                    id
                    attributes {
                      content
                      when
                      users_permissions_user {
                        data {
                          id
                          attributes {
                            username nameLatin nameArabic nameCyrillic nameHebrew
                            profilePic {
                              data {
                                attributes {
                                  url
                                  formats
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
          pendms(filters: { archived: { ne: true } }) {
            data {
              id
              attributes {
                name
                descrip
                hearotMeyuchadot
                createdAt
                noofhours
                perhour
                users {
                  what
                  ide
                  zman
                  users_permissions_user {
                    data {
                      id
                      attributes {
                        username nameLatin nameArabic nameCyrillic nameHebrew
                      }
                    }
                  }
                }
              }
            }
          }
          pmashes(filters: { archived: { ne: true } }) {
            data {
              id
              attributes {
                name
                descrip
                spnot
                createdAt
                hm
                price
                easy
                kindOf
                users {
                  what
                  ide
                  zman
                  users_permissions_user {
                    data {
                      id
                      attributes {
                        username nameLatin nameArabic nameCyrillic nameHebrew
                      }
                    }
                  }
                }
              }
            }
          }
          open_missions(filters: { and: [ { archived: { ne: true } }, ${NOT_ARCHIVED} ] }) {
            data {
              id
              attributes {
                name
                descrip
                hearotMeyuchadot
                createdAt
                noofhours
                perhour
                partofs { data { id } }
                asks(filters: { archived: { ne: true } }) {
                  data {
                    id
                    attributes {
                      createdAt
                      forums { data { id } }
                      users_permissions_user {
                        data {
                          id
                          attributes {
                            username nameLatin nameArabic nameCyrillic nameHebrew
                          }
                        }
                      }
                      vots {
                        what
                        users_permissions_user {
                          data { id }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
          open_mashaabims(filters: { and: [ { archived: { ne: true } }, ${NOT_ARCHIVED} ] }) {
            data {
              id
              attributes {
                name
                descrip
                spnot
                createdAt
                price
                easy
                hm
                kindOf
                partofs { data { id } }
                askms(filters: { archived: { ne: true } }) {
                  data {
                    id
                    attributes {
                      createdAt
                      users_permissions_user {
                        data {
                          id
                          attributes {
                            username nameLatin nameArabic nameCyrillic nameHebrew
                          }
                        }
                      }
                      vots {
                        what
                        users_permissions_user {
                          data { id }
                        }
                      }
                    }
                  }
                }
                maap {
                  data {
                    id
                    attributes {
                      createdAt
                      vots {
                        what
                        users_permissions_user {
                          data { id }
                        }
                      }
                    }
                  }
                }
                rikmashes {
                  data {
                    id
                    attributes {
                      createdAt
                      total
                      name
                    }
                  }
                }
              }
            }
          }
          mesimabetahaliches(filters: { and: [ { finnished: { ne: true } }, ${NOT_ARCHIVED} ] }) {
            data {
              id
              attributes {
                name
                descrip
                createdAt
                hoursassinged
                howmanyhoursalready
                perhour
                partofs { data { id } }
                forums { data { id } }
                users_permissions_user {
                  data {
                    id
                    attributes {
                      username nameLatin nameArabic nameCyrillic nameHebrew
                    }
                  }
                }
                finiapruvals {
                  data {
                    id
                    attributes {
                      createdAt
                      missname
                      noofhours
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }`,
  '102getMesimabetahalichForFinish': `query GetMesimabetahalichForFinish($id: ID!) {
    mesimabetahalich(id: $id) {
      data {
        id
        attributes {
          name
          descrip
          howmanyhoursalready
          hoursassinged
          perhour
          project {
            data {
              id
              attributes {
                projectName
                restime
                profilePic {
                  data {
                    attributes {
                      url
                      formats
                    }
                  }
                }
                user_1s {
                  data {
                    id
                  }
                }
              }
            }
          }
          mission {
            data {
              id
            }
          }
          users_permissions_user {
            data {
              id
            }
          }
          activeTimer {
            data {
              id
              attributes {
                isActive
              }
            }
          }
          # Hours already on their way to the rikma (see completeMission.ts):
          # timer saves file their own rows / approvals, so completion must
          # carry only what is left.
          finnished_missions { data { id attributes { noofhours } } }
          # isTimerSave/iskvua/month/timer tell an hours approval from a finish
          # one ($lib/finiapruval/kind.ts): a second finish on top of an open
          # one, or on a finished mission, is refused.
          finiapruvals { data { id attributes { noofhours archived isTimerSave iskvua month timer { data { id } } } } }
          finnished
        }
      }
    }
  }`,
  '103createFinnishedMission': `mutation CreateFinnishedMission(
    $missionName: String,
    $why: String,
    $what: [ID],
    $noofhours: Float,
    $mesimabetahalich: ID,
    $perhour: Float,
    $total: Float,
    $project: ID,
    $descrip: String,
    $users_permissions_user: ID,
    $publishedAt: DateTime,
    $mission: ID
  ) {
    createFinnishedMission(
      data: {
        missionName: $missionName,
        why: $why,
        what: $what,
        noofhours: $noofhours,
        mesimabetahalich: $mesimabetahalich,
        perhour: $perhour,
        total: $total,
        project: $project,
        descrip: $descrip,
        users_permissions_user: $users_permissions_user,
        publishedAt: $publishedAt,
        mission: $mission
      }
    ) {
      data {
        id
      }
    }
  }`,
  '104createFiniapruval': `mutation CreateFiniapruval(
    $missname: String,
    $what: [ID],
    $why: String,
    $noofhours: Float,
    $mesimabetahalich: ID,
    $project: ID,
    $publishedAt: DateTime,
    $users_permissions_user: ID,
    $vots: [ComponentProjectsVotsInput]
  ) {
    createFiniapruval(
      data: {
        missname: $missname,
        what: $what,
        why: $why,
        noofhours: $noofhours,
        mesimabetahalich: $mesimabetahalich,
        project: $project,
        publishedAt: $publishedAt,
        users_permissions_user: $users_permissions_user,
        vots: $vots
      }
    ) {
      data {
        id
      }
    }
  }`,
  '105updateMesimabetahalichForFinish': `mutation UpdateMesimabetahalichForFinish(
    $id: ID!,
    $finnished: Boolean,
    $forappruval: Boolean
  ) {
    updateMesimabetahalich(
      id: $id,
      data: {
        finnished: $finnished,
        forappruval: $forappruval
      }
    ) {
      data {
        id
        attributes {
          finnished
          forappruval
          howmanyhoursalready
        }
      }
    }
  }`,

  '110getMissionForTimerSave': `query GetMissionForTimerSave($mId: ID!) {
    mesimabetahalich(id: $mId) {
      data {
        id
        attributes {
          name
          perhour
          howmanyhoursalready
          totalHoursSaved
          iskvua
          hoursassinged
          users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          mission { data { id } }
          project {
            data {
              id
              attributes {
                restime
                projectName
                user_1s { data { id } }
              }
            }
          }
          finnished_missions(filters: { isNotFinished: { eq: true } }) {
            # \`what\` comes back so a later save can *add* its attachments to the
            # row instead of replacing the ones earlier sessions put there.
            data { id attributes { noofhours perhour why what { data { id } } } }
          }
        }
      }
    }
  }`,

  '111createFiniapruvalForTimer': `mutation CreateFiniapruvalForTimer(
    $missname: String,
    $noofhours: Float,
    $mesimabetahalich: ID,
    $project: ID,
    $publishedAt: DateTime,
    $users_permissions_user: ID,
    $vots: [ComponentProjectsVotsInput],
    $timer: ID,
    $month: Date,
    $why: String,
    $perhour: Float,
    $what: [ID]
  ) {
    createFiniapruval(
      data: {
        missname: $missname,
        noofhours: $noofhours,
        mesimabetahalich: $mesimabetahalich,
        project: $project,
        publishedAt: $publishedAt,
        users_permissions_user: $users_permissions_user,
        vots: $vots,
        isTimerSave: true,
        timer: $timer,
        month: $month,
        why: $why,
        perhour: $perhour,
        what: $what
      }
    ) { data { id } }
  }`,

  '112updateMissionMonthlyHours': `mutation UpdateMissionMonthlyHours(
    $id: ID!,
    $howmanyhoursalready: Float,
    $stname: String
  ) {
    updateMesimabetahalich(
      id: $id,
      data: {
        howmanyhoursalready: $howmanyhoursalready,
        activeTimer: null,
        stname: $stname,
        timer: 0
      }
    ) { data { id attributes { howmanyhoursalready stname } } }
  }`,

  '113createFinnishedMissionForTimerSave': `mutation CreateFinnishedMissionForTimerSave(
    $missionName: String,
    $noofhours: Float,
    $mesimabetahalich: ID,
    $mission: ID,
    $project: ID,
    $publishedAt: DateTime,
    $users_permissions_user: ID,
    $perhour: Float,
    $total: Float,
    $why: String,
    $what: [ID]
  ) {
    createFinnishedMission(
      data: {
        missionName: $missionName,
        noofhours: $noofhours,
        mesimabetahalich: $mesimabetahalich,
        mission: $mission,
        project: $project,
        publishedAt: $publishedAt,
        users_permissions_user: $users_permissions_user,
        perhour: $perhour,
        total: $total,
        isNotFinished: true,
        isFinished: false,
        why: $why,
        what: $what
      }
    ) { data { id } }
  }`,

  '114updateFinnishedMissionHours': `mutation UpdateFinnishedMissionHours(
    $id: ID!,
    $noofhours: Float!,
    $total: Float!,
    $why: String,
    $what: [ID]
  ) {
    updateFinnishedMission(
      id: $id,
      data: { noofhours: $noofhours, total: $total, why: $why, what: $what }
    ) { data { id attributes { noofhours total why } } }
  }`,

  '115updateMissionTotalHoursSaved': `mutation UpdateMissionTotalHoursSaved(
    $id: ID!,
    $totalHoursSaved: Float!
  ) {
    updateMesimabetahalich(
      id: $id,
      data: { totalHoursSaved: $totalHoursSaved }
    ) { data { id attributes { totalHoursSaved } } }
  }`,

  '116monthlyReset': `mutation MonthlyReset(
    $id: ID!,
    $monter: [ComponentNewMonterInput],
    $howmanyhoursalready: Float
  ) {
    updateMesimabetahalich(
      id: $id,
      data: { monter: $monter, howmanyhoursalready: $howmanyhoursalready }
    ) { data { id } }
  }`,

  '118updateFiniapruvalVots': `mutation UpdateFiniapruvalVots(
    $id: ID!,
    $vots: [ComponentProjectsVotsInput],
    $archived: Boolean
  ) {
    updateFiniapruval(id: $id, data: { vots: $vots, archived: $archived }) {
      data { id }
    }
  }`,

  // A counter on a finish approval: the new standing version (hours) and the votes
  // with the proposer's yes at the next round — one write, so nobody ever reads the
  // new hours against the old signatures. Server-only (the action checks who may).
  '386counterFiniapruval': `mutation CounterFiniapruval(
    $id: ID!,
    $vots: [ComponentProjectsVotsInput],
    $noofhours: Float
  ) {
    updateFiniapruval(id: $id, data: { vots: $vots, noofhours: $noofhours }) {
      data { id attributes { noofhours } }
    }
  }`,

  '119createFinnishedMissionFinal': `mutation CreateFinnishedMissionFinal(
    $missionName: String,
    $why: String,
    $noofhours: Float,
    $mesimabetahalich: ID,
    $perhour: Float,
    $total: Float,
    $project: ID,
    $mission: ID,
    $users_permissions_user: ID,
    $publishedAt: DateTime,
    $finiapruvals: [ID]
  ) {
    createFinnishedMission(data: {
      missionName: $missionName,
      why: $why,
      noofhours: $noofhours,
      mesimabetahalich: $mesimabetahalich,
      perhour: $perhour,
      total: $total,
      project: $project,
      mission: $mission,
      users_permissions_user: $users_permissions_user,
      isFinished: true,
      finiapruvals: $finiapruvals,
      publishedAt: $publishedAt
    }) { data { id } }
  }`,

  '117getFiniapruvalForClose': `query GetFiniapruvalForClose($id: ID!) {
    finiapruval(id: $id) {
      data {
        id
        attributes {
          archived
          isTimerSave
          noofhours
          missname
          why
          iskvua
          month
          # The rate these hours were worked at, stamped when they were saved.
          perhour
          # order is the negotiation round (src/lib/finiapruval/rounds.ts); why
          # and zman must be read back too, or rewriting the votes erases them.
          vots { what why order ide zman users_permissions_user { data { id } } }
          timegrama { data { id } }
          mesimabetahalich {
            data {
              id
              attributes {
                perhour
                totalHoursSaved
                mission { data { id } }
                project { data { id attributes { user_1s { data { id } } } } }
                finnished_missions(filters: { isNotFinished: { eq: true } }) {
                  data { id attributes { noofhours perhour } }
                }
              }
            }
          }
          project { data { id attributes { restime projectName } } }
          users_permissions_user { data { id } }
          what { data { id } }
          timer { data { id attributes { rate } } }
        }
      }
    }
  }`,

  '120addVoteToAsk': `mutation AddVoteToAsk($askId: ID!, $vots: [ComponentProjectsVotsInput]) {
    updateAsk(id: $askId, data: { vots: $vots }) {
      data {
        id
      }
    }
  }`,

  '121addVoteToDecision': `mutation AddVoteToDecision($decisionId: ID!, $vots: [ComponentProjectsVotsInput]) {
    updateDecision(id: $decisionId, data: { vots: $vots }) {
      data {
        id
      }
    }
  }`,

  '122addWeFinnishVote': `mutation CreateWeFinnishVote($sheirut: ID, $user: ID) {
    createVote(data: { sheirut: $sheirut, users_permissions_user: $user, what: true }) {
      data {
        id
      }
    }
  }`,
  '123dealsForUser': `query DealsForUser($idL: ID!) {
    usersPermissionsUser(id: $idL) {
      data {
        id
        attributes {
          username nameLatin nameArabic nameCyrillic nameHebrew
          profilePic { data { attributes { url formats } } }
          sheiruts {
            data {
              id
              attributes {
                name descrip equaliSplited oneTime archived isApruved
                price quant total startDate finnishDate
                iGotIt iTransferMoney moneyTransfered productExepted
                iGotMoney { iGotMoney users_permissions_user { data { id } } }
                weFinnish {
                  data { id attributes { what order why users_permissions_user { data { id } } } }
                }
                iCanGetMonay {
                  data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                }
                iTransferedTo {
                  data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                }
                users_permissions_users {
                  data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                }
                matanot {
                  data { id attributes { name desc price quant kindOf pic { data { attributes { url formats } } } } }
                }
                forums {
                  data {
                    id
                    attributes {
                      messages(pagination: { limit: 50 }) {
                        data {
                          id
                          attributes {
                            content createdAt
                            users_permissions_user {
                              data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                            }
                          }
                        }
                      }
                    }
                  }
                }
                halukas(filters: { ushar: { eq: true } }) {
                  data {
                    id
                    attributes {
                      senderconf confirmed amount
                      forum { data { id } }
                      usersend { data { id } }
                      userrecive { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
                    }
                  }
                }
                project {
                  data {
                    id
                    attributes {
                      projectName currencyCode
                      profilePic { data { attributes { url formats } } }
                      user_1s {
                        data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                      }
                    }
                  }
                }
              }
            }
          }
          sheirutpends(filters: { archived: { eq: false } }) {
            data {
              id
              attributes {
                price quant total startDate finnishDate createdAt
                conditional
                maagad_offer { data { id attributes { title status_offer } } }
                forum { data { id } }
                ratson_proposal {
                  data {
                    id
                    attributes {
                      kind
                      ratson { data { id attributes { name } } }
                    }
                  }
                }
                matanots {
                  data {
                    id
                    attributes {
                      name kindOf pricingMode estimatedPrice marginPct
                      pic { data { attributes { url } } }
                      matanot_recipe_missions {
                        data { id attributes { hoursPerUnit unitsPerProduct ratePerHour costShape stepCapacity mode notes
                          pendm { data { id attributes { name } } }
                          mesimabetahalich { data { id attributes { name } } }
                        } }
                      }
                      matanot_recipe_resources {
                        data { id attributes { quantityPerUnit pricePerUnit priceMode kindOf costShape stepCapacity mode notes
                          pmash { data { id attributes { name } } }
                          mashabetahalich { data { id attributes { name pricePerUnit kindOf } } }
                        } }
                      }
                    }
                  }
                }
                project {
                  data { id attributes { projectName currencyCode profilePic { data { attributes { url } } } } }
                }
              }
            }
          }
          projects_1s {
            data {
              id
              attributes {
                projectName currencyCode
                profilePic { data { attributes { url formats } } }
                user_1s {
                  data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                }
                sheiruts {
                  data {
                    id
                    attributes {
                      name descrip equaliSplited oneTime archived isApruved
                      price quant total startDate finnishDate
                      iGotIt iTransferMoney moneyTransfered productExepted
                      iGotMoney { iGotMoney users_permissions_user { data { id } } }
                      weFinnish {
                        data { id attributes { what order why users_permissions_user { data { id } } } }
                      }
                      iCanGetMonay {
                        data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                      }
                      iTransferedTo {
                        data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                      }
                      users_permissions_users {
                        data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                      }
                      matanot {
                        data { id attributes { name desc price quant kindOf pic { data { attributes { url formats } } } } }
                      }
                      forums {
                        data {
                          id
                          attributes {
                            messages(pagination: { limit: 50 }) {
                              data {
                                id
                                attributes {
                                  content createdAt
                                  users_permissions_user {
                                    data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                      halukas(filters: { ushar: { eq: true } }) {
                        data {
                          id
                          attributes {
                            senderconf confirmed amount
                            forum { data { id } }
                            usersend { data { id } }
                            userrecive { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
                          }
                        }
                      }
                    }
                  }
                }
                sheirutpends(filters: { archived: { eq: false } }) {
                  data {
                    id
                    attributes {
                      price quant total startDate finnishDate createdAt
                      conditional
                      maagad_offer { data { id attributes { title status_offer } } }
                      forum { data { id } }
                      ratson_proposal {
                        data {
                          id
                          attributes {
                            kind
                            ratson { data { id attributes { name } } }
                          }
                        }
                      }
                      matanots {
                        data {
                          id
                          attributes {
                            name kindOf pricingMode estimatedPrice marginPct
                            pic { data { attributes { url } } }
                            matanot_recipe_missions {
                              data { id attributes { hoursPerUnit unitsPerProduct ratePerHour costShape stepCapacity mode notes
                                pendm { data { id attributes { name } } }
                                mesimabetahalich { data { id attributes { name } } }
                              } }
                            }
                            matanot_recipe_resources {
                              data { id attributes { quantityPerUnit pricePerUnit priceMode kindOf costShape stepCapacity mode notes
                                pmash { data { id attributes { name } } }
                                mashabetahalich { data { id attributes { name pricePerUnit kindOf } } }
                              } }
                            }
                          }
                        }
                      }
                      users_permissions_user {
                        data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }`,
  '125userPendingForMatanot': `query UserPendingForMatanot($uid: ID!, $matId: ID!) {
    sheirutpends(filters: {
      users_permissions_user: { id: { eq: $uid } },
      matanots: { id: { in: [$matId] } },
      archived: { eq: false }
    }) {
      data {
        id
        attributes {
          price quant total startDate finnishDate createdAt
          project { data { id attributes { projectName } } }
        }
      }
    }
  }`,
  '124sheirutForDeal': `query SheirutForDeal($id: ID!) {
    sheirut(id: $id) {
      data {
        id
        attributes {
          name descrip equaliSplited oneTime archived isApruved
          price quant total startDate finnishDate
          iGotIt iTransferMoney moneyTransfered productExepted
          iGotMoney { iGotMoney users_permissions_user { data { id } } }
          weFinnish {
            data { id attributes { what order why users_permissions_user { data { id } } } }
          }
          iCanGetMonay {
            data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
          }
          iTransferedTo {
            data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
          }
          users_permissions_users {
            data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
          }
          matanot {
            data { id attributes { name desc price quant kindOf pic { data { attributes { url formats } } } } }
          }
          forums {
            data {
              id
              attributes {
                messages(pagination: { limit: 50 }) {
                  data {
                    id
                    attributes {
                      content createdAt
                      users_permissions_user {
                        data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                      }
                    }
                  }
                }
              }
            }
          }
          halukas(filters: { ushar: { eq: true } }) {
            data {
              id
              attributes {
                senderconf confirmed amount
                forum { data { id } }
                usersend { data { id } }
                userrecive { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
              }
            }
          }
          project {
            data {
              id
              attributes {
                projectName currencyCode
                profilePic { data { attributes { url formats } } }
                user_1s {
                  data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                }
              }
            }
          }
        }
      }
    }
  }`,

  '125createMatanotRecipeMission': `mutation CreateMatanotRecipeMission(
    $matanot: ID!,
    $pendm: ID,
    $mesimabetahalich: ID,
    $hoursPerUnit: Float!,
    $unitsPerProduct: Float,
    $ratePerHour: Float,
    $mode: ENUM_MATANOTRECIPEMISSION_MODE,
    $notes: String,
    $partof: ID,
    $assignedMember: ID,
    $publishedAt: DateTime
  ) {
    createMatanotRecipeMission(data: {
      matanot: $matanot,
      pendm: $pendm,
      mesimabetahalich: $mesimabetahalich,
      hoursPerUnit: $hoursPerUnit,
      unitsPerProduct: $unitsPerProduct,
      ratePerHour: $ratePerHour,
      mode: $mode,
      notes: $notes,
      partof: $partof,
      assignedMember: $assignedMember,
      publishedAt: $publishedAt
    }) {
      data { id attributes { hoursPerUnit unitsPerProduct mode } }
    }
  }`,

  '126updateMatanotRecipeMission': `mutation UpdateMatanotRecipeMission(
    $id: ID!,
    $hoursPerUnit: Float,
    $unitsPerProduct: Float,
    $ratePerHour: Float,
    $mode: ENUM_MATANOTRECIPEMISSION_MODE,
    $notes: String,
    $mesimabetahalich: ID
  ) {
    updateMatanotRecipeMission(id: $id, data: {
      hoursPerUnit: $hoursPerUnit,
      unitsPerProduct: $unitsPerProduct,
      ratePerHour: $ratePerHour,
      mode: $mode,
      notes: $notes,
      mesimabetahalich: $mesimabetahalich
    }) {
      data { id attributes { hoursPerUnit unitsPerProduct mode } }
    }
  }`,

  '127deleteMatanotRecipeMission': `mutation DeleteMatanotRecipeMission($id: ID!) {
    deleteMatanotRecipeMission(id: $id) {
      data { id }
    }
  }`,

  '128createMatanotRecipeResource': `mutation CreateMatanotRecipeResource(
    $matanot: ID!,
    $pmash: ID,
    $mashabetahalich: ID,
    $quantityPerUnit: Float!,
    $pricePerUnit: Float,
    $kindOf: ENUM_MATANOTRECIPERESOURCE_KINDOF,
    $mode: ENUM_MATANOTRECIPERESOURCE_MODE,
    $notes: String,
    $assignedMember: ID,
    $publishedAt: DateTime
  ) {
    createMatanotRecipeResource(data: {
      matanot: $matanot,
      pmash: $pmash,
      mashabetahalich: $mashabetahalich,
      quantityPerUnit: $quantityPerUnit,
      pricePerUnit: $pricePerUnit,
      kindOf: $kindOf,
      mode: $mode,
      notes: $notes,
      assignedMember: $assignedMember,
      publishedAt: $publishedAt
    }) {
      data { id attributes { quantityPerUnit pricePerUnit mode } }
    }
  }`,

  '129updateMatanotRecipeResource': `mutation UpdateMatanotRecipeResource(
    $id: ID!,
    $quantityPerUnit: Float,
    $pricePerUnit: Float,
    $mode: ENUM_MATANOTRECIPERESOURCE_MODE,
    $notes: String,
    $pmash: ID,
    $mashabetahalich: ID
  ) {
    updateMatanotRecipeResource(id: $id, data: {
      quantityPerUnit: $quantityPerUnit,
      pricePerUnit: $pricePerUnit,
      mode: $mode,
      notes: $notes,
      pmash: $pmash,
      mashabetahalich: $mashabetahalich
    }) {
      data { id attributes { quantityPerUnit pricePerUnit mode } }
    }
  }`,

  // PLAN_POOL_PRODUCT §3.1 — how a BOM line behaves in a group. Separate from
  // 125/128 so a recipe line still saves while 1.0b lacks the fields; written
  // only by createComplexMatanot, after its membership rule.
  '441setRecipeMissionCostShape': `mutation SetRecipeMissionCostShape(
    $id: ID!,
    $costShape: ENUM_MATANOTRECIPEMISSION_COSTSHAPE,
    $stepCapacity: Int
  ) {
    updateMatanotRecipeMission(id: $id, data: { costShape: $costShape, stepCapacity: $stepCapacity }) {
      data { id attributes { costShape stepCapacity } }
    }
  }`,

  '442setRecipeResourceCostShape': `mutation SetRecipeResourceCostShape(
    $id: ID!,
    $costShape: ENUM_MATANOTRECIPERESOURCE_COSTSHAPE,
    $stepCapacity: Int
  ) {
    updateMatanotRecipeResource(id: $id, data: { costShape: $costShape, stepCapacity: $stepCapacity }) {
      data { id attributes { costShape stepCapacity } }
    }
  }`,

  '130deleteMatanotRecipeResource': `mutation DeleteMatanotRecipeResource($id: ID!) {
    deleteMatanotRecipeResource(id: $id) {
      data { id }
    }
  }`,

  '131createSheirutFulfillment': `mutation CreateSheirutFulfillment(
    $sheirut: ID!,
    $matanot: ID!,
    $quantity: Float!,
    $process: ID,
    $agreedPrice: Float,
    $status_process: ENUM_SHEIRUTFULFILLMENT_STATUS_PROCESS,
    $publishedAt: DateTime
  ) {
    createSheirutFulfillment(data: {
      sheirut: $sheirut,
      matanot: $matanot,
      quantity: $quantity,
      process: $process,
      agreedPrice: $agreedPrice,
      status_process: $status_process,
      publishedAt: $publishedAt
    }) {
      data {
        id
        attributes { quantity agreedPrice status_process }
      }
    }
  }`,

  '132updateSheirutFulfillment': `mutation UpdateSheirutFulfillment(
    $id: ID!,
    $agreedPrice: Float,
    $status_process: ENUM_SHEIRUTFULFILLMENT_STATUS_PROCESS,
    $createdMissions: ID,
    $createdMaaps: ID,
    $createdPmashes: ID
  ) {
    updateSheirutFulfillment(id: $id, data: {
      agreedPrice: $agreedPrice,
      status_process: $status_process,
      createdMissions: $createdMissions,
      createdMaaps: $createdMaaps,
      createdPmashes: $createdPmashes
    }) {
      data { id attributes { agreedPrice status_process } }
    }
  }`,

  '134updateMatanotStatus': `mutation UpdateMatanotStatus(
    $id: ID!,
    $status_of_voting: ENUM_MATANOT_STATUS_OF_VOTING,
    $pricingMode: ENUM_MATANOT_PRICINGMODE,
    $estimatedPrice: Float,
    $marginPct: Float,
    $process: ID
  ) {
    updateMatanot(id: $id, data: {
      status_of_voting: $status_of_voting,
      pricingMode: $pricingMode,
      estimatedPrice: $estimatedPrice,
      marginPct: $marginPct,
      process: $process
    }) {
      data {
        id
        attributes { status_of_voting pricingMode estimatedPrice marginPct }
      }
    }
  }`,

  '135approveMatanot': `mutation ApproveMatanot($id: ID!) {
    updateMatanot(id: $id, data: { status_of_voting: active, appruved: true }) {
      data {
        id
        attributes { status_of_voting appruved }
      }
    }
  }`,

  '136createMatanot': `mutation CreateMatanot(
    $projectcreates: ID!,
    $name: String!,
    $desc: String,
    $price: Float,
    $quant: Float,
    $kindOf: ENUM_MATANOT_KINDOF,
    $pic: ID,
    $startDate: DateTime,
    $finnishDate: DateTime,
    $oneForeProject: Boolean,
    $pricingMode: ENUM_MATANOT_PRICINGMODE,
    $marginPct: Float,
    $estimatedPrice: Float,
    $status_of_voting: ENUM_MATANOT_STATUS_OF_VOTING,
    $process: ID,
    $location: ComponentNewLocationInput,
    $entryCurrency: String,
    $entryRate: Float,
    $publishedAt: DateTime
  ) {
    createMatanot(data: {
      projectcreates: [$projectcreates],
      name: $name,
      desc: $desc,
      price: $price,
      quant: $quant,
      kindOf: $kindOf,
      pic: $pic,
      startDate: $startDate,
      finnishDate: $finnishDate,
      oneForeProject: $oneForeProject,
      pricingMode: $pricingMode,
      marginPct: $marginPct,
      estimatedPrice: $estimatedPrice,
      status_of_voting: $status_of_voting,
      process: $process,
      location: $location,
      entryCurrency: $entryCurrency,
      entryRate: $entryRate,
      publishedAt: $publishedAt
    }) {
      data {
        id
        attributes {
          name desc price quant kindOf
          pricingMode marginPct estimatedPrice status_of_voting
          process { data { id } }
        }
      }
    }
  }`,

  // A recipe line's mission proposal. `rishon` = proposed for that member,
  // `iskvua` = recurring. With `archived` + `open_mission` it is the record of
  // a proposal that already became that open mission — the shape voteOnPendm
  // leaves on consensus (createComplexMatanot, one-member rikma).
  '137createPendmForRecipe': `mutation CreatePendmForRecipe(
    $name: String,
    $project: ID,
    $perhour: Float,
    $baseRate: Float,
    $noofhours: Float,
    $descrip: String,
    $iskvua: Boolean,
    $rishon: ID,
    $archived: Boolean,
    $open_mission: ID,
    $publishedAt: DateTime
  ) {
    createPendm(data: {
      name: $name,
      project: $project,
      isglobal: true,
      perhour: $perhour,
      baseRate: $baseRate,
      noofhours: $noofhours,
      descrip: $descrip,
      iskvua: $iskvua,
      rishon: $rishon,
      archived: $archived,
      open_mission: $open_mission,
      publishedAt: $publishedAt
    }) {
      data { id attributes { name isglobal perhour noofhours } }
    }
  }`,

  // Same for a recipe line's resource: `recurring`/`cycleSize` keep a monthly
  // or yearly expense recurring, `selfProposalUser` = the member who brings it,
  // and `archived` + `open_mashaabim` = already that open resource.
  '138createPmashForRecipe': `mutation CreatePmashForRecipe(
    $name: String,
    $project: ID,
    $price: Float,
    $easy: Float,
    $hm: Float,
    $kindOf: ENUM_PMASH_KINDOF,
    $descrip: String,
    $recurring: Boolean,
    $cycleSize: Int,
    $isSelfProposal: Boolean,
    $selfProposalUser: ID,
    $archived: Boolean,
    $open_mashaabim: ID,
    $publishedAt: DateTime
  ) {
    createPmash(data: {
      name: $name,
      project: $project,
      price: $price,
      easy: $easy,
      hm: $hm,
      kindOf: $kindOf,
      descrip: $descrip,
      recurring: $recurring,
      cycleSize: $cycleSize,
      isSelfProposal: $isSelfProposal,
      selfProposalUser: $selfProposalUser,
      archived: $archived,
      open_mashaabim: $open_mashaabim,
      publishedAt: $publishedAt
    }) {
      data { id attributes { name price hm kindOf } }
    }
  }`,

  // An open mission / open resource a recipe line is about to link to
  // (createComplexMatanot): whose rikma it is, and the proposal it came from.
  '384getRecipeOpenMission': `query GetRecipeOpenMission($id: ID!) {
    openMission(id: $id) {
      data {
        id
        attributes {
          name descrip noofhours perhour iskvua
          project { data { id } }
          pendm { data { id } }
        }
      }
    }
  }`,

  '385getRecipeOpenMashaabim': `query GetRecipeOpenMashaabim($id: ID!) {
    openMashaabim(id: $id) {
      data {
        id
        attributes {
          name descrip price easy hm kindOf recurring cycleSize
          project { data { id } }
          pmash { data { id } }
        }
      }
    }
  }`,

  '139createMesimabetahalich': `mutation CreateMesimabetahalich($data: MesimabetahalichInput!) {
    createMesimabetahalich(data: $data) { data { id } }
  }`,

  '140createAct': `mutation CreateAct($data: ActInput!) {
    createAct(data: $data) { data { id } }
  }`,

  '141createMaap': `mutation CreateMaap($data: MaapInput!) {
    createMaap(data: $data) { data { id } }
  }`,

  // The idempotency read before an acceptance maap is created
  // ($lib/server/resources/acceptanceMaap): an open maap of this Sp answering
  // this open resource already exists → reuse it, never a second one.
  'mrFindOpenAcceptanceMaap': `query MrFindOpenAcceptanceMaap($pid: ID!, $spId: ID!, $omId: ID!) {
    maaps(
      filters: {
        project: { id: { eq: $pid } }
        sp: { id: { eq: $spId } }
        open_mashaabim: { id: { eq: $omId } }
        or: [{ archived: { null: true } }, { archived: { eq: false } }]
      }
      sort: "id:asc"
      pagination: { limit: 1 }
    ) { data { id } }
  }`,

  // Same, for a self-proposal (no open resource): only maaps the helper marked
  // as acceptance maaps, so a recurring cycle maap of the same Sp never matches.
  'mrFindOpenSelfAcceptanceMaap': `query MrFindOpenSelfAcceptanceMaap($pid: ID!, $spId: ID!, $name: String!) {
    maaps(
      filters: {
        project: { id: { eq: $pid } }
        sp: { id: { eq: $spId } }
        open_mashaabim: { id: { null: true } }
        isAcceptanceMaap: { eq: true }
        name: { eq: $name }
        or: [{ archived: { null: true } }, { archived: { eq: false } }]
      }
      sort: "id:asc"
      pagination: { limit: 1 }
    ) { data { id } }
  }`,

  /* ─────────────────────────────────────────────────────────────────────
   * Concierge / Ratson — read-only queries (PLAN_CONCIERGE §2.5)
   * Schema additions in §2.1 (status_ratson, extracted_*, chat_forum,
   * process, derivedComplexMatanot, fulfillment_score, last_matched_at)
   * and entities ratson-proposal, ratson-match-job (§2.2 / §2.3).
   * ─────────────────────────────────────────────────────────────────── */

  '105queryRatsonWithProposals': `query QueryRatsonWithProposals($id: ID!) {
    ratson(id: $id) {
      data {
        id
        attributes {
          name
          desc
          longDes
          startDate
          finnishDate
          fulfilled
          allowJoin
          bounti
          totalbounti entryCurrency
          language
          age_group
          frequency
          isOnline
          lat
          lng
          radius
          location_hint
          sub_category
          access_mode
          ai_meta
          pinecone_id
          status_ratson
          createdAt
          fulfillment_score
          last_matched_at
          logo { data { id attributes { url formats } } }
          users_permissions_users {
            data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } }
          }
          vallues { data { id attributes { valueName } } }
          categories { data { id attributes { name } } }
          missions { data { id attributes { missionName } } }
          mashaabims { data { id attributes { name } } }
          matanots { data { id attributes { name } } }
          extracted_missions {
            id
            name
            hoursEst
            importance
            notes
            missions { data { id attributes { missionName } } }
          }
          extracted_resources {
            id
            name
            kindOf
            quantityEst
            importance
            notes
            mashaabims { data { id attributes { name } } }
          }
          # The wish's terms as signed: the stored digest, and the place, which with
          # the fields above is everything the digest is made of
          # (src/lib/wish/termsDigest.ts, PLAN_DIRECT_OFFER §4.3).
          terms_digest
          location { lat lng radius location_hint }
          # A direct offer: who wrote it for her, and when she took it (PLAN_DIRECT_OFFER).
          offered_by { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          claimed_at
          chat_forum { data { id } }
          process { data { id } }
          derivedComplexMatanot { data { id attributes { name } } }
        }
      }
    }
    ratsonProposals(
      filters: { ratson: { id: { eq: $id } } }
      sort: ["match_score:desc","createdAt:desc"]
      pagination: { limit: 50 }
    ) {
      data {
        id
        attributes {
          kind
          status_proposal
          match_score
          total_price entryCurrency
          auto_generated
          createdAt
          proposer_users {
            data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } }
          }
          project { data { id attributes { projectName currencyCode } } }
          matanot { data { id attributes { name } } }
          matbea { data { id attributes { name simbol code } } }
          forum { data { id } }
          negos { data { id } }
          open_mission { data { id } }
          covered_missions { id extracted_mission_idx hours price }
          covered_resources { id extracted_resource_idx quantity price }
          # The signatures on the versions of this proposal - the negotiation
          # (src/lib/wish/proposalRounds.ts).
          ratson_willingness_entry {
            id
            user { data { id } }
            item_kind
            item_idx
            agree
            note
            submittedAt
            willingHours
            willingAmount
            termsDigest
          }
        }
      }
    }
  }`,

  '106listMyRatsons': `query ListMyRatsons($uid: ID!) {
    ratsons(
      filters: { users_permissions_users: { id: { eq: $uid } } }
      sort: ["createdAt:desc"]
      pagination: { limit: 60 }
    ) {
      data {
        id
        attributes {
          name
          desc
          longDes
          startDate
          finnishDate
          fulfilled
          totalbounti entryCurrency
          access_mode
          status_ratson
          fulfillment_score
          last_matched_at
          createdAt
          vallues { data { id attributes { valueName } } }
          categories { data { id attributes { name } } }
          missions { data { id attributes { missionName } } }
          mashaabims { data { id attributes { name } } }
          extracted_missions { id name importance }
          extracted_resources { id name importance }
          ratson_proposals(pagination: { limit: 100 }) {
            data { id attributes { status_proposal } }
          }
        }
      }
    }
  }`,

  // The member's wishes on their way, newest first, for the home ($lib/digest/hubSummary).
  'myWishesInMotion': `query MyWishesInMotion($idL: ID!) {
    ratsons(
      filters: { and: [
        { users_permissions_users: { id: { eq: $idL } } }
        { status_ratson: { in: ["open", "matching", "negotiating"] } }
      ] }
      sort: ["createdAt:desc"]
      pagination: { page: 1, pageSize: 3 }
    ) {
      data { id attributes { name status_ratson createdAt } }
    }
  }`,

  '100updateRatson': `mutation UpdateRatson(
    $id: ID!,
    $name: String,
    $desc: String,
    $longDes: String,
    $startDate: DateTime,
    $finnishDate: DateTime,
    $fulfilled: Boolean,
    $allowJoin: Boolean,
    $bounti: Boolean,
    $totalbounti: Float,
    $logo: ID,
    $vallues: [ID],
    $categories: [ID],
    $missions: [ID],
    $mashaabims: [ID],
    $matanots: [ID],
    $matanots_offered: [ID],
    $users_permissions_users: [ID],
    $status_ratson: ENUM_RATSON_STATUS_RATSON,
    $access_mode: ENUM_RATSON_ACCESS_MODE,
    $sub_category: String,
    $language: String,
    $lat: Float,
    $lng: Float,
    $radius: Long,
    $location_hint: String,
    $frequency: String,
    $isOnline: Boolean,
    $age_group: String,
    $ai_meta: JSON,
    $pinecone_id: String,
    $fulfillment_score: Float,
    $last_matched_at: DateTime,
    $chat_forum: ID,
    $process: ID,
    $derivedComplexMatanot: ID,
    $extracted_missions: [ComponentNewExtractedMissionsInput],
    $extracted_resources: [ComponentNewExtractedResourcesInput]
  ) {
    updateRatson(
      id: $id,
      data: {
        name: $name,
        desc: $desc,
        longDes: $longDes,
        startDate: $startDate,
        finnishDate: $finnishDate,
        fulfilled: $fulfilled,
        allowJoin: $allowJoin,
        bounti: $bounti,
        totalbounti: $totalbounti,
        logo: $logo,
        vallues: $vallues,
        categories: $categories,
        missions: $missions,
        mashaabims: $mashaabims,
        matanots: $matanots,
        matanots_offered: $matanots_offered,
        users_permissions_users: $users_permissions_users,
        status_ratson: $status_ratson,
        access_mode: $access_mode,
        sub_category: $sub_category,
        language: $language,
        lat: $lat,
        lng: $lng,
        radius: $radius,
        location_hint: $location_hint,
        frequency: $frequency,
        isOnline: $isOnline,
        age_group: $age_group,
        ai_meta: $ai_meta,
        pinecone_id: $pinecone_id,
        fulfillment_score: $fulfillment_score,
        last_matched_at: $last_matched_at,
        chat_forum: $chat_forum,
        process: $process,
        derivedComplexMatanot: $derivedComplexMatanot,
        extracted_missions: $extracted_missions,
        extracted_resources: $extracted_resources
      }
    ) {
      data { id attributes { status_ratson fulfillment_score last_matched_at } }
    }
  }`,

  '101createRatsonProposal': `mutation CreateRatsonProposal(
    $ratson: ID!,
    $kind: ENUM_RATSONPROPOSAL_KIND,
    $status_proposal: ENUM_RATSONPROPOSAL_STATUS_PROPOSAL,
    $matanot: ID,
    $project: ID,
    $proposer_users: [ID],
    $total_price: Float,
    $matbea: ID,
    $forum: ID,
    $match_score: Float,
    $auto_generated: Boolean,
    $covered_missions: [ComponentNewCoveredMissionsInput],
    $covered_resources: [ComponentNewCoveredResourcesInput],
    $open_mission: ID,
    $publishedAt: DateTime
  ) {
    createRatsonProposal(
      data: {
        ratson: $ratson,
        kind: $kind,
        status_proposal: $status_proposal,
        matanot: $matanot,
        project: $project,
        proposer_users: $proposer_users,
        total_price: $total_price,
        matbea: $matbea,
        forum: $forum,
        match_score: $match_score,
        auto_generated: $auto_generated,
        covered_missions: $covered_missions,
        covered_resources: $covered_resources,
        open_mission: $open_mission,
        publishedAt: $publishedAt
      }
    ) {
      data { id attributes { status_proposal kind match_score } }
    }
  }`,

  '102updateRatsonProposal': `mutation UpdateRatsonProposal(
    $id: ID!,
    $kind: ENUM_RATSONPROPOSAL_KIND,
    $status_proposal: ENUM_RATSONPROPOSAL_STATUS_PROPOSAL,
    $matanot: ID,
    $project: ID,
    $proposer_users: [ID],
    $total_price: Float,
    $matbea: ID,
    $forum: ID,
    $match_score: Float,
    $auto_generated: Boolean,
    $covered_missions: [ComponentNewCoveredMissionsInput],
    $covered_resources: [ComponentNewCoveredResourcesInput],
    $negos: [ID]
  ) {
    updateRatsonProposal(
      id: $id,
      data: {
        kind: $kind,
        status_proposal: $status_proposal,
        matanot: $matanot,
        project: $project,
        proposer_users: $proposer_users,
        total_price: $total_price,
        matbea: $matbea,
        forum: $forum,
        match_score: $match_score,
        auto_generated: $auto_generated,
        covered_missions: $covered_missions,
        covered_resources: $covered_resources,
        negos: $negos
      }
    ) {
      data { id attributes { status_proposal match_score } }
    }
  }`,

  '107listRatsonsForProject': `query ListRatsonsForProject($projectId: ID!, $limit: Int) {
    ratsonProposals(
      filters: { project: { id: { eq: $projectId } } }
      sort: ["createdAt:desc"]
      pagination: { limit: $limit }
    ) {
      data {
        id
        attributes {
          status_proposal
          kind
          match_score
          createdAt
          ratson {
            data {
              id
              attributes {
                name
                longDes
                status_ratson
                totalbounti
                startDate
                finnishDate
                createdAt
                vallues { data { id attributes { valueName } } }
                categories { data { id attributes { name } } }
              }
            }
          }
        }
      }
    }
  }`,

  '108createRatsonMatchJob': `mutation CreateRatsonMatchJob(
    $ratson: ID!,
    $mode: ENUM_RATSONMATCHJOB_MODE,
    $started_at: DateTime,
    $finished_at: DateTime,
    $proposals_created: Int,
    $error: String,
    $publishedAt: DateTime
  ) {
    createRatsonMatchJob(
      data: {
        ratson: $ratson,
        mode: $mode,
        started_at: $started_at,
        finished_at: $finished_at,
        proposals_created: $proposals_created,
        error: $error,
        publishedAt: $publishedAt
      }
    ) {
      data { id attributes { mode proposals_created } }
    }
  }`,

  '110listCandidateMatanots': `query ListCandidateMatanots($limit: Int) {
    matanots(
      filters: { and: [ { archived: { eq: false }
        status_of_voting: { eq: "active" } }, ${NOT_ARCHIVED} ] }
      pagination: { limit: $limit }
    ) {
      data {
        id
        attributes {
          name
          discoveryKeywords
          price
          estimatedPrice
          pricingMode
          lat
          lng
          radius
          location { lat lng radius location_mode }
          categories { data { id attributes { name } } }
          projectcreates {
            data {
              id
              attributes {
                projectName
                location { lat lng radius location_mode }
                vallues { data { id attributes { valueName } } }
              }
            }
          }
        }
      }
    }
  }`,

  '109listOpenRatsons': `query ListOpenRatsons($limit: Int) {
    ratsons(
      filters: {
        fulfilled: { eq: false }
        status_ratson: { in: ["open", "matching", "negotiating"] }
      }
      sort: ["createdAt:desc"]
      pagination: { limit: $limit }
    ) {
      data {
        id
        attributes {
          name
          desc
          longDes
          startDate
          finnishDate
          totalbounti entryCurrency
          lat
          lng
          sub_category
          status_ratson
          createdAt
          users_permissions_users {
            data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } }
          }
          vallues { data { id attributes { valueName } } }
          categories { data { id attributes { name } } }
        }
      }
    }
  }`,

  /* ── Concierge: wish invitations addressed to me (PLAN_CONCIERGE §5) ──────────
   * Personal surface for `requestSuggestion` Track B: a wisher invited *this*
   * user to fill a need (proposer_users contains me). Track A (matanot service
   * requests) already surface as Sheirutpends in /deals "pending"; this is the
   * person/resource invitation that otherwise only lived as a /lev notification.
   */
  '111listMyWishInvitations': `query ListMyWishInvitations($uid: ID!, $limit: Int) {
    ratsonProposals(
      filters: {
        proposer_users: { id: { eq: $uid } }
        status_proposal: { in: ["suggested", "viewed"] }
      }
      sort: ["createdAt:desc"]
      pagination: { limit: $limit }
    ) {
      data {
        id
        attributes {
          status_proposal
          kind
          total_price entryCurrency
          createdAt
          forum { data { id } }
          open_mission { data { id } }
          matanot { data { id } }
          project { data { id attributes { currencyCode } } }
          covered_missions { id extracted_mission_idx hours price }
          covered_resources { id extracted_resource_idx quantity price }
          # The signatures on the versions of this proposal - whose move it is
          # (src/lib/wish/proposalRounds.ts).
          ratson_willingness_entry {
            id
            user { data { id } }
            item_kind
            item_idx
            agree
            note
            submittedAt
            willingHours
            willingAmount
            termsDigest
          }
          ratson {
            data {
              id
              attributes {
                name
                desc
                longDes
                status_ratson
                startDate
                finnishDate
                bounti
                totalbounti entryCurrency
                terms_digest
                chat_forum { data { id } }
                users_permissions_users {
                  data {
                    id
                    attributes {
                      username nameLatin nameArabic nameCyrillic nameHebrew
                      profilePic { data { attributes { url } } }
                    }
                  }
                }
                vallues { data { id attributes { valueName } } }
                categories { data { id attributes { name } } }
              }
            }
          }
        }
      }
    }
  }`,

  /* ── Concierge: provider response → complex-matanot binding (PLAN_CONCIERGE §5.3) ──
   * 139 creates the wish's aggregator product WITHOUT a project (neutral, anchored
   * only to the wish's process) — the assembly-phase product per the two-phase model.
   * 112 records the provider's commitment on the proposal (willingness + status).
   */
  '139createWishMatanot': `mutation CreateWishMatanot(
    $name: String!,
    $desc: String,
    $pricingMode: ENUM_MATANOT_PRICINGMODE,
    $estimatedPrice: Float,
    $status_of_voting: ENUM_MATANOT_STATUS_OF_VOTING,
    $process: ID,
    $publishedAt: DateTime
  ) {
    createMatanot(data: {
      name: $name,
      desc: $desc,
      pricingMode: $pricingMode,
      estimatedPrice: $estimatedPrice,
      price: $estimatedPrice,
      status_of_voting: $status_of_voting,
      process: $process,
      publishedAt: $publishedAt
    }) {
      data { id attributes { name pricingMode status_of_voting } }
    }
  }`,

  '141listMyWeavesDetailed': `query ListMyWeavesDetailed($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data {
        attributes {
          projects_1s {
            data {
              id
              attributes {
                projectName
                restime
                profilePic { data { attributes { url } } }
                user_1s { data { id } }
              }
            }
          }
        }
      }
    }
  }`,

  '143assignRecipeMissionMember': `mutation AssignRecipeMissionMember($id: ID!, $assignedMember: ID) {
    updateMatanotRecipeMission(id: $id, data: { assignedMember: $assignedMember }) {
      data { id attributes { mode } }
    }
  }`,

  '144assignRecipeResourceMember': `mutation AssignRecipeResourceMember($id: ID!, $assignedMember: ID) {
    updateMatanotRecipeResource(id: $id, data: { assignedMember: $assignedMember }) {
      data { id attributes { mode } }
    }
  }`,

  /* ── Concierge: materialize phase (PLAN_CONCIERGE §5.3 phase 2 / M7) ────────
   * 166 creates the dedicated partner weave (providers = members; the customer
   * is the *client* of the resulting Sheirut, NOT a member). 167 hosts the
   * composed product on that weave and activates it. 168 reads the BOM lines
   * with their assignedMember so the action can verify readiness + collect the
   * providers before producing the deal via the existing createSheirutFromPending.
   */
  '166crWishWeave': `mutation CrWishWeave($members: [ID], $projectName: String!, $descripFor: String, $publishedAt: DateTime, $isOt: Boolean, $profilePic: ID) {
    createProject(data: {
      user_1s: $members,
      projectName: $projectName,
      descripFor: $descripFor,
      isOt: $isOt,
      profilePic: $profilePic,
      publishedAt: $publishedAt
    }) {
      data { id attributes { projectName } }
    }
  }`,

  // A wish's product is made for ONE customer, so it is hosted out of discovery
  // and carries the agreed total as its price (not the 0 of the empty shell).
  '167hostWishMatanot': `mutation HostWishMatanot($id: ID!, $projectcreates: ID!, $publishedAt: DateTime, $price: Float, $hideFromDiscovery: Boolean) {
    updateMatanot(id: $id, data: {
      projectcreates: [$projectcreates],
      status_of_voting: active,
      publishedAt: $publishedAt,
      price: $price,
      hideFromDiscovery: $hideFromDiscovery
    }) {
      data { id attributes { status_of_voting } }
    }
  }`,

  '168wishRecipeForMaterialize': `query WishRecipeForMaterialize($id: ID!) {
    matanot(id: $id) {
      data {
        id
        attributes {
          name
          pricingMode
          estimatedPrice
          matanot_recipe_missions {
            data {
              id
              attributes {
                hoursPerUnit
                unitsPerProduct
                ratePerHour
                mode
                notes
                assignedMember { data { id } }
                pendm { data { id attributes { name descrip } } }
              }
            }
          }
          matanot_recipe_resources {
            data {
              id
              attributes {
                quantityPerUnit
                pricePerUnit priceMode
                kindOf
                mode
                notes
                assignedMember { data { id } }
                pmash { data { id attributes { name descrip } } }
              }
            }
          }
        }
      }
    }
  }`,

  /* ── Weave creation (baci.svelte "יצירת רקמה") ────────────────────────────
   * Reusable project-creation flow moved server-side so the JWT stays in the
   * HttpOnly cookie. `baciFormData` feeds the create form (vallue options +
   * existing project names for the uniqueness check). `crVallue` mints any
   * vallue the user typed that doesn't exist yet. `crWeaveFull` creates the
   * project itself with all the form fields (creator = sole member). */
  // `locale` on each localization so the client can pick the row for the user's
  // language instead of blindly taking localizations[0] — and can tell an
  // untranslated value apart from a translated one (an untranslated row used to
  // surface its raw slug, e.g. "altroisem", inside the Hebrew picker).
  'baciFormData': `query BaciFormData {
    vallues(sort: "valueName:asc") {
      data { id attributes { valueName localizations { data { attributes { valueName locale } } } } }
    }
    projects { data { attributes { projectName } } }
  }`,

  'crVallue': `mutation CrVallue($valueName: String!, $publishedAt: DateTime) {
    createVallue(data: { valueName: $valueName, publishedAt: $publishedAt }) {
      data { id attributes { valueName } }
    }
  }`,

  'crWeaveFull': `mutation CrWeaveFull(
    $members: [ID],
    $projectName: String!,
    $publicDescription: String,
    $descripFor: String,
    $linkToWebsite: String,
    $vallues: [ID],
    $restime: ENUM_PROJECT_RESTIME,
    $timeToP: ENUM_PROJECT_TIMETOP,
    $profilePic: ID,
    $isOt: Boolean,
    $currencyCode: String,
    $publishedAt: DateTime
  ) {
    createProject(data: {
      user_1s: $members,
      projectName: $projectName,
      publicDescription: $publicDescription,
      descripFor: $descripFor,
      linkToWebsite: $linkToWebsite,
      vallues: $vallues,
      restime: $restime,
      timeToP: $timeToP,
      profilePic: $profilePic,
      isOt: $isOt,
      currencyCode: $currencyCode,
      publishedAt: $publishedAt
    }) {
      data { id attributes { projectName } }
    }
  }`,

  /* ── Concierge: publish a wish need to the community lev feed (PLAN_CONCIERGE
   * §5.2). 169/170 create a project-LESS open-mission / open-mashaabim linked to
   * the source wish (ratson) with source='concierge'. They surface to matching
   * users through the existing skill/role → open_missions (and sp → open_mashaabims)
   * suggestion matcher — no project required. 172 resolves skill names → ids so the
   * published mission carries the matching dimensions. */
  '169crWishOpenMission': `mutation CrWishOpenMission(
    $name: String!,
    $descrip: String,
    $hearotMeyuchadot: String,
    $noofhours: Float,
    $perhour: Float,
    $isMust: Boolean,
    $ratson: ID,
    $pendm: ID,
    $mission: ID,
    $skills: [ID],
    $tafkidims: [ID],
    $work_ways: [ID],
    $source: ENUM_OPENMISSION_SOURCE,
    $location: ComponentNewLocationInput,
    $sqadualed: DateTime,
    $publishedAt: DateTime
  ) {
    createOpenMission(data: {
      name: $name,
      descrip: $descrip,
      hearotMeyuchadot: $hearotMeyuchadot,
      noofhours: $noofhours,
      perhour: $perhour,
      isMust: $isMust,
      archived: false,
      ratson: $ratson,
      pendm: $pendm,
      mission: $mission,
      skills: $skills,
      tafkidims: $tafkidims,
      work_ways: $work_ways,
      source: $source,
      location: $location,
      sqadualed: $sqadualed,
      publishedAt: $publishedAt
    }) {
      data { id attributes { name } }
    }
  }`,

  '170crWishOpenMashaabim': `mutation CrWishOpenMashaabim(
    $name: String!,
    $descrip: String,
    $spnot: String,
    $price: Float,
    $easy: Float,
    $hm: Float,
    $kindOf: ENUM_OPENMASHAABIM_KINDOF,
    $isMust: Boolean,
    $ratson: ID,
    $pmash: ID,
    $mashaabim: ID,
    $source: ENUM_OPENMASHAABIM_SOURCE,
    $linkto: String,
    $recurring: Boolean,
    $location: ComponentNewLocationInput,
    $sqadualed: DateTime,
    $sqadualedf: DateTime,
    $publishedAt: DateTime
  ) {
    createOpenMashaabim(data: {
      name: $name,
      descrip: $descrip,
      spnot: $spnot,
      price: $price,
      easy: $easy,
      hm: $hm,
      kindOf: $kindOf,
      isMust: $isMust,
      archived: false,
      ratson: $ratson,
      pmash: $pmash,
      mashaabim: $mashaabim,
      source: $source,
      linkto: $linkto,
      recurring: $recurring,
      location: $location,
      sqadualed: $sqadualed,
      sqadualedf: $sqadualedf,
      publishedAt: $publishedAt
    }) {
      data { id attributes { name } }
    }
  }`,

  '172resolveSkillsByName': `query ResolveSkillsByName($names: [String]) {
    skills(filters: { skillName: { in: $names } }, pagination: { limit: 50 }) {
      data { id attributes { skillName } }
    }
  }`,

  // A counter on a wish proposal: the new standing version (the covered slot and the
  // total) and the signature log, in one write — so nobody ever reads the new terms
  // against the old signatures. Server-only (the action checks whose turn it is).
  '387counterRatsonProposal': `mutation CounterRatsonProposal(
    $id: ID!,
    $total_price: Float,
    $covered_missions: [ComponentNewCoveredMissionsInput],
    $covered_resources: [ComponentNewCoveredResourcesInput],
    $ratson_willingness_entry: [ComponentNewWillingnessEntriesInput]
  ) {
    updateRatsonProposal(
      id: $id,
      data: {
        total_price: $total_price,
        covered_missions: $covered_missions,
        covered_resources: $covered_resources,
        ratson_willingness_entry: $ratson_willingness_entry
      }
    ) {
      data { id attributes { total_price status_proposal } }
    }
  }`,

  // The wish's own pace — how long the other side has before silence answers for them.
  // Read and written on their own, never inside qid 105: Ratson.restime exists only once
  // 1.0b is deployed, and a field the backend does not know would fail the whole wish page
  // rather than just this lookup (callers fall back to the 48 h default).
  '388getRatsonRestime': `query GetRatsonRestime($id: ID!) {
    ratson(id: $id) {
      data { id attributes { restime } }
    }
  }`,

  '389setRatsonRestime': `mutation SetRatsonRestime($id: ID!, $restime: ENUM_RATSON_RESTIME) {
    updateRatson(id: $id, data: { restime: $restime }) {
      data { id attributes { restime } }
    }
  }`,

  // Whether someone without an account may open the wish ($lib/server/wish/guestView). On
  // their own for the same reason as the pace: Ratson.guestView exists only once 1.0b is
  // deployed, and until then every wish simply reads as members only.
  'wishGuestView': `query WishGuestView($id: ID!) {
    ratson(id: $id) {
      data { id attributes { guestView access_mode status_ratson } }
    }
  }`,

  'setRatsonGuestView': `mutation SetRatsonGuestView($id: ID!, $open: Boolean!) {
    updateRatson(id: $id, data: { guestView: $open }) {
      data { id }
    }
  }`,

  // Of the wishes 220 puts on the map, the ones a guest may see. Ids only.
  'guestOpenWishes': `query GuestOpenWishes {
    ratsons(
      filters: {
        and: [
          { guestView: { eq: true } }
          { access_mode: { eq: "free_threshold" } }
          { status_ratson: { in: ["open", "matching"] } }
          { or: [{ allowJoin: { eq: true } }, { joinKind: { notIn: ["solo"] } }] }
        ]
      }
      pagination: { limit: 250 }
      sort: "createdAt:desc"
    ) {
      data { id }
    }
  }`,

  // The silence clock of a wish proposal. The whatami is the relation's own name —
  // the timegrama dispatcher reads attributes[whatami] — exactly as for roster_period.
  '390createTimegramaForRatsonProposal': `mutation CreateTimegramaForRatsonProposal($date: DateTime, $ratson_proposal: ID) {
    createTimegrama(data: { date: $date, whatami: "ratson_proposal", ratson_proposal: $ratson_proposal, done: false }) {
      data { id }
    }
  }`,

  '391ratsonOfProposal': `query RatsonOfProposal($id: ID!) {
    ratsonProposal(id: $id) {
      data { id attributes { status_proposal ratson { data { id } } } }
    }
  }`,

  '392getOpenMissionArchived': `query GetOpenMissionArchived($id: ID!) {
    openMission(id: $id) {
      data { id attributes { archived } }
    }
  }`,

  // "Hide" instead of "reject" (C-10): the wisher stops seeing a proposal; the provider is
  // told nothing, because nothing was decided. A separate qid on purpose — a field the
  // backend does not know yet would break qid 105 and the whole heart if it sat inside them.
  '393hideRatsonProposal': `mutation HideRatsonProposal($id: ID!, $hidden: Boolean) {
    updateRatsonProposal(id: $id, data: { hidden_by_wisher: $hidden }) {
      data { id attributes { hidden_by_wisher } }
    }
  }`,

  // The money loop of a wish deal (C-17): what a completed customer payment needs to know
  // about its sheirut — the rikma, the product, whether it came from a wish (the product's
  // own `ratson`), what the deal costs and what has already been recorded against it.
  '395sheirutPaymentContext': `query SheirutPaymentContext($id: ID!) {
    sheirut(id: $id) {
      data {
        id
        attributes {
          total
          quant
          project { data { id } }
          matanot { data { id attributes { ratson { data { id } } } } }
          users_permissions_users { data { id } }
          sales { data { id attributes { in externalId } } }
        }
      }
    }
  }`,

  // The customer's payment, recorded as the rikma's income held by whoever received it. Both
  // sides have attested the money moved (she sent, they received), so the holder claim is
  // already `confirmed` — no second consent round. The split mechanism takes it from here.
  '396createSheirutPaymentSale': `mutation CreateSheirutPaymentSale(
    $project: ID!,
    $matanot: ID!,
    $holder: ID!,
    $customer: ID,
    $reporter: ID,
    $sheirut: ID!,
    $in: Float!,
    $unit: Float!,
    $date: DateTime!,
    $externalId: String
  ) {
    createSale(data: {
      project: $project,
      matanot: $matanot,
      users_permissions_user: $holder,
      customer: $customer,
      reporter: $reporter,
      sheiruts: [$sheirut],
      in: $in,
      unit: $unit,
      date: $date,
      publishedAt: $date,
      holderStatus: confirmed,
      externalId: $externalId
    }) {
      data { id attributes { in } }
    }
  }`,

  // What the customer of a wish deal owes (C-14, $lib/sheirut/dealDue): the price she agreed
  // per BOM line (the ceiling), the missions the deal made in its rikma with what the rikma
  // approved on each (the bill), and what she has sent / what was recorded so far. Read by
  // createSheirutHaluka and the payment record on the server, and by the deal page as its
  // customer or member (the page checks the role, as with 124sheirutForDeal).
  '397sheirutDealDue': `query SheirutDealDue($id: ID!) {
    sheirut(id: $id) {
      data {
        id
        attributes {
          total
          quant
          moneyTransfered
          iGotMoney { id iGotMoney users_permissions_user { data { id } } }
          users_permissions_users { data { id } }
          halukas(pagination: { limit: -1 }) { data { id attributes { amount senderconf confirmed usersend { data { id } } userrecive { data { id } } } } }
          sales(pagination: { limit: -1 }) { data { id attributes { in externalId } } }
          matanot {
            data {
              id
              attributes {
                name
                ratson { data { id } }
                matanot_recipe_missions(pagination: { limit: -1 }) {
                  data {
                    id
                    attributes {
                      hoursPerUnit
                      unitsPerProduct
                      ratePerHour
                      mode
                      notes
                      assignedMember { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                      pendm { data { id attributes { name rishon { data { id } } } } }
                      mesimabetahalich { data { id } }
                    }
                  }
                }
                matanot_recipe_resources(pagination: { limit: -1 }) {
                  data {
                    id
                    attributes {
                      quantityPerUnit
                      pricePerUnit priceMode
                      mode
                      notes
                      assignedMember { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                      pmash { data { id attributes { name } } }
                    }
                  }
                }
              }
            }
          }
          project {
            data {
              id
              attributes {
                user_1s { data { id } }
                mesimabetahaliches(pagination: { limit: -1 }) {
                  data {
                    id
                    attributes {
                      name
                      hoursassinged
                      perhour
                      finnished
                      lifecycle
                      users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                      finnished_missions(pagination: { limit: -1 }) { data { id attributes { noofhours total } } }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }`,

  // More hours on a part of a wish deal (C-14, $lib/server/sheirut/dealEdit): the deals a
  // mission's rikma sold — each read with 397 to find the one whose BOM line the mission
  // carries. Server-only: the archive vote and the silence clock ask it.
  '398missionDeals': `query MissionDeals($id: ID!) {
    mesimabetahalich(id: $id) {
      data {
        id
        attributes {
          project { data { id attributes {
            sheiruts(filters: { archived: { ne: true } }, pagination: { limit: -1 }) {
              data { id attributes { matanot { data { id attributes { ratson { data { id } } } } } } }
            }
          } } }
        }
      }
    }
  }`,

  // A mission's approvals that are still open, with whether their silence clock is closed —
  // the ones held above a deal part's ceiling wait for the customer and are released when
  // the part is raised (docs/inprogress/PLAN_DEAL_PRICING_TRACKS.md §3.2, $lib/server/sheirut/overCap).
  // Server-only. `archived` is null on old rows, so "open" is null-or-false, never a bare ne.
  '468missionOpenFiniapruvals': `query MissionOpenFiniapruvals($id: ID!) {
    finiapruvals(
      filters: { and: [
        { mesimabetahalich: { id: { eq: $id } } },
        { or: [{ archived: { null: true } }, { archived: { eq: false } }] }
      ] }
      sort: "id:asc"
      pagination: { limit: 100 }
    ) {
      data { id attributes { timegrama { data { id attributes { done } } } } }
    }
  }`,

  // The pricing tracks of a wish: its own, and each proposal's with its status
  // ($lib/server/wish/pricingTrack, PLAN_DEAL_PRICING_TRACKS P1–P2). Its own qid so a
  // backend without the field fails only this read, which every caller treats as "none".
  '469ratsonPricingTrack': `query RatsonPricingTrack($id: ID!) {
    ratson(id: $id) { data { id attributes { pricingTrack } } }
    ratsonProposals(filters: { ratson: { id: { eq: $id } } }, pagination: { limit: 100 }) {
      data { id attributes { pricingTrack status_proposal } }
    }
  }`,

  // Writing a track — apart from 100/387 so those never carry a type an older backend
  // lacks. Called only while PUBLIC_PRICING_TRACKS is on.
  '470setRatsonPricingTrack': `mutation SetRatsonPricingTrack($id: ID!, $track: ENUM_RATSON_PRICINGTRACK) {
    updateRatson(id: $id, data: { pricingTrack: $track }) { data { id } }
  }`,
  '471setProposalPricingTrack': `mutation SetProposalPricingTrack($id: ID!, $track: ENUM_RATSONPROPOSAL_PRICINGTRACK) {
    updateRatsonProposal(id: $id, data: { pricingTrack: $track }) { data { id } }
  }`,
  // The track each deal was signed under — who co-signs a change to it (P3). Apart from
  // the deal reads so none of them carries a field an older backend lacks.
  '472sheirutPricingTracks': `query SheirutPricingTracks($ids: [ID]) {
    sheiruts(filters: { id: { in: $ids } }, pagination: { limit: 100 }) {
      data { id attributes { pricingTrack } }
    }
  }`,

  // Receiving a fixed-price deal — the `dealReceipt` Decision (P6, $lib/server/deal/receipt).
  // Not linked to `projects`: an open project Decision is a vote card for the whole rikma,
  // and this one is between the rikma and its customer.
  '473dealReceipt': `query DealReceipt($id: ID!) {
    sheirut(id: $id) { data { id attributes {
      productExepted
      users_permissions_users { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
      project { data { id attributes { restime user_1s { data { id } } } } }
      receipt_decisions(filters: { kind: { eq: "dealReceipt" } }, sort: ["id:desc"], pagination: { limit: 1 }) {
        data { id attributes {
          archived
          vots { what why order zman ide users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } }
          timegrama { data { id attributes { date done } } }
        } }
      }
    } } }
  }`,
  '474createDealReceipt': `mutation CreateDealReceipt($data: DecisionInput!) {
    createDecision(data: $data) { data { id } }
  }`,
  '475updateDealReceipt': `mutation UpdateDealReceipt($id: ID!, $data: DecisionInput!) {
    updateDecision(id: $id, data: $data) { data { id } }
  }`,
  '476dealReceiptClock': `mutation DealReceiptClock($date: DateTime!, $decision: ID!) {
    createTimegrama(data: { date: $date, done: false, whatami: "decision", decision: $decision }) { data { id } }
  }`,
  '477dealReceiptDecision': `query DealReceiptDecision($id: ID!) {
    decision(id: $id) { data { id attributes { kind archived receiptDeal { data { id } } } } }
  }`,

  // "Work at your place" on a line of the plan (§3.4): on a fixed price she still approves
  // who does it. Apart from the deal reads, so none of them carries a field an older
  // backend lacks ($lib/server/deal/atCustomer).
  '478recipeLinesAtCustomer': `query RecipeLinesAtCustomer($mids: [ID], $rids: [ID]) {
    matanotRecipeMissions(filters: { id: { in: $mids } }, pagination: { limit: 100 }) { data { id attributes { atCustomer } } }
    matanotRecipeResources(filters: { id: { in: $rids } }, pagination: { limit: 100 }) { data { id attributes { atCustomer } } }
  }`,
  '479setRecipeMissionAtCustomer': `mutation SetRecipeMissionAtCustomer($id: ID!, $atCustomer: Boolean) {
    updateMatanotRecipeMission(id: $id, data: { atCustomer: $atCustomer }) { data { id } }
  }`,
  '480setRecipeResourceAtCustomer': `mutation SetRecipeResourceAtCustomer($id: ID!, $atCustomer: Boolean) {
    updateMatanotRecipeResource(id: $id, data: { atCustomer: $atCustomer }) { data { id } }
  }`,

  // A part's new terms, once the rikma and the customer signed them: its ceiling follows.
  '399updateDealLineTerms': `mutation UpdateDealLineTerms($id: ID!, $hoursPerUnit: Float, $ratePerHour: Float) {
    updateMatanotRecipeMission(id: $id, data: { hoursPerUnit: $hoursPerUnit, ratePerHour: $ratePerHour, unitsPerProduct: 1 }) {
      data { id attributes { hoursPerUnit ratePerHour } }
    }
  }`,

  // The open requests for more hours on a deal's missions — the deal page lists them for
  // its customer to sign or counter (the page checks the role, as with 124).
  '400dealEdits': `query DealEdits($missions: [ID]) {
    decisions(
      filters: { and: [
        { kind: { in: ["editObject", "archiveObject"] } },
        { archived: { eq: false } },
        { archMesimabetahalich: { id: { in: $missions } } }
      ] }
      pagination: { limit: 50 }
    ) {
      data {
        id
        attributes {
          kind
          decisionName
          archWhy
          archMesimabetahalich { data { id } }
          vots { what order zman users_permissions_user { data { id } } }
          negoarch { ordern mode why zman hm price proposedBy { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } }
          timegrama { data { id attributes { date done } } }
          projects { data { id attributes { user_1s { data { id } } } } }
        }
      }
    }
  }`,

  // An open change to the recipe of this deal's product (PLAN_PRODUCT_FORM_UNIFIED P3).
  // Best-effort: until `negoarch.bom` is deployed it errors and nothing is listed.
  'dealRecipeEdits': `query DealRecipeEdits($id: ID!) {
    decisions(
      filters: { and: [
        { kind: { eq: "editObject" } },
        { archived: { eq: false } },
        { archMatanot: { sheiruts: { id: { eq: $id } } } }
      ] }
      pagination: { limit: 10 }
    ) {
      data {
        id
        attributes {
          vots { what order users_permissions_user { data { id } } }
          negoarch { ordern mode why bom }
          timegrama { data { attributes { date } } }
          projects { data { attributes { user_1s { data { id } } } } }
        }
      }
    }
  }`,

  // The proposals the caller (idL, replaced with the signed-in user) has hidden on her own
  // wishes — a best-effort read: before 1.0b is deployed it errors and nothing is hidden.
  '394hiddenWishProposals': `query HiddenWishProposals($idL: ID!) {
    ratsonProposals(
      filters: { and: [
        { hidden_by_wisher: { eq: true } },
        { ratson: { users_permissions_users: { id: { eq: $idL } } } }
      ] }
      pagination: { limit: 200 }
    ) {
      data { id }
    }
  }`,

  '112commitWishWillingness': `mutation CommitWishWillingness(
    $id: ID!,
    $status_proposal: ENUM_RATSONPROPOSAL_STATUS_PROPOSAL,
    $total_price: Float,
    $ratson_willingness_entry: [ComponentNewWillingnessEntriesInput]
  ) {
    updateRatsonProposal(
      id: $id,
      data: {
        status_proposal: $status_proposal,
        total_price: $total_price,
        ratson_willingness_entry: $ratson_willingness_entry
      }
    ) {
      data { id attributes { status_proposal } }
    }
  }`,

  // ── Mission creation / edit ────────────────────────────────────────────────

  '162getMissionForEdit': `query GetMissionForEdit($id: ID!) {
    mission(id: $id) {
      data {
        id
        attributes {
          missionName
          descrip
          skills {
            data {
              id
              attributes {
                skillName
                localizations { data { attributes { skillName } } }
              }
            }
          }
          tafkidims {
            data {
              id
              attributes {
                roleDescription
                localizations { data { attributes { roleDescription } } }
              }
            }
          }
          work_ways {
            data {
              id
              attributes {
                workWayName
                localizations { data { attributes { workWayName } } }
              }
            }
          }
        }
      }
    }
  }`,

  '163createPendm': `mutation CreatePendmFull(
    $projectId: ID!
    $missionId: ID!
    $name: String!
    $descrip: String
    $skills: [ID]
    $tafkidims: [ID]
    $workWays: [ID]
    $vallues: [ID]
    $noofhours: Float
    $perhour: Float
    $baseRate: Float
    $iskvua: Boolean
    $howMeny: Long
    $isshift: Boolean
    $sqadualed: DateTime
    $dates: DateTime
    $publicklinks: String
    $privatlinks: String
    $hearotMeyuchadot: String
    $users: [ComponentProjectsPendmnegoInput]
    $location: ComponentNewLocationInput
    $stipendRate: Float
    $stipendCostShare: Float
    $stipendMode: ENUM_PENDM_STIPENDMODE
    $stipendFunder: ID
    $entryCurrency: String
    $entryRate: Float
    $publishedAt: DateTime!
  ) {
    createPendm(data: {
      project: $projectId
      mission: $missionId
      name: $name
      descrip: $descrip
      skills: $skills
      tafkidims: $tafkidims
      work_ways: $workWays
      vallues: $vallues
      noofhours: $noofhours
      perhour: $perhour
      baseRate: $baseRate
      iskvua: $iskvua
      howMeny: $howMeny
      isshift: $isshift
      sqadualed: $sqadualed
      dates: $dates
      publicklinks: $publicklinks
      privatlinks: $privatlinks
      hearotMeyuchadot: $hearotMeyuchadot
      users: $users
      location: $location
      stipendRate: $stipendRate
      stipendCostShare: $stipendCostShare
      stipendMode: $stipendMode
      stipendFunder: $stipendFunder
      entryCurrency: $entryCurrency
      entryRate: $entryRate
      publishedAt: $publishedAt
    }) {
      data { id }
    }
  }`,

  '164createOpenMission': `mutation CreateOpenMissionFull(
    $projectId: ID!
    $missionId: ID!
    $name: String!
    $descrip: String
    $skills: [ID]
    $tafkidims: [ID]
    $workWays: [ID]
    $vallues: [ID]
    $noofhours: Float
    $perhour: Float
    $baseRate: Float
    $iskvua: Boolean
    $howMeny: Long
    $isshift: Boolean
    $sqadualed: DateTime
    $dates: DateTime
    $publicklinks: String
    $privatlinks: String
    $hearotMeyuchadot: String
    $isRishon: Boolean
    $rishon: ID
    $archived: Boolean
    $location: ComponentNewLocationInput
    $stipendRate: Float
    $stipendCostShare: Float
    $stipendMode: ENUM_OPENMISSION_STIPENDMODE
    $stipendFunder: ID
    $entryCurrency: String
    $entryRate: Float
    $publishedAt: DateTime!
  ) {
    createOpenMission(data: {
      project: $projectId
      mission: $missionId
      name: $name
      descrip: $descrip
      skills: $skills
      tafkidims: $tafkidims
      work_ways: $workWays
      vallues: $vallues
      noofhours: $noofhours
      perhour: $perhour
      baseRate: $baseRate
      iskvua: $iskvua
      howMeny: $howMeny
      isshift: $isshift
      sqadualed: $sqadualed
      dates: $dates
      publicklinks: $publicklinks
      privatlinks: $privatlinks
      hearotMeyuchadot: $hearotMeyuchadot
      isRishon: $isRishon
      rishon: $rishon
      archived: $archived
      location: $location
      stipendRate: $stipendRate
      stipendCostShare: $stipendCostShare
      stipendMode: $stipendMode
      stipendFunder: $stipendFunder
      entryCurrency: $entryCurrency
      entryRate: $entryRate
      publishedAt: $publishedAt
    }) {
      data { id }
    }
  }`,

  '165createTimegramaForPendm': `mutation CreateTimegramaForPendm($date: DateTime!, $pendmId: ID!) {
    createTimegrama(data: { date: $date, whatami: "pendm", pendm: $pendmId }) {
      data { id }
    }
  }`,

  '166createWorkWay': `mutation CreateWorkWay($name: String!, $publishedAt: DateTime!) {
    createWorkWay(data: { workWayName: $name, publishedAt: $publishedAt }) {
      data {
        id
        attributes {
          workWayName
          localizations { data { attributes { workWayName } } }
        }
      }
    }
  }`,

  '167getUserHervachti': `query GetUserHervachti($id: ID!) {
    usersPermissionsUser(id: $id) {
      data {
        id
        attributes { hervachti }
      }
    }
  }`,

  'negoCreateNegopendmission': `mutation NegoCreateNegopendmission(
    $publishedAt: DateTime!, $userId: ID!,
    $pendm: ID, $open_mission: ID,
    $isOriginal: Boolean, $isMonth: Boolean,
    $noofhours: Float, $perhour: Float, $baseRate: Float, $howMany: Long,
    $hearotMeyuchadot: String, $descrip: String, $name: String,
    $skills: [ID], $tafkidims: [ID], $work_ways: [ID],
    $sqadualed: DateTime, $dates: DateTime, $acts: [ID],
    $location: [ComponentNewLocationInput]
  ) {
    createNegopendmission(data: {
      publishedAt: $publishedAt
      users_permissions_user: $userId
      pendm: $pendm
      open_mission: $open_mission
      isOriginal: $isOriginal
      isMonth: $isMonth
      noofhours: $noofhours
      perhour: $perhour
      baseRate: $baseRate
      howMany: $howMany
      hearotMeyuchadot: $hearotMeyuchadot
      descrip: $descrip
      name: $name
      skills: $skills
      tafkidims: $tafkidims
      work_ways: $work_ways
      date: $sqadualed
      dates: $dates
      acts: $acts
      location: $location
    }) { data { id } }
  }`,

  'negoUpdatePendm': `mutation NegoUpdatePendm($id: ID!, $data: PendmInput!) {
    updatePendm(id: $id, data: $data) { data { id } }
  }`,

  'negoUpdateOpenMission': `mutation NegoUpdateOpenMission($id: ID!, $data: OpenMissionInput!) {
    updateOpenMission(id: $id, data: $data) { data { id } }
  }`,

  'negoUpdateAskVots': `mutation NegoUpdateAskVots($id: ID!, $vots: [ComponentProjectsVotsInput]) {
    updateAsk(id: $id, data: { vots: $vots }) { data { id } }
  }`,

  'negoCreateNegoMash': `mutation NegoCreateNegoMash(
    $publishedAt: DateTime!, $userId: ID!, $pmash: ID,
    $isOriginal: Boolean, $name: String, $descrip: String, $spnot: String,
    $easy: Float, $hm: Float, $price: Float, $kindOf: ENUM_NEGOMASH_KINDOF,
    $sqadualed: DateTime, $sqadualedf: DateTime, $linkto: String,
    $location: [ComponentNewLocationInput], $recurring: Boolean, $cycleSize: Int
  ) {
    createNegoMash(data: {
      publishedAt: $publishedAt
      users_permissions_user: $userId
      pmash: $pmash
      isOriginal: $isOriginal
      name: $name
      descrip: $descrip
      spnot: $spnot
      easy: $easy
      hm: $hm
      price: $price
      kindOf: $kindOf
      sqadualed: $sqadualed
      sqadualedf: $sqadualedf
      linkto: $linkto
      location: $location
      recurring: $recurring
      cycleSize: $cycleSize
    }) { data { id } }
  }`,

  'negoUpdatePmash': `mutation NegoUpdatePmash($id: ID!, $data: PmashInput!) {
    updatePmash(id: $id, data: $data) { data { id } }
  }`,

  // ─── Open-resource (openMashaabim) candidate negotiation ───
  // A candidate proposes parallel terms on an open resource. Each candidate has
  // their own Askm; the proposed terms live as NegoMash rounds bound to that
  // Askm — the shared OpenMashaabim is never overwritten.

  // Create a NegoMash round. Works for both the internal pmash flow and the
  // external candidate flow (open_mashaabim + askm), with round bookkeeping.
  'negoCreateNegoMashRound': `mutation NegoCreateNegoMashRound(
    $publishedAt: DateTime!, $userId: ID!,
    $pmash: ID, $open_mashaabim: ID, $askm: ID,
    $ordern: Int, $proposedBy: ENUM_NEGOMASH_PROPOSEDBY, $status: ENUM_NEGOMASH_STATUS,
    $isOriginal: Boolean, $name: String, $descrip: String, $spnot: String,
    $easy: Float, $hm: Float, $price: Float, $kindOf: ENUM_NEGOMASH_KINDOF,
    $sqadualed: DateTime, $sqadualedf: DateTime, $linkto: String,
    $location: [ComponentNewLocationInput]
  ) {
    createNegoMash(data: {
      publishedAt: $publishedAt
      users_permissions_user: $userId
      pmash: $pmash
      open_mashaabim: $open_mashaabim
      askm: $askm
      ordern: $ordern
      proposedBy: $proposedBy
      status: $status
      isOriginal: $isOriginal
      name: $name
      descrip: $descrip
      spnot: $spnot
      easy: $easy
      hm: $hm
      price: $price
      kindOf: $kindOf
      sqadualed: $sqadualed
      sqadualedf: $sqadualedf
      linkto: $linkto
      location: $location
    }) { data { id } }
  }`,

  // Note: Askm has no scalar negotiation-state fields. The state (current round,
  // whose turn, status) is DERIVED from its NegoMash rounds. So creating an Askm
  // for a candidate proposal is a plain createAskm (reuse '125createAskm'), and
  // adding a vote/round reuses '133addVoteToAskm'.

  // Read an Askm's negotiation rounds (latest first) for the card / materialization.
  'getAskmNegoRounds': `query GetAskmNegoRounds($id: ID!) {
    askm(id: $id) { data { id attributes {
      archived
      vots { what order users_permissions_user { data { id } } }
      nego_mashes(sort: "ordern:desc") { data { id attributes {
        ordern proposedBy status name descrip spnot
        easy hm price kindOf sqadualed sqadualedf linkto
        users_permissions_user { data { id } }
      } } }
    } } }
  }`,

  // What an application to an open resource is measured against: the rikma's offer
  // and the giver's own resource. When they differ, applying opens a round
  // ($lib/resources/value askedOver).
  'getResourceAskTerms': `query GetResourceAskTerms($openId: ID!, $spId: ID!) {
    openMashaabim(id: $openId) { data { id attributes { easy price hm kindOf } } }
    sp(id: $spId) { data { id attributes { myp unit kindOf } } }
  }`,

  // At acceptance, flow the winning candidate's negotiated terms onto the
  // open resource (which is archived for this candidate right after), so the
  // existing downstream materialization picks up the agreed values.
  'applyRoundToOpenMashaabim': `mutation ApplyRoundToOpenMashaabim($id: ID!, $data: OpenMashaabimInput!) {
    updateOpenMashaabim(id: $id, data: $data) { data { id } }
  }`,

  // ─── A customer's deal and the parts still open in it (QA C-19) ───
  // Server reads of the deal behind an offer / a candidacy — the customers who co-sign it.
  '410openMissionDeal': `query OpenMissionDeal($id: ID!) {
    openMission(id: $id) { data { id attributes { ${OFFER_DEAL_MISSION} } } }
  }`,
  '411openMashaabimDeal': `query OpenMashaabimDeal($id: ID!) {
    openMashaabim(id: $id) { data { id attributes { ${OFFER_DEAL_RESOURCE} } } }
  }`,
  '412askOfferDeal': `query AskOfferDeal($id: ID!) {
    ask(id: $id) { data { id attributes {
      open_mission { data { id attributes { ${OFFER_DEAL_MISSION} } } }
    } } }
  }`,
  '413askmOfferDeal': `query AskmOfferDeal($id: ID!) {
    askm(id: $id) { data { id attributes {
      open_mashaabim { data { id attributes { ${OFFER_DEAL_RESOURCE} } } }
    } } }
  }`,
  // A gap was taken: the BOM line gets its provider and the terms everyone signed.
  '414fillRecipeMission': `mutation FillRecipeMission($id: ID!, $data: MatanotRecipeMissionInput!) {
    updateMatanotRecipeMission(id: $id, data: $data) { data { id } }
  }`,
  '415fillRecipeResource': `mutation FillRecipeResource($id: ID!, $data: MatanotRecipeResourceInput!) {
    updateMatanotRecipeResource(id: $id, data: $data) { data { id } }
  }`,
  // The needs a wisher already published to the community — closing the wish moves the
  // ones nobody took into the new rikma instead of leaving them orphaned.
  '416wishPublishedNeeds': `query WishPublishedNeeds($ratson: ID!) {
    openMissions(
      filters: { ratson: { id: { eq: $ratson } }, archived: { eq: false }, project: { id: { null: true } } }
      pagination: { limit: 100 }
    ) { data { id attributes { name extractedKey noofhours perhour } } }
    openMashaabims(
      filters: { ratson: { id: { eq: $ratson } }, archived: { eq: false }, project: { id: { null: true } } }
      pagination: { limit: 100 }
    ) { data { id attributes { name extractedKey hm price } } }
  }`,
  // The deal page: the parts of the deal still open in the rikma and the candidacies on
  // them, with who has signed the standing round. The page checks the role, as with 124.
  '417dealOpenOffers': `query DealOpenOffers($id: ID!) {
    sheirut(id: $id) { data { id attributes {
      users_permissions_users { data { id } }
      project { data { id attributes { user_1s { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } } } }
      matanot { data { id attributes {
        matanot_recipe_missions(pagination: { limit: 100 }) { data { id attributes {
          assignedMember { data { id } }
          pendm { data { id attributes { open_mission { data { id attributes {
            name noofhours perhour archived
            asks(filters: { archived: { eq: false } }) { data { id attributes {
              users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
              vots { what order users_permissions_user { data { id } } }
              negopendmissions(sort: "ordern:desc") { data { attributes { ordern proposedBy noofhours perhour } } }
            } } }
          } } } } } }
        } } }
        matanot_recipe_resources(pagination: { limit: 100 }) { data { id attributes {
          assignedMember { data { id } }
          pmash { data { id attributes { open_mashaabim { data { id attributes {
            name hm price archived
            askms(filters: { archived: { eq: false } }) { data { id attributes {
              users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
              vots { what order users_permissions_user { data { id } } }
              nego_mashes(sort: "ordern:desc") { data { attributes { ordern proposedBy hm price } } }
            } } }
          } } } } } }
        } } }
      } } }
    } } }
  }`,
  // Who among the deal's providers has confirmed receiving their part in full — "paid"
  // waits for all of them (C-19).
  '418dealPartsReceived': `query DealPartsReceived($id: ID!) {
    sheirut(id: $id) { data { id attributes {
      total moneyTransfered iTransferMoney
      iGotMoney { id iGotMoney users_permissions_user { data { id } } }
      users_permissions_users { data { id } }
      project { data { id } }
    } } }
  }`,
  // The providers' own account of the work on a deal's missions — the note they wrote
  // when saving a timer (QA C-21). Server-only: the deal page reads it after it has
  // checked that the viewer is a party to the deal.
  '420dealProgressUpdates': `query DealProgressUpdates($missions: [ID]) {
    timers(
      filters: { mesimabetahalich: { id: { in: $missions } }, saveText: { notNull: true } }
      sort: "updatedAt:desc"
      pagination: { limit: 30 }
    ) { data { id attributes {
      saveText totalHours updatedAt
      users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
      mesimabetahalich { data { id attributes { name } } }
    } } }
  }`,

  // The concierge bell's notices (docs/inprogress/PLAN_SMART_NOTICES.md): every proposal
  // still open for an answer where the signed-in user is one of the two sides —
  // the wish's owner (`asWisher`) or a proposer (`asProvider`). Whose move it is,
  // and on what terms, is derived from these fields by `negotiationView`, exactly
  // as the wish page does. `$idL` is rebound to the session's user by /api/send.
  '421myWishNotices': `query MyWishNotices($idL: ID!) {
    asWisher: ratsonProposals(
      filters: { and: [
        { status_proposal: { in: ["suggested", "viewed"] } },
        { ratson: { users_permissions_users: { id: { eq: $idL } } } }
      ] }
      sort: "createdAt:desc"
      pagination: { limit: 100 }
    ) { data { id attributes {
      kind status_proposal total_price createdAt
      proposer_users { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
      project { data { id attributes { projectName } } }
      matanot { data { id attributes { name } } }
      open_mission { data { id attributes { name } } }
      covered_missions { id extracted_mission_idx hours price }
      covered_resources { id extracted_resource_idx quantity price }
      ratson_willingness_entry { id user { data { id } } agree note submittedAt willingHours willingAmount termsDigest }
      ratson { data { id attributes {
        name status_ratson terms_digest
        users_permissions_users { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        extracted_missions { id name }
        extracted_resources { id name }
      } } }
    } } }
    asProvider: ratsonProposals(
      filters: { and: [
        { status_proposal: { in: ["suggested", "viewed"] } },
        { proposer_users: { id: { eq: $idL } } }
      ] }
      sort: "createdAt:desc"
      pagination: { limit: 100 }
    ) { data { id attributes {
      kind status_proposal total_price createdAt
      proposer_users { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
      project { data { id attributes { projectName } } }
      matanot { data { id attributes { name } } }
      open_mission { data { id attributes { name } } }
      covered_missions { id extracted_mission_idx hours price }
      covered_resources { id extracted_resource_idx quantity price }
      ratson_willingness_entry { id user { data { id } } agree note submittedAt willingHours willingAmount termsDigest }
      ratson { data { id attributes {
        name status_ratson terms_digest
        users_permissions_users { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        extracted_missions { id name }
        extracted_resources { id name }
      } } }
    } } }
  }`,

  // What the signed-in user hid from her notices, and her notice preferences
  // (PLAN_SMART_NOTICES §4.1; collections api::notice-dismissal / notice-pref, 1.0b).
  // A backend without the collections answers with an error — callers read that as
  // "nothing hidden, default preferences".
  '423myNoticePrefs': `query MyNoticePrefs($idL: ID!) {
    noticeDismissals(
      filters: { users_permissions_user: { id: { eq: $idL } } }
      pagination: { limit: 500 }
    ) { data { id attributes { noticeKey until } } }
    noticePrefs(
      filters: { users_permissions_user: { id: { eq: $idL } } }
      sort: "id:asc"
      pagination: { limit: 1 }
    ) { data { id attributes { milon mutedProjects lastSeenAt } } }
  }`,
  '424createNoticeDismissal': `mutation CreateNoticeDismissal($data: NoticeDismissalInput!) {
    createNoticeDismissal(data: $data) { data { id } }
  }`,
  '425deleteNoticeDismissal': `mutation DeleteNoticeDismissal($id: ID!) {
    deleteNoticeDismissal(id: $id) { data { id } }
  }`,
  '426createNoticePref': `mutation CreateNoticePref($data: NoticePrefInput!) {
    createNoticePref(data: $data) { data { id } }
  }`,
  '427updateNoticePref': `mutation UpdateNoticePref($id: ID!, $data: NoticePrefInput!) {
    updateNoticePref(id: $id, data: $data) { data { id } }
  }`,

  // The pace (restime) of several wishes at once, for the bell's silence deadlines.
  // Read on its own, like 388: a backend without the field answers with an error,
  // and that must cost the bell its deadlines (the 48 h default), never its rows.
  '422wishRestimes': `query WishRestimes($ids: [ID]) {
    ratsons(filters: { id: { in: $ids } }, pagination: { limit: 100 }) {
      data { id attributes { restime } }
    }
  }`,

  // One deal, its stages: the wish it was shaped in, the request that was approved,
  // the deal being carried out (docs/inprogress/PLAN_DIRECT_OFFER.md §7.2, P1). Ids and states
  // only — each stage's own page decides who may open it. Server-only: the pages read
  // them after checking the viewer is a party, like 420.
  // A published wish's terms, changed by its owner — and the digest every signature on
  // it is read against (updateWishTerms, PLAN_DIRECT_OFFER §4.3). `data` rather than
  // one variable per field: the place is a component, and 100 cannot write it.
  '431updateWishTerms': `mutation UpdateWishTerms($id: ID!, $data: RatsonInput!) {
    updateRatson(id: $id, data: $data) { data { id attributes { terms_digest } } }
  }`,

  // ─── Direct offers (docs/inprogress/PLAN_DIRECT_OFFER.md P3–P4) ───
  // A wish the provider drafts for a customer, who claims it through a signed link.
  // All server-only: the actions check who may do what, and the preview page checks
  // the link's signature before it reads anything. No `matbea` anywhere — the service
  // token cannot read it, and one forbidden relation fails the whole query.
  '432createDirectOffer': `mutation CreateDirectOffer($data: RatsonInput!) {
    createRatson(data: $data) { data { id } }
  }`,
  '433directOfferById': `query DirectOfferById($id: ID!) {
    ratson(id: $id) { data { id attributes {
      name desc longDes startDate finnishDate isOnline lat lng radius location_hint
      entryCurrency status_ratson fulfilled terms_digest createdAt
      offer_recipient_hint offer_email_lock offer_link_at offer_expires_at claimed_at
      offered_by { data { id attributes { currency username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
      offered_by_project { data { id attributes { projectName currencyCode } } }
      users_permissions_users { data { id } }
      extracted_missions { id name hoursEst importance notes }
      extracted_resources { id name quantityEst importance notes }
      chat_forum { data { id } }
      process { data { id } }
      derivedComplexMatanot { data { id attributes {
        matanot_recipe_missions(pagination: { limit: 50 }) { data { id attributes {
          notes hoursPerUnit ratePerHour assignedMember { data { id } }
        } } }
        matanot_recipe_resources(pagination: { limit: 50 }) { data { id attributes {
          notes quantityPerUnit pricePerUnit priceMode assignedMember { data { id } }
        } } }
      } } }
    } } }
    ratsonProposals(filters: { ratson: { id: { eq: $id } } }, pagination: { limit: 50 }) {
      data { id attributes {
        kind status_proposal total_price
        proposer_users { data { id } }
        covered_missions { extracted_mission_idx hours price }
        covered_resources { extracted_resource_idx quantity price }
      } }
    }
  }`,
  '434updateDirectOffer': `mutation UpdateDirectOffer($id: ID!, $data: RatsonInput!) {
    updateRatson(id: $id, data: $data) { data { id } }
  }`,
  '435myDirectOffers': `query MyDirectOffers($uid: ID!) {
    ratsons(
      filters: { offered_by: { id: { eq: $uid } } }
      sort: ["createdAt:desc"]
      pagination: { limit: 60 }
    ) { data { id attributes {
      name status_ratson fulfilled createdAt claimed_at offer_link_at offer_recipient_hint
      users_permissions_users { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
    } } }
  }`,
  // The email of an account, by the id from the signed JWT — to check an offer's
  // email lock against the address the account really has, not the 'email' cookie.
  '436accountEmail': `query AccountEmail($id: ID!) {
    usersPermissionsUser(id: $id) { data { id attributes { email } } }
  }`,

  // A wish deal's payment as the rikma carries it on ($lib/sheirut/splitCarriage): the
  // payment Sales (who holds each, whether a split took it) and the split transfers of every
  // split that took one — the way a provider's part reaches them when one receiver got it all.
  '437dealSplitCarriage': `query DealSplitCarriage($id: ID!) {
    sheirut(id: $id) { data { id attributes {
      sales(pagination: { limit: -1 }) { data { id attributes {
        in externalId splited
        users_permissions_user { data { id } }
        tosplits(pagination: { limit: -1 }) { data { id attributes {
          project { data { id } }
          halukas(pagination: { limit: -1 }) { data { id attributes {
            amount confirmed senderconf
            usersend { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
            userrecive { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
            recive_project { data { id } }
            forum { data { id } }
          } } }
        } } }
      } } }
    } } }
  }`,
  // Part of a deal payment that a provider already holds (they confirmed receiving it before
  // any split took the payment): the receiver's Sale shrinks by it — a new Sale holds it.
  '438reduceDealPaymentSale': `mutation ReduceDealPaymentSale($id: ID!, $in: Float!) {
    updateSale(id: $id, data: { in: $in }) { data { id attributes { in } } }
  }`,
  // Which deals a split carries: its sales' deals (a payment Sale names its sheirut).
  '439tosplitDeals': `query TosplitDeals($id: ID!) {
    tosplit(id: $id) { data { id attributes {
      sales(pagination: { limit: -1 }) { data { id attributes { externalId sheiruts { data { id } } } } }
    } } }
  }`,

  '428dealChainFromSheirut': `query DealChainFromSheirut($id: ID!) {
    sheirut(id: $id) { data { id attributes {
      moneyTransfered
      sheirutpend { data { id } }
      source_proposals { data { id } }
      matanot { data { id attributes { ratson { data { id } } } } }
    } } }
  }`,
  '429dealChainFromSheirutpend': `query DealChainFromSheirutpend($id: ID!) {
    sheirutpend(id: $id) { data { id attributes {
      sheirut { data { id attributes { moneyTransfered } } }
      ratson_proposal { data { id attributes { ratson { data { id } } } } }
      matanots { data { id attributes { ratson { data { id } } } } }
    } } }
  }`,
  '430dealChainFromRatson': `query DealChainFromRatson($id: ID!) {
    ratson(id: $id) { data { id attributes {
      status_ratson fulfilled
      sheiruts(pagination: { limit: 50 }) { data { id attributes { moneyTransfered } } }
      derivedComplexMatanot { data { id attributes {
        sheirutpends(pagination: { limit: 50 }) { data { id attributes { sheirut { data { id attributes { moneyTransfered } } } } } }
      } } }
      ratson_proposals(pagination: { limit: 100 }) { data { id attributes {
        sheirutpends(pagination: { limit: 50 }) { data { id attributes { sheirut { data { id attributes { moneyTransfered } } } } } }
      } } }
    } } }
  }`,

  // ─── Open-mission (openMission) candidate negotiation ───
  // Mirrors the openMashaabim flow: each candidate has their own Ask; proposed
  // terms live as Negopendmission rounds bound to that Ask. The shared
  // OpenMission stays untouched as the rikma baseline for comparison.

  // Create a Negopendmission round. Works for both the internal pendm flow and
  // the external candidate/counter flow (open_mission + ask), with round bookkeeping.
  'negoCreateNegopendmissionRound': `mutation NegoCreateNegopendmissionRound(
    $publishedAt: DateTime!, $userId: ID!,
    $pendm: ID, $open_mission: ID, $ask: ID,
    $ordern: Int, $proposedBy: ENUM_NEGOPENDMISSION_PROPOSEDBY, $status: ENUM_NEGOPENDMISSION_STATUS,
    $isOriginal: Boolean,
    $noofhours: Float, $perhour: Float, $baseRate: Float,
    $hearotMeyuchadot: String, $descrip: String, $name: String,
    $skills: [ID], $tafkidims: [ID], $work_ways: [ID],
    $sqadualed: DateTime, $dates: DateTime, $acts: [ID],
    $location: [ComponentNewLocationInput]
  ) {
    createNegopendmission(data: {
      publishedAt: $publishedAt
      users_permissions_user: $userId
      pendm: $pendm
      open_mission: $open_mission
      ask: $ask
      ordern: $ordern
      proposedBy: $proposedBy
      status: $status
      isOriginal: $isOriginal
      noofhours: $noofhours
      perhour: $perhour
      baseRate: $baseRate
      hearotMeyuchadot: $hearotMeyuchadot
      descrip: $descrip
      name: $name
      skills: $skills
      tafkidims: $tafkidims
      work_ways: $work_ways
      date: $sqadualed
      dates: $dates
      acts: $acts
      location: $location
    }) { data { id } }
  }`,

  // Read an Ask's negotiation rounds (latest first) for the card / finalization.
  // Also carries everything the bilateral acceptance gate needs (the taker, the
  // project members and open_mission.isRishon = assigned offer), so the
  // immediate acceptance path can enforce the same rule the timegrama does.
  'getAskNegoRounds': `query GetAskNegoRounds($id: ID!) {
    ask(id: $id) { data { id attributes {
      archived
      vots { what why zman ide order users_permissions_user { data { id } } }
      users_permissions_user { data { id } }
      open_mission { data { id attributes { isRishon perhour baseRate } } }
      project { data { id attributes { user_1s { data { id } } } } }
      negopendmissions(sort: "ordern:desc") { data { id attributes {
        ordern proposedBy status name descrip hearotMeyuchadot
        noofhours perhour baseRate date dates
        skills { data { id } }
        tafkidims { data { id } }
        work_ways { data { id } }
        acts { data { id } }
        users_permissions_user { data { id } }
      } } }
    } } }
  }`,

  // At acceptance, flow the winning candidate's negotiated terms onto the
  // open mission (archived right after), so the Mesimabetahalich uses the agreed values.
  'applyRoundToOpenMission': `mutation ApplyRoundToOpenMission($id: ID!, $data: OpenMissionInput!) {
    updateOpenMission(id: $id, data: $data) { data { id } }
  }`,

  // ─── Cron finalizers (timegrama auto-approval) ───
  // Everything the askm finalizer needs to run the bilateral gate (rounds +
  // vots + members + taker) and then materialize (open_mashaabim + sp + name +
  // sibling askms to archive).
  'getAskmForFinalize': `query GetAskmForFinalize($id: ID!) {
    askm(id: $id) { data { id attributes {
      archived
      vots { what order users_permissions_user { data { id } } }
      users_permissions_user { data { id } }
      sp { data { id } }
      pmash { data { id } }
      project { data { id attributes { restime user_1s { data { id } } } } }
      open_mashaabim { data { id attributes { name askms { data { id } } } } }
      nego_mashes(sort: "ordern:desc") { data { id attributes { ordern proposedBy } } }
    } } }
  }`,

  // Archive a sibling Askm (a losing candidate) once another is accepted.
  'archiveAskmSimple': `mutation ArchiveAskmSimple($id: ID!) {
    updateAskm(id: $id, data: { archived: true }) { data { id } }
  }`,

  // ─── Candidacy timegrama lifecycle (ensure / reset) ───
  // The deadline timegrama for an Ask/Askm is created when a rikma member first
  // engages (favorable vote or counter), and reset when a counter opens a fresh
  // response window. These let the nego helper find an active one before deciding
  // whether to create or reset.
  'getActiveTimegramaForAsk': `query GetActiveTimegramaForAsk($id: ID!) {
    timegramas(filters: { ask: { id: { eq: $id } }, done: { ne: true } }, sort: "id:desc", pagination: { limit: 1 }) {
      data { id attributes { date } }
    }
  }`,
  // A lapsed assigned offer (the invited member did not answer in time). The
  // ask clock stamps it, the revival reads it back (reviveLapsedAsk).
  'markAskLapsed': `mutation MarkAskLapsed($id: ID!, $at: DateTime) {
    updateAsk(id: $id, data: { lapsedAt: $at }) { data { id } }
  }`,
  'lapsedAskForRevival': `query LapsedAskForRevival($id: ID!) {
    ask(id: $id) { data { id attributes {
      archived lapsedAt
      users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
      project { data { id attributes { restime projectName user_1s { data { id } } } } }
      open_mission { data { id attributes {
        name archived isRishon
        asks(filters: { or: [{ archived: { null: true } }, { archived: { eq: false } }] }) { data { id } }
      } } }
      vots { what order zman ide users_permissions_user { data { id } } }
      negopendmissions(sort: "ordern:desc", pagination: { limit: 1 }) { data { attributes { ordern } } }
    } } }
  }`,
  'reviveLapsedAsk': `mutation ReviveLapsedAsk($askId: ID!, $vots: [ComponentProjectsVotsInput]) {
    updateAsk(id: $askId, data: { archived: false, lapsedAt: null, vots: $vots }) { data { id } }
  }`,
  // A candidate taking back their own open candidacy (withdrawCandidacy). The
  // handler checks the owner from this read, never from the params.
  'askForWithdrawal': `query AskForWithdrawal($id: ID!) {
    ask(id: $id) { data { id attributes {
      archived lapsedAt
      users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
      project { data { id attributes { projectName } } }
      open_mission { data { id attributes { name archived isRishon } } }
    } } }
  }`,
  'askmForWithdrawal': `query AskmForWithdrawal($id: ID!) {
    askm(id: $id) { data { id attributes {
      archived isSelfProposal
      users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
      project { data { id attributes { projectName } } }
      open_mashaabim { data { id attributes { name } } }
      pmash { data { id } }
    } } }
  }`,
  // Archive, never delete: the withdrawn candidacy stays on record.
  'withdrawAsk': `mutation WithdrawAsk($id: ID!) {
    updateAsk(id: $id, data: { archived: true }) { data { id attributes { archived } } }
  }`,
  'withdrawAskm': `mutation WithdrawAskm($id: ID!) {
    updateAskm(id: $id, data: { archived: true }) { data { id attributes { archived } } }
  }`,
  // The applicant's candidacy still on the table for one opening — applyToMission
  // returns it instead of opening a second, parallel Ask on the same terms.
  'standingAskByUserAndMission': `query StandingAskByUserAndMission($uid: ID!, $omId: ID!) {
    asks(
      filters: {
        users_permissions_user: { id: { eq: $uid } }
        open_mission: { id: { eq: $omId } }
        or: [{ archived: { null: true } }, { archived: { eq: false } }]
      }
      sort: "id:asc"
      pagination: { limit: 10 }
    ) { data { id attributes { archived lapsedAt } } }
  }`,
  'projectLapsedAsks': `query ProjectLapsedAsks($pid: ID!) {
    asks(
      filters: { project: { id: { eq: $pid } }, archived: { eq: true }, lapsedAt: { notNull: true }, open_mission: { archived: { eq: false } } }
      sort: "lapsedAt:desc"
      pagination: { limit: 20 }
    ) { data { id attributes {
      lapsedAt
      users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
      open_mission { data { id attributes {
        name isRishon
        asks(filters: { or: [{ archived: { null: true } }, { archived: { eq: false } }] }) { data { id } }
      } } }
    } } }
  }`,
  'getActiveTimegramaForAskm': `query GetActiveTimegramaForAskm($id: ID!) {
    timegramas(filters: { askm: { id: { eq: $id } }, done: { ne: true } }, sort: "id:desc", pagination: { limit: 1 }) {
      data { id attributes { date } }
    }
  }`,
  'getAskProjectRestime': `query GetAskProjectRestime($id: ID!) {
    ask(id: $id) { data { id attributes { project { data { id attributes { restime } } } } } }
  }`,
  'getAskmProjectRestime': `query GetAskmProjectRestime($id: ID!) {
    askm(id: $id) { data { id attributes { project { data { id attributes { restime } } } } } }
  }`
};

export const moachQids = {
  // ─── Monthly recurring resources (mashabetahalich cyclic engine) ──────────
  // A "mashabetahalich" with recurring=true is a recurring expense (server rent,
  // apartment, stall…). Each month /api/monthi opens a cycle (a Maap with
  // cycleIndex/cycleStart/cycleEnd) that surfaces on the lev screen; once the
  // responsible user confirms the amount and the project approves it, the spend
  // is archived as a delivery line on the resource's Rikmash.
  'mrCreateMashabetahalich': `mutation MrCreateMashabetahalich($data: MashabetahalichInput!) {
    createMashabetahalich(data: $data) { data { id attributes { name } } }
  }`,
  'mrUpdateMashabetahalich': `mutation MrUpdateMashabetahalich($id: ID!, $data: MashabetahalichInput!) {
    updateMashabetahalich(id: $id, data: $data) { data { id attributes { status_mashab finnished } } }
  }`,
  'mrGetMashabetahalich': `query MrGetMashabetahalich($id: ID!) {
    mashabetahalich(id: $id) {
      data { id attributes {
        name descrip pricePerUnit start end cycleSize kindOf recurring status_mashab
        finnished quantityDelivered
        project { data { id attributes { user_1s { data { id } } } } }
        users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew email lang noMail } } }
        maaps { data { id attributes { cycleIndex cycleStart cycleEnd archived } } }
        rikmash { data { id } }
      } }
    }
  }`,
  // Used by /api/monthi: every active, non-finished recurring resource.
  'mrGetRecurringForMonthi': `query MrGetRecurringForMonthi {
    mashabetahaliches(
      filters: { and: [ { recurring: { eq: true }, status_mashab: { eq: "active" }, finnished: { eq: false } }, ${NOT_ARCHIVED}, ${NOT_STIPEND_ENGINE} ] }
      pagination: { limit: 300 }
    ) {
      data { id attributes {
        name pricePerUnit start end cycleSize kindOf
        project { data { id attributes { projectName user_1s { data { id } } } } }
        users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew email lang noMail } } }
        maaps(pagination: { limit: 500 }) { data { id attributes { cycleIndex cycleStart cycleEnd archived } } }
        rikmash { data { id } }
      } }
    }
  }`,
  // Past months of a recurring mission ($lib/recurring/missionBackfill). Kept out
  // of 164createOpenMission and getAskNegoRounds on purpose: until the backend
  // has `backfill`, only a mission that actually carries a table can fail.
  'setOpenMissionBackfill': `mutation SetOpenMissionBackfill($id: ID!, $backfill: JSON) {
    updateOpenMission(id: $id, data: { backfill: $backfill }) { data { id } }
  }`,
  'getOpenMissionBackfill': `query GetOpenMissionBackfill($id: ID!) {
    openMission(id: $id) { data { id attributes {
      backfill iskvua isRishon sqadualed
      rishon { data { id } }
    } } }
  }`,
  'settleMissionBackfill': `mutation SettleMissionBackfill(
    $id: ID!,
    $monter: [ComponentNewMonterInput],
    $totalHoursSaved: Float,
    $data: FinnishedMissionInput!
  ) {
    updateMesimabetahalich(id: $id, data: { monter: $monter, totalHoursSaved: $totalHoursSaved }) { data { id } }
    createFinnishedMission(data: $data) { data { id } }
  }`,
  'mrCreateCycleMaap': `mutation MrCreateCycleMaap($data: MaapInput!) {
    createMaap(data: $data) { data { id attributes { cycleIndex } } }
  }`,
  'mrGetRikmashForDelivery': `query MrGetRikmashForDelivery($id: ID!) {
    rikmash(id: $id) {
      data { id attributes {
        total cyclesCount firstDeliveryAt lastDeliveryAt
        deliveries { id cycleIndex deliveredAt quantity note maap { data { id } } }
      } }
    }
  }`,
  'mrCreateRikmash': `mutation MrCreateRikmash($data: RikmashInput!) {
    createRikmash(data: $data) { data { id } }
  }`,
  'mrUpdateRikmash': `mutation MrUpdateRikmash($id: ID!, $data: RikmashInput!) {
    updateRikmash(id: $id, data: $data) { data { id } }
  }`,
  'mrLinkRikmashToMashabetahalich': `mutation MrLinkRikmash($id: ID!, $rikmash: ID!) {
    updateMashabetahalich(id: $id, data: { rikmash: $rikmash }) { data { id } }
  }`,
  // Resolve the approved recurring Pmash's final (possibly negotiated) terms so
  // askm approval can spin up the mashabetahalich engine. Matched by project +
  // name; only returns when the final pmash is still flagged recurring, so a
  // member negotiating recurring → false cleanly results in no engine.
  'mrGetPmashRecurringTerms': `query MrGetPmashRecurringTerms($pid: ID!, $name: String!) {
    pmashes(
      filters: {
        project: { id: { eq: $pid } }
        name: { eq: $name }
        recurring: { eq: true }
      }
      sort: ["createdAt:desc"]
      pagination: { limit: 1 }
    ) {
      data { id attributes {
        recurring cycleSize easy price hm kindOf sqadualed sqadualedf backfill
        mashaabim { data { id } }
        selfProposalUser { data { id } }
        users { what why order users_permissions_user { data { id } } }
      } }
    }
  }`,
  // Same, for a solo rikma, where the resource is an OpenMashaabim rather than a
  // Pmash. Read by id (not by name) because the caller already holds it, and
  // without an `archived` filter — acceptance archives the record just before
  // the engine is built. Negotiated rounds were already flowed onto it by then,
  // so these are the final agreed terms.
  'mrGetOpenMashaabimRecurringTerms': `query MrGetOpenMashaabimRecurringTerms($id: ID!) {
    openMashaabim(id: $id) {
      data { id attributes {
        recurring cycleSize easy price hm kindOf sqadualed sqadualedf backfill
        mashaabim { data { id } }
      } }
    }
  }`,
  'mrUpdateCycleMaap': `mutation MrUpdateCycleMaap($id: ID!, $data: MaapInput!) {
    updateMaap(id: $id, data: $data) { data { id } }
  }`,
  // Each monthly cycle Maap gets its own Timegrama (deadline). When it elapses the
  // clients auto-approve the reported amount; a counter-offer resets the date.
  'mrCreateCycleTimegrama': `mutation MrCreateCycleTimegrama($date: DateTime!, $maapId: ID!) {
    createTimegrama(data: { date: $date, done: false, whatami: "maap", maap: $maapId }) {
      data { id }
    }
  }`,
  'mrLinkMaapTimegrama': `mutation MrLinkMaapTimegrama($id: ID!, $timegrama: ID!) {
    updateMaap(id: $id, data: { timegrama: $timegrama }) { data { id } }
  }`,
  // Snapshot of a counter-offer on a recurring cycle: old amount + proposed amount
  // + who/why/cycle in des(JSON). Requires a `maap` relation on the Nego collection.
  'mrCreateNego': `mutation MrCreateNego($maapId: ID!, $price: Float, $proposedPrice: Float, $des: JSON, $publishedAt: DateTime) {
    createNego(data: { maap: $maapId, price: $price, proposedPrice: $proposedPrice, des: $des, publishedAt: $publishedAt }) {
      data { id }
    }
  }`,
  // The open monthly cycles of one recurring resource, for the page that signs
  // them together (/moach/[pid]/cycles/[engine], PLAN_CONVERSION_FUNNEL C1.2).
  // Each cycle stays its own vote (voteOnMaap); the page only makes it one click.
  'cycleMaapsForSign': `query CycleMaapsForSign($id: ID!) {
    mashabetahalich(id: $id) {
      data { id attributes {
        name pricePerUnit kindOf
        project { data { id } }
        users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        maaps(filters: { archived: { eq: false } }, sort: ["cycleIndex:asc"], pagination: { limit: 60 }) {
          data { id attributes {
            name cycleIndex cycleStart cycleEnd quantityDelivered createdAt
            timegrama { data { attributes { date done } } }
            vots { what order users_permissions_user { data { id } } }
          } }
        }
      } }
    }
  }`,
  // The engine's chat forum (for posting counter-offer reasons). May not exist yet.
  'mrGetMashabForum': `query MrGetMashabForum($id: ID!) {
    mashabetahalich(id: $id) {
      data { id attributes {
        name
        project { data { id } }
        forums(pagination: { limit: 1 }) { data { id } }
      } }
    }
  }`,
  'mrCreateForumMashab': `mutation MrCreateForumMashab($pid: ID, $mashabId: ID, $da: DateTime) {
    createForum(data: { project: $pid, mashabetahalich: $mashabId, publishedAt: $da }) {
      data { id }
    }
  }`,
  'mrGetProjectRestime': `query MrGetProjectRestime($pid: ID!) {
    project(id: $pid) { data { id attributes { restime } } }
  }`,
  'mrSetTimegramaDone': `mutation MrSetTimegramaDone($id: ID!, $done: Boolean!) {
    updateTimegrama(id: $id, data: { done: $done }) { data { id } }
  }`,
  'mrResetTimegrama': `mutation MrResetTimegrama($id: ID!, $date: DateTime!) {
    updateTimegrama(id: $id, data: { date: $date, done: false }) { data { id } }
  }`,

  'getProjectBaseInfo': `query GetProjectBaseInfo($pid: ID!) {
    project(id: $pid) {
      data {
        attributes {
          projectName
          descripFor
          publicDescription
          profilePic { data { attributes { url formats } } }
          user_1s { data { id attributes { email username nameLatin nameArabic nameCyrillic nameHebrew lang profilePic { data { attributes { url formats } } } } } }
          supportPage
          restime githublink fblink discordlink drivelink twiterlink watsapplink linkToWebsite
          codeLicense codeLicenseOpenYears codeLicenseSince nameKind
          vallues { data { id attributes { valueName localizations { data { attributes { valueName } } } } } }
          acts{data{id attributes{shem hashivut isAssigned open_mission{data{id attributes {name}}} pendm{data{id attributes{name}}}
                 dateS naasa my{data{ id attributes{ username nameLatin nameArabic nameCyrillic nameHebrew profilePic {data{attributes{ url }}}}}}
                 des dateF vali{data{id attributes{ username nameLatin nameArabic nameCyrillic nameHebrew profilePic {data{attributes{ url }}}}}}
                 myIshur valiIshur status mesimabetahaliches{data{id
                  attributes{name forums{data{id}}}}}}}}
          sheiruts{data{ id attributes{name descrip equaliSplited oneTime isApruved}}}
          openDetailDecisions: decisions(
            filters: { archived: { eq: false }, kind: { in: ["name", "pubdes", "prides", "newFlink", "newWlink", "timtoM", "pic", "codeLicense", "nameKind", "vallueadd", "vallueles"] } }
            pagination: { limit: 100 }
          ) {
            data { id attributes {
              kind newname newNameKind newpubdes newprides newFlink newWlink timtoM newCodeLicense newCodeLicenseYears
              newpic { data { id } } valluesadd { data { id } } valluesles { data { id } }
            } }
          }
        }
      }
    }
  }`,
  'getProjectBaseInfoWithAuth': `query GetProjectBaseInfoWithAuth($pid: ID!) {
    project(id: $pid) {
      data {
        attributes {
          projectName
          slug
          descripFor
          publicDescription
          profilePic { data { attributes { url formats } } }
          user_1s { data { id attributes { email username nameLatin nameArabic nameCyrillic nameHebrew lang profilePic { data { attributes { url formats } } } } } }
          supportPage currencyCode
          restime githublink fblink discordlink drivelink twiterlink watsapplink linkToWebsite
          codeLicense codeLicenseOpenYears codeLicenseSince nameKind
          openDetailDecisions: decisions(
            filters: { archived: { eq: false }, kind: { in: ["name", "pubdes", "prides", "newFlink", "newWlink", "timtoM", "pic", "codeLicense", "nameKind", "vallueadd", "vallueles"] } }
            pagination: { limit: 100 }
          ) {
            data { id attributes {
              kind newname newNameKind newpubdes newprides newFlink newWlink timtoM
              timegrama { data { attributes { date } } }
            } }
          }
          vallues { data { id attributes { valueName localizations { data { attributes { locale valueName } } } } } }
          acts{data{id attributes{shem hashivut isAssigned open_mission{data{id attributes {name}}} pendm{data{id attributes{name}}}
                 dateS naasa my{data{ id attributes{ username nameLatin nameArabic nameCyrillic nameHebrew profilePic {data{attributes{ url }}}}}}
                 des dateF vali{data{id attributes{ username nameLatin nameArabic nameCyrillic nameHebrew profilePic {data{attributes{ url }}}}}}
                 myIshur valiIshur status mesimabetahaliches{data{id
                  attributes{name forums{data{id}}}}}
                 tafkidims{data{id attributes{roleDescription localizations{data{attributes{roleDescription}}}}}}
                 }}}
          sheiruts{data{ id attributes{name descrip equaliSplited oneTime isApruved}}}
        }
      }
    }
    me { id }
  }`,
  /* Chain view "extra" lookups (moach/[projectId]/chains): open_missions /
   * pendms referenced by BOM lines but not in the main missions payload. Filter
   * by the specific ids the client computed. Routed through /api/send so the JWT
   * stays in the HttpOnly cookie (was a direct client /graphql bearer call). */
  'chainExtraData': `query ChainExtraData($pid: ID!, $omIds: [ID], $pmIds: [ID]) {
    project(id: $pid) {
      data {
        attributes {
          extraOm: open_missions(filters: { id: { in: $omIds } }) {
            data { id attributes { name noofhours perhour sqadualed privatlinks publicklinks
              rishon { data { id } } mission { data { id } } acts { data { id attributes { shem dateS } } } createdAt
              asks { data { id attributes { archived
                users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
                forums { data { id } }
              } } }
            } }
          }
          extraPendm: pendms(filters: { id: { in: $pmIds } }) {
            data { id attributes { name createdAt dates noofhours perhour mission { data { id } }
              users { what why id users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } }
            } }
          }
        }
      }
    }
  }`,

  /* Single-chain detail page (moach/[projectId]/chains/[chainId]): the full
   * active-work snapshot used to reconstruct the requested chain. `$withLoc`
   * mirrors the original lang-conditional roleDescription localization (he only).
   * Routed through /api/send so the JWT stays server-side (was a direct bearer). */
  'chainDetailProjectData': `query ChainDetailProjectData($pid: ID!, $withLoc: Boolean!) {
    project(id: $pid) {
      data {
        attributes {
          acts { data { id attributes {
            shem hashivut naasa myIshur valiIshur status dateS dateF
            pendm { data { id } }
            open_mission { data { id } }
            mesimabetahaliches { data { id } }
            my { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
            vali { data { id } }
          } } }
          mesimabetahaliches(filters: { and: [ { finnished: { eq: false } }, ${NOT_ARCHIVED} ] }) { data {
            id attributes {
              name status iskvua createdAt
              open_missions { data { id } }
              forums { data { id } }
              finiapruvals { data { id attributes { missname archived } } }
              users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
              acts { data { id attributes { shem dateS naasa myIshur valiIshur status } } }
            }
          } }
          open_missions(filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }) { data {
            id attributes {
              name descrip noofhours perhour sqadualed createdAt
              pendm { data { id } }
              asks { data { id attributes {
                users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                forums { data { id } }
              } } }
              tafkidims { data { id attributes { roleDescription localizations @include(if: $withLoc) { data { attributes { roleDescription } } } } } }
            }
          } }
          pendms(filters: { archived: { eq: false } }) { data {
            id attributes {
              name dates createdAt archived
              mission { data { id } }
              tafkidims { data { id attributes { roleDescription localizations @include(if: $withLoc) { data { attributes { roleDescription } } } } } }
            }
          } }
          finnished_missions { data {
            id attributes {
              missionName start finish total
              mesimabetahalich { data { id } }
            }
          } }
          open_mashaabims(filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }) { data {
            id attributes {
              name kindOf hm descrip price easy spnot sqadualed sqadualedf
              pmash { data { id attributes { name } } }
              askms { data { id attributes { users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } } } }
              maap { data { id attributes { name archived } } }
              rikmashes { data { id attributes { name kindOf total hm price } } }
            }
          } }
          rikmashes { data {
            id attributes { name kindOf total hm price }
          } }
        }
      }
    }
  }`,

  /* Detailed process page (moach/[projectId]/processes/[processId]): the full
   * lifecycle snapshot of every mission/resource chain in the project,
   * INCLUDING archived entities — the page shows the whole life of a mission
   * or resource, from the initial decision (votes/negotiation) through the
   * open offer + join requests, execution (acts, timers, monthly hours),
   * finish approvals and the official archive. partofs are selected so the
   * page can also resolve a partof-based "process" id from the processes tab. */
  'processLifecycleData': `query ProcessLifecycleData($pid: ID!) {
    project(id: $pid) {
      data {
        id
        attributes {
          projectName
          restime
          acts { data { id attributes {
            shem des link hashivut naasa myIshur valiIshur status dateS dateF createdAt
            my { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
            vali { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
            pendm { data { id } }
            open_mission { data { id } }
            mesimabetahaliches { data { id } }
          } } }
          pendms { data { id attributes {
            name descrip hearotMeyuchadot noofhours perhour dates sqadualed iskvua archived createdAt
            rishon { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
            mission { data { id } }
            open_mission { data { id } }
            timegrama { data { id attributes { date done } } }
            forums { data { id } }
            tafkidims { data { id attributes { roleDescription } } }
            users { id what why order zman users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } } }
          } } }
          open_missions { data { id attributes {
            name descrip hearotMeyuchadot noofhours perhour sqadualed archived createdAt
            pendm { data { id } }
            rishon { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
            partofs { data { id } }
            tafkidims { data { id attributes { roleDescription } } }
            asks { data { id attributes {
              archived createdAt
              users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
              vots { id what why order zman users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } } }
              forums { data { id } }
              timegrama { data { id attributes { date done } } }
            } } }
          } } }
          mesimabetahaliches { data { id attributes {
            name descrip status iskvua finnished start createdAt dates
            howmanyhoursalready hoursassinged perhour totalHoursSaved
            monter { id monthStart hours hoursDone isDone finnished_mission { data { id } } }
            forums { data { id } }
            partofs { data { id } }
            open_missions { data { id } }
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
            finiapruvals { data { id attributes {
              missname archived createdAt month noofhours why isTimerSave perhour
              timer { data { id attributes { rate } } }
              vots { id what why order zman users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } } }
              users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
              timegrama { data { id attributes { date done } } }
            } } }
            timers { data { id attributes {
              start finnish totalHours isActive saved appruved saveText saveLinks rate
              saveFiles { data { id attributes { url name mime size } } }
              timers { start stop }
              users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
              acts { data { id attributes { shem } } }
            } } }
          } } }
          finnished_missions { data { id attributes {
            missionName descrip hearotMeyuchadot why start finish month total noofhours perhour createdAt
            mesimabetahalich { data { id } }
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
          } } }
          sales { data { id attributes {
            in date pending splited holderStatus isDonation isSiteShareIncome note source createdAt startDate finishDate
            matanot { data { id attributes { name } } }
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
            reporter { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
            tosplits { data { id attributes { finished } } }
          } } }
          matanotofs { data { id attributes {
            name price quant kindOf fixPrice pricingMode appruved archived createdAt startDate finnishDate estimatedPrice marginPct
            partofs { data { id } }
            matanot_recipe_missions { data { id attributes {
              mode notes hoursPerUnit ratePerHour unitsPerProduct
              pendm { data { id attributes { name } } }
              mesimabetahalich { data { id attributes { name } } }
              assignedMember { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
            } } }
            matanot_recipe_resources { data { id attributes {
              mode notes kindOf pricePerUnit priceMode quantityPerUnit
              pmash { data { id attributes { name } } }
              assignedMember { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
            } } }
          } } }
          open_mashaabims { data { id attributes {
            name descrip spnot kindOf hm price easy archived createdAt sqadualed sqadualedf recurring
            partofs { data { id } }
            pmash { data { id attributes {
              name descrip spnot kindOf hm price easy archived createdAt
              forums { data { id } }
              timegrama { data { id attributes { date done } } }
              users { id what why order zman users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } } }
            } } }
            askms { data { id attributes {
              archived createdAt isSelfProposal
              users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
              sp { data { id attributes { users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } } } }
              vots { id what why order zman users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } } }
              forum { data { id } }
              timegrama { data { id attributes { date done } } }
            } } }
            maap { data { id attributes {
              name archived createdAt quantityDelivered unit
              vots { id what why order zman users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } } }
              forum { data { id } }
              timegrama { data { id attributes { date done } } }
            } } }
            rikmashes { data { id attributes {
              name kindOf total hm price agprice spnot summary createdAt quantityDelivered
              users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
            } } }
          } } }
        }
      }
    }
  }`,
  // Timer segments only, for the live monthly hours of a rikma's missions in
  // progress. Deliberately separate from getProjectMissions: that query feeds
  // eight pages, and the segment components would bloat all of them for a
  // number only the progress board reads.
  'projectMissionTimerSegments': `query ProjectMissionTimerSegments($pid: ID!) {
    timers(
      filters: { mesimabetahalich: { project: { id: { eq: $pid } }, finnished: { ne: true } } }
      pagination: { limit: -1 }
    ) {
      data {
        id
        attributes {
          start
          finnish
          isActive
          timers { start stop }
          mesimabetahalich { data { id } }
        }
      }
    }
  }`,
  // Every timer of ONE mission, with the segments unrolled — the session log
  // (`$lib/timers/timerSessions.js`) behind "when was this work actually done?".
  // `projectMissionTimerSegments` above is the rikma-wide, numbers-only version:
  // it carries no user, no state and no note, and it skips finished missions,
  // so a closed mission's history would be unreadable through it.
  'missionTimerSessions': `query MissionTimerSessions($mid: ID!) {
    timers(
      filters: { mesimabetahalich: { id: { eq: $mid } } }
      pagination: { limit: -1 }
      sort: ["start:desc"]
    ) {
      data {
        id
        attributes {
          start
          finnish
          isActive
          saved
          appruved
          forApruve
          totalHours
          rate
          saveText
          saveLinks
          saveFiles { data { id attributes { url name mime size } } }
          createdAt
          timers { start stop }
          users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
          acts { data { id attributes { shem } } }
        }
      }
    }
  }`,
  'getProjectMissions': `query GetProjectMissions($pid: ID!) {
    project(id: $pid) {
      data {
        attributes {
          open_missions(filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }) {
            data {
              id
              attributes {
                lifecycle
                name hearotMeyuchadot descrip noofhours perhour sqadualed
                howMeny
                stipendRate stipendCostShare stipendMode
                stipendFunder { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                privatlinks publicklinks acts { data { id attributes { shem dateS } } }
                tafkidims { data { id attributes { roleDescription } } }
                skills { data { id attributes { skillName } } }
                work_ways { data { id attributes { workWayName } } }
                rishon { data { id } }
                pendm { data { id } }
                mission { data { id } }
                # Seats already taken, for "2 of 4 joined" (PLAN_SHIFTS §2.6).
                # Unfiltered on purpose: the "does this still hold a seat?"
                # rule lives in src/lib/missions/headcount.ts, so the card and
                # the finalizer cannot answer it differently.
                mesimabetahaliches { data { id attributes { lifecycle finnished } } }
                asks { data { id attributes { archived createdAt users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } } forums { data { id } } } } }
                createdAt
              }
            }
          }
          mesimabetahaliches(filters: { and: [ { finnished: { ne: true } }, ${NOT_ARCHIVED} ] }) {
            data {
              id
              attributes {
                name status iskvua finnished howmanyhoursalready perhour hoursassinged createdAt start dates
                hearotMeyuchadot descrip admaticedai privatlinks publicklinks
                shiftsMin shiftsMax
                stipendRate stipendCostShare stipendMode
                stipendFunder { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                monter { monthStart hours isDone hoursDone }
                forums { data { id } }
                open_missions { data { id attributes { isshift } } }
                finiapruvals { data { id attributes { missname archived isTimerSave iskvua month timer { data { id } } } } }
                tafkidims { data { id attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
                acts { data { id attributes {
                  shem dateS hashivut naasa des dateF myIshur valiIshur status
                  my { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
                  vali { data { id } }
                  mesimabetahaliches { data { id } }
                } } }
                users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
              }
            }
          }
          pendms(filters: { archived: { eq: false } }) {
            data {
              id
              attributes {
                name descrip noofhours perhour createdAt dates hearotMeyuchadot sqadualed privatlinks publicklinks
                howMeny
                rishon { data { id } }
                skills { data { id attributes { skillName } } }
                tafkidims { data { id attributes { roleDescription } } }
                work_ways { data { id attributes { workWayName } } }
                mission { data { id } }
                users { what why id users_permissions_user { data { id } } }
              }
            }
          }
          open_mashaabims(filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }) {
            data {
              id
              attributes {
                lifecycle
                name descrip kindOf price easy hm spnot linkto sqadualed sqadualedf
                # Standing offers to bring it - the board lists them on the card.
                askms(filters: { archived: { eq: false } }) { data { id attributes { createdAt isSelfProposal users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } } } } }
              }
            }
          }
          pmashes(filters: { archived: { eq: false } }) {
            data {
              id
              attributes {
                name descrip kindOf price easy hm spnot linkto sqadualed sqadualedf
                users { what why id users_permissions_user { data { id } } }
              }
            }
          }
          finnished_missions {
            data {
              id
              attributes {
                missionName start finish createdAt total
                mesimabetahalich { data { id } }
              }
            }
          }
        }
      }
    }
  }`,
  'getMissionTemplates': `query GetMissionTemplates {
    missions { data { id attributes { 
      missionName 
      descrip
      skills { data { id attributes { skillName localizations { data { attributes { skillName } } } } } }
      tafkidims { data { id attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
      work_ways { data { id attributes { workWayName localizations { data { attributes { workWayName } } } } } }
    } } }
  }`,
  // The mission a public-page supporter earmarked their donation to. Only what
  // the notification needs: which mission, and whether it carries a stipend the
  // money would be funding (PLAN_STIPEND §13).
  'missionDonationTarget': `query MissionDonationTarget($id: ID!) {
    openMission(id: $id) {
      data {
        id
        attributes { name noofhours perhour stipendRate stipendCostShare stipendMode }
      }
    }
  }`,

  'getProjectFinancials': `query GetProjectFinancials($pid: ID!) {
    project(id: $pid) {
      data {
        attributes {
          tosplits(filters: { finished: { eq: false }, planState: { null: true } }) {
            data {
              id
              attributes {
                name prectentage halukas { data { id attributes { confirmed userrecive { data { id } } recive_project { data { id attributes { projectName } } } amount usersend { data { id } } } } }
                hervachti { users_permissions_user { data { id attributes { hervachti } } } noten mekabel amount }
                vots { what users_permissions_user { data { id } } }
                sales { data { id } }
                siteShareHalukas { data { id attributes { amount confirmed usersend { data { id } } userrecive { data { id } } } } }
              }
            }
          }
          sales {
            data {
              id
              attributes {
                in date pending splited holderStatus confirmedBy note tosplits { data { id } }
                matanot { data { id attributes { name } } }
                users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
              }
            }
          }
          matanotofs(filters: ${PRODUCT_LIVE}, pagination: { limit: -1 }) {
            data {
              id
              attributes {
                name price quant kindOf startDate finnishDate hideFromDiscovery
              }
            }
          }
          rikmashes(pagination: { limit: -1 }) {
            data {
              id
              attributes {
                name kindOf total hm price agprice sp { data { id } } spnot
                owner_project { data { id attributes { projectName } } }
                users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
              }
            }
          }
          finnished_missions(pagination: { limit: -1 }) {
            data {
              id
              attributes {
                missionName start finish createdAt why total descrip hearotMeyuchadot noofhours perhour
                mesimabetahalich { data { id attributes { createdAt perhour baseRate } } }
                users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
              }
            }
          }
          # Subsistence-stipend equity lines (PLAN_STIPEND §5). Only CONFIRMED
          # rows are selected: an unconfirmed payment must not move a single
          # share, so the split page never even sees one.
          stipend_payments(filters: { status: { eq: "confirmed" } }, pagination: { limit: -1 }) {
            data {
              id
              attributes {
                amount hours stipendRate equityCredit equityDebit mode costShare
                equityMultiplier cycleStart cycleEnd
                funder { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                recipient { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
              }
            }
          }
        }
      }
    }
  }`,
  // Lightweight rikma-value summary for the mission-equity preview
  // (docs/done/PLAN_MISSION_EQUITY_PREVIEW.md §3.1). Fetches only the numbers the
  // equity math needs. finnished_missions is left UNFILTERED to match
  // getProjectFinancials / the split page. Every collection carries
  // pagination:{ limit:-1 } — Strapi's default page size is 10, which would
  // silently truncate the totals on any real rikma.
  'getProjectValueSummary': `query GetProjectValueSummary($pid: ID!) {
    project(id: $pid) {
      data {
        id
        attributes {
          finnished_missions(pagination: { limit: -1 }) {
            data { id attributes { total } }
          }
          rikmashes(pagination: { limit: -1 }) {
            data { id attributes { total } }
          }
          mesimabetahaliches(
            filters: { and: [ { finnished: { ne: true }, forappruval: { ne: true } }, ${NOT_ARCHIVED} ] }
            pagination: { limit: -1 }
          ) {
            data { id attributes { hoursassinged perhour iskvua } }
          }
          open_missions(
            filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }
            pagination: { limit: -1 }
          ) {
            data { id attributes { noofhours perhour } }
          }
          mashabetahaliches(
            filters: { and: [ { finnished: { ne: true }, forappruval: { ne: true }, recurring: { eq: true } }, ${NOT_ARCHIVED}, ${NOT_STIPEND_ENGINE} ] }
            pagination: { limit: -1 }
          ) {
            data { id attributes { pricePerUnit kindOf cycleSize recurring } }
          }
          open_mashaabims(
            filters: { and: [ { archived: { ne: true } }, ${NOT_ARCHIVED}, ${NOT_STIPEND_REQUEST} ] }
            pagination: { limit: -1 }
          ) {
            data {
              id
              attributes { easy price hm kindOf recurring cycleSize sqadualed sqadualedf }
            }
          }
          sales(pagination: { limit: -1 }) {
            data { id attributes { in date holderStatus } }
          }
          matanotofs(filters: ${NOT_ARCHIVED} pagination: { limit: -1 }) {
            data { id attributes { price kindOf } }
          }
        }
      }
    }
  }`,
  // One member's contribution total inside a rikma — the numerator of "my
  // share", where `getProjectValueSummary` gives the denominator. Deliberately
  // the *same* two collections that make up `currentValue` there (and the net
  // of the split page): Σ finnished_missions.total + Σ rikmashes.total. Anything
  // else and the percentage on the stipend card would not match the split page.
  // Nested under `project` so it rides the project's own read permission.
  'getMemberValueTotal': `query GetMemberValueTotal($pid: ID!, $uid: ID!) {
    project(id: $pid) {
      data {
        id
        attributes {
          finnished_missions(
            filters: { users_permissions_user: { id: { eq: $uid } } }
            pagination: { limit: -1 }
          ) {
            data { id attributes { total } }
          }
          rikmashes(
            filters: { users_permissions_user: { id: { eq: $uid } } }
            pagination: { limit: -1 }
          ) {
            data { id attributes { total } }
          }
        }
      }
    }
  }`,
  'getProjectVotes': `query GetProjectVotes($pid: ID!) {
    project(id: $pid) {
      data {
        attributes {
          tosplits(filters: { finished: { eq: false }, planState: { null: true } }) {
            data { id attributes { name vots { what why users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } } } }
          }
          decisions(filters: { archived: { eq: false } }) {
            data { id attributes { kind newname decisionName vots { what users_permissions_user { data { id } } } } }
          }
          # Finish approvals (and hours approvals, isTimerSave): every member signs.
          finiapruvals(filters: { archived: { eq: false } }) {
            data { id attributes { missname noofhours isTimerSave iskvua month timer { data { id } } vots { what order users_permissions_user { data { id } } } users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } } }
          }
          # A mission offered to one named member (isRishon) is created archived so
          # nobody else can take it - but its ask is still a vote of the rikma.
          open_missions(filters: { and: [ { or: [ { archived: { eq: false } }, { isRishon: { eq: true } } ] }, ${NOT_ARCHIVED} ] }) {
            data {
              id
              attributes {
                name
                asks(filters: { archived: { eq: false } }) {
                  data { id attributes { vots { what why users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } } } }
                }
              }
            }
          }
          askms(filters: { archived: { eq: false } }) {
            data {
              id
              attributes {
                vots { what why users_permissions_user { data { id } } }
                pmash { data { attributes { name } } }
                open_mashaabim { data { attributes { name } } }
                users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                sp { data { attributes { users_permissions_user { data { attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } } } }
              }
            }
          }
        }
      }
    }
  }`,
  // Cheap count-only query for the "votes" tab badge in the moach nav. Uses
  // pagination meta so no rows are fetched — safe to call on layout mount and
  // on each vote socket event without affecting the moach base load.
  'getOpenVoteCounts': `query GetOpenVoteCounts($pid: ID!) {
    project(id: $pid) {
      data {
        attributes {
          pmashes(filters: { archived: { eq: false } }) { data { id } }
          pendms(filters: { archived: { eq: false } }) { data { id } }
          tosplits(filters: { finished: { eq: false }, planState: { null: true } }) { data { id } }
          decisions(filters: { archived: { eq: false } }) { data { id } }
          askms(filters: { archived: { eq: false } }) { data { id } }
          finiapruvals(filters: { archived: { eq: false } }) { data { id } }
          open_missions(filters: { and: [ { or: [ { archived: { eq: false } }, { isRishon: { eq: true } } ] }, ${NOT_ARCHIVED} ] }) {
            data { id attributes { asks(filters: { archived: { eq: false } }) { data { id } } } }
          }
        }
      }
    }
  }`,
  // Cheap count-only query for the "opportunities" group badge in the moach
  // nav — id + status only, counted client-side with the same active statuses
  // (suggested/viewed) the wishes page uses.
  'getOpenWishCounts': `query GetOpenWishCounts($projectId: ID!, $limit: Int) {
    ratsonProposals(
      filters: { project: { id: { eq: $projectId } } }
      pagination: { limit: $limit }
    ) {
      data { id attributes { status_proposal } }
    }
  }`,
  // Single-entity queries for the focused in-moach vote pages
  // (moach/[projectId]/votes/[kind]/[id]). Field selections mirror the lev
  // page's pendm/pmash selections exactly so the shared extractors/processors
  // consume them unchanged. project{id} is included for the cross-project guard.
  'getPendmForVote': `query GetPendmForVote($eid: ID!) {
    pendm(id: $eid) {
      data {
        id
        attributes {
          project { data { id } }
          name createdAt iskvua hearotMeyuchadot descrip noofhours perhour baseRate sqadualed privatlinks publicklinks dates
          howMeny isshift
          location { location_mode lat lng radius location_hint }
          rishon { data { id } }
          mission { data { id } }
          vallues { data { id } }
          timegrama { data { id attributes { date } } }
          acts { data { id attributes { shem link des dateF dateS } } }
          skills { data { id attributes { skillName localizations { data { attributes { skillName } } } } } }
          tafkidims { data { id attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
          work_ways { data { id attributes { workWayName localizations { data { attributes { workWayName } } } } } }
          negopendmissions(sort: "ordern:desc") {
            data { id attributes {
              name hearotMeyuchadot descrip createdAt ordern proposedBy noofhours perhour baseRate isOriginal date dates isMonth howMany
              location { location_mode lat lng radius location_hint }
              users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
              skills { data { id attributes { skillName localizations { data { attributes { skillName } } } } } }
              tafkidims { data { id attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
              work_ways { data { id attributes { workWayName localizations { data { attributes { workWayName } } } } } }
              acts { data { id attributes { shem link des dateF dateS } } }
            } }
          }
          diun { what why order id zman users_permissions_user { data { id } } }
          users { what why order id users_permissions_user { data { id } } }
        }
      }
    }
  }`,
  'getPmashForVote': `query GetPmashForVote($eid: ID!) {
    pmash(id: $eid) {
      data {
        id
        attributes {
          project { data { id } }
          hm sqadualedf sqadualed linkto createdAt name descrip easy price kindOf spnot recurring cycleSize
          location { location_mode lat lng radius location_hint }
          nego_mashes {
            data { id attributes {
              hm sqadualedf sqadualed linkto createdAt name descrip easy price kindOf spnot recurring cycleSize
              location { location_mode lat lng radius location_hint }
              users_permissions_user { data { id } }
            } }
          }
          mashaabim { data { id } }
          timegrama { data { id attributes { date } } }
          diun { what why order id zman users_permissions_user { data { id } } }
          users { what order why id users_permissions_user { data { id } } }
        }
      }
    }
  }`,
  // Join request (candidate → open_mission). Field selection mirrors the lev
  // `asks` block so extractAsked/processAsked consume it unchanged. Renders via
  // Reqtojoin. project{id} is for the cross-project guard.
  'getAskForVote': `query GetAskForVote($eid: ID!) {
    ask(id: $eid) {
      data {
        id
        attributes {
          project { data { id } }
          archived lapsedAt
          vots { what why zman order id users_permissions_user { data { id } } }
          timegrama { data { id attributes { date done } } }
          negopendmissions(sort: "ordern:desc") {
            data { id attributes { ordern proposedBy status name descrip hearotMeyuchadot noofhours perhour baseRate date dates createdAt
              location { location_mode lat lng radius location_hint } users_permissions_user { data { id } }
              skills { data { id attributes { skillName } } } tafkidims { data { id attributes { roleDescription } } } work_ways { data { id attributes { workWayName } } }
              acts { data { id attributes { shem link des dateF dateS } } } } }
          }
          createdAt
          chat { why id ide what zman users_permissions_user { data { id } } }
          forums { data { id attributes { messages(pagination: { limit: 100 }) { data { id attributes { content createdAt users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } } } } } } } }
          open_mission {
            data { id attributes {
              location { location_mode lat lng radius location_hint }
              acts { data { id attributes { shem link des dateF dateS } } }
              mission { data { id } }
              negopendmissions(sort: "ordern:desc") {
                data { id attributes {
                  name hearotMeyuchadot descrip createdAt ordern proposedBy noofhours perhour baseRate isOriginal date dates isMonth
                  users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                  skills { data { id attributes { skillName localizations { data { attributes { skillName } } } } } }
                  tafkidims { data { id attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
                  work_ways { data { id attributes { workWayName localizations { data { attributes { workWayName } } } } } }
                  acts { data { id attributes { shem link des dateF dateS } } }
                } }
              }
              declined { data { id } }
              iskvua isRishon sqadualed dates publicklinks
              skills { data { id attributes { skillName localizations { data { attributes { skillName } } } } } }
              work_ways { data { id attributes { workWayName localizations { data { attributes { workWayName } } } } } }
              tafkidims { data { id attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
              noofhours perhour baseRate privatlinks descrip hearotMeyuchadot name
            } }
          }
          users_permissions_user {
            data { id attributes {
              username nameLatin nameArabic nameCyrillic nameHebrew
              skills { data { id attributes { skillName localizations { data { attributes { skillName } } } } } }
              work_ways { data { id attributes { workWayName localizations { data { attributes { workWayName } } } } } }
              tafkidims { data { id attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
              email
              profilePic { data { attributes { url formats } } }
            } }
          }
        }
      }
    }
  }`,
  // Resource join request (candidate/self → open_mashaabim/pmash). Mirrors the
  // lev `askms` block so extractAskedResources/processAskedResources consume it
  // unchanged. Renders via Reqtom. project{id} added for the cross-project guard.
  'getAskmForVote': `query GetAskmForVote($eid: ID!) {
    askm(id: $eid) {
      data {
        id
        attributes {
          project { data { id } }
          archived
          isSelfProposal
          pendingMainVote
          vots { what zman why id users_permissions_user { data { id } } }
          timegrama { data { id attributes { date done } } }
          nego_mashes(sort: "ordern:desc") {
            data { id attributes { ordern proposedBy status name descrip spnot easy hm price kindOf sqadualed sqadualedf linkto createdAt location { location_mode lat lng radius location_hint } users_permissions_user { data { id } } } }
          }
          createdAt
          chat { why ide what zman id users_permissions_user { data { id } } }
          users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
          open_mashaabim { data { id attributes { price descrip location { location_mode lat lng radius location_hint } spnot kindOf sqadualedf sqadualed linkto createdAt hm name easy recurring cycleSize backfill mashaabim { data { id } } } } }
          pmash { data { id attributes { name descrip spnot price easy hm kindOf sqadualed sqadualedf recurring cycleSize backfill } } }
          sp { data { id attributes { name descrip price myp unit kindOf sdate fdate spnot pics { data { id attributes { url formats } } } users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } } } } }
        }
      }
    }
  }`,

  // Tosplit (haluka) vote page — single focused split. Fields mirror what
  // extractHalukas + processHalukas need; project{id} is for the cross-project guard.
  'getTosplitForVote': `query GetTosplitForVote($eid: ID!) {
    tosplit(id: $eid) {
      data {
        id
        attributes {
          project { data { id } }
          name
          createdAt
          vots { what why ide order users_permissions_user { data { id } } }
          hervachti {
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
            amount
            mekabel
            noten
          }
          halukas {
            data {
              id
              attributes {
                amount
                senderconf
                confirmed
                usersend { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                userrecive { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                recive_project { data { id attributes { projectName } } }
              }
            }
          }
          siteShareHalukas {
            data {
              id
              attributes {
                amount
                proposedAmount
                senderconf
                confirmed
                adjustDirection
                adjustReason
              }
            }
          }
        }
      }
    }
  }`,

  // Finish approval (finiapruval) vote page — one mission's "I finished" claim.
  // Field selection mirrors the lev `finiapruvals` block so extractFiapp /
  // processFiapp consume it unchanged; project{id} is for the cross-project
  // guard, `archived` lets the page show a closed vote as closed.
  'getFiniapruvalForVote': `query GetFiniapruvalForVote($eid: ID!) {
    finiapruval(id: $eid) {
      data {
        id
        attributes {
          archived
          project { data { id } }
          timegrama { data { id attributes { date } } }
          missname
          noofhours
          why
          what { data { id attributes { url name mime formats } } }
          timer { data { id attributes { saveLinks saveText timers { start stop } } } }
          mesimabetahalich {
            data { id attributes { perhour hearotMeyuchadot descrip mission { data { id } } } }
          }
          vots { what why order id users_permissions_user { data { id } } }
          users_permissions_user { data { id } }
        }
      }
    }
  }`,

  // Money a signed split still has to move (MCP getRikmaLedgerTool). Once every
  // member signs, the split is `finished` and getProjectFinancials (open splits
  // only) no longer has it — but its transfers stay open until the receiver
  // confirms. Without this the ledger said "nothing open" while Maya still owed
  // Dan 400 (Nas dry run 2026-11-16). serviceAdmin only; the tool is members-only.
  'mcpUnconfirmedTransfers': `query McpUnconfirmedTransfers($pid: ID!) {
    project(id: $pid) { data { id attributes {
      tosplits(
        filters: { finished: { eq: true }, halukas: { confirmed: { eq: false } } }
        sort: "createdAt:desc"
        pagination: { limit: 25 }
      ) { data { id attributes {
        name
        halukas(filters: { confirmed: { eq: false } }, pagination: { limit: 50 }) { data { id attributes {
          amount senderconf
          usersend { data { id } }
          userrecive { data { id } }
          recive_project { data { id attributes { projectName } } }
        } } }
      } } }
    } } }
  }`,

  // Mission candidacies (Ask) open in the member's rikmas — the hub summary (85)
  // has every other vote kind but not these, so getMyUpdates never said "Dan
  // offered to take 'Edit the videos'" (Nas dry run 2026-11-16). A read of its
  // own on purpose: if it fails (a token without the `ask` grant), the rest of
  // the hub still loads, and the caller names it in `unavailable`. The figures
  // are the ones 460 words a notification with (subjectNoticeFrom('ask')).
  '461hubAsks': `query HubAsks($idL: ID!) {
    usersPermissionsUser(id: $idL) { data { id attributes {
      projects_1s(pagination: { limit: 100 }) { data { id attributes {
        projectName
        asks(
          filters: { or: [{ archived: { null: true } }, { archived: { eq: false } }] }
          sort: "createdAt:desc"
          pagination: { limit: 50 }
        ) { data { id attributes {
          createdAt
          users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          timegrama { data { attributes { date done } } }
          vots { what order users_permissions_user { data { id } } }
          open_mission { data { id attributes { name noofhours perhour } } }
          negopendmissions(sort: "ordern:desc", pagination: { limit: 1 }) { data { attributes { name noofhours perhour } } }
        } } }
      } } }
    } } }
  }`,

  // What a notification about one rikma vote says (PLAN_SMART_NOTICES §6.6,
  // src/lib/server/notices/subjectNotice.ts): who asks, for what, the figures on
  // the table, and when silence completes it. One query for every kind — the
  // caller turns on exactly one `$is*` — with the rikma's name beside it. Light
  // on purpose: the vote pages' own qids carry forums and chat this never needs.
  // Server-only — the orchestrator runs it with the service token.
  '460noticeSubject': `query NoticeSubject(
    $pid: ID!, $id: ID!,
    $isPendm: Boolean!, $isPmash: Boolean!, $isAsk: Boolean!, $isAskm: Boolean!,
    $isFini: Boolean!, $isTosplit: Boolean!, $isDecision: Boolean!, $isMaap: Boolean!
  ) {
    project(id: $pid) { data { id attributes { projectName } } }
    pendm(id: $id) @include(if: $isPendm) {
      data { id attributes {
        name noofhours perhour
        timegrama { data { attributes { date } } }
        negopendmissions(sort: "ordern:desc", pagination: { limit: 1 }) { data { attributes { name noofhours perhour } } }
      } }
    }
    pmash(id: $id) @include(if: $isPmash) {
      data { id attributes {
        name hm price easy
        timegrama { data { attributes { date } } }
        nego_mashes(sort: "ordern:desc", pagination: { limit: 1 }) { data { attributes { name hm price easy } } }
      } }
    }
    ask(id: $id) @include(if: $isAsk) {
      data { id attributes {
        users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        timegrama { data { attributes { date } } }
        open_mission { data { attributes { name noofhours perhour } } }
        negopendmissions(sort: "ordern:desc", pagination: { limit: 1 }) { data { attributes { name noofhours perhour } } }
      } }
    }
    askm(id: $id) @include(if: $isAskm) {
      data { id attributes {
        users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        timegrama { data { attributes { date } } }
        open_mashaabim { data { attributes { name hm price easy kindOf sqadualed sqadualedf recurring } } }
        pmash { data { attributes { name hm price easy kindOf sqadualed sqadualedf recurring } } }
        sp { data { attributes { name myp price kindOf unit sdate fdate } } }
        nego_mashes(sort: "ordern:desc", pagination: { limit: 1 }) { data { attributes { name hm price easy kindOf sqadualed sqadualedf } } }
      } }
    }
    finiapruval(id: $id) @include(if: $isFini) {
      data { id attributes {
        missname noofhours perhour isTimerSave iskvua month
        timer { data { id } }
        users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        timegrama { data { attributes { date } } }
        mesimabetahalich { data { attributes { name perhour } } }
      } }
    }
    tosplit(id: $id) @include(if: $isTosplit) {
      data { id attributes {
        name
        timegrama { data { attributes { date } } }
      } }
    }
    decision(id: $id) @include(if: $isDecision) {
      data { id attributes {
        kind decisionName newname archScope targetKind
        timegrama { data { attributes { date } } }
        archOpenMission { data { attributes { name } } }
        archMesimabetahalich { data { attributes { name } } }
        archOpenMashaabim { data { attributes { name } } }
        archMashabetahalich { data { attributes { name } } }
        archMatanot { data { attributes { name } } }
      } }
    }
    maap(id: $id) @include(if: $isMaap) {
      data { id attributes {
        name quantityDelivered
        timegrama { data { attributes { date } } }
        mashabetahalich { data { attributes { name users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } } } }
        pmash { data { attributes { name } } }
      } }
    }
  }`,

  // The mission's own page (moach/[projectId]/progress/[missionId]) — the same
  // picture the progress board row carries, plus the parts the board leaves
  // out: the notes, the roles, the links, the dates and the monthly ledger.
  'getMissionInProgress': `query GetMissionInProgress($id: ID!) {
    mesimabetahalich(id: $id) {
      data {
        id
        attributes {
          name status iskvua howmanyhoursalready hoursassinged perhour
          finnished createdAt start dates admaticedai privatlinks publicklinks
          hearotMeyuchadot descrip
          shiftsMin shiftsMax
          open_missions { data { id attributes { isshift } } }
          stipendRate stipendCostShare stipendMode
          stipendFunder { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          monter { monthStart hours isDone hoursDone }
          users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
          project { data { id attributes { projectName profilePic { data { attributes { url } } } } } }
          # What it is sold in: a BOM line of a product has this mission as its work.
          matanot_recipe_missions(pagination: { limit: 5 }) { data { id attributes { matanot { data { id attributes { name } } } } } }
          tafkidims { data { id attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
          forums { data { id } }
          acts { data { id attributes { shem des naasa status myIshur valiIshur dateS dateF
            my { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
          } } }
          finiapruvals { data { id attributes { missname archived isTimerSave iskvua month timer { data { id } } } } }
        }
      }
    }
  }`,
  // A single Vote row: one member's stance (`what` is the yes/no Boolean).
  'getVote': `query GetVote($id: ID!) {
    vote(id: $id) {
      data {
        id
        attributes {
          what why order createdAt
          users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        }
      }
    }
  }`,
  'getAct': `query GetAct($id: ID!) {
    act(id: $id) {
      data {
        id
        attributes {
          shem des status naasa dateS dateF link externalId
          # The task page's lane and actions (getActStatus / ActQuickActions).
          myIshur valiIshur isAssigned hashivut
          tafkidims { data { id attributes { roleDescription } } }
          mesimabetahaliches { data { id attributes { name } } }
          pendm { data { id } }
          open_mission { data { id } }
          forums(pagination: { limit: 1 }) { data { id } }
          timegrama { data { attributes { date done } } }
          my { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          vali { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          # Ownership check for linkActToMission: the caller names the project
          # they claim membership of, and this is what proves the act is in it.
          project { data { id } }
        }
      }
    }
  }`,

  'getAllVallues': `query GetAllVallues {
    vallues { data { id attributes { valueName localizations { data { attributes { valueName } } } } } }
  }`,

  'updateProjectDetails': `mutation UpdateProjectDetails(
    $id: ID!
    $projectName: String
    $publicDescription: String
    $descripFor: String
    $linkToWebsite: String
    $githublink: String
    $fblink: String
    $discordlink: String
    $drivelink: String
    $twiterlink: String
    $watsapplink: String
    $restime: ENUM_PROJECT_RESTIME
    $vallues: [ID]
    $codeLicense: ENUM_PROJECT_CODELICENSE
    $codeLicenseOpenYears: Int
    $codeLicenseSince: DateTime
    $nameKind: ENUM_PROJECT_NAMEKIND
  ) {
    updateProject(id: $id, data: {
      projectName: $projectName
      publicDescription: $publicDescription
      descripFor: $descripFor
      linkToWebsite: $linkToWebsite
      githublink: $githublink
      fblink: $fblink
      discordlink: $discordlink
      drivelink: $drivelink
      twiterlink: $twiterlink
      watsapplink: $watsapplink
      restime: $restime
      vallues: $vallues
      codeLicense: $codeLicense
      codeLicenseOpenYears: $codeLicenseOpenYears
      codeLicenseSince: $codeLicenseSince
      nameKind: $nameKind
    }) {
      data {
        attributes {
          projectName publicDescription descripFor linkToWebsite
          githublink fblink discordlink drivelink twiterlink watsapplink restime
          codeLicense codeLicenseOpenYears codeLicenseSince nameKind
          vallues { data { id attributes { valueName localizations { data { attributes { valueName } } } } } }
        }
      }
    }
  }`,

  'createProjectDecision': `mutation CreateProjectDecision(
    $projectIds: [ID]
    $publishedAt: DateTime
    $decisionName: String
    $kind: ENUM_DECISION_KIND
    $newname: String
    $newNameKind: String
    $newpubdes: String
    $newprides: String
    $newFlink: String
    $newWlink: String
    $timtoM: String
    $valluesadd: [ID]
    $valluesles: [ID]
    $newpic: ID
    $newCodeLicense: String
    $newCodeLicenseYears: Int
    $vots: [ComponentProjectsVotsInput]
  ) {
    createDecision(data: {
      projects: $projectIds
      publishedAt: $publishedAt
      decisionName: $decisionName
      kind: $kind
      newname: $newname
      newNameKind: $newNameKind
      newpubdes: $newpubdes
      newprides: $newprides
      newFlink: $newFlink
      newWlink: $newWlink
      timtoM: $timtoM
      valluesadd: $valluesadd
      valluesles: $valluesles
      newpic: $newpic
      newCodeLicense: $newCodeLicense
      newCodeLicenseYears: $newCodeLicenseYears
      vots: $vots
    }) {
      data { id }
    }
  }`,

  // ── Rikma address & look (docs/inprogress/PLAN_RIKMA_SUBDOMAINS.md S0/S1) ──────────
  // Kept apart from 49GetProjectById / createProjectDecision / 159getDecisionForVote
  // on purpose: until 1.0b has Project.slug/formerSlugs/look and Decision.newSlug/
  // newLook, selecting them fails — here it fails in isolation (callers treat it
  // as "no address, classic look") instead of breaking every rikma page and vote.
  'rikmaIdentityByProject': `query RikmaIdentityByProject($id: ID!) {
    project(id: $id) { data { id attributes { slug formerSlugs look } } }
  }`,
  'rikmaProjectBySlug': `query RikmaProjectBySlug($slug: String!) {
    projects(filters: { slug: { eq: $slug } }, pagination: { limit: 2 }) {
      data { id attributes { slug } }
    }
  }`,
  // $token is " <slug> " — formerSlugs is space-delimited with a space at each end.
  'rikmaProjectByFormerSlug': `query RikmaProjectByFormerSlug($token: String!) {
    projects(filters: { formerSlugs: { contains: $token } }, pagination: { limit: 2 }) {
      data { id attributes { slug } }
    }
  }`,
  // Open = archived null or false (a bare \`ne: true\` would drop the NULL rows).
  'rikmaOpenAddressProposals': `query RikmaOpenAddressProposals($slug: String!) {
    decisions(
      filters: {
        kind: { eq: "address" }
        newSlug: { eq: $slug }
        or: [{ archived: { null: true } }, { archived: { eq: false } }]
      }
      pagination: { limit: 5 }
    ) {
      data { id attributes { projects { data { id } } } }
    }
  }`,
  'rikmaOpenIdentityDecisions': `query RikmaOpenIdentityDecisions($pid: ID!) {
    decisions(
      filters: {
        projects: { id: { eq: $pid } }
        kind: { in: ["address", "look"] }
        or: [{ archived: { null: true } }, { archived: { eq: false } }]
      }
      sort: ["createdAt:desc"]
      pagination: { limit: 10 }
    ) {
      data { id attributes { kind newSlug createdAt } }
    }
  }`,
  // PLAN_RIKMA_VISIBILITY S2: the rikma's products its sellers hid from the
  // directory. The public rikma page drops these for anyone but a member, so a
  // hidden product is reachable only by its own link. Ids only — the names
  // never leave the server for a non-member.
  'rikmaHiddenProductIds': `query RikmaHiddenProductIds($pid: ID!) {
    matanots(
      filters: { projectcreates: { id: { eq: $pid } }, hideFromDiscovery: { eq: true } }
      pagination: { limit: 200 }
    ) {
      data { id }
    }
  }`,
  'rikmaIdentityDecision': `query RikmaIdentityDecision($id: ID!) {
    decision(id: $id) {
      data { id attributes { kind archived newSlug newLook projects { data { id } } } }
    }
  }`,
  // A variable left out of the call leaves its field untouched, so one mutation
  // serves "new address", "new look" and "back to the classic page" (look: null).
  'rikmaUpdateIdentity': `mutation RikmaUpdateIdentity($id: ID!, $slug: String, $formerSlugs: String, $look: JSON) {
    updateProject(id: $id, data: { slug: $slug, formerSlugs: $formerSlugs, look: $look }) {
      data { id attributes { slug formerSlugs look } }
    }
  }`,
  'rikmaCreateIdentityDecision': `mutation RikmaCreateIdentityDecision(
    $projectIds: [ID]
    $publishedAt: DateTime
    $decisionName: String
    $kind: ENUM_DECISION_KIND
    $newSlug: String
    $newLook: JSON
    $vots: [ComponentProjectsVotsInput]
  ) {
    createDecision(data: {
      projects: $projectIds
      publishedAt: $publishedAt
      decisionName: $decisionName
      kind: $kind
      newSlug: $newSlug
      newLook: $newLook
      vots: $vots
    }) {
      data { id }
    }
  }`,
  'rikmaUploadFile': `query RikmaUploadFile($id: ID!) {
    uploadFile(id: $id) { data { id attributes { url mime } } }
  }`,
  '103getForumThreadById': `query GetForumThreadById($forumId: ID!) {
    forum(id: $forumId) {
      data {
        ...ForumThreadCore
      }
    }
  }

  fragment ForumThreadCore on ForumEntity {
    id
    attributes {
      subject
      spec
      done
      createdAt
      publishedAt
      updatedAt
      messages(filters: { archived: { ne: true } }, sort: ["when:asc"], pagination: { limit: 500 }) {
        data {
          id
          attributes {
            content
            when
            users_permissions_user {
              data {
                id
                attributes {
                  username nameLatin nameArabic nameCyrillic nameHebrew
                  profilePic { data { attributes { url formats } } }
                }
              }
            }
          }
        }
      }
      project { data { ...ForumProjectCore } }
      ratson {
        data {
          id
          attributes {
            name
            users_permissions_users {
              data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
            }
          }
        }
      }
      ratson_proposal {
        data {
          id
          attributes {
            ratson {
              data {
                id
                attributes {
                  name
                  users_permissions_users {
                    data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                  }
                }
              }
            }
            proposer_users {
              data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
            }
          }
        }
      }
      haluka {
        data {
          id
          attributes {
            amount
            usersend { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
            userrecive { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
            project { data { ...ForumProjectCore } }
          }
        }
      }
      pgisha {
        data {
          id
          attributes {
            name
            desc
            publishedAt
            pgishausers {
              data {
                id
                attributes {
                  users_permissions_user {
                    data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                  }
                }
              }
            }
          }
        }
      }
      asks {
        data {
          id
          attributes {
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
            project { data { ...ForumProjectCore } }
          }
        }
      }
      sheiruts {
        data {
          id
          attributes {
            name
            descrip
            project { data { ...ForumProjectCore } }
            users_permissions_users { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
            sheirutpend {
              data {
                id
                attributes {
                  users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
                }
              }
            }
          }
        }
      }
      sheirutpend {
        data {
          id
          attributes {
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
            project { data { ...ForumProjectCore } }
            sheirut { data { id attributes { name project { data { ...ForumProjectCore } } } } }
          }
        }
      }
      mesimabetahaliches {
        data {
          id
          attributes {
            name
            descrip
            project { data { ...ForumProjectCore } }
          }
        }
      }
      decisions(pagination: { limit: 5 }) {
        data {
          id
          attributes {
            kind
            sale {
              data {
                id
                attributes {
                  reporter { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
                  users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
                }
              }
            }
          }
        }
      }
    }
  }

  fragment ForumProjectCore on ProjectEntity {
    id
    attributes {
      projectName
      profilePic { data { attributes { url formats } } }
      user_1s {
        data {
          id
          attributes {
            username nameLatin nameArabic nameCyrillic nameHebrew
            profilePic { data { attributes { url formats } } }
          }
        }
      }
    }
  }`,

  '105getForumSummaryById': `query GetForumSummaryById($forumId: ID!) {
    forum(id: $forumId) {
      data {
        ...ForumSummaryCore
      }
    }
  }

  fragment ForumSummaryCore on ForumEntity {
    id
    attributes {
      subject
      # A task's thread (PLAN_AGENT_WORK AW1): who a message there is for -
      # its doer and its validator, not the whole rikma (chat.ts).
      acts(pagination: { limit: 1 }) { data { id attributes { my { data { id } } vali { data { id } } } } }
      spec
      done
      createdAt
      publishedAt
      updatedAt
      messages(filters: { archived: { ne: true } }, sort: ["when:desc"], pagination: { limit: 1 }) {
        data {
          id
          attributes {
            content
            when
            users_permissions_user {
              data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
            }
          }
        }
      }
      project { data { ...ForumProjectSummaryCore } }
      ratson {
        data {
          id
          attributes {
            name
            users_permissions_users {
              data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
            }
          }
        }
      }
      ratson_proposal {
        data {
          id
          attributes {
            ratson {
              data {
                id
                attributes {
                  name
                  users_permissions_users {
                    data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                  }
                }
              }
            }
            proposer_users {
              data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
            }
          }
        }
      }
      haluka {
        data {
          id
          attributes {
            amount
            usersend { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
            userrecive { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
            project { data { ...ForumProjectSummaryCore } }
          }
        }
      }
      pgisha {
        data {
          id
          attributes {
            name
            desc
            publishedAt
            pgishausers {
              data {
                id
                attributes {
                  users_permissions_user {
                    data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                  }
                }
              }
            }
          }
        }
      }
      # What the conversation is about (forumSubjectOf): its mission's timeline.
      pendms(pagination: { limit: 1 }) { data { id } }
      asks {
        data {
          id
          attributes {
            open_mission { data { id } }
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
            project { data { ...ForumProjectSummaryCore } }
          }
        }
      }
      sheiruts {
        data {
          id
          attributes {
            name
            descrip
            project { data { ...ForumProjectSummaryCore } }
            users_permissions_users { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
            sheirutpend {
              data {
                id
                attributes {
                  users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
                }
              }
            }
          }
        }
      }
      sheirutpend {
        data {
          id
          attributes {
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
            project { data { ...ForumProjectSummaryCore } }
            sheirut { data { id attributes { name project { data { ...ForumProjectSummaryCore } } } } }
          }
        }
      }
      mesimabetahaliches {
        data {
          id
          attributes {
            name
            descrip
            project { data { ...ForumProjectSummaryCore } }
          }
        }
      }
      decisions(pagination: { limit: 5 }) {
        data {
          id
          attributes {
            kind
            sale {
              data {
                id
                attributes {
                  reporter { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
                  users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
                }
              }
            }
          }
        }
      }
    }
  }

  fragment ForumProjectSummaryCore on ProjectEntity {
    id
    attributes {
      projectName
      profilePic { data { attributes { url formats } } }
      user_1s {
        data {
          id
          attributes {
            username nameLatin nameArabic nameCyrillic nameHebrew
            profilePic { data { attributes { url formats } } }
          }
        }
      }
    }
  }`,

  // The conversations list. Strapi answers every relation of every row with a
  // read of its own, so what this selects is multiplied by up to 100 threads
  // per rikma: it used to carry each thread's rikma with all its members and
  // their pictures, and took 8-17 seconds. The rikma and its members are read
  // once, beside its threads, and `collectForumEntitiesFromUserSources` puts
  // them back on each one. People are ids only, except where a name is shown.
  '104getUserForumSources': `query GetUserForumSources($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data {
        id
        attributes {
          projects_1s {
            data {
              id
              attributes {
                projectName
                profilePic { data { attributes { url formats } } }
                user_1s(pagination: { limit: 200 }) { data { id } }
                forums(sort: ["updatedAt:desc"], pagination: { limit: 100 }) {
                  data { ...ForumListOwnCore }
                }
              }
            }
          }
          halukasres {
            data {
              id
              attributes {
                forum { data { ...ForumListCore } }
              }
            }
          }
          halukasend {
            data {
              id
              attributes {
                forum { data { ...ForumListCore } }
              }
            }
          }
          pgishausers {
            data {
              id
              attributes {
                pgishas {
                  data {
                    id
                    attributes {
                      forum { data { ...ForumListCore } }
                    }
                  }
                }
              }
            }
          }
          asks {
            data {
              id
              attributes {
                forums { data { ...ForumListCore } }
              }
            }
          }
          sheirutpends {
            data {
              id
              attributes {
                forum { data { ...ForumListCore } }
                sheirut { data { id attributes { forums { data { ...ForumListCore } } } } }
              }
            }
          }
          sheiruts {
            data {
              id
              attributes {
                forums { data { ...ForumListCore } }
              }
            }
          }
          ratson_proposals {
            data {
              id
              attributes {
                forum { data { ...ForumListCore } }
              }
            }
          }
          ratsons {
            data {
              id
              attributes {
                ratson_proposals {
                  data {
                    id
                    attributes {
                      forum { data { ...ForumListCore } }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  fragment ForumListOwnCore on ForumEntity {
    id
    attributes {
      subject
      createdAt
      publishedAt
      updatedAt
      messages(filters: { archived: { ne: true } }, sort: ["when:desc"], pagination: { limit: 1 }) {
        data {
          id
          attributes {
            content
            when
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
          }
        }
      }
      ratson_proposal {
        data {
          id
          attributes {
            ratson { data { id attributes { name users_permissions_users { data { id } } } } }
            proposer_users { data { id } }
          }
        }
      }
      haluka {
        data {
          id
          attributes {
            amount
            usersend { data { id attributes { username } } }
            userrecive { data { id attributes { username } } }
          }
        }
      }
      pgisha {
        data {
          id
          attributes {
            name
            desc
            pgishausers { data { id attributes { users_permissions_user { data { id } } } } }
          }
        }
      }
      asks {
        data {
          id
          attributes {
            users_permissions_user { data { id attributes { username } } }
          }
        }
      }
      sheiruts {
        data {
          id
          attributes {
            name
            descrip
            users_permissions_users { data { id } }
          }
        }
      }
      sheirutpend {
        data {
          id
          attributes {
            users_permissions_user { data { id } }
          }
        }
      }
      mesimabetahaliches {
        data {
          id
          attributes {
            name
            descrip
          }
        }
      }
      decisions(pagination: { limit: 5 }) {
        data {
          id
          attributes {
            kind
            sale {
              data {
                id
                attributes {
                  reporter { data { id } }
                  users_permissions_user { data { id } }
                }
              }
            }
          }
        }
      }
    }
  }

  fragment ForumListCore on ForumEntity {
    id
    attributes {
      subject
      createdAt
      publishedAt
      updatedAt
      messages(filters: { archived: { ne: true } }, sort: ["when:desc"], pagination: { limit: 1 }) {
        data {
          id
          attributes {
            content
            when
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
          }
        }
      }
      project { data { ...ForumListProjectCore } }
      ratson_proposal {
        data {
          id
          attributes {
            ratson { data { id attributes { name users_permissions_users { data { id } } } } }
            proposer_users { data { id } }
          }
        }
      }
      haluka {
        data {
          id
          attributes {
            amount
            usersend { data { id attributes { username } } }
            userrecive { data { id attributes { username } } }
            project { data { ...ForumListProjectCore } }
          }
        }
      }
      pgisha {
        data {
          id
          attributes {
            name
            desc
            pgishausers { data { id attributes { users_permissions_user { data { id } } } } }
          }
        }
      }
      asks {
        data {
          id
          attributes {
            users_permissions_user { data { id attributes { username } } }
            project { data { ...ForumListProjectCore } }
          }
        }
      }
      sheiruts {
        data {
          id
          attributes {
            name
            descrip
            users_permissions_users { data { id } }
            project { data { ...ForumListProjectCore } }
          }
        }
      }
      sheirutpend {
        data {
          id
          attributes {
            users_permissions_user { data { id } }
            project { data { ...ForumListProjectCore } }
            sheirut { data { id attributes { name project { data { ...ForumListProjectCore } } } } }
          }
        }
      }
      mesimabetahaliches {
        data {
          id
          attributes {
            name
            descrip
            project { data { ...ForumListProjectCore } }
          }
        }
      }
      decisions(pagination: { limit: 5 }) {
        data {
          id
          attributes {
            kind
            sale {
              data {
                id
                attributes {
                  reporter { data { id } }
                  users_permissions_user { data { id } }
                }
              }
            }
          }
        }
      }
    }
  }

  fragment ForumListProjectCore on ProjectEntity {
    id
    attributes {
      projectName
      profilePic { data { attributes { url formats } } }
    }
  }`,

  // The same list for one rikma - the moach conversations panel, which shows
  // only that rikma's threads.
  '104getUserProjectForumSources': `query GetUserProjectForumSources($uid: ID!, $pid: ID!) {
    usersPermissionsUser(id: $uid) {
      data {
        id
        attributes {
          projects_1s(filters: { id: { eq: $pid } }) {
            data {
              id
              attributes {
                projectName
                profilePic { data { attributes { url formats } } }
                user_1s(pagination: { limit: 200 }) { data { id } }
                forums(sort: ["updatedAt:desc"], pagination: { limit: 100 }) {
                  data { ...ForumListOwnCore }
                }
              }
            }
          }
          halukasres(filters: { project: { id: { eq: $pid } } }) {
            data { id attributes { forum { data { ...ForumListCore } } } }
          }
          halukasend(filters: { project: { id: { eq: $pid } } }) {
            data { id attributes { forum { data { ...ForumListCore } } } }
          }
          asks(filters: { project: { id: { eq: $pid } } }) {
            data { id attributes { forums { data { ...ForumListCore } } } }
          }
          sheirutpends(filters: { project: { id: { eq: $pid } } }) {
            data { id attributes { forum { data { ...ForumListCore } } } }
          }
          sheiruts(filters: { project: { id: { eq: $pid } } }) {
            data { id attributes { forums { data { ...ForumListCore } } } }
          }
        }
      }
    }
  }

  fragment ForumListOwnCore on ForumEntity {
    id
    attributes {
      subject
      createdAt
      publishedAt
      updatedAt
      messages(filters: { archived: { ne: true } }, sort: ["when:desc"], pagination: { limit: 1 }) {
        data {
          id
          attributes {
            content
            when
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
          }
        }
      }
      ratson_proposal {
        data {
          id
          attributes {
            ratson { data { id attributes { name users_permissions_users { data { id } } } } }
            proposer_users { data { id } }
          }
        }
      }
      haluka {
        data {
          id
          attributes {
            amount
            usersend { data { id attributes { username } } }
            userrecive { data { id attributes { username } } }
          }
        }
      }
      pgisha {
        data {
          id
          attributes {
            name
            desc
            pgishausers { data { id attributes { users_permissions_user { data { id } } } } }
          }
        }
      }
      asks {
        data {
          id
          attributes {
            users_permissions_user { data { id attributes { username } } }
          }
        }
      }
      sheiruts {
        data {
          id
          attributes {
            name
            descrip
            users_permissions_users { data { id } }
          }
        }
      }
      sheirutpend {
        data {
          id
          attributes {
            users_permissions_user { data { id } }
          }
        }
      }
      mesimabetahaliches {
        data {
          id
          attributes {
            name
            descrip
          }
        }
      }
      decisions(pagination: { limit: 5 }) {
        data {
          id
          attributes {
            kind
            sale {
              data {
                id
                attributes {
                  reporter { data { id } }
                  users_permissions_user { data { id } }
                }
              }
            }
          }
        }
      }
    }
  }

  fragment ForumListCore on ForumEntity {
    id
    attributes {
      subject
      createdAt
      publishedAt
      updatedAt
      messages(filters: { archived: { ne: true } }, sort: ["when:desc"], pagination: { limit: 1 }) {
        data {
          id
          attributes {
            content
            when
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
          }
        }
      }
      project { data { ...ForumListProjectCore } }
      ratson_proposal {
        data {
          id
          attributes {
            ratson { data { id attributes { name users_permissions_users { data { id } } } } }
            proposer_users { data { id } }
          }
        }
      }
      haluka {
        data {
          id
          attributes {
            amount
            usersend { data { id attributes { username } } }
            userrecive { data { id attributes { username } } }
            project { data { ...ForumListProjectCore } }
          }
        }
      }
      pgisha {
        data {
          id
          attributes {
            name
            desc
            pgishausers { data { id attributes { users_permissions_user { data { id } } } } }
          }
        }
      }
      asks {
        data {
          id
          attributes {
            users_permissions_user { data { id attributes { username } } }
            project { data { ...ForumListProjectCore } }
          }
        }
      }
      sheiruts {
        data {
          id
          attributes {
            name
            descrip
            users_permissions_users { data { id } }
            project { data { ...ForumListProjectCore } }
          }
        }
      }
      sheirutpend {
        data {
          id
          attributes {
            users_permissions_user { data { id } }
            project { data { ...ForumListProjectCore } }
            sheirut { data { id attributes { name project { data { ...ForumListProjectCore } } } } }
          }
        }
      }
      mesimabetahaliches {
        data {
          id
          attributes {
            name
            descrip
            project { data { ...ForumListProjectCore } }
          }
        }
      }
      decisions(pagination: { limit: 5 }) {
        data {
          id
          attributes {
            kind
            sale {
              data {
                id
                attributes {
                  reporter { data { id } }
                  users_permissions_user { data { id } }
                }
              }
            }
          }
        }
      }
    }
  }

  fragment ForumListProjectCore on ProjectEntity {
    id
    attributes {
      projectName
      profilePic { data { attributes { url formats } } }
    }
  }`,

  'getMashaabims': `query getMashaabims { mashaabims { data { id attributes { name descrip price kindOf linkto } } } }`,
  'getUserSpByMashaabim': `query GetUserSpByMashaabim($idL: ID!, $mashaabimId: ID!) {
    usersPermissionsUser(id: $idL) {
      data {
        attributes {
          sps(filters: { mashaabim: { id: { eq: $mashaabimId } }, archived: { eq: false }, panui: { ne: false } }) {
            data {
              id
              attributes {
                name
                panui
                myp
                unit
                kindOf
              }
            }
          }
        }
      }
    }
  }`,
  // Same list, with no mashaabim template to filter by: an open need can carry
  // no `mashaabim` relation at all (a stipend funding request, for one), and
  // filtering on a null template would return nothing to choose from.
  'getUserSpsAvailable': `query GetUserSpsAvailable($idL: ID!) {
    usersPermissionsUser(id: $idL) {
      data {
        attributes {
          sps(filters: { archived: { eq: false }, panui: { ne: false } }, pagination: { limit: 100 }) {
            data {
              id
              attributes {
                name
                panui
                myp
                unit
                kindOf
              }
            }
          }
        }
      }
    }
  }`
};

export const qids = {
  '85levHubSummary': `query LevHubSummary($idL: ID!) {
  usersPermissionsUser(id: $idL) {
    data {
      id
      attributes {
        username nameLatin nameArabic nameCyrillic nameHebrew
        hervachti
        profilePic {
          data {
            attributes {
              url
            }
          }
        }
        # Purchases (user as buyer)
        sheiruts(filters: ${SALE_IN_MOTION}) {
          data {
            id
            attributes {
              ${HOME_DEAL}
              project { data { attributes { projectName } } }
            }
          }
        }
        # Active missions count (proxy for suggestions KPI)
        mesimabetahaliches(
          filters: { and: [ { forappruval: { eq: false }, finnished: { eq: false } }, ${NOT_ARCHIVED} ] }
        ) {
          data {
            id
          }
        }
        projects_1s {
          data {
            id
            attributes {
              projectName
              profilePic { data { attributes { url formats } } }
              # Mission applications - members vote via pendms.users (ordered)
              pendms(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    name
                    createdAt
                    timegrama {
                      data {
                        attributes {
                          date
                          done
                        }
                      }
                    }
                    negopendmissions {
                      data {
                        id
                      }
                    }
                    users {
                      what
                      order
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                  }
                }
              }
              # Completion approvals - members vote via finiapruvals.vots (no order)
              finiapruvals(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    missname
                    createdAt
                    timegrama {
                      data {
                        attributes {
                          date
                          done
                        }
                      }
                    }
                    vots {
                      what
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                  }
                }
              }
              # Resource requests - members vote via askms.vots (no order)
              askms(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    createdAt
                    timegrama {
                      data {
                        attributes {
                          date
                          done
                        }
                      }
                    }
                    open_mashaabim {
                      data {
                        attributes {
                          name
                        }
                      }
                    }
                    pmash {
                      data {
                        attributes {
                          name
                        }
                      }
                    }
                    sp {
                      data {
                        attributes {
                          name
                        }
                      }
                    }
                    vots {
                      what
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                  }
                }
              }
              # Resource approvals - members vote via maaps.vots (order = counter round)
              maaps(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    name
                    quantityDelivered
                    sp { data { attributes { users_permissions_user { data { id } } } } }
                    createdAt
                    timegrama {
                      data {
                        attributes {
                          date
                          done
                        }
                      }
                    }
                    mashabetahalich {
                      data {
                        id
                        attributes {
                          name
                          users_permissions_user {
                            data {
                              id
                            }
                          }
                        }
                      }
                    }
                    vots {
                      what
                      order
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                  }
                }
              }
              # Project decisions - members vote via decisions.vots (no orderon, any vote counts)
              decisions(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    kind
                    createdAt
                    timegrama {
                      data {
                        attributes {
                          date
                          done
                        }
                      }
                    }
                    vots {
                      what
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                  }
                }
              }
              # Split proposals - members vote via tosplits.vots (ordered)
              tosplits(filters: { finished: { eq: false }, planState: { null: true } }) {
                data {
                  id
                  attributes {
                    name
                    createdAt
                    vots {
                      what
                      order
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                  }
                }
              }
              # Service purchase requests - members vote via sheirutpends.votes (relational, ordered)
              sheirutpends(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    createdAt
                    sheirut {
                      data {
                        attributes {
                          name
                        }
                      }
                    }
                    timegrama {
                      data {
                        attributes {
                          date
                          done
                        }
                      }
                    }
                    votes {
                      data {
                        id
                        attributes {
                          what
                          order
                          users_permissions_user {
                            data {
                              id
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
              # Sales (user as seller)
              sheiruts(filters: ${SALE_IN_MOTION}) {
                data {
                  id
                  attributes {
                    ${HOME_DEAL}
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}`,

  // ── Lev quantum (incremental) slice queries ───────────────────────────────
  // Each query returns the same mini-userData envelope as query 83, restricted
  // to one collection and optionally to a subset of projects ($pids).
  // Passing $pids: null (or omitting it) returns data for ALL projects.
  // The existing extractors in levDataExtractors.ts run unchanged on the result.

  '87levSliceSheirutp': `query LevSliceSheirutp($idL: ID!, $pids: [ID]) {
  usersPermissionsUser(id: $idL) {
    data {
      id
      attributes {
        projects_1s(filters: { id: { in: $pids } }) {
          data {
            id
            attributes {
              projectName
              restime
              user_1s {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    haskamaz
                    haskamac
                    email
                    noMail
                    haskama
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              profilePic {
                data {
                  attributes {
                    url
                    formats
                  }
                }
              }
              sheirutpends(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    sheirut {
                      data {
                        id
                        attributes {
                          name
                          descrip
                          equaliSplited
                          oneTime
                        }
                      }
                    }
                    startDate
                    finnishDate
                    price
                    quant
                    total
                    users_permissions_user {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          profilePic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    matanots {
                      data {
                        id
                        attributes {
                          name
                          desc
                          price
                          quant
                          kindOf
                          pic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    createdAt
                    votes {
                      data {
                        id
                        attributes {
                          what
                          order
                          why
                          users_permissions_user {
                            data {
                              id
                            }
                          }
                        }
                      }
                    }
                    timegrama {
                      data {
                        id
                        attributes {
                          date
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}`,

  '87levSliceSales': `query LevSliceSales($idL: ID!, $pids: [ID]) {
  usersPermissionsUser(id: $idL) {
    data {
      id
      attributes {
        projects_1s(filters: { id: { in: $pids } }) {
          data {
            id
            attributes {
              projectName
              restime
              user_1s {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    haskamaz
                    haskamac
                    email
                    noMail
                    haskama
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              profilePic {
                data {
                  attributes {
                    url
                    formats
                  }
                }
              }
              sheiruts(filters: ${SALE_IN_MOTION}) {
                data {
                  id
                  attributes {
                    name
                    descrip
                    equaliSplited
                    oneTime
                    archived
                    isApruved
                    isItOnlyOneInProject
                    price
                    quant
                    startDate
                    finnishDate
                    total
                    iGotIt
                    iTransferMoney
                    iGotMoney { iGotMoney users_permissions_user { data { id } } }
                    moneyTransfered
                    productExepted
                    isSiteShareIncome
                    weFinnish {
                      data {
                        id
                        attributes {
                          what
                          order
                          why
                          users_permissions_user {
                            data {
                              id
                            }
                          }
                        }
                      }
                    }
                    iCanGetMonay {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          profilePic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    iTransferedTo {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          profilePic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    users_permissions_users {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          profilePic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    matanot {
                      data {
                        id
                        attributes {
                          name
                          desc
                          price
                          quant
                          kindOf
                          pic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    forums {
                      data {
                        id
                        attributes {
                          messages(pagination: { limit: 50 }) {
                            data {
                              id
                              attributes {
                                content
                                createdAt
                                users_permissions_user {
                                  data {
                                    id
                                    attributes {
                                      username nameLatin nameArabic nameCyrillic nameHebrew
                                      profilePic {
                                        data {
                                          attributes {
                                            url
                                            formats
                                          }
                                        }
                                      }
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                    halukas(filters: { ushar: { eq: true } }) {
                      data {
                        id
                        attributes {
                          senderconf
                          confirmed
                          amount
                          isSiteShare
                          forum { data { id } }
                          usersend {
                            data {
                              id
                              attributes {
                                username nameLatin nameArabic nameCyrillic nameHebrew
                                profilePic { data { attributes { url formats } } }
                              }
                            }
                          }
                          userrecive {
                            data {
                              id
                              attributes {
                                username nameLatin nameArabic nameCyrillic nameHebrew
                                profilePic { data { attributes { url formats } } }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}`,

  '87levSliceFiapp': `query LevSliceFiapp($idL: ID!, $pids: [ID]) {
  usersPermissionsUser(id: $idL) {
    data {
      id
      attributes {
        projects_1s(filters: { id: { in: $pids } }) {
          data {
            id
            attributes {
              projectName
              restime
              user_1s {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    haskamaz
                    haskamac
                    email
                    noMail
                    haskama
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              profilePic {
                data {
                  attributes {
                    url
                    formats
                  }
                }
              }
              finiapruvals(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    timegrama {
                      data {
                        id
                        attributes {
                          date
                        }
                      }
                    }
                    missname
                    noofhours
                    # the value these hours are filed at - stamped when they were
                    # worked, so it can differ from the mission's value today
                    perhour
                    why
                    what {
                      data {
                        id
                        attributes {
                          url
                          name
                          mime
                          formats
                        }
                      }
                    }
                    # A timer save carries its evidence on the timer itself:
                    # \`saveFiles\` is copied onto \`what\` above so the card can
                    # show it without a second hop, but \`saveLinks\` has no
                    # column on Finiapruval - the approval reads it through the
                    # timer it was opened from.
                    timer {
                      data {
                        id
                        attributes {
                          saveLinks
                          saveText
                          # every sitting behind the hours, so a voter sees when they were worked
                          timers { start stop }
                          rate
                        }
                      }
                    }
                    mesimabetahalich {
                      data {
                        id
                        attributes {
                          perhour
                          hearotMeyuchadot
                          descrip
                          mission {
                            data {
                              id
                            }
                          }
                        }
                      }
                    }
                    vots {
                      what
                      why
                      id
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                    project {
                      data {
                        id
                      }
                    }
                    users_permissions_user {
                      data {
                        id
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}`,

  '87levSliceDecisions': `query LevSliceDecisions($idL: ID!, $pids: [ID]) {
  usersPermissionsUser(id: $idL) {
    data {
      id
      attributes {
        projects_1s(filters: { id: { in: $pids } }) {
          data {
            id
            attributes {
              projectName
              restime
              user_1s {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    haskamaz
                    haskamac
                    email
                    noMail
                    haskama
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              profilePic {
                data {
                  attributes {
                    url
                    formats
                  }
                }
              }
              decisions(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    kind
                    decisionName
                    createdAt
                    timegrama {
                      data {
                        id
                        attributes {
                          date
                        }
                      }
                    }
                    newpic {
                      data {
                        id
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                    vots {
                      what
                      why
                      id
                      order
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
${ARCH_DECISION_FIELDS}
${STIPEND_DECISION_FIELDS}
${PROMO_DECISION_FIELDS}
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}`,

  '87levSlicePends': `query LevSlicePends($idL: ID!, $pids: [ID]) {
  usersPermissionsUser(id: $idL) {
    data {
      id
      attributes {
        projects_1s(filters: { id: { in: $pids } }) {
          data {
            id
            attributes {
              projectName
              restime
              user_1s {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    haskamaz
                    haskamac
                    email
                    noMail
                    haskama
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              profilePic {
                data {
                  attributes {
                    url
                    formats
                  }
                }
              }
              pendms(filters: { archived: { eq: false }, matanot_recipe_missions: { id: { null: true } } }) {
                data {
                  id
                  attributes {
                    name
                    createdAt
                    iskvua
                    howMeny
                    isshift
                    hearotMeyuchadot
                    descrip
                    noofhours
                    perhour
                    baseRate
                    sqadualed
                    privatlinks
                    publicklinks
                    dates
                    location {
                      location_mode
                      lat
                      lng
                      radius
                      location_hint
                    }
                    rishon {
                      data {
                        id
                      }
                    }
                    acts {
                      data {
                        id
                        attributes {
                          shem
                          link
                          des
                          dateF
                          dateS
                        }
                      }
                    }
                    negopendmissions(sort: "ordern:desc") {
                      data {
                        id
                        attributes {
                          name
                          hearotMeyuchadot
                          descrip
                          createdAt
                          ordern
                          proposedBy
                          noofhours
                          perhour
                          baseRate
                          isOriginal
                          date
                          dates
                          isMonth
                          howMany
                          location {
                            location_mode
                            lat
                            lng
                            radius
                            location_hint
                          }
                          users_permissions_user {
                            data {
                              id
                              attributes {
                                username nameLatin nameArabic nameCyrillic nameHebrew
                              }
                            }
                          }
                          skills {
                            data {
                              id
                              attributes {
                                skillName
                                localizations {
                                  data {
                                    attributes {
                                      skillName
                                    }
                                  }
                                }
                              }
                            }
                          }
                          tafkidims {
                            data {
                              id
                              attributes {
                                roleDescription
                                localizations {
                                  data {
                                    attributes {
                                      roleDescription
                                    }
                                  }
                                }
                              }
                            }
                          }
                          work_ways {
                            data {
                              id
                              attributes {
                                workWayName
                                localizations {
                                  data {
                                    attributes {
                                      workWayName
                                    }
                                  }
                                }
                              }
                            }
                          }
                          acts {
                            data {
                              id
                              attributes {
                                shem
                                link
                                des
                                dateF
                                dateS
                              }
                            }
                          }
                        }
                      }
                    }
                    skills {
                      data {
                        id
                        attributes {
                          skillName
                          localizations {
                            data {
                              attributes {
                                skillName
                              }
                            }
                          }
                        }
                      }
                    }
                    tafkidims {
                      data {
                        id
                        attributes {
                          roleDescription
                          localizations {
                            data {
                              attributes {
                                roleDescription
                              }
                            }
                          }
                        }
                      }
                    }
                    work_ways {
                      data {
                        id
                        attributes {
                          workWayName
                          localizations {
                            data {
                              attributes {
                                workWayName
                              }
                            }
                          }
                        }
                      }
                    }
                    mission {
                      data {
                        id
                      }
                    }
                    vallues {
                      data {
                        id
                      }
                    }
                    timegrama {
                      data {
                        id
                        attributes {
                          date
                        }
                      }
                    }
                    diun {
                      what
                      why
                      id
                      zman
                      order
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                    users {
                      what
                      order
                      why
                      zman
                      id
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}`,

  '87levSliceWegets': `query LevSliceWegets($idL: ID!, $pids: [ID]) {
  usersPermissionsUser(id: $idL) {
    data {
      id
      attributes {
        projects_1s(filters: { id: { in: $pids } }) {
          data {
            id
            attributes {
              projectName
              restime
              user_1s {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    haskamaz
                    haskamac
                    email
                    noMail
                    haskama
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              profilePic {
                data {
                  attributes {
                    url
                    formats
                  }
                }
              }
              maaps(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    createdAt
                    name
                    quantityDelivered
                    cycleIndex
                    cycleStart
                    cycleEnd
                    unit
                    mashabetahalich {
                      data {
                        id
                        attributes {
                          name
                          pricePerUnit
                          kindOf
                          start
                          end
                          status_mashab
                          users_permissions_user { data { id } }
                        }
                      }
                    }
                    timegrama { data { id attributes { date done } } }
                    sp {
                      data {
                        id
                        attributes {
                          name
                          myp
                          unit
                          kindOf price sdate fdate
                          pics { data { id attributes { url formats } } }
                          users_permissions_user {
                            data {
                              id
                              attributes {
                                username nameLatin nameArabic nameCyrillic nameHebrew
                                profilePic {
                                  data {
                                    attributes {
                                      url
                                      formats
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                    pmash { data { id attributes { name kindOf hm easy price spnot sqadualed sqadualedf askm { data { attributes { nego_mashes { data { attributes { ordern kindOf hm easy price sqadualed sqadualedf } } } } } } } } }
                    open_mashaabim {
                      data {
                        id
                        attributes {
                          name
                          sqadualed
                          sqadualedf
                          kindOf
                          spnot
                          easy
                          price
                          hm
                        }
                      }
                    }
                    vots {
                      what
                      why
                      id
                      order
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}`,

  '87levSliceAskedResources': `query LevSliceAskedResources($idL: ID!, $pids: [ID]) {
  usersPermissionsUser(id: $idL) {
    data {
      id
      attributes {
        projects_1s(filters: { id: { in: $pids } }) {
          data {
            id
            attributes {
              projectName
              restime
              user_1s {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    haskamaz
                    haskamac
                    email
                    noMail
                    haskama
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              profilePic {
                data {
                  attributes {
                    url
                    formats
                  }
                }
              }
              askms(filters: { archived: { eq: false } }) {
                data {
                  id
                  attributes {
                    isSelfProposal
                    pendingMainVote
                    vots {
                      what
                      zman
                      why
                      id
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                    timegrama {
                      data {
                        id
                        attributes {
                          date
                          done
                        }
                      }
                    }
                    nego_mashes(sort: "ordern:desc") {
                      data {
                        id
                        attributes {
                          ordern
                          proposedBy
                          status
                          name
                          descrip
                          spnot
                          easy
                          hm
                          price
                          kindOf
                          sqadualed
                          sqadualedf
                          linkto
                          createdAt
                          location { location_mode lat lng radius location_hint }
                          users_permissions_user { data { id } }
                        }
                      }
                    }
                    createdAt
                    chat {
                      why
                      ide
                      what
                      zman
                      id
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                    users_permissions_user {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          profilePic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    open_mashaabim {
                      data {
                        id
                        attributes {
                          location { location_mode lat lng radius location_hint }
                          source
                          price
                          descrip
                          spnot
                          kindOf
                          sqadualedf
                          sqadualed
                          linkto
                          createdAt
                          hm
                          name
                          easy
                          recurring
                          cycleSize
                          backfill
                          mashaabim { data { id } }
                        }
                      }
                    }
                    pmash {
                      data {
                        id
                        attributes {
                          name
                          descrip
                          spnot
                          price
                          easy
                          hm
                          kindOf
                          sqadualed
                          sqadualedf
                          recurring
                          cycleSize
                          backfill
                        }
                      }
                    }
                    sp {
                      data {
                        id
                        attributes {
                          name
                          descrip
                          price
                          myp
                          unit
                          kindOf
                          sdate
                          fdate
                          spnot
                          pics { data { id attributes { url formats } } }
                          users_permissions_user {
                            data {
                              id
                              attributes {
                                username nameLatin nameArabic nameCyrillic nameHebrew
                                profilePic {
                                  data {
                                    attributes {
                                      url
                                      formats
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}`,

  '87levSliceHalukas': `query LevSliceHalukas($idL: ID!, $pids: [ID]) {
  usersPermissionsUser(id: $idL) {
    data {
      id
      attributes {
        projects_1s(filters: { id: { in: $pids } }) {
          data {
            id
            attributes {
              projectName
              restime
              user_1s {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    haskamaz
                    haskamac
                    email
                    noMail
                    haskama
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              profilePic {
                data {
                  attributes {
                    url
                    formats
                  }
                }
              }
              tosplits(filters: { finished: { eq: false }, planState: { null: true } }) {
                data {
                  id
                  attributes {
                    name closesAt
                    halukas {
                      data {
                        id
                        attributes {
                          amount
                          confirmed
                          usersend { data { id } }
                          userrecive { data { id } }
                          recive_project { data { id attributes { projectName } } }
                        }
                      }
                    }
                    vots {
                      what
                      why
                      id
                      users_permissions_user {
                        data {
                          id
                        }
                      }
                    }
                    hervachti {
                      amount
                      noten
                      mekabel
                      users_permissions_user {
                        data {
                          id
                          attributes {
                            hervachti
                          }
                        }
                      }
                    }
                    siteShareHalukas {
                      data {
                        id
                        attributes {
                          amount
                          confirmed
                          senderconf
                          proposedAmount
                          adjustDirection
                          adjustReason
                          usersend { data { id } }
                          userrecive { data { id } }
                          recive_project {
                            data {
                              id
                              attributes {
                                projectName
                                profilePic { data { attributes { url } } }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}`,

  '87levSliceMtaha': `query LevSliceMtaha($idL: ID!, $pids: [ID]) {
  usersPermissionsUser(id: $idL) {
    data {
      id
      attributes {
        username nameLatin nameArabic nameCyrillic nameHebrew
        profilePic {
          data {
            attributes {
              url
              formats
            }
          }
        }
        projects_1s(filters: { id: { in: $pids } }) {
          data {
            id
            attributes {
              projectName
              restime
              user_1s {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    haskamaz
                    haskamac
                    email
                    noMail
                    haskama
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              profilePic {
                data {
                  attributes {
                    url
                    formats
                  }
                }
              }
            }
          }
        }
        mesimabetahaliches(
          filters: { and: [ { forappruval: { eq: false }, finnished: { eq: false }, project: { id: { in: $pids } } }, ${NOT_ARCHIVED} ] }
        ) {
          data {
            id
            attributes {
              status
              stname
              timer
              hearotMeyuchadot
              name
              descrip
              hoursassinged
              perhour
              privatlinks
              publicklinks
              iskvua
              howmanyhoursalready
              admaticedai
              dates
              forums{ 
              data { id 
              }
              }
              mission {
                data {
                  id
                }
              }
              project {
                data {
                  id
                  attributes {
                    projectName
                  }
                }
              }
              acts {
                data {
                  id
                  attributes {
                    shem
                    myIshur
                    link
                    vali{data{id attributes{ username nameLatin nameArabic nameCyrillic nameHebrew profilePic {data{attributes{ url }}}}}}
                    hashivut
                    valiIshur
                    des
                    dateF
                    dateS
                    status
                    naasa
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}`,

  '87levSlicePurchases': `query LevSlicePurchases($idL: ID!, $pids: [ID]) {
  usersPermissionsUser(id: $idL) {
    data {
      id
      attributes {
        username nameLatin nameArabic nameCyrillic nameHebrew
        profilePic {
          data {
            attributes {
              url
              formats
            }
          }
        }
        sheiruts(filters: { and: [ { project: { id: { in: $pids } } }, ${SALE_IN_MOTION} ] }) {
          data {
            id
            attributes {
              project {
                data {
                  id
                  attributes {
                    projectName
                    user_1s {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          profilePic {
                            data {
                              attributes {
                                url
                                formats
                              }
                            }
                          }
                        }
                      }
                    }
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              name
              descrip
              equaliSplited
              oneTime
              archived
              isApruved
              price
              quant
              startDate
              finnishDate
              total
              iGotIt
              iTransferMoney
              iGotMoney { iGotMoney users_permissions_user { data { id } } }
              moneyTransfered
              productExepted
              weFinnish {
                data {
                  id
                  attributes {
                    what
                    order
                    why
                    users_permissions_user {
                      data {
                        id
                      }
                    }
                  }
                }
              }
              iCanGetMonay {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              iTransferedTo {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              users_permissions_users {
                data {
                  id
                  attributes {
                    username nameLatin nameArabic nameCyrillic nameHebrew
                    profilePic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              matanot {
                data {
                  id
                  attributes {
                    name
                    desc
                    price
                    quant
                    kindOf
                    pic {
                      data {
                        attributes {
                          url
                          formats
                        }
                      }
                    }
                  }
                }
              }
              forums {
                data {
                  id
                  attributes {
                    messages(pagination: { limit: 50 }) {
                      data {
                        id
                        attributes {
                          content
                          createdAt
                          users_permissions_user {
                            data {
                              id
                              attributes {
                                username nameLatin nameArabic nameCyrillic nameHebrew
                                profilePic {
                                  data {
                                    attributes {
                                      url
                                      formats
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
              halukas(filters: { ushar: { eq: true } }) {
                data {
                  id
                  attributes {
                    senderconf
                    confirmed
                    amount
                    forum { data { id } }
                    usersend { data { id } }
                    userrecive {
                      data {
                        id
                        attributes {
                          username nameLatin nameArabic nameCyrillic nameHebrew
                          profilePic { data { attributes { url formats } } }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}`,

  // ── Concierge live enrichment (PLAN_CONCIERGE §6/§7) ──────────────────────
  // Search the mission library by a skill/term — used to surface existing
  // missions that already answer a freshly-typed wish.
  '200findMissionsBySkill': `query FindMissionsBySkill($q: String) {
    missions(
      filters: { or: [ { missionName: { containsi: $q } }, { descrip: { containsi: $q } }, { skills: { skillName: { containsi: $q } } } ] }
      pagination: { limit: 6 }
    ) {
      data {
        id
        attributes {
          missionName
          descrip
          skills { data { id attributes { skillName } } }
        }
      }
    }
  }`,

  // Find real platform members who hold a given skill — the heart of
  // "check if there are people with these skills and suggest them".
  '201findUsersBySkill': `query FindUsersBySkill($q: String, $limit: Int = 8) {
    usersPermissionsUsers(
      filters: { skills: { skillName: { containsi: $q } } }
      pagination: { limit: $limit }
    ) {
      data {
        id
        attributes {
          username nameLatin nameArabic nameCyrillic nameHebrew
          profilePic { data { attributes { url formats } } }
          skills { data { id attributes { skillName } } }
          projects_1s { data { id attributes { projectName } } }
          location { lat lng radius location_mode }
        }
      }
    }
  }`,

  // Find *available* resource instances (Sp = who holds a resource; mashaabim is
  // the template). panui=true means free. Used to suggest real resources +
  // their owners for a wish's extracted resources.
  '202findAvailableSp': `query FindAvailableSp($q: String, $limit: Int = 6) {
    sps(
      filters: {
        archived: { eq: false }
        panui: { eq: true }
        or: [
          { name: { containsi: $q } }
          { descrip: { containsi: $q } }
          { mashaabim: { name: { containsi: $q } } }
        ]
      }
      pagination: { limit: $limit }
    ) {
      data {
        id
        attributes {
          name
          descrip
          price
          panui
          kindOf
          location { lat lng radius location_mode }
          mashaabim { data { id attributes { name } } }
          users_permissions_user { data { id attributes { currency username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } location { lat lng radius location_mode } } } }
          project { data { id attributes { projectName currencyCode location { lat lng radius location_mode } } } }
        }
      }
    }
  }`,

  // Find existing *products* (matanot) a weave (project) already offers, by name.
  // A wish's need may be fulfilled by a ready product — picking one routes into
  // the built-in service-request flow (createSheirutpend). Active, non-archived only.
  // The concierge's product lookup (enrichWish). A product its seller hid from
  // the directory (282) is hidden here too — a members-only or one-customer
  // offer is not something to suggest to a stranger's wish. Same NULL guard.
  '203findMatanotByText': `query FindMatanotByText($q: String, $limit: Int = 6) {
    matanots(
      filters: { and: [ { archived: { eq: false }
        status_of_voting: { eq: "active" }
        or: [{ hideFromDiscovery: { eq: false } }, { hideFromDiscovery: { null: true } }] },
        { or: [{ name: { containsi: $q } }, { discoveryKeywords: { containsi: $q } }] },
        ${NOT_ARCHIVED} ] }
      pagination: { limit: $limit }
    ) {
      data {
        id
        attributes {
          name
          desc
          price
          estimatedPrice
          owner_user { data { attributes { currency } } }
          pricingMode
          lat lng radius
          location { lat lng radius location_mode }
          currency { data { id attributes { name simbol } } }
          projectcreates {
            data { id attributes { projectName currencyCode profilePic { data { attributes { url } } } location { lat lng radius location_mode } } }
          }
        }
      }
    }
  }`,

  '204getAllMashaabims': `query GetAllMashaabims {
    mashaabims(pagination: { limit: 500 }) {
      data { id attributes { name } }
    }
  }`,

  '205getMashaabimsByIds': `query GetMashaabimsByIds($ids: [ID]) {
    mashaabims(filters: { id: { in: $ids } }) {
      data { id attributes { name descrip kindOf price linkto } }
    }
  }`,

  '206getSpForEdit': `query GetSpForEdit($spId: ID!) {
    sp(id: $spId) {
      data { id attributes {
        name descrip kindOf unit spnot price myp linkto
        users_permissions_user { data { id } }
        sdate fdate
      } }
    }
    me { id }
  }`,

  // ── Discovery map (PLAN_DISCOVERY_MAP §5) ────────────────────────────────
  // Public queries feeding /demand. 220–222 run against the live schema;
  // 223mapMaagadim targets the maagad collections (SPEC_SHARED_PURCHASE_MAP in
  // 1.0b) and is called behind a guard until they exist in production.

  '220mapJoinableRatsons': `query MapJoinableRatsons {
    ratsons(
      filters: {
        and: [
          { status_ratson: { in: ["open", "matching"] } }
          { access_mode: { ne: "personal" } }
          { or: [{ allowJoin: { eq: true } }, { joinKind: { notIn: ["solo"] } }] }
        ]
      }
      pagination: { limit: 250 }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        name status_ratson access_mode isOnline lat lng radius location_hint
        allowJoin joinKind minJoiners maxJoiners joinDeadline frequency
        categories { data { id attributes { name } } }
        ratson_shares { data { id } }
      } }
    }
  }`,

  '221mapOpenMissions': `query MapOpenMissions {
    openMissions(
      filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }
      pagination: { limit: 250 }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        name descrip noofhours perhour isglobal dates source
        location { lat lng radius location_hint location_mode }
        project { data { id attributes { projectName location { lat lng radius location_hint location_mode } } } }
        skills { data { id attributes { skillName } } }
        ratson { data { id attributes { lat lng radius isOnline } } }
      } }
    }
  }`,

  '222mapOpenMashaabims': `query MapOpenMashaabims {
    openMashaabims(
      filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }
      pagination: { limit: 250 }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        name descrip kindOf source
        location { lat lng radius location_hint location_mode }
        project { data { id attributes { projectName location { lat lng radius location_hint location_mode } } } }
        ratson { data { id attributes { lat lng radius isOnline } } }
      } }
    }
  }`,

  '223mapMaagadim': `query MapMaagadim {
    maagads(
      filters: { status_maagad: { in: ["forming", "visible", "offered"] } }
      pagination: { limit: 250 }
    ) {
      data { id attributes {
        name canonical_desc scope lat lng radius frequency status_maagad viability_hint
        categories { data { id } }
        members(filters: { status_member: { in: ["interested", "signed", "active"] } }, pagination: { limit: 500 }) { data { id } }
        offers(filters: { status_offer: { eq: "open" } }) {
          data { id attributes { title unit_price min_participants max_participants signed_count sign_deadline status_offer } }
        }
      } }
    }
  }`,

  // ── Maagad actions (PLAN_SHARED_PURCHASE Track B/C, PLAN_DISCOVERY_MAP M2) ─

  '224crMaagad': `mutation CrMaagad(
    $name: String, $canonical_desc: String, $scope: ENUM_MAAGAD_SCOPE,
    $lat: Float, $lng: Float, $radius: Long, $frequency: String,
    $status_maagad: ENUM_MAAGAD_STATUS_MAAGAD, $origin: ENUM_MAAGAD_ORIGIN,
    $viability_hint: Int, $ratsons: [ID], $categories: [ID], $publishedAt: DateTime
  ) {
    createMaagad(data: {
      name: $name, canonical_desc: $canonical_desc, scope: $scope,
      lat: $lat, lng: $lng, radius: $radius, frequency: $frequency,
      status_maagad: $status_maagad, origin: $origin,
      viability_hint: $viability_hint, ratsons: $ratsons, categories: $categories,
      publishedAt: $publishedAt
    }) {
      data { id attributes { name status_maagad origin scope } }
    }
  }`,

  '225crMaagadMember': `mutation CrMaagadMember(
    $maagad: ID!, $user: ID!, $ratson: ID,
    $status_member: ENUM_MAAGADMEMBER_STATUS_MEMBER,
    $visibility: ENUM_MAAGADMEMBER_VISIBILITY,
    $joinedAt: DateTime, $publishedAt: DateTime
  ) {
    createMaagadMember(data: {
      maagad: $maagad, user: $user, ratson: $ratson,
      status_member: $status_member, visibility: $visibility,
      joinedAt: $joinedAt, publishedAt: $publishedAt
    }) {
      data { id attributes { status_member visibility } }
    }
  }`,

  '226updateMaagadMember': `mutation UpdateMaagadMember(
    $id: ID!, $status_member: ENUM_MAAGADMEMBER_STATUS_MEMBER,
    $signed_offer: ID, $options: JSON,
    $visibility: ENUM_MAAGADMEMBER_VISIBILITY,
    $sheirutpend: ID,
    $signedAt: DateTime, $leftAt: DateTime
  ) {
    updateMaagadMember(id: $id, data: {
      status_member: $status_member, signed_offer: $signed_offer,
      options: $options, visibility: $visibility, sheirutpend: $sheirutpend,
      signedAt: $signedAt, leftAt: $leftAt
    }) {
      data { id attributes { status_member } }
    }
  }`,

  // Atomic-activation deal (PLAN_SHARED_PURCHASE §7.2): a per-member Sheirutpend
  // on the supplier's rikma, tagged with the maagad_offer. conditional=false =
  // live deal (created only at activation, so no orphan pends on unsign/expire).
  // Sheirutpend has no draft&publish, so there is no publishedAt to set.
  '235crMaagadSheirutpend': `mutation CrMaagadSheirutpend(
    $project: ID!, $userId: ID!, $maagadOffer: ID!,
    $price: Float, $quant: Float, $total: Float
  ) {
    createSheirutpend(data: {
      project: $project,
      users_permissions_user: $userId,
      maagad_offer: $maagadOffer,
      conditional: false,
      appruved: false,
      price: $price, quant: $quant, total: $total
    }) {
      data { id attributes { price total conditional } }
    }
  }`,

  '227crMaagadOffer': `mutation CrMaagadOffer(
    $maagad: ID!, $proposer_user: ID, $proposer_project: ID,
    $title: String, $description: String,
    $unit_price: Float, $currency: ID, $price_tiers: JSON,
    $min_participants: Int, $max_participants: Int,
    $sign_deadline: DateTime, $options: JSON,
    $recurrence: ENUM_MAAGADOFFER_RECURRENCE, $cycle_terms: JSON,
    $cancellation_terms: String, $publishedAt: DateTime
  ) {
    createMaagadOffer(data: {
      maagad: $maagad, proposer_user: $proposer_user, proposer_project: $proposer_project,
      title: $title, description: $description,
      unit_price: $unit_price, currency: $currency, price_tiers: $price_tiers,
      min_participants: $min_participants, max_participants: $max_participants,
      sign_deadline: $sign_deadline, options: $options,
      recurrence: $recurrence, cycle_terms: $cycle_terms,
      cancellation_terms: $cancellation_terms, status_offer: open,
      signed_count: 0, publishedAt: $publishedAt
    }) {
      data { id attributes { title status_offer min_participants sign_deadline } }
    }
  }`,

  '228updateMaagadOffer': `mutation UpdateMaagadOffer(
    $id: ID!, $signed_count: Int, $status_offer: ENUM_MAAGADOFFER_STATUS_OFFER
  ) {
    updateMaagadOffer(id: $id, data: {
      signed_count: $signed_count, status_offer: $status_offer
    }) {
      data { id attributes { signed_count status_offer } }
    }
  }`,

  '229queryMaagadFull': `query QueryMaagadFull($id: ID!) {
    maagad(id: $id) {
      data { id attributes {
        name canonical_desc scope lat lng radius frequency
        status_maagad origin viability_hint createdAt
        categories { data { id attributes { name } } }
        vallues { data { id attributes { valueName } } }
        members { data { id attributes {
          status_member visibility joinedAt
          signed_offer { data { id } }
          user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
        } } }
        offers { data { id attributes {
          title description unit_price price_tiers
          min_participants max_participants sign_deadline options
          recurrence cycle_terms cancellation_terms status_offer signed_count
          price_current price_envelope price_lock_at
          matanot { data { id attributes { name } } }
          currency { data { id attributes { name } } }
          proposer_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          proposer_project { data { id attributes { projectName currencyCode profilePic { data { attributes { url } } } } } }
        } } }
      } }
    }
  }`,

  // PLAN_POOL_PRODUCT §4 — a departure's product, as the server prices it: the
  // recipe lines with their group shape, and the rikmas (with members) that may
  // offer it. Service token; the action checks the caller is one of those members.
  '443matanotForPoolOffer': `query MatanotForPoolOffer($id: ID!) {
    matanot(id: $id) {
      data { id attributes {
        name pricingMode marginPct status_of_voting archived lifecycle
        projectcreates { data { id attributes { projectName currencyCode user_1s { data { id } } } } }
        matanot_recipe_missions(pagination: { limit: 100 }) { data { id attributes {
          hoursPerUnit unitsPerProduct ratePerHour costShape stepCapacity
          pendm { data { attributes { name } } }
          mesimabetahalich { data { attributes { name } } }
        } } }
        matanot_recipe_resources(pagination: { limit: 100 }) { data { id attributes {
          quantityPerUnit pricePerUnit costShape stepCapacity priceMode
          pmash { data { attributes { name } } }
          mashabetahalich { data { attributes { name } } }
        } } }
      } }
    }
  }`,

  // The complex products of every rikma the user is in — what the offer form
  // can turn into a departure. $uid, not $idL: /api/send rebinds $idL even on
  // the service token.
  '444myPoolableProducts': `query MyPoolableProducts($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data { id attributes {
        projects_1s { data { id attributes {
          projectName currencyCode
          matanotofs(filters: { pricingMode: { eq: "estimated" } }) { data { id attributes {
            name marginPct status_of_voting archived lifecycle
            matanot_recipe_missions(pagination: { limit: 100 }) { data { id attributes {
              hoursPerUnit unitsPerProduct ratePerHour costShape stepCapacity
              pendm { data { attributes { name } } }
              mesimabetahalich { data { attributes { name } } }
            } } }
            matanot_recipe_resources(pagination: { limit: 100 }) { data { id attributes {
              quantityPerUnit pricePerUnit costShape stepCapacity priceMode
              pmash { data { attributes { name } } }
              mashabetahalich { data { attributes { name } } }
            } } }
          } } }
        } } }
      } }
    }
  }`,

  // The derived price of a departure. Never on 227/228: those are open to the
  // proposer through /api/send, and a price written there would skip the
  // participants' consent window (§1ב). Written only by the maagad actions.
  '445setMaagadOfferPricing': `mutation SetMaagadOfferPricing(
    $id: ID!, $matanot: ID, $unit_price: Float, $price_tiers: JSON,
    $price_current: Float, $price_envelope: Float, $price_lock_at: DateTime,
    $price_announced: Float, $price_notice_until: DateTime
  ) {
    updateMaagadOffer(id: $id, data: {
      matanot: $matanot, unit_price: $unit_price, price_tiers: $price_tiers,
      price_current: $price_current, price_envelope: $price_envelope,
      price_lock_at: $price_lock_at,
      price_announced: $price_announced, price_notice_until: $price_notice_until
    }) {
      data { id attributes { price_current price_envelope } }
    }
  }`,

  // The ceiling a participant saw when she joined — her personal consent
  // boundary (§4) — and, while she is asked for a yes above it, until when.
  // Service-only for the same reason as 445.
  '446setMaagadMemberEnvelope': `mutation SetMaagadMemberEnvelope(
    $id: ID!, $envelope_at_sign: Float, $price_window_until: DateTime
  ) {
    updateMaagadMember(id: $id, data: {
      envelope_at_sign: $envelope_at_sign, price_window_until: $price_window_until
    }) {
      data { id attributes { envelope_at_sign price_window_until } }
    }
  }`,

  // PLAN_POOL_PRODUCT §4.2 — the departures whose price can still move: an
  // offer of a product, still gathering or activated. The lock is checked in
  // code (a null price_lock_at falls back to sign_deadline).
  '447listLiveDepartures': `query ListLiveDepartures {
    maagadOffers(
      filters: {
        matanot: { id: { notNull: true } },
        status_offer: { in: ["open", "quorum_reached", "activated"] }
      },
      pagination: { limit: 200 }
    ) {
      data { id attributes { ${DEPARTURE_FIELDS} } }
    }
  }`,

  '448queryDeparture': `query QueryDeparture($id: ID!) {
    maagadOffer(id: $id) {
      data { id attributes { ${DEPARTURE_FIELDS} } }
    }
  }`,

  // An activated departure's deals follow its price until the lock (§4.1), and
  // the deal of someone who left before the lock is archived — nothing is
  // closed yet (§1ב). Written only by the price settlement and the maagad actions.
  '449repriceDeparturePend': `mutation RepriceDeparturePend($id: ID!, $price: Float, $total: Float) {
    updateSheirutpend(id: $id, data: { price: $price, total: $total }) {
      data { id attributes { price total } }
    }
  }`,

  '450archiveDeparturePend': `mutation ArchiveDeparturePend($id: ID!) {
    updateSheirutpend(id: $id, data: { archived: true }) {
      data { id attributes { archived } }
    }
  }`,

  '230updateMaagad': `mutation UpdateMaagad(
    $id: ID!, $status_maagad: ENUM_MAAGAD_STATUS_MAAGAD,
    $lat: Float, $lng: Float, $radius: Long, $viability_hint: Int
  ) {
    updateMaagad(id: $id, data: {
      status_maagad: $status_maagad, lat: $lat, lng: $lng,
      radius: $radius, viability_hint: $viability_hint
    }) {
      data { id attributes { status_maagad } }
    }
  }`,

  '232listExpiredOpenOffers': `query ListExpiredOpenOffers($now: DateTime!) {
    maagadOffers(
      filters: { status_offer: { eq: "open" }, sign_deadline: { lt: $now } }
      pagination: { limit: 100 }
    ) {
      data { id attributes {
        title sign_deadline signed_count min_participants
        maagad { data { id attributes { status_maagad } } }
        proposer_user { data { id } }
        signed_members { data { id attributes { user { data { id } } } } }
      } }
    }
  }`,

  '231queryMyMaagadMember': `query QueryMyMaagadMember($maagadId: ID!, $userId: ID!) {
    maagadMembers(
      filters: { maagad: { id: { eq: $maagadId } }, user: { id: { eq: $userId } } }
      sort: ["id:asc"]
      pagination: { limit: 1 }
    ) {
      data { id attributes {
        status_member visibility options signed_offer { data { id } }
        sheirutpend { data { id attributes { archived } } }
      } }
    }
  }`,

  // Open, un-pooled wishes eligible for auto-aggregation (clusterRatsons).
  // Uses ratson.maagad / aggregation_opt_out — only available once the 1.0b
  // schema deploys, so the caller guards this query.
  '233listOpenRatsonsForClustering': `query ListOpenRatsonsForClustering {
    ratsons(
      filters: {
        and: [
          { status_ratson: { in: ["open", "matching"] } }
          { aggregation_opt_out: { ne: true } }
          { maagad: { id: { null: true } } }
        ]
      }
      pagination: { limit: 200 }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        name isOnline lat lng radius frequency language
        categories { data { id } }
        users_permissions_users { data { id } }
      } }
    }
  }`,

  // The pools a wish sits in, or was invited to by clusterRatsons ('suggested').
  // Read through maagad-member.ratson so a joined pool counts too (joinMaagad
  // links the member, not Ratson.maagad), and only the owner's own rows — the
  // member's ratson is not checked on write. Server-only: /concierge/[id] loader.
  '440wishMaagadMembership': `query WishMaagadMembership($ratson: ID!, $uid: ID!) {
    maagadMembers(
      filters: {
        ratson: { id: { eq: $ratson } }
        user: { id: { eq: $uid } }
        status_member: { in: ["suggested", "interested", "signed", "active"] }
      }
      pagination: { limit: 5 }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        status_member
        maagad { data { id attributes {
          name status_maagad
          members(filters: { status_member: { in: ["interested", "signed", "active"] } }, pagination: { limit: 500 }) { data { id } }
        } } }
      } }
    }
  }`,

  // Project service-area context for /moach/[projectId]/demand (supplier lens).
  '234getProjectLocation': `query GetProjectLocation($pid: ID!) {
    project(id: $pid) {
      data { id attributes {
        projectName
        location { lat lng radius location_hint location_mode }
        vallues { data { id attributes { valueName } } }
      } }
    }
  }`,

  // ── User offerings (PLAN_USER_OFFERINGS) ─────────────────────────────────
  // Personal supply: an Sp can be published as a direct product for customers,
  // hosted on the user's auto-created "home rikma" (a regular one-member
  // project — user.personal_project is just the idempotency pointer).
  // These qids target schema fields that ship with the 1.0b `shabab` branch
  // (sp.offerScope, sp.matanot, matanot.owner_user/origin, user.personal_project).

  '250getUserPersonalProject': `query GetUserPersonalProject($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data { id attributes {
        username nameLatin nameArabic nameCyrillic nameHebrew
        personal_project { data { id attributes { projectName } } }
      } }
    }
  }`,

  '251setUserPersonalProject': `mutation SetUserPersonalProject($uid: ID!, $pid: ID!) {
    updateUsersPermissionsUser(id: $uid, data: { personal_project: $pid }) {
      data { id }
    }
  }`,

  '252getSpForPublish': `query GetSpForPublish($spId: ID!) {
    sp(id: $spId) {
      data { id attributes {
        name descrip price kindOf unit archived offerScope
        users_permissions_user { data { id } }
        matanot { data { id attributes { archived } } }
        pics { data { id } }
        location { lat lng radius location_hint location_mode }
      } }
    }
  }`,

  '253createPersonalMatanotFromSp': `mutation CreatePersonalMatanotFromSp(
    $projectcreates: ID!,
    $ownerUser: ID!,
    $name: String!,
    $desc: String,
    $price: Float,
    $quant: Float,
    $kindOf: ENUM_MATANOT_KINDOF,
    $pic: ID,
    $pics: [ID],
    $location: ComponentNewLocationInput,
    $publishedAt: DateTime
  ) {
    createMatanot(data: {
      projectcreates: [$projectcreates],
      owner_user: $ownerUser,
      origin: personal,
      name: $name,
      desc: $desc,
      price: $price,
      quant: $quant,
      kindOf: $kindOf,
      fixPrice: true,
      pricingMode: fixed,
      status_of_voting: active,
      appruved: true,
      pic: $pic,
      pics: $pics,
      location: $location,
      publishedAt: $publishedAt
    }) {
      data { id attributes { name price origin } }
    }
  }`,

  '254updateSpOfferState': `mutation UpdateSpOfferState(
    $spId: ID!,
    $offerScope: ENUM_SP_OFFERSCOPE,
    $matanot: ID
  ) {
    updateSp(id: $spId, data: { offerScope: $offerScope, matanot: $matanot }) {
      data { id attributes { offerScope matanot { data { id } } } }
    }
  }`,

  '255setMatanotArchived': `mutation SetMatanotArchived($id: ID!, $archived: Boolean!) {
    updateMatanot(id: $id, data: { archived: $archived }) {
      data { id attributes { archived } }
    }
  }`,

  // Mission offers (PLAN_USER_OFFERINGS §2.3 / M2): a user's priced offer to
  // perform a mission template — authored with the standard mission form.

  '258listMyMissionOffers': `query ListMyMissionOffers($uid: ID!) {
    missionOffers(
      filters: { users_permissions_user: { id: { eq: $uid } }, archived: { ne: true } }
      pagination: { limit: 100 }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        name descrip hours perhour price active archived note
        mission { data { id attributes { missionName } } }
        location { lat lng radius location_hint location_mode }
      } }
    }
  }`,

  '259createMissionOffer': `mutation CreateMissionOffer(
    $uid: ID!,
    $mission: ID,
    $name: String,
    $descrip: String,
    $hours: Float,
    $perhour: Float,
    $price: Float,
    $location: ComponentNewLocationInput,
    $note: String,
    $publishedAt: DateTime
  ) {
    createMissionOffer(data: {
      users_permissions_user: $uid,
      mission: $mission,
      name: $name,
      descrip: $descrip,
      hours: $hours,
      perhour: $perhour,
      price: $price,
      location: $location,
      note: $note,
      active: true,
      archived: false,
      publishedAt: $publishedAt
    }) {
      data { id attributes { name mission { data { id } } } }
    }
  }`,

  '260updateMissionOffer': `mutation UpdateMissionOffer(
    $id: ID!,
    $name: String,
    $descrip: String,
    $hours: Float,
    $perhour: Float,
    $price: Float,
    $location: ComponentNewLocationInput,
    $note: String,
    $active: Boolean,
    $archived: Boolean
  ) {
    updateMissionOffer(id: $id, data: {
      name: $name,
      descrip: $descrip,
      hours: $hours,
      perhour: $perhour,
      price: $price,
      location: $location,
      note: $note,
      active: $active,
      archived: $archived
    }) {
      data { id attributes { name active archived mission { data { id } } } }
    }
  }`,

  '261findMissionByName': `query FindMissionByName($name: String!) {
    missions(filters: { missionName: { eqi: $name } }, sort: ["id:asc"], pagination: { limit: 1 }) {
      data { id attributes { missionName } }
    }
  }`,

  '262getUserMissionsICanDo': `query GetUserMissionsICanDo($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data { id attributes { missions_i_can_do { data { id } } } }
    }
  }`,

  '263setUserMissionsICanDo': `mutation SetUserMissionsICanDo($uid: ID!, $missionIds: [ID]) {
    updateUsersPermissionsUser(id: $uid, data: { missions_i_can_do: $missionIds }) {
      data { id }
    }
  }`,

  '264getMissionOffer': `query GetMissionOffer($id: ID!) {
    missionOffer(id: $id) {
      data { id attributes {
        name archived active
        users_permissions_user { data { id } }
        mission { data { id } }
      } }
    }
  }`,

  '265listMyPersonalMatanots': `query ListMyPersonalMatanots($uid: ID!) {
    matanots(
      filters: { and: [ { owner_user: { id: { eq: $uid } }, origin: { eq: "personal" }, archived: { ne: true } }, ${NOT_ARCHIVED} ] }
      pagination: { limit: 100 }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        projectcreates { data { attributes { currencyCode } } }
        owner_user { data { attributes { currency } } }
        name price quant kindOf archived hideFromDiscovery
        pic { data { attributes { url } } }
        sp { data { id attributes { name } } }
      } }
    }
  }`,

  // 276-278: reads nested under the user entity — resolves through the
  // user's own find permission instead of top-level collection permissions
  // (mission-offer is new and its Authenticated find permission may lag).

  '276myOfferingsViaUser': `query MyOfferingsViaUser($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data { id attributes {
        mission_offers(
          filters: { archived: { ne: true }, active: { eq: true } }
          pagination: { limit: 200 }
        ) { data { id attributes { name } } }
        mesimabetahaliches(
          filters: { and: [ { finnished: { ne: true }, forappruval: { ne: true } }, ${NOT_ARCHIVED} ] }
          pagination: { limit: 200 }
        ) { data { id attributes {
          name
          project { data { id } }
          acts(pagination: { limit: 200 }) { data { id attributes { shem naasa status } } }
        } } }
        finnished_missions(pagination: { limit: 500 }) { data { id } }
        projects_1s(pagination: { limit: 100 }) {
          data { id attributes {
            matanotofs(filters: { and: [ { archived: { ne: true } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 200 }) {
              data { id attributes { name } }
            }
          } }
        }
      } }
    }
  }`,

  // The user's own personal resources (Sp), read nested under the user so the
  // query rides the user find permission instead of the sp collection one —
  // same shape as 277 below. Self-only: guarded in guards.js, because unlike
  // the storefront (268) this list also carries `rikma`-scoped resources, which
  // are nobody else's business.
  '308myResourcesViaUser': `query MyResourcesViaUser($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data { id attributes {
        currency
        sps(
          filters: { archived: { ne: true } }
          pagination: { limit: 100 }
          sort: "createdAt:desc"
        ) {
          data { id attributes {
            project { data { attributes { currencyCode } } }
            name descrip kindOf unit price myp spnot linkto
            sdate fdate offerScope panui archived
            mashaabim { data { id attributes { name } } }
            matanot { data { id attributes { archived } } }
            pics { data { id attributes { url formats } } }
          } }
        }
      } }
    }
  }`,

  // Resource occupancy for one holder — the data behind the personal calendar
  // (docs/inprogress/PLAN_RESOURCE_CALENDAR.md §6.2).
  //
  // Until the `resource-booking` collection exists, "when is this taken" is
  // reconstructed from the two rows that already record it: the live engine
  // (`Mashabetahalich.start/end`, recurring resources) and the grant archive
  // (`Rikmash.sqadualed/sqadualef`, which for a `rent` or `total` resource is
  // the *only* record there is). `bookingsFromLegacy.ts` merges and de-duplicates
  // them, so the page works today and keeps working once real bookings land.
  '309myResourceOccupancy': `query MyResourceOccupancy($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data { id attributes {
        mashabetahaliches(
          filters: ${NOT_ARCHIVED}
          pagination: { limit: 200 }
          sort: "start:desc"
        ) {
          data { id attributes {
            name start end status_mashab finnished kindOf recurring
            quantityAssigned lifecycle
            mashaabim { data { id attributes { name } } }
            project { data { id attributes { projectName currencyCode profilePic { data { attributes { url } } } } } }
            rikmash { data { id } }
          } }
        }
        rikmashes(pagination: { limit: 200 }, sort: "createdAt:desc") {
          data { id attributes {
            name kindOf hm sqadualed sqadualef createdAt
            total agprice price deliveries { cycleIndex deliveredAt quantity }
            sp { data { id attributes { name kindOf sdate fdate unit panui availability capacity leadTimeHours granularity } } }
            project { data { id attributes { projectName currencyCode profilePic { data { attributes { url } } } } } }
            mashabetahalich { data { id } }
          } }
        }
      } }
    }
  }`,

  // The rikma's side of the same picture (docs/inprogress/PLAN_RESOURCE_CALENDAR.md §6.3):
  // what it holds and until when, plus what it has committed to supply outward.
  // Those two directions have never been on one screen, which is how a rikma
  // sells the same week twice without noticing.
  '310projectResourceOccupancy': `query ProjectResourceOccupancy($pid: ID!) {
    project(id: $pid) {
      data { id attributes {
        projectName
        mashabetahaliches(
          filters: ${NOT_ARCHIVED}
          pagination: { limit: 200 }
          sort: "start:desc"
        ) {
          data { id attributes {
            name start end status_mashab finnished kindOf recurring
            quantityAssigned lifecycle
            mashaabim { data { id attributes { name } } }
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
            rikmash { data { id } }
          } }
        }
        rikmashes(pagination: { limit: 200 }, sort: "createdAt:desc") {
          data { id attributes {
            name kindOf hm sqadualed sqadualef createdAt
            sp { data { id attributes { name kindOf sdate fdate unit panui availability capacity leadTimeHours granularity } } }
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
            mashabetahalich { data { id } }
          } }
        }
        sheiruts(
          filters: { archived: { ne: true } }
          pagination: { limit: 200 }
          sort: "startDate:desc"
        ) {
          data { id attributes {
            name quant startDate finnishDate isApruved archived createdAt
            matanot { data { id attributes { name } } }
          } }
        }
      } }
    }
  }`,

  // What the rikma is openly looking for, for the public join page
  // (PLAN_SELF_NOMINATION §4.1): both open missions *and* open resources, so a
  // visitor can take something that already exists instead of only inventing
  // an offer of their own. Same public filters 49GetProjectById applies to
  // open_missions — not archived, not lifecycle-archived, and self-nominations
  // (someone else's pending offer) stay out (§4.3).
  '311projectOpenBoardPublic': `query ProjectOpenBoardPublic($id: ID!) {
    project(id: $id) {
      data {
        id
        attributes {
          open_missions(
            filters: { and: [
              { archived: { eq: false } },
              { or: [{ source: { null: true } }, { source: { ne: "selfNomination" } }] },
              ${NOT_ARCHIVED}
            ] }
            pagination: { limit: 60 }
            sort: "createdAt:desc"
          ) {
            data { id attributes {
              name descrip noofhours perhour dates
              skills { data { id attributes { skillName localizations { data { attributes { skillName } } } } } }
            } }
          }
          open_mashaabims(
            filters: { and: [
              # ne:true, not eq:false - OpenMashaabim.archived is nullable, and a
              # bare eq would drop every legacy NULL row exactly the way a bare
              # lifecycle ne does. Same filter the moach open board uses.
              { archived: { ne: true } },
              { or: [{ source: { null: true } }, { source: { ne: "selfNomination" } }] },
              ${NOT_ARCHIVED}
            ] }
            pagination: { limit: 60 }
            sort: "createdAt:desc"
          ) {
            data { id attributes {
              name descrip price kindOf hm recurring
            } }
          }
        }
      }
    }
  }`,

  '277myMissionOffersViaUser': `query MyMissionOffersViaUser($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data { id attributes {
        mission_offers(
          filters: { archived: { ne: true } }
          pagination: { limit: 100 }
          sort: "createdAt:desc"
        ) {
          data { id attributes {
            name descrip hours perhour price active archived note
            mission { data { id attributes { missionName } } }
            location { lat lng radius location_hint location_mode }
          } }
        }
      } }
    }
  }`,

  '278myMissionsViaUser': `query MyMissionsViaUser($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data { id attributes {
        mesimabetahaliches(
          filters: { and: [ { finnished: { ne: true }, forappruval: { ne: true } }, ${NOT_ARCHIVED} ] }
          pagination: { limit: 100 }
        ) {
          data { id attributes {
            name hoursassinged howmanyhoursalready
            project { data { id attributes { projectName } } }
          } }
        }
        finnished_missions(pagination: { limit: 500 }) {
          data { id attributes { missionName } }
        }
      } }
    }
  }`,

  '274getProjectMembers': `query GetProjectMembers($pid: ID!) {
    project(id: $pid) {
      data { id attributes {
        projectName
        user_1s { data { id } }
      } }
    }
  }`,

  // Presence opt-out (moach "who is here"). A separate read on purpose: until the
  // `hidePresence` field is deployed it fails alone, and the ticket endpoint reads that as
  // "visible" (the default) instead of losing the membership check with it.
  // The display name a forum typing ticket carries (getForumTypingTicket).
  'typingNameFor': `query TypingNameFor($uid: ID!) {
    usersPermissionsUser(id: $uid) { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
  }`,

  'presenceHiddenFor': `query PresenceHiddenFor($uid: ID!) {
    usersPermissionsUser(id: $uid) { data { id attributes { hidePresence } } }
  }`,

  '275myRikmasLite': `query MyRikmasLite($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data { id attributes {
        projects_1s(pagination: { limit: 100 }) { data { id attributes { projectName } } }
      } }
    }
  }`,

  '271findMissionOffersByText': `query FindMissionOffersByText($q: String) {
    missionOffers(
      filters: {
        and: [
          { archived: { ne: true } }
          { active: { eq: true } }
          { or: [{ name: { containsi: $q } }, { mission: { missionName: { containsi: $q } } }] }
        ]
      }
      pagination: { limit: 6 }
    ) {
      data { id attributes {
        name perhour price hours
        mission { data { id attributes { missionName } } }
        users_permissions_user { data { id attributes { currency username nameLatin nameArabic nameCyrillic nameHebrew } } }
      } }
    }
  }`,

  '270findMissionOffersByMission': `query FindMissionOffersByMission($ids: [ID]) {
    missionOffers(
      filters: { mission: { id: { in: $ids } }, active: { eq: true }, archived: { ne: true } }
      pagination: { limit: 20 }
    ) {
      data { id attributes {
        name perhour price hours
        mission { data { id attributes { missionName } } }
        users_permissions_user { data { id attributes {
          username nameLatin nameArabic nameCyrillic nameHebrew
          profilePic { data { attributes { url } } }
          skills { data { attributes { skillName } } }
          projects_1s { data { attributes { projectName } } }
          location { lat lng radius location_mode }
        } } }
      } }
    }
  }`,

  '269mapProducts': `query MapProducts {
    matanots(
      # Sellers that opted a product out of the public directory (282) are opted
      # out of the map pin too - same discovery surface, same NULL guard.
      filters: { and: [ {
        archived: { ne: true }
        or: [{ hideFromDiscovery: { eq: false } }, { hideFromDiscovery: { null: true } }]
      }, ${NOT_ARCHIVED} ] }
      pagination: { limit: 200 }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        name price origin lat lng radius
        location { lat lng radius location_hint location_mode }
        owner_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        projectcreates { data { id attributes { projectName location { lat lng radius location_hint location_mode } } } }
      } }
    }
  }`,

  // ── Demand-map counts for the hub teaser (PLAN_HUB_LEV_DEMAND_SYNC) ──────
  // Aggregate totals only — same filters as the map layer qids (220-222, 269).
  // 280 targets the maagad collections and is fired behind its own settled
  // guard, like 223, until they exist in every deployment.

  '279demandCounts': `query DemandCounts {
    ratsons(
      filters: {
        and: [
          { status_ratson: { in: ["open", "matching"] } }
          { access_mode: { ne: "personal" } }
          { or: [{ allowJoin: { eq: true } }, { joinKind: { notIn: ["solo"] } }] }
        ]
      }
      pagination: { limit: 1 }
    ) { meta { pagination { total } } }
    openMissions(filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 1 }) {
      meta { pagination { total } }
    }
    openMashaabims(filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 1 }) {
      meta { pagination { total } }
    }
    matanots(filters: { and: [ { archived: { ne: true } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 1 }) {
      meta { pagination { total } }
    }
  }`,

  '280maagadDemandCounts': `query MaagadDemandCounts {
    maagads(
      filters: { status_maagad: { in: ["forming", "visible", "offered"] } }
      pagination: { limit: 1 }
    ) { meta { pagination { total } } }
    maagadOffers(filters: { status_offer: { eq: "open" } }, pagination: { limit: 1 }) {
      meta { pagination { total } }
    }
  }`,

  // ── Public discovery directories (PLAN_DISCOVERY pages /project + /gift) ──
  // Read-only, anonymous-friendly lists behind the same service-token split as
  // the map qids (220-223, 269). Counts come as id-only relation slices; the
  // server load turns them into aggregates before anything reaches the client.

  '281discoverProjects': `query DiscoverProjects {
    projects(
      pagination: { limit: 100 }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        projectName publicDescription city createdAt updatedAt
        profilePic { data { attributes { url formats } } }
        location { lat lng radius location_hint location_mode }
        user_1s(pagination: { limit: 100 }) { data { id } }
        # The first few partners' pictures - the cells of the rikma's drawing on
        # the personal theme's directory. Pictures only, no names.
        members: user_1s(pagination: { limit: 6 }) { data { id attributes { profilePic { data { attributes { url formats } } } } } }
        # updatedAt on the openings and products: the directory sorts by the
        # rikma's latest activity, not by when it was founded (PLAN_CONVERSION_FUNNEL C0.6).
        open_missions(filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 50 }) { data { id attributes { updatedAt } } }
        open_mashaabims(filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 50 }) { data { id attributes { updatedAt } } }
        matanotofs(filters: { and: [ { or: [{ archived: { eq: false } }, { archived: { null: true } }] }, ${NOT_ARCHIVED} ] }, pagination: { limit: 50 }) { data { id attributes { updatedAt } } }
      } }
    }
  }`,

  // hideFromDiscovery is the seller's own opt-out of this directory (a rikma
  // that sells only to its members, a product not ready for the public). Same
  // NULL guard as `archived` — rows created before the field exists read NULL,
  // which means "not hidden". Hidden products stay reachable by link (/gift/[id],
  // noindex) and in the sales flows; the rikma's public page shows them to its
  // members only (rikmaHiddenProductIds, PLAN_RIKMA_VISIBILITY S2).
  '282discoverProducts': `query DiscoverProducts {
    matanots(
      # Same NULL guard as 281 - never-archived products often have NULL here.
      filters: {
        and: [
          { or: [{ archived: { eq: false } }, { archived: { null: true } }] },
          ${NOT_ARCHIVED},
          { or: [{ hideFromDiscovery: { eq: false } }, { hideFromDiscovery: { null: true } }] }
        ]
      }
      pagination: { limit: 200 }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        name price pricingMode estimatedPrice priceMin priceMax quant kindOf origin createdAt lat lng radius
        pic { data { attributes { url formats } } }
        location { lat lng radius location_hint location_mode }
        owner_user { data { id attributes { currency username nameLatin nameArabic nameCyrillic nameHebrew } } }
        projectcreates { data { id attributes { projectName currencyCode location { lat lng radius location_hint location_mode } } } }
        categories { data { id attributes { name } } }
      } }
    }
  }`,

  // Field superset of 221mapOpenMissions, so the same nodes feed both the
  // card normalizer and normalizeOpenMission for the embedded map.
  '283discoverMissions': `query DiscoverMissions {
    openMissions(
      filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }
      pagination: { limit: 500 }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        name descrip noofhours perhour baseRate iskvua isglobal dates sqadualed source createdAt
        location { lat lng radius location_hint location_mode }
        project { data { id attributes { projectName currencyCode profilePic { data { attributes { url formats } } } location { lat lng radius location_hint location_mode } } } }
        skills { data { id attributes { skillName localizations { data { attributes { skillName } } } } } }
        work_ways { data { id attributes { workWayName } } }
        tafkidims { data { id attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
        ratson { data { id attributes { lat lng radius isOnline entryCurrency } } }
      } }
    }
  }`,

  // Field superset of 222mapOpenMashaabims — same dual use as 283.
  '284discoverResources': `query DiscoverResources {
    openMashaabims(
      filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }
      pagination: { limit: 500 }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        name descrip kindOf price easy howMeny recurring source createdAt
        location { lat lng radius location_hint location_mode }
        project { data { id attributes { projectName currencyCode profilePic { data { attributes { url formats } } } location { lat lng radius location_hint location_mode } } } }
        ratson { data { id attributes { lat lng radius isOnline entryCurrency } } }
      } }
    }
  }`,

  '268getUserStorefront': `query GetUserStorefront($uid: ID!) {
    sps(
      filters: { users_permissions_user: { id: { eq: $uid } }, archived: { ne: true }, offerScope: { in: ["customers", "both"] } }
      pagination: { limit: 50 }
    ) {
      data { id attributes {
        name descrip price kindOf
        project { data { attributes { currencyCode } } }
        matanot { data { id attributes { archived } } }
      } }
    }
    missionOffers(
      filters: { users_permissions_user: { id: { eq: $uid } }, archived: { ne: true }, active: { eq: true } }
      pagination: { limit: 50 }
    ) {
      data { id attributes {
        name descrip hours perhour price
        mission { data { id attributes { missionName } } }
        location { location_hint location_mode }
      } }
    }
    matanots(
      filters: { and: [ { owner_user: { id: { eq: $uid } }, origin: { eq: "personal" }, archived: { ne: true } }, ${NOT_ARCHIVED} ] }
      pagination: { limit: 50 }
    ) {
      data { id attributes {
        name price quant kindOf
        projectcreates { data { attributes { currencyCode } } }
        pic { data { attributes { url } } }
        sp { data { id } }
      } }
    }
    rikmaProducts: matanots(
      filters: { and: [
        { projectcreates: { user_1s: { id: { eq: $uid } } } },
        { archived: { ne: true } },
        { or: [{ hideFromDiscovery: { null: true } }, { hideFromDiscovery: { eq: false } }] },
        ${NOT_ARCHIVED}
      ] }
      sort: "updatedAt:desc"
      pagination: { limit: 100 }
    ) {
      data { id attributes {
        name price
        projectcreates { data { id attributes { projectName currencyCode } } }
      } }
    }
  }`,

  '267setMaagadOfferProposerProject': `mutation SetMaagadOfferProposerProject($id: ID!, $project: ID) {
    updateMaagadOffer(id: $id, data: { proposer_project: $project }) {
      data { id attributes { proposer_project { data { id } } } }
    }
  }`,

  // Also the authorization source for setMatanotDiscovery: origin + owner_user
  // decide the personal-product owner check, projectcreates the rikma-member one.
  '266getMatanotSellerMeta': `query GetMatanotSellerMeta($id: ID!) {
    matanot(id: $id) {
      data { id attributes {
        origin
        hideFromDiscovery
        projectcreates { data { id } }
        pics { data { id attributes { url formats } } }
        owner_user { data { id attributes {
          currency username nameLatin nameArabic nameCyrillic nameHebrew
          profilePic { data { attributes { url formats } } }
        } } }
      } }
    }
  }`,

  // Discovery-directory visibility gate, flipped by the setMatanotDiscovery
  // action (never by the client directly — see qidsAccess).
  '285setMatanotDiscovery': `mutation SetMatanotDiscovery($id: ID!, $hideFromDiscovery: Boolean!) {
    updateMatanot(id: $id, data: { hideFromDiscovery: $hideFromDiscovery }) {
      data { id attributes { hideFromDiscovery } }
    }
  }`,

  '257getSpForEditWithOffer': `query GetSpForEditWithOffer($spId: ID!) {
    sp(id: $spId) {
      data { id attributes {
        name descrip kindOf unit spnot price myp linkto
        offerScope
        users_permissions_user { data { id } }
        sdate fdate
        pics { data { id attributes { url formats } } }
      } }
    }
    me { id }
  }`,

  '256syncPersonalMatanotFromSp': `mutation SyncPersonalMatanotFromSp(
    $id: ID!,
    $name: String,
    $desc: String,
    $price: Float,
    $quant: Float,
    $kindOf: ENUM_MATANOT_KINDOF,
    $pic: ID,
    $pics: [ID],
    $location: ComponentNewLocationInput
  ) {
    updateMatanot(id: $id, data: {
      archived: false,
      name: $name,
      desc: $desc,
      price: $price,
      quant: $quant,
      kindOf: $kindOf,
      pic: $pic,
      pics: $pics,
      location: $location
    }) {
      data { id attributes { name price archived } }
    }
  }`,

  // ── Sale actions ──────────────────────────────────────────────────────────

  'createSaleRecord': `mutation CreateSaleRecord(
    $project: ID!,
    $matanot: ID!,
    $users_permissions_user: ID!,
    $in: Float!,
    $unit: Float!,
    $date: DateTime!,
    $publishedAt: DateTime!,
    $startDate: DateTime,
    $finishDate: DateTime,
    $note: String,
    $reporter: ID,
    $holderStatus: ENUM_SALE_HOLDERSTATUS,
    $externalId: String,
    $source: ENUM_SALE_SOURCE,
    $recurring: Boolean,
    $isMonterActive: Boolean,
    $customer: ID,
    $entryCurrency: String,
    $entryRate: Float
  ) {
    createSale(data: {
      project: $project,
      matanot: $matanot,
      users_permissions_user: $users_permissions_user,
      in: $in,
      unit: $unit,
      date: $date,
      publishedAt: $publishedAt,
      startDate: $startDate,
      finishDate: $finishDate,
      note: $note,
      reporter: $reporter,
      holderStatus: $holderStatus,
      externalId: $externalId,
      source: $source,
      recurring: $recurring,
      isMonterActive: $isMonterActive,
      customer: $customer,
      entryCurrency: $entryCurrency,
      entryRate: $entryRate
    }) {
      data {
        id
        attributes {
          in
          date
          matanot { data { id attributes { name } } }
          users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        }
      }
    }
  }`,

  'updateMatanotQuant': `mutation UpdateMatanotQuant($id: ID!, $quant: Float!) {
    updateMatanot(id: $id, data: { quant: $quant }) {
      data {
        id
        attributes { quant }
      }
    }
  }`,

  'createMonterForSale': `mutation CreateMonterForSale($saleId: ID!, $start: DateTime!) {
    createMonter(data: {
      sale: $saleId,
      ani: "sale",
      start: $start
    }) {
      data { id }
    }
  }`,

  // ── Recurring sales (PLAN_RECURRING_SALES) ─────────────────────────────────
  // A recurring engine = an open-ended monthly/yearly Sale (recurring:true,
  // isMonterActive:true). Each month the monther (/api/monthi) opens a child
  // cycle Sale (pending:true, holderStatus:'open') so the holder reports how
  // much actually came in — like mashabetahalich → Maap, but the cycle IS a
  // Sale so it flows into tosplits once effective.

  // monthi: list all live recurring-sale engines with their existing cycles.
  'mrsListRecurringSaleEngines': `query MrsListRecurringSaleEngines {
    sales(
      filters: { recurring: { eq: true }, isMonterActive: { eq: true } }
      pagination: { limit: 300 }
    ) {
      data { id attributes {
        in unit startDate finishDate note
        matanot { data { id attributes { name kindOf } } }
        project { data { id attributes { projectName restime } } }
        users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew email lang noMail } } }
        customer { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew email lang noMail } } }
        sheiruts { data { id } }
        recurringSales(pagination: { limit: 500 }) { data { id attributes { cycleStart pending } } }
      } }
    }
  }`,

  // monthi: open this month's cycle for an engine.
  'mrsCreateCycleSale': `mutation MrsCreateCycleSale(
    $project: ID!,
    $matanot: ID,
    $users_permissions_user: ID!,
    $customer: ID,
    $sheiruts: [ID],
    $recurringSource: ID!,
    $unit: Float,
    $date: DateTime!,
    $cycleStart: DateTime!,
    $cycleEnd: DateTime!,
    $note: String,
    $publishedAt: DateTime!
  ) {
    createSale(data: {
      project: $project,
      matanot: $matanot,
      users_permissions_user: $users_permissions_user,
      customer: $customer,
      sheiruts: $sheiruts,
      recurringSource: $recurringSource,
      unit: $unit,
      date: $date,
      cycleStart: $cycleStart,
      cycleEnd: $cycleEnd,
      note: $note,
      pending: true,
      holderStatus: open,
      publishedAt: $publishedAt
    }) {
      data { id }
    }
  }`,

  // Close a standing order: no further cycles will be opened.
  'mrsCloseRecurringSale': `mutation MrsCloseRecurringSale($id: ID!, $finishDate: DateTime) {
    updateSale(id: $id, data: { isMonterActive: false, finishDate: $finishDate }) {
      data { id }
    }
  }`,

  // Server-authoritative cycle state for the report/confirm actions.
  'mrsGetCycleForReport': `query MrsGetCycleForReport($id: ID!) {
    sale(id: $id) {
      data { id attributes {
        pending holderStatus in cycleStart cycleEnd
        customerAmount customerReportedAt receivedConfirmedAt
        users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        customer { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew email lang noMail } } }
        project { data { id attributes { projectName } } }
        matanot { data { id attributes { name } } }
        recurringSource { data { id attributes {
          in isMonterActive
          users_permissions_user { data { id } }
        } } }
      } }
    }
  }`,

  // Holder reports the month's actual amount (0 = nothing came in) → the
  // cycle becomes an effective self-reported sale.
  'mrsReportCycleSale': `mutation MrsReportCycleSale($id: ID!, $data: SaleInput!) {
    updateSale(id: $id, data: $data) {
      data { id attributes { in pending holderStatus } }
    }
  }`,

  // Customer reports how much they transferred this month.
  'mrsCustomerReportCycle': `mutation MrsCustomerReportCycle(
    $id: ID!, $customerAmount: Float!, $customerReportedAt: DateTime!
  ) {
    updateSale(id: $id, data: {
      customerAmount: $customerAmount,
      customerReportedAt: $customerReportedAt
    }) {
      data { id attributes { customerAmount customerReportedAt } }
    }
  }`,

  // Sales-center: my pending monthly cycles as the money-holder.
  'saleCenterPendingCycles': `query SaleCenterPendingCycles($uid: ID!) {
    sales(
      filters: {
        users_permissions_user: { id: { eq: $uid } },
        pending: { eq: true },
        recurringSource: { id: { notNull: true } }
      }
      pagination: { limit: 100 }
      sort: "cycleStart:desc"
    ) {
      data { id attributes {
        cycleStart cycleEnd note
        customerAmount customerReportedAt
        matanot { data { id attributes { name } } }
        project { data { id attributes { projectName currencyCode } } }
        customer { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        recurringSource { data { id attributes { in unit } } }
      } }
    }
  }`,

  // Deals page: my pending monthly cycles as the paying customer.
  'dealsCustomerPendingCycles': `query DealsCustomerPendingCycles($uid: ID!) {
    sales(
      filters: {
        customer: { id: { eq: $uid } },
        pending: { eq: true },
        recurringSource: { id: { notNull: true } }
      }
      pagination: { limit: 100 }
      sort: "cycleStart:desc"
    ) {
      data { id attributes {
        cycleStart cycleEnd note
        customerAmount customerReportedAt
        matanot { data { id attributes { name } } }
        project { data { id attributes { projectName currencyCode } } }
        users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        recurringSource { data { id attributes { in unit } } }
      } }
    }
  }`,

  // Resolve a customer by exact username or email when creating a recurring
  // sale (the payer must be a registered user to report transfers).
  'mrsFindCustomer': `query MrsFindCustomer($q: String!) {
    usersPermissionsUsers(
      filters: { or: [ { username: { eq: $q } }, { email: { eq: $q } } ] }
      sort: ["id:asc"]
      pagination: { limit: 1 }
    ) {
      data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } }
    }
  }`,

  // ── External Sales API (PLAN_EXTERNAL_SALES_API) ───────────────────────────
  // Confirm a product belongs to the key's rikma and read the fields createSale
  // needs (quant → availableQuantity, kindOf). A foreign product returns no row.
  'salesApiProductInfo': `query SalesApiProductInfo($pid: ID!, $productId: ID!) {
    project(id: $pid) {
      data {
        id
        attributes {
          matanotofs(filters: { id: { eq: $productId } }) {
            data {
              id
              attributes {
                name
                quant
                kindOf
              }
            }
          }
        }
      }
    }
  }`,

  // Idempotency: has this externalId already been reported for this rikma?
  // Payment gateways retry, so a duplicate must resolve to the existing sale
  // instead of creating a second record.
  'saleByExternalId': `query SaleByExternalId($pid: ID!, $externalId: String!) {
    sales(filters: {
      project: { id: { eq: $pid } },
      externalId: { eq: $externalId }
    }) {
      data { id attributes { holderStatus } }
    }
  }`,

  /* ─────────────────────────────────────────────────────────────────────
   * Leads (docs/inprogress/PLAN_LEADS.md, L1)
   *
   * A lead holds a person's contact details, so every one of these runs
   * only inside the lead actions ($lib/server/leads/), under the ADMIN token,
   * after the action's projectMember rule — serviceAdmin-only in qidsAccess.
   * The members' reads (the "in progress" tab) are separate qids in L3.
   * ───────────────────────────────────────────────────────────────────── */

  'leadById': `query LeadById($id: ID!) {
    lead(id: $id) {
      data {
        id
        attributes {
          name organization status externalId dedupeKey followUpAt lastActivityAt createdAt
          project { data { id } }
          owner { data { id } }
          act { data { id } }
        }
      }
    }
  }`,

  // Idempotency: has this externalId already produced a lead in this rikma?
  'leadByExternalId': `query LeadByExternalId($pid: ID!, $externalId: String!) {
    leads(
      filters: { project: { id: { eq: $pid } }, externalId: { eq: $externalId } }
      sort: ["id:asc"]
      pagination: { limit: 1 }
    ) {
      data { id attributes { status externalId lastActivityAt act { data { id } } owner { data { id } } } }
    }
  }`,

  // The order side of the money sync (L3a): its status, the buyer's contact
  // (to find an open lead it belongs to) and the leads already linked.
  'leadOrderLinks': `query LeadOrderLinks($pid: ID!, $ref: String!) {
    orders(
      filters: { and: [ { project: { id: { eq: $pid } } }, { ref: { eq: $ref } } ] }
      sort: ["id:asc"]
      pagination: { limit: 1 }
    ) {
      data { id attributes { status buyerEmail buyerPhone leads { data { id } } } }
    }
  }`,

  // A lead's orders, for stageOf. Sales are a separate read (leadMoneySales):
  // that column comes with a later deploy, and must not break this one.
  'leadMoneyOrders': `query LeadMoneyOrders($id: ID!) {
    lead(id: $id) {
      data { id attributes {
        status
        project { data { id } }
        orders(pagination: { limit: 100 }) { data { id attributes { status } } }
      } }
    }
  }`,

  'leadMoneySales': `query LeadMoneySales($id: ID!) {
    lead(id: $id) {
      data { id attributes { sales(pagination: { limit: 100 }) { data { id } } } }
    }
  }`,

  // GET /api/v1/r/{rikma}/leads/{externalId} answers 503 until this reads.
  'rikmaApiLeadsSchema': `query RikmaApiLeadsSchema {
    leads(sort: ["id:asc"], pagination: { limit: 1 }) { data { id } }
  }`,

  // Leads of this rikma whose dedupeKey shares a contact part (§2.4). The
  // `or` over the parts is built by the caller, so it arrives as $filters.
  'leadsByContact': `query LeadsByContact($filters: LeadFiltersInput!) {
    leads(filters: $filters, sort: ["createdAt:desc"], pagination: { limit: 5 }) {
      data { id attributes { name organization status dedupeKey owner { data { id } } } }
    }
  }`,

  'leadCreate': `mutation LeadCreate($data: LeadInput!) {
    createLead(data: $data) {
      data { id attributes { status } }
    }
  }`,

  'leadUpdate': `mutation LeadUpdate($id: ID!, $data: LeadInput!) {
    updateLead(id: $id, data: $data) {
      data { id attributes { status } }
    }
  }`,

  // Append-only: there is deliberately no update or delete qid for activity.
  'leadActivityCreate': `mutation LeadActivityCreate($data: LeadActivityInput!) {
    createLeadActivity(data: $data) {
      data { id }
    }
  }`,

  // The rikma's lead settings, and its members for "nobody owns it yet" notices.
  'leadProjectSettings': `query LeadProjectSettings($pid: ID!) {
    project(id: $pid) {
      data {
        id
        attributes {
          leadSettings
          user_1s { data { id } }
        }
      }
    }
  }`,

  // "In progress" (L3, §4.1): every lead not yet won or spam. Read by the
  // manage layout's loader (members only, after the moach layout's check).
  'moachPipelineLeads': `query MoachPipelineLeads($pid: ID!) {
    leads(
      filters: {
        project: { id: { eq: $pid } }
        or: [{ status: { null: true } }, { status: { notIn: ["won", "spam"] } }]
      }
      sort: ["lastActivityAt:asc", "createdAt:asc"]
      pagination: { limit: 300 }
    ) {
      data { id attributes {
        name organization status source sourceLabel followUpAt nextAction lastActivityAt createdAt
        pausedReason estimatedValue currencyCode
        owner { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        act { data { id } }
        products(pagination: { limit: 10 }) { data { id attributes { name } } }
        orders(pagination: { limit: 50 }) { data { id attributes { status } } }
      } }
    }
  }`,

  // The concierge proposals this rikma is a candidate on, projected onto the
  // same path (§4.0) — counts of a round / a willingness entry only, no terms.
  'moachPipelineProposals': `query MoachPipelineProposals($pid: ID!) {
    ratsonProposals(
      filters: { project: { id: { eq: $pid } } }
      sort: ["updatedAt:desc"]
      pagination: { limit: 100 }
    ) {
      data { id attributes {
        status_proposal hidden_by_wisher total_price createdAt updatedAt
        ratson { data { id attributes { name } } }
        negos(pagination: { limit: 1 }) { data { id } }
        ratson_willingness_entry { id }
      } }
    }
  }`,

  // One lead's page (§4.2): contact, details, what is linked, and its log.
  // Both sides of a merge (L5, §2.4): what the kept lead may inherit.
  'leadMergeSide': `query LeadMergeSide($id: ID!) {
    lead(id: $id) {
      data { id attributes {
        status email phone organization city address message nextAction followUpAt lastActivityAt
        dedupeKey anonymizedAt
        project { data { id } }
        act { data { id } }
        customer_user { data { id } }
        orders(pagination: { limit: 100 }) { data { id attributes { status } } }
        products(pagination: { limit: 50 }) { data { id } }
      } }
    }
  }`,

  // "Export with contact details" (L5): phone and email only, never spam or
  // anonymized. Each lead returned gets a log line from exportLeadContacts.
  'leadContactsForExport': `query LeadContactsForExport($pid: ID!) {
    leads(
      filters: {
        project: { id: { eq: $pid } }
        anonymizedAt: { null: true }
        or: [{ status: { null: true } }, { status: { ne: "spam" } }]
      }
      pagination: { limit: 500 }
    ) {
      data { id attributes { phone email } }
    }
  }`,

  // "Customers" (L6, §5.5): the won leads, folded with paid orders by contact.
  'moachCustomerLeads': `query MoachCustomerLeads($pid: ID!) {
    leads(
      filters: { project: { id: { eq: $pid } }, status: { eq: "won" }, anonymizedAt: { null: true } }
      sort: ["lastActivityAt:desc"]
      pagination: { limit: 500 }
    ) {
      data { id attributes { name organization email phone createdAt lastActivityAt } }
    }
  }`,

  // "Ask about this product" (L4): which rikma a public product belongs to,
  // and whether it is still on sale. Read by /api/leads/ask only.
  'leadAskProduct': `query LeadAskProduct($id: ID!) {
    matanot(id: $id) {
      data { id attributes {
        name archived lifecycle
        projectcreates(pagination: { limit: 1 }) { data { id } }
      } }
    }
  }`,

  // Off-site client deal (docs/inprogress/PLAN_OFFSITE_CLIENT.md P1): the product a
  // deal is opened on, with its BOM lines — the shape activateBom reads.
  'offsiteDealProduct': `query OffsiteDealProduct($id: ID!) {
    matanot(id: $id) {
      data { id attributes {
        name desc price pricingMode archived lifecycle
        projectcreates(pagination: { limit: 1 }) { data { id } }
        matanot_recipe_missions {
          data { id attributes {
            hoursPerUnit ratePerHour mode notes
            assignedMember { data { id } }
            pendm { data { id attributes { name descrip archived project { data { id } } open_mission { data { id } } rishon { data { id } } mission { data { id } } } } }
            mesimabetahalich { data { id } }
          } }
        }
        matanot_recipe_resources {
          data { id attributes {
            mode
            assignedMember { data { id } }
            pmash { data { id attributes { name price easy hm kindOf descrip archived project { data { id } } open_mashaabim { data { id } } askm { data { id } } maap { data { id } } } } }
            mashabetahalich { data { id } }
          } }
        }
      } }
    }
  }`,

  // The deal a lead already has, and the account it is linked to (if any).
  'offsiteDealLead': `query OffsiteDealLead($id: ID!) {
    lead(id: $id) {
      data { id attributes {
        sheirut { data { id } }
        customer_user { data { id } }
      } }
    }
  }`,

  // The mission doing a deal's part (PLAN_OFFSITE_CLIENT): one fulfillment per BOM
  // mission, so the deal — not only its product — knows which missions are its own.
  'offsiteDealFulfillment': `mutation OffsiteDealFulfillment($data: SheirutFulfillmentInput!) {
    createSheirutFulfillment(data: $data) { data { id } }
  }`,

  // The missions that are a deal's own (its fulfillments) — apart from offsiteDealSide
  // because the API token needs its own grant on sheirut-fulfillment (find); until it
  // has one this read fails alone and the page still shows who the deal is for.
  'offsiteDealOwnMissions': `query OffsiteDealOwnMissions($sid: ID!) {
    sheirutFulfillments(filters: { sheirut: { id: { eq: $sid } } }, pagination: { limit: 50 }) {
      data { id attributes {
        createdMissions { data { id attributes {
          name hoursassinged howmanyhoursalready finnished
          users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        } } }
      } }
    }
  }`,

  // The deal page for a deal with no customer on the site: who it is for (the
  // lead) and the work on its product's BOM. Read only after fetchSingleDeal
  // showed the viewer is a member of the deal's rikma.
  'offsiteDealSide': `query OffsiteDealSide($sid: ID!) {
    sheirut(id: $sid) {
      data { id attributes {
        quant total price
        users_permissions_users(pagination: { limit: 1 }) { data { id } }
        matanot { data { id attributes {
          matanot_recipe_resources {
            data { id attributes { quantityPerUnit pricePerUnit } }
          }
          matanot_recipe_missions {
            data { id attributes {
              hoursPerUnit ratePerHour unitsPerProduct
              mesimabetahalich { data { id attributes {
                name hoursassinged howmanyhoursalready finnished
                users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
              } } }
            } }
          }
        } } }
      } }
    }
    leads(filters: { sheirut: { id: { eq: $sid } } }, sort: ["id:asc"], pagination: { limit: 1 }) {
      data { id attributes { name organization } }
    }
  }`,

  // The open lead of a signed-in person in this rikma (L4): someone reached
  // on the site writes again — the answer belongs in the same lead.
  'leadsByCustomer': `query LeadsByCustomer($pid: ID!, $uid: ID!) {
    leads(
      filters: {
        project: { id: { eq: $pid } }
        customer_user: { id: { eq: $uid } }
        or: [{ status: { null: true } }, { status: { notIn: ["won", "spam"] } }]
      }
      sort: ["createdAt:desc"]
      pagination: { limit: 1 }
    ) {
      data { id attributes { name status owner { data { id } } act { data { id } } } }
    }
  }`,

  // A lead's conversation (L4) — the lead row is the authority for who is in it.
  // Which lead points to this forum, and who asked (forumAccess.leadOfForum).
  'leadOfForum': `query LeadOfForum($forumId: ID!) {
    leads(filters: { forum: { id: { eq: $forumId } } }, sort: ["id:asc"], pagination: { limit: 1 }) {
      data { id attributes {
        status
        project { data { id } }
        customer_user { data { id } }
      } }
    }
  }`,

  // ensureLeadForum: the lead's conversation, if it has one yet.
  'leadForumOf': `query LeadForumOf($id: ID!) {
    lead(id: $id) {
      data { id attributes {
        name
        project { data { id attributes { user_1s { data { id } } } } }
        customer_user { data { id } }
        forum { data { id } }
      } }
    }
  }`,

  // The person's own leads' conversations, for their /forum list (forum.ts) —
  // the same shape 104 reads, so they look like every other thread.
  'leadForumsOfCustomer': `query LeadForumsOfCustomer($uid: ID!) {
    leads(
      filters: { customer_user: { id: { eq: $uid } }, forum: { id: { notNull: true } } }
      pagination: { limit: 50 }
    ) {
      data { id attributes { forum { data { ...ForumListCore } } } }
    }
  }

  fragment ForumListCore on ForumEntity {
    id
    attributes {
      subject
      spec
      done
      createdAt
      publishedAt
      updatedAt
      messages(filters: { archived: { ne: true } }, sort: ["when:desc"], pagination: { limit: 1 }) {
        data {
          id
          attributes {
            content
            when
            users_permissions_user {
              data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
            }
          }
        }
      }
      project { data { ...ForumListProjectCore } }
      ratson_proposal {
        data {
          id
          attributes {
            ratson {
              data {
                id
                attributes {
                  name
                  users_permissions_users {
                    data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                  }
                }
              }
            }
            proposer_users {
              data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
            }
          }
        }
      }
      haluka {
        data {
          id
          attributes {
            amount
            usersend { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
            userrecive { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
            project { data { ...ForumListProjectCore } }
          }
        }
      }
      pgisha {
        data {
          id
          attributes {
            name
            desc
            publishedAt
            pgishausers {
              data {
                id
                attributes {
                  users_permissions_user {
                    data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } }
                  }
                }
              }
            }
          }
        }
      }
      asks {
        data {
          id
          attributes {
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
            project { data { ...ForumListProjectCore } }
          }
        }
      }
      sheiruts {
        data {
          id
          attributes {
            name
            descrip
            project { data { ...ForumListProjectCore } }
            users_permissions_users { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
            sheirutpend {
              data {
                id
                attributes {
                  users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
                }
              }
            }
          }
        }
      }
      sheirutpend {
        data {
          id
          attributes {
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
            project { data { ...ForumListProjectCore } }
            sheirut { data { id attributes { name project { data { ...ForumListProjectCore } } } } }
          }
        }
      }
      mesimabetahaliches {
        data {
          id
          attributes {
            name
            descrip
            project { data { ...ForumListProjectCore } }
          }
        }
      }
      decisions(pagination: { limit: 5 }) {
        data {
          id
          attributes {
            kind
            sale {
              data {
                id
                attributes {
                  reporter { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
                  users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } } } } }
                }
              }
            }
          }
        }
      }
    }
  }

  fragment ForumListProjectCore on ProjectEntity {
    id
    attributes {
      projectName
      profilePic { data { attributes { url formats } } }
      user_1s {
        data {
          id
          attributes {
            username nameLatin nameArabic nameCyrillic nameHebrew
            profilePic { data { attributes { url formats } } }
          }
        }
      }
    }
  }`,

  'moachLeadPage': `query MoachLeadPage($id: ID!) {
    lead(id: $id) {
      data { id attributes {
        name organization email phone city address message details lang externalId
        status pausedReason pausedNote followUpAt nextAction
        source sourceLabel sourceUrl estimatedValue currencyCode consentAt createdAt lastActivityAt
        project { data { id } }
        owner { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        act { data { id } }
        customer_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        previousLead { data { id } }
        sheirut { data { id } }
        products(pagination: { limit: 20 }) { data { id attributes { name } } }
        orders(pagination: { limit: 50 }) { data { id attributes {
          ref displayNumber status total currencyCode createdAt
        } } }
        activities(sort: ["at:desc", "id:desc"], pagination: { limit: 200 }) { data { id attributes {
          kind direction body fromStatus toStatus at
          actor { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        } } }
      } }
    }
  }`,

  /* ─────────────────────────────────────────────────────────────────────
   * External Tasks API (PLAN_EXTERNAL_TASKS_API)
   *
   * Read exclusively by src/routes/api/v1/tasks/+server.ts and the webhook
   * dispatcher with the ADMIN token via strapiClient.execute — they never
   * travel through /api/send, hence serviceAdmin-only in qidsAccess.
   * ───────────────────────────────────────────────────────────────────── */

  // Idempotency: has this externalId already produced an Act in this rikma?
  // A ticket system that retries must resolve to the existing task rather
  // than opening a second one on the assignee's plate.
  'tasksApiActByExternalId': `query TasksApiActByExternalId($pid: ID!, $externalId: String!) {
    acts(filters: {
      project: { id: { eq: $pid } },
      externalId: { eq: $externalId }
    }) {
      data { id attributes { shem externalId myIshur naasa status isAssigned
        my { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
      } }
    }
  }`,

  // Everything the endpoint needs to prove the payload's ids belong to the
  // key's rikma: members, live in-progress missions, and the rikma's roles.
  // One round trip instead of three.
  'tasksApiProjectRefs': `query TasksApiProjectRefs($pid: ID!) {
    project(id: $pid) {
      data {
        id
        attributes {
          projectName
          user_1s { data { id } }
          tafkidims { data { id } }
          mesimabetahaliches(filters: { finnished: { ne: true } }) { data { id } }
        }
      }
    }
  }`,

  // Status of a single Act — powers GET /api/v1/tasks/{externalId} and the
  // body of every outgoing webhook.
  'tasksApiActStatus': `query TasksApiActStatus($id: ID!) {
    act(id: $id) {
      data {
        id
        attributes {
          shem externalId source myIshur naasa status isAssigned
          project { data { id } }
          my { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          tafkidims { data { id } }
        }
      }
    }
  }`,

  /* ─────────────────────────────────────────────────────────────────────
   * Site reports mirrored into the central rikma (PLAN_EXTERNAL_TASKS_API §4).
   * Read/written only by src/lib/server/siteReportMirror.ts with the ADMIN
   * token — serviceAdmin-only, like the rest of this block.
   * ───────────────────────────────────────────────────────────────────── */

  'siteReportStatus': `query SiteReportStatus($id: ID!) {
    siteReport(id: $id) {
      data { id attributes { status type userEmail lang } }
    }
  }`,

  'updateSiteReportStatus': `mutation UpdateSiteReportStatus($id: ID!, $status: ENUM_SITEREPORT_STATUS!) {
    updateSiteReport(id: $id, data: { status: $status }) {
      data { id attributes { status } }
    }
  }`,

  // Reports themselves (PLAN_REPORTS): written by /api/report, read by /reports after its own
  // check. A report carries its sender's address, so none of these is open to a user's token.
  'createSiteReport': `mutation CreateSiteReport($type: ENUM_SITEREPORT_TYPE, $description: String, $page: String, $userId: String, $userName: String, $userEmail: String, $lang: String, $now: DateTime) {
    createSiteReport(data: { type: $type, description: $description, page: $page, userId: $userId, userName: $userName, userEmail: $userEmail, lang: $lang, status: new, publishedAt: $now }) { data { id } }
  }`,

  'createSiteReportWithContext': `mutation CreateSiteReportWithContext($type: ENUM_SITEREPORT_TYPE, $description: String, $page: String, $userId: String, $userName: String, $userEmail: String, $lang: String, $now: DateTime, $context: JSON, $contextUntil: DateTime) {
    createSiteReport(data: { type: $type, description: $description, page: $page, userId: $userId, userName: $userName, userEmail: $userEmail, lang: $lang, status: new, publishedAt: $now, context: $context, contextUntil: $contextUntil }) { data { id } }
  }`,

  'siteReportsList': `query SiteReportsList($limit: Int!) {
    siteReports(sort: "createdAt:desc", pagination: { limit: $limit }) {
      data { id attributes { type status description page createdAt } }
    }
  }`,

  'siteReportFull': `query SiteReportFull($id: ID!) {
    siteReport(id: $id) {
      data { id attributes { type status description page lang userId userName userEmail createdAt context contextUntil } }
    }
  }`,

  'siteReportsWithContext': `query SiteReportsWithContext($since: DateTime!) {
    siteReports(filters: { createdAt: { gt: $since }, contextUntil: { notNull: true } }, sort: "createdAt:desc", pagination: { limit: 50 }) {
      data { id attributes { userId createdAt context } }
    }
  }`,

  'siteReportsPastContext': `query SiteReportsPastContext($now: DateTime!) {
    siteReports(filters: { contextUntil: { lt: $now } }, pagination: { limit: 100 }) { data { id } }
  }`,

  'setSiteReportContext': `mutation SetSiteReportContext($id: ID!, $context: JSON!) {
    updateSiteReport(id: $id, data: { context: $context }) { data { id } }
  }`,

  'clearSiteReportContext': `mutation ClearSiteReportContext($id: ID!) {
    updateSiteReport(id: $id, data: { context: null, contextUntil: null }) { data { id } }
  }`,

  // Members of a rikma, used to pick who a mirrored site report is filed by.
  // Deliberately tiny — this runs on a path that must not get expensive.
  'centralRikmaMembers': `query CentralRikmaMembers($pid: ID!) {
    project(id: $pid) {
      data { id attributes { user_1s { data { id } } } }
    }
  }`,

  // Which api-keys of this rikma asked to be called back. Cached in memory by
  // the dispatcher, so a rikma with no integration costs nothing per update.
  // A bare `revoked: { eq: false }` would drop every key minted before the
  // field existed, because SQL excludes NULL from an equality test — the same
  // trap `lifecycle` carries. NULL here means "never revoked".
  'tasksApiWebhookTargets': `query TasksApiWebhookTargets($pid: ID!) {
    apiKeys(filters: {
      project: { id: { eq: $pid } },
      or: [{ revoked: { null: true } }, { revoked: { eq: false } }]
    }) {
      data { id attributes { name callback_url webhook_events scopes } }
    }
  }`,

  // ── Sale holder consent (PLAN_sale_holder_consent) ────────────────────────
  // Project restime + member ids, used to validate the claimed holder is a
  // rikma member and to schedule the silence-as-consent timegrama.
  'saleClaimProjectInfo': `query SaleClaimProjectInfo($pid: ID!) {
    project(id: $pid) {
      data {
        id
        attributes {
          projectName
          restime
          currencyCode
          user_1s { data { id } }
        }
      }
    }
  }`,

  // A saleClaim Decision — a bilateral (reporter+holder) holder-consent claim
  // riding the existing Decision model. `sale` links it back to the report.
  'createSaleClaimDecision': `mutation CreateSaleClaimDecision(
    $projectIds: [ID],
    $sale: ID,
    $decisionName: String,
    $publishedAt: DateTime,
    $vots: [ComponentProjectsVotsInput]
  ) {
    createDecision(data: {
      projects: $projectIds,
      sale: $sale,
      kind: saleClaim,
      decisionName: $decisionName,
      publishedAt: $publishedAt,
      vots: $vots
    }) {
      data { id }
    }
  }`,

  // Link the created Decision back onto the Sale, and (re)set holderStatus.
  'updateSaleHolderLink': `mutation UpdateSaleHolderLink(
    $id: ID!,
    $decision: ID,
    $holderStatus: ENUM_SALE_HOLDERSTATUS
  ) {
    updateSale(id: $id, data: { decision: $decision, holderStatus: $holderStatus }) {
      data { id attributes { holderStatus } }
    }
  }`,

  // Full saleClaim Decision, with the linked Sale (holder + reporter), the
  // precision rounds (negom) and the standing timegrama — everything the
  // consensus/negotiation logic needs.
  'getSaleClaimDecision': `query GetSaleClaimDecision($eid: ID!) {
    decision(id: $eid) {
      data {
        id
        attributes {
          kind
          archived
          decisionName
          vots { what id order zman users_permissions_user { data { id } } }
          negom { id hm price kindOf sqadualed sqadualedf notes }
          timegrama { data { id attributes { date done } } }
          sale {
            data {
              id
              attributes {
                in
                unit
                date
                startDate
                finishDate
                note
                holderStatus
                reporter { data { id } }
                users_permissions_user { data { id } }
                matanot { data { id attributes { quant name } } }
                project { data { id attributes { restime } } }
              }
            }
          }
        }
      }
    }
  }`,

  // Append a precision round (counter): sets the full negom array + vots.
  'updateSaleClaimNego': `mutation UpdateSaleClaimNego(
    $id: ID!,
    $negom: [ComponentProjectsNegomInput],
    $vots: [ComponentProjectsVotsInput]
  ) {
    updateDecision(id: $id, data: { negom: $negom, vots: $vots }) {
      data { id }
    }
  }`,

  // Apply an agreed/matured version onto the Sale and stamp the holder outcome.
  'applySaleVersion': `mutation ApplySaleVersion(
    $id: ID!,
    $in: Float,
    $unit: Float,
    $date: DateTime,
    $startDate: DateTime,
    $finishDate: DateTime,
    $note: String,
    $holderStatus: ENUM_SALE_HOLDERSTATUS,
    $confirmedBy: ENUM_SALE_CONFIRMEDBY,
    $holderDecidedAt: DateTime
  ) {
    updateSale(id: $id, data: {
      in: $in,
      unit: $unit,
      date: $date,
      startDate: $startDate,
      finishDate: $finishDate,
      note: $note,
      holderStatus: $holderStatus,
      confirmedBy: $confirmedBy,
      holderDecidedAt: $holderDecidedAt
    }) {
      data { id attributes { holderStatus confirmedBy } }
    }
  }`,

  'saleCenterUserProducts': `query SaleCenterUserProducts($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data {
        id
        attributes {
          username nameLatin nameArabic nameCyrillic nameHebrew
          profilePic { data { attributes { url formats } } }
          projects_1s {
            data {
              id
              attributes {
                projectName currencyCode
                profilePic {
                  data {
                    attributes {
                      url
                      formats
                    }
                  }
                }
                user_1s {
                  data {
                    id
                    attributes {
                      username nameLatin nameArabic nameCyrillic nameHebrew
                    }
                  }
                }
                matanotofs(filters: { and: [ { or: [{ quant: { gt: 0 } }, { quant: { eq: -1 } }] }, ${NOT_ARCHIVED} ] }) {
                  data {
                    id
                    attributes {
                      name
                      price
                      quant
                      kindOf
                      startDate
                      finnishDate
                    }
                  }
                }
                decisions(filters: { kind: { eq: "saleClaim" }, archived: { eq: false } }) {
                  data {
                    id
                    attributes {
                      negom { id }
                      vots { what order users_permissions_user { data { id } } }
                      sale {
                        data {
                          id
                          attributes {
                            reporter { data { id } }
                            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                            matanot { data { attributes { name } } }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }`,

  // Everything a rikma has archived (PLAN_OBJECT_ARCHIVAL). Deliberately the
  // one place that asks for `lifecycle: archived` rather than filtering it
  // out: nothing is ever deleted, so the archive is where it stays readable.
  'archivedObjects': `query ArchivedObjects($pid: ID!) {
    project(id: $pid) {
      data {
        id
        attributes {
          projectName
          open_missions(filters: { lifecycle: { eq: "archived" } }, pagination: { limit: 200 }, sort: "updatedAt:desc") {
            data { id attributes { name descrip noofhours perhour updatedAt archiveEffectiveFrom } }
          }
          mesimabetahaliches(filters: { lifecycle: { in: ["archived", "released"] } }, pagination: { limit: 200 }, sort: "updatedAt:desc") {
            data { id attributes {
              name descrip howmanyhoursalready perhour lifecycle updatedAt archiveEffectiveFrom
              users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
            } }
          }
          open_mashaabims(filters: { lifecycle: { eq: "archived" } }, pagination: { limit: 200 }, sort: "updatedAt:desc") {
            data { id attributes { name descrip hm price updatedAt archiveEffectiveFrom } }
          }
          mashabetahaliches(filters: { lifecycle: { in: ["archived", "released"] } }, pagination: { limit: 200 }, sort: "updatedAt:desc") {
            data { id attributes {
              name descrip pricePerUnit lifecycle updatedAt archiveEffectiveFrom
              users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
            } }
          }
          matanotofs(filters: { lifecycle: { eq: "archived" } }, pagination: { limit: 200 }, sort: "updatedAt:desc") {
            data { id attributes { name desc price quant updatedAt archiveEffectiveFrom } }
          }
          decisions(filters: { kind: { in: ["archiveObject", "editObject"] } }, pagination: { limit: 300 }, sort: "updatedAt:desc") {
            data { id attributes {
              kind archived targetKind archScope archSource archWhy archEndsMembership
              archMember { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
              updatedAt
              negoarch { ordern mode why hoursOutcome hoursToCredit effectiveFrom }
              archOpenMission { data { id } }
              archMesimabetahalich { data { id } }
              archOpenMashaabim { data { id } }
              archMashabetahalich { data { id } }
              archMatanot { data { id } }
            } }
          }
        }
      }
    }
  }`,

  'meProfile': `query MeProfile($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data {
        id
        attributes {
          frd
          fblink
          twiterlink
          discordlink
          githublink
          githubLogin
          bio
          preferCards
          lang
          autoTranslate
          currency
          location { location_mode lat lng radius location_hint }
          machshirs { data { id attributes { jsoni } } }
          email
          noMail
          username nameLatin nameArabic nameCyrillic nameHebrew
          hervachti
          profilManualAlready
          profilePic { data { attributes { url formats } } }
          projects_1s { data { id attributes { projectName } } }
          skills { data { id attributes { skillName localizations { data { attributes { skillName } } } } } }
          sps(filters: { archived: { ne: true } }) { data { id attributes { name panui } } }
          tafkidims { data { id attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
          vallues { data { id attributes { valueName localizations { data { attributes { valueName } } } } } }
          work_ways { data { id attributes { workWayName localizations { data { attributes { workWayName } } } } } }
        }
      }
    }
  }`,

  // ── Code rikma — GitHub connection (PLAN_CODE_RIKMA S2) ───────────────────
  // Service token only (see qidsAccess.js): every input here is something
  // GitHub vouched for in /api/v1/github/*, never a client-supplied claim.

  'githubUserByGithubId': `query GithubUserByGithubId($githubId: String!) {
    usersPermissionsUsers(filters: { githubId: { eq: $githubId } }) {
      data { id }
    }
  }`,

  'githubLinkUser': `mutation GithubLinkUser(
    $uid: ID!
    $githubId: String
    $githubLogin: String
    $githubLinkedAt: DateTime
  ) {
    updateUsersPermissionsUser(id: $uid, data: {
      githubId: $githubId
      githubLogin: $githubLogin
      githubLinkedAt: $githubLinkedAt
    }) {
      data { id }
    }
  }`,

  'githubProjectMembers': `query GithubProjectMembers($pid: ID!) {
    project(id: $pid) {
      data { id attributes { user_1s { data { id } } } }
    }
  }`,

  // S3: an issue event names a repository by GitHub's numeric id; this is the
  // rikma it belongs to, the installation it must arrive through, and who
  // connected it (the fallback author of the task an issue becomes).
  'githubRepoByRepoId': `query GithubRepoByRepoId($repoId: String!) {
    projectRepos(filters: { repoId: { eq: $repoId } }, sort: ["id:asc"], pagination: { limit: 1 }) {
      data {
        id
        attributes {
          repoId owner name installationId status
          project { data { id } }
          connectedBy { data { id } }
        }
      }
    }
  }`,

  'githubUsersByGithubIds': `query GithubUsersByGithubIds($githubIds: [String]) {
    usersPermissionsUsers(filters: { githubId: { in: $githubIds } }, pagination: { limit: 100 }) {
      data { id attributes { githubId } }
    }
  }`,

  'githubReposByRepoIds': `query GithubReposByRepoIds($repoIds: [String]) {
    projectRepos(filters: { repoId: { in: $repoIds } }, pagination: { limit: 500 }) {
      data { id attributes { repoId status project { data { id } } } }
    }
  }`,

  'githubReposByInstallation': `query GithubReposByInstallation($installationId: String!) {
    projectRepos(filters: { installationId: { eq: $installationId } }, pagination: { limit: 500 }) {
      data { id attributes { repoId status project { data { id } } } }
    }
  }`,

  'githubProjectRepoById': `query GithubProjectRepoById($id: ID!) {
    projectRepo(id: $id) {
      data { id attributes { repoId status project { data { id } } } }
    }
  }`,

  'githubProjectRepos': `query GithubProjectRepos($pid: ID!) {
    projectRepos(
      filters: {
        project: { id: { eq: $pid } }
        or: [{ status: { null: true } }, { status: { ne: "removed" } }]
      }
      sort: ["owner:asc", "name:asc"]
      pagination: { limit: 200 }
    ) {
      data {
        id
        attributes {
          repoId owner name defaultBranch license isPrivate status installationId createdAt
          connectedBy { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        }
      }
    }
  }`,

  'githubCreateProjectRepo': `mutation GithubCreateProjectRepo(
    $project: ID
    $repoId: String!
    $owner: String!
    $name: String!
    $installationId: String
    $defaultBranch: String
    $license: String
    $isPrivate: Boolean
    $connectedBy: ID
  ) {
    createProjectRepo(data: {
      project: $project
      provider: github
      repoId: $repoId
      owner: $owner
      name: $name
      installationId: $installationId
      defaultBranch: $defaultBranch
      license: $license
      isPrivate: $isPrivate
      status: active
      connectedBy: $connectedBy
    }) {
      data { id }
    }
  }`,

  'githubUpdateProjectRepo': `mutation GithubUpdateProjectRepo(
    $id: ID!
    $project: ID
    $owner: String
    $name: String
    $installationId: String
    $defaultBranch: String
    $license: String
    $isPrivate: Boolean
    $status: ENUM_PROJECTREPO_STATUS
    $connectedBy: ID
  ) {
    updateProjectRepo(id: $id, data: {
      project: $project
      owner: $owner
      name: $name
      installationId: $installationId
      defaultBranch: $defaultBranch
      license: $license
      isPrivate: $isPrivate
      status: $status
      connectedBy: $connectedBy
    }) {
      data { id }
    }
  }`,

  // ── Code rikma — merged PRs and reviews as claimable work (S4) ────────────
  // Service token only. A claim reads which GitHub account a member linked,
  // their open missions in the rikma, and the hours already tagged with a
  // GitHub link, then files a timer that is never the mission's active one.

  'githubContributorsByGithubIds': `query GithubContributorsByGithubIds($githubIds: [String]) {
    usersPermissionsUsers(filters: { githubId: { in: $githubIds } }, pagination: { limit: 200 }) {
      data { id attributes { githubId username nameLatin nameArabic nameCyrillic nameHebrew } }
    }
  }`,

  'githubUserById': `query GithubUserById($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data { id attributes { githubId githubLogin } }
    }
  }`,

  'githubClaimMissions': `query GithubClaimMissions($pid: ID!, $uid: ID!) {
    mesimabetahaliches(
      filters: {
        and: [
          { project: { id: { eq: $pid } } }
          { users_permissions_user: { id: { eq: $uid } } }
          { finnished: { ne: true } }
          ${NOT_ARCHIVED}
        ]
      }
      pagination: { limit: 100 }
    ) {
      data { id attributes { name perhour } }
    }
  }`,

  'githubProjectLinkedTimers': `query GithubProjectLinkedTimers($pid: ID!) {
    timers(
      filters: { project: { id: { eq: $pid } }, saveLinks: { containsi: "github.com/" } }
      sort: ["updatedAt:desc"]
      pagination: { limit: 1000 }
    ) {
      data { id attributes { totalHours saved saveText saveLinks users_permissions_user { data { id } } } }
    }
  }`,

  'githubCreateClaimTimer': `mutation GithubCreateClaimTimer(
    $missionId: ID!
    $userId: ID!
    $projectId: ID!
    $start: DateTime!
    $rate: Float
    $timers: [ComponentNewTimesInput]
    $totalHours: Float
    $saveText: String
    $saveLinks: String
  ) {
    createTimer(data: {
      mesimabetahalich: $missionId
      users_permissions_user: $userId
      project: $projectId
      start: $start
      rate: $rate
      isActive: false
      saved: true
      totalHours: $totalHours
      timers: $timers
      saveText: $saveText
      saveLinks: $saveLinks
    }) {
      data { id }
    }
  }`,

  // S6: the README badge (/api/badge/<pid>.svg). Public facts only — the
  // partner count and the license the rikma's public page already shows.
  'badgeProject': `query BadgeProject($pid: ID!) {
    project(id: $pid) {
      data { id attributes { codeLicense user_1s { data { id } } } }
    }
  }`,

  // ── Match-suggestion engine (src/lib/server/matching/) ────────────────────
  // 200-208: server-side matching queries/mutations, executed with the service
  // token by StrapiClient. 209 is the lev page's clean pull of precomputed
  // suggestions (idL is replaced with the cookie id by /api/send).

  '200matchOpenMissionContext': `query MatchOpenMissionContext($omId: ID!) {
    openMission(id: $omId) {
      data {
        id
        attributes {
          name
          archived
          isglobal
          location { lat lng radius location_mode }
          project { data { id attributes { projectName } } }
          skills { data { id } }
          tafkidims { data { id } }
          work_ways { data { id } }
          usersNotRelevant { data { id } }
          rishon { data { id } }
          match_suggestions(pagination: { limit: 1000 }) {
            data { id attributes { user { data { id } } } }
          }
        }
      }
    }
  }`,

  '201matchCandidateUsers': `query MatchCandidateUsers($skillIds: [ID], $roleIds: [ID], $limit: Int) {
    usersPermissionsUsers(
      filters: { or: [
        { skills: { id: { in: $skillIds } } },
        { tafkidims: { id: { in: $roleIds } } }
      ] }
      pagination: { limit: $limit }
    ) {
      data {
        id
        attributes {
          username nameLatin nameArabic nameCyrillic nameHebrew
          email
          lang
          noMail
          location { lat lng radius location_mode }
          skills { data { id } }
          tafkidims { data { id } }
          work_ways { data { id } }
          declined { data { id } }
        }
      }
    }
  }`,

  '202matchUserContext': `query MatchUserContext($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data {
        id
        attributes {
          username nameLatin nameArabic nameCyrillic nameHebrew
          email
          lang
          noMail
          location { lat lng radius location_mode }
          skills { data { id } }
          tafkidims { data { id } }
          work_ways { data { id } }
          declined { data { id } }
          askeds { data { id } }
          sps(filters: { archived: { ne: true } }) {
            data { id attributes { mashaabim { data { id } } } }
          }
          match_suggestions(pagination: { limit: 1000 }) {
            data {
              id
              attributes {
                kind
                status
                open_mission { data { id } }
                open_mashaabim { data { id } }
              }
            }
          }
        }
      }
    }
  }`,

  '203matchOpenMissionsForUser': `query MatchOpenMissionsForUser($skillIds: [ID], $roleIds: [ID], $limit: Int) {
    openMissions(
      filters: { and: [
        { archived: { eq: false } },
        { or: [
          { skills: { id: { in: $skillIds } } },
          { tafkidims: { id: { in: $roleIds } } }
        ] }, ${NOT_ARCHIVED} ] }
      pagination: { limit: $limit }
      sort: ["createdAt:desc"]
    ) {
      data {
        id
        attributes {
          name
          location { lat lng radius location_mode }
          skills { data { id } }
          tafkidims { data { id } }
          work_ways { data { id } }
          project { data { id } }
        }
      }
    }
  }`,

  '204matchOpenMashaabimContext': `query MatchOpenMashaabimContext($omId: ID!) {
    openMashaabim(id: $omId) {
      data {
        id
        attributes {
          name
          archived
          location { lat lng radius location_mode }
          project { data { id attributes { projectName } } }
          mashaabim { data { id } }
          declinedsps { data { id } }
          # The requested window - the date gate in matching/engine.ts
          # (PLAN_RESOURCE_CALENDAR §7) compares it against each holder's
          # own sdate..fdate. Without it, matching had no time dimension.
          sqadualed
          sqadualedf
          kindOf
          match_suggestions(pagination: { limit: 1000 }) {
            data { id attributes { user { data { id } } } }
          }
        }
      }
    }
  }`,

  '205matchUsersByMashaabim': `query MatchUsersByMashaabim($mashId: ID!, $limit: Int) {
    usersPermissionsUsers(
      filters: { sps: { mashaabim: { id: { eq: $mashId } } } }
      pagination: { limit: $limit }
    ) {
      data {
        id
        attributes {
          username nameLatin nameArabic nameCyrillic nameHebrew
          email
          lang
          noMail
          location { lat lng radius location_mode }
          sps(filters: { archived: { ne: true } }) {
            data { id attributes {
              mashaabim { data { id } }
              # The holder's own offer window + kind, so the date gate can tell
              # "available in April" from "stopped offering this in 2024".
              # Sp spells its per-unit quantity "unit", not "hm".
              kindOf availability capacity unit sdate fdate panui
            } }
          }
        }
      }
    }
  }`,

  '206matchOpenMashaabimsForUser': `query MatchOpenMashaabimsForUser($mashIds: [ID], $limit: Int) {
    openMashaabims(
      filters: { and: [
        { archived: { eq: false } },
        { mashaabim: { id: { in: $mashIds } } }, ${NOT_ARCHIVED} ] }
      pagination: { limit: $limit }
    ) {
      data {
        id
        attributes {
          name
          location { lat lng radius location_mode }
          mashaabim { data { id } }
          project { data { id } }
          declinedsps { data { id } }
        }
      }
    }
  }`,

  '207createMatchSuggestion': `mutation CreateMatchSuggestion(
    $userId: ID!, $openMissionId: ID, $openMashaabimId: ID,
    $kind: ENUM_MATCHSUGGESTION_KIND!, $score: Int,
    $status: ENUM_MATCHSUGGESTION_STATUS, $source: ENUM_MATCHSUGGESTION_SOURCE,
    $matchedOn: JSON, $notifiedAt: DateTime
  ) {
    createMatchSuggestion(data: {
      user: $userId,
      open_mission: $openMissionId,
      open_mashaabim: $openMashaabimId,
      kind: $kind,
      score: $score,
      status: $status,
      source: $source,
      matchedOn: $matchedOn,
      notifiedAt: $notifiedAt
    }) {
      data { id }
    }
  }`,

  '208updateMatchSuggestion': `mutation UpdateMatchSuggestion($id: ID!, $status: ENUM_MATCHSUGGESTION_STATUS) {
    updateMatchSuggestion(id: $id, data: { status: $status }) {
      data { id }
    }
  }`,

  '209levMatchSuggestions': `query LevMatchSuggestions($idL: ID!) {
    matchSuggestions(
      filters: { and: [
        { user: { id: { eq: $idL } } },
        { status: { notIn: ["dismissed", "dateBlocked"] } },
        { kind: { eq: "mission" } },
        { open_mission: { archived: { eq: false } } },
        { or: [{ open_mission: { lifecycle: { null: true } } }, { open_mission: { lifecycle: { ne: "archived" } } }] }
      ] }
      pagination: { limit: 200 }
      sort: "score:desc"
    ) {
      data {
        id
        attributes {
          score
          status
          kind
          matchedOn
          open_mission {
            data {
              id
              attributes {
                location { location_mode lat lng radius location_hint }
                name
                descrip
                hearotMeyuchadot
                noofhours
                perhour
                baseRate
                stipendRate
                stipendCostShare
                stipendMode
                stipendFunder { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
                dates
                sqadualed
                iskvua
                source
                ratson { data { id attributes { name } } }
                maagad { data { id attributes { name } } }
                project {
                  data {
                    id
                    attributes {
                      projectName
                      restime
                      timeToP
                      user_1s { data { id } }
                      profilePic { data { attributes { url formats } } }
                    }
                  }
                }
                acts { data { id attributes { shem des } } }
                tafkidims { data { id attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
                skills { data { id attributes { skillName localizations { data { attributes { skillName } } } } } }
                work_ways { data { id attributes { workWayName localizations { data { attributes { workWayName } } } } } }
                ratson {
                  data { id attributes { name logo { data { attributes { url formats } } } } }
                }
              }
            }
          }
        }
      }
    }
  }`,

  '210findMatchSuggestionsByMission': `query FindMatchSuggestionsByMission($uid: ID!, $omId: ID!) {
    matchSuggestions(filters: { and: [
      { user: { id: { eq: $uid } } },
      { open_mission: { id: { eq: $omId } } }
    ] }) {
      data { id attributes { status } }
    }
  }`,

  '211findMatchSuggestionsByMashaabim': `query FindMatchSuggestionsByMashaabim($uid: ID!, $omashId: ID!) {
    matchSuggestions(filters: { and: [
      { user: { id: { eq: $uid } } },
      { open_mashaabim: { id: { eq: $omashId } } }
    ] }) {
      data { id attributes { status } }
    }
  }`,

  '213recentSuggestionEmailCounts': `query RecentSuggestionEmailCounts($uids: [ID], $since: DateTime) {
    matchSuggestions(
      filters: { and: [
        { user: { id: { in: $uids } } },
        { notifiedAt: { gte: $since } }
      ] }
      pagination: { limit: 1000 }
    ) {
      data { id attributes { user { data { id } } } }
    }
  }`,

  '212levResourceMatchSuggestions': `query LevResourceMatchSuggestions($idL: ID!) {
    matchSuggestions(
      filters: { and: [
        { user: { id: { eq: $idL } } },
        { status: { notIn: ["dismissed", "dateBlocked"] } },
        { kind: { eq: "resource" } },
        { open_mashaabim: { archived: { eq: false } } },
        { or: [{ open_mashaabim: { lifecycle: { null: true } } }, { open_mashaabim: { lifecycle: { ne: "archived" } } }] }
      ] }
      pagination: { limit: 200 }
      sort: "score:desc"
    ) {
      data {
        id
        attributes {
          score
          status
          kind
          matchedOn
          open_mashaabim {
            data {
              id
              attributes {
                location { location_mode lat lng radius location_hint }
                name
                descrip
                spnot
                kindOf
                price
                easy
                hm
                linkto
                sqadualed
                sqadualedf
                recurring
                cycleSize
                source
                ratson { data { id attributes { name } } }
                maagad { data { id attributes { name } } }
                mashaabim { data { id } }
                declinedsps { data { id } }
                project {
                  data {
                    id
                    attributes {
                      projectName
                      restime
                      user_1s { data { id } }
                      profilePic { data { attributes { url formats } } }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }`,

  // ── Self-nomination (PLAN_SELF_NOMINATION) ────────────────────────────────
  // A non-member proposes themselves to a rikma: they author the OpenMission /
  // OpenMashaabim (source:'selfNomination') and the existing candidacy machine
  // (Ask/Askm, negoGate, timegrama-on-first-member-vote) takes over.
  '214createSelfNomOpenMission': `mutation CreateSelfNomOpenMission(
    $projectId: ID!
    $missionId: ID!
    $name: String!
    $descrip: String
    $noofhours: Float
    $perhour: Float
    $hearotMeyuchadot: String
    $source: ENUM_OPENMISSION_SOURCE
    $publishedAt: DateTime!
  ) {
    createOpenMission(data: {
      project: $projectId
      mission: $missionId
      name: $name
      descrip: $descrip
      noofhours: $noofhours
      perhour: $perhour
      hearotMeyuchadot: $hearotMeyuchadot
      source: $source
      isRishon: false
      archived: false
      publishedAt: $publishedAt
    }) {
      data { id }
    }
  }`,

  '215createSelfNomOpenMashaabim': `mutation CreateSelfNomOpenMashaabim(
    $projectId: ID!
    $name: String!
    $descrip: String
    $spnot: String
    $price: Float
    $hm: Float
    $kindOf: ENUM_OPENMASHAABIM_KINDOF
    $recurring: Boolean
    $sqadualed: DateTime
    $sqadualedf: DateTime
    $source: ENUM_OPENMASHAABIM_SOURCE
    $publishedAt: DateTime!
  ) {
    createOpenMashaabim(data: {
      project: $projectId
      name: $name
      descrip: $descrip
      spnot: $spnot
      price: $price
      hm: $hm
      kindOf: $kindOf
      recurring: $recurring
      sqadualed: $sqadualed
      sqadualedf: $sqadualedf
      source: $source
      archived: false
      publishedAt: $publishedAt
    }) {
      data { id }
    }
  }`,

  '216getSelfNomMissionContext': `query GetSelfNomMissionContext($id: ID!) {
    openMission(id: $id) {
      data {
        id
        attributes {
          name
          source
          archived
          project {
            data {
              id
              attributes { projectName restime user_1s { data { id } } }
            }
          }
          asks(filters: { archived: { ne: true } }) {
            data { id attributes { users_permissions_user { data { id } } } }
          }
        }
      }
    }
  }`,

  '217getSelfNomMashaabimContext': `query GetSelfNomMashaabimContext($id: ID!) {
    openMashaabim(id: $id) {
      data {
        id
        attributes {
          name
          source
          archived
          project {
            data {
              id
              attributes { projectName restime user_1s { data { id } } }
            }
          }
          askms(filters: { archived: { ne: true } }) {
            data { id attributes { users_permissions_user { data { id } } } }
          }
        }
      }
    }
  }`,

  '218createSelfNomSp': `mutation CreateSelfNomSp(
    $name: String!
    $descrip: String
    $spnot: String
    $price: Float
    $unit: Float
    $kindOf: ENUM_SP_KINDOF
    $userId: ID!
    $publishedAt: DateTime!
  ) {
    createSp(data: {
      name: $name
      descrip: $descrip
      spnot: $spnot
      price: $price
      unit: $unit
      kindOf: $kindOf
      users_permissions_user: $userId
      publishedAt: $publishedAt
    }) {
      data { id }
    }
  }`,

  // Public support / home page (PLAN_VOLUNTEER_RIKMA §3): one shot that pulls
  // everything the coverage board needs. Served server-side (isSer), so it
  // works for unregistered visitors; the page itself only ever renders
  // aggregates of the money data, never per-member breakdowns.
  '213publicSupportPage': `query PublicSupportPage($id: ID!) {
    project(id: $id) {
      data {
        id
        attributes {
          projectName currencyCode
          publicDescription
          linkToWebsite
          githublink
          fblink
          discordlink
          twiterlink
          watsapplink
          city
          supportPage
          restime
          profilePic { data { attributes { url formats } } }
          vallues(pagination: { limit: 50 }) { data { attributes { valueName localizations { data { attributes { valueName } } } } } }
          user_1s(pagination: { limit: 100 }) { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
          matanotofs(filters: { and: [ { archived: { ne: true } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 100 }) {
            data { id attributes { name price pic { data { attributes { url formats } } } } }
          }
          open_missions(filters: { and: [{ archived: { eq: false } }, { or: [{ source: { null: true } }, { source: { ne: "selfNomination" } }] }, ${NOT_ARCHIVED} ] }, pagination: { limit: 200 }) {
            data {
              id
              attributes {
                name
                descrip
                noofhours
                perhour
                # The stipend the mission asks for (PLAN_STIPEND §13). Public on
                # purpose: "this mission needs someone to carry its person" is
                # exactly what a supporter is here to answer.
                stipendRate
                stipendCostShare
                stipendMode
                stipendFunder { data { id } }
                users { data { id } }
                skills { data { id attributes { skillName localizations { data { attributes { skillName } } } } } }
              }
            }
          }
          finnished_missions(pagination: { limit: 1000 }) {
            data { attributes { total noofhours perhour } }
          }
          sales(pagination: { limit: 1000 }) {
            data { attributes { in note holderStatus date matanot { data { id } } } }
          }
          halukas(pagination: { limit: 1000 }) {
            data { attributes { amount confirmed } }
          }
        }
      }
    }
  }`,

  // Volunteer-rikma (PLAN_VOLUNTEER_RIKMA §7): flip the support-page gate
  // (off · members · public). Any project member may toggle it.
  'updateProjectSupportPage': `mutation UpdateProjectSupportPage($id: ID!, $supportPage: ENUM_PROJECT_SUPPORTPAGE!) {
    updateProject(id: $id, data: { supportPage: $supportPage }) {
      data { id attributes { supportPage } }
    }
  }`,

  // Volunteer-rikma (§2.1): a donation is a Sale with NO linked product,
  // isDonation:true and a structured donation note (buildDonationNote).
  'createDonationSaleRecord': `mutation CreateDonationSaleRecord(
    $project: ID!,
    $users_permissions_user: ID!,
    $in: Float!,
    $date: DateTime!,
    $publishedAt: DateTime!,
    $note: String,
    $reporter: ID,
    $holderStatus: ENUM_SALE_HOLDERSTATUS
  ) {
    createSale(data: {
      project: $project,
      users_permissions_user: $users_permissions_user,
      in: $in,
      unit: 1,
      date: $date,
      publishedAt: $publishedAt,
      note: $note,
      reporter: $reporter,
      holderStatus: $holderStatus,
      isDonation: true
    }) {
      data {
        id
        attributes {
          in
          note
          holderStatus
          users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        }
      }
    }
  }`,

  // Volunteer-rikma (§2.2): a supporter's donation intent needs the rikma's
  // member list + restime so the coordinating notification/claim can target
  // the right people at the project's own pace.
  'donationProjectInfo': `query DonationProjectInfo($pid: ID!) {
    project(id: $pid) {
      data {
        id
        attributes {
          projectName
          restime
          currencyCode
          supportPage
          user_1s { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        }
      }
    }
  }`,

  // ── Planning boards (PLAN_PROJECT_PLANNING_BOARDS) ──────────────────────
  // Persistent, amorphous planning spaces for a rikma. A board is one
  // "direction"; its items are proposed missions/acts/resources that only
  // become real once a human approves them in the normal creation form.
  '285getProjectPlanBoards': `query GetProjectPlanBoards($pid: ID!) {
    projectPlanBoards(
      filters: { project: { id: { eq: $pid } }, status: { ne: "archived" } }
      pagination: { limit: 50 }
      sort: ["order:asc", "createdAt:desc"]
    ) {
      data { id attributes {
        title descrip rationale origin status sourceText revisionNote
        expandedAt order createdAt
        createdBy: creator { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        items(pagination: { limit: 100 }, sort: ["order:asc"]) {
          data { id attributes {
            kind name descrip imp status spec existingRef createdRef order
          } }
        }
      } }
    }
  }`,

  '286getPlanBoard': `query GetPlanBoard($id: ID!) {
    projectPlanBoard(id: $id) {
      data { id attributes {
        title descrip rationale origin status sourceText revisionNote
        ai_meta expandedAt order createdAt
        project { data { id attributes { projectName restime } } }
        createdBy: creator { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        items(pagination: { limit: 100 }, sort: ["order:asc"]) {
          data { id attributes {
            kind name descrip imp status spec existingRef createdRef order
          } }
        }
      } }
    }
  }`,

  '287createPlanBoard': `mutation CreatePlanBoard($title: String!, $descrip: String, $rationale: String, $origin: ENUM_PROJECTPLANBOARD_ORIGIN, $status: ENUM_PROJECTPLANBOARD_STATUS, $sourceText: String, $ai_meta: JSON, $order: Int, $projectId: ID, $userId: ID, $publishedAt: DateTime) {
    createProjectPlanBoard(data: {
      title: $title,
      descrip: $descrip,
      rationale: $rationale,
      origin: $origin,
      status: $status,
      sourceText: $sourceText,
      ai_meta: $ai_meta,
      order: $order,
      project: $projectId,
      creator: $userId,
      publishedAt: $publishedAt
    }) { data { id attributes { title status origin } } }
  }`,

  '288updatePlanBoard': `mutation UpdatePlanBoard($id: ID!, $data: ProjectPlanBoardInput!) {
    updateProjectPlanBoard(id: $id, data: $data) {
      data { id attributes { title status origin expandedAt } }
    }
  }`,

  '289createPlanItem': `mutation CreatePlanItem($kind: ENUM_PROJECTPLANITEM_KIND!, $name: String!, $descrip: String, $imp: ENUM_PROJECTPLANITEM_IMP, $status: ENUM_PROJECTPLANITEM_STATUS, $spec: JSON, $existingRef: JSON, $order: Int, $boardId: ID, $publishedAt: DateTime) {
    createProjectPlanItem(data: {
      kind: $kind,
      name: $name,
      descrip: $descrip,
      imp: $imp,
      status: $status,
      spec: $spec,
      existingRef: $existingRef,
      order: $order,
      board: $boardId,
      publishedAt: $publishedAt
    }) { data { id attributes { kind name status } } }
  }`,

  '290updatePlanItem': `mutation UpdatePlanItem($id: ID!, $data: ProjectPlanItemInput!) {
    updateProjectPlanItem(id: $id, data: $data) {
      data { id attributes { kind name imp status createdRef } }
    }
  }`,

  // The planning snapshot (PLAN_PROJECT_PLANNING_BOARDS §1.2). Everything the
  // planner needs *beyond* 49GetProjectById: what the rikma already has open
  // so a plan does not re-propose it, who holds which role so a chore can be
  // aimed at someone real, and the website to read when the description is too
  // thin to plan from. Deliberately a separate qid — the chat bot's per-turn
  // context must stay cheap, and this is only pulled for a planning run.
  '291getProjectPlanningContext': `query GetProjectPlanningContext($pid: ID!) {
    project(id: $pid) {
      data { id attributes {
        projectName publicDescription descripFor linkToWebsite
        open_mashaabims(filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 30 }) {
          data { id attributes { name kindOf price hm } }
        }
        mashabetahaliches(filters: { and: [ { finnished: { ne: true } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 30 }) {
          data { id attributes { name kindOf } }
        }
        mesimabetahaliches(filters: { and: [ { finnished: { ne: true } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 30 }) {
          data { id attributes {
            name
            users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
            tafkidims { data { id attributes { roleDescription } } }
          } }
        }
        tafkidims(pagination: { limit: 30 }) { data { id attributes { roleDescription } } }
        work_ways(pagination: { limit: 20 }) { data { id attributes { workWayName } } }
      } }
    }
  }`,

  // ── Chat / forum bootstrap (src/lib/stores/pendMisMes.js) ────────────────
  // These two replace the raw GraphQL strings initialForum() used to build by
  // hand. Raw queries are dev-only, so in production every chat fetch 403'd and
  // the whole forum subsystem never loaded for a logged-in user.
  //
  // `$idL` is resolved server-side from the `id` cookie (see +server.js), so
  // the caller cannot ask for another user's forums.
  '292initialForumAll': `query InitialForumAll($idL: ID!) {
    usersPermissionsUser(id: $idL) { data { attributes {
      username nameLatin nameArabic nameCyrillic nameHebrew
      profilePic { data { attributes { url formats } } }
      projects_1s { data { id attributes {
        projectName
        profilePic { data { attributes { url formats } } }
        forums { data { id attributes {
          subject spec done
          mesimabetahaliches { data { attributes { name } } }
          messages(filters: { archived: { ne: true } }) { data { id attributes {
            content when
            users_permissions_user { data { id attributes {
              username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } }
            } } }
          } } }
        } } }
      } } }
      halukasres { data { id attributes {
        amount
        usersend { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        userrecive { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        project { data { id attributes {
          projectName profilePic { data { attributes { url formats } } }
        } } }
        forum { data { id attributes {
          subject spec done
          messages(filters: { archived: { ne: true } }) { data { id attributes {
            content when
            users_permissions_user { data { id attributes {
              username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } }
            } } }
          } } }
        } } }
      } } }
      halukasend { data { id attributes {
        amount
        usersend { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        userrecive { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        recive_project { data { id attributes { projectName } } }
        project { data { id attributes {
          projectName profilePic { data { attributes { url formats } } }
        } } }
        forum { data { id attributes {
          subject spec done
          messages(filters: { archived: { ne: true } }) { data { id attributes {
            content when
            users_permissions_user { data { id attributes {
              username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } }
            } } }
          } } }
        } } }
      } } }
    } } }
  }`,

  '293initialForumByIds': `query InitialForumByIds($fids: [ID]) {
    forums(filters: { id: { in: $fids } }) { data { id attributes {
      subject spec done
      project { data { id attributes {
        projectName profilePic { data { attributes { url formats } } }
      } } }
      mesimabetahaliches { data { attributes { name } } }
      sheiruts { data { attributes { name } } }
      decisions(pagination: { limit: 5 }) { data { attributes { kind decisionName } } }
      messages(filters: { archived: { ne: true } }, sort: ["when:asc"]) { data { id attributes {
        content when
        users_permissions_user { data { id attributes {
          username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url formats } } }
        } } }
      } } }
    } } }
  }`,

  /**
   * Attach an act (מטלה) to the mission that was just created from it.
   *
   * `createMission` produces exactly one of three things depending on the
   * rikma's size and whether an assignee was named — a `pendm` (proposal
   * awaiting a vote), an `openMission`, or a `mesimabetahalich` — and `Act`
   * has a separate relation for each. Only the matching variable is supplied;
   * a GraphQL input-object field whose variable was not provided is dropped
   * from the coerced input, so the other two relations are left alone rather
   * than being cleared to null.
   *
   * Deliberately narrower than a general `updateAct`: this mutation cannot
   * touch `naasa`, `valiIshur`, `my` or any other lifecycle field.
   */
  '294linkActToMission': `mutation LinkActToMission($id: ID!, $pendm: ID, $openMission: ID, $mesimabetahaliches: [ID]) {
    updateAct(id: $id, data: {
      pendm: $pendm,
      open_mission: $openMission,
      mesimabetahaliches: $mesimabetahaliches
    }) { data { id attributes {
      shem
      pendm { data { id attributes { name } } }
      open_mission { data { id attributes { name } } }
      mesimabetahaliches { data { id attributes { name } } }
    } } }
  }`,


  // ── TIMEGRAMA phase 4.3 / 4.4 — sheirutpend + askwant ────────────────────
  // docs/inprogress/PLAN_TIMEGRAMA.md. Both kinds had a clock and no finalizer; these are
  // the reads/writes those finalizers and their client Actions need.

  /**
   * Everything the sheirutpend finalizer judges on: whether it is still open,
   * who the rikma's members are, and the votes in BOTH stores — `votes`
   * (relation, written by the addVote action) and `vots` (component, written by
   * the old raw-GraphQL client). A row can carry either.
   */
  '295getSheirutpendForFinalize': `query GetSheirutpendForFinalize($id: ID!) {
    sheirutpend(id: $id) {
      data {
        id
        attributes {
          archived
          appruved
          project { data { id attributes { projectName user_1s { data { id } } } } }
          sheirut { data { id attributes { name isApruved archived } } }
          users_permissions_user { data { id } }
          vots { what order why zman users_permissions_user { data { id } } }
          votes { data { id attributes { what order users_permissions_user { data { id } } } } }
        }
      }
    }
  }`,

  /**
   * A proposal to add a service to the rikma's catalogue. Distinct from
   * `71createSheirutpend`, which creates the *product request* shape
   * (price/quant/matanots) — this one only points at the service being proposed.
   */
  '296createSheirutpendProposal': `mutation CreateSheirutpendProposal($sheirut: ID!, $project: ID!, $userId: ID) {
    createSheirutpend(data: { sheirut: $sheirut, project: $project, users_permissions_user: $userId, archived: false, appruved: false }) {
      data { id }
    }
  }`,

  /**
   * Price quotes on a product request (docs/inprogress/PLAN_CONCIERGE_LOCAL_PROVIDERS.md
   * §6): the request, its `sheirutnego` rounds and the votes on them — what
   * src/lib/sheirut/quoteState.ts needs to say whose turn it is.
   */
  '360getSheirutpendQuote': `query GetSheirutpendQuote($id: ID!) {
    sheirutpend(id: $id) {
      data {
        id
        attributes {
          archived
          appruved
          price
          quant
          total
          startDate
          finnishDate
          users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          project { data { id attributes { projectName restime user_1s { data { id } } } } }
          forum { data { id } }
          sheirut { data { id attributes { isApruved archived } } }
          matanots { data { id attributes { name pricingMode } } }
          sheirutnegos(pagination: { limit: 100 }) {
            data { id attributes { price quant startDate finnishDate createdAt users_permissions_user { data { id } } } }
          }
          vots { what order users_permissions_user { data { id } } }
          votes(pagination: { limit: 200 }) {
            data { id attributes { what order users_permissions_user { data { id } } } }
          }
        }
      }
    }
  }`,

  '361createSheirutnego': `mutation CreateSheirutnego($sheirutpend: ID!, $price: Float, $quant: Float, $startDate: DateTime, $finnishDate: DateTime, $userId: ID!, $publishedAt: DateTime!) {
    createSheirutnego(data: {
      sheirutpend: $sheirutpend
      price: $price
      quant: $quant
      startDate: $startDate
      finnishDate: $finnishDate
      users_permissions_user: $userId
      isOriginal: false
      publishedAt: $publishedAt
    }) {
      data { id }
    }
  }`,

  '362getActiveTimegramaForSheirutpend': `query GetActiveTimegramaForSheirutpend($id: ID!) {
    timegramas(filters: { sheirutpend: { id: { eq: $id } }, done: { ne: true } }, sort: "id:desc", pagination: { limit: 1 }) {
      data { id attributes { date } }
    }
  }`,

  '297createTimegramaForSheirutpend': `mutation CreateTimegramaForSheirutpend($date: DateTime!, $sheirutpendId: ID!) {
    createTimegrama(data: { date: $date, done: false, whatami: "sheirutpend", sheirutpend: $sheirutpendId }) {
      data { id }
    }
  }`,

  /** The asker, the service, and the rikma that has to answer (D2). */
  '298getAskwantForFinalize': `query GetAskwantForFinalize($id: ID!) {
    askwant(id: $id) {
      data {
        id
        attributes {
          archived
          project { data { id attributes { projectName restime user_1s { data { id } } } } }
          sheirut { data { id attributes { name isApruved archived } } }
          users_permissions_user { data { id } }
          vots { what order why zman users_permissions_user { data { id } } }
          timegrama { data { id attributes { done date } } }
        }
      }
    }
  }`,

  '299createAskwant': `mutation CreateAskwant($sheirut: ID!, $project: ID!, $userId: ID!) {
    createAskwant(data: { sheirut: $sheirut, project: $project, users_permissions_user: $userId, archived: false }) {
      data { id }
    }
  }`,

  '300createTimegramaForAskwant': `mutation CreateTimegramaForAskwant($date: DateTime!, $askwantId: ID!) {
    createTimegrama(data: { date: $date, done: false, whatami: "askwant", askwant: $askwantId }) {
      data { id }
    }
  }`,

  '301updateAskwant': `mutation UpdateAskwant($id: ID!, $data: AskwantInput!) {
    updateAskwant(id: $id, data: $data) {
      data { id }
    }
  }`,

  /**
   * The subscription an approved askwant becomes: this member now receives this
   * service. `Sheirut.wants` is what the billing side reads.
   */
  '302createWant': `mutation CreateWant($sheirut: ID!, $userId: ID!, $starte: DateTime) {
    createWant(data: { sheirut: $sheirut, users_permissions_user: $userId, starte: $starte, appruved: true, archived: false }) {
      data { id }
    }
  }`,

  /**
   * Does this member already receive this service? The askwant finalizer writes
   * the Want before it archives the request, so a run that dies between the two
   * retries next time — without this check that retry would subscribe the same
   * person twice.
   */
  '303findWantForUser': `query FindWantForUser($sheirut: ID!, $userId: ID!) {
    wants(filters: { sheirut: { id: { eq: $sheirut } }, users_permissions_user: { id: { eq: $userId } } }, pagination: { limit: 5 }) {
      data { id attributes { archived appruved } }
    }
  }`,

  /**
   * Who has to answer, and how long they have. Both service actions read this
   * server-side rather than trusting a client-sent `restime` / member count —
   * those decide the deadline and whether a vote is needed at all.
   */
  '304getProjectMembersAndRestime': `query GetProjectMembersAndRestime($pid: ID!) {
    project(id: $pid) {
      data { id attributes { projectName restime user_1s { data { id } } } }
    }
  }`,

  /**
   * The signers' map (/api/love-map, shown on agreement.1lev1.com): how many
   * people signed per country. Public data, but it is read with the service
   * token because the caller is anonymous — no cookie, so
   * no user principal to run it as. `ListPlaces` is not a substitute; this one
   * needs the signer count. Both lists ask for everything: a list that names no
   * limit stops at 250, and there are more countries than that.
   */
  '305loveCountryAgreement': `query LoveCountryAgreement {
    cuntries(sort: "id:asc", pagination: { limit: -1 }) {
      data {
        id
        attributes { name free_people(pagination: { limit: -1 }) { data { id } } }
      }
    }
  }`,

  /**
   * The extra slices the chains board renders on top of its client data:
   * open resources, finished missions (the archive), and archived pendms.
   */
  '306moachChainsExtra': `query MoachChainsExtra($id: ID!) {
    project(id: $id) {
      data {
        attributes {
          open_mashaabims(filters: { archived: { ne: true } }) {
            data { id attributes { name descrip spnot createdAt price easy hm kindOf partofs { data { id } } } }
          }
          extraArchiveBmi: mesimabetahaliches(filters: { finnished: { eq: true } }) {
            data {
              id
              attributes {
                name status iskvua finnished howmanyhoursalready perhour hoursassinged createdAt start dates
                hearotMeyuchadot descrip admaticedai privatlinks publicklinks
                monter { monthStart hours isDone hoursDone }
                forums { data { id } }
                open_missions { data { id } }
                finiapruvals { data { id attributes { missname archived } } }
                tafkidims { data { id attributes { roleDescription localizations { data { attributes { roleDescription } } } } } }
                acts { data { id attributes { shem dateS hashivut naasa des dateF myIshur valiIshur status
                  my { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
                  vali { data { id } }
                  mesimabetahaliches { data { id } }
                } } }
                users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
              }
            }
          }
          extraArchivePm: pendms(filters: { archived: { eq: true } }) {
            data { id attributes { name descrip noofhours perhour createdAt } }
          }
        }
      }
    }
  }`,

  // ── The member's own income history (the /me/income page) ────────────────
  // Every haluka they received, with the rikma that sent it and the currency,
  // plus their finished missions — which are only here to date the *last work*
  // per rikma, so the page can separate "paid for what I just did" from money
  // that kept arriving long after. Confirmed/unconfirmed is returned as-is and
  // split client-side by `$lib/income/buildIncomeSeries` (an unconfirmed
  // transfer is reported as pending, never counted, and only once it is owed:
  // `ushar`).
  //
  // `uid` is pinned to the caller on the JWT path by a guard in guards.js — the
  // rows are one person's whole financial history and nobody else's business.
  '307myIncomeHistory': `query MyIncomeHistory($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data {
        id
        attributes {
          projects_1s(pagination: { limit: 200 }) { data { id } }
          halukasres(pagination: { limit: 500 }, sort: ["createdAt:asc"]) {
            data {
              id
              attributes {
                amount
                confirmed
                ushar
                createdAt
                isSiteShare
                recive_project { data { id } }
                matbea { data { id attributes { name simbol code } } }
                project { data { id attributes { projectName currencyCode } } }
              }
            }
          }
          finnished_missions(pagination: { limit: 500 }, sort: ["finish:desc"]) {
            data {
              id
              attributes {
                finish
                createdAt
                noofhours
                project { data { id attributes { projectName } } }
              }
            }
          }
        }
      }
    }
  }`,

  // ── UGC translation cache — the whole read path (PLAN_UGC_TRANSLATION §4.1) ─
  //
  // One batched read for every translatable string a loader already fetched. A
  // page load NEVER waits on a translation API: this is the only query the read
  // path is allowed to make, misses render the source text, and a crawler
  // walking /availableMission therefore cannot burn anyone's quota.
  //
  // Filtered on `hash` + `tgtLang` rather than on the composite `key`
  // (`${srcLang}.${tgtLang}.${hash}`) precisely because the reader does not know
  // the source language — that is what it is asking about. `hash` is the
  // indexed column for exactly this lookup; `key` still comes back so a caller
  // can see the pair it got.
  //
  // `source` is deliberately NOT selected: it is stored for the backfill worker
  // and for human repair, and shipping every original alongside every
  // translation would double the payload of every list page to no purpose.
  //
  // Read-only. Rows are written by the `cacheTranslations` action (P2), never
  // through /api/send.
  '312translationsByHash': `query TranslationsByHash($hashes: [String]!, $tgt: String!, $limit: Int = 300) {
    textTranslations(
      filters: { hash: { in: $hashes }, tgtLang: { eq: $tgt } }
      pagination: { limit: $limit }
    ) {
      data {
        id
        attributes {
          key
          hash
          srcLang
          tgtLang
          text
          mode
          engine
          quality
        }
      }
    }
  }`,

  // ── UGC translation cache — the write path (PLAN_UGC_TRANSLATION §5.4) ──────
  //
  // Reached ONLY through the `cacheTranslations` action, which runs them with
  // the admin token via StrapiClient. They are listed in qidsAccess as
  // serviceAdmin-only so that a client calling /api/send with either id is
  // refused by the static layer before anything else looks at it: a member who
  // could write this cache could put words in another member's mouth on every
  // page of the site.
  //
  // Existence check first, then create. A machine run never updates: the cache
  // is content-addressed, so the same key always means the same source string
  // and the same language pair — a second answer for it is not a correction, it
  // is a duplicate. Editing a source changes its hash, misses, and leaves the
  // old row unreferenced (§2.2). Promotion of a machine row to `reviewed` is
  // the `reviewTranslations` action, with its own qid (501).
  '313translationsByKeys': `query TranslationsByKeys($keys: [String]!, $limit: Int = 300) {
    textTranslations(filters: { key: { in: $keys } }, pagination: { limit: $limit }) {
      data {
        id
        attributes {
          key
          quality
          engine
          text
        }
      }
    }
  }`,

  // The one update there is: a row becomes, or stays, a person's word
  // (`reviewTranslations`). The key never changes, so nothing else does either.
  '501reviewTextTranslation': `mutation ReviewTextTranslation(
    $id: ID!
    $text: String!
    $engine: ENUM_TEXTTRANSLATION_ENGINE
    $quality: ENUM_TEXTTRANSLATION_QUALITY
  ) {
    updateTextTranslation(id: $id, data: { text: $text, engine: $engine, quality: $quality, model: null }) {
      data {
        id
      }
    }
  }`,

  '314createTextTranslation': `mutation CreateTextTranslation(
    $key: String!
    $hash: String!
    $srcLang: ENUM_TEXTTRANSLATION_SRCLANG!
    $tgtLang: ENUM_TEXTTRANSLATION_TGTLANG!
    $source: String
    $text: String
    $mode: ENUM_TEXTTRANSLATION_MODE
    $engine: ENUM_TEXTTRANSLATION_ENGINE
    $model: String
    $quality: ENUM_TEXTTRANSLATION_QUALITY
    $hits: Int
    $firstSeenOn: String
  ) {
    createTextTranslation(
      data: {
        key: $key
        hash: $hash
        srcLang: $srcLang
        tgtLang: $tgtLang
        source: $source
        text: $text
        mode: $mode
        engine: $engine
        model: $model
        quality: $quality
        hits: $hits
        firstSeenOn: $firstSeenOn
      }
    ) {
      data {
        id
        attributes {
          key
        }
      }
    }
  }`,

  // ── UGC translation backfill — the walker's corpus (PLAN_UGC_TRANSLATION §15) ─
  //
  // Deliberately NOT a reuse of 283discoverMissions. That query selects the
  // whole card — location, skills, roles, pictures, the source wish — and caps
  // at 500 with no page argument, because a directory renders one page. The
  // backfill walks the entire corpus a few hundred rows at a time, over days,
  // and every field it does not translate is bytes it pays for on every page
  // of every run.
  //
  // The FILTER is the part that matters and it is copied from 283 on purpose:
  // "reachable with no session" (§15.3.2) is defined by what the public
  // directory shows, not guessed. A mission the directory hides is reachable
  // only by direct link, and filling it would be spend with no reader.
  //
  // `hearotMeyuchadot` is here and not on 283 because the mission's own page
  // renders it and the card does not — one walk feeds both surfaces (§12).
  //
  // serviceAdmin-only: this is a batch job's query, and a member paging the
  // whole corpus through /api/send is not something to leave open.
  '315backfillMissions': `query BackfillMissions($page: Int = 1, $pageSize: Int = 200) {
    openMissions(
      filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }
      pagination: { page: $page, pageSize: $pageSize }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        name descrip hearotMeyuchadot updatedAt
        project { data { id attributes { projectName } } }
      } }
      meta { pagination { page pageSize pageCount total } }
    }
  }`,

  // The requested-resources corpus (P4 — /availiableResorce and each
  // resource's own page). Same reasoning as 315: the FILTER is 284's, copied on
  // purpose, and only the translated fields are selected. `project.id` is here
  // so the walker can drop the rikmot `hiddenProjects.ts` keeps off the
  // directories — the loader filters them, so the walker must too.
  '317backfillResources': `query BackfillResources($page: Int = 1, $pageSize: Int = 200) {
    openMashaabims(
      filters: { and: [ { archived: { eq: false } }, ${NOT_ARCHIVED} ] }
      pagination: { page: $page, pageSize: $pageSize }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        name descrip updatedAt
        project { data { id attributes { projectName } } }
      } }
      meta { pagination { page pageSize pageCount total } }
    }
  }`,

  // The rikma corpus (P4 — /project and /project/[id]). Unfiltered like 281,
  // because a rikma has no archive state of its own. The two relation slices
  // mirror 49GetProjectById exactly — the page renders the names of those
  // missions and products, so those are the strings its rows are keyed on:
  // open_missions with 49's filter (not archived, not a self-nomination),
  // matanotofs unfiltered, as 49 has it.
  '318backfillProjects': `query BackfillProjects($page: Int = 1, $pageSize: Int = 200) {
    projects(
      pagination: { page: $page, pageSize: $pageSize }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        projectName publicDescription updatedAt
        open_missions(filters: { and: [{ archived: { eq: false } }, { or: [{ source: { null: true } }, { source: { ne: "selfNomination" } }] }, ${NOT_ARCHIVED} ] }, pagination: { limit: 100 }) { data { id attributes { name } } }
        open_mashaabims(filters: { and: [{ archived: { ne: true } }, { or: [{ source: { null: true } }, { source: { ne: "selfNomination" } }] }, ${NOT_ARCHIVED} ] }, pagination: { limit: 60 }) { data { id attributes { name } } }
        matanotofs(pagination: { limit: 100 }) { data { id attributes { name } } }
      } }
      meta { pagination { page pageSize pageCount total } }
    }
  }`,

  // Rikmas that said whether their name is a brand or a description (§21).
  // Everyone else's name is judged by the engine.
  '590rikmaNameKinds': `query RikmaNameKinds($page: Int = 1, $pageSize: Int = 200) {
    projects(
      filters: { nameKind: { notNull: true } }
      pagination: { page: $page, pageSize: $pageSize }
      sort: "id:asc"
    ) {
      data { id attributes { projectName nameKind } }
    }
  }`,

  // The products corpus (P4 — /gift). 282's filter, including the seller's own
  // hideFromDiscovery opt-out: a product the directory hides is reachable only
  // by direct link, and filling it would be spend with no reader.
  '319backfillProducts': `query BackfillProducts($page: Int = 1, $pageSize: Int = 200) {
    matanots(
      filters: {
        and: [
          { or: [{ archived: { eq: false } }, { archived: { null: true } }] },
          ${NOT_ARCHIVED},
          { or: [{ hideFromDiscovery: { eq: false } }, { hideFromDiscovery: { null: true } }] }
        ]
      }
      pagination: { page: $page, pageSize: $pageSize }
      sort: "createdAt:desc"
    ) {
      data { id attributes {
        name origin updatedAt lat lng radius
        location { lat lng radius location_hint location_mode }
        projectcreates { data { id attributes { projectName location { lat lng radius location_hint location_mode } } } }
      } }
      meta { pagination { page pageSize pageCount total } }
    }
  }`,

  // What the backfill already has, for a set of hashes — the whole of its
  // idempotence (§8.1). Deliberately NOT 312translationsByHash: that one pins
  // one target locale, because a reader reads in one language. The worker fills
  // all five in a single request (§5.1), so what it needs to know is which of
  // the five each hash is missing.
  //
  // `text` and `source` are not selected. The worker only asks "is this pair
  // present", and pulling every original and every translation back for a few
  // hundred hashes would be megabytes to answer a set-membership question.
  '316translationCoverage': `query TranslationCoverage($hashes: [String]!, $limit: Int = 1500) {
    textTranslations(filters: { hash: { in: $hashes } }, pagination: { limit: $limit }) {
      data { id attributes { hash tgtLang } }
    }
  }`,

  // The shared catalog for /api/translate/vocab and the translation backfill
  // (PLAN_UGC_TRANSLATION §19). Default locale only: the name as it was typed is
  // the source string. Strapi's localizations come along so the good Hebrew ones
  // are imported as `reviewed` rows (`vocabImport.ts`).
  '482vocabSkills': `query VocabSkills($page: Int = 1, $pageSize: Int = 200) {
    skills(pagination: { page: $page, pageSize: $pageSize }, sort: "id:asc") {
      data { id attributes { skillName localizations { data { attributes { locale skillName } } } } }
      meta { pagination { page pageSize pageCount total } }
    }
  }`,
  '483vocabRoles': `query VocabRoles($page: Int = 1, $pageSize: Int = 200) {
    tafkidims(pagination: { page: $page, pageSize: $pageSize }, sort: "id:asc") {
      data { id attributes { roleDescription localizations { data { attributes { locale roleDescription } } } } }
      meta { pagination { page pageSize pageCount total } }
    }
  }`,
  '484vocabWorkWays': `query VocabWorkWays($page: Int = 1, $pageSize: Int = 200) {
    workWays(pagination: { page: $page, pageSize: $pageSize }, sort: "id:asc") {
      data { id attributes { workWayName localizations { data { attributes { locale workWayName } } } } }
      meta { pagination { page pageSize pageCount total } }
    }
  }`,
  '485vocabValues': `query VocabValues($page: Int = 1, $pageSize: Int = 200) {
    vallues(pagination: { page: $page, pageSize: $pageSize }, sort: "id:asc") {
      data { id attributes { valueName localizations { data { attributes { locale valueName } } } } }
      meta { pagination { page pageSize pageCount total } }
    }
  }`,
  '510vocabResources': `query VocabResources($page: Int = 1, $pageSize: Int = 200) {
    mashaabims(pagination: { page: $page, pageSize: $pageSize }, sort: "id:asc") {
      data { id attributes { name localizations { data { attributes { locale name } } } } }
      meta { pagination { page pageSize pageCount total } }
    }
  }`,

  // The discovery map's own corpus (PLAN_UGC_TRANSLATION §17.4) — 220 and 223
  // with pagination, filtered exactly as the map layer is, so the walker runs
  // the map's own normalizers on them. serviceAdmin only.
  '486backfillRatsons': `query BackfillRatsons($page: Int = 1, $pageSize: Int = 200) {
    ratsons(
      filters: {
        and: [
          { status_ratson: { in: ["open", "matching"] } }
          { access_mode: { ne: "personal" } }
          { or: [{ allowJoin: { eq: true } }, { joinKind: { notIn: ["solo"] } }] }
        ]
      }
      pagination: { page: $page, pageSize: $pageSize }
      sort: "createdAt:desc"
    ) {
      data { id attributes { name isOnline lat lng radius location_hint } }
      meta { pagination { page pageSize pageCount total } }
    }
  }`,
  '487backfillMaagadim': `query BackfillMaagadim($page: Int = 1, $pageSize: Int = 200) {
    maagads(
      filters: { status_maagad: { in: ["forming", "visible", "offered"] } }
      pagination: { page: $page, pageSize: $pageSize }
      sort: "id:asc"
    ) {
      data { id attributes {
        name scope lat lng radius
        offers(filters: { status_offer: { eq: "open" } }) { data { id attributes { title } } }
      } }
      meta { pagination { page pageSize pageCount total } }
    }
  }`,

  // PLAN_MCP_TOOLS_V2 M1/M2 — what an external agent needs to know about a rikma
  // before it plans anything: identity, links, members (usernames only), and the
  // titles of what is open or running. Service path only: the MCP guard checks
  // key scope + membership first, and the tool strips the private half for a
  // non-member.
  '320mcpProjectDetails': `query McpProjectDetails($pid: ID!) {
    project(id: $pid) {
      data {
        id
        attributes {
          projectName currencyCode publicDescription descripFor city spirit joinPolicy restime createdAt
          codeLicense codeLicenseOpenYears
          linkToWebsite githublink drivelink discordlink fblink twiterlink watsapplink
          vallues { data { id attributes { valueName localizations { data { attributes { valueName } } } } } }
          user_1s { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
          tafkidims { data { id attributes { roleDescription } } }
          open_missions(filters: { and: [{ archived: { eq: false } }, { or: [{ source: { null: true } }, { source: { ne: "selfNomination" } }] }, ${NOT_ARCHIVED} ] }, pagination: { limit: 100 }) { data { id attributes { name noofhours perhour baseRate } } }
          mesimabetahaliches(filters: { and: [ { finnished: { ne: true } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 100 }) { data { id attributes { name hoursassinged perhour baseRate users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } } } }
          open_mashaabims(filters: { and: [ { archived: { ne: true } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 100 }) { data { id attributes { name kindOf price easy } } }
          mashabetahaliches(filters: { and: [ { finnished: { ne: true } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 100 }) { data { id attributes { name kindOf users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } } } }
          matanotofs(pagination: { limit: 100 }) { data { id attributes { name price } } }
        }
      }
    }
  }`,

  // PLAN_MCP_TOOLS_V2 M3 — a rikma's pulse as counts only, no per-member money.
  // `limit: 1` + meta.total is the cheap count; the two 500-row pulls sum hours.
  '321mcpProjectStats': `query McpProjectStats($pid: ID!, $since: DateTime!) {
    project(id: $pid) { data { id attributes { projectName user_1s(pagination: { limit: 500 }) { data { id } } } } }
    openMissions(filters: { and: [ { project: { id: { eq: $pid } } }, { archived: { eq: false } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 1 }) { meta { pagination { total } } }
    inProgress: mesimabetahaliches(filters: { and: [ { project: { id: { eq: $pid } } }, { finnished: { ne: true } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 1 }) { meta { pagination { total } } }
    openResources: openMashaabims(filters: { and: [ { project: { id: { eq: $pid } } }, { archived: { ne: true } }, ${NOT_ARCHIVED} ] }, pagination: { limit: 1 }) { meta { pagination { total } } }
    openDecisions: decisions(filters: { projects: { id: { eq: $pid } }, archived: { eq: false } }, pagination: { limit: 1 }) { meta { pagination { total } } }
    activeTimers: timers(filters: { project: { id: { eq: $pid } }, isActive: { eq: true } }, pagination: { limit: 1 }) { meta { pagination { total } } }
    finishedRecent: finnishedMissions(filters: { project: { id: { eq: $pid } }, createdAt: { gte: $since } }, sort: "createdAt:desc", pagination: { limit: 500 }) {
      meta { pagination { total } }
      data { attributes { noofhours createdAt } }
    }
    savedRecent: timers(filters: { project: { id: { eq: $pid } }, saved: { eq: true }, updatedAt: { gte: $since } }, sort: "updatedAt:desc", pagination: { limit: 500 }) {
      data { attributes { totalHours updatedAt } }
    }
    lastDecision: decisions(filters: { projects: { id: { eq: $pid } } }, sort: "createdAt:desc", pagination: { limit: 1 }) { data { attributes { createdAt } } }
    lastTimer: timers(filters: { project: { id: { eq: $pid } } }, sort: "updatedAt:desc", pagination: { limit: 1 }) { data { attributes { updatedAt } } }
  }`,

  // The rikma's shared library — documents, images and links
  // (docs/inprogress/PLAN_RIKMA_SHARED_INFO.md §3.1, stage 1).
  //
  // Members-only: a project id proves nothing about the caller, so this qid
  // carries a PRE guard in guards.js exactly like 310projectResourceOccupancy.
  //
  // `archived` is the soft delete, and it is filtered the NULL-safe way — a
  // bare `{ ne: true }` drops every row written before the column had a value,
  // which in SQL is every legacy row. Same idiom as NOT_ARCHIVED above.
  '325projectSpaceDocs': `query ProjectSpaceDocs($pid: ID!) {
    project(id: $pid) {
      data { id attributes {
        projectName
        drivelink
        space_docs(
          filters: { or: [{ archived: { null: true } }, { archived: { eq: false } }] }
          pagination: { limit: 300 }
          sort: "createdAt:desc"
        ) {
          data { id attributes {
            name note kind url folder archived createdAt updatedAt
            storageKey fileName mime size sha256
            file { data { id attributes { url name mime size ext formats } } }
            uploadedBy { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew profilePic { data { attributes { url } } } } } }
          } }
        }
      } }
    }
  }`,

  // The links a rikma named itself (src/lib/rikmaLinks): a library row of kind
  // `link`, with where it is shown and its picture. Two queries on purpose, so
  // the public page cannot receive a members' link even by mistake. Apart from
  // 325 because `showTo` is new: until 1.0b has it, only these two fail.
  'rikmaLinks': `query RikmaLinks($pid: ID!) {
    spaceDocs(
      filters: { project: { id: { eq: $pid } }, kind: { eq: "link" }, or: [{ archived: { null: true } }, { archived: { eq: false } }] }
      pagination: { limit: 300 }
      sort: "createdAt:asc"
    ) { data { id attributes { name url showTo file { data { attributes { url formats } } } } } }
  }`,
  'rikmaPublicLinks': `query RikmaPublicLinks($pid: ID!) {
    spaceDocs(
      filters: { project: { id: { eq: $pid } }, kind: { eq: "link" }, showTo: { eq: "public" }, or: [{ archived: { null: true } }, { archived: { eq: false } }] }
      pagination: { limit: 100 }
      sort: "createdAt:asc"
    ) { data { id attributes { name url showTo file { data { attributes { url formats } } } } } }
  }`,

  // Ivory Tower (the sister argument-map site) records the work a branch led to
  // in a rikma — the pendm it proposed or the open mission it opened — and asks
  // here, as the member, where that work stands now. Read through the project so
  // only that rikma's rows can come back, and members-only (PRE guard in
  // guards.js). States only: no descriptions, votes, people or money.
  'ivoryWorkStatus': `query IvoryWorkStatus($pid: ID!, $pmIds: [ID], $omIds: [ID]) {
    project(id: $pid) {
      data { id attributes {
        pendms(filters: { id: { in: $pmIds } }, pagination: { limit: 100 }) {
          data { id attributes {
            archived
            open_mission { data { id attributes { archived lifecycle mesimabetahaliches(pagination: { limit: 1 }) { data { id } } } } }
          } }
        }
        open_missions(filters: { id: { in: $omIds } }, pagination: { limit: 100 }) {
          data { id attributes { archived lifecycle mesimabetahaliches(pagination: { limit: 1 }) { data { id } } } }
        }
      } }
    }
  }`,

  // One library entry plus the members of the rikma that owns it — what the
  // serve endpoint (/api/v1/space-docs/[id]/file) needs to decide, in one
  // round trip, whether the caller may have a signed URL for it.
  // serviceAdmin only: it answers for any doc id, and the membership decision
  // is made by the endpoint against locals.uid, never by the client.
  '326spaceDocForServe': `query SpaceDocForServe($id: ID!) {
    spaceDoc(id: $id) {
      data { id attributes {
        kind archived storageKey fileName mime url
        file { data { attributes { url name mime } } }
        project { data { id attributes { user_1s { data { id } } } } }
      } }
    }
  }`,

  // PLAN_MCP_TOOLS_V2 M5 — cross-rikma search, for the caller only.
  //
  // Membership is part of every filter (`project: { user_1s: { id: { eq: $uid } } }`),
  // so the query itself cannot return a rikma the caller is not in — the tool
  // does not have to be trusted to filter afterwards. Public material is not
  // here on purpose: that is searchCatalogTool.
  '324mcpSearchMine': `query McpSearchMine($uid: ID!, $q: String!, $limit: Int = 10) {
    rikmas: projects(
      filters: { user_1s: { id: { eq: $uid } }, or: [{ projectName: { containsi: $q } }, { publicDescription: { containsi: $q } }, { descripFor: { containsi: $q } }] }
      pagination: { limit: $limit }
    ) { data { id attributes { projectName publicDescription } } }

    openMissions(
      filters: { and: [ { project: { user_1s: { id: { eq: $uid } } } }, { archived: { eq: false } }, ${NOT_ARCHIVED}, { or: [{ name: { containsi: $q } }, { descrip: { containsi: $q } }] } ] }
      sort: ["createdAt:desc"]
      pagination: { limit: $limit }
    ) { data { id attributes { name descrip project { data { id attributes { projectName } } } } } }

    missionsInProgress: mesimabetahaliches(
      filters: { and: [ { project: { user_1s: { id: { eq: $uid } } } }, { finnished: { ne: true } }, ${NOT_ARCHIVED}, { or: [{ name: { containsi: $q } }, { descrip: { containsi: $q } }] } ] }
      sort: ["updatedAt:desc"]
      pagination: { limit: $limit }
    ) { data { id attributes { name descrip project { data { id attributes { projectName } } } users_permissions_user { data { attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } } } }

    acts(
      filters: { and: [ { project: { user_1s: { id: { eq: $uid } } } }, { or: [{ shem: { containsi: $q } }, { des: { containsi: $q } }] } ] }
      sort: ["createdAt:desc"]
      pagination: { limit: $limit }
    ) { data { id attributes { shem des naasa project { data { id attributes { projectName } } } } } }

    openResources: openMashaabims(
      filters: { and: [ { project: { user_1s: { id: { eq: $uid } } } }, { archived: { ne: true } }, ${NOT_ARCHIVED}, { or: [{ name: { containsi: $q } }, { descrip: { containsi: $q } }] } ] }
      sort: ["createdAt:desc"]
      pagination: { limit: $limit }
    ) { data { id attributes { name descrip kindOf project { data { id attributes { projectName } } } } } }

    resourcesInProgress: mashabetahaliches(
      filters: { and: [ { project: { user_1s: { id: { eq: $uid } } } }, { finnished: { ne: true } }, ${NOT_ARCHIVED}, { or: [{ name: { containsi: $q } }, { descrip: { containsi: $q } }] } ] }
      pagination: { limit: $limit }
    ) { data { id attributes { name descrip kindOf project { data { id attributes { projectName } } } } } }

    products: matanots(
      filters: { and: [ { projectcreates: { user_1s: { id: { eq: $uid } } } }, { archived: { ne: true } }, ${NOT_ARCHIVED}, { or: [{ name: { containsi: $q } }, { desc: { containsi: $q } }] } ] }
      pagination: { limit: $limit }
    ) { data { id attributes { name desc price projectcreates { data { id attributes { projectName } } } } } }
  }`,

  // A mission's timeline (PLAN_RIKMA_TIMELINE_CHAT §3.2) from whichever stage its
  // conversation hangs on. Bounded by one mission's chain, never by the rikma,
  // and with no message bodies — those are paged by `timelineForumMessages`.
  // Service-only: getSubjectTimeline reads them after its own membership rule.
  'timelineMissionByProgress': `query TimelineMissionByProgress($id: ID!, $pid: ID!) {
    project(id: $pid) { data { ...TimelineProject } }
    mesimabetahalich(id: $id) { data { ...TimelineMission
      attributes { open_missions { data { ...TimelineOpenMission attributes { pendm { data { ...TimelinePendm } } } } } }
    } }
  }${TIMELINE_FRAGMENTS}`,
  'timelineMissionByOpen': `query TimelineMissionByOpen($id: ID!, $pid: ID!) {
    project(id: $pid) { data { ...TimelineProject } }
    openMission(id: $id) { data { ...TimelineOpenMission
      attributes { pendm { data { ...TimelinePendm } } mesimabetahaliches { data { ...TimelineMission } } }
    } }
  }${TIMELINE_FRAGMENTS}`,
  'timelineMissionByProposal': `query TimelineMissionByProposal($id: ID!, $pid: ID!) {
    project(id: $pid) { data { ...TimelineProject } }
    pendm(id: $id) { data { ...TimelinePendm
      attributes { open_mission { data { ...TimelineOpenMission
        attributes { mesimabetahaliches { data { ...TimelineMission } } }
      } } }
    } }
  }${TIMELINE_FRAGMENTS}`,

  // One page of messages across a subject's conversations, newest first, next to
  // what says who may read each of them. The action drops a page that holds a
  // conversation closed to the reader, so both have to come from one read.
  // Ids only: `participantIdsForForum` needs nothing else.
  'timelineForumMessages': `query TimelineForumMessages($pid: ID!, $fids: [ID]!, $filters: MessageFiltersInput!, $limit: Int!) {
    project(id: $pid) { data { id attributes { user_1s(pagination: { limit: 500 }) { data { id } } } } }
    forums(filters: { id: { in: $fids } }, pagination: { limit: 500 }) {
      data {
        id
        attributes {
          subject
          project { data { id } }
          ratson { data { id attributes { users_permissions_users { data { id } } } } }
          ratson_proposal { data { id attributes {
            ratson { data { id attributes { users_permissions_users { data { id } } } } }
            proposer_users { data { id } }
          } } }
          haluka { data { id attributes { usersend { data { id } } userrecive { data { id } } project { data { id } } } } }
          pgisha { data { id attributes { pgishausers { data { id attributes { users_permissions_user { data { id } } } } } } } }
          asks { data { id attributes { users_permissions_user { data { id } } project { data { id } } } } }
          sheiruts { data { id attributes { users_permissions_users { data { id } } project { data { id } } } } }
          sheirutpend { data { id attributes { users_permissions_user { data { id } } project { data { id } } } } }
          mesimabetahaliches { data { id attributes { project { data { id } } } } }
          decisions(pagination: { limit: 5 }) { data { id attributes {
            kind
            sale { data { id attributes { reporter { data { id } } users_permissions_user { data { id } } } } }
          } } }
        }
      }
    }
    messages(filters: $filters, sort: ["when:desc", "id:desc"], pagination: { limit: $limit }) {
      data {
        id
        attributes {
          content when guestName
          forum { data { id } }
          users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        }
      }
    }
  }`,

  // PLAN_MCP_TOOLS_V2 M4b — the rikma general forum, looked up by its stable
  // subject so "ensure" never creates a second one.
  // The conversation of a mission in progress, if it has one (ensureMissionForum):
  // the oldest, which is the one the mission page opens (`forums.data[0]`).
  'missionForumOf': `query MissionForumOf($mbId: ID!) {
    forums(filters: { mesimabetahaliches: { id: { eq: $mbId } } }, sort: "id:asc", pagination: { limit: 1 }) {
      data { id }
    }
  }`,

  '323projectGeneralForum': `query ProjectGeneralForum($pid: ID!, $subject: String!) {
    forums(filters: { project: { id: { eq: $pid } }, subject: { eq: $subject } }, sort: ["id:asc"], pagination: { limit: 1 }) {
      data { id attributes { subject } }
    }
  }`,

  // PLAN_MCP_TOOLS_V2 M7 — the supplier side of the concierge: every proposal
  // this member is the proposer of, which is what a wisher's request to them
  // becomes (`requestWishMission` / `requestWishResource` create it).
  '322mcpMyWishOffers': `query McpMyWishOffers($uid: ID!) {
    ratsonProposals(
      filters: { proposer_users: { id: { eq: $uid } } }
      sort: ["createdAt:desc"]
      pagination: { limit: 50 }
    ) {
      data {
        id
        attributes {
          kind
          status_proposal
          total_price
          createdAt
          ratson { data { id attributes { name desc status_ratson fulfilled } } }
          project { data { id attributes { projectName } } }
          matanot { data { id attributes { name } } }
          open_mission { data { id attributes { name } } }
        }
      }
    }
  }`,

  /* ─────────────────────────────────────────────────────────────────────
   * Public read API — a rikma's catalog (PLAN_HEADLESS_PRODUCTS_API,
   * Phase 0/1).
   *
   * Read exclusively by src/lib/server/apiPublic/* with the ADMIN token via
   * strapiClient.execute — they never travel through /api/send, hence
   * serviceAdmin-only in qidsAccess.
   *
   * The projection is NOT decided here. These queries fetch the raw row; the
   * DTO is built by $lib/server/apiPublic/dto.ts, field by field, from a
   * whitelist. That inversion is the whole point (§5.3): a new field on
   * Matanot stays internal until the projector learns it on purpose, instead
   * of appearing in a public payload the day it is added.
   * ───────────────────────────────────────────────────────────────────── */

  // The catalog of ONE rikma, filtered/sorted/paginated. The filter arrives as
  // a variable (`MatanotFiltersInput`) because the tenant rule and the derived
  // `status` rule are composed in one place in JS — three GraphQL strings that
  // each spell the visibility rule is three chances to spell it differently.
  // `meta.pagination` is what makes total/pages honest without a count query.
  'rikmaApiProducts': `query RikmaApiProducts($filters: MatanotFiltersInput, $sort: [String], $page: Int, $pageSize: Int) {
    matanots(filters: $filters, sort: $sort, pagination: { page: $page, pageSize: $pageSize }) {
      data { id attributes { ${API_PRODUCT_ATTRS} } }
      meta { pagination { page pageCount pageSize total } }
    }
  }`,

  // One product **of this rikma**: the project filter is part of the query, so
  // a product that belongs to another rikma returns no row at all — the 404
  // for a foreign product is enforced here, not by a hopeful `if` afterwards.
  'rikmaApiProduct': `query RikmaApiProduct($pid: ID!, $productId: ID!) {
    matanots(
      filters: { and: [ { id: { eq: $productId } }, { projectcreates: { id: { eq: $pid } } } ] }
      sort: ["id:asc"]
      pagination: { limit: 1 }
    ) {
      data { id attributes { ${API_PRODUCT_ATTRS} } }
    }
  }`,

  // The categories that have products here, with those products' categories so
  // the counts can be computed without one query per category. id-only rows:
  // cheap enough to cache, and facets over a big shop are P1 (§4.10).
  'rikmaApiCategories': `query RikmaApiCategories($filters: MatanotFiltersInput) {
    matanots(filters: $filters, pagination: { limit: -1 }) {
      data { id attributes { categories { data { id attributes { name } } } } }
    }
  }`,

  // The rikma line every response starts with (id, slug, name). Also the
  // existence check for an id-addressed request.
  'rikmaApiRef': `query RikmaApiRef($pid: ID!) {
    project(id: $pid) {
      data { id attributes { projectName slug } }
    }
  }`,

  // The profile (`GET /api/v1/r/{rikma}`) — includes `look`, which §5.3 keeps
  // off the list responses because it is identical in every row.
  'rikmaApiProject': `query RikmaApiProject($pid: ID!) {
    project(id: $pid) {
      data { id attributes {
        projectName publicDescription city currencyCode supportPage
        location { lat lng radius location_hint location_mode }
        look
      } }
    }
  }`,

  // The key owner's display name, for GET /api/v1/me. Deliberately separate
  // from the api-key query in $lib/server/apiKeys.ts: that query fails closed
  // (an unreadable field refuses every key on the deployment), and a missing
  // display name must not do that.
  'rikmaApiUserName': `query RikmaApiUserName($uid: ID!) {
    usersPermissionsUser(id: $uid) { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
  }`,

  /* ─────────────────────────────────────────────────────────────────────
   * The shop layer — variants, gallery, aggregates
   * (PLAN_SHOP_CUSTOMER_EXPERIENCE §6.8).
   *
   * These are asked **separately** from `rikmaApiProducts` on purpose: they
   * select columns that live in `1.0b`'s shop schema, and a GraphQL field
   * that does not exist fails the whole query. Keeping them apart is what lets
   * the API be deployed before the schema and serve exactly today's payload
   * until the columns land (catalog.ts `shopSchemaLive`).
   * ───────────────────────────────────────────────────────────────────── */

  // Is the shop schema there? `hasVariants` is the cheapest field that exists
  // if and only if the shop schema was deployed. One row is enough.
  'rikmaApiShopSchema': `query RikmaApiShopSchema {
    matanots(sort: ["id:asc"], pagination: { limit: 1 }) { data { id attributes { hasVariants } } }
  }`,

  // Gallery, denormalized aggregates, options, unit, delivery — for the
  // products of one page (or one product).
  'rikmaApiShopAttrs': `query RikmaApiShopAttrs($pid: ID!, $ids: [ID]) {
    matanots(
      filters: { and: [ { projectcreates: { id: { eq: $pid } } }, { id: { in: $ids } } ] }
      pagination: { limit: ${SHOP_ATTRS_LIMIT} }
    ) {
      data { id attributes {
        hasVariants priceMin priceMax stockTotal variantAxes
        unit minOrder maxOrder leadTimeHours attributes deliveryOptions externalKey
        pics { data { attributes { url alternativeText formats } } }
        options { data { id attributes {
          key name position
          values { value label position hex image { data { attributes { url alternativeText formats } } } }
        } } }
      } }
    }
  }`,

  // The option vocabulary of one rikma (`GET /options`, §5.3): the axes the
  // merchant declared, their values, and the display order. `image` and `hex`
  // are what makes a swatch a swatch.
  'rikmaApiOptions': `query RikmaApiOptions($pid: ID!) {
    productOptions(
      filters: { and: [ { project: { id: { eq: $pid } } }, { active: { eq: true } } ] }
      pagination: { limit: ${SHOP_ATTRS_LIMIT} }
    ) {
      data { id attributes {
        key name position
        values { value label position hex image { data { attributes { url alternativeText formats } } } }
      } }
    }
  }`,

  // Per-product option pairs, through the product → variants relation. Used
  // only to count "how many products have size M" for `GET /options`; the
  // visibility filter is the same `MatanotFiltersInput` as the catalog, so a
  // count cannot be counted from a draft.
  'rikmaApiShopAxes': `query RikmaApiShopAxes($filters: MatanotFiltersInput) {
    matanots(filters: $filters, pagination: { limit: ${SHOP_VARIANTS_LIMIT} }) {
      data { id attributes { variants { data { id attributes { optionValues active } } } } }
    }
  }`,

  // The variant rows themselves, grouped by product in JS. Asked only for a
  // detail call or `?expand=variants` (§5.1/§4.2): a grid does not need
  // twelve SKU rows per card.
  'rikmaApiShopVariants': `query RikmaApiShopVariants($pid: ID!, $ids: [ID]) {
    productVariants(
      filters: { and: [ { project: { id: { eq: $pid } } }, { matanot: { id: { in: $ids } } } ] }
      pagination: { limit: ${SHOP_VARIANTS_LIMIT} }
    ) {
      data { id attributes {
        sku name axisKey optionValues price compareAtPrice quant active position externalKey
        matanot { data { id } }
        pics { data { attributes { url alternativeText formats } } }
      } }
    }
  }`,

  /* ─────────────────────────────────────────────────────────────────────
   * Paid orders (PLAN_SHOP_CUSTOMER_EXPERIENCE §3.3, §5.4 — S3)
   *
   * Written by the `createPaidOrder` action and read by `POST/GET /orders`
   * with the admin token; never through /api/send, hence serviceAdmin-only.
   * Every row is fenced to the key's rikma *in the query*: a product, variant
   * or order of another rikma comes back as no row at all.
   * ───────────────────────────────────────────────────────────────────── */

  // The rikma's currency (an order without `currency` is in it) and name.
  'ordersApiProject': `query OrdersApiProject($pid: ID!) {
    project(id: $pid) { data { id attributes { projectName currencyCode } } }
  }`,

  // The products an order names — everything `planOrder` decides with.
  'ordersApiProducts': `query OrdersApiProducts($pid: ID!, $ids: [ID]) {
    matanots(
      filters: { and: [ { projectcreates: { id: { eq: $pid } } }, { id: { in: $ids } } ] }
      pagination: { limit: 100 }
    ) {
      data { id attributes {
        name price pricingMode quant kindOf
        status_of_voting archived lifecycle
        hasVariants minOrder maxOrder leadTimeHours
        pic { data { attributes { url alternativeText formats } } }
      } }
    }
  }`,

  // The variants an order names, with the product they belong to.
  'ordersApiVariants': `query OrdersApiVariants($pid: ID!, $ids: [ID]) {
    productVariants(
      filters: { and: [ { project: { id: { eq: $pid } } }, { id: { in: $ids } } ] }
      pagination: { limit: 100 }
    ) {
      data { id attributes {
        sku name optionValues price quant active
        matanot { data { id } }
        pics { data { attributes { url alternativeText formats } } }
      } }
    }
  }`,

  // Are the order columns the orders API reads deployed (`displayNumber`)?
  // A missing field fails validation; an empty table answers `[]` (catalog.ts
  // `ordersSchemaLive`).
  'rikmaApiOrdersSchema': `query RikmaApiOrdersSchema {
    orders(sort: ["id:asc"], pagination: { limit: 1 }) { data { id attributes { displayNumber } } }
  }`,

  // Is `Order.customerRef` deployed (PLAN_EXTERNAL_SUBSCRIPTIONS S1)? Same test
  // as above: the probe answering at all is the verdict (catalog.ts).
  'rikmaApiOrdersCustomerRefSchema': `query RikmaApiOrdersCustomerRefSchema {
    orders(sort: ["id:asc"], pagination: { limit: 1 }) { data { id attributes { customerRef } } }
  }`,

  // A page of the rikma's orders, oldest change first — `GET /orders` (S1–S2)
  // and, with a `ref` clause, one order *with* its customerRef. `$f` is built
  // only by `orderListFilter`, whose first clause is always the rikma; asked
  // only once `customerRef` is live, so `rikmaApiOrderByRef` stays the query
  // that works on the older schema.
  'rikmaApiOrdersList': `query RikmaApiOrdersList($f: OrderFiltersInput!, $limit: Int!) {
    orders(
      filters: $f
      sort: ["updatedAt:asc", "id:asc"]
      pagination: { start: 0, limit: $limit }
    ) {
      data { id attributes {
        ref externalId displayNumber customerRef status oversold total currencyCode
        paidAt shippedAt fulfilledAt expiresAt updatedAt
        lines(pagination: { limit: 100 }) { data { id attributes {
          position quantity unitPrice nameSnapshot optionLabelSnapshot
          matanot { data { id } }
          variant { data { id } }
        } } }
        sales(pagination: { limit: 100 }) { data { id attributes { externalId } } }
      } }
    }
  }`,

  // ── Sale.customerRef (PLAN_EXTERNAL_SUBSCRIPTIONS S6) ─────────────────────
  // Is the column deployed? The probe answering at all is the verdict (catalog.ts).
  'rikmaApiSalesCustomerRefSchema': `query RikmaApiSalesCustomerRefSchema {
    sales(sort: ["id:asc"], pagination: { limit: 1 }) { data { id attributes { customerRef } } }
  }`,

  // A page of the rikma's sales, oldest change first — `GET /sales`. `$f` is
  // built only by `saleListFilter`, whose first clause is always the rikma.
  'rikmaApiSalesList': `query RikmaApiSalesList($f: SaleFiltersInput!, $limit: Int!) {
    sales(
      filters: $f
      sort: ["updatedAt:asc", "id:asc"]
      pagination: { start: 0, limit: $limit }
    ) {
      data { id attributes {
        externalId customerRef in unit date startDate finishDate createdAt updatedAt
        source holderStatus splited recurring entryCurrency
        matanot { data { id attributes { name } } }
        product_variant { data { id } }
        order { data { id attributes { ref } } }
        users_permissions_user { data { id } }
      } }
    }
  }`,

  // One sale's rikma and tag, for `setSaleCustomerRef` — the fence is the
  // action's: a sale of another rikma is NOT_FOUND, never re-tagged.
  'saleCustomerRefById': `query SaleCustomerRefById($id: ID!) {
    sale(id: $id) { data { id attributes {
      customerRef
      project { data { id } }
      order { data { id attributes { ref } } }
    } } }
  }`,

  'saleSetCustomerRef': `mutation SaleSetCustomerRef($id: ID!, $customerRef: String) {
    updateSale(id: $id, data: { customerRef: $customerRef }) {
      data { id attributes { customerRef updatedAt } }
    }
  }`,

  // The tag per sale for the moach sales table — its own query, so
  // `moachShopSales` keeps working before the column deploys.
  'moachShopSalesCustomerRef': `query MoachShopSalesCustomerRef($pid: ID!) {
    sales(
      filters: { and: [ { project: { id: { eq: $pid } } }, { customerRef: { notNull: true } } ] }
      pagination: { limit: 1000 }
    ) { data { id attributes { customerRef } } }
  }`,

  // One order by its ref (`57:pi_3Q8x`), with lines and sales — idempotency,
  // resume after a half-finished write, and `GET /orders/{ref}`.
  'rikmaApiOrderByRef': `query RikmaApiOrderByRef($pid: ID!, $ref: String!) {
    orders(
      filters: { and: [ { project: { id: { eq: $pid } } }, { ref: { eq: $ref } } ] }
      sort: ["id:asc"]
      pagination: { limit: 1 }
    ) {
      data { id attributes {
        ref externalId displayNumber status oversold total currencyCode note
        paidAt shippedAt fulfilledAt expiresAt updatedAt
        holder { data { id } }
        lines(pagination: { limit: 100 }) { data { id attributes {
          position quantity unitPrice nameSnapshot optionLabelSnapshot
          listPrice discount
          matanot { data { id } }
          variant { data { id } }
        } } }
        sales(pagination: { limit: 100 }) { data { id attributes {
          externalId in unit note holderStatus splited
          users_permissions_user { data { id } }
          tosplits { data { id } }
        } } }
      } }
    }
  }`,

  // What the buyer's mail needs (docs: the order mail, $lib/server/shop/orderMail):
  // the buyer, where it goes, the shop's name and public links, and the holder's
  // address for Reply-To. Carries the buyer's contact, so serviceAdmin only.
  'orderMailByRef': `query OrderMailByRef($pid: ID!, $ref: String!) {
    orders(
      filters: { and: [ { project: { id: { eq: $pid } } }, { ref: { eq: $ref } } ] }
      sort: ["id:asc"]
      pagination: { limit: 1 }
    ) {
      data { id attributes {
        displayNumber status total currencyCode note locale oversold
        buyerName buyerEmail deliveryPreference deliveryAddress
        holder { data { id attributes { email blocked } } }
        project { data { id attributes { projectName linkToWebsite watsapplink } } }
        lines(pagination: { limit: 100 }) { data { id attributes {
          position quantity unitPrice lineTotal nameSnapshot optionLabelSnapshot
        } } }
      } }
    }
  }`,

  // Status, timestamps and the note of one order (ship / fulfil / cancel).
  'rikmaApiOrderUpdate': `mutation RikmaApiOrderUpdate($id: ID!, $data: OrderInput!) {
    updateOrder(id: $id, data: $data) { data { id attributes { status } } }
  }`,

  // A refunded self-reported sale: 0 / 0, the original amount kept in the note
  // (ordersApi `refundNoteOf`). Never a delete — the row is history.
  'saleRefundReset': `mutation SaleRefundReset($id: ID!, $in: Float!, $unit: Float!, $note: String) {
    updateSale(id: $id, data: { in: $in, unit: $unit, note: $note }) { data { id } }
  }`,

  // Arranged orders whose payment did not arrive in time (PLAN_SHOP_OPERATIONS
  // §5.2) — every rikma's, for /api/cron/orders. The holder is read so an
  // order a member already started confirming is left alone.
  'ordersLapsedArranged': `query OrdersLapsedArranged($now: DateTime!) {
    orders(
      filters: { and: [ { status: { eq: "pendingPayment" } }, { expiresAt: { lte: $now } } ] }
      pagination: { limit: 200 }
    ) {
      data { id attributes {
        ref status expiresAt note
        project { data { id } }
        holder { data { id } }
      } }
    }
  }`,

  'rikmaApiOrderCreate': `mutation RikmaApiOrderCreate($data: OrderInput!) {
    createOrder(data: $data) { data { id attributes { ref } } }
  }`,

  'rikmaApiOrderLineCreate': `mutation RikmaApiOrderLineCreate($data: OrderLineInput!) {
    createOrderLine(data: $data) { data { id } }
  }`,

  // ── createSale + variants ──────────────────────────────────────────────
  // Asked only when a sale names a variant — or, for the guard, only to learn
  // whether the product is sold by variant. Kept apart from `createSaleRecord`
  // so a sale keeps working on a deployment whose schema has no variants yet.

  'saleProductHasVariants': `query SaleProductHasVariants($id: ID!) {
    matanot(id: $id) { data { id attributes { hasVariants } } }
  }`,

  'saleVariantInfo': `query SaleVariantInfo($id: ID!) {
    productVariant(id: $id) { data { id attributes {
      quant active
      matanot { data { id } }
      project { data { id } }
    } } }
  }`,

  'rikmaApiVariantQuant': `mutation RikmaApiVariantQuant($id: ID!, $quant: Float!) {
    updateProductVariant(id: $id, data: { quant: $quant }) { data { id attributes { quant } } }
  }`,

  /* ─────────────────────────────────────────────────────────────────────
   * The `unlimited` stock flag (PLAN_SHOP_CUSTOMER_EXPERIENCE §2.5)
   *
   * Apart from every other query on purpose: the column deploys in `1.0b` on
   * its own day, and a query that names it fails whole until then. Asked only
   * behind `stockFlagsLive` ($lib/server/shop/stockFlags.ts) — or, on the moach
   * stock screen, tried and dropped on failure.
   * ───────────────────────────────────────────────────────────────────── */

  'stockFlagsSchema': `query StockFlagsSchema {
    productVariants(sort: ["id:asc"], pagination: { limit: 1 }) { data { id attributes { unlimited } } }
    matanots(sort: ["id:asc"], pagination: { limit: 1 }) { data { id attributes { unlimited stockUnlimited } } }
  }`,

  'stockFlagsVariants': `query StockFlagsVariants($ids: [ID]) {
    productVariants(filters: { id: { in: $ids } }, pagination: { limit: ${SHOP_VARIANTS_LIMIT} }) {
      data { id attributes { quant unlimited } }
    }
  }`,

  'stockFlagsMatanots': `query StockFlagsMatanots($ids: [ID]) {
    matanots(filters: { id: { in: $ids } }, pagination: { limit: ${SHOP_ATTRS_LIMIT} }) {
      data { id attributes { quant unlimited stockUnlimited } }
    }
  }`,

  'stockWriteVariant': `mutation StockWriteVariant($id: ID!, $quant: Float!, $unlimited: Boolean!) {
    updateProductVariant(id: $id, data: { quant: $quant, unlimited: $unlimited }) {
      data { id attributes { quant unlimited } }
    }
  }`,

  'stockWriteMatanot': `mutation StockWriteMatanot($id: ID!, $quant: Float!, $unlimited: Boolean!) {
    updateMatanot(id: $id, data: { quant: $quant, unlimited: $unlimited }) {
      data { id attributes { quant unlimited } }
    }
  }`,

  // The flags of the rikma's products and variants, for the moach stock screen.
  'moachShopStockFlags': `query MoachShopStockFlags($pid: ID!) {
    matanots(filters: { projectcreates: { id: { eq: $pid } } }, pagination: { limit: 200 }) {
      data { id attributes {
        unlimited
        variants(pagination: { limit: 100 }) { data { id attributes { unlimited } } }
      } }
    }
  }`,

  'saleLinkShop': `mutation SaleLinkShop($id: ID!, $product_variant: ID, $order: ID) {
    updateSale(id: $id, data: { product_variant: $product_variant, order: $order }) { data { id } }
  }`,

  /* ─────────────────────────────────────────────────────────────────────
   * Managing the shop from the moach (PLAN_SHOP_CUSTOMER_EXPERIENCE §7.3 — S5)
   *
   * Read by the `sales/*` loaders after the moach layout's membership check,
   * with the service token — so serviceAdmin only. These carry the buyer's
   * name, phone and address, which are for the rikma's members and nobody
   * else (§5.6): never widen them to `user` or `apiKey`.
   * ───────────────────────────────────────────────────────────────────── */

  // The rikma's orders, newest first, with lines, buyer, delivery and sales.
  // The storefront's customer id per order (PLAN_EXTERNAL_SUBSCRIPTIONS S1) —
  // its own query, so the list above keeps working before the column deploys.
  'moachShopOrdersCustomerRef': `query MoachShopOrdersCustomerRef($pid: ID!) {
    orders(
      filters: { and: [ { project: { id: { eq: $pid } } }, { customerRef: { notNull: true } } ] }
      pagination: { limit: 200 }
    ) { data { id attributes { customerRef } } }
  }`,

  'moachShopOrders': `query MoachShopOrders($pid: ID!) {
    orders(
      filters: { project: { id: { eq: $pid } } }
      sort: ["paidAt:desc", "createdAt:desc"]
      pagination: { limit: 200 }
    ) {
      data { id attributes {
        ref displayNumber status oversold total currencyCode note source
        buyerName buyerEmail buyerPhone deliveryPreference deliveryAddress
        paymentRef paymentMethod paidAt shippedAt fulfilledAt expiresAt createdAt fulfillmentPending
        holder { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        lines(pagination: { limit: 100 }) { data { id attributes {
          position quantity unitPrice lineTotal
          nameSnapshot optionLabelSnapshot skuSnapshot imageUrlSnapshot
          matanot { data { id } }
          variant { data { id } }
        } } }
        sales(pagination: { limit: 100 }) { data { id attributes {
          in holderStatus splited
          users_permissions_user { data { id } }
          tosplits { data { id } }
        } } }
      } }
    }
  }`,

  // The rikma's products with their variants — the products and stock tabs.
  // Which "manage sales" tabs this rikma needs (PLAN_LEADS §4.0, $lib/shop/manageTabs):
  // how many products, whether any ships, and whether shipping is set up.
  'moachManageFacts': `query MoachManageFacts($pid: ID!) {
    matanots(filters: { projectcreates: { id: { eq: $pid } } }, pagination: { limit: 200 }) {
      data { id attributes { deliveryOptions } }
    }
    project(id: $pid) { data { id attributes { shipping } } }
  }`,

  'moachShopProducts': `query MoachShopProducts($pid: ID!) {
    matanots(
      filters: { projectcreates: { id: { eq: $pid } } }
      sort: ["name:asc"]
      pagination: { limit: 200 }
    ) {
      data { id attributes {
        name desc price pricingMode quant kindOf status_of_voting archived lifecycle hasVariants
        createdAt updatedAt
        pic { data { attributes { url formats } } }
        categories(pagination: { limit: 20 }) { data { id attributes { name } } }
        archive_decisions(filters: { archived: { eq: false } }) { data { id attributes { kind } } }
        options(pagination: { limit: 10 }) { data { id attributes { key name position } } }
        variants(pagination: { limit: 100 }) { data { id attributes {
          sku name optionValues price quant active position
        } } }
      } }
    }
  }`,

  // The low-stock level of each product (matanot.lowStockAt). Apart from the
  // query above because it deploys on its own day: until it does this fails and
  // nothing is ever marked "low" — the tab itself keeps working.
  'moachShopLowStock': `query MoachShopLowStock($pid: ID!) {
    matanots(filters: { projectcreates: { id: { eq: $pid } } }, pagination: { limit: 200 }) {
      data { id attributes { lowStockAt } }
    }
  }`,

  // The rikma's sales for the full table: product, variant, order, source, holder, split.
  'moachShopSales': `query MoachShopSales($pid: ID!) {
    sales(
      filters: { project: { id: { eq: $pid } } }
      sort: ["date:desc", "createdAt:desc"]
      pagination: { limit: 1000 }
    ) {
      data { id attributes {
        in unit date createdAt source holderStatus splited
        matanot { data { id attributes { name } } }
        product_variant { data { id attributes { name optionValues } } }
        order { data { id } }
        users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
        tosplits { data { id } }
      } }
    }
  }`,

  // An outside agent's "where do my offers stand" (PLAN_MCP_PARTNER_INTEGRATION
  // P1.3): the key owner's open candidacies — Ask (mission) and Askm (resource) —
  // with the rounds on the table and the clock. `$uid`, not `$idL`: an MCP call
  // has no session. serviceAdmin only; the tool passes the verified key owner.
  'mcpMyApplications': `query McpMyApplications($uid: ID!) {
    asks(
      filters: { users_permissions_user: { id: { eq: $uid } }, or: [{ archived: { null: true } }, { archived: { eq: false } }] }
      sort: "createdAt:desc"
      pagination: { limit: 50 }
    ) {
      data { id attributes {
        createdAt lapsedAt
        vots { what order zman users_permissions_user { data { id } } }
        timegrama { data { attributes { date done } } }
        open_mission { data { id attributes { name noofhours perhour } } }
        project { data { id attributes { projectName user_1s { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } } } }
        negopendmissions(sort: "ordern:asc", pagination: { limit: 50 }) { data { id attributes { ordern noofhours perhour proposedBy status } } }
      } }
    }
    askms(
      filters: { users_permissions_user: { id: { eq: $uid } }, archived: { eq: false } }
      sort: "createdAt:desc"
      pagination: { limit: 50 }
    ) {
      data { id attributes {
        createdAt
        vots { what order zman users_permissions_user { data { id } } }
        timegrama { data { attributes { date done } } }
        open_mashaabim { data { id attributes { name hm price } } }
        project { data { id attributes { projectName user_1s { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } } } } }
        nego_mashes(sort: "ordern:asc", pagination: { limit: 50 }) { data { id attributes { ordern hm price proposedBy status } } }
      } }
    }
  }`,

  // Being findable by other people's agents (PLAN_MCP_PARTNER_INTEGRATION P1.5)
  // is opt-in: `findableByAgents` defaults to false. Separate reads on purpose —
  // until the field is deployed they fail alone, and the caller reads that as
  // "not findable" (the default) instead of breaking the profile query with it.
  'findableByAgentsFor': `query FindableByAgentsFor($uid: ID!) {
    usersPermissionsUser(id: $uid) { data { id attributes { findableByAgents } } }
  }`,
  // "This amount is a value in the rikma, not a wage" (ValueNotice.svelte). Read
  // apart from everything else for the same reason: until the field is deployed
  // the read fails alone, and the notice simply keeps showing.
  'valueNoticeSeenFor': `query ValueNoticeSeenFor($uid: ID!) {
    usersPermissionsUser(id: $uid) { data { id attributes { valueNoticeSeen } } }
  }`,
  // The personal declaration ($lib/server/declaration.ts): which wording a person
  // confirmed, when and in which language. Read and written apart from everything
  // else, so that until the fields are deployed only these two fail.
  'declarationFor': `query DeclarationFor($uid: ID!) {
    usersPermissionsUser(id: $uid) { data { id attributes { declarationVersion } } }
  }`,
  'declarationConfirm': `mutation DeclarationConfirm($uid: ID!, $version: String, $at: DateTime, $lang: String) {
    updateUsersPermissionsUser(id: $uid, data: {
      declarationVersion: $version
      declarationAt: $at
      declarationLang: $lang
    }) {
      data { id }
    }
  }`,
  // The worldwide agreement, added to the declaration by choice
  // ($lib/server/worldwide.ts). Each read stands alone, for the same reason.
  // `worldwideReady` matches nobody: it only tells whether the fields are there.
  'worldwideReady': `query WorldwideReady {
    usersPermissionsUsers(sort: "id", filters: { id: { eq: 0 } }, pagination: { limit: 1 }) {
      data { id attributes { worldwideVersion worldwideAt worldwideLang } }
    }
  }`,
  'worldwideFor': `query WorldwideFor($uid: ID!) {
    usersPermissionsUser(id: $uid) { data { id attributes { worldwideVersion worldwideAt } } }
  }`,
  'worldwideSignature': `query WorldwideSignature($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data { id attributes { chezin { data { id attributes { fullAgreement createdAt } } } } }
    }
  }`,
  'worldwideJoin': `mutation WorldwideJoin($uid: ID!, $version: String, $at: DateTime, $lang: String) {
    updateUsersPermissionsUser(id: $uid, data: {
      worldwideVersion: $version
      worldwideAt: $at
      worldwideLang: $lang
    }) {
      data { id }
    }
  }`,
  // A member's own spelling of their name per script (PLAN_UGC_TRANSLATION §18).
  // Separate from meProfile for the same reason as findableByAgentsFor: until
  // the fields are deployed this read fails alone, and /me/settings hides the
  // fields instead of breaking the whole profile.
  'nameScriptsFor': `query NameScriptsFor($uid: ID!) {
    usersPermissionsUser(id: $uid) { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
  }`,
  // People by skill or role (PLAN_MCP_PARTNER_INTEGRATION P1.5), in two steps.
  // A single users query filtering four joined relations (skills, their
  // localizations, roles, theirs) with containsi scanned every user and timed
  // out on production (dry run 2026-11-16). So: first the catalogue entries the
  // words match — small tables, every locale — then the users holding them, by id.
  // A user holds the default-locale entry, so each match brings its localizations.
  'mcpPartnerTerms': `query McpPartnerTerms($q: String) {
    skills(locale: "all", filters: { skillName: { containsi: $q } }, pagination: { limit: 100 }) {
      data { id attributes { localizations { data { id } } } }
    }
    tafkidims(locale: "all", filters: { roleDescription: { containsi: $q } }, pagination: { limit: 100 }) {
      data { id attributes { localizations { data { id } } } }
    }
  }`,
  // Two answers: `named` — only those who opted in (findableByAgents), with
  // username, skills, roles and ways of working; `all` — how many hold the
  // entries at all, as a number only. Someone who filled in skills already gets
  // mission suggestions in the heart, so the agent may learn they exist; their
  // name leaves only with their own switch. Never email, phone or location. The
  // caller is never counted.
  'mcpFindPartners': `query McpFindPartners($skillIds: [ID], $roleIds: [ID], $uid: ID!, $limit: Int = 10) {
    named: usersPermissionsUsers(
      filters: {
        findableByAgents: { eq: true }
        id: { ne: $uid }
        blocked: { ne: true }
        or: [{ skills: { id: { in: $skillIds } } }, { tafkidims: { id: { in: $roleIds } } }]
      }
      pagination: { limit: $limit }
    ) {
      meta { pagination { total } }
      data {
        id
        attributes {
          username nameLatin nameArabic nameCyrillic nameHebrew
          findableByAgents
          skills { data { attributes { skillName } } }
          tafkidims { data { attributes { roleDescription } } }
          work_ways { data { attributes { workWayName } } }
        }
      }
    }
    all: usersPermissionsUsers(
      filters: {
        id: { ne: $uid }
        blocked: { ne: true }
        or: [{ skills: { id: { in: $skillIds } } }, { tafkidims: { id: { in: $roleIds } } }]
      }
      pagination: { limit: 1 }
    ) { meta { pagination { total } } }
  }`,
  // The count alone, for a backend without `findableByAgents` yet: nobody has
  // opted in there, so nobody is named.
  'mcpCountPartners': `query McpCountPartners($skillIds: [ID], $roleIds: [ID], $uid: ID!) {
    all: usersPermissionsUsers(
      filters: {
        id: { ne: $uid }
        blocked: { ne: true }
        or: [{ skills: { id: { in: $skillIds } } }, { tafkidims: { id: { in: $roleIds } } }]
      }
      pagination: { limit: 1 }
    ) { meta { pagination { total } } }
  }`,
  ...qids_base,
  ...moachQids,
  ...digestQids,
  ...assistantQids,
  ...shopEditorQids,
  ...fulfillmentQids,
  ...agentTaskQids,
  ...playbookQids,
  ...shippingQids,
  ...eventsQids,
  ...growthQids,
  ...opportunityQids,
  ...discoveryQids,
  ...splitScheduleQids,
  ...deliveryQids,
  ...decisionRoundQids,
  ...pluginQids,
  ...questionQids,
  ...ownAiKeyQids,
  ...regaliaQids,
  ...payersQids,
  ...ledgerQids,
  ...productDraftQids,
  ...vocabMergeQids,
  ...amanaQids,
  ...contentReportQids
};

// The daily digest's service twin of 85 — the same query text with `$uid` for
// the session-bound `$idL`, so the digest counts votes exactly as the hub does
// (PLAN_DAILY_DIGEST §1.1). serviceAdmin only; see qidsDigest.js.
qids['347digestHubSummaryFor'] = serviceTwin(qids['85levHubSummary'], 'DigestHubSummaryFor');

// What waits for a user, read for an external MCP key (getMyUpdates,
// PLAN_SMART_NOTICES §6.6): there is no session behind such a call, and
// /api/send rebinds `$idL` to the session even on the service token — so the
// same queries with `$uid`. serviceAdmin only; the tool passes the key owner.
qids['428myWishNoticesFor'] = serviceTwin(qids['421myWishNotices'], 'MyWishNoticesFor');
qids['429hiddenWishProposalsFor'] = serviceTwin(qids['394hiddenWishProposals'], 'HiddenWishProposalsFor');
qids['430myNoticePrefsFor'] = serviceTwin(qids['423myNoticePrefs'], 'MyNoticePrefsFor');
qids['431dealsForUserFor'] = serviceTwin(qids['123dealsForUser'], 'DealsForUserFor');
qids['462hubAsksFor'] = serviceTwin(qids['461hubAsks'], 'HubAsksFor');

// The heart reads 83 in parts, side by side: seven answers of a few seconds each
// where the one text took up to the 30 s limit. Cut out of 83 here, so the two
// never drift; 83 itself stays for a browser still on an older version of the site.
Object.assign(qids, levPartQids(qids['83levMainUserQuery']));
