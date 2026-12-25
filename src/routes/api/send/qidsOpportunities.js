// Opportunities a member's own agent brought in from the web, and what the
// member seeks and offers (`api::opportunity`, `api::discovery-pref`,
// docs/inprogress/PLAN_DISCOVERY_NETWORK.md §3.2, §6.2). Spread into `qids` in
// qids.js; dependency-free for the same reason qids.js is.
//
// Every one is `serviceAdmin` in qidsAccess.js: an opportunity is private to the
// member who imported it, and the only door in or out is the server
// (src/lib/server/opportunities/), which always passes the VERIFIED caller as
// `$uid` — the key owner over MCP / the public API, the session user on the
// site. A client never names whose opportunities it reads.

const OPPORTUNITY_FIELDS = `kind title summary sourceUrl canonicalUrl sourceName sourceRef source agentName
        seenAt contentHash compensation budgetMin budgetMax currency locationText remote skillWords
        trust contactPolicy visibility status expiresAt createdAt
        fitScore fitReasons fitAt reasonText reasonLang feedback`;

export const opportunityQids = {
  // Is the collection deployed? A missing type fails validation; an empty table answers [].
  'opportunitiesSchema': `query OpportunitiesSchema {
    opportunities(sort: ["id:asc"], pagination: { limit: 1 }) { data { id } }
  }`,

  // The duplicate check: the same text, or the same page, already held by this member.
  'opportunityByKeys': `query OpportunityByKeys($contentKey: String!, $urlKey: String!) {
    opportunities(
      filters: { or: [{ contentKey: { eq: $contentKey } }, { urlKey: { eq: $urlKey } }] }
      sort: ["id:asc"]
      pagination: { limit: 1 }
    ) {
      data { id attributes { status importedBy { data { id } } } }
    }
  }`,

  // How many this member brought in since $since — the daily cap.
  'opportunityCountSince': `query OpportunityCountSince($uid: ID!, $since: DateTime!) {
    opportunities(
      filters: { importedBy: { id: { eq: $uid } }, createdAt: { gte: $since } }
      pagination: { limit: 1 }
    ) {
      meta { pagination { total } }
    }
  }`,

  'opportunityCreate': `mutation OpportunityCreate($data: OpportunityInput!) {
    createOpportunity(data: $data) { data { id } }
  }`,

  // The member's own box, newest first. Archived and expired rows stay out;
  // a bare ne would drop the NULL-status rows, hence the or.
  'myOpportunities': `query MyOpportunities($uid: ID!, $now: DateTime!, $limit: Int!) {
    opportunities(
      filters: {
        importedBy: { id: { eq: $uid } }
        or: [{ status: { null: true } }, { status: { ne: "archived" } }]
        expiresAt: { gt: $now }
      }
      sort: ["createdAt:desc"]
      pagination: { limit: $limit }
    ) {
      data { id attributes { ${OPPORTUNITY_FIELDS} } }
    }
  }`,

  // What the member seeks and offers, for their own agent.
  'discoveryPrefFor': `query DiscoveryPrefFor($uid: ID!) {
    discoveryPrefs(filters: { user: { id: { eq: $uid } } }, sort: ["id:asc"], pagination: { limit: 1 }) {
      data {
        id
        attributes {
          mode seeking offering compensationAccept maxPerWeek allowDrafts allowSendFor externalSearch
        }
      }
    }
  }`,

  // Whose is it? The status change checks the owner before it writes.
  'opportunityOwner': `query OpportunityOwner($id: ID!) {
    opportunity(id: $id) { data { id attributes { status importedBy { data { id } } } } }
  }`,

  // The member moves their own item: saved, acting on it, put aside, back to new.
  'opportunityUpdate': `mutation OpportunityUpdate($id: ID!, $data: OpportunityInput!) {
    updateOpportunity(id: $id, data: $data) { data { id attributes { status } } }
  }`,

  'discoveryPrefCreate': `mutation DiscoveryPrefCreate($data: DiscoveryPrefInput!) {
    createDiscoveryPref(data: $data) { data { id } }
  }`,

  'discoveryPrefUpdate': `mutation DiscoveryPrefUpdate($id: ID!, $data: DiscoveryPrefInput!) {
    updateDiscoveryPref(id: $id, data: $data) { data { id } }
  }`,

  // What an item is scored against (stage 3, src/lib/opportunities/fit.ts): the
  // member's skill and role names in every locale Strapi holds, and their brief.
  // Relation lists default to 10 rows in GraphQL, hence the explicit limits.
  'opportunityFitProfile': `query OpportunityFitProfile($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data {
        id
        attributes {
          skills(pagination: { limit: 100 }) {
            data { attributes { skillName localizations { data { attributes { skillName } } } } }
          }
          tafkidims(pagination: { limit: 100 }) {
            data { attributes { roleDescription localizations { data { attributes { roleDescription } } } } }
          }
        }
      }
    }
    discoveryPrefs(filters: { user: { id: { eq: $uid } } }, sort: ["id:asc"], pagination: { limit: 1 }) {
      data { attributes { seeking offering compensationAccept } }
    }
  }`,

  // The weekly precision report (§5.3): what members rated, and the fit it had.
  'opportunityRatedSince': `query OpportunityRatedSince($since: DateTime!, $start: Int!) {
    opportunities(
      filters: { feedbackAt: { gte: $since }, feedback: { notNull: true } }
      pagination: { start: $start, limit: 100 }
    ) {
      data { id attributes { fitScore fitReasons feedback } }
      meta { pagination { total } }
    }
  }`
};
