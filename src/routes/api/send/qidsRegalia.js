// The member's crown on /me: the figures its stones show ($lib/me/regalia.ts).
// Read nested under the user, so they ride the user find permission like 276.
// Both are self-only: guards.js pins `uid` to the caller, because one is a
// member's hours and colleagues and the other is what they earned.

export const regaliaQids = {
  // Approved hours, who the member builds with, and which currencies their
  // rikmas count in. Ids only: the page shows how many, never who.
  '495myRegalia': `query MyRegalia($uid: ID!) {
    usersPermissionsUser(id: $uid) { data { id attributes {
      finnished_missions(pagination: { limit: 500 }) { data { id attributes {
        noofhours
        project { data { id attributes { currencyCode } } }
      } } }
      projects_1s(pagination: { limit: 100 }) { data { id attributes {
        currencyCode
        user_1s(pagination: { limit: 500 }) { data { id } }
      } } }
    } } }
  }`,

  // What the member earned, split by split. Asked only when their rikmas count
  // in more than one currency: `User.hervachti` is one number with no currency,
  // so it cannot say how much of it is dollars.
  '496myEarningsBySplit': `query MyEarningsBySplit($uid: ID!) {
    usersPermissionsUser(id: $uid) { data { id attributes {
      projects_1s(pagination: { limit: 100 }) { data { id attributes {
        currencyCode
        tosplits(filters: { finished: { eq: true } }, pagination: { limit: 500 }) { data { id attributes {
          hervachti { amount noten mekabel users_permissions_user { data { id } } }
          halukas(pagination: { limit: 500 }) { data { id attributes { confirmed } } }
        } } }
      } } }
    } } }
  }`
};
