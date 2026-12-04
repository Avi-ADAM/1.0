// GENERATED from Ivory-Tower 8609641 by scripts/build-mcp.mjs. Do not edit here:
// change src/lib/server/mcp/ in Ivory-Tower and rebuild. AGPL-3.0-or-later.
// @ts-nocheck

// src/lib/model/rules.ts
var ALLOWED = {
  answers: { from: ["position", "synthesis"], to: ["question"] },
  refines: { from: ["position"], to: ["position", "synthesis"] },
  supports: { from: ["argument", "evidence"], to: ["position", "argument", "evidence", "synthesis"] },
  opposes: { from: ["argument", "evidence"], to: ["position", "argument", "evidence", "synthesis"] },
  premise: { from: ["argument"], to: ["argument"] },
  synthesizes: { from: ["synthesis"], to: ["position", "synthesis"] },
  arisesFrom: { from: ["question"], to: ["question", "position", "argument", "evidence", "synthesis"] },
  alternativeTo: { from: ["position", "argument"], to: ["position", "argument", "synthesis"] },
  partOf: { from: ["question", "position", "argument", "evidence", "synthesis"], to: ["document"] }
};
var BLOCK_KINDS = ALLOWED.partOf.from;
function canLink(fromKind, rel, toKind) {
  const r = ALLOWED[rel];
  return r.from.includes(fromKind) && r.to.includes(toKind);
}
function childOptions(parent) {
  const all = [
    { kind: "position", rel: "answers", key: "answer" },
    { kind: "position", rel: "refines", key: "branch" },
    { kind: "position", rel: "alternativeTo", key: "alternative" },
    { kind: "argument", rel: "supports", key: "argumentFor" },
    { kind: "argument", rel: "opposes", key: "argumentAgainst" },
    { kind: "evidence", rel: "supports", key: "evidenceFor" },
    { kind: "evidence", rel: "opposes", key: "evidenceAgainst" },
    { kind: "argument", rel: "premise", key: "premise" },
    { kind: "question", rel: "arisesFrom", key: "question" }
  ];
  return all.filter((o) => canLink(o.kind, o.rel, parent));
}
function insertBetweenPlan(rel, fromKind, toKind) {
  if (rel === "supports" || rel === "opposes") {
    const lowerRels = ["supports", "opposes"].filter((r) => canLink(fromKind, r, "argument"));
    if (!canLink("argument", rel, toKind) || lowerRels.length === 0) return null;
    return { middleKind: "argument", lowerRels };
  }
  if (rel === "refines") {
    if (!canLink("position", "refines", toKind) || !canLink(fromKind, "refines", "position")) return null;
    return { middleKind: "position", lowerRels: ["refines"] };
  }
  return null;
}

// src/lib/server/repo.ts
var DomainError = class extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
};
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var isUuid = (v) => typeof v === "string" && UUID.test(v);
async function upsertLevUser(db, levId, name) {
  const [row] = await db.query(
    `insert into app_user (lev_user_id, name) values ($1, $2)
		 on conflict (lev_user_id) do update set name = excluded.name
		 returning id, name`,
    [levId, name.trim().slice(0, 80) || `#${levId}`]
  );
  return row;
}
var spaceCols = `s.id, s.slug, s.title, s.description, s.license, s.visibility, s.write_policy as "writePolicy",
  s.owner_rikma_id as "ownerRikmaId", s.owner_rikma_name as "ownerRikmaName"`;
function canRead(space, myRikmaIds) {
  if (space.visibility === "public") return true;
  return !!space.ownerRikmaId && myRikmaIds.includes(space.ownerRikmaId);
}
function membersOnlyWrite(space) {
  return space.visibility === "members" || space.writePolicy === "members";
}
function canWrite(space, myRikmaIds) {
  if (!canRead(space, myRikmaIds)) return false;
  if (!membersOnlyWrite(space)) return true;
  return !!space.ownerRikmaId && myRikmaIds.includes(space.ownerRikmaId);
}
async function createSpace(db, p) {
  const visibility = p.visibility ?? "public";
  const writePolicy = visibility === "members" ? "members" : p.writePolicy ?? "anyone";
  if (visibility !== "public" && visibility !== "members") throw new DomainError("badVisibility");
  if (writePolicy !== "anyone" && writePolicy !== "members") throw new DomainError("badVisibility");
  if ((visibility === "members" || writePolicy === "members") && !p.owner) throw new DomainError("membersNeedRikma");
  const slug = p.slug.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,62}$/.test(slug)) throw new DomainError("badSlug");
  if (!p.title.trim()) throw new DomainError("titleRequired");
  const [exists] = await db.query("select 1 from space where slug = $1", [slug]);
  if (exists) throw new DomainError("slugTaken");
  const [row] = await db.query(
    `insert into space as s (slug, title, description, created_by, owner_rikma_id, owner_rikma_name, visibility, write_policy)
		 values ($1, $2, $3, $4, $5, $6, $7, $8) returning ${spaceCols}`,
    [slug, p.title.trim(), (p.description ?? "").trim(), p.userId, p.owner?.id ?? null, p.owner?.name ?? null, visibility, writePolicy]
  );
  return row;
}
async function listSpaces(db, myRikmaIds = []) {
  return db.query(
    `select ${spaceCols}, (select count(*)::int from node n where n.space_id = s.id) as "nodeCount"
		   from space s
		  where s.visibility = 'public' or (s.visibility = 'members' and s.owner_rikma_id = any($1::text[]))
		  order by s.created_at desc`,
    [[...myRikmaIds]]
  );
}
async function getSpace(db, slug) {
  const [row] = await db.query(`select ${spaceCols} from space s where s.slug = $1`, [slug]);
  return row ?? null;
}
var nodeCols = `n.id, n.kind, r.title, n.current_rev as "currentRev", n.inquiry_status as "inquiryStatus",
  n.absorbed_into as "absorbedInto", n.attributed_to as "attributedTo", n.created_by as "createdBy",
  u.name as "authorName"`;
var nodeFrom = `from node n
  join node_rev r on r.node_id = n.id and r.rev = n.current_rev
  join app_user u on u.id = n.created_by`;
async function getNode(db, spaceId, id) {
  if (!isUuid(id)) return null;
  const [row] = await db.query(
    `select ${nodeCols}, n.space_id as "spaceId", r.body, r.source, n.inquiry_note as "inquiryNote",
		        n.created_at as "createdAt"
		   ${nodeFrom} where n.id = $1 and n.space_id = $2`,
    [id, spaceId]
  );
  return row ?? null;
}
async function nodeKind(db, spaceId, id) {
  if (!isUuid(id)) throw new DomainError("notFound");
  const [row] = await db.query(
    'select kind, current_rev as "currentRev", created_by as "createdBy" from node where id = $1 and space_id = $2',
    [id, spaceId]
  );
  if (!row) throw new DomainError("notFound");
  return row;
}
async function insertEdge(db, e) {
  const [row] = await db.query(
    `insert into edge (space_id, rel, from_node, to_node, to_rev, anchor, ord, created_by)
		 values ($1, $2, $3, $4, $5, $6::jsonb,
		         case when $2 = 'partOf' then
		           (select coalesce(max(ord), 0) + 1 from edge where to_node = $4 and rel = 'partOf' and superseded_by is null)
		         end,
		         $7)
		 returning id`,
    [e.spaceId, e.rel, e.from, e.to, e.toRev, e.anchor ? JSON.stringify(e.anchor) : null, e.userId]
  );
  return row.id;
}
async function createNode(db, p) {
  const title = p.title.trim();
  if (!title) throw new DomainError("titleRequired");
  if (title.length > 300) throw new DomainError("titleTooLong");
  if (!p.link && p.kind !== "question" && p.kind !== "document") throw new DomainError("needsParent");
  return db.transaction(async (tx) => {
    let parentRev = null;
    if (p.link) {
      const parent = await nodeKind(tx, p.spaceId, p.link.to);
      if (!canLink(p.kind, p.link.rel, parent.kind)) throw new DomainError("badLink");
      if (p.link.rel === "partOf" && parent.createdBy !== p.userId) throw new DomainError("authorOnly");
      parentRev = parent.currentRev;
    }
    const [n] = await tx.query(
      `insert into node (space_id, kind, attributed_to, created_by) values ($1, $2, $3, $4) returning id`,
      [p.spaceId, p.kind, p.attributedTo?.trim() || null, p.userId]
    );
    await tx.query(
      `insert into node_rev (node_id, rev, title, body, source, author_id) values ($1, 1, $2, $3, $4, $5)`,
      [n.id, title, (p.body ?? "").trim(), p.source?.trim() || null, p.userId]
    );
    if (p.link) {
      await insertEdge(tx, {
        spaceId: p.spaceId,
        rel: p.link.rel,
        from: n.id,
        to: p.link.to,
        toRev: parentRev,
        anchor: p.link.anchor ?? null,
        userId: p.userId
      });
    }
    return n.id;
  });
}
async function reviseNode(db, p) {
  const title = p.title.trim();
  if (!title) throw new DomainError("titleRequired");
  return db.transaction(async (tx) => {
    const [n] = await tx.query(
      'select created_by as "createdBy", current_rev as "currentRev" from node where id = $1 and space_id = $2 for update',
      [p.nodeId, p.spaceId]
    );
    if (!n) throw new DomainError("notFound");
    if (n.createdBy !== p.userId) throw new DomainError("authorOnly");
    const rev = n.currentRev + 1;
    await tx.query(
      `insert into node_rev (node_id, rev, title, body, source, author_id) values ($1, $2, $3, $4, $5, $6)`,
      [p.nodeId, rev, title, (p.body ?? "").trim(), p.source?.trim() || null, p.userId]
    );
    await tx.query("update node set current_rev = $2 where id = $1", [p.nodeId, rev]);
    return rev;
  });
}
async function listRevisions(db, nodeId) {
  return db.query(
    `select r.rev, r.title, r.body, r.source, u.name as "authorName", r.created_at as "createdAt"
		   from node_rev r join app_user u on u.id = r.author_id where r.node_id = $1 order by r.rev desc`,
    [nodeId]
  );
}
async function linkNodes(db, p) {
  if (p.from === p.to) throw new DomainError("selfLink");
  return db.transaction(async (tx) => {
    const from = await nodeKind(tx, p.spaceId, p.from);
    const to = await nodeKind(tx, p.spaceId, p.to);
    if (!canLink(from.kind, p.rel, to.kind)) throw new DomainError("badLink");
    if (p.rel === "partOf" && to.createdBy !== p.userId) throw new DomainError("authorOnly");
    const [dup] = await tx.query(
      "select 1 from edge where from_node = $1 and to_node = $2 and rel = $3 and superseded_by is null",
      [p.from, p.to, p.rel]
    );
    if (dup) throw new DomainError("alreadyLinked");
    return insertEdge(tx, { spaceId: p.spaceId, rel: p.rel, from: p.from, to: p.to, toRev: to.currentRev, userId: p.userId });
  });
}
async function insertBetween(db, p) {
  if (!isUuid(p.edgeId)) throw new DomainError("notFound");
  return db.transaction(async (tx) => {
    const [e] = await tx.query(
      `select rel, from_node as "from", to_node as "to" from edge
			  where id = $1 and space_id = $2 and superseded_by is null`,
      [p.edgeId, p.spaceId]
    );
    if (!e) throw new DomainError("notFound");
    const from = await nodeKind(tx, p.spaceId, e.from);
    const to = await nodeKind(tx, p.spaceId, e.to);
    const plan = insertBetweenPlan(e.rel, from.kind, to.kind);
    if (!plan || !plan.lowerRels.includes(p.lowerRel)) throw new DomainError("badLink");
    const middle = await createNode(tx, {
      spaceId: p.spaceId,
      kind: plan.middleKind,
      title: p.title,
      body: p.body,
      userId: p.userId,
      link: { rel: e.rel, to: e.to }
    });
    const [lower] = await tx.query(
      `insert into edge (space_id, rel, from_node, to_node, to_rev, created_by) values ($1, $2, $3, $4, 1, $5) returning id`,
      [p.spaceId, p.lowerRel, e.from, middle, p.userId]
    );
    await tx.query("update edge set superseded_by = $2 where id = $1", [p.edgeId, lower.id]);
    return middle;
  });
}
async function parentsOf(db, nodeId) {
  return db.query(
    `select e.id as "edgeId", e.rel, n.id as "toId", n.kind as "toKind", r.title as "toTitle", e.anchor,
		        (e.to_rev is not null and e.to_rev < n.current_rev) as stale
		   from edge e
		   join node n on n.id = e.to_node
		   join node_rev r on r.node_id = n.id and r.rev = n.current_rev
		  where e.from_node = $1 and e.superseded_by is null
		  order by e.created_at`,
    [nodeId]
  );
}
async function loadSubgraph(db, rootId) {
  const ids = await db.query(
    `with recursive sub(id) as (
		   select $1::uuid
		   union
		   select e.from_node from edge e join sub on e.to_node = sub.id where e.superseded_by is null
		 ) select id from sub`,
    [rootId]
  );
  const idList = ids.map((r) => r.id);
  if (idList.length === 0) return { nodes: /* @__PURE__ */ new Map(), edges: [] };
  const nodes = await db.query(`select ${nodeCols} ${nodeFrom} where n.id = any($1::uuid[])`, [idList]);
  const edges = await db.query(
    `select id, rel, from_node as "from", to_node as "to", to_rev as "toRev", anchor, ord from edge
		  where superseded_by is null and to_node = any($1::uuid[]) and from_node = any($1::uuid[])
		  order by created_at`,
    [idList]
  );
  return { nodes: new Map(nodes.map((n) => [n.id, n])), edges };
}
async function getBodies(db, ids) {
  if (ids.length === 0) return {};
  const rows = await db.query(
    `select n.id, r.body, r.source from node n join node_rev r on r.node_id = n.id and r.rev = n.current_rev
		  where n.id = any($1::uuid[])`,
    [ids]
  );
  return Object.fromEntries(rows.map((r) => [r.id, { body: r.body, source: r.source }]));
}
async function moveBlock(db, p) {
  await db.transaction(async (tx) => {
    const doc = await nodeKind(tx, p.spaceId, p.docId);
    if (doc.kind !== "document") throw new DomainError("notFound");
    if (doc.createdBy !== p.userId) throw new DomainError("authorOnly");
    const blocks = await tx.query(
      `select id, ord from edge where to_node = $1 and rel = 'partOf' and superseded_by is null order by ord, created_at`,
      [p.docId]
    );
    const i = blocks.findIndex((b) => b.id === p.edgeId);
    if (i === -1) throw new DomainError("notFound");
    const j = p.dir === "up" ? i - 1 : i + 1;
    if (j < 0 || j >= blocks.length) return;
    await tx.query("update edge set ord = $2 where id = $1", [blocks[i].id, blocks[j].ord]);
    await tx.query("update edge set ord = $2 where id = $1", [blocks[j].id, blocks[i].ord]);
  });
}
async function listDocuments(db, spaceId) {
  return db.query(
    `select ${nodeCols},
		        (select count(*)::int from edge c where c.to_node = n.id and c.rel = 'partOf' and c.superseded_by is null) as "blockCount"
		   ${nodeFrom}
		  where n.space_id = $1 and n.kind = 'document'
		  order by n.created_at desc`,
    [spaceId]
  );
}
async function rootQuestions(db, spaceId) {
  return db.query(
    `select ${nodeCols},
		        (select count(*)::int from edge c where c.to_node = n.id and c.superseded_by is null) as "childCount"
		   ${nodeFrom}
		  where n.space_id = $1 and n.kind = 'question'
		    and not exists (select 1 from edge e where e.from_node = n.id and e.superseded_by is null)
		  order by n.created_at desc`,
    [spaceId]
  );
}
async function recentNodes(db, spaceId, limit = 12) {
  return db.query(
    `select ${nodeCols}, n.created_at as "createdAt" ${nodeFrom}
		  where n.space_id = $1 order by n.created_at desc limit $2`,
    [spaceId, limit]
  );
}
async function setInquiryStatus(db, p) {
  const [n] = await db.query(
    'select created_by as "createdBy" from node where id = $1 and space_id = $2',
    [p.nodeId, p.spaceId]
  );
  if (!n) throw new DomainError("notFound");
  if (n.createdBy !== p.userId) throw new DomainError("authorOnly");
  const note = (p.note ?? "").trim();
  if (p.status && p.status !== "exploring" && !note) throw new DomainError("noteRequired");
  if (p.absorbedInto) {
    if (p.absorbedInto === p.nodeId) throw new DomainError("selfLink");
    await nodeKind(db, p.spaceId, p.absorbedInto);
  }
  await db.query(
    "update node set inquiry_status = $2, inquiry_note = $3, absorbed_into = $4 where id = $1",
    [p.nodeId, p.status, note || null, p.absorbedInto || null]
  );
}
async function synthesize(db, p) {
  const ids = [...new Set(p.positionIds)];
  if (ids.length < 2) throw new DomainError("synthesisNeedsTwo");
  return db.transaction(async (tx) => {
    for (const id2 of ids) {
      const k = await nodeKind(tx, p.spaceId, id2);
      if (!canLink("synthesis", "synthesizes", k.kind)) throw new DomainError("badLink");
    }
    const id = await createNode(tx, {
      spaceId: p.spaceId,
      kind: "synthesis",
      title: p.title,
      body: p.body,
      userId: p.userId,
      link: p.questionId ? { rel: "answers", to: p.questionId } : { rel: "synthesizes", to: ids[0] }
    });
    for (const pid of p.questionId ? ids : ids.slice(1)) {
      await linkNodes(tx, { spaceId: p.spaceId, from: id, rel: "synthesizes", to: pid, userId: p.userId });
    }
    return id;
  });
}
async function addRikmaLink(db, p) {
  await nodeKind(db, p.spaceId, p.nodeId);
  const [row] = await db.query(
    `insert into rikma_link (space_id, node_id, rikma_id, rikma_name, kind, external_type, external_id, mission_id, title, created_by,
		                         status, status_at, open_mission_id)
		 values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, case when $11::text is null then null else now() end,
		         case when $6 = 'openMission' then $7 end)
		 returning id`,
    [p.spaceId, p.nodeId, p.rikma.id, p.rikma.name, p.kind, p.externalType, p.externalId, p.missionId ?? null, p.title, p.userId, p.status ?? null]
  );
  return row.id;
}
async function listRikmaLinks(db, nodeId) {
  return db.query(
    `select l.id, l.rikma_id as "rikmaId", l.rikma_name as "rikmaName", l.kind, l.external_type as "externalType",
		        l.external_id as "externalId", l.mission_id as "missionId", l.title, u.name as "authorName",
		        l.created_at as "createdAt", l.status, l.status_at as "statusAt", l.open_mission_id as "openMissionId"
		   from rikma_link l join app_user u on u.id = l.created_by
		  where l.node_id = $1 order by l.created_at desc`,
    [nodeId]
  );
}
async function setStance(db, p) {
  if (p.value === null) {
    await db.query("delete from stance where user_id = $1 and node_id = $2", [p.userId, p.nodeId]);
    return;
  }
  await db.query(
    `insert into stance (user_id, node_id, value, public) values ($1, $2, $3, $4)
		 on conflict (user_id, node_id) do update set value = excluded.value, public = excluded.public, updated_at = now()`,
    [p.userId, p.nodeId, p.value, p.public]
  );
}
async function getStances(db, nodeId, userId) {
  const published = await db.query(
    `select u.name, s.value from stance s join app_user u on u.id = s.user_id
		  where s.node_id = $1 and s.public order by s.updated_at desc`,
    [nodeId]
  );
  let mine = null;
  if (userId) {
    const [row] = await db.query(
      "select value, public from stance where user_id = $1 and node_id = $2",
      [userId, nodeId]
    );
    mine = row ?? null;
  }
  return { mine, published };
}

// src/lib/i18n/en.json
var en_default = {
  app: {
    name: "Ivory Tower",
    tagline: "An argument map for inquiry that branches",
    intro: "Nobody here decides who is right. A question can hold several positions, any position can branch, and any claim can gather arguments for and against, and evidence, as deep as it needs to go. Every path stays open until the people walking it reach its end, and a dead end stays on the map as part of what we know.",
    license: "Content in public spaces is published under {{license}}.",
    ephemeral: "Demo mode: this site has no database connected yet (DATABASE_URL), so everything written here will be lost."
  },
  nav: {
    home: "Spaces",
    signIn: "Sign in",
    signOut: "Sign out",
    hello: "Hi, {{name}}",
    language: "Language",
    languages: {
      he: "\u05E2\u05D1\u05E8\u05D9\u05EA",
      en: "English",
      ru: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439"
    }
  },
  login: {
    title: "Sign in",
    lead: "In this version you sign in with a display name only, no password. Signing in with a 1lev1 account comes later.",
    name: "Display name",
    submit: "Sign in"
  },
  spaces: {
    title: "Spaces",
    empty: "No spaces yet. Open the first one.",
    nodes: "{{count}} nodes",
    create: "New space",
    slug: "Address (lowercase latin letters, digits and dashes)",
    spaceTitle: "Space name",
    description: "What is being explored here",
    submit: "Open the space",
    signInToCreate: "Sign in to open a space.",
    rikma: "Rikma holding the space (optional)",
    noRikma: "No rikma",
    visibility: "Who can see it",
    public: "Everyone",
    members: "The rikma's members only",
    membersBadge: "Rikma members only",
    writePolicy: "Who can respond",
    writeAnyone: "Anyone who can see it",
    writeMembers: "The rikma's members only",
    writeMembersBadge: "Only rikma members respond"
  },
  space: {
    questions: "Open questions",
    noQuestions: "No questions in this space yet.",
    newQuestion: "New question",
    recent: "Recently added",
    responses: "{{count}} responses",
    documents: "Documents",
    noDocuments: "No documents yet.",
    newDocument: "New document",
    blocks: "{{count}} blocks",
    docTitle: "Document title",
    docIntro: "Introduction (optional)",
    heldBy: "A space of the rikma {{name}}",
    readOnly: "Only members of the rikma {{name}} respond in this space. You can read everything and mark your own stance."
  },
  kind: {
    question: "Question",
    position: "Position",
    argument: "Argument",
    evidence: "Evidence",
    synthesis: "Synthesis",
    document: "Document"
  },
  rel: {
    answers: "answers",
    refines: "branches from",
    supports: "for",
    opposes: "against",
    premise: "premise of",
    synthesizes: "unites",
    arisesFrom: "arises from",
    alternativeTo: "alternative to",
    partOf: "part of"
  },
  relGroup: {
    answers: "Positions",
    synthesizes: "Syntheses",
    refines: "Branches",
    supports: "For",
    opposes: "Against",
    premise: "Premises",
    arisesFrom: "Questions raised here",
    alternativeTo: "Alternatives",
    partOf: "Blocks"
  },
  status: {
    unchallenged: "Not yet challenged",
    contested: "Open objection",
    answered: "Objections answered",
    unsupported: "No argument for it yet",
    explain: "Status comes from the shape of the map, not from a vote: it says where the inquiry stands, not who is right.",
    open: "{{count}} open objections",
    met: "{{count}} objections answered"
  },
  inquiry: {
    label: "Inquiry status of this branch",
    none: "Not set",
    exploring: "Exploring",
    concluded: "Concluded",
    deadEnd: "Dead end",
    parked: "Parked",
    note: "Reason (required unless exploring)",
    absorbedInto: "Absorbed into node (id, optional)",
    absorbedBadge: "Absorbed into",
    save: "Update",
    authorOnly: "Only the node's author sets its inquiry status."
  },
  node: {
    by: "Written by {{name}}",
    attributed: "Attributed to: {{who}}",
    rev: "Revision {{rev}}",
    history: "Revision history",
    edit: "Edit (new revision)",
    source: "Source",
    respondsTo: "Responds to:",
    stale: "The claim changed after this response was written",
    treeView: "Full tree view",
    listView: "Node view",
    repeat: "Also appears elsewhere on the map",
    permalink: "Id",
    nothingYet: "No responses yet. You can be the first."
  },
  add: {
    title: "Add here",
    answer: "Position (an answer)",
    branch: "Branch (X.x)",
    argumentFor: "Argument for",
    argumentAgainst: "Argument against",
    evidenceFor: "Evidence for",
    evidenceAgainst: "Evidence against",
    premise: "A premise the argument rests on",
    question: "A question this raises",
    what: "What are you adding",
    claim: "The claim in one sentence",
    body: "Details",
    source: "Source (link, DOI, citation)",
    attributedTo: "Attributed to (optional: Kant, a paper, a school)",
    submit: "Add",
    signIn: "Sign in to add.",
    alternative: "Alternative (a competing version)"
  },
  link: {
    title: "Link an existing node here",
    lead: "One argument can serve several claims. Paste the id of a node from this space.",
    nodeId: "Node id",
    rel: "Relation",
    submit: "Link"
  },
  insert: {
    title: "Insert a step",
    lead: 'The link "{{from}}" \u2192 "{{to}}" will pass through a new claim. The old link stays in the history.',
    lowerRel: 'How "{{from}}" relates to the new step',
    submit: "Insert the step"
  },
  synth: {
    title: "Synthesize positions",
    lead: "Pick at least two positions the arguments justify uniting. Nothing is deleted: the synthesis points at all of them.",
    submit: "Create synthesis"
  },
  stance: {
    title: "My stance",
    agree: "Agree",
    disagree: "Disagree",
    unsure: "Unsure",
    clear: "Clear",
    public: "Publish my stance",
    published: "Published stances",
    privateNote: "Your stance is private by default. No tally here decides anything."
  },
  edit: {
    title: "New revision",
    submit: "Save revision",
    cancel: "Back"
  },
  error: {
    nameRequired: "A name is required.",
    titleRequired: "Write the claim.",
    titleTooLong: "The claim is too long. One sentence; the rest goes in the details.",
    badSlug: "The address may hold only lowercase latin letters, digits and dashes.",
    slugTaken: "That address is taken.",
    needsParent: "Only a question can stand on its own. Everything else responds to something.",
    badLink: "That relation does not fit these kinds of nodes.",
    notFound: "Node not found in this space.",
    authorOnly: "Only the node's author can do that. You can respond with an argument or open a branch.",
    selfLink: "A node cannot point at itself.",
    alreadyLinked: "That link already exists.",
    noteRequired: "A reason is required.",
    synthesisNeedsTwo: "A synthesis needs at least two positions.",
    signIn: "Sign in first.",
    badAnchor: "The selected passage was not captured. Select it again.",
    levSignIn: "Sign in through 1lev1 to work with a rikma.",
    levUnavailable: "1lev1 is not reachable right now. Try again in a moment.",
    levForbidden: "1lev1 did not allow this. Your session may have expired; sign in again.",
    levRefused: "The rikma did not accept the request.",
    notRikmaMember: "You are not a member of that rikma.",
    badVisibility: "Unknown visibility.",
    membersNeedRikma: "A members-only space needs a rikma to hold it.",
    spaceNotFound: "Space not found.",
    membersOnly: "Only members of the rikma that holds this space contribute to it.",
    notADocument: "That node is not a document.",
    passageNotFound: "Those words do not appear in that node. Quote the passage exactly as it reads.",
    passageAmbiguous: "Those words appear more than once in that node. Say which occurrence, or quote a longer passage.",
    bridgeOff: "Working with rikmas is not available here."
  },
  passage: {
    against: "Against",
    for: "For",
    alternative: "Alternative",
    question: "Question"
  },
  doc: {
    empty: "This document is empty. Add its first block.",
    selectHint: "Select a passage to answer it: against, for, an alternative, or a question. Every response goes on the map; the document itself does not change.",
    addBlock: "Add a block",
    blockKind: "Block kind",
    markdownHint: "Formatting: **bold**, *italic*, [link](https://\u2026), ## heading, - list, > quote",
    include: "Include an existing node",
    moveUp: "Up",
    moveDown: "Down",
    authorOnlyBlocks: "Only the document's author adds blocks. Anyone can answer any passage.",
    notes: "Responses",
    wholeBlock: "On the whole block",
    readOriginal: "Original",
    readSideBySide: "Side by side",
    alternativeBy: "{{name}}'s alternative",
    readAs: "Read this block as:",
    orphan: "The passage this response refers to is no longer in the text",
    respondTitle: "Respond to a passage",
    cancel: "Cancel",
    quoted: "Passage:",
    open: "Open node",
    edit: "Edit"
  },
  bridge: {
    title: "Into rikma work",
    lead: "When a branch reaches something that needs doing, open it as a mission or a process in one of your 1lev1 rikmas. In a rikma with several members it is a proposal, decided by that rikma's own consent rules. Nothing is decided here.",
    rikma: "Rikma",
    kind: "Open as",
    mission: "Open mission",
    process: "Process",
    name: "Name",
    note: "A note to the rikma (optional)",
    submit: "Open in the rikma",
    noRikmas: "You are not a member of any 1lev1 rikma.",
    links: "Led to rikma work",
    missionMade: "Mission",
    processMade: "Process",
    by: "by {{name}}",
    open: "Open the rikma in 1lev1",
    done: "Opened in the rikma.",
    backLink: "The full discussion in Ivory Tower",
    state: {
      proposed: "Awaiting the rikma's consent",
      open: "Approved, the mission is open",
      taken: "Taken, in progress",
      notApproved: "The proposal closed without becoming a mission",
      removed: "Removed from the rikma"
    },
    asOf: "As of {{when}}",
    openVote: "Open the proposal in 1lev1"
  },
  tree: {
    expandAll: "Expand all",
    collapseAll: "Collapse all",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    zoomReset: "Actual size",
    show: "Show {{count}} responses",
    hide: "Collapse responses",
    hint: "Parallel branches sit side by side; a wide tree scrolls sideways.",
    label: "Argument tree",
    fit: "Fit to width"
  }
};

// src/lib/model/tree.ts
var REL_ORDER = {
  partOf: -1,
  answers: 0,
  alternativeTo: 1,
  synthesizes: 1,
  refines: 2,
  supports: 3,
  opposes: 4,
  premise: 5,
  arisesFrom: 6
};
function childrenIndex(edges) {
  const idx = /* @__PURE__ */ new Map();
  for (const e of edges) {
    const list = idx.get(e.to) ?? [];
    list.push(e);
    idx.set(e.to, list);
  }
  for (const list of idx.values()) {
    list.sort((a, b) => REL_ORDER[a.rel] - REL_ORDER[b.rel] || (a.ord ?? 0) - (b.ord ?? 0));
  }
  return idx;
}
function buildTree(rootId, nodes, edges, maxDepth = 12) {
  const root = nodes.get(rootId);
  if (!root) return null;
  const idx = childrenIndex(edges);
  const seen = /* @__PURE__ */ new Set();
  const walk = (node, via, parent, depth) => {
    const repeat = seen.has(node.id);
    seen.add(node.id);
    const stale = !!(via && parent && via.toRev !== null && via.toRev < parent.currentRev);
    const children = [];
    if (!repeat && depth < maxDepth) {
      for (const e of idx.get(node.id) ?? []) {
        const child = nodes.get(e.from);
        if (child) children.push(walk(child, e, node, depth + 1));
      }
    }
    return { node, via, stale, repeat, children };
  };
  return walk(root, null, null, 0);
}

// src/lib/server/docView.ts
async function buildDocument(db, docId, nodes, edges) {
  const idx = childrenIndex(edges);
  const blocks = (idx.get(docId) ?? []).filter((e) => e.rel === "partOf" && nodes.has(e.from));
  const responses = (target) => (idx.get(target.id) ?? []).filter((e) => e.rel !== "partOf" && nodes.has(e.from)).map((e) => ({
    edgeId: e.id,
    rel: e.rel,
    anchor: e.anchor ?? null,
    stale: e.toRev !== null && e.toRev < target.currentRev,
    child: nodes.get(e.from)
  }));
  const shaped = blocks.map((e) => {
    const block = nodes.get(e.from);
    const resp = responses(block);
    return {
      edgeId: e.id,
      block,
      responses: resp,
      alternatives: resp.filter((r) => r.rel === "alternativeTo").map((r) => ({ node: r.child, responses: responses(r.child) }))
    };
  });
  const ids = shaped.flatMap((b) => [b.block.id, ...b.alternatives.map((a) => a.node.id)]);
  const bodies = await getBodies(db, ids);
  return shaped.map((b) => ({
    ...b,
    body: bodies[b.block.id]?.body ?? "",
    source: bodies[b.block.id]?.source ?? null,
    alternatives: b.alternatives.map((a) => ({ ...a, body: bodies[a.node.id]?.body ?? "" }))
  }));
}

// src/lib/text/markdown.ts
var ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
var escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ESC[c]);
function safeHref(url) {
  const u = url.trim();
  return /^(https?:\/\/|mailto:)/i.test(u) ? u : null;
}
function renderInline(src) {
  let out = "";
  let i = 0;
  while (i < src.length) {
    const rest = src.slice(i);
    let m;
    if (m = rest.match(/^`([^`]+)`/)) {
      out += `<code>${escapeHtml(m[1])}</code>`;
    } else if (m = rest.match(/^\*\*(?=\S)([\s\S]*?\S)\*\*/)) {
      out += `<strong>${renderInline(m[1])}</strong>`;
    } else if (m = rest.match(/^\*(?=[^\s*])([\s\S]*?[^\s*])\*/)) {
      out += `<em>${renderInline(m[1])}</em>`;
    } else if (m = rest.match(/^\[([^\]]+)\]\(([^)\s]+)\)/)) {
      const href = safeHref(m[2]);
      out += href ? `<a href="${escapeHtml(href)}" rel="noopener nofollow ugc" target="_blank">${renderInline(m[1])}</a>` : escapeHtml(m[0]);
    } else {
      out += escapeHtml(src[i]);
      i += 1;
      continue;
    }
    i += m[0].length;
  }
  return out;
}
function renderMarkdown(src) {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const html = [];
  let para = [];
  let list = null;
  let quote = [];
  const flushPara = () => {
    if (para.length) html.push(`<p>${para.map(renderInline).join("<br>")}</p>`);
    para = [];
  };
  const flushList = () => {
    if (list) html.push(`<${list.tag}>${list.items.map((x) => `<li>${renderInline(x)}</li>`).join("")}</${list.tag}>`);
    list = null;
  };
  const flushQuote = () => {
    if (quote.length) html.push(`<blockquote>${renderMarkdown(quote.join("\n"))}</blockquote>`);
    quote = [];
  };
  const flushAll = () => {
    flushPara();
    flushList();
    flushQuote();
  };
  for (const line of lines) {
    let m;
    if (!line.trim()) {
      flushAll();
    } else if (m = line.match(/^>\s?(.*)$/)) {
      flushPara();
      flushList();
      quote.push(m[1]);
    } else if (m = line.match(/^(#{2,3})\s+(.+)$/)) {
      flushAll();
      const level = m[1].length === 2 ? 3 : 4;
      html.push(`<h${level}>${renderInline(m[2])}</h${level}>`);
    } else if (m = line.match(/^\s*(?:[-*]|(\d+)\.)\s+(.+)$/)) {
      flushPara();
      flushQuote();
      const tag = m[1] ? "ol" : "ul";
      if (!list || list.tag !== tag) {
        flushList();
        list = { tag, items: [] };
      }
      list.items.push(m[2]);
    } else {
      flushList();
      flushQuote();
      para.push(line.trim());
    }
  }
  flushAll();
  return html.join("");
}

// src/lib/server/levBridge.ts
var RIKMA_TTL_MS = 5 * 6e4;
function describeForRikma(p) {
  const paras = [p.note?.trim(), p.title.trim(), p.body.trim()].filter(Boolean);
  const html = paras.map((x) => `<p>${escapeHtml(x).replace(/\n/g, "<br>")}</p>`).join("") + `<p><a href="${escapeHtml(p.url)}">${escapeHtml(p.linkLabel)}</a></p>`;
  const text = [...paras, `${p.linkLabel}: ${p.url}`].join("\n\n");
  return { html, text };
}
function rikmaUrl(cfg, rikmaId) {
  return `${cfg.levUrl}/moach/${encodeURIComponent(rikmaId)}`;
}
function workUrl(cfg, l) {
  if (l.externalType === "pendm" && (l.status === null || l.status === "proposed")) {
    return `${cfg.levUrl}/moach/${encodeURIComponent(l.rikmaId)}/votes/pendm/${encodeURIComponent(l.externalId)}`;
  }
  return rikmaUrl(cfg, l.rikmaId);
}

// src/lib/model/status.ts
function computeStatuses(nodeIdsIn, edges) {
  const nodeIds = [...nodeIdsIn];
  const opposers = /* @__PURE__ */ new Map();
  const supported = /* @__PURE__ */ new Set();
  for (const e of edges) {
    if (e.rel === "opposes") {
      const list = opposers.get(e.to) ?? [];
      list.push(e.from);
      opposers.set(e.to, list);
    } else if (e.rel === "supports") {
      supported.add(e.to);
    }
  }
  const ids = new Set(nodeIds);
  for (const [to, list] of opposers) {
    ids.add(to);
    for (const f of list) ids.add(f);
  }
  const label = /* @__PURE__ */ new Map();
  let changed = true;
  while (changed) {
    changed = false;
    for (const id of ids) {
      if (label.has(id)) continue;
      const ops = opposers.get(id) ?? [];
      if (ops.every((o) => label.get(o) === "out")) {
        label.set(id, "in");
        changed = true;
      } else if (ops.some((o) => label.get(o) === "in")) {
        label.set(id, "out");
        changed = true;
      }
    }
  }
  const stands = (id) => label.get(id) !== "out";
  const out = /* @__PURE__ */ new Map();
  for (const id of nodeIds) {
    const ops = opposers.get(id) ?? [];
    const open = ops.filter((o) => stands(o)).length;
    out.set(id, {
      status: ops.length === 0 ? "unchallenged" : open > 0 ? "contested" : "answered",
      supported: supported.has(id),
      openObjections: open,
      answeredObjections: ops.length - open
    });
  }
  return out;
}

// src/lib/model/types.ts
var NODE_KINDS = ["question", "position", "argument", "evidence", "synthesis", "document"];
var RELS = [
  "answers",
  // position|synthesis → question
  "refines",
  // position → position|synthesis   (a branch: X.x under X)
  "supports",
  // argument|evidence → claim       (for)
  "opposes",
  // argument|evidence → claim        (against)
  "premise",
  // argument → argument              (an assumption the argument rests on)
  "synthesizes",
  // synthesis → position|synthesis (a merge that keeps both sides)
  "arisesFrom",
  // question → any node           (a question this node raises)
  "alternativeTo",
  // position|argument → claim (a competing version of the same point)
  "partOf"
  // claim|question → document          (a block of a document, ordered by `ord`)
];
var INQUIRY_STATUSES = ["exploring", "concluded", "deadEnd", "parked"];
var STANCE_VALUES = ["agree", "disagree", "unsure"];

// src/lib/anchor/quote.ts
var CONTEXT = 32;
function makeQuote(text, start, end, context = CONTEXT) {
  const s = Math.max(0, Math.min(start, end));
  const e = Math.min(text.length, Math.max(start, end));
  return {
    exact: text.slice(s, e),
    prefix: text.slice(Math.max(0, s - context), s),
    suffix: text.slice(e, e + context)
  };
}

// src/lib/server/mcp/passage.ts
var ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
function plainText(title, body) {
  const bodyText = renderMarkdown(body).replace(/<[^>]*>/g, "").replace(/&(amp|lt|gt|quot|#39);/g, (m) => ENTITIES[m]);
  return title + bodyText;
}
function anchorFor(title, body, exact, occurrence) {
  const text = plainText(title, body);
  const want = exact.trim();
  if (!want) throw new DomainError("passageNotFound");
  const at = [];
  for (let i = text.indexOf(want); i !== -1; i = text.indexOf(want, i + 1)) at.push(i);
  if (at.length === 0) throw new DomainError("passageNotFound");
  if (at.length > 1 && occurrence === void 0) throw new DomainError("passageAmbiguous");
  const start = at[(occurrence ?? 1) - 1];
  if (start === void 0) throw new DomainError("passageNotFound");
  return makeQuote(text, start, start + want.length);
}

// src/lib/i18n/he.json
var he_default = {
  app: {
    name: "\u05DE\u05D2\u05D3\u05DC \u05D4\u05E9\u05DF",
    tagline: "\u05DE\u05E4\u05EA \u05D8\u05D9\u05E2\u05D5\u05E0\u05D9\u05DD \u05DC\u05D7\u05E7\u05D9\u05E8\u05D4 \u05E9\u05DE\u05EA\u05E4\u05E6\u05DC\u05EA",
    intro: "\u05DB\u05D0\u05DF \u05DC\u05D0 \u05DE\u05DB\u05E8\u05D9\u05E2\u05D9\u05DD \u05DE\u05D9 \u05E6\u05D5\u05D3\u05E7. \u05DB\u05DC \u05E9\u05D0\u05DC\u05D4 \u05D9\u05DB\u05D5\u05DC\u05D4 \u05DC\u05E7\u05D1\u05DC \u05DB\u05DE\u05D4 \u05E2\u05DE\u05D3\u05D5\u05EA, \u05DB\u05DC \u05E2\u05DE\u05D3\u05D4 \u05D9\u05DB\u05D5\u05DC\u05D4 \u05DC\u05D4\u05EA\u05E4\u05E6\u05DC, \u05D5\u05DC\u05DB\u05DC \u05D8\u05E2\u05E0\u05D4 \u05D0\u05E4\u05E9\u05E8 \u05DC\u05D4\u05D5\u05E1\u05D9\u05E3 \u05D8\u05D9\u05E2\u05D5\u05E0\u05D9\u05DD \u05D1\u05E2\u05D3 \u05D5\u05E0\u05D2\u05D3 \u05D5\u05E8\u05D0\u05D9\u05D5\u05EA, \u05DC\u05E2\u05D5\u05DE\u05E7 \u05DB\u05DB\u05DC \u05E9\u05E6\u05E8\u05D9\u05DA. \u05DB\u05DC \u05E0\u05EA\u05D9\u05D1 \u05E0\u05E9\u05D0\u05E8 \u05E4\u05EA\u05D5\u05D7 \u05E2\u05D3 \u05E9\u05DE\u05D9 \u05E9\u05D4\u05D5\u05DC\u05DA \u05D1\u05D5 \u05DE\u05D2\u05D9\u05E2 \u05DC\u05E1\u05D5\u05E4\u05D5, \u05D5\u05DE\u05D4 \u05E9\u05D4\u05EA\u05D1\u05E8\u05E8 \u05DB\u05DE\u05D1\u05D5\u05D9 \u05E1\u05EA\u05D5\u05DD \u05E0\u05E9\u05D0\u05E8 \u05D1\u05DE\u05E4\u05D4 \u05DB\u05D7\u05DC\u05E7 \u05DE\u05D4\u05D9\u05D3\u05E2.",
    license: "\u05D4\u05EA\u05D5\u05DB\u05DF \u05D1\u05DE\u05E8\u05D7\u05D1\u05D9\u05DD \u05D4\u05E6\u05D9\u05D1\u05D5\u05E8\u05D9\u05D9\u05DD \u05DE\u05EA\u05E4\u05E8\u05E1\u05DD \u05D1\u05E8\u05D9\u05E9\u05D9\u05D5\u05DF {{license}}.",
    ephemeral: "\u05DE\u05E6\u05D1 \u05D4\u05D3\u05D2\u05DE\u05D4: \u05DC\u05D0\u05EA\u05E8 \u05D4\u05D6\u05D4 \u05E2\u05D5\u05D3 \u05DC\u05D0 \u05DE\u05D7\u05D5\u05D1\u05E8 \u05DE\u05E1\u05D3 \u05E0\u05EA\u05D5\u05E0\u05D9\u05DD (DATABASE_URL), \u05D5\u05DC\u05DB\u05DF \u05DB\u05DC \u05DE\u05D4 \u05E9\u05E0\u05DB\u05EA\u05D1 \u05DB\u05D0\u05DF \u05D9\u05D9\u05DE\u05D7\u05E7."
  },
  nav: {
    home: "\u05DE\u05E8\u05D7\u05D1\u05D9\u05DD",
    signIn: "\u05DB\u05E0\u05D9\u05E1\u05D4",
    signOut: "\u05D9\u05E6\u05D9\u05D0\u05D4",
    hello: "\u05E9\u05DC\u05D5\u05DD, {{name}}",
    language: "\u05E9\u05E4\u05D4",
    languages: {
      he: "\u05E2\u05D1\u05E8\u05D9\u05EA",
      en: "English",
      ru: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439"
    }
  },
  login: {
    title: "\u05DB\u05E0\u05D9\u05E1\u05D4",
    lead: "\u05D1\u05D2\u05E8\u05E1\u05D4 \u05D4\u05D6\u05D5 \u05E0\u05DB\u05E0\u05E1\u05D9\u05DD \u05E2\u05DD \u05E9\u05DD \u05EA\u05E6\u05D5\u05D2\u05D4 \u05D1\u05DC\u05D1\u05D3, \u05D1\u05DC\u05D9 \u05E1\u05D9\u05E1\u05DE\u05D4. \u05D4\u05EA\u05D7\u05D1\u05E8\u05D5\u05EA \u05E2\u05DD \u05D7\u05E9\u05D1\u05D5\u05DF 1lev1 \u05EA\u05D2\u05D9\u05E2 \u05D1\u05D4\u05DE\u05E9\u05DA.",
    name: "\u05E9\u05DD \u05EA\u05E6\u05D5\u05D2\u05D4",
    submit: "\u05DB\u05E0\u05D9\u05E1\u05D4"
  },
  spaces: {
    title: "\u05DE\u05E8\u05D7\u05D1\u05D9\u05DD",
    empty: "\u05E2\u05D5\u05D3 \u05D0\u05D9\u05DF \u05DE\u05E8\u05D7\u05D1\u05D9\u05DD. \u05E4\u05EA\u05D7\u05D5 \u05D0\u05EA \u05D4\u05E8\u05D0\u05E9\u05D5\u05DF.",
    nodes: "{{count}} \u05E6\u05DE\u05EA\u05D9\u05DD",
    create: "\u05DE\u05E8\u05D7\u05D1 \u05D7\u05D3\u05E9",
    slug: "\u05DB\u05EA\u05D5\u05D1\u05EA (\u05D0\u05D5\u05EA\u05D9\u05D5\u05EA \u05DC\u05D8\u05D9\u05E0\u05D9\u05D5\u05EA \u05E7\u05D8\u05E0\u05D5\u05EA, \u05E1\u05E4\u05E8\u05D5\u05EA \u05D5\u05DE\u05E7\u05E3)",
    spaceTitle: "\u05E9\u05DD \u05D4\u05DE\u05E8\u05D7\u05D1",
    description: "\u05E2\u05DC \u05DE\u05D4 \u05D7\u05D5\u05E7\u05E8\u05D9\u05DD \u05DB\u05D0\u05DF",
    submit: "\u05E4\u05EA\u05D9\u05D7\u05EA \u05D4\u05DE\u05E8\u05D7\u05D1",
    signInToCreate: "\u05DB\u05D3\u05D9 \u05DC\u05E4\u05EA\u05D5\u05D7 \u05DE\u05E8\u05D7\u05D1 \u05E6\u05E8\u05D9\u05DA \u05DC\u05D4\u05D9\u05DB\u05E0\u05E1.",
    rikma: "\u05E8\u05E7\u05DE\u05D4 \u05E9\u05DE\u05D7\u05D6\u05D9\u05E7\u05D4 \u05D0\u05EA \u05D4\u05DE\u05E8\u05D7\u05D1 (\u05DC\u05D0 \u05D7\u05D5\u05D1\u05D4)",
    noRikma: "\u05D1\u05DC\u05D9 \u05E8\u05E7\u05DE\u05D4",
    visibility: "\u05DE\u05D9 \u05E8\u05D5\u05D0\u05D4",
    public: "\u05DB\u05D5\u05DC\u05DD",
    members: "\u05E8\u05E7 \u05D7\u05D1\u05E8\u05D9 \u05D4\u05E8\u05E7\u05DE\u05D4",
    membersBadge: "\u05E8\u05E7 \u05DC\u05D7\u05D1\u05E8\u05D9 \u05D4\u05E8\u05E7\u05DE\u05D4",
    writePolicy: "\u05DE\u05D9 \u05DE\u05D2\u05D9\u05D1",
    writeAnyone: "\u05DB\u05DC \u05DE\u05D9 \u05E9\u05E8\u05D5\u05D0\u05D4",
    writeMembers: "\u05E8\u05E7 \u05D7\u05D1\u05E8\u05D9 \u05D4\u05E8\u05E7\u05DE\u05D4",
    writeMembersBadge: "\u05E8\u05E7 \u05D7\u05D1\u05E8\u05D9 \u05D4\u05E8\u05E7\u05DE\u05D4 \u05DE\u05D2\u05D9\u05D1\u05D9\u05DD"
  },
  space: {
    questions: "\u05E9\u05D0\u05DC\u05D5\u05EA \u05E4\u05EA\u05D5\u05D7\u05D5\u05EA",
    noQuestions: "\u05E2\u05D5\u05D3 \u05D0\u05D9\u05DF \u05E9\u05D0\u05DC\u05D5\u05EA \u05D1\u05DE\u05E8\u05D7\u05D1 \u05D4\u05D6\u05D4.",
    newQuestion: "\u05E9\u05D0\u05DC\u05D4 \u05D7\u05D3\u05E9\u05D4",
    recent: "\u05E0\u05D5\u05E1\u05E3 \u05DC\u05D0\u05D7\u05E8\u05D5\u05E0\u05D4",
    responses: "{{count}} \u05EA\u05D2\u05D5\u05D1\u05D5\u05EA",
    documents: "\u05DE\u05E1\u05DE\u05DB\u05D9\u05DD",
    noDocuments: "\u05E2\u05D5\u05D3 \u05D0\u05D9\u05DF \u05DE\u05E1\u05DE\u05DB\u05D9\u05DD.",
    newDocument: "\u05DE\u05E1\u05DE\u05DA \u05D7\u05D3\u05E9",
    blocks: "{{count}} \u05D1\u05DC\u05D5\u05E7\u05D9\u05DD",
    docTitle: "\u05E9\u05DD \u05D4\u05DE\u05E1\u05DE\u05DA",
    docIntro: "\u05DE\u05D1\u05D5\u05D0 (\u05DC\u05D0 \u05D7\u05D5\u05D1\u05D4)",
    heldBy: "\u05DE\u05E8\u05D7\u05D1 \u05E9\u05DC \u05D4\u05E8\u05E7\u05DE\u05D4 {{name}}",
    readOnly: "\u05E8\u05E7 \u05D7\u05D1\u05E8\u05D9 \u05D4\u05E8\u05E7\u05DE\u05D4 {{name}} \u05DE\u05D2\u05D9\u05D1\u05D9\u05DD \u05D1\u05DE\u05E8\u05D7\u05D1 \u05D4\u05D6\u05D4. \u05D0\u05E4\u05E9\u05E8 \u05DC\u05E7\u05E8\u05D5\u05D0 \u05D4\u05DB\u05DC \u05D5\u05DC\u05E1\u05DE\u05DF \u05E2\u05DE\u05D3\u05D4 \u05D0\u05D9\u05E9\u05D9\u05EA."
  },
  kind: {
    question: "\u05E9\u05D0\u05DC\u05D4",
    position: "\u05E2\u05DE\u05D3\u05D4",
    argument: "\u05D8\u05D9\u05E2\u05D5\u05DF",
    evidence: "\u05E8\u05D0\u05D9\u05D4",
    synthesis: "\u05E1\u05D9\u05E0\u05EA\u05D6\u05D4",
    document: "\u05DE\u05E1\u05DE\u05DA"
  },
  rel: {
    answers: "\u05E2\u05D5\u05E0\u05D4 \u05E2\u05DC",
    refines: "\u05DE\u05E4\u05E6\u05DC/\u05DE\u05D7\u05D3\u05D3 \u05D0\u05EA",
    supports: "\u05D1\u05E2\u05D3",
    opposes: "\u05E0\u05D2\u05D3",
    premise: "\u05D4\u05E0\u05D7\u05D4 \u05E9\u05DC",
    synthesizes: "\u05DE\u05D0\u05D7\u05D3 \u05D0\u05EA",
    arisesFrom: "\u05E2\u05D5\u05DC\u05D4 \u05DE\u05EA\u05D5\u05DA",
    alternativeTo: "\u05D7\u05DC\u05D5\u05E4\u05D4 \u05DC",
    partOf: "\u05D7\u05DC\u05E7 \u05DE"
  },
  relGroup: {
    answers: "\u05E2\u05DE\u05D3\u05D5\u05EA",
    synthesizes: "\u05E1\u05D9\u05E0\u05EA\u05D6\u05D5\u05EA",
    refines: "\u05E2\u05E0\u05E4\u05D9\u05DD",
    supports: "\u05D1\u05E2\u05D3",
    opposes: "\u05E0\u05D2\u05D3",
    premise: "\u05D4\u05E0\u05D7\u05D5\u05EA",
    arisesFrom: "\u05E9\u05D0\u05DC\u05D5\u05EA \u05E9\u05E2\u05D5\u05DC\u05D5\u05EA \u05DE\u05DB\u05D0\u05DF",
    alternativeTo: "\u05D7\u05DC\u05D5\u05E4\u05D5\u05EA",
    partOf: "\u05D1\u05DC\u05D5\u05E7\u05D9\u05DD"
  },
  status: {
    unchallenged: "\u05DC\u05D0 \u05E0\u05D5\u05E1\u05D4 \u05DC\u05D4\u05E4\u05E8\u05D9\u05DA",
    contested: "\u05D9\u05E9 \u05D4\u05EA\u05E0\u05D2\u05D3\u05D5\u05EA \u05E4\u05EA\u05D5\u05D7\u05D4",
    answered: "\u05D4\u05D4\u05EA\u05E0\u05D2\u05D3\u05D5\u05D9\u05D5\u05EA \u05E0\u05E2\u05E0\u05D5",
    unsupported: "\u05D0\u05D9\u05DF \u05E2\u05D3\u05D9\u05D9\u05DF \u05D8\u05D9\u05E2\u05D5\u05DF \u05D1\u05E2\u05D3",
    explain: "\u05D4\u05DE\u05E6\u05D1 \u05E0\u05D2\u05D6\u05E8 \u05DE\u05DE\u05D1\u05E0\u05D4 \u05D4\u05DE\u05E4\u05D4 \u05D5\u05DC\u05D0 \u05DE\u05D4\u05E6\u05D1\u05E2\u05D4: \u05D4\u05D5\u05D0 \u05D0\u05D5\u05DE\u05E8 \u05D0\u05D9\u05E4\u05D4 \u05D4\u05D7\u05E7\u05D9\u05E8\u05D4 \u05E2\u05D5\u05DE\u05D3\u05EA, \u05DC\u05D0 \u05DE\u05D9 \u05E6\u05D5\u05D3\u05E7.",
    open: "{{count}} \u05D4\u05EA\u05E0\u05D2\u05D3\u05D5\u05D9\u05D5\u05EA \u05E4\u05EA\u05D5\u05D7\u05D5\u05EA",
    met: "{{count}} \u05D4\u05EA\u05E0\u05D2\u05D3\u05D5\u05D9\u05D5\u05EA \u05E0\u05E2\u05E0\u05D5"
  },
  inquiry: {
    label: "\u05DE\u05E6\u05D1 \u05D4\u05D7\u05E7\u05D9\u05E8\u05D4 \u05E9\u05DC \u05D4\u05E2\u05E0\u05E3",
    none: "\u05DC\u05D0 \u05E6\u05D5\u05D9\u05DF",
    exploring: "\u05D1\u05D7\u05E7\u05D9\u05E8\u05D4",
    concluded: "\u05D4\u05D2\u05D9\u05E2 \u05DC\u05DE\u05E1\u05E7\u05E0\u05D4",
    deadEnd: "\u05DE\u05D1\u05D5\u05D9 \u05E1\u05EA\u05D5\u05DD",
    parked: "\u05DE\u05D5\u05E7\u05E4\u05D0",
    note: '\u05E0\u05D9\u05DE\u05D5\u05E7 (\u05D7\u05D5\u05D1\u05D4, \u05D7\u05D5\u05E5 \u05DE"\u05D1\u05D7\u05E7\u05D9\u05E8\u05D4")',
    absorbedInto: "\u05E0\u05D1\u05DC\u05E2 \u05D1\u05E6\u05D5\u05DE\u05EA (\u05DE\u05D6\u05D4\u05D4, \u05DC\u05D0 \u05D7\u05D5\u05D1\u05D4)",
    absorbedBadge: "\u05E0\u05D1\u05DC\u05E2 \u05D1\u05BE",
    save: "\u05E2\u05D3\u05DB\u05D5\u05DF",
    authorOnly: "\u05E8\u05E7 \u05DE\u05D9 \u05E9\u05DB\u05EA\u05D1 \u05D0\u05EA \u05D4\u05E6\u05D5\u05DE\u05EA \u05E7\u05D5\u05D1\u05E2 \u05D0\u05EA \u05DE\u05E6\u05D1 \u05D4\u05D7\u05E7\u05D9\u05E8\u05D4 \u05E9\u05DC\u05D5."
  },
  node: {
    by: "\u05E0\u05DB\u05EA\u05D1 \u05E2\u05DC \u05D9\u05D3\u05D9 {{name}}",
    attributed: "\u05DE\u05D9\u05D5\u05D7\u05E1 \u05DC: {{who}}",
    rev: "\u05DE\u05D4\u05D3\u05D5\u05E8\u05D4 {{rev}}",
    history: "\u05D4\u05D9\u05E1\u05D8\u05D5\u05E8\u05D9\u05D9\u05EA \u05DE\u05D4\u05D3\u05D5\u05E8\u05D5\u05EA",
    edit: "\u05E2\u05E8\u05D9\u05DB\u05D4 (\u05DE\u05D4\u05D3\u05D5\u05E8\u05D4 \u05D7\u05D3\u05E9\u05D4)",
    source: "\u05DE\u05E7\u05D5\u05E8",
    respondsTo: "\u05DE\u05D2\u05D9\u05D1 \u05DC:",
    stale: "\u05D4\u05D8\u05E2\u05E0\u05D4 \u05D4\u05E9\u05EA\u05E0\u05EA\u05D4 \u05DE\u05D0\u05D6 \u05E9\u05E0\u05DB\u05EA\u05D1\u05D4 \u05D4\u05EA\u05D2\u05D5\u05D1\u05D4 \u05D4\u05D6\u05D5",
    treeView: "\u05EA\u05E6\u05D5\u05D2\u05EA \u05E2\u05E5 \u05DE\u05DC\u05D0\u05D4",
    listView: "\u05EA\u05E6\u05D5\u05D2\u05EA \u05E6\u05DE\u05EA\u05D9\u05DD",
    repeat: "\u05DE\u05D5\u05E4\u05D9\u05E2 \u05D2\u05DD \u05D1\u05DE\u05E7\u05D5\u05DD \u05D0\u05D7\u05E8 \u05D1\u05DE\u05E4\u05D4",
    permalink: "\u05DE\u05D6\u05D4\u05D4",
    nothingYet: "\u05E2\u05D5\u05D3 \u05D0\u05D9\u05DF \u05EA\u05D2\u05D5\u05D1\u05D5\u05EA. \u05D0\u05E4\u05E9\u05E8 \u05DC\u05D4\u05D9\u05D5\u05EA \u05D4\u05E8\u05D0\u05E9\u05D5\u05E0\u05D9\u05DD."
  },
  add: {
    title: "\u05DC\u05D4\u05D5\u05E1\u05D9\u05E3 \u05DB\u05D0\u05DF",
    answer: "\u05E2\u05DE\u05D3\u05D4 (\u05EA\u05E9\u05D5\u05D1\u05D4)",
    branch: "\u05E2\u05E0\u05E3 (X.x)",
    argumentFor: "\u05D8\u05D9\u05E2\u05D5\u05DF \u05D1\u05E2\u05D3",
    argumentAgainst: "\u05D8\u05D9\u05E2\u05D5\u05DF \u05E0\u05D2\u05D3",
    evidenceFor: "\u05E8\u05D0\u05D9\u05D4 \u05D1\u05E2\u05D3",
    evidenceAgainst: "\u05E8\u05D0\u05D9\u05D4 \u05E0\u05D2\u05D3",
    premise: "\u05D4\u05E0\u05D7\u05D4 \u05E9\u05D4\u05D8\u05D9\u05E2\u05D5\u05DF \u05E0\u05E9\u05E2\u05DF \u05E2\u05DC\u05D9\u05D4",
    question: "\u05E9\u05D0\u05DC\u05D4 \u05E9\u05E2\u05D5\u05DC\u05D4 \u05DE\u05DB\u05D0\u05DF",
    what: "\u05DE\u05D4 \u05DE\u05D5\u05E1\u05D9\u05E4\u05D9\u05DD",
    claim: "\u05D4\u05D8\u05E2\u05E0\u05D4 \u05D1\u05DE\u05E9\u05E4\u05D8 \u05D0\u05D7\u05D3",
    body: "\u05E4\u05D9\u05E8\u05D5\u05D8",
    source: "\u05DE\u05E7\u05D5\u05E8 (\u05E7\u05D9\u05E9\u05D5\u05E8, DOI, \u05E6\u05D9\u05D8\u05D5\u05D8)",
    attributedTo: "\u05DE\u05D9\u05D5\u05D7\u05E1 \u05DC (\u05DC\u05D0 \u05D7\u05D5\u05D1\u05D4: \u05E7\u05D0\u05E0\u05D8, \u05DE\u05D0\u05DE\u05E8, \u05D0\u05E1\u05DB\u05D5\u05DC\u05D4)",
    submit: "\u05D4\u05D5\u05E1\u05E4\u05D4",
    signIn: "\u05DB\u05D3\u05D9 \u05DC\u05D4\u05D5\u05E1\u05D9\u05E3 \u05E6\u05E8\u05D9\u05DA \u05DC\u05D4\u05D9\u05DB\u05E0\u05E1.",
    alternative: "\u05D7\u05DC\u05D5\u05E4\u05D4 (\u05D2\u05E8\u05E1\u05D4 \u05DE\u05EA\u05D7\u05E8\u05D4)"
  },
  link: {
    title: "\u05DC\u05E7\u05E9\u05E8 \u05E6\u05D5\u05DE\u05EA \u05E7\u05D9\u05D9\u05DD \u05DC\u05DB\u05D0\u05DF",
    lead: "\u05D0\u05D5\u05EA\u05D5 \u05D8\u05D9\u05E2\u05D5\u05DF \u05D9\u05DB\u05D5\u05DC \u05DC\u05E9\u05E8\u05EA \u05DB\u05DE\u05D4 \u05D8\u05E2\u05E0\u05D5\u05EA. \u05D4\u05D3\u05D1\u05D9\u05E7\u05D5 \u05DE\u05D6\u05D4\u05D4 \u05E9\u05DC \u05E6\u05D5\u05DE\u05EA \u05DE\u05D4\u05DE\u05E8\u05D7\u05D1 \u05D4\u05D6\u05D4.",
    nodeId: "\u05DE\u05D6\u05D4\u05D4 \u05D4\u05E6\u05D5\u05DE\u05EA",
    rel: "\u05D4\u05E7\u05E9\u05E8",
    submit: "\u05E7\u05D9\u05E9\u05D5\u05E8"
  },
  insert: {
    title: "\u05DC\u05D4\u05D5\u05E1\u05D9\u05E3 \u05E9\u05DC\u05D1 \u05D1\u05D0\u05DE\u05E6\u05E2",
    lead: '\u05D4\u05E7\u05E9\u05E8 "{{from}}" \u2190 "{{to}}" \u05D9\u05E2\u05D1\u05D5\u05E8 \u05D3\u05E8\u05DA \u05D8\u05E2\u05E0\u05D4 \u05D7\u05D3\u05E9\u05D4. \u05D4\u05E7\u05E9\u05E8 \u05D4\u05D9\u05E9\u05DF \u05E0\u05E9\u05DE\u05E8 \u05D1\u05D4\u05D9\u05E1\u05D8\u05D5\u05E8\u05D9\u05D4.',
    lowerRel: '\u05D0\u05D9\u05DA "{{from}}" \u05DE\u05EA\u05D9\u05D9\u05D7\u05E1 \u05DC\u05E9\u05DC\u05D1 \u05D4\u05D7\u05D3\u05E9',
    submit: "\u05D4\u05D5\u05E1\u05E4\u05EA \u05D4\u05E9\u05DC\u05D1"
  },
  synth: {
    title: "\u05E1\u05D9\u05E0\u05EA\u05D6\u05D4 \u05E9\u05DC \u05E2\u05DE\u05D3\u05D5\u05EA",
    lead: "\u05D1\u05D7\u05E8\u05D5 \u05DC\u05E4\u05D7\u05D5\u05EA \u05E9\u05EA\u05D9 \u05E2\u05DE\u05D3\u05D5\u05EA \u05E9\u05D4\u05D8\u05D9\u05E2\u05D5\u05E0\u05D9\u05DD \u05DE\u05E6\u05D3\u05D9\u05E7\u05D9\u05DD \u05DC\u05D0\u05D7\u05D3. \u05E9\u05D5\u05DD \u05E2\u05DE\u05D3\u05D4 \u05DC\u05D0 \u05E0\u05DE\u05D7\u05E7\u05EA: \u05D4\u05E1\u05D9\u05E0\u05EA\u05D6\u05D4 \u05DE\u05E6\u05D1\u05D9\u05E2\u05D4 \u05E2\u05DC \u05DB\u05D5\u05DC\u05DF.",
    submit: "\u05D9\u05E6\u05D9\u05E8\u05EA \u05E1\u05D9\u05E0\u05EA\u05D6\u05D4"
  },
  stance: {
    title: "\u05D4\u05E2\u05DE\u05D3\u05D4 \u05E9\u05DC\u05D9",
    agree: "\u05DE\u05E1\u05DB\u05D9\u05DD/\u05D4",
    disagree: "\u05DC\u05D0 \u05DE\u05E1\u05DB\u05D9\u05DD/\u05D4",
    unsure: "\u05DC\u05D0 \u05D1\u05D8\u05D5\u05D7/\u05D4",
    clear: "\u05E0\u05D9\u05E7\u05D5\u05D9",
    public: "\u05DC\u05E4\u05E8\u05E1\u05DD \u05D0\u05EA \u05D4\u05E2\u05DE\u05D3\u05D4 \u05E9\u05DC\u05D9",
    published: "\u05E2\u05DE\u05D3\u05D5\u05EA \u05E9\u05E4\u05D5\u05E8\u05E1\u05DE\u05D5",
    privateNote: "\u05D4\u05E2\u05DE\u05D3\u05D4 \u05E4\u05E8\u05D8\u05D9\u05EA \u05DB\u05D1\u05E8\u05D9\u05E8\u05EA \u05DE\u05D7\u05D3\u05DC. \u05D0\u05D9\u05DF \u05DB\u05D0\u05DF \u05E1\u05E4\u05D9\u05E8\u05EA \u05E7\u05D5\u05DC\u05D5\u05EA \u05E9\u05DE\u05DB\u05E8\u05D9\u05E2\u05D4 \u05DE\u05E9\u05D4\u05D5."
  },
  edit: {
    title: "\u05DE\u05D4\u05D3\u05D5\u05E8\u05D4 \u05D7\u05D3\u05E9\u05D4",
    submit: "\u05E9\u05DE\u05D9\u05E8\u05EA \u05DE\u05D4\u05D3\u05D5\u05E8\u05D4",
    cancel: "\u05D7\u05D6\u05E8\u05D4"
  },
  error: {
    nameRequired: "\u05E6\u05E8\u05D9\u05DA \u05E9\u05DD.",
    titleRequired: "\u05E6\u05E8\u05D9\u05DA \u05DC\u05DB\u05EA\u05D5\u05D1 \u05D0\u05EA \u05D4\u05D8\u05E2\u05E0\u05D4.",
    titleTooLong: "\u05D4\u05D8\u05E2\u05E0\u05D4 \u05D0\u05E8\u05D5\u05DB\u05D4 \u05DE\u05D3\u05D9. \u05DE\u05E9\u05E4\u05D8 \u05D0\u05D7\u05D3, \u05D5\u05D0\u05EA \u05D4\u05E9\u05D0\u05E8 \u05D1\u05E4\u05D9\u05E8\u05D5\u05D8.",
    badSlug: "\u05D4\u05DB\u05EA\u05D5\u05D1\u05EA \u05D9\u05DB\u05D5\u05DC\u05D4 \u05DC\u05D4\u05DB\u05D9\u05DC \u05E8\u05E7 \u05D0\u05D5\u05EA\u05D9\u05D5\u05EA \u05DC\u05D8\u05D9\u05E0\u05D9\u05D5\u05EA \u05E7\u05D8\u05E0\u05D5\u05EA, \u05E1\u05E4\u05E8\u05D5\u05EA \u05D5\u05DE\u05E7\u05E3.",
    slugTaken: "\u05D4\u05DB\u05EA\u05D5\u05D1\u05EA \u05D4\u05D6\u05D5 \u05DB\u05D1\u05E8 \u05EA\u05E4\u05D5\u05E1\u05D4.",
    needsParent: "\u05E8\u05E7 \u05E9\u05D0\u05DC\u05D4 \u05D9\u05DB\u05D5\u05DC\u05D4 \u05DC\u05E2\u05DE\u05D5\u05D3 \u05D1\u05E4\u05E0\u05D9 \u05E2\u05E6\u05DE\u05D4. \u05DB\u05DC \u05D3\u05D1\u05E8 \u05D0\u05D7\u05E8 \u05DE\u05D2\u05D9\u05D1 \u05DC\u05DE\u05E9\u05D4\u05D5.",
    badLink: "\u05D4\u05E7\u05E9\u05E8 \u05D4\u05D6\u05D4 \u05DC\u05D0 \u05DE\u05EA\u05D0\u05D9\u05DD \u05DC\u05E1\u05D5\u05D2 \u05D4\u05E6\u05DE\u05EA\u05D9\u05DD.",
    notFound: "\u05D4\u05E6\u05D5\u05DE\u05EA \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0 \u05D1\u05DE\u05E8\u05D7\u05D1 \u05D4\u05D6\u05D4.",
    authorOnly: "\u05E8\u05E7 \u05DE\u05D9 \u05E9\u05DB\u05EA\u05D1 \u05D0\u05EA \u05D4\u05E6\u05D5\u05DE\u05EA \u05D9\u05DB\u05D5\u05DC \u05DC\u05E2\u05E9\u05D5\u05EA \u05D0\u05EA \u05D6\u05D4. \u05D0\u05E4\u05E9\u05E8 \u05DC\u05D4\u05D2\u05D9\u05D1 \u05D1\u05D8\u05D9\u05E2\u05D5\u05DF \u05D0\u05D5 \u05DC\u05E4\u05EA\u05D5\u05D7 \u05E2\u05E0\u05E3.",
    selfLink: "\u05E6\u05D5\u05DE\u05EA \u05DC\u05D0 \u05D9\u05DB\u05D5\u05DC \u05DC\u05D4\u05E6\u05D1\u05D9\u05E2 \u05E2\u05DC \u05E2\u05E6\u05DE\u05D5.",
    alreadyLinked: "\u05D4\u05E7\u05E9\u05E8 \u05D4\u05D6\u05D4 \u05DB\u05D1\u05E8 \u05E7\u05D9\u05D9\u05DD.",
    noteRequired: "\u05E6\u05E8\u05D9\u05DA \u05E0\u05D9\u05DE\u05D5\u05E7.",
    synthesisNeedsTwo: "\u05E1\u05D9\u05E0\u05EA\u05D6\u05D4 \u05E6\u05E8\u05D9\u05DB\u05D4 \u05DC\u05E4\u05D7\u05D5\u05EA \u05E9\u05EA\u05D9 \u05E2\u05DE\u05D3\u05D5\u05EA.",
    signIn: "\u05E6\u05E8\u05D9\u05DA \u05DC\u05D4\u05D9\u05DB\u05E0\u05E1 \u05E7\u05D5\u05D3\u05DD.",
    badAnchor: "\u05D4\u05E7\u05D8\u05E2 \u05E9\u05E1\u05D9\u05DE\u05E0\u05EA\u05DD \u05DC\u05D0 \u05E0\u05E7\u05DC\u05D8. \u05E1\u05DE\u05E0\u05D5 \u05D0\u05D5\u05EA\u05D5 \u05E9\u05D5\u05D1.",
    levSignIn: "\u05DB\u05D3\u05D9 \u05DC\u05E2\u05D1\u05D5\u05D3 \u05DE\u05D5\u05DC \u05E8\u05E7\u05DE\u05D4 \u05E6\u05E8\u05D9\u05DA \u05DC\u05D4\u05D9\u05DB\u05E0\u05E1 \u05D3\u05E8\u05DA 1lev1.",
    levUnavailable: "1lev1 \u05DC\u05D0 \u05D6\u05DE\u05D9\u05DF \u05DB\u05E8\u05D2\u05E2. \u05E0\u05E1\u05D5 \u05E9\u05D5\u05D1 \u05D1\u05E2\u05D5\u05D3 \u05E8\u05D2\u05E2.",
    levForbidden: "1lev1 \u05DC\u05D0 \u05D0\u05D9\u05E9\u05E8 \u05D0\u05EA \u05D4\u05E4\u05E2\u05D5\u05DC\u05D4. \u05D9\u05D9\u05EA\u05DB\u05DF \u05E9\u05D4-session \u05E4\u05D2; \u05D4\u05D9\u05DB\u05E0\u05E1\u05D5 \u05E9\u05D5\u05D1.",
    levRefused: "\u05D4\u05E8\u05E7\u05DE\u05D4 \u05DC\u05D0 \u05E7\u05D9\u05D1\u05DC\u05D4 \u05D0\u05EA \u05D4\u05D1\u05E7\u05E9\u05D4.",
    notRikmaMember: "\u05D0\u05D9\u05E0\u05DA \u05D7\u05D1\u05E8/\u05D4 \u05D1\u05E8\u05E7\u05DE\u05D4 \u05D4\u05D6\u05D5.",
    badVisibility: "\u05E2\u05E8\u05DA \u05E0\u05E8\u05D0\u05D5\u05EA \u05DC\u05D0 \u05DE\u05D5\u05DB\u05E8.",
    membersNeedRikma: "\u05DE\u05E8\u05D7\u05D1 \u05DC\u05D7\u05D1\u05E8\u05D9 \u05E8\u05E7\u05DE\u05D4 \u05D1\u05DC\u05D1\u05D3 \u05E6\u05E8\u05D9\u05DA \u05E8\u05E7\u05DE\u05D4 \u05E9\u05DE\u05D7\u05D6\u05D9\u05E7\u05D4 \u05D0\u05D5\u05EA\u05D5.",
    spaceNotFound: "\u05D4\u05DE\u05E8\u05D7\u05D1 \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0.",
    membersOnly: "\u05E8\u05E7 \u05D7\u05D1\u05E8\u05D9 \u05D4\u05E8\u05E7\u05DE\u05D4 \u05E9\u05DE\u05D7\u05D6\u05D9\u05E7\u05D4 \u05D1\u05DE\u05E8\u05D7\u05D1 \u05D4\u05D6\u05D4 \u05EA\u05D5\u05E8\u05DE\u05D9\u05DD \u05DC\u05D5.",
    notADocument: "\u05D4\u05E6\u05D5\u05DE\u05EA \u05D4\u05D6\u05D4 \u05D0\u05D9\u05E0\u05D5 \u05DE\u05E1\u05DE\u05DA.",
    passageNotFound: "\u05D4\u05DE\u05D9\u05DC\u05D9\u05DD \u05D4\u05D0\u05DC\u05D4 \u05DC\u05D0 \u05DE\u05D5\u05E4\u05D9\u05E2\u05D5\u05EA \u05D1\u05E6\u05D5\u05DE\u05EA. \u05E6\u05D8\u05D8\u05D5 \u05D0\u05EA \u05D4\u05E7\u05D8\u05E2 \u05D1\u05D3\u05D9\u05D5\u05E7 \u05DB\u05E4\u05D9 \u05E9\u05D4\u05D5\u05D0 \u05DB\u05EA\u05D5\u05D1.",
    passageAmbiguous: "\u05D4\u05DE\u05D9\u05DC\u05D9\u05DD \u05D4\u05D0\u05DC\u05D4 \u05DE\u05D5\u05E4\u05D9\u05E2\u05D5\u05EA \u05D1\u05E6\u05D5\u05DE\u05EA \u05D9\u05D5\u05EA\u05E8 \u05DE\u05E4\u05E2\u05DD \u05D0\u05D7\u05EA. \u05E6\u05D9\u05D9\u05E0\u05D5 \u05D0\u05D9\u05D6\u05D5 \u05DE\u05D4\u05DF, \u05D0\u05D5 \u05E6\u05D8\u05D8\u05D5 \u05E7\u05D8\u05E2 \u05D0\u05E8\u05D5\u05DA \u05D9\u05D5\u05EA\u05E8.",
    bridgeOff: "\u05E2\u05D1\u05D5\u05D3\u05D4 \u05DE\u05D5\u05DC \u05E8\u05E7\u05DE\u05D5\u05EA \u05DC\u05D0 \u05D6\u05DE\u05D9\u05E0\u05D4 \u05DB\u05D0\u05DF."
  },
  passage: {
    against: "\u05E0\u05D2\u05D3",
    for: "\u05D1\u05E2\u05D3",
    alternative: "\u05D7\u05DC\u05D5\u05E4\u05D4",
    question: "\u05E9\u05D0\u05DC\u05D4"
  },
  doc: {
    empty: "\u05D4\u05DE\u05E1\u05DE\u05DA \u05E8\u05D9\u05E7. \u05D4\u05D5\u05E1\u05D9\u05E4\u05D5 \u05D0\u05EA \u05D4\u05D1\u05DC\u05D5\u05E7 \u05D4\u05E8\u05D0\u05E9\u05D5\u05DF.",
    selectHint: "\u05E1\u05DE\u05E0\u05D5 \u05E7\u05D8\u05E2 \u05D1\u05D8\u05E7\u05E1\u05D8 \u05DB\u05D3\u05D9 \u05DC\u05D4\u05D2\u05D9\u05D1 \u05E2\u05DC\u05D9\u05D5: \u05E0\u05D2\u05D3, \u05D1\u05E2\u05D3, \u05D7\u05DC\u05D5\u05E4\u05D4 \u05D0\u05D5 \u05E9\u05D0\u05DC\u05D4. \u05DB\u05DC \u05EA\u05D2\u05D5\u05D1\u05D4 \u05E0\u05E9\u05DE\u05E8\u05EA \u05E2\u05DC \u05D4\u05DE\u05E4\u05D4, \u05D5\u05D4\u05DE\u05E1\u05DE\u05DA \u05E2\u05E6\u05DE\u05D5 \u05DC\u05D0 \u05DE\u05E9\u05EA\u05E0\u05D4.",
    addBlock: "\u05D4\u05D5\u05E1\u05E4\u05EA \u05D1\u05DC\u05D5\u05E7",
    blockKind: "\u05E1\u05D5\u05D2 \u05D4\u05D1\u05DC\u05D5\u05E7",
    markdownHint: "\u05D0\u05E4\u05E9\u05E8 \u05DC\u05E2\u05E6\u05D1: **\u05DE\u05D5\u05D3\u05D2\u05E9**, *\u05E0\u05D8\u05D5\u05D9*, [\u05E7\u05D9\u05E9\u05D5\u05E8](https://\u2026), ## \u05DB\u05D5\u05EA\u05E8\u05EA, - \u05E8\u05E9\u05D9\u05DE\u05D4, > \u05E6\u05D9\u05D8\u05D5\u05D8",
    include: "\u05DC\u05E9\u05DC\u05D1 \u05D1\u05DE\u05E1\u05DE\u05DA \u05E6\u05D5\u05DE\u05EA \u05E7\u05D9\u05D9\u05DD",
    moveUp: "\u05DC\u05DE\u05E2\u05DC\u05D4",
    moveDown: "\u05DC\u05DE\u05D8\u05D4",
    authorOnlyBlocks: "\u05E8\u05E7 \u05DE\u05D9 \u05E9\u05DB\u05EA\u05D1 \u05D0\u05EA \u05D4\u05DE\u05E1\u05DE\u05DA \u05DE\u05D5\u05E1\u05D9\u05E3 \u05D1\u05DC\u05D5\u05E7\u05D9\u05DD. \u05DB\u05DC \u05D0\u05D7\u05D3 \u05D9\u05DB\u05D5\u05DC \u05DC\u05D4\u05D2\u05D9\u05D1 \u05E2\u05DC \u05DB\u05DC \u05E7\u05D8\u05E2.",
    notes: "\u05EA\u05D2\u05D5\u05D1\u05D5\u05EA",
    wholeBlock: "\u05E2\u05DC \u05D4\u05D1\u05DC\u05D5\u05E7 \u05DB\u05D5\u05DC\u05D5",
    readOriginal: "\u05DE\u05E7\u05D5\u05E8",
    readSideBySide: "\u05D6\u05D4 \u05DC\u05E6\u05D3 \u05D6\u05D4",
    alternativeBy: "\u05D7\u05DC\u05D5\u05E4\u05D4 \u05E9\u05DC {{name}}",
    readAs: "\u05DC\u05E7\u05E8\u05D5\u05D0 \u05D0\u05EA \u05D4\u05D1\u05DC\u05D5\u05E7:",
    orphan: "\u05D4\u05E7\u05D8\u05E2 \u05E9\u05D4\u05EA\u05D2\u05D5\u05D1\u05D4 \u05DE\u05EA\u05D9\u05D9\u05D7\u05E1\u05EA \u05D0\u05DC\u05D9\u05D5 \u05DB\u05D1\u05E8 \u05DC\u05D0 \u05DE\u05D5\u05E4\u05D9\u05E2 \u05D1\u05D8\u05E7\u05E1\u05D8",
    respondTitle: "\u05EA\u05D2\u05D5\u05D1\u05D4 \u05DC\u05E7\u05D8\u05E2",
    cancel: "\u05D1\u05D9\u05D8\u05D5\u05DC",
    quoted: "\u05D4\u05E7\u05D8\u05E2:",
    open: "\u05DC\u05D3\u05E3 \u05D4\u05E6\u05D5\u05DE\u05EA",
    edit: "\u05E2\u05E8\u05D9\u05DB\u05D4"
  },
  bridge: {
    title: "\u05DC\u05E2\u05D1\u05D5\u05D3\u05D4 \u05D1\u05E8\u05E7\u05DE\u05D4",
    lead: "\u05DB\u05E9\u05E2\u05E0\u05E3 \u05DE\u05D2\u05D9\u05E2 \u05DC\u05DE\u05E9\u05D4\u05D5 \u05E9\u05E6\u05E8\u05D9\u05DA \u05DC\u05E2\u05E9\u05D5\u05EA, \u05D0\u05E4\u05E9\u05E8 \u05DC\u05E4\u05EA\u05D5\u05D7 \u05D0\u05D5\u05EA\u05D5 \u05DB\u05DE\u05E9\u05D9\u05DE\u05D4 \u05D0\u05D5 \u05DB\u05EA\u05D4\u05DC\u05D9\u05DA \u05D1\u05D0\u05D7\u05EA \u05D4\u05E8\u05E7\u05DE\u05D5\u05EA \u05E9\u05DC\u05DA \u05D1-1lev1. \u05D1\u05E8\u05E7\u05DE\u05D4 \u05E2\u05DD \u05DB\u05DE\u05D4 \u05D7\u05D1\u05E8\u05D9\u05DD \u05D6\u05D5 \u05D4\u05E6\u05E2\u05D4, \u05D5\u05D4\u05E8\u05E7\u05DE\u05D4 \u05DE\u05D7\u05DC\u05D9\u05D8\u05D4 \u05E2\u05DC\u05D9\u05D4 \u05DC\u05E4\u05D9 \u05DB\u05DC\u05DC\u05D9 \u05D4\u05D4\u05E1\u05DB\u05DE\u05D4 \u05E9\u05DC\u05D4. \u05DB\u05D0\u05DF \u05DC\u05D0 \u05DE\u05D7\u05DC\u05D9\u05D8\u05D9\u05DD \u05DB\u05DC\u05D5\u05DD.",
    rikma: "\u05E8\u05E7\u05DE\u05D4",
    kind: "\u05DE\u05D4 \u05DC\u05E4\u05EA\u05D5\u05D7",
    mission: "\u05DE\u05E9\u05D9\u05DE\u05D4 \u05E4\u05EA\u05D5\u05D7\u05D4",
    process: "\u05EA\u05D4\u05DC\u05D9\u05DA",
    name: "\u05E9\u05DD",
    note: "\u05D4\u05E2\u05E8\u05D4 \u05DC\u05E8\u05E7\u05DE\u05D4 (\u05DC\u05D0 \u05D7\u05D5\u05D1\u05D4)",
    submit: "\u05E4\u05EA\u05D9\u05D7\u05D4 \u05D1\u05E8\u05E7\u05DE\u05D4",
    noRikmas: "\u05D0\u05D9\u05E0\u05DA \u05D7\u05D1\u05E8/\u05D4 \u05D1\u05D0\u05E3 \u05E8\u05E7\u05DE\u05D4 \u05D1-1lev1.",
    links: "\u05D4\u05D5\u05D1\u05D9\u05DC \u05DC\u05E2\u05D1\u05D5\u05D3\u05D4 \u05D1\u05E8\u05E7\u05DE\u05D5\u05EA",
    missionMade: "\u05DE\u05E9\u05D9\u05DE\u05D4",
    processMade: "\u05EA\u05D4\u05DC\u05D9\u05DA",
    by: "\u05E2\u05DC \u05D9\u05D3\u05D9 {{name}}",
    open: "\u05DC\u05E8\u05E7\u05DE\u05D4 \u05D1-1lev1",
    done: "\u05E0\u05E4\u05EA\u05D7 \u05D1\u05E8\u05E7\u05DE\u05D4.",
    backLink: "\u05D4\u05D3\u05D9\u05D5\u05DF \u05D4\u05DE\u05DC\u05D0 \u05D1\u05DE\u05D2\u05D3\u05DC \u05D4\u05E9\u05DF",
    state: {
      proposed: "\u05DE\u05DE\u05EA\u05D9\u05E0\u05D4 \u05DC\u05D4\u05E1\u05DB\u05DE\u05EA \u05D4\u05E8\u05E7\u05DE\u05D4",
      open: "\u05D0\u05D5\u05E9\u05E8\u05D4, \u05D4\u05DE\u05E9\u05D9\u05DE\u05D4 \u05E4\u05EA\u05D5\u05D7\u05D4",
      taken: "\u05E0\u05DC\u05E7\u05D7\u05D4, \u05D1\u05E2\u05D1\u05D5\u05D3\u05D4",
      notApproved: "\u05D4\u05D4\u05E6\u05E2\u05D4 \u05E0\u05E1\u05D2\u05E8\u05D4 \u05D1\u05DC\u05D9 \u05E9\u05D4\u05E4\u05DB\u05D4 \u05DC\u05DE\u05E9\u05D9\u05DE\u05D4",
      removed: "\u05D4\u05D5\u05E1\u05E8\u05D4 \u05DE\u05D4\u05E8\u05E7\u05DE\u05D4"
    },
    asOf: "\u05E0\u05DB\u05D5\u05DF \u05DC-{{when}}",
    openVote: "\u05DC\u05D4\u05E6\u05E2\u05D4 \u05D1-1lev1"
  },
  tree: {
    expandAll: "\u05E4\u05EA\u05D9\u05D7\u05EA \u05D4\u05DB\u05DC",
    collapseAll: "\u05E7\u05D9\u05E4\u05D5\u05DC \u05D4\u05DB\u05DC",
    zoomIn: "\u05D4\u05D2\u05D3\u05DC\u05D4",
    zoomOut: "\u05D4\u05E7\u05D8\u05E0\u05D4",
    zoomReset: "\u05D2\u05D5\u05D3\u05DC \u05E8\u05D2\u05D9\u05DC",
    show: "\u05D4\u05E6\u05D2\u05EA {{count}} \u05EA\u05D2\u05D5\u05D1\u05D5\u05EA",
    hide: "\u05E7\u05D9\u05E4\u05D5\u05DC \u05D4\u05EA\u05D2\u05D5\u05D1\u05D5\u05EA",
    hint: "\u05E2\u05E0\u05E4\u05D9\u05DD \u05DE\u05E7\u05D1\u05D9\u05DC\u05D9\u05DD \u05DE\u05D5\u05E6\u05D2\u05D9\u05DD \u05D6\u05D4 \u05DC\u05E6\u05D3 \u05D6\u05D4; \u05E2\u05E5 \u05E8\u05D7\u05D1 \u05E0\u05D2\u05DC\u05DC \u05DC\u05E6\u05D3\u05D3\u05D9\u05DD.",
    label: "\u05E2\u05E5 \u05D4\u05D8\u05D9\u05E2\u05D5\u05E0\u05D9\u05DD",
    fit: "\u05D4\u05EA\u05D0\u05DE\u05D4 \u05DC\u05E8\u05D5\u05D7\u05D1"
  }
};

// src/lib/i18n/ru.json
var ru_default = {
  app: {
    name: "\u0411\u0430\u0448\u043D\u044F \u0438\u0437 \u0441\u043B\u043E\u043D\u043E\u0432\u043E\u0439 \u043A\u043E\u0441\u0442\u0438",
    tagline: "\u041A\u0430\u0440\u0442\u0430 \u0430\u0440\u0433\u0443\u043C\u0435\u043D\u0442\u043E\u0432 \u0434\u043B\u044F \u0432\u0435\u0442\u0432\u044F\u0449\u0435\u0433\u043E\u0441\u044F \u0438\u0441\u0441\u043B\u0435\u0434\u043E\u0432\u0430\u043D\u0438\u044F",
    intro: "\u0417\u0434\u0435\u0441\u044C \u043D\u0438\u043A\u0442\u043E \u043D\u0435 \u0440\u0435\u0448\u0430\u0435\u0442, \u043A\u0442\u043E \u043F\u0440\u0430\u0432. \u0423 \u0432\u043E\u043F\u0440\u043E\u0441\u0430 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043F\u043E\u0437\u0438\u0446\u0438\u0439, \u043B\u044E\u0431\u0430\u044F \u043F\u043E\u0437\u0438\u0446\u0438\u044F \u043C\u043E\u0436\u0435\u0442 \u0432\u0435\u0442\u0432\u0438\u0442\u044C\u0441\u044F, \u0430 \u0443 \u043B\u044E\u0431\u043E\u0433\u043E \u0443\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \u043C\u043E\u0433\u0443\u0442 \u0431\u044B\u0442\u044C \u0430\u0440\u0433\u0443\u043C\u0435\u043D\u0442\u044B \u0437\u0430 \u0438 \u043F\u0440\u043E\u0442\u0438\u0432 \u0438 \u0441\u0432\u0438\u0434\u0435\u0442\u0435\u043B\u044C\u0441\u0442\u0432\u0430 \u2014 \u043D\u0430 \u043B\u044E\u0431\u0443\u044E \u043D\u0443\u0436\u043D\u0443\u044E \u0433\u043B\u0443\u0431\u0438\u043D\u0443. \u041A\u0430\u0436\u0434\u044B\u0439 \u043F\u0443\u0442\u044C \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u043E\u0442\u043A\u0440\u044B\u0442\u044B\u043C, \u043F\u043E\u043A\u0430 \u0442\u0435, \u043A\u0442\u043E \u043F\u043E \u043D\u0435\u043C\u0443 \u0438\u0434\u0451\u0442, \u043D\u0435 \u0434\u043E\u0439\u0434\u0443\u0442 \u0434\u043E \u043A\u043E\u043D\u0446\u0430, \u0430 \u0442\u0443\u043F\u0438\u043A \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u043D\u0430 \u043A\u0430\u0440\u0442\u0435 \u043A\u0430\u043A \u0447\u0430\u0441\u0442\u044C \u0442\u043E\u0433\u043E, \u0447\u0442\u043E \u043C\u044B \u0437\u043D\u0430\u0435\u043C.",
    license: "\u041C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B \u0432 \u043F\u0443\u0431\u043B\u0438\u0447\u043D\u044B\u0445 \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u0430\u0445 \u043F\u0443\u0431\u043B\u0438\u043A\u0443\u044E\u0442\u0441\u044F \u043F\u043E\u0434 \u043B\u0438\u0446\u0435\u043D\u0437\u0438\u0435\u0439 {{license}}.",
    ephemeral: "\u0414\u0435\u043C\u043E-\u0440\u0435\u0436\u0438\u043C: \u043A \u0441\u0430\u0439\u0442\u0443 \u0435\u0449\u0451 \u043D\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0430 \u0431\u0430\u0437\u0430 \u0434\u0430\u043D\u043D\u044B\u0445 (DATABASE_URL), \u043F\u043E\u044D\u0442\u043E\u043C\u0443 \u0432\u0441\u0451 \u043D\u0430\u043F\u0438\u0441\u0430\u043D\u043D\u043E\u0435 \u0437\u0434\u0435\u0441\u044C \u0431\u0443\u0434\u0435\u0442 \u043F\u043E\u0442\u0435\u0440\u044F\u043D\u043E."
  },
  nav: {
    home: "\u041F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u0430",
    signIn: "\u0412\u043E\u0439\u0442\u0438",
    signOut: "\u0412\u044B\u0439\u0442\u0438",
    hello: "\u041F\u0440\u0438\u0432\u0435\u0442, {{name}}",
    language: "\u042F\u0437\u044B\u043A",
    languages: {
      he: "\u05E2\u05D1\u05E8\u05D9\u05EA",
      en: "English",
      ru: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439"
    }
  },
  login: {
    title: "\u0412\u0445\u043E\u0434",
    lead: "\u0412 \u044D\u0442\u043E\u0439 \u0432\u0435\u0440\u0441\u0438\u0438 \u0432\u0445\u043E\u0434 \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u043E \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0430\u0435\u043C\u043E\u043C\u0443 \u0438\u043C\u0435\u043D\u0438, \u0431\u0435\u0437 \u043F\u0430\u0440\u043E\u043B\u044F. \u0412\u0445\u043E\u0434 \u0447\u0435\u0440\u0435\u0437 \u0430\u043A\u043A\u0430\u0443\u043D\u0442 1lev1 \u043F\u043E\u044F\u0432\u0438\u0442\u0441\u044F \u043F\u043E\u0437\u0436\u0435.",
    name: "\u041E\u0442\u043E\u0431\u0440\u0430\u0436\u0430\u0435\u043C\u043E\u0435 \u0438\u043C\u044F",
    submit: "\u0412\u043E\u0439\u0442\u0438"
  },
  spaces: {
    title: "\u041F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u0430",
    empty: "\u041F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u043F\u0435\u0440\u0432\u043E\u0435.",
    nodes: "\u0423\u0437\u043B\u043E\u0432: {{count}}",
    create: "\u041D\u043E\u0432\u043E\u0435 \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u043E",
    slug: "\u0410\u0434\u0440\u0435\u0441 (\u0441\u0442\u0440\u043E\u0447\u043D\u044B\u0435 \u043B\u0430\u0442\u0438\u043D\u0441\u043A\u0438\u0435 \u0431\u0443\u043A\u0432\u044B, \u0446\u0438\u0444\u0440\u044B \u0438 \u0434\u0435\u0444\u0438\u0441\u044B)",
    spaceTitle: "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u0430",
    description: "\u0427\u0442\u043E \u0437\u0434\u0435\u0441\u044C \u0438\u0441\u0441\u043B\u0435\u0434\u0443\u0435\u0442\u0441\u044F",
    submit: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u043E",
    signInToCreate: "\u0412\u043E\u0439\u0434\u0438\u0442\u0435, \u0447\u0442\u043E\u0431\u044B \u043E\u0442\u043A\u0440\u044B\u0442\u044C \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u043E.",
    rikma: "\u0420\u0438\u043A\u043C\u0430, \u043A\u043E\u0442\u043E\u0440\u043E\u0439 \u043F\u0440\u0438\u043D\u0430\u0434\u043B\u0435\u0436\u0438\u0442 \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u043E (\u043D\u0435\u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u043E)",
    noRikma: "\u0411\u0435\u0437 \u0440\u0438\u043A\u043C\u044B",
    visibility: "\u041A\u0442\u043E \u043C\u043E\u0436\u0435\u0442 \u0432\u0438\u0434\u0435\u0442\u044C",
    public: "\u0412\u0441\u0435",
    members: "\u0422\u043E\u043B\u044C\u043A\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u0440\u0438\u043A\u043C\u044B",
    membersBadge: "\u0422\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u044F \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \u0440\u0438\u043A\u043C\u044B",
    writePolicy: "\u041A\u0442\u043E \u043C\u043E\u0436\u0435\u0442 \u043E\u0442\u0432\u0435\u0447\u0430\u0442\u044C",
    writeAnyone: "\u0412\u0441\u0435, \u043A\u0442\u043E \u043C\u043E\u0436\u0435\u0442 \u0432\u0438\u0434\u0435\u0442\u044C",
    writeMembers: "\u0422\u043E\u043B\u044C\u043A\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u0440\u0438\u043A\u043C\u044B",
    writeMembersBadge: "\u041E\u0442\u0432\u0435\u0447\u0430\u044E\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u0440\u0438\u043A\u043C\u044B"
  },
  space: {
    questions: "\u041E\u0442\u043A\u0440\u044B\u0442\u044B\u0435 \u0432\u043E\u043F\u0440\u043E\u0441\u044B",
    noQuestions: "\u0412 \u044D\u0442\u043E\u043C \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u0435 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442 \u0432\u043E\u043F\u0440\u043E\u0441\u043E\u0432.",
    newQuestion: "\u041D\u043E\u0432\u044B\u0439 \u0432\u043E\u043F\u0440\u043E\u0441",
    recent: "\u041D\u0435\u0434\u0430\u0432\u043D\u043E \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043D\u044B\u0435",
    responses: "\u041E\u0442\u0432\u0435\u0442\u043E\u0432: {{count}}",
    documents: "\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u044B",
    noDocuments: "\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u043E\u0432 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442.",
    newDocument: "\u041D\u043E\u0432\u044B\u0439 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442",
    blocks: "\u0411\u043B\u043E\u043A\u043E\u0432: {{count}}",
    docTitle: "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430",
    docIntro: "\u0412\u0432\u0435\u0434\u0435\u043D\u0438\u0435 (\u043D\u0435\u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u043E)",
    heldBy: "\u041F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u043E \u0440\u0438\u043A\u043C\u044B {{name}}",
    readOnly: "\u0412 \u044D\u0442\u043E\u043C \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u0435 \u043E\u0442\u0432\u0435\u0447\u0430\u044E\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u0440\u0438\u043A\u043C\u044B {{name}}. \u0412\u044B \u043C\u043E\u0436\u0435\u0442\u0435 \u0447\u0438\u0442\u0430\u0442\u044C \u0432\u0441\u0451 \u0438 \u043E\u0442\u043C\u0435\u0447\u0430\u0442\u044C \u0441\u0432\u043E\u044E \u043F\u043E\u0437\u0438\u0446\u0438\u044E."
  },
  kind: {
    question: "\u0412\u043E\u043F\u0440\u043E\u0441",
    position: "\u041F\u043E\u0437\u0438\u0446\u0438\u044F",
    argument: "\u0410\u0440\u0433\u0443\u043C\u0435\u043D\u0442",
    evidence: "\u0421\u0432\u0438\u0434\u0435\u0442\u0435\u043B\u044C\u0441\u0442\u0432\u043E",
    synthesis: "\u0421\u0438\u043D\u0442\u0435\u0437",
    document: "\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442"
  },
  rel: {
    answers: "\u043E\u0442\u0432\u0435\u0447\u0430\u0435\u0442 \u043D\u0430",
    refines: "\u043E\u0442\u0432\u0435\u0442\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u043E\u0442",
    supports: "\u0437\u0430",
    opposes: "\u043F\u0440\u043E\u0442\u0438\u0432",
    premise: "\u043F\u043E\u0441\u044B\u043B\u043A\u0430 \u0434\u043B\u044F",
    synthesizes: "\u043E\u0431\u044A\u0435\u0434\u0438\u043D\u044F\u0435\u0442",
    arisesFrom: "\u0432\u043E\u0437\u043D\u0438\u043A\u0430\u0435\u0442 \u0438\u0437",
    alternativeTo: "\u0430\u043B\u044C\u0442\u0435\u0440\u043D\u0430\u0442\u0438\u0432\u0430 \u0434\u043B\u044F",
    partOf: "\u0447\u0430\u0441\u0442\u044C"
  },
  relGroup: {
    answers: "\u041F\u043E\u0437\u0438\u0446\u0438\u0438",
    synthesizes: "\u0421\u0438\u043D\u0442\u0435\u0437\u044B",
    refines: "\u0412\u0435\u0442\u0432\u0438",
    supports: "\u0417\u0430",
    opposes: "\u041F\u0440\u043E\u0442\u0438\u0432",
    premise: "\u041F\u043E\u0441\u044B\u043B\u043A\u0438",
    arisesFrom: "\u0412\u043E\u0437\u043D\u0438\u043A\u0430\u044E\u0449\u0438\u0435 \u0432\u043E\u043F\u0440\u043E\u0441\u044B",
    alternativeTo: "\u0410\u043B\u044C\u0442\u0435\u0440\u043D\u0430\u0442\u0438\u0432\u044B",
    partOf: "\u0411\u043B\u043E\u043A\u0438"
  },
  status: {
    unchallenged: "\u041F\u043E\u043A\u0430 \u043D\u0435 \u043E\u0441\u043F\u043E\u0440\u0435\u043D\u043E",
    contested: "\u041E\u0442\u043A\u0440\u044B\u0442\u043E\u0435 \u0432\u043E\u0437\u0440\u0430\u0436\u0435\u043D\u0438\u0435",
    answered: "\u041D\u0430 \u0432\u043E\u0437\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u043E\u0442\u0432\u0435\u0442\u0438\u043B\u0438",
    unsupported: "\u041F\u043E\u043A\u0430 \u043D\u0435\u0442 \u0430\u0440\u0433\u0443\u043C\u0435\u043D\u0442\u0430 \u0437\u0430",
    explain: "\u0421\u0442\u0430\u0442\u0443\u0441 \u0441\u043B\u0435\u0434\u0443\u0435\u0442 \u0438\u0437 \u0444\u043E\u0440\u043C\u044B \u043A\u0430\u0440\u0442\u044B, \u0430 \u043D\u0435 \u0438\u0437 \u0433\u043E\u043B\u043E\u0441\u043E\u0432\u0430\u043D\u0438\u044F: \u043E\u043D \u0433\u043E\u0432\u043E\u0440\u0438\u0442, \u0433\u0434\u0435 \u043D\u0430\u0445\u043E\u0434\u0438\u0442\u0441\u044F \u0438\u0441\u0441\u043B\u0435\u0434\u043E\u0432\u0430\u043D\u0438\u0435, \u0430 \u043D\u0435 \u043A\u0442\u043E \u043F\u0440\u0430\u0432.",
    open: "\u041E\u0442\u043A\u0440\u044B\u0442\u044B\u0445 \u0432\u043E\u0437\u0440\u0430\u0436\u0435\u043D\u0438\u0439: {{count}}",
    met: "\u041E\u0442\u0432\u0435\u0447\u0435\u043D\u043D\u044B\u0445 \u0432\u043E\u0437\u0440\u0430\u0436\u0435\u043D\u0438\u0439: {{count}}"
  },
  inquiry: {
    label: "\u0421\u0442\u0430\u0442\u0443\u0441 \u0438\u0441\u0441\u043B\u0435\u0434\u043E\u0432\u0430\u043D\u0438\u044F \u044D\u0442\u043E\u0439 \u0432\u0435\u0442\u0432\u0438",
    none: "\u041D\u0435 \u0437\u0430\u0434\u0430\u043D",
    exploring: "\u0418\u0441\u0441\u043B\u0435\u0434\u0443\u0435\u0442\u0441\u044F",
    concluded: "\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E",
    deadEnd: "\u0422\u0443\u043F\u0438\u043A",
    parked: "\u041E\u0442\u043B\u043E\u0436\u0435\u043D\u043E",
    note: "\u041F\u0440\u0438\u0447\u0438\u043D\u0430 (\u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u0430, \u043A\u0440\u043E\u043C\u0435 \xAB\u0418\u0441\u0441\u043B\u0435\u0434\u0443\u0435\u0442\u0441\u044F\xBB)",
    absorbedInto: "\u0412\u043B\u0438\u043B\u043E\u0441\u044C \u0432 \u0443\u0437\u0435\u043B (id, \u043D\u0435\u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u043E)",
    absorbedBadge: "\u0412\u043B\u0438\u043B\u043E\u0441\u044C \u0432",
    save: "\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C",
    authorOnly: "\u0421\u0442\u0430\u0442\u0443\u0441 \u0438\u0441\u0441\u043B\u0435\u0434\u043E\u0432\u0430\u043D\u0438\u044F \u0437\u0430\u0434\u0430\u0451\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0430\u0432\u0442\u043E\u0440 \u0443\u0437\u043B\u0430."
  },
  node: {
    by: "\u0410\u0432\u0442\u043E\u0440: {{name}}",
    attributed: "\u041F\u0440\u0438\u043F\u0438\u0441\u044B\u0432\u0430\u0435\u0442\u0441\u044F: {{who}}",
    rev: "\u0420\u0435\u0434\u0430\u043A\u0446\u0438\u044F {{rev}}",
    history: "\u0418\u0441\u0442\u043E\u0440\u0438\u044F \u0440\u0435\u0434\u0430\u043A\u0446\u0438\u0439",
    edit: "\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C (\u043D\u043E\u0432\u0430\u044F \u0440\u0435\u0434\u0430\u043A\u0446\u0438\u044F)",
    source: "\u0418\u0441\u0442\u043E\u0447\u043D\u0438\u043A",
    respondsTo: "\u041E\u0442\u0432\u0435\u0447\u0430\u0435\u0442 \u043D\u0430:",
    stale: "\u0423\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u043E\u0441\u044C \u043F\u043E\u0441\u043B\u0435 \u0442\u043E\u0433\u043E, \u043A\u0430\u043A \u0431\u044B\u043B \u043D\u0430\u043F\u0438\u0441\u0430\u043D \u044D\u0442\u043E\u0442 \u043E\u0442\u0432\u0435\u0442",
    treeView: "\u041F\u043E\u043B\u043D\u043E\u0435 \u0434\u0435\u0440\u0435\u0432\u043E",
    listView: "\u0412\u0438\u0434 \u0443\u0437\u043B\u0430",
    repeat: "\u0412\u0441\u0442\u0440\u0435\u0447\u0430\u0435\u0442\u0441\u044F \u0438 \u0432 \u0434\u0440\u0443\u0433\u043E\u043C \u043C\u0435\u0441\u0442\u0435 \u043A\u0430\u0440\u0442\u044B",
    permalink: "Id",
    nothingYet: "\u041E\u0442\u0432\u0435\u0442\u043E\u0432 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442. \u0412\u044B \u043C\u043E\u0436\u0435\u0442\u0435 \u0441\u0442\u0430\u0442\u044C \u043F\u0435\u0440\u0432\u044B\u043C."
  },
  add: {
    title: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0441\u044E\u0434\u0430",
    answer: "\u041F\u043E\u0437\u0438\u0446\u0438\u044F (\u043E\u0442\u0432\u0435\u0442)",
    branch: "\u0412\u0435\u0442\u0432\u044C (X.x)",
    argumentFor: "\u0410\u0440\u0433\u0443\u043C\u0435\u043D\u0442 \u0437\u0430",
    argumentAgainst: "\u0410\u0440\u0433\u0443\u043C\u0435\u043D\u0442 \u043F\u0440\u043E\u0442\u0438\u0432",
    evidenceFor: "\u0421\u0432\u0438\u0434\u0435\u0442\u0435\u043B\u044C\u0441\u0442\u0432\u043E \u0437\u0430",
    evidenceAgainst: "\u0421\u0432\u0438\u0434\u0435\u0442\u0435\u043B\u044C\u0441\u0442\u0432\u043E \u043F\u0440\u043E\u0442\u0438\u0432",
    premise: "\u041F\u043E\u0441\u044B\u043B\u043A\u0430, \u043D\u0430 \u043A\u043E\u0442\u043E\u0440\u043E\u0439 \u0434\u0435\u0440\u0436\u0438\u0442\u0441\u044F \u0430\u0440\u0433\u0443\u043C\u0435\u043D\u0442",
    question: "\u0412\u043E\u043F\u0440\u043E\u0441, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u043E\u0442\u0441\u044E\u0434\u0430 \u0432\u043E\u0437\u043D\u0438\u043A\u0430\u0435\u0442",
    what: "\u0427\u0442\u043E \u0432\u044B \u0434\u043E\u0431\u0430\u0432\u043B\u044F\u0435\u0442\u0435",
    claim: "\u0423\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u043E\u0434\u043D\u0438\u043C \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435\u043C",
    body: "\u041F\u043E\u0434\u0440\u043E\u0431\u043D\u043E\u0441\u0442\u0438",
    source: "\u0418\u0441\u0442\u043E\u0447\u043D\u0438\u043A (\u0441\u0441\u044B\u043B\u043A\u0430, DOI, \u0446\u0438\u0442\u0430\u0442\u0430)",
    attributedTo: "\u041F\u0440\u0438\u043F\u0438\u0441\u044B\u0432\u0430\u0435\u0442\u0441\u044F (\u043D\u0435\u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u043E: \u041A\u0430\u043D\u0442, \u0441\u0442\u0430\u0442\u044C\u044F, \u0448\u043A\u043E\u043B\u0430)",
    submit: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C",
    signIn: "\u0412\u043E\u0439\u0434\u0438\u0442\u0435, \u0447\u0442\u043E\u0431\u044B \u0434\u043E\u0431\u0430\u0432\u0438\u0442\u044C.",
    alternative: "\u0410\u043B\u044C\u0442\u0435\u0440\u043D\u0430\u0442\u0438\u0432\u0430 (\u043A\u043E\u043D\u043A\u0443\u0440\u0438\u0440\u0443\u044E\u0449\u0430\u044F \u0432\u0435\u0440\u0441\u0438\u044F)"
  },
  link: {
    title: "\u041F\u0440\u0438\u0432\u044F\u0437\u0430\u0442\u044C \u0441\u044E\u0434\u0430 \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u044E\u0449\u0438\u0439 \u0443\u0437\u0435\u043B",
    lead: "\u041E\u0434\u0438\u043D \u0430\u0440\u0433\u0443\u043C\u0435\u043D\u0442 \u043C\u043E\u0436\u0435\u0442 \u0441\u043B\u0443\u0436\u0438\u0442\u044C \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u0438\u043C \u0443\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F\u043C. \u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 id \u0443\u0437\u043B\u0430 \u0438\u0437 \u044D\u0442\u043E\u0433\u043E \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u0430.",
    nodeId: "Id \u0443\u0437\u043B\u0430",
    rel: "\u0421\u0432\u044F\u0437\u044C",
    submit: "\u041F\u0440\u0438\u0432\u044F\u0437\u0430\u0442\u044C"
  },
  insert: {
    title: "\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0448\u0430\u0433",
    lead: "\u0421\u0432\u044F\u0437\u044C \xAB{{from}}\xBB \u2192 \xAB{{to}}\xBB \u043F\u0440\u043E\u0439\u0434\u0451\u0442 \u0447\u0435\u0440\u0435\u0437 \u043D\u043E\u0432\u043E\u0435 \u0443\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435. \u0421\u0442\u0430\u0440\u0430\u044F \u0441\u0432\u044F\u0437\u044C \u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0441\u044F \u0432 \u0438\u0441\u0442\u043E\u0440\u0438\u0438.",
    lowerRel: "\u041A\u0430\u043A \xAB{{from}}\xBB \u043E\u0442\u043D\u043E\u0441\u0438\u0442\u0441\u044F \u043A \u043D\u043E\u0432\u043E\u043C\u0443 \u0448\u0430\u0433\u0443",
    submit: "\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0448\u0430\u0433"
  },
  synth: {
    title: "\u0421\u0438\u043D\u0442\u0435\u0437\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043F\u043E\u0437\u0438\u0446\u0438\u0438",
    lead: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043D\u0435 \u043C\u0435\u043D\u0435\u0435 \u0434\u0432\u0443\u0445 \u043F\u043E\u0437\u0438\u0446\u0438\u0439, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0430\u0440\u0433\u0443\u043C\u0435\u043D\u0442\u044B \u043F\u043E\u0437\u0432\u043E\u043B\u044F\u044E\u0442 \u043E\u0431\u044A\u0435\u0434\u0438\u043D\u0438\u0442\u044C. \u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u0443\u0434\u0430\u043B\u044F\u0435\u0442\u0441\u044F: \u0441\u0438\u043D\u0442\u0435\u0437 \u0443\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442 \u043D\u0430 \u0432\u0441\u0435 \u0438\u0437 \u043D\u0438\u0445.",
    submit: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0441\u0438\u043D\u0442\u0435\u0437"
  },
  stance: {
    title: "\u041C\u043E\u044F \u043F\u043E\u0437\u0438\u0446\u0438\u044F",
    agree: "\u0421\u043E\u0433\u043B\u0430\u0441\u0435\u043D",
    disagree: "\u041D\u0435 \u0441\u043E\u0433\u043B\u0430\u0441\u0435\u043D",
    unsure: "\u041D\u0435 \u0443\u0432\u0435\u0440\u0435\u043D",
    clear: "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C",
    public: "\u041E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u0442\u044C \u043C\u043E\u044E \u043F\u043E\u0437\u0438\u0446\u0438\u044E",
    published: "\u041E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u043F\u043E\u0437\u0438\u0446\u0438\u0438",
    privateNote: "\u041F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E \u0432\u0430\u0448\u0430 \u043F\u043E\u0437\u0438\u0446\u0438\u044F \u043F\u0440\u0438\u0432\u0430\u0442\u043D\u0430. \u041D\u0438\u043A\u0430\u043A\u043E\u0439 \u043F\u043E\u0434\u0441\u0447\u0451\u0442 \u0437\u0434\u0435\u0441\u044C \u043D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u0440\u0435\u0448\u0430\u0435\u0442."
  },
  edit: {
    title: "\u041D\u043E\u0432\u0430\u044F \u0440\u0435\u0434\u0430\u043A\u0446\u0438\u044F",
    submit: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0440\u0435\u0434\u0430\u043A\u0446\u0438\u044E",
    cancel: "\u041D\u0430\u0437\u0430\u0434"
  },
  error: {
    nameRequired: "\u041D\u0443\u0436\u043D\u043E \u0438\u043C\u044F.",
    titleRequired: "\u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0443\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435.",
    titleTooLong: "\u0423\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u0435 \u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0434\u043B\u0438\u043D\u043D\u043E\u0435. \u041E\u0434\u043D\u043E \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435; \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u043E\u0435 \u2014 \u0432 \u043F\u043E\u0434\u0440\u043E\u0431\u043D\u043E\u0441\u0442\u0438.",
    badSlug: "\u0410\u0434\u0440\u0435\u0441 \u043C\u043E\u0436\u0435\u0442 \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u0442\u043E\u043B\u044C\u043A\u043E \u0441\u0442\u0440\u043E\u0447\u043D\u044B\u0435 \u043B\u0430\u0442\u0438\u043D\u0441\u043A\u0438\u0435 \u0431\u0443\u043A\u0432\u044B, \u0446\u0438\u0444\u0440\u044B \u0438 \u0434\u0435\u0444\u0438\u0441\u044B.",
    slugTaken: "\u042D\u0442\u043E\u0442 \u0430\u0434\u0440\u0435\u0441 \u0437\u0430\u043D\u044F\u0442.",
    needsParent: "\u0421\u0430\u043C\u043E\u0441\u0442\u043E\u044F\u0442\u0435\u043B\u044C\u043D\u043E \u043C\u043E\u0436\u0435\u0442 \u0441\u0442\u043E\u044F\u0442\u044C \u0442\u043E\u043B\u044C\u043A\u043E \u0432\u043E\u043F\u0440\u043E\u0441. \u0412\u0441\u0451 \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u043E\u0435 \u043D\u0430 \u0447\u0442\u043E-\u0442\u043E \u043E\u0442\u0432\u0435\u0447\u0430\u0435\u0442.",
    badLink: "\u042D\u0442\u0430 \u0441\u0432\u044F\u0437\u044C \u043D\u0435 \u043F\u043E\u0434\u0445\u043E\u0434\u0438\u0442 \u0434\u043B\u044F \u0442\u0430\u043A\u0438\u0445 \u0432\u0438\u0434\u043E\u0432 \u0443\u0437\u043B\u043E\u0432.",
    notFound: "\u0423\u0437\u0435\u043B \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D \u0432 \u044D\u0442\u043E\u043C \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u0435.",
    authorOnly: "\u042D\u0442\u043E \u043C\u043E\u0436\u0435\u0442 \u0441\u0434\u0435\u043B\u0430\u0442\u044C \u0442\u043E\u043B\u044C\u043A\u043E \u0430\u0432\u0442\u043E\u0440 \u0443\u0437\u043B\u0430. \u0412\u044B \u043C\u043E\u0436\u0435\u0442\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u0442\u044C \u0430\u0440\u0433\u0443\u043C\u0435\u043D\u0442\u043E\u043C \u0438\u043B\u0438 \u043E\u0442\u043A\u0440\u044B\u0442\u044C \u0432\u0435\u0442\u0432\u044C.",
    selfLink: "\u0423\u0437\u0435\u043B \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u0443\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0441\u0430\u043C \u043D\u0430 \u0441\u0435\u0431\u044F.",
    alreadyLinked: "\u0422\u0430\u043A\u0430\u044F \u0441\u0432\u044F\u0437\u044C \u0443\u0436\u0435 \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u0435\u0442.",
    noteRequired: "\u041D\u0443\u0436\u043D\u0430 \u043F\u0440\u0438\u0447\u0438\u043D\u0430.",
    synthesisNeedsTwo: "\u0414\u043B\u044F \u0441\u0438\u043D\u0442\u0435\u0437\u0430 \u043D\u0443\u0436\u043D\u043E \u043D\u0435 \u043C\u0435\u043D\u0435\u0435 \u0434\u0432\u0443\u0445 \u043F\u043E\u0437\u0438\u0446\u0438\u0439.",
    signIn: "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0432\u043E\u0439\u0434\u0438\u0442\u0435.",
    badAnchor: "\u0412\u044B\u0434\u0435\u043B\u0435\u043D\u043D\u044B\u0439 \u0444\u0440\u0430\u0433\u043C\u0435\u043D\u0442 \u043D\u0435 \u0431\u044B\u043B \u0437\u0430\u0445\u0432\u0430\u0447\u0435\u043D. \u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u0435\u0433\u043E \u0441\u043D\u043E\u0432\u0430.",
    levSignIn: "\u0412\u043E\u0439\u0434\u0438\u0442\u0435 \u0447\u0435\u0440\u0435\u0437 1lev1, \u0447\u0442\u043E\u0431\u044B \u0440\u0430\u0431\u043E\u0442\u0430\u0442\u044C \u0441 \u0440\u0438\u043A\u043C\u043E\u0439.",
    levUnavailable: "1lev1 \u0441\u0435\u0439\u0447\u0430\u0441 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0447\u0443\u0442\u044C \u043F\u043E\u0437\u0436\u0435.",
    levForbidden: "1lev1 \u043D\u0435 \u0440\u0430\u0437\u0440\u0435\u0448\u0438\u043B \u044D\u0442\u043E. \u0412\u043E\u0437\u043C\u043E\u0436\u043D\u043E, \u0441\u0435\u0441\u0441\u0438\u044F \u0438\u0441\u0442\u0435\u043A\u043B\u0430; \u0432\u043E\u0439\u0434\u0438\u0442\u0435 \u0441\u043D\u043E\u0432\u0430.",
    levRefused: "\u0420\u0438\u043A\u043C\u0430 \u043D\u0435 \u043F\u0440\u0438\u043D\u044F\u043B\u0430 \u0437\u0430\u043F\u0440\u043E\u0441.",
    notRikmaMember: "\u0412\u044B \u043D\u0435 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A \u044D\u0442\u043E\u0439 \u0440\u0438\u043A\u043C\u044B.",
    badVisibility: "\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u0432\u0438\u0434\u0438\u043C\u043E\u0441\u0442\u044C.",
    membersNeedRikma: "\u041F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u0443 \u0442\u043E\u043B\u044C\u043A\u043E \u0434\u043B\u044F \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u043E\u0432 \u043D\u0443\u0436\u043D\u0430 \u0440\u0438\u043A\u043C\u0430, \u043A\u043E\u0442\u043E\u0440\u043E\u0439 \u043E\u043D\u043E \u043F\u0440\u0438\u043D\u0430\u0434\u043B\u0435\u0436\u0438\u0442.",
    spaceNotFound: "\u041F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u043E \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E.",
    membersOnly: "\u0412 \u044D\u0442\u043E \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u043E \u043F\u0438\u0448\u0443\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u0440\u0438\u043A\u043C\u044B, \u043A\u043E\u0442\u043E\u0440\u043E\u0439 \u043E\u043D\u043E \u043F\u0440\u0438\u043D\u0430\u0434\u043B\u0435\u0436\u0438\u0442.",
    notADocument: "\u042D\u0442\u043E\u0442 \u0443\u0437\u0435\u043B \u043D\u0435 \u044F\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u043E\u043C.",
    passageNotFound: "\u042D\u0442\u0438\u0445 \u0441\u043B\u043E\u0432 \u043D\u0435\u0442 \u0432 \u0443\u0437\u043B\u0435. \u041F\u0440\u043E\u0446\u0438\u0442\u0438\u0440\u0443\u0439\u0442\u0435 \u0444\u0440\u0430\u0433\u043C\u0435\u043D\u0442 \u0442\u043E\u0447\u043D\u043E \u0442\u0430\u043A, \u043A\u0430\u043A \u043E\u043D \u043D\u0430\u043F\u0438\u0441\u0430\u043D.",
    passageAmbiguous: "\u042D\u0442\u0438 \u0441\u043B\u043E\u0432\u0430 \u0432\u0441\u0442\u0440\u0435\u0447\u0430\u044E\u0442\u0441\u044F \u0432 \u0443\u0437\u043B\u0435 \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u0440\u0430\u0437. \u0423\u043A\u0430\u0436\u0438\u0442\u0435, \u043A\u0430\u043A\u043E\u0435 \u0432\u0445\u043E\u0436\u0434\u0435\u043D\u0438\u0435, \u0438\u043B\u0438 \u043F\u0440\u043E\u0446\u0438\u0442\u0438\u0440\u0443\u0439\u0442\u0435 \u0444\u0440\u0430\u0433\u043C\u0435\u043D\u0442 \u0434\u043B\u0438\u043D\u043D\u0435\u0435.",
    bridgeOff: "\u0420\u0430\u0431\u043E\u0442\u0430 \u0441 \u0440\u0438\u043A\u043C\u0430\u043C\u0438 \u0437\u0434\u0435\u0441\u044C \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430."
  },
  passage: {
    against: "\u041F\u0440\u043E\u0442\u0438\u0432",
    for: "\u0417\u0430",
    alternative: "\u0410\u043B\u044C\u0442\u0435\u0440\u043D\u0430\u0442\u0438\u0432\u0430",
    question: "\u0412\u043E\u043F\u0440\u043E\u0441"
  },
  doc: {
    empty: "\u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442 \u043F\u0443\u0441\u0442. \u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u043F\u0435\u0440\u0432\u044B\u0439 \u0431\u043B\u043E\u043A.",
    selectHint: "\u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u0444\u0440\u0430\u0433\u043C\u0435\u043D\u0442, \u0447\u0442\u043E\u0431\u044B \u043E\u0442\u0432\u0435\u0442\u0438\u0442\u044C \u043D\u0430 \u043D\u0435\u0433\u043E: \u043F\u0440\u043E\u0442\u0438\u0432, \u0437\u0430, \u0430\u043B\u044C\u0442\u0435\u0440\u043D\u0430\u0442\u0438\u0432\u043E\u0439 \u0438\u043B\u0438 \u0432\u043E\u043F\u0440\u043E\u0441\u043E\u043C. \u041A\u0430\u0436\u0434\u044B\u0439 \u043E\u0442\u0432\u0435\u0442 \u043F\u043E\u043F\u0430\u0434\u0430\u0435\u0442 \u043D\u0430 \u043A\u0430\u0440\u0442\u0443; \u0441\u0430\u043C \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442 \u043D\u0435 \u043C\u0435\u043D\u044F\u0435\u0442\u0441\u044F.",
    addBlock: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0431\u043B\u043E\u043A",
    blockKind: "\u0412\u0438\u0434 \u0431\u043B\u043E\u043A\u0430",
    markdownHint: "\u0424\u043E\u0440\u043C\u0430\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435: **\u0436\u0438\u0440\u043D\u044B\u0439**, *\u043A\u0443\u0440\u0441\u0438\u0432*, [\u0441\u0441\u044B\u043B\u043A\u0430](https://\u2026), ## \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A, - \u0441\u043F\u0438\u0441\u043E\u043A, > \u0446\u0438\u0442\u0430\u0442\u0430",
    include: "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u044E\u0449\u0438\u0439 \u0443\u0437\u0435\u043B",
    moveUp: "\u0412\u0432\u0435\u0440\u0445",
    moveDown: "\u0412\u043D\u0438\u0437",
    authorOnlyBlocks: "\u0411\u043B\u043E\u043A\u0438 \u0434\u043E\u0431\u0430\u0432\u043B\u044F\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u0430\u0432\u0442\u043E\u0440 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430. \u041E\u0442\u0432\u0435\u0442\u0438\u0442\u044C \u043D\u0430 \u043B\u044E\u0431\u043E\u0439 \u0444\u0440\u0430\u0433\u043C\u0435\u043D\u0442 \u043C\u043E\u0436\u0435\u0442 \u043A\u0430\u0436\u0434\u044B\u0439.",
    notes: "\u041E\u0442\u0432\u0435\u0442\u044B",
    wholeBlock: "\u041D\u0430 \u0432\u0435\u0441\u044C \u0431\u043B\u043E\u043A",
    readOriginal: "\u041E\u0440\u0438\u0433\u0438\u043D\u0430\u043B",
    readSideBySide: "\u0420\u044F\u0434\u043E\u043C",
    alternativeBy: "\u0410\u043B\u044C\u0442\u0435\u0440\u043D\u0430\u0442\u0438\u0432\u0430 \u043E\u0442 {{name}}",
    readAs: "\u0427\u0438\u0442\u0430\u0442\u044C \u044D\u0442\u043E\u0442 \u0431\u043B\u043E\u043A \u043A\u0430\u043A:",
    orphan: "\u0424\u0440\u0430\u0433\u043C\u0435\u043D\u0442\u0430, \u043A \u043A\u043E\u0442\u043E\u0440\u043E\u043C\u0443 \u043E\u0442\u043D\u043E\u0441\u0438\u0442\u0441\u044F \u044D\u0442\u043E\u0442 \u043E\u0442\u0432\u0435\u0442, \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435\u0442 \u0432 \u0442\u0435\u043A\u0441\u0442\u0435",
    respondTitle: "\u041E\u0442\u0432\u0435\u0442\u0438\u0442\u044C \u043D\u0430 \u0444\u0440\u0430\u0433\u043C\u0435\u043D\u0442",
    cancel: "\u041E\u0442\u043C\u0435\u043D\u0430",
    quoted: "\u0424\u0440\u0430\u0433\u043C\u0435\u043D\u0442:",
    open: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0443\u0437\u0435\u043B",
    edit: "\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C"
  },
  bridge: {
    title: "\u0412 \u0440\u0430\u0431\u043E\u0442\u0443 \u0440\u0438\u043A\u043C\u044B",
    lead: "\u041A\u043E\u0433\u0434\u0430 \u0432\u0435\u0442\u0432\u044C \u0434\u043E\u0445\u043E\u0434\u0438\u0442 \u0434\u043E \u0442\u043E\u0433\u043E, \u0447\u0442\u043E \u043D\u0443\u0436\u043D\u043E \u0441\u0434\u0435\u043B\u0430\u0442\u044C, \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u044D\u0442\u043E \u043A\u0430\u043A \u043C\u0438\u0441\u0441\u0438\u044E \u0438\u043B\u0438 \u043F\u0440\u043E\u0446\u0435\u0441\u0441 \u0432 \u043E\u0434\u043D\u043E\u0439 \u0438\u0437 \u0432\u0430\u0448\u0438\u0445 \u0440\u0438\u043A\u043C \u043D\u0430 1lev1. \u0412 \u0440\u0438\u043A\u043C\u0435 \u0441 \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u0438\u043C\u0438 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430\u043C\u0438 \u044D\u0442\u043E \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435, \u043A\u043E\u0442\u043E\u0440\u043E\u0435 \u0440\u0435\u0448\u0430\u0435\u0442\u0441\u044F \u043F\u043E \u043F\u0440\u0430\u0432\u0438\u043B\u0430\u043C \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u044F \u0441\u0430\u043C\u043E\u0439 \u0440\u0438\u043A\u043C\u044B. \u0417\u0434\u0435\u0441\u044C \u043D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u0440\u0435\u0448\u0430\u0435\u0442\u0441\u044F.",
    rikma: "\u0420\u0438\u043A\u043C\u0430",
    kind: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043A\u0430\u043A",
    mission: "\u041E\u0442\u043A\u0440\u044B\u0442\u0430\u044F \u043C\u0438\u0441\u0441\u0438\u044F",
    process: "\u041F\u0440\u043E\u0446\u0435\u0441\u0441",
    name: "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435",
    note: "\u0417\u0430\u043F\u0438\u0441\u043A\u0430 \u0434\u043B\u044F \u0440\u0438\u043A\u043C\u044B (\u043D\u0435\u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u043E)",
    submit: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0432 \u0440\u0438\u043A\u043C\u0435",
    noRikmas: "\u0412\u044B \u043D\u0435 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A \u043D\u0438 \u043E\u0434\u043D\u043E\u0439 \u0440\u0438\u043A\u043C\u044B \u043D\u0430 1lev1.",
    links: "\u041F\u0440\u0438\u0432\u0435\u043B\u043E \u043A \u0440\u0430\u0431\u043E\u0442\u0435 \u0432 \u0440\u0438\u043A\u043C\u0435",
    missionMade: "\u041C\u0438\u0441\u0441\u0438\u044F",
    processMade: "\u041F\u0440\u043E\u0446\u0435\u0441\u0441",
    by: "\u043E\u0442 {{name}}",
    open: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0440\u0438\u043A\u043C\u0443 \u043D\u0430 1lev1",
    done: "\u041E\u0442\u043A\u0440\u044B\u0442\u043E \u0432 \u0440\u0438\u043A\u043C\u0435.",
    backLink: "\u041F\u043E\u043B\u043D\u043E\u0435 \u043E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u0435 \u0432 \xAB\u0411\u0430\u0448\u043D\u0435 \u0438\u0437 \u0441\u043B\u043E\u043D\u043E\u0432\u043E\u0439 \u043A\u043E\u0441\u0442\u0438\xBB",
    state: {
      proposed: "\u0416\u0434\u0451\u0442 \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u044F \u0440\u0438\u043A\u043C\u044B",
      open: "\u041E\u0434\u043E\u0431\u0440\u0435\u043D\u043E, \u043C\u0438\u0441\u0441\u0438\u044F \u043E\u0442\u043A\u0440\u044B\u0442\u0430",
      taken: "\u0412\u0437\u044F\u0442\u0430, \u0432 \u0440\u0430\u0431\u043E\u0442\u0435",
      notApproved: "\u041F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u0437\u0430\u043A\u0440\u044B\u043B\u043E\u0441\u044C, \u043D\u0435 \u0441\u0442\u0430\u0432 \u043C\u0438\u0441\u0441\u0438\u0435\u0439",
      removed: "\u0423\u0434\u0430\u043B\u0435\u043D\u043E \u0438\u0437 \u0440\u0438\u043A\u043C\u044B"
    },
    asOf: "\u041F\u043E \u0441\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u044E \u043D\u0430 {{when}}",
    openVote: "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u043F\u0440\u0435\u0434\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043D\u0430 1lev1"
  },
  tree: {
    expandAll: "\u0420\u0430\u0437\u0432\u0435\u0440\u043D\u0443\u0442\u044C \u0432\u0441\u0451",
    collapseAll: "\u0421\u0432\u0435\u0440\u043D\u0443\u0442\u044C \u0432\u0441\u0451",
    zoomIn: "\u0423\u0432\u0435\u043B\u0438\u0447\u0438\u0442\u044C",
    zoomOut: "\u0423\u043C\u0435\u043D\u044C\u0448\u0438\u0442\u044C",
    zoomReset: "\u0420\u0435\u0430\u043B\u044C\u043D\u044B\u0439 \u0440\u0430\u0437\u043C\u0435\u0440",
    show: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u043E\u0442\u0432\u0435\u0442\u044B ({{count}})",
    hide: "\u0421\u0432\u0435\u0440\u043D\u0443\u0442\u044C \u043E\u0442\u0432\u0435\u0442\u044B",
    hint: "\u041F\u0430\u0440\u0430\u043B\u043B\u0435\u043B\u044C\u043D\u044B\u0435 \u0432\u0435\u0442\u0432\u0438 \u0441\u0442\u043E\u044F\u0442 \u0440\u044F\u0434\u043E\u043C; \u0448\u0438\u0440\u043E\u043A\u043E\u0435 \u0434\u0435\u0440\u0435\u0432\u043E \u043F\u0440\u043E\u043A\u0440\u0443\u0447\u0438\u0432\u0430\u0435\u0442\u0441\u044F \u0432\u0431\u043E\u043A.",
    label: "\u0414\u0435\u0440\u0435\u0432\u043E \u0430\u0440\u0433\u0443\u043C\u0435\u043D\u0442\u043E\u0432",
    fit: "\u041F\u043E \u0448\u0438\u0440\u0438\u043D\u0435"
  }
};

// src/lib/server/mcp/tools.ts
async function rikmaIds(ctx) {
  return (await ctx.myRikmas().catch(() => [])).map((r) => r.id);
}
async function readable(ctx, slug) {
  const space = await getSpace(ctx.db, slug.trim().toLowerCase());
  if (!space) throw new DomainError("spaceNotFound");
  if (space.visibility !== "public" && !canRead(space, await rikmaIds(ctx))) throw new DomainError("spaceNotFound");
  return space;
}
async function writable(ctx, slug) {
  const space = await readable(ctx, slug);
  if (membersOnlyWrite(space) && !canWrite(space, await rikmaIds(ctx))) throw new DomainError("membersOnly");
  return space;
}
async function rikmaOf(ctx, rikmaId) {
  let mine;
  try {
    mine = await ctx.myRikmas();
  } catch {
    throw new DomainError("levUnavailable");
  }
  const r = mine.find((x) => x.id === String(rikmaId));
  if (!r) throw new DomainError("notRikmaMember");
  return r;
}
function nodeRef(v) {
  return v.trim().split("/").pop()?.split(/[?#]/)[0] ?? "";
}
async function nodeIn(ctx, space, ref) {
  const node = await getNode(ctx.db, space.id, nodeRef(ref));
  if (!node) throw new DomainError("notFound");
  return node;
}
var spaceUrl = (ctx, s) => `${ctx.siteUrl.replace(/\/+$/, "")}/s/${s.slug}`;
var nodeUrl = (ctx, s, id) => `${spaceUrl(ctx, s)}/n/${id}`;
function brief(ctx, space, n, status) {
  return {
    id: n.id,
    kind: n.kind,
    title: n.title,
    author: n.authorName ?? null,
    ...n.attributedTo ? { attributedTo: n.attributedTo } : {},
    ...n.inquiryStatus ? { inquiryStatus: n.inquiryStatus } : {},
    ...status ? { structural: status.status, openObjections: status.openObjections } : {},
    url: nodeUrl(ctx, space, n.id)
  };
}
function spaceView(ctx, s, ids) {
  return {
    slug: s.slug,
    title: s.title,
    description: s.description,
    visibility: s.visibility,
    whoContributes: membersOnlyWrite(s) ? "rikmaMembers" : "anyone",
    heldByRikma: s.ownerRikmaId ? { id: s.ownerRikmaId, name: s.ownerRikmaName } : null,
    canContribute: canWrite(s, ids),
    ...s.nodeCount !== void 0 ? { nodeCount: s.nodeCount } : {},
    url: spaceUrl(ctx, s)
  };
}
function outline(item, statuses, depth = 0, out = []) {
  const s = statuses.get(item.node.id);
  const marks = [
    item.via ? item.via.rel : null,
    s && s.status !== "unchallenged" ? s.status : null,
    item.node.inquiryStatus && item.node.inquiryStatus !== "exploring" ? item.node.inquiryStatus : null,
    item.stale ? "respondsToOlderRevision" : null,
    item.repeat ? "shownAbove" : null
  ].filter(Boolean);
  out.push(`${"  ".repeat(depth)}- [${item.node.kind}${marks.length ? " \xB7 " + marks.join(" \xB7 ") : ""}] ${item.node.title}  {${item.node.id}}`);
  for (const c of item.children) outline(c, statuses, depth + 1, out);
  return out;
}
var DICTS = { he: he_default, en: en_default, ru: ru_default };
var backLink = (ctx) => DICTS[ctx.locale ?? "en"].bridge.backLink;
var SPACE = { type: "string", description: "The space's address (slug), as listSpaces gives it.", maxLength: 64 };
var NODE = (what = "The node") => ({ type: "string", description: `${what}: its id, or a link to it.`, maxLength: 300 });
var TITLE = { type: "string", description: "The claim itself, in one sentence.", minLength: 1, maxLength: 300 };
var BODY = { type: "string", description: "Details, in basic Markdown (bold, italic, links, lists, quotes).", maxLength: 2e4 };
var obj = (properties, required = [], description) => ({
  type: "object",
  ...description ? { description } : {},
  properties,
  required,
  additionalProperties: false
});
var RESPONSE_RELS = RELS.filter((r) => r !== "partOf");
var listSpaces2 = {
  name: "listSpaces",
  title: "List spaces",
  tier: "read",
  description: "The spaces this person can read: every public space, and the members-only spaces of their rikmas. A space is one field of inquiry with its own map. Start here to find the slug the other tools take.",
  inputSchema: obj({}),
  async run(ctx) {
    const ids = await rikmaIds(ctx);
    return (await listSpaces(ctx.db, ids)).map((s) => spaceView(ctx, s, ids));
  }
};
var getSpace2 = {
  name: "getSpace",
  title: "Open a space",
  tier: "read",
  description: "A space's entry points: its root questions (with how many responses each has), its documents, and what was added lately.",
  inputSchema: obj({ space: SPACE }, ["space"]),
  async run(ctx, i) {
    const space = await readable(ctx, i.space);
    const ids = await rikmaIds(ctx);
    const [roots, docs, recent] = await Promise.all([
      rootQuestions(ctx.db, space.id),
      listDocuments(ctx.db, space.id),
      recentNodes(ctx.db, space.id)
    ]);
    return {
      space: spaceView(ctx, space, ids),
      questions: roots.map((n) => ({ ...brief(ctx, space, n), responses: n.childCount })),
      documents: docs.map((n) => ({ ...brief(ctx, space, n), blocks: n.blockCount })),
      recent: recent.map((n) => ({ ...brief(ctx, space, n), createdAt: n.createdAt }))
    };
  }
};
var getNode2 = {
  name: "getNode",
  title: "Read a node",
  tier: "read",
  description: "One node in full: its text and details, what it responds to, every direct response (grouped by relation), its structural status, the person's own stance, which responses can take an intermediate step (insertStep), what may be added under it (canAdd: kind + rel for addNode), and any rikma work it led to. Structural status comes from the shape of the map, never from a vote: unchallenged, contested (an objection still stands), answered (every objection was countered).",
  inputSchema: obj({ space: SPACE, node: NODE() }, ["space", "node"]),
  async run(ctx, i) {
    const space = await readable(ctx, i.space);
    const node = await nodeIn(ctx, space, i.node);
    const [parents, { nodes, edges }, stances, links] = await Promise.all([
      parentsOf(ctx.db, node.id),
      loadSubgraph(ctx.db, node.id),
      getStances(ctx.db, node.id, ctx.user.id),
      listRikmaLinks(ctx.db, node.id)
    ]);
    const statuses = computeStatuses(nodes.keys(), edges);
    const direct = (childrenIndex(edges).get(node.id) ?? []).filter((e) => nodes.has(e.from));
    const canContribute = canWrite(space, await rikmaIds(ctx));
    const lev = ctx.levUrl ? { apiUrl: "", loginUrl: "", levUrl: ctx.levUrl.replace(/\/+$/, "") } : null;
    return {
      node: {
        ...brief(ctx, space, node, statuses.get(node.id)),
        body: node.body,
        source: node.source,
        inquiryNote: node.inquiryNote,
        revision: node.currentRev,
        createdAt: node.createdAt
      },
      youAreAuthor: node.createdBy === ctx.user.id,
      canContribute,
      respondsTo: parents.map((p) => ({
        edgeId: p.edgeId,
        rel: p.rel,
        node: { id: p.toId, kind: p.toKind, title: p.toTitle },
        ...p.anchor ? { passage: p.anchor.exact } : {},
        ...p.stale ? { respondsToOlderRevision: true } : {}
      })),
      responses: direct.map((e) => {
        const child = nodes.get(e.from);
        const plan = insertBetweenPlan(e.rel, child.kind, node.kind);
        return {
          edgeId: e.id,
          rel: e.rel,
          node: brief(ctx, space, child, statuses.get(child.id)),
          ...e.anchor ? { passage: e.anchor.exact } : {},
          ...e.toRev !== null && e.toRev < node.currentRev ? { respondsToOlderRevision: true } : {},
          ...plan ? { insertStep: { middleKind: plan.middleKind, lowerRels: plan.lowerRels } } : {}
        };
      }),
      myStance: stances.mine,
      publishedStances: stances.published,
      canAdd: node.kind === "document" ? [] : childOptions(node.kind).map((o) => ({ kind: o.kind, rel: o.rel })),
      rikmaWork: links.map((l) => ({
        rikma: { id: l.rikmaId, name: l.rikmaName },
        kind: l.kind,
        title: l.title,
        status: l.status,
        statusAt: l.statusAt,
        ...lev ? { url: workUrl(lev, l) } : {}
      }))
    };
  }
};
var getTree = {
  name: "getTree",
  title: "Read the map under a node",
  tier: "read",
  description: "Everything that responds to a node, transitively, as an indented outline \u2014 one line per node: [kind \xB7 relation to its parent \xB7 structural/inquiry status] claim {id}. The map is a graph: a node reached twice is marked shownAbove the second time.",
  inputSchema: obj(
    { space: SPACE, node: NODE("The root to read from"), depth: { type: "integer", description: "How deep to go. Default 6.", minimum: 1, maximum: 12 } },
    ["space", "node"]
  ),
  async run(ctx, i) {
    const space = await readable(ctx, i.space);
    const root = await nodeIn(ctx, space, i.node);
    const { nodes, edges } = await loadSubgraph(ctx.db, root.id);
    const tree = buildTree(root.id, nodes, edges, i.depth ?? 6);
    return {
      root: brief(ctx, space, root),
      nodes: nodes.size,
      outline: tree ? outline(tree, computeStatuses(nodes.keys(), edges)).join("\n") : ""
    };
  }
};
var getDocument = {
  name: "getDocument",
  title: "Read a document",
  tier: "read",
  description: "A document in reading order: each block with its full text, the responses to it (and which passage each answers), and its alternatives \u2014 competing versions of the same block.",
  inputSchema: obj({ space: SPACE, document: NODE("The document") }, ["space", "document"]),
  async run(ctx, i) {
    const space = await readable(ctx, i.space);
    const doc = await nodeIn(ctx, space, i.document);
    if (doc.kind !== "document") throw new DomainError("notADocument");
    const { nodes, edges } = await loadSubgraph(ctx.db, doc.id);
    const blocks = await buildDocument(ctx.db, doc.id, nodes, edges);
    const resp = (r) => ({
      rel: r.rel,
      node: brief(ctx, space, r.child),
      ...r.anchor ? { passage: r.anchor.exact } : {},
      ...r.stale ? { respondsToOlderRevision: true } : {}
    });
    return {
      document: { ...brief(ctx, space, doc), intro: doc.body },
      youAreAuthor: doc.createdBy === ctx.user.id,
      blocks: blocks.map((b) => ({
        edgeId: b.edgeId,
        ...brief(ctx, space, b.block),
        body: b.body,
        ...b.source ? { source: b.source } : {},
        responses: b.responses.filter((r) => r.rel !== "alternativeTo").map(resp),
        alternatives: b.alternatives.map((a) => ({ ...brief(ctx, space, a.node), body: a.body, responses: a.responses.map(resp) }))
      }))
    };
  }
};
var listRevisions2 = {
  name: "listRevisions",
  title: "List revisions of a node",
  tier: "read",
  description: "Every revision of a node, newest first. Nothing is overwritten: an edit is a new revision.",
  inputSchema: obj({ space: SPACE, node: NODE() }, ["space", "node"]),
  async run(ctx, i) {
    const space = await readable(ctx, i.space);
    const node = await nodeIn(ctx, space, i.node);
    return listRevisions(ctx.db, node.id);
  }
};
var listMyRikmas = {
  name: "listMyRikmas",
  title: "List my rikmas",
  tier: "read",
  description: "The 1lev1 rikmas (partnerships) this person belongs to \u2014 the ones that can hold a space or receive work from a branch (carryToRikma).",
  inputSchema: obj({}),
  async run(ctx) {
    try {
      return await ctx.myRikmas();
    } catch {
      throw new DomainError("levUnavailable");
    }
  }
};
var createSpace2 = {
  name: "createSpace",
  title: "Open a space",
  tier: "write",
  description: "Open a new space for a field of inquiry. It may be held by one of the person's rikmas; only then can it be members-only to read (visibility: members) or open to read but written only by the rikma's members (whoContributes: rikmaMembers). Confirm the address and who can read it with the person first.",
  inputSchema: obj(
    {
      slug: { type: "string", description: "The address: lowercase latin letters, digits and dashes.", minLength: 2, maxLength: 63 },
      title: { type: "string", minLength: 1, maxLength: 200 },
      description: { type: "string", maxLength: 5e3 },
      rikmaId: { type: "string", description: "The rikma that holds the space (listMyRikmas)." },
      visibility: { type: "string", enum: ["public", "members"] },
      whoContributes: { type: "string", enum: ["anyone", "rikmaMembers"] }
    },
    ["slug", "title"]
  ),
  async run(ctx, i) {
    const owner = i.rikmaId ? await rikmaOf(ctx, i.rikmaId) : null;
    const s = await createSpace(ctx.db, {
      slug: i.slug,
      title: i.title,
      description: i.description,
      userId: ctx.user.id,
      owner,
      visibility: i.visibility,
      writePolicy: i.whoContributes === "rikmaMembers" ? "members" : "anyone"
    });
    return spaceView(ctx, s, owner ? [owner.id] : []);
  }
};
var addNode = {
  name: "addNode",
  title: "Add to the map",
  tier: "write",
  description: "Add a node in the person's own name. Kinds: question, position (an answer), argument, evidence, synthesis, document. Only a question or a document stands alone; everything else responds to a node (respondsTo) with a relation: answers (position\u2192question), refines (a branch X.x under position X), supports / opposes (argument or evidence, for / against), premise (an assumption an argument rests on), alternativeTo (a competing version), arisesFrom (a question this node raises). getNode's canAdd lists what fits under a node. To answer one passage of a node, put its exact words in respondsTo.passage. Use attributedTo for a view held by someone else (e.g. 'Kant'), so a historical debate can be mapped; the person remains the contributor. Blocks of a document go through addBlock.",
  inputSchema: obj(
    {
      space: SPACE,
      kind: { type: "string", enum: NODE_KINDS },
      title: TITLE,
      body: BODY,
      source: { type: "string", description: "A citation, DOI or link (for evidence).", maxLength: 2e3 },
      attributedTo: { type: "string", description: "Who holds this view, if not the person.", maxLength: 200 },
      respondsTo: obj(
        {
          node: NODE("What it responds to"),
          rel: { type: "string", enum: RESPONSE_RELS },
          passage: { type: "string", description: "The exact words of the passage it answers, as they read (not Markdown).", maxLength: 1e3 },
          occurrence: { type: "integer", description: "Which occurrence, when those words appear more than once (1 = first).", minimum: 1 }
        },
        ["node", "rel"]
      )
    },
    ["space", "kind", "title"]
  ),
  async run(ctx, i) {
    const space = await writable(ctx, i.space);
    let link;
    if (i.respondsTo) {
      const target = await nodeIn(ctx, space, i.respondsTo.node);
      const anchor = i.respondsTo.passage ? anchorFor(target.title, target.body, i.respondsTo.passage, i.respondsTo.occurrence) : null;
      link = { rel: i.respondsTo.rel, to: target.id, anchor };
    }
    const id = await createNode(ctx.db, {
      spaceId: space.id,
      kind: i.kind,
      title: i.title,
      body: i.body,
      source: i.source,
      attributedTo: i.attributedTo,
      userId: ctx.user.id,
      link
    });
    return { id, url: nodeUrl(ctx, space, id) };
  }
};
var addBlock = {
  name: "addBlock",
  title: "Add a block to a document",
  tier: "write",
  description: "Append a block to the end of a document. Only the document's author adds and arranges blocks; every block is an ordinary node others can answer.",
  inputSchema: obj(
    {
      space: SPACE,
      document: NODE("The document"),
      kind: { type: "string", enum: ["question", "position", "argument", "evidence"] },
      title: TITLE,
      body: BODY,
      source: { type: "string", maxLength: 2e3 },
      attributedTo: { type: "string", maxLength: 200 }
    },
    ["space", "document", "kind", "title"]
  ),
  async run(ctx, i) {
    const space = await writable(ctx, i.space);
    const doc = await nodeIn(ctx, space, i.document);
    if (doc.kind !== "document") throw new DomainError("notADocument");
    const id = await createNode(ctx.db, {
      spaceId: space.id,
      kind: i.kind,
      title: i.title,
      body: i.body,
      source: i.source,
      attributedTo: i.attributedTo,
      userId: ctx.user.id,
      link: { rel: "partOf", to: doc.id }
    });
    return { id, url: nodeUrl(ctx, space, doc.id) };
  }
};
var moveBlock2 = {
  name: "moveBlock",
  title: "Move a block in a document",
  tier: "write",
  description: "Swap a block with its neighbour. edgeId is the block's edgeId from getDocument. Only the document's author arranges it.",
  inputSchema: obj(
    { space: SPACE, document: NODE("The document"), edgeId: { type: "string", maxLength: 64 }, direction: { type: "string", enum: ["up", "down"] } },
    ["space", "document", "edgeId", "direction"]
  ),
  async run(ctx, i) {
    const space = await writable(ctx, i.space);
    const doc = await nodeIn(ctx, space, i.document);
    await moveBlock(ctx.db, { spaceId: space.id, docId: doc.id, edgeId: i.edgeId, dir: i.direction, userId: ctx.user.id });
    return { moved: true };
  }
};
var linkNodes2 = {
  name: "linkNodes",
  title: "Link two existing nodes",
  tier: "write",
  description: "Connect an existing node to another claim it also bears on \u2014 the same argument may serve several positions. The link points from the responder (from) to what it responds to (to).",
  inputSchema: obj({ space: SPACE, from: NODE("The responder"), rel: { type: "string", enum: RESPONSE_RELS }, to: NODE("What it responds to") }, [
    "space",
    "from",
    "rel",
    "to"
  ]),
  async run(ctx, i) {
    const space = await writable(ctx, i.space);
    const edgeId = await linkNodes(ctx.db, { spaceId: space.id, from: nodeRef(i.from), rel: i.rel, to: nodeRef(i.to), userId: ctx.user.id });
    return { edgeId };
  }
};
var reviseNode2 = {
  name: "reviseNode",
  title: "Revise my node",
  tier: "write",
  description: "Publish a new revision of a node the person wrote. Fields left out keep their current text. Only the author revises; anyone else answers with a node of their own (addNode). Responses to the earlier revision stay and are marked as responding to an older one.",
  inputSchema: obj({ space: SPACE, node: NODE(), title: { ...TITLE, minLength: 1 }, body: BODY, source: { type: "string", maxLength: 2e3 } }, [
    "space",
    "node"
  ]),
  async run(ctx, i) {
    const space = await writable(ctx, i.space);
    const node = await nodeIn(ctx, space, i.node);
    const revision = await reviseNode(ctx.db, {
      spaceId: space.id,
      nodeId: node.id,
      userId: ctx.user.id,
      title: i.title ?? node.title,
      body: i.body ?? node.body,
      source: i.source ?? node.source
    });
    return { revision, url: nodeUrl(ctx, space, node.id) };
  }
};
var insertStep = {
  name: "insertStep",
  title: "Insert a step in a link",
  tier: "write",
  description: "Turn A \u2192 C into A \u2192 B \u2192 C: add the missing intermediate step B. edgeId and the allowed lowerRels come from a response's insertStep in getNode. The old link is kept, marked superseded, so whoever argued A \u2192 C sees that a step was added.",
  inputSchema: obj(
    { space: SPACE, edgeId: { type: "string", maxLength: 64 }, title: TITLE, body: BODY, lowerRel: { type: "string", enum: ["supports", "opposes", "refines"] } },
    ["space", "edgeId", "title", "lowerRel"]
  ),
  async run(ctx, i) {
    const space = await writable(ctx, i.space);
    const id = await insertBetween(ctx.db, {
      spaceId: space.id,
      edgeId: i.edgeId,
      userId: ctx.user.id,
      title: i.title,
      body: i.body,
      lowerRel: i.lowerRel
    });
    return { id, url: nodeUrl(ctx, space, id) };
  }
};
var synthesize2 = {
  name: "synthesize",
  title: "Write a synthesis",
  tier: "write",
  description: "Unite two or more positions in a synthesis that points at each of them. Nothing is deleted or replaced: the positions stay on the map. Give their question to have the synthesis answer it too.",
  inputSchema: obj(
    {
      space: SPACE,
      positions: { type: "array", items: NODE("A position"), minItems: 2, maxItems: 20 },
      question: NODE("The question they answer"),
      title: TITLE,
      body: BODY
    },
    ["space", "positions", "title"]
  ),
  async run(ctx, i) {
    const space = await writable(ctx, i.space);
    const id = await synthesize(ctx.db, {
      spaceId: space.id,
      positionIds: i.positions.map(nodeRef),
      questionId: i.question ? nodeRef(i.question) : null,
      title: i.title,
      body: i.body,
      userId: ctx.user.id
    });
    return { id, url: nodeUrl(ctx, space, id) };
  }
};
var setInquiryStatus2 = {
  name: "setInquiryStatus",
  title: "Mark where a branch stands",
  tier: "write",
  description: "The author of a node marks where the inquiry along it stands: exploring, concluded, deadEnd or parked \u2014 always with a reason (note) except for exploring; none clears it. absorbedInto points at the node this branch was folded into. A dead end stays on the map as part of what is known.",
  inputSchema: obj(
    {
      space: SPACE,
      node: NODE(),
      status: { type: "string", enum: [...INQUIRY_STATUSES, "none"] },
      note: { type: "string", maxLength: 2e3 },
      absorbedInto: NODE("The node it was folded into")
    },
    ["space", "node", "status"]
  ),
  async run(ctx, i) {
    const space = await writable(ctx, i.space);
    const node = await nodeIn(ctx, space, i.node);
    await setInquiryStatus(ctx.db, {
      spaceId: space.id,
      nodeId: node.id,
      userId: ctx.user.id,
      status: i.status === "none" ? null : i.status,
      note: i.note,
      absorbedInto: i.absorbedInto ? nodeRef(i.absorbedInto) : null
    });
    return { status: i.status };
  }
};
var setStance2 = {
  name: "setStance",
  title: "Record my stance",
  tier: "write",
  description: "The person's own stance on a claim: agree, disagree or unsure (none removes it). Private unless publish is true. Stances are never counted to decide anything. Set one only when the person states it \u2014 never infer it for them.",
  inputSchema: obj(
    { space: SPACE, node: NODE(), value: { type: "string", enum: [...STANCE_VALUES, "none"] }, publish: { type: "boolean" } },
    ["space", "node", "value"]
  ),
  async run(ctx, i) {
    const space = await readable(ctx, i.space);
    const node = await nodeIn(ctx, space, i.node);
    await setStance(ctx.db, { userId: ctx.user.id, nodeId: node.id, value: i.value === "none" ? null : i.value, public: i.publish === true });
    return { value: i.value, published: i.value !== "none" && i.publish === true };
  }
};
var carryToRikma = {
  name: "carryToRikma",
  title: "Carry a branch into a rikma",
  tier: "prepare",
  description: "When a branch reaches something that needs doing, open it in one of the person's 1lev1 rikmas as an open mission or a process, with a link back to the discussion. In a rikma with several members a mission is a proposal the rikma decides by its own consent rules; nothing is decided here. Read the rikma, the name and the note back to the person and call this only on their yes.",
  inputSchema: obj(
    {
      space: SPACE,
      node: NODE(),
      rikmaId: { type: "string", description: "From listMyRikmas." },
      as: { type: "string", enum: ["mission", "process"] },
      name: { type: "string", description: "Defaults to the node's claim.", maxLength: 200 },
      note: { type: "string", description: "A note to the rikma.", maxLength: 2e3 }
    },
    ["space", "node", "rikmaId", "as"]
  ),
  async run(ctx, i) {
    if (!ctx.bridge) throw new DomainError("bridgeOff");
    const space = await writable(ctx, i.space);
    const node = await nodeIn(ctx, space, i.node);
    if (node.kind === "document") throw new DomainError("badLink");
    const rikma = await rikmaOf(ctx, i.rikmaId);
    const name = (i.name?.trim() || node.title).slice(0, 200);
    const d = describeForRikma({ title: node.title, body: node.body, note: i.note, url: nodeUrl(ctx, space, node.id), linkLabel: backLink(ctx) });
    const made = i.as === "mission" ? await ctx.bridge.openMission({ rikmaId: rikma.id, name, descripHtml: d.html }) : await ctx.bridge.startProcess({ rikmaId: rikma.id, name, description: d.text });
    const status = made.externalType === "pendm" ? "proposed" : made.externalType === "openMission" ? "open" : made.externalType === "mesimabetahalich" ? "taken" : null;
    await addRikmaLink(ctx.db, {
      spaceId: space.id,
      nodeId: node.id,
      rikma,
      kind: i.as,
      externalType: made.externalType,
      externalId: made.externalId,
      missionId: "missionId" in made ? made.missionId : null,
      title: name,
      userId: ctx.user.id,
      status
    });
    const lev = ctx.levUrl ? { apiUrl: "", loginUrl: "", levUrl: ctx.levUrl.replace(/\/+$/, "") } : null;
    return {
      rikma,
      as: i.as,
      made: made.externalType,
      status,
      ...lev ? { url: workUrl(lev, { rikmaId: rikma.id, externalType: made.externalType, externalId: made.externalId, status }) } : {}
    };
  }
};
var TOWER_TOOLS = [
  listSpaces2,
  getSpace2,
  getNode2,
  getTree,
  getDocument,
  listRevisions2,
  listMyRikmas,
  createSpace2,
  addNode,
  addBlock,
  moveBlock2,
  linkNodes2,
  reviseNode2,
  insertStep,
  synthesize2,
  setInquiryStatus2,
  setStance2,
  carryToRikma
];

// src/lib/server/mcp/validate.ts
function validate(schema, value, path = "input") {
  switch (schema.type) {
    case "string": {
      if (typeof value !== "string") return `${path} must be a string`;
      if (schema.enum && !schema.enum.includes(value)) return `${path} must be one of: ${schema.enum.join(", ")}`;
      if (schema.minLength !== void 0 && value.length < schema.minLength) return `${path} is too short`;
      if (schema.maxLength !== void 0 && value.length > schema.maxLength) return `${path} is longer than ${schema.maxLength} characters`;
      return null;
    }
    case "integer": {
      if (typeof value !== "number" || !Number.isInteger(value)) return `${path} must be an integer`;
      if (schema.minimum !== void 0 && value < schema.minimum) return `${path} must be at least ${schema.minimum}`;
      if (schema.maximum !== void 0 && value > schema.maximum) return `${path} must be at most ${schema.maximum}`;
      return null;
    }
    case "boolean":
      return typeof value === "boolean" ? null : `${path} must be true or false`;
    case "array": {
      if (!Array.isArray(value)) return `${path} must be a list`;
      if (schema.minItems !== void 0 && value.length < schema.minItems) return `${path} needs at least ${schema.minItems} items`;
      if (schema.maxItems !== void 0 && value.length > schema.maxItems) return `${path} holds at most ${schema.maxItems} items`;
      for (let i = 0; i < value.length; i++) {
        const err = validate(schema.items, value[i], `${path}[${i}]`);
        if (err) return err;
      }
      return null;
    }
    case "object": {
      if (!value || typeof value !== "object" || Array.isArray(value)) return `${path} must be an object`;
      const v = value;
      for (const key of schema.required ?? []) {
        if (v[key] === void 0 || v[key] === null) return `${path}.${key} is required`;
      }
      for (const [key, val] of Object.entries(v)) {
        const sub = schema.properties[key];
        if (!sub) return `${path}.${key} is not a known field`;
        if (val === void 0 || val === null && !(schema.required ?? []).includes(key)) continue;
        const err = validate(sub, val, `${path}.${key}`);
        if (err) return err;
      }
      return null;
    }
  }
}

// src/lib/server/mcp/index.ts
var TOWER_PREFIX = "tower_";
function towerTool(name) {
  const bare = name.startsWith(TOWER_PREFIX) ? name.slice(TOWER_PREFIX.length) : name;
  return TOWER_TOOLS.find((t) => t.name === bare);
}
function towerUserFor(db, lev) {
  return upsertLevUser(db, lev.levId, lev.name);
}
var MESSAGES = en_default.error;
async function runTowerTool(name, ctx, input) {
  const tool = towerTool(name);
  if (!tool) return { ok: false, error: "unknownTool", message: `No Ivory Tower tool is called ${name}.` };
  const args = input ?? {};
  const bad = validate(tool.inputSchema, args);
  if (bad) return { ok: false, error: "badInput", message: bad };
  let rikmas = null;
  const once = { ...ctx, myRikmas: () => rikmas ??= ctx.myRikmas() };
  try {
    return { ok: true, data: await tool.run(once, args) };
  } catch (e) {
    if (e instanceof DomainError) return { ok: false, error: e.code, message: MESSAGES[e.code] ?? e.code };
    throw e;
  }
}
var TOWER_INSTRUCTIONS = `Ivory Tower (Hebrew: \u05DE\u05D2\u05D3\u05DC \u05D4\u05E9\u05DF) is a branching argument map for open inquiry, a sister site of 1lev1.
A space holds one field of inquiry. In it, questions gather positions (answers); positions branch (X.x refines X);
any claim gathers arguments and evidence for (supports) and against (opposes); a synthesis unites positions without
removing them; a document is ordered blocks that anyone can answer passage by passage.

House rules - they shape what you do:
- Nothing is decided by a vote, and nothing is decided by silence. The map keeps every path open; never present a
  stance count or a structural status as who is right.
- Nothing is deleted. A revision is a new version; only the author revises a node. To disagree with someone else's
  node, add an argument that opposes it, or a branch.
- You act only as this person, in their name. Write what they mean to say; ask before you put words in their mouth,
  and never set a stance for them unless they stated it.
- Responding to a passage: quote its exact words as they read on the page.

How to work: listSpaces -> getSpace -> getNode / getTree to read before you add. getNode's canAdd says what fits
under a node. A branch that reaches something to do can be carried into a 1lev1 rikma (carryToRikma) - there it is a
proposal the rikma decides, so confirm with the person first.`;

// src/lib/server/db.ts
async function createPostgresDb(connectionString) {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({ connectionString });
  const wrap = (c, inTx) => ({
    query: async (text, params) => (await c.query(text, params)).rows,
    exec: async (sql) => void await c.query(sql),
    transaction: inTx ? (fn) => fn(wrap(c, true)) : async (fn) => {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const out = await fn(wrap(client, true));
        await client.query("commit");
        return out;
      } catch (e) {
        await client.query("rollback");
        throw e;
      } finally {
        client.release();
      }
    },
    close: () => pool.end()
  });
  return wrap(pool, false);
}
export {
  TOWER_INSTRUCTIONS,
  TOWER_PREFIX,
  TOWER_TOOLS,
  createPostgresDb,
  runTowerTool,
  towerTool,
  towerUserFor
};
