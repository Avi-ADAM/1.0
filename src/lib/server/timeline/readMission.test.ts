import { describe, expect, it } from 'vitest';
import { getForumThreadConfig, getSubjectTimelineConfig } from '$lib/server/actions/configs/forum';
import { authorizeForumParticipant, normalizeForum } from '$lib/server/actions/forumAccess';
import { parseCursor, readEarlierMessages, readMissionTimeline } from './readMission';

const e = (id: string, attributes: Record<string, any> = {}) => ({ id, attributes });
const one = (id: string, attributes?: Record<string, any>) => ({ data: e(id, attributes) });
const many = (...data: any[]) => ({ data });
const at = (n: number) => new Date(Date.UTC(2026, 2, 1, 0, n)).toISOString();

const PROJECT = '7';
const members = many(e('1', { username: 'dana' }), e('2', { username: 'omer' }));

/** A mission with one conversation of its own, and whatever else hangs on it. */
function mission(over: Record<string, any> = {}) {
  return e('40', {
    name: 'Garden',
    createdAt: at(0),
    project: one(PROJECT),
    users_permissions_user: one('2', { username: 'omer' }),
    forums: many(e('100')),
    ...over
  });
}

/**
 * A Strapi double that really filters and pages, so a test of paging tests it.
 * `forums` holds each conversation's access relations, `messages` is [id, forumId, when].
 */
function strapi(anchor: any, forums: Record<string, any>, messages: [string, string, string][] = []) {
  const calls: [string, any][] = [];
  const exec = async (qid: string, v: any) => {
    calls.push([qid, v]);
    if (qid === 'timelineMissionByProgress') {
      return { data: { project: one(v.pid, { user_1s: members }), mesimabetahalich: { data: anchor } } };
    }
    if (qid !== 'timelineForumMessages') throw new Error(`unexpected ${qid}`);
    const or = v.filters.and[2].or;
    const before = or ? { at: or[0].when.lt, id: or[1].and[1].id.lt } : null;
    const page = messages
      .filter(([, f]) => v.filters.and[0].forum.id.in.includes(f))
      .filter(([id, , w]) => !before || w < before.at || (w === before.at && Number(id) < Number(before.id)))
      .sort((a, b) => b[2].localeCompare(a[2]) || Number(b[0]) - Number(a[0]))
      .slice(0, v.limit);
    return {
      data: {
        project: one(v.pid, { user_1s: members }),
        forums: many(...v.fids.filter((id: string) => forums[id]).map((id: string) => e(id, forums[id]))),
        messages: many(
          ...page.map(([id, f, when]) => e(id, { content: `m${id}`, when, forum: one(f), users_permissions_user: one('1') }))
        )
      }
    };
  };
  return { exec, calls };
}
const ours = { project: one(PROJECT) };
const reader = { projectId: PROJECT, readerId: '1', id: 'bm-40' };

describe('whose mission it is', () => {
  it('refuses a mission of another rikma, before reading a single message', async () => {
    const s = strapi(mission({ project: one('8') }), { '100': ours });
    await expect(readMissionTimeline(s.exec, reader)).rejects.toThrow(/not found in this rikma/);
    expect(s.calls.map(([q]) => q)).toEqual(['timelineMissionByProgress']);
  });

  it('refuses a reader who is not a member, and a name it does not know', async () => {
    const s = strapi(mission(), { '100': ours });
    await expect(readMissionTimeline(s.exec, { ...reader, readerId: '9' })).rejects.toThrow(/not found/);
    await expect(readMissionTimeline(s.exec, { ...reader, id: 'sale-40' })).rejects.toThrow(/Unknown subject/);
  });

  it('leaves out a stage that belongs to another rikma', async () => {
    const open = e('20', { createdAt: at(0), project: one('8'), asks: many(e('30', { createdAt: at(1), forums: many(e('101')) })) });
    const s = strapi(mission({ open_missions: many(open) }), { '100': ours, '101': ours });
    const out = await readMissionTimeline(s.exec, reader);
    expect(out.cards.map((c) => c.type)).toEqual(['started']);
    expect(Object.keys(out.forums)).toEqual(['100']);
  });

  it('the action itself asks for membership', () => {
    expect(getSubjectTimelineConfig.authRules.map((r) => r.type)).toEqual(['jwt', 'projectMember']);
  });
});

/**
 * One conversation of every kind, hung on the mission next to its own. `1` is a
 * member of the rikma and a party to none of them.
 */
describe('a conversation is merged only for those who may open it', () => {
  const party = many(e('5'));
  const kinds: Record<string, { attrs: any; visible: boolean }> = {
    project: { attrs: ours, visible: true },
    mission: { attrs: { mesimabetahaliches: many(e('40', { project: one(PROJECT) })) }, visible: true },
    process: { attrs: { ...ours, subject: 'PROCESS::1::x' }, visible: true },
    lead: { attrs: { ...ours, subject: 'LEAD::1::x' }, visible: true },
    ask: { attrs: { asks: many(e('30', { project: one(PROJECT), users_permissions_user: one('9') })) }, visible: true },
    sheirut: { attrs: { sheiruts: many(e('1', { project: one(PROJECT), users_permissions_users: party })) }, visible: true },
    haluka: { attrs: { ...ours, haluka: one('1', { usersend: one('2'), userrecive: one('5') }) }, visible: false },
    meeting: { attrs: { ...ours, pgisha: one('1', { pgishausers: many(e('1', { users_permissions_user: one('5') })) }) }, visible: false },
    wish: { attrs: { ...ours, ratson: one('1', { users_permissions_users: party }) }, visible: false },
    wishoffer: {
      attrs: { ...ours, ratson_proposal: one('1', { proposer_users: party, ratson: one('1', { users_permissions_users: many(e('6')) }) }) },
      visible: false
    },
    saleClaim: {
      attrs: {
        ...ours,
        decisions: many(e('1', { kind: 'saleClaim', sale: one('1', { reporter: one('2'), users_permissions_user: one('5') }) }))
      },
      visible: false
    },
    'another rikma': { attrs: { project: one('8') }, visible: false }
  };

  for (const [kind, { attrs, visible }] of Object.entries(kinds)) {
    it(`${kind}: ${visible ? 'shown' : 'hidden'}`, async () => {
      const s = strapi(mission({ forums: many(e('100'), e('200')) }), { '100': ours, '200': attrs }, [
        ['1', '100', at(1)],
        ['2', '200', at(2)]
      ]);
      const out = await readMissionTimeline(s.exec, reader);
      expect(out.messages.map((m) => m.data.forumId)).toEqual(visible ? ['100', '200'] : ['100']);
      expect(Object.keys(out.forums)).toEqual(visible ? ['100', '200'] : ['100']);

      // Asking for it by name gains nothing.
      const earlier = await readEarlierMessages(s.exec, { ...reader, forumIds: ['200'], before: `${at(9)}|99` });
      expect(earlier.messages).toHaveLength(visible ? 1 : 0);
    });
  }
});

describe('paging', () => {
  it('reads the first page in two reads and every earlier one in one', async () => {
    const messages = Array.from({ length: 95 }, (_, i): [string, string, string] => [
      String(i + 1),
      i % 2 ? '100' : '101',
      at(Math.floor(i / 7)) // seven to a moment: page edges fall inside a tie
    ]);
    const s = strapi(mission({ forums: many(e('100'), e('101')) }), { '100': ours, '101': ours }, messages);
    const first = await readMissionTimeline(s.exec, reader);
    expect(s.calls).toHaveLength(2);

    const seen = first.messages.map((m) => m.key);
    let before = first.nextBefore;
    while (before) {
      const n = s.calls.length;
      const page = await readEarlierMessages(s.exec, { ...reader, forumIds: Object.keys(first.forums), before });
      expect(s.calls).toHaveLength(n + 1);
      seen.unshift(...page.messages.map((m) => m.key));
      before = page.nextBefore;
    }
    expect(seen).toEqual(messages.map(([id]) => `message:${id}`));
  });

  it('a closed conversation does not shorten the page or hide what is older', async () => {
    const messages = Array.from({ length: 100 }, (_, i): [string, string, string] => [String(i + 1), i < 50 ? '100' : '200', at(i)]);
    const s = strapi(mission({ forums: many(e('100'), e('200')) }), { '100': ours, '200': { project: one('8') } }, messages);
    const out = await readMissionTimeline(s.exec, reader);
    expect(out.messages).toHaveLength(40);
    expect(out.nextBefore).not.toBeNull();
  });

  it('a mission nobody talked about needs no message read', async () => {
    const s = strapi(mission({ forums: many() }), {});
    expect(await readMissionTimeline(s.exec, reader)).toMatchObject({ messages: [], nextBefore: null });
    expect(s.calls).toHaveLength(1);
  });

  it('accepts only a cursor it wrote', async () => {
    expect(parseCursor(`${at(1)}|5`)).toEqual({ at: at(1), id: '5' });
    for (const bad of ['', '5', 'x|5', `${at(1)}|`, `${at(1)}|0`, null]) expect(parseCursor(bad)).toBeNull();
    const s = strapi(mission(), { '100': ours });
    await expect(readEarlierMessages(s.exec, { ...reader, forumIds: ['100'], before: 'x' })).rejects.toThrow(/cursor/);
  });
});

describe('getForumThread with preferTimeline', () => {
  const project = one(PROJECT, { projectName: 'p', user_1s: members });
  const thread = (over: Record<string, any> = {}) => e('100', { project, messages: many(), ...over });
  const run = async (forum: any, userId: string, params: Record<string, any> = {}) => {
    const calls: string[] = [];
    const client = {
      execute: async (qid: string) => {
        calls.push(qid);
        return { data: { forum: { data: forum } } };
      }
    };
    const context: any = { userId, jwt: 'j', fetch };
    await authorizeForumParticipant(client, userId, '100', context);
    const op = getForumThreadConfig.graphqlOperation as any;
    const res = await op({ forumId: '100', preferTimeline: true, ...params }, context, { strapi: client });
    return { calls, forum: res.forum };
  };
  const about = { mesimabetahaliches: many(e('40', { project })) };

  it('answers a mission’s thread from the read that authorized it', async () => {
    const { calls, forum } = await run(thread(about), '1');
    expect(forum.timeline).toEqual({ kind: 'mission', id: 'bm-40' });
    expect(calls).toEqual(['105getForumSummaryById']);
  });

  it('reads any other thread whole, as before, and so for a caller that did not ask', async () => {
    const both = ['105getForumSummaryById', '103getForumThreadById'];
    expect((await run(thread(), '1')).calls).toEqual(both);
    expect((await run(thread(about), '1', { preferTimeline: false })).calls).toEqual(both);
  });

  it('a candidate from outside the rikma keeps the plain conversation', async () => {
    const ask = e('30', { project, users_permissions_user: one('9'), open_mission: one('20') });
    const { calls, forum } = await run(thread({ asks: many(ask) }), '9');
    expect(forum.timeline).toBeNull();
    expect(calls).toHaveLength(2);
    expect(normalizeForum(thread({ asks: many(ask) }), '1')?.timeline).toEqual({ kind: 'mission', id: 'om-20' });
  });
});
