// The people who pay for one wish together (docs/inprogress/PLAN_GROUP_BUYERS.md).
// Spread into `qids` in qids.js; dependency-free for the same reason qids.js is.
//
// serviceAdmin-only in qidsAccess.js: a share holds the most its person agreed to pay,
// which nobody else is shown. Read and written by $lib/server/wish/payers alone.

export const payersQids = {
  '497wishPayers': `query WishPayers($id: ID!) {
    ratsonShares(
      filters: { ratson: { id: { eq: $id } }, status_share: { eq: "active" } }
      sort: "id:asc"
      pagination: { limit: 100 }
    ) {
      data { id attributes {
        role maxContribution signedVersion
        users_permissions_user { data { id attributes { username nameLatin nameArabic nameCyrillic nameHebrew } } }
      } }
    }
  }`,

  '498createWishPayer': `mutation CreateWishPayer($data: RatsonShareInput!) {
    createRatsonShare(data: $data) { data { id } }
  }`,

  // How many, and nothing about them: what a supplier reads before agreeing.
  '500wishPayerCounts': `query WishPayerCounts($ids: [ID]) {
    ratsonShares(
      filters: { ratson: { id: { in: $ids } }, status_share: { eq: "active" } }
      pagination: { limit: 500 }
    ) {
      data { id attributes { ratson { data { id } } } }
    }
  }`,

  '499updateWishPayer': `mutation UpdateWishPayer($id: ID!, $data: RatsonShareInput!) {
    updateRatsonShare(id: $id, data: $data) { data { id } }
  }`
};
