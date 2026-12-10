// Active discovery between members (docs/inprogress/PLAN_DISCOVERY_NETWORK.md
// stage 4): who opted in to be found, the invitations one member sends another
// (`api::outreach`), and what a sender may invite to. Spread into `qids` in
// qids.js; dependency-free for the same reason qids.js is.
//
// Every one is `serviceAdmin` in qidsAccess.js. The only door is the server
// (src/lib/server/discovery/), which passes the VERIFIED caller as $uid / $me.
// A recipient's email is read here and handed to the invite engine; it never
// goes back to the browser.

const NAMES = (field) => `data { attributes { ${field} localizations { data { attributes { ${field} } } } } }`;

export const discoveryQids = {
  'outreachSchema': `query OutreachSchema {
    outreaches(pagination: { limit: 1 }) { data { id } }
  }`,

  // Members who chose to be found (mode passive or active), with what they wrote
  // and their skill names. Nobody with mode off or null is ever a candidate.
  'discoveryCandidates': `query DiscoveryCandidates($me: ID!, $limit: Int!) {
    discoveryPrefs(
      filters: { mode: { in: ["passive", "active"] }, user: { id: { ne: $me }, blocked: { ne: true } } }
      pagination: { limit: $limit }
      sort: ["updatedAt:desc"]
    ) {
      data {
        id
        attributes {
          mode seeking offering compensationAccept
          user {
            data {
              id
              attributes {
                username
                skills(pagination: { limit: 50 }) { ${NAMES('skillName')} }
                tafkidims(pagination: { limit: 30 }) { ${NAMES('roleDescription')} }
              }
            }
          }
        }
      }
    }
  }`,

  // One candidate, before an invite: still opted in? And the address the invite
  // engine mails. Never returned to a client.
  'discoveryRecipient': `query DiscoveryRecipient($id: ID!) {
    usersPermissionsUser(id: $id) {
      data { id attributes { username email blocked discovery_pref { data { attributes { mode } } } } }
    }
  }`,

  // What the sender already did since $since: the people they invited or passed
  // (kept out of their suggestions) and how their invitations were received.
  'outreachSentSince': `query OutreachSentSince($uid: ID!, $since: DateTime!) {
    outreaches(
      filters: { from: { id: { eq: $uid } }, createdAt: { gte: $since } }
      pagination: { limit: 500 }
    ) {
      data { id attributes { kind status createdAt to { data { id } } } }
    }
  }`,

  // How many invitations one person received since $since — the recipient cap.
  'outreachToCount': `query OutreachToCount($to: ID!, $since: DateTime!) {
    outreaches(
      filters: { to: { id: { eq: $to } }, kind: { eq: "invite" }, createdAt: { gte: $since } }
      pagination: { limit: 1 }
    ) {
      meta { pagination { total } }
    }
  }`,

  'outreachCreate': `mutation OutreachCreate($data: OutreachInput!) {
    createOutreach(data: $data) { data { id } }
  }`,

  'outreachUpdate': `mutation OutreachUpdate($id: ID!, $data: OutreachInput!) {
    updateOutreach(id: $id, data: $data) { data { id attributes { status } } }
  }`,

  'outreachOwner': `query OutreachOwner($id: ID!) {
    outreach(id: $id) { data { id attributes { kind status to { data { id } } } } }
  }`,

  // Invitations to me, newest first.
  'outreachIncoming': `query OutreachIncoming($uid: ID!, $since: DateTime!) {
    outreaches(
      filters: { to: { id: { eq: $uid } }, kind: { eq: "invite" }, createdAt: { gte: $since } }
      sort: ["createdAt:desc"]
      pagination: { limit: 30 }
    ) {
      data {
        id
        attributes {
          note noteByAi status createdAt openMissionIds openMashaabimIds
          from { data { id attributes { username } } }
          project { data { id attributes { projectName } } }
        }
      }
    }
  }`,

  // The rikmas I belong to and what is open in each — what I can invite someone to.
  // archived on an open mission means taken; lifecycle archived means removed.
  'discoveryInviteTargets': `query DiscoveryInviteTargets($uid: ID!) {
    projects(filters: { user_1s: { id: { eq: $uid } } }, pagination: { limit: 50 }) {
      data {
        id
        attributes {
          projectName
          user_1s(pagination: { limit: 200 }) { data { id } }
          open_missions(
            filters: {
              archived: { eq: false }
              or: [{ lifecycle: { null: true } }, { lifecycle: { ne: "archived" } }]
            }
            pagination: { limit: 50 }
          ) { data { id attributes { name } } }
          open_mashaabims(
            filters: {
              and: [
                { or: [{ archived: { null: true } }, { archived: { eq: false } }] }
                { or: [{ lifecycle: { null: true } }, { lifecycle: { ne: "archived" } }] }
              ]
            }
            pagination: { limit: 50 }
          ) { data { id attributes { name } } }
        }
      }
    }
  }`,

  // One opted-in member, for the invitation draft. Mode off reads as nobody.
  'discoveryPerson': `query DiscoveryPerson($id: ID!) {
    discoveryPrefs(
      filters: { mode: { in: ["passive", "active"] }, user: { id: { eq: $id }, blocked: { ne: true } } }
      pagination: { limit: 1 }
    ) {
      data {
        attributes {
          seeking offering compensationAccept
          user {
            data {
              id
              attributes {
                username
                skills(pagination: { limit: 50 }) { data { attributes { skillName } } }
                tafkidims(pagination: { limit: 30 }) { data { attributes { roleDescription } } }
              }
            }
          }
        }
      }
    }
  }`
};
