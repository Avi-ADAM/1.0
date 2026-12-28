/**
 * Unit tests for /api/send entity-level guards.
 *
 * Locks in the behaviour previously inlined in +server.js (same conditions,
 * status codes and messages) after the extraction into guards.js.
 */

import { describe, it, expect, vi } from 'vitest';
import { runSendGuards, filterSendResponse } from './guards.js';

const base = {
  isSer: false,
  keyValueObject: {} as Record<string, any>,
  variablesObject: {} as Record<string, any>,
  identity: null as any,
  bearer1: 'Bearer admin-token',
  ep: 'https://strapi.test/graphql'
};

/** Extract the status a thrown SvelteKit error() carries. */
function statusOf(fn: () => Promise<unknown>) {
  return fn().then(
    () => ({ threw: false as const }),
    (e: any) => ({ threw: true as const, status: e?.status, body: e?.body })
  );
}

describe('runSendGuards — 307myIncomeHistory', () => {
  const q = { ...base, queId: '307myIncomeHistory' };

  it('allows reading your own income history', async () => {
    await expect(
      runSendGuards({ ...q, callerId: '7', variablesObject: { uid: '7' } })
    ).resolves.toBeUndefined();
  });

  it('tolerates a numeric uid against a string cookie', async () => {
    await expect(
      runSendGuards({ ...q, callerId: '7', variablesObject: { uid: 7 } })
    ).resolves.toBeUndefined();
  });

  it("blocks reading another user's income history", async () => {
    const r = await statusOf(() =>
      runSendGuards({ ...q, callerId: '7', variablesObject: { uid: '8' } })
    );
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(403);
  });

  it('blocks an omitted uid', async () => {
    const r = await statusOf(() => runSendGuards({ ...q, callerId: '7', variablesObject: {} }));
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(403);
  });

  it('401s when there is no caller id', async () => {
    const r = await statusOf(() => runSendGuards({ ...q, variablesObject: { uid: '7' } }));
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(401);
  });

  it('does not pin the service path', async () => {
    await expect(
      runSendGuards({ ...q, isSer: true, variablesObject: { uid: '8' } })
    ).resolves.toBeUndefined();
  });
});

describe.each(['495myRegalia', '496myEarningsBySplit'])('runSendGuards — %s', (queId) => {
  const q = { ...base, queId };

  it('answers only about the caller', async () => {
    for (const uid of ['7', 7])
      await expect(
        runSendGuards({ ...q, callerId: '7', variablesObject: { uid } })
      ).resolves.toBeUndefined();
    for (const variablesObject of [{ uid: '8' }, {}]) {
      const r = await statusOf(() => runSendGuards({ ...q, callerId: '7', variablesObject }));
      expect((r as any).status).toBe(403);
    }
    const guest = await statusOf(() => runSendGuards({ ...q, variablesObject: { uid: '7' } }));
    expect((guest as any).status).toBe(401);
  });
});

describe('runSendGuards — 308myResourcesViaUser', () => {
  const q = { ...base, queId: '308myResourcesViaUser' };

  it('allows reading your own resources', async () => {
    await expect(
      runSendGuards({ ...q, callerId: '7', variablesObject: { uid: '7' } })
    ).resolves.toBeUndefined();
  });

  it('tolerates a numeric uid against a string cookie', async () => {
    await expect(
      runSendGuards({ ...q, callerId: '7', variablesObject: { uid: 7 } })
    ).resolves.toBeUndefined();
  });

  it("blocks reading another user's resources", async () => {
    const r = await statusOf(() =>
      runSendGuards({ ...q, callerId: '7', variablesObject: { uid: '8' } })
    );
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(403);
  });

  it('blocks an omitted uid', async () => {
    const r = await statusOf(() => runSendGuards({ ...q, callerId: '7', variablesObject: {} }));
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(403);
  });

  it('401s when there is no caller id', async () => {
    const r = await statusOf(() => runSendGuards({ ...q, variablesObject: { uid: '7' } }));
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(401);
  });

  it('does not pin the service path', async () => {
    await expect(
      runSendGuards({ ...q, isSer: true, variablesObject: { uid: '8' } })
    ).resolves.toBeUndefined();
  });
});

describe('runSendGuards — ConsensusMyPlaces', () => {
  const q = { ...base, queId: 'ConsensusMyPlaces' };

  it('allows reading your own places', async () => {
    await expect(
      runSendGuards({ ...q, callerId: '7', variablesObject: { uid: 7 } })
    ).resolves.toBeUndefined();
  });

  it("blocks reading another user's places", async () => {
    const r = await statusOf(() =>
      runSendGuards({ ...q, callerId: '7', variablesObject: { uid: '8' } })
    );
    expect((r as any).status).toBe(403);
  });

  it('blocks the service path', async () => {
    const r = await statusOf(() =>
      runSendGuards({ ...q, isSer: true, callerId: undefined, variablesObject: { uid: '8' } })
    );
    expect((r as any).status).toBe(403);
  });

  it('requires a caller', async () => {
    const r = await statusOf(() => runSendGuards({ ...q, variablesObject: { uid: '8' } }));
    expect((r as any).status).toBe(401);
  });
});

describe('runSendGuards — 170getMyCoMembers', () => {
  const q = { ...base, queId: '170getMyCoMembers' };

  it('allows reading your own co-members', async () => {
    await expect(
      runSendGuards({ ...q, callerId: '7', variablesObject: { uid: '7' } })
    ).resolves.toBeUndefined();
  });

  it('tolerates a numeric uid against a string cookie', async () => {
    await expect(
      runSendGuards({ ...q, callerId: '7', variablesObject: { uid: 7 } })
    ).resolves.toBeUndefined();
  });

  it("blocks reading another user's co-members", async () => {
    const r = await statusOf(() =>
      runSendGuards({ ...q, callerId: '7', variablesObject: { uid: '8' } })
    );
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(403);
  });

  it('blocks an omitted uid', async () => {
    const r = await statusOf(() => runSendGuards({ ...q, callerId: '7', variablesObject: {} }));
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(403);
  });

  it('401s when there is no caller id', async () => {
    const r = await statusOf(() => runSendGuards({ ...q, variablesObject: { uid: '7' } }));
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(401);
  });

  it('does not pin the service path', async () => {
    await expect(
      runSendGuards({ ...q, isSer: true, variablesObject: { uid: '8' } })
    ).resolves.toBeUndefined();
  });
});

// Same pin as the guards above, on the variable each qid actually takes.
for (const [queId, variable] of [
  ['8getMissionsOnProgress', 'id'],
  ['myMissionClocks', 'id'],
  ['37getUserTimers', 'id'],
  ['64getUserProjectList', 'uid'],
  ['501myResourceBookings', 'uid'],
  ['saleCenterUserProducts', 'uid']
] as const) {
  describe(`runSendGuards — ${queId}`, () => {
    const q = { ...base, queId };

    it('allows reading your own', async () => {
      await expect(
        runSendGuards({ ...q, callerId: '7', variablesObject: { [variable]: '7' } })
      ).resolves.toBeUndefined();
    });

    it('tolerates a numeric id against a string caller id', async () => {
      await expect(
        runSendGuards({ ...q, callerId: '7', variablesObject: { [variable]: 7 } })
      ).resolves.toBeUndefined();
    });

    it("blocks reading another user's", async () => {
      const r = await statusOf(() =>
        runSendGuards({ ...q, callerId: '7', variablesObject: { [variable]: '8' } })
      );
      expect(r.threw).toBe(true);
      expect((r as any).status).toBe(403);
    });

    it('blocks an omitted id', async () => {
      const r = await statusOf(() => runSendGuards({ ...q, callerId: '7', variablesObject: {} }));
      expect(r.threw).toBe(true);
      expect((r as any).status).toBe(403);
    });

    it('401s when there is no caller id', async () => {
      const r = await statusOf(() => runSendGuards({ ...q, variablesObject: { [variable]: '7' } }));
      expect(r.threw).toBe(true);
      expect((r as any).status).toBe(401);
    });

    it('does not pin the service path', async () => {
      await expect(
        runSendGuards({ ...q, isSer: true, variablesObject: { [variable]: '8' } })
      ).resolves.toBeUndefined();
    });
  });
}

describe('runSendGuards — 42UpdatePosition', () => {
  it('blocks a service edit (isSer, support !== true)', async () => {
    const r = await statusOf(() =>
      runSendGuards({ ...base, queId: '42UpdatePosition', isSer: true, keyValueObject: {} })
    );
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(403);
  });

  it('allows a service vote (support === true)', async () => {
    await expect(
      runSendGuards({ ...base, queId: '42UpdatePosition', isSer: true, keyValueObject: { support: true } })
    ).resolves.toBeUndefined();
  });

  it('allows a registered-user edit (not isSer) to the author alone', async () => {
    const edit = (callerId: string) =>
      runSendGuards({
        ...base,
        queId: '42UpdatePosition',
        callerId,
        variablesObject: { id: '3', heading: 'x' },
        fetch: strapiRows({ position: { attributes: { authorExternalId: '7' } } }) as any
      });
    await expect(edit('7')).resolves.toBeUndefined();
    expect((await statusOf(() => edit('8'))) as any).toMatchObject({ threw: true, status: 403 });
  });
});

describe('runSendGuards — UpdateClause', () => {
  it('blocks a service call editing body/issueId', async () => {
    const r = await statusOf(() =>
      runSendGuards({ ...base, queId: 'UpdateClause', isSer: true, keyValueObject: { body: 'x' } })
    );
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(403);
  });

  it('rejects a service call without __identity.externalId', async () => {
    const r = await statusOf(() =>
      runSendGuards({
        ...base,
        queId: 'UpdateClause',
        isSer: true,
        keyValueObject: { stanceValue: 1 },
        variablesObject: { id: '10' },
        identity: {}
      })
    );
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(403);
  });

  it('allows the clause author (matching authorExternalId) and passes the JWT bearer', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({ data: { clause: { data: { attributes: { authorExternalId: 'ext-1' } } } } })
    });
    await expect(
      runSendGuards({
        ...base,
        queId: 'UpdateClause',
        isSer: true,
        keyValueObject: { stanceValue: 1 },
        variablesObject: { id: '10' },
        identity: { externalId: 'ext-1' },
        fetch: fetchMock as any
      })
    ).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledOnce();
    const [, opts] = fetchMock.mock.calls[0];
    expect(opts.headers.Authorization).toBe('Bearer admin-token');
  });

  it('blocks a non-author service call', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => ({ data: { clause: { data: { attributes: { authorExternalId: 'someone-else' } } } } })
    });
    const r = await statusOf(() =>
      runSendGuards({
        ...base,
        queId: 'UpdateClause',
        isSer: true,
        keyValueObject: { stanceValue: 1 },
        variablesObject: { id: '10' },
        identity: { externalId: 'ext-1' },
        fetch: fetchMock as any
      })
    );
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(403);
  });

  function clauseBy(authorExternalId: unknown) {
    return vi.fn().mockResolvedValue({
      json: async () => ({ data: { clause: { data: { attributes: { authorExternalId } } } } })
    });
  }

  it('lets the registered author edit body on the JWT path', async () => {
    const fetchMock = clauseBy('12');
    await expect(
      runSendGuards({
        ...base,
        queId: 'UpdateClause',
        isSer: false,
        callerId: '12',
        keyValueObject: { body: 'x' },
        variablesObject: { id: '10', body: 'x' },
        fetch: fetchMock as any
      })
    ).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('matches a numeric caller id against the stored string', async () => {
    await expect(
      runSendGuards({
        ...base,
        queId: 'UpdateClause',
        isSer: false,
        callerId: 12 as any,
        keyValueObject: { body: 'x' },
        variablesObject: { id: '10' },
        fetch: clauseBy('12') as any
      })
    ).resolves.toBeUndefined();
  });

  it("blocks a registered user editing someone else's clause", async () => {
    const r = await statusOf(() =>
      runSendGuards({
        ...base,
        queId: 'UpdateClause',
        isSer: false,
        callerId: '12',
        keyValueObject: { body: 'x' },
        variablesObject: { id: '10' },
        fetch: clauseBy('99') as any
      })
    );
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(403);
  });

  it('blocks editing a clause that has no recorded author', async () => {
    const r = await statusOf(() =>
      runSendGuards({
        ...base,
        queId: 'UpdateClause',
        isSer: false,
        callerId: '12',
        keyValueObject: { stanceValue: 1 },
        variablesObject: { id: '10' },
        fetch: clauseBy(null) as any
      })
    );
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(403);
  });

  it('401s a JWT-path edit with no verified caller', async () => {
    const r = await statusOf(() =>
      runSendGuards({
        ...base,
        queId: 'UpdateClause',
        isSer: false,
        keyValueObject: { body: 'x' },
        variablesObject: { id: '10' }
      })
    );
    expect(r.threw).toBe(true);
    expect((r as any).status).toBe(401);
  });
});

/**
 * A Strapi double for the bridge guards: answers each lookup by the field the
 * query asks for. `rows` maps a field (pmash, openMission, negotiation, …) to
 * its `data`; anything unlisted comes back as a missing row.
 */
function strapiRows(rows: Record<string, any>) {
  return vi.fn().mockImplementation(async (_ep: string, opts: any) => {
    const { query } = JSON.parse(opts.body);
    const field = Object.keys(rows).find((f) => new RegExp(`\\{ ${f}\\(id`).test(query));
    return { json: async () => ({ data: { [field ?? 'none']: { data: field ? rows[field] : null } } }) };
  });
}

const memberOf = (...ids: string[]) => ({
  id: '42',
  attributes: { project: { data: { id: '5', attributes: { user_1s: { data: ids.map((id) => ({ id })) } } } } }
});

for (const queId of ['GetNegotiationBySource', 'GetNegotiationResolutionBySource']) {
  describe(`runSendGuards — ${queId}`, () => {
    const q = { ...base, queId };

    it('lets a member of the source rikma find the discussion', async () => {
      const fetchMock = strapiRows({ pmash: memberOf('7') });
      await expect(
        runSendGuards({
          ...q,
          callerId: '7',
          variablesObject: { sourceType: 'pmash', sourceId: '42' },
          fetch: fetchMock as any
        })
      ).resolves.toBeUndefined();
    });

    it('accepts the open listing a card may also negotiate (openMission)', async () => {
      const fetchMock = strapiRows({ openMission: memberOf('7') });
      await expect(
        runSendGuards({
          ...q,
          callerId: '7',
          variablesObject: { sourceType: 'mission', sourceId: '42' },
          fetch: fetchMock as any
        })
      ).resolves.toBeUndefined();
    });

    it('blocks a logged-in user outside the source rikma', async () => {
      const fetchMock = strapiRows({ tosplit: memberOf('8', '9') });
      const r = await statusOf(() =>
        runSendGuards({
          ...q,
          callerId: '7',
          variablesObject: { sourceType: 'tosplit', sourceId: '42' },
          fetch: fetchMock as any
        })
      );
      expect(r).toMatchObject({ threw: true, status: 403 });
    });

    it('blocks an unknown source type without a lookup', async () => {
      const fetchMock = strapiRows({});
      const r = await statusOf(() =>
        runSendGuards({
          ...q,
          callerId: '7',
          variablesObject: { sourceType: 'project', sourceId: '42' },
          fetch: fetchMock as any
        })
      );
      expect(r).toMatchObject({ threw: true, status: 403 });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('401s without a caller id', async () => {
      const r = await statusOf(() =>
        runSendGuards({ ...q, variablesObject: { sourceType: 'pmash', sourceId: '42' } })
      );
      expect(r).toMatchObject({ threw: true, status: 401 });
    });
  });
}

describe('runSendGuards — 43SetNegotiationResolution', () => {
  const q = { ...base, queId: '43SetNegotiationResolution' };
  const negotiation = { attributes: { sourceType: 'tosplit', sourceId: '42' } };
  const resolution = { v: 1, sourceType: 'tosplit', sourceId: '42', values: {} };

  it('lets a member of the source rikma sign', async () => {
    const fetchMock = strapiRows({ negotiation, tosplit: memberOf('7') });
    await expect(
      runSendGuards({
        ...q,
        callerId: '7',
        variablesObject: { id: '3', resolution, status: 'completed' },
        fetch: fetchMock as any
      })
    ).resolves.toBeUndefined();
  });

  it('blocks a non-member from signing', async () => {
    const fetchMock = strapiRows({ negotiation, tosplit: memberOf('8') });
    const r = await statusOf(() =>
      runSendGuards({
        ...q,
        callerId: '7',
        variablesObject: { id: '3', resolution, status: 'completed' },
        fetch: fetchMock as any
      })
    );
    expect(r).toMatchObject({ threw: true, status: 403 });
  });

  it('rejects a resolution that names another source', async () => {
    const fetchMock = strapiRows({ negotiation, tosplit: memberOf('7') });
    const r = await statusOf(() =>
      runSendGuards({
        ...q,
        callerId: '7',
        variablesObject: { id: '3', resolution: { ...resolution, sourceId: '99' } },
        fetch: fetchMock as any
      })
    );
    expect(r).toMatchObject({ threw: true, status: 400 });
  });

  it('refuses a negotiation that was not bridged', async () => {
    const fetchMock = strapiRows({ negotiation: { attributes: {} } });
    const r = await statusOf(() =>
      runSendGuards({
        ...q,
        callerId: '7',
        variablesObject: { id: '3', resolution },
        fetch: fetchMock as any
      })
    );
    expect(r).toMatchObject({ threw: true, status: 403 });
  });
});

// An Ivory Tower question sent to a rikma for a decision: the source row lives
// in Ivory Tower, so the party rule is membership in the rikma the id names.
describe('runSendGuards — ivoryNode bridge source', () => {
  const NODE = '0f8fad5b-d9cb-469f-a165-70867728950e';
  const sourceId = `57:${NODE}`;
  /** Strapi double: the negotiation's source, then the rikma's members. */
  function ivoryStrapi(members: string[], negotiation: any = { attributes: { sourceType: 'ivoryNode', sourceId } }) {
    return vi.fn().mockImplementation(async (_ep: string, opts: any) => {
      const { query, variables } = JSON.parse(opts.body);
      if (/negotiation\(id/.test(query)) return { json: async () => ({ data: { negotiation: { data: negotiation } } }) };
      if (/project\(id/.test(query)) {
        expect(variables).toEqual({ id: '57' });
        return { json: async () => ({ data: { project: { data: { attributes: { user_1s: { data: members.map((id) => ({ id })) } } } } } }) };
      }
      throw new Error('unexpected lookup: ' + query);
    });
  }

  for (const queId of ['GetNegotiationBySource', 'GetNegotiationResolutionBySource']) {
    it(`${queId}: a member of the deciding rikma may look it up`, async () => {
      const fetchMock = ivoryStrapi(['7']);
      await expect(
        runSendGuards({ ...base, queId, callerId: '7', variablesObject: { sourceType: 'ivoryNode', sourceId }, fetch: fetchMock as any })
      ).resolves.toBeUndefined();
    });

    it(`${queId}: anyone else is refused`, async () => {
      const r = await statusOf(() =>
        runSendGuards({ ...base, queId, callerId: '7', variablesObject: { sourceType: 'ivoryNode', sourceId }, fetch: ivoryStrapi(['8']) as any })
      );
      expect(r).toMatchObject({ threw: true, status: 403 });
    });
  }

  it('a malformed id is refused before any lookup', async () => {
    for (const bad of ['57', `x:${NODE}`, '57:not-a-uuid', `57:${NODE}:extra`, '']) {
      const fetchMock = ivoryStrapi(['7']);
      const r = await statusOf(() =>
        runSendGuards({ ...base, queId: 'GetNegotiationBySource', callerId: '7', variablesObject: { sourceType: 'ivoryNode', sourceId: bad }, fetch: fetchMock as any })
      );
      expect(r).toMatchObject({ threw: true, status: 403 });
      expect(fetchMock).not.toHaveBeenCalled();
    }
  });

  it('only a member signs the decision, and it must name the same question', async () => {
    const resolution = { v: 2, sourceType: 'ivoryNode', sourceId, positionId: '3' };
    await expect(
      runSendGuards({ ...base, queId: '43SetNegotiationResolution', callerId: '7', variablesObject: { id: '9', resolution }, fetch: ivoryStrapi(['7']) as any })
    ).resolves.toBeUndefined();
    const outsider = await statusOf(() =>
      runSendGuards({ ...base, queId: '43SetNegotiationResolution', callerId: '7', variablesObject: { id: '9', resolution }, fetch: ivoryStrapi(['8']) as any })
    );
    expect(outsider).toMatchObject({ threw: true, status: 403 });
    const other = await statusOf(() =>
      runSendGuards({
        ...base, queId: '43SetNegotiationResolution', callerId: '7',
        variablesObject: { id: '9', resolution: { ...resolution, sourceId: `58:${NODE}` } },
        fetch: ivoryStrapi(['7']) as any
      })
    );
    expect(other).toMatchObject({ threw: true, status: 400 });
  });

  it("the discussion's issues and clauses follow the same membership", async () => {
    await expect(
      runSendGuards({ ...base, queId: 'ListClauses', callerId: '7', variablesObject: { negotiationId: '9' }, fetch: ivoryStrapi(['7']) as any })
    ).resolves.toBeUndefined();
    const r = await statusOf(() =>
      runSendGuards({ ...base, queId: 'CreateIssue', callerId: '7', variablesObject: { negotiationId: '9' }, fetch: ivoryStrapi(['8']) as any })
    );
    expect(r).toMatchObject({ threw: true, status: 403 });
  });
});

for (const queId of ['ListIssues', 'ListClauses', 'CreateIssue', 'CreateClause']) {
  describe(`runSendGuards — ${queId}`, () => {
    const q = { ...base, queId };
    const bridged = { attributes: { sourceType: 'pmash', sourceId: '42' } };

    it('lets a member of the source rikma use a bridged discussion', async () => {
      const fetchMock = strapiRows({ negotiation: bridged, pmash: memberOf('7') });
      await expect(
        runSendGuards({ ...q, callerId: '7', variablesObject: { negotiationId: '5' }, fetch: fetchMock as any })
      ).resolves.toBeUndefined();
    });

    it('blocks a logged-in user outside the source rikma', async () => {
      const fetchMock = strapiRows({ negotiation: bridged, pmash: memberOf('8') });
      const r = await statusOf(() =>
        runSendGuards({ ...q, callerId: '7', variablesObject: { negotiationId: '5' }, fetch: fetchMock as any })
      );
      expect(r).toMatchObject({ threw: true, status: 403 });
    });

    it('leaves a discussion that was not bridged alone', async () => {
      const fetchMock = strapiRows({ negotiation: { attributes: {} } });
      await expect(
        runSendGuards({ ...q, callerId: '7', variablesObject: { negotiationId: '5' }, fetch: fetchMock as any })
      ).resolves.toBeUndefined();
    });

    it('400s without a negotiationId', async () => {
      const r = await statusOf(() => runSendGuards({ ...q, callerId: '7', variablesObject: {} }));
      expect(r).toMatchObject({ threw: true, status: 400 });
    });
  });
}

/** A Strapi double for the membership lookup: the rikma's members are `ids`. */
function projectMembers(...ids: string[]) {
  return vi.fn().mockResolvedValue({
    json: async () => ({
      data: { project: { data: { attributes: { user_1s: { data: ids.map((id) => ({ id })) } } } } }
    })
  });
}

// Partnership-internal reads: members of the named rikma only, on the
// variable each qid actually takes. The books (getProjectFinancials) were
// readable by any logged-in user before this guard.
for (const [queId, variable] of [
  ['310projectResourceOccupancy', 'pid'],
  ['325projectSpaceDocs', 'pid'],
  ['ivoryWorkStatus', 'pid'],
  ['getProjectFinancials', 'pid'],
  ['getMemberValueTotal', 'pid'],
  ['getProjectMissions', 'pid'],
  ['processLifecycleData', 'pid'],
  ['chainDetailProjectData', 'pid'],
  ['306moachChainsExtra', 'id'],
  ['102projectProcessesQuery', 'projectId'],
  ['getProjectBaseInfo', 'pid'],
  ['getProjectBaseInfoWithAuth', 'pid']
] as const) {
  describe(`runSendGuards — ${queId} (members only)`, () => {
    const q = { ...base, queId, bearer1: 'Bearer user-jwt' };

    it('lets a member read, looking membership up with the caller’s own token', async () => {
      const fetchMock = projectMembers('3', '7');
      await expect(
        runSendGuards({ ...q, callerId: '7', variablesObject: { [variable]: '57' }, fetch: fetchMock as any })
      ).resolves.toBeUndefined();
      const [, opts] = fetchMock.mock.calls[0];
      expect(JSON.parse(opts.body).variables).toEqual({ id: '57' });
      expect(opts.headers.Authorization).toBe('Bearer user-jwt');
    });

    it('matches a numeric caller id against the stored string', async () => {
      const fetchMock = projectMembers('7');
      await expect(
        runSendGuards({ ...q, callerId: 7 as any, variablesObject: { [variable]: 57 }, fetch: fetchMock as any })
      ).resolves.toBeUndefined();
    });

    it('403s a logged-in user who is not a member', async () => {
      const fetchMock = projectMembers('3', '8');
      const r = await statusOf(() =>
        runSendGuards({ ...q, callerId: '7', variablesObject: { [variable]: '57' }, fetch: fetchMock as any })
      );
      expect(r).toMatchObject({ threw: true, status: 403 });
    });

    it('403s when the rikma cannot be read at all', async () => {
      const fetchMock = vi.fn().mockResolvedValue({ json: async () => ({ data: { project: { data: null } } }) });
      const r = await statusOf(() =>
        runSendGuards({ ...q, callerId: '7', variablesObject: { [variable]: '57' }, fetch: fetchMock as any })
      );
      expect(r).toMatchObject({ threw: true, status: 403 });
    });

    it('400s without a project id, before any lookup', async () => {
      const fetchMock = projectMembers('7');
      const r = await statusOf(() =>
        runSendGuards({ ...q, callerId: '7', variablesObject: {}, fetch: fetchMock as any })
      );
      expect(r).toMatchObject({ threw: true, status: 400 });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('401s without a caller id', async () => {
      const fetchMock = projectMembers('7');
      const r = await statusOf(() =>
        runSendGuards({ ...q, variablesObject: { [variable]: '57' }, fetch: fetchMock as any })
      );
      expect(r).toMatchObject({ threw: true, status: 401 });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('leaves the service path alone', async () => {
      const fetchMock = projectMembers();
      await expect(
        runSendGuards({ ...q, isSer: true, variablesObject: { [variable]: '57' }, fetch: fetchMock as any })
      ).resolves.toBeUndefined();
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });
}

describe('runSendGuards — getProjectValueSummary stays open', () => {
  // Aggregates only, and the lev suggestion cards show the equity preview to the
  // non-member the mission is suggested to.
  it('does not look membership up', async () => {
    const fetchMock = projectMembers();
    await expect(
      runSendGuards({ ...base, queId: 'getProjectValueSummary', callerId: '7', variablesObject: { pid: '57' }, fetch: fetchMock as any })
    ).resolves.toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('runSendGuards — unguarded qids', () => {
  it('is a no-op for a qid with no registered guard', async () => {
    await expect(
      runSendGuards({ ...base, queId: '12mission', isSer: true })
    ).resolves.toBeUndefined();
  });
});

describe('filterSendResponse — 39GetNegotiation', () => {
  const read = (attributes: Record<string, any>) => ({
    data: { negotiation: { data: { id: '9', attributes } } }
  });
  const hidden = { negotiation: { data: null } };
  const f = { queId: '39GetNegotiation', bearer1: base.bearer1, ep: base.ep };

  it('nulls a private negotiation on the service path', async () => {
    const out = await filterSendResponse({ ...f, isSer: true, newd: read({ visibility: 'private' }) });
    expect(out).toEqual(hidden);
  });

  it('leaves a public negotiation untouched', async () => {
    const out = await filterSendResponse({ ...f, isSer: true, newd: read({ visibility: 'public' }) });
    expect(out).toBeUndefined();
  });

  it('nulls a private negotiation for a logged-in user who is not in it', async () => {
    const newd = read({ visibility: 'private', positions: { data: [{ attributes: { authorExternalId: '8' } }] } });
    const out = await filterSendResponse({ ...f, isSer: false, callerId: '7', newd });
    expect(out).toEqual(hidden);
  });

  it('lets the author of a position read it', async () => {
    const newd = read({ visibility: 'private', positions: { data: [{ attributes: { authorExternalId: '7' } }] } });
    expect(await filterSendResponse({ ...f, isSer: false, callerId: '7', newd })).toBeUndefined();
  });

  it('lets the creator and a listed participant read it', async () => {
    const creator = read({ visibility: 'private', creator: { data: { id: '7' } } });
    const participant = read({ visibility: 'private', participants: { data: [{ id: '7' }] } });
    expect(await filterSendResponse({ ...f, isSer: false, callerId: '7', newd: creator })).toBeUndefined();
    expect(await filterSendResponse({ ...f, isSer: false, callerId: '7', newd: participant })).toBeUndefined();
  });

  it('does not count a vote as taking part', async () => {
    const newd = read({ visibility: 'private', positions: { data: [{ attributes: { authorExternalId: '8', voters: ['dana'] } }] } });
    expect(await filterSendResponse({ ...f, isSer: false, callerId: '7', newd })).toEqual(hidden);
  });

  it('lets a party to a bridged discussion’s source read it before taking part', async () => {
    const newd = read({ visibility: 'private', sourceType: 'pmash', sourceId: '42' });
    const member = strapiRows({ pmash: memberOf('7') });
    const outsider = strapiRows({ pmash: memberOf('8') });
    expect(await filterSendResponse({ ...f, isSer: false, callerId: '7', newd, fetch: member as any })).toBeUndefined();
    expect(await filterSendResponse({ ...f, isSer: false, callerId: '7', newd, fetch: outsider as any })).toEqual(hidden);
  });

  it('is a no-op for an unfiltered qid', async () => {
    const out = await filterSendResponse({ ...f, queId: '12mission', isSer: true, newd: { data: {} } });
    expect(out).toBeUndefined();
  });
});

describe('runSendGuards — 41CreatePosition in a private discussion', () => {
  const q = { ...base, queId: '41CreatePosition', callerId: '7' };
  const priv = (extra: Record<string, any> = {}) => ({ attributes: { visibility: 'private', shareToken: 'tok', ...extra } });

  it('lets a first position in with the invite token, and never writes the token', async () => {
    const fetchMock = strapiRows({ negotiation: priv() });
    const variablesObject: Record<string, any> = { negotiationId: '9', inviteToken: 'tok' };
    await expect(runSendGuards({ ...q, variablesObject, fetch: fetchMock as any })).resolves.toBeUndefined();
    expect(variablesObject.inviteToken).toBeUndefined();
  });

  it('refuses a first position without the token', async () => {
    const fetchMock = strapiRows({ negotiation: priv() });
    const r = await statusOf(() => runSendGuards({ ...q, variablesObject: { negotiationId: '9' }, fetch: fetchMock as any }));
    expect(r).toMatchObject({ threw: true, status: 403 });
  });

  it('refuses a wrong token', async () => {
    const fetchMock = strapiRows({ negotiation: priv() });
    const r = await statusOf(() =>
      runSendGuards({ ...q, variablesObject: { negotiationId: '9', inviteToken: 'guess' }, fetch: fetchMock as any })
    );
    expect(r).toMatchObject({ threw: true, status: 403 });
  });

  it('lets someone already in the discussion post again without the token', async () => {
    const fetchMock = strapiRows({ negotiation: priv({ positions: { data: [{ attributes: { authorExternalId: '7' } }] } }) });
    await expect(
      runSendGuards({ ...q, variablesObject: { negotiationId: '9' }, fetch: fetchMock as any })
    ).resolves.toBeUndefined();
  });

  it('leaves public discussions and the service path alone', async () => {
    const open = strapiRows({ negotiation: { attributes: { visibility: 'public' } } });
    await expect(runSendGuards({ ...q, variablesObject: { negotiationId: '9' }, fetch: open as any })).resolves.toBeUndefined();
    const variablesObject: Record<string, any> = { negotiationId: '9', inviteToken: 'x' };
    await expect(runSendGuards({ ...q, isSer: true, variablesObject })).resolves.toBeUndefined();
    expect(variablesObject.inviteToken).toBeUndefined();
  });
});

for (const queId of ['213updateSheirut', '87createSheirut']) {
  describe(`runSendGuards — ${queId} pricing track`, () => {
    const q = { ...base, queId, callerId: '7' };

    it('refuses a pricing track from the client — it decides who signs', async () => {
      const r = await statusOf(() => runSendGuards({ ...q, variablesObject: { id: '1', data: { pricingTrack: 'fixed' } } }));
      expect(r).toMatchObject({ threw: true, status: 403 });
    });

    it('lets every other deal field through', async () => {
      await expect(runSendGuards({ ...q, variablesObject: { id: '1', data: { iTransferMoney: true } } })).resolves.toBeUndefined();
    });

    it('leaves the service path alone (materializeWish writes it)', async () => {
      await expect(
        runSendGuards({ ...q, isSer: true, variablesObject: { id: '1', data: { pricingTrack: 'fixed' } } })
      ).resolves.toBeUndefined();
    });
  });
}
