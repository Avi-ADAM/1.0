// Everything each catalog type is linked to in Strapi, for merging two rows
// (`mergeVocab`). `true` marks a type with drafts, which a query leaves out unless asked.
// A relation missing here would stay on the row that is taken down, so
// mergeVocab.test.ts holds this list against the generated schema.

/** @type {Record<string, { type: string, field: string, links: Record<string, boolean> }>} */
export const VOCAB_LINKS = {
  skill: {
    type: 'Skill',
    field: 'skillName',
    links: { users: false, missions: true, tafkidims: true, open_missions: true, pendms: true, negopendmissions: true }
  },
  tafkidim: {
    type: 'Tafkidim',
    field: 'roleDescription',
    links: {
      users_permissions_users: false,
      skills: true,
      projects: true,
      missions: true,
      open_missions: true,
      pendms: true,
      mesimabetahaliches: true,
      finnished_missions: true,
      negopendmissions: true,
      acts: true
    }
  },
  workWay: {
    type: 'WorkWay',
    field: 'workWayName',
    links: { users: false, projects: true, open_missions: true, missions: true, pendms: true, negopendmissions: true }
  },
  vallue: {
    type: 'Vallue',
    field: 'valueName',
    links: { users: false, projects: true, open_missions: true, pendms: true, decisions: true, decisionsles: true, ratsons: true }
  }
};
