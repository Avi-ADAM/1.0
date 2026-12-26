// A product a member publishes from a prepared draft (/me?action=createproduct).
// Spread into `qids` in qids.js; dependency-free for the same reason qids.js is.
//
// serviceAdmin-only in qidsAccess.js: every read here takes a user id the server has
// already verified (the /me loader, createPersonalMatanot, ensurePersonalRikma).

export const productDraftQids = {
  // The rikma a personal product goes into, as the publish page names it.
  'homeRikmaOf': `query HomeRikmaOf($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data { id attributes { personal_project { data { id attributes { projectName currencyCode } } } } }
    }
  }`,

  // Rikmas of this member under exactly this name: one whose first product, or whose
  // link to the member, failed after it was created is used again, not created again.
  'rikmasOfMemberByName': `query RikmasOfMemberByName($uid: ID!, $name: String!) {
    projects(
      filters: { and: [{ user_1s: { id: { eq: $uid } } }, { projectName: { eq: $name } }] }
      sort: "id:asc"
      pagination: { limit: 10 }
    ) {
      data { id attributes {
        projectName
        user_1s { data { id } }
        matanotofs(pagination: { limit: 1 }) { data { id } }
      } }
    }
  }`,

  // What this member already published from this draft.
  'productByDraftKey': `query ProductByDraftKey($uid: ID!, $key: String!) {
    matanots(
      filters: { and: [
        { externalKey: { eq: $key } }
        { projectcreates: { user_1s: { id: { eq: $uid } } } }
        { or: [{ archived: { null: true } }, { archived: { eq: false } }] }
      ] }
      sort: "id:asc"
      pagination: { limit: 1 }
    ) {
      data { id attributes { name origin projectcreates { data { id } } } }
    }
  }`,

  'createDraftProduct': `mutation CreateDraftProduct($data: MatanotInput!) {
    createMatanot(data: $data) { data { id attributes { name price quant origin externalKey } } }
  }`
};
