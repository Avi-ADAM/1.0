// A one-off resource on its way (`$lib/resources/delivery`): the acceptance Maap read with
// everything its version, its signers, its need and its deal are decided from. Server-only
// (serviceAdmin in qidsAccess.js): the actions check whose maap it is before they write.

const LINE = `matanot_recipe_resources(pagination: { limit: 10 }) { data { id attributes {
  quantityPerUnit pricePerUnit priceMode notes atCustomer
  assignedMember { data { id } }
  matanot { data { id attributes { name sheiruts(pagination: { limit: 50 }) { data { id attributes {
    archived quant total moneyTransfered
    project { data { id } }
    users_permissions_users { data { id } }
  } } } } } }
} } }`;

const SPEC = `name descrip kindOf hm easy price spnot sqadualed sqadualedf linkto`;

export const deliveryQids = {
  deliveryRead: `query DeliveryRead($id: ID!) {
    maap(id: $id) { data { id attributes {
      name archived quantityDelivered
      mashabetahalich { data { id } }
      forum { data { id } }
      rikmash { data { id } }
      timegrama { data { id attributes { date done } } }
      vots { what why order ide zman users_permissions_user { data { id } } }
      project { data { id attributes {
        projectName restime
        user_1s(pagination: { limit: -1 }) { data { id attributes { username } } }
      } } }
      sp { data { id attributes {
        name unit myp kindOf price sdate fdate
        users_permissions_user { data { id attributes { username } } }
      } } }
      pmash { data { id attributes {
        ${SPEC}
        mashaabim { data { id } }
        askm { data { attributes { nego_mashes { data { attributes { ordern kindOf hm easy price sqadualed sqadualedf } } } } } }
        ${LINE}
      } } }
      open_mashaabim { data { id attributes {
        ${SPEC}
        mashaabim { data { id } }
        declinedsps { data { id } }
        pmash { data { id attributes { ${LINE} } } }
      } } }
    } } }
  }`,
  // The giver's other cards in the rikma: a promise to bring something is a tie to it.
  deliveryOthers: `query DeliveryOthers($pid: ID!, $uid: ID!, $id: ID!) {
    maaps(filters: { and: [
      { project: { id: { eq: $pid } } }
      { sp: { users_permissions_user: { id: { eq: $uid } } } }
      { id: { ne: $id } }
      { or: [{ archived: { null: true } }, { archived: { eq: false } }] }
    ] }, sort: ["id:asc"], pagination: { limit: 1 }) { data { id } }
  }`,
  deliveryOpenNeed: `mutation DeliveryOpenNeed($data: OpenMashaabimInput!) {
    createOpenMashaabim(data: $data) { data { id } }
  }`,
  deliveryUpdateNeed: `mutation DeliveryUpdateNeed($id: ID!, $data: OpenMashaabimInput!) {
    updateOpenMashaabim(id: $id, data: $data) { data { id } }
  }`,
  getMaapChatForum: `query GetMaapChatForum($id: ID!) {
    maap(id: $id) { data { id attributes {
      name
      project { data { id } }
      mashabetahalich { data { id attributes {
        project { data { id } }
        forums(pagination: { limit: 1 }) { data { id } }
      } } }
      forum { data { id } }
    } } }
  }`,
  linkForumToMaap: `mutation LinkForumToMaap($id: ID!, $forumId: ID!) {
    updateMaap(id: $id, data: { forum: $forumId }) { data { id } }
  }`,
  deliveryCreateSpec: `mutation DeliveryCreateSpec($data: PmashInput!) {
    createPmash(data: $data) { data { id } }
  }`
};
