// The booking ledger as its holder sees it (docs/inprogress/PLAN_RESOURCE_CALENDAR.md §14).
// Spread into `qids` in qids.js; dependency-free for the same reason qids.js is.

export const ledgerQids = {
  // Read through the resources and not through `user.resource_bookings`: the first
  // rows of the ledger carried whoever asked in `owner`. Self-only: guarded in guards.js.
  // `note` holds what the holder wrote on dates they blocked; the page shows no other.
  '501myResourceBookings': `query MyResourceBookings($uid: ID!) {
    usersPermissionsUser(id: $uid) {
      data { id attributes {
        sps(pagination: { limit: 100 }) {
          data { id attributes {
            name
            resource_bookings(pagination: { limit: 200 }, sort: "start:desc") {
              data { id attributes {
                start end quantity status holdExpiresAt source note
                project { data { id attributes { projectName profilePic { data { attributes { url } } } } } }
                sheirut { data { id attributes { name } } }
                consumer_user { data { id attributes { username } } }
                mashabetahalich { data { id } }
                rikmash { data { id } }
                maap { data { id attributes { mashabetahalich { data { id } } rikmash { data { id } } } } }
              } }
            }
          } }
        }
      } }
    }
  }`
};
