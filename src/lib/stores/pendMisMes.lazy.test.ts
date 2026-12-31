/**
 * Conversations are read when the chat panel shows them, not with every page
 * (PLAN_ONE_HOME stage 1). What must survive that: an opened conversation has its
 * messages, and a message sent this moment is not wiped by a read.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';

const sendToSer = vi.hoisted(() => vi.fn());
const bus = vi.hoisted(() => ({ handler: null as any }));
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer }));
vi.mock('$lib/realtime/bus.svelte', () => ({
  realtimeBus: { subscribe: (_p: string[], h: any) => ((bus.handler = h), () => {}) }
}));

const message = (id: string, content: string) => ({ id, attributes: { content, when: '2026-12-30T10:00:00Z', users_permissions_user: { data: { id: '7', attributes: { username: 'dana' } } } } });
const byId = (id: string) => ({ data: { forums: { data: [{ id, attributes: { messages: { data: [message('m' + id, 'hello ' + id)] } } }] } } });
const everything = { data: { usersPermissionsUser: { data: { attributes: { username: 'dana', projects_1s: { data: [] } } } } } };
const asked = () => sendToSer.mock.calls.map((c) => [c[1], c[0].fids ?? null]);

let store: typeof import('./pendMisMes.js');
beforeEach(async () => {
  vi.resetModules();
  sendToSer.mockReset();
  sendToSer.mockImplementation(async (arg: any, qid: string) => (qid === '292initialForumAll' ? everything : byId(arg.fids[0])));
  for (const m of ['log', 'error', 'warn'] as const) vi.spyOn(console, m).mockImplementation(() => {});
  store = await import('./pendMisMes.js');
});

describe('the chat panel reads what it shows', () => {
  it('reads the messages of a conversation whose title the opener already wrote', async () => {
    store.forum.set({ 5: { loading: false, messages: [], md: { transferDetails: 'to Avi 100' } } });
    await store.loadForum(5, '7');
    const f: any = get(store.forum);
    expect(f[5].messages.map((m: any) => m.message)).toEqual(['hello 5']);
    expect(f[5].md.transferDetails).toBe('to Avi 100');
    await store.loadForum(5, '7');
    expect(asked()).toEqual([['293initialForumByIds', ['5']]]);
  });

  it('does not read over a conversation just opened with its first message', async () => {
    store.markForumRead(9);
    await store.loadForum(9, '7');
    await store.loadForum(-1, '7');
    expect(sendToSer).not.toHaveBeenCalled();
  });

  it('reads the list once, and again after a failure', async () => {
    sendToSer.mockRejectedValueOnce(new Error('down'));
    await store.loadForumList('7');
    expect([get(store.isChatListFailed), get(store.isChatLoading)]).toEqual([true, false]);
    await Promise.all([store.loadForumList('7'), store.loadForumList('7')]);
    await store.loadForumList('7');
    expect(get(store.isChatListFailed)).toBe(false);
    expect(sendToSer).toHaveBeenCalledTimes(2);
  });

  it('a live message reads only a conversation somebody looked at', async () => {
    store.listenForForumChanges('7');
    const landed = (id: string) => bus.handler({ resync: false, scopes: [], changes: [{ scopes: [`forum:${id}`] }] });
    await landed('5');
    expect(sendToSer).not.toHaveBeenCalled();
    await store.loadForum(5, '7');
    await landed('5');
    expect(asked().length).toBe(2);
    await bus.handler({ resync: true, scopes: [], changes: [] });
    expect(asked().at(-1)).toEqual(['293initialForumByIds', ['5']]);
  });

  it('keeps nothing of the member who was signed in before', async () => {
    await store.loadForum(5, '7');
    await store.loadForumList('8');
    expect(get(store.forum)).toEqual({});
  });
});
