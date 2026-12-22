import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/** The kitchen's rules on the client: what a click opens, and what leaving closes. */

const sock = vi.hoisted(() => {
  const handlers = new Map<string, Set<(d: any) => void>>();
  return {
    handlers,
    ready: new Set<() => void>(),
    sent: [] as Array<[string, any]>,
    requests: [] as Array<[string, any]>,
    answer: null as any,
    emit(event: string, data?: unknown) {
      handlers.get(event)?.forEach((h) => h(data));
    }
  };
});
vi.mock('$app/environment', () => ({ browser: true }));
vi.mock('$lib/stores/socketClient', () => ({
  socketClient: {
    socketId: () => 'me',
    onReady: (l: () => void) => (sock.ready.add(l), l(), () => sock.ready.delete(l)),
    on: (event: string, h: (d: any) => void) => {
      if (!sock.handlers.has(event)) sock.handlers.set(event, new Set());
      sock.handlers.get(event)!.add(h);
      return () => sock.handlers.get(event)!.delete(h);
    },
    request: async (event: string, data: unknown) => (sock.requests.push([event, data]), sock.answer),
    send: (event: string, data: unknown) => sock.sent.push([event, data])
  }
}));

const peers = vi.hoisted(() => ({ made: [] as any[] }));
vi.mock('./voicePeer.js', () => ({
  VoicePeer: class {
    tracks: any[] = [];
    received: any[] = [];
    closed = false;
    constructor(public opts: any) {
      peers.made.push(this);
    }
    receive(s: any) {
      this.received.push(s);
    }
    setTrack(t: any) {
      this.tracks.push(t);
    }
    level() {
      return 0;
    }
    close() {
      this.closed = true;
    }
  }
}));

const { RikmaVoice, micErrorOf } = await import('./voice.svelte');

const track = () => ({ stop: vi.fn(), onended: null as null | (() => void) });
let mic: ReturnType<typeof track>;
const getUserMedia = vi.fn();
let ticket: { status: number; body: any };
const fetchMock = vi.fn(async () => ({ status: ticket.status, ok: ticket.status < 300, json: async () => ticket.body }));

const flush = () => new Promise((r) => setTimeout(r, 0));
const seat = (sid: string, uid: string, open = false) => ({ sid, uid, mic: open });
let stop: () => void;
function voice() {
  const v = new RikmaVoice('82', '7');
  stop = v.start();
  return v;
}

beforeEach(() => {
  sock.handlers.clear();
  sock.ready.clear();
  sock.sent.length = sock.requests.length = peers.made.length = 0;
  sock.answer = { ok: true, seats: [seat('s9', '9', true), seat('me', '7')] };
  mic = track();
  getUserMedia.mockReset().mockImplementation(async () => ({ getTracks: () => [mic], getAudioTracks: () => [mic] }));
  ticket = { status: 200, body: { hidden: false, ticket: 'T', iceServers: [{ urls: 'turn:t' }] } };
  fetchMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
});
afterEach(() => {
  stop?.();
  vi.unstubAllGlobals();
});

describe('before anyone walks in', () => {
  it('opens nothing: no microphone, no ticket, no connection — even while others talk', async () => {
    const v = voice();
    sock.emit('voice:roster', { projectId: '82', seats: [seat('s9', '9', true)] });
    sock.emit('voice:roster', { projectId: '90', seats: [] });
    sock.emit('voice:signal', { projectId: '82', from: 's9', data: { sdp: { type: 'offer' } } });
    await flush();
    expect(v.others.map((s) => s.uid)).toEqual(['9']);
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(peers.made).toEqual([]);
  });

  it('hiding forgets who is there', async () => {
    const v = voice();
    await v.look();
    expect(v.others).toHaveLength(1);
    v.hide();
    expect(v.seats).toEqual([]);
  });
});

describe('walking in', () => {
  it('just to listen never touches the microphone, and calls whoever is there', async () => {
    const v = voice();
    await v.enter(false);
    expect(v.status).toBe('in');
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(sock.requests).toEqual([['voice:join', { ticket: 'T', mic: false }]]);
    expect(peers.made).toHaveLength(1);
    expect(peers.made[0].opts).toMatchObject({ calls: true, track: null, iceServers: [{ urls: 'turn:t' }] });
  });

  it('with a microphone, the others hear from the first moment', async () => {
    const v = voice();
    await v.enter(true);
    expect(v.mic).toBe(true);
    expect(sock.requests[0][1].mic).toBe(true);
    expect(peers.made[0].opts.track).toBe(mic);
  });

  it('a refused microphone leaves the member outside, with the reason', async () => {
    getUserMedia.mockRejectedValue({ name: 'NotAllowedError' });
    const v = voice();
    await v.enter(true);
    expect([v.status, v.error]).toEqual(['out', 'micDenied']);
    expect(sock.requests).toEqual([]);
    expect(micErrorOf({ name: 'NotFoundError' })).toBe('micMissing');
    expect(micErrorOf(new Error('x'))).toBe('micFailed');
  });

  it.each([
    ['a full kitchen', { ok: false, error: 'full' }, 200, 'full'],
    ['no answer', null, 200, 'offline'],
    ['someone who is no longer a member', null, 403, 'notMember']
  ])('%s closes the microphone again', async (_n, answer, status, error) => {
    sock.answer = answer;
    ticket.status = status;
    const v = voice();
    await v.enter(true);
    expect([v.status, v.error, v.mic]).toEqual(['out', error, false]);
    expect(mic.stop).toHaveBeenCalled();
  });

  it('leaving the page while the browser is still asking does not leave a live microphone behind', async () => {
    let grant!: (s: any) => void;
    getUserMedia.mockImplementation(() => new Promise((r) => (grant = r)));
    const v = voice();
    const going = v.enter(true);
    v.leave();
    grant({ getTracks: () => [mic], getAudioTracks: () => [mic] });
    await going;
    expect(mic.stop).toHaveBeenCalled();
    expect([v.status, v.mic]).toEqual(['out', false]);
    expect(sock.requests).toEqual([]);
  });
});

describe('inside', () => {
  async function inside(withMic = true) {
    const v = voice();
    await v.enter(withMic);
    return v;
  }

  it('closing the microphone stops the capture and tells everyone', async () => {
    const v = await inside();
    await v.setMic(false);
    expect(mic.stop).toHaveBeenCalled();
    expect(peers.made[0].tracks).toEqual([null]);
    expect(sock.sent).toContainEqual(['voice:mic', { projectId: '82', mic: false }]);
    expect(v.seats.find((s) => s.sid === 'me')?.mic).toBe(false);
  });

  it('a microphone that was unplugged is shown as closed', async () => {
    const v = await inside();
    mic.onended!();
    expect([v.mic, v.error, v.status]).toEqual([false, 'micLost', 'in']);
  });

  it('answers a newcomer the server seated, and no one else', async () => {
    const v = await inside();
    sock.emit('voice:signal', { projectId: '82', from: 'ghost', data: { sdp: { type: 'offer' } } });
    expect(peers.made).toHaveLength(1);
    sock.emit('voice:roster', { projectId: '82', seats: [...v.seats, seat('s11', '11')] });
    sock.emit('voice:signal', { projectId: '82', from: 's11', data: { sdp: { type: 'offer' } } });
    expect(peers.made[1].opts.calls).toBe(false);
    expect(peers.made[1].received).toHaveLength(1);
  });

  it('lets go of whoever left', async () => {
    const v = await inside();
    sock.emit('voice:roster', { projectId: '82', seats: [seat('me', '7', true)] });
    expect(peers.made[0].closed).toBe(true);
    expect(v.links).toEqual({});
  });

  it('a lost socket sits down again by itself, with a fresh ticket and the same microphone', async () => {
    const v = await inside();
    sock.emit('disconnect');
    expect(v.away).toBe(true);
    sock.ready.forEach((l) => l());
    await flush();
    expect(v.away).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sock.requests.at(-1)).toEqual(['voice:join', { ticket: 'T', mic: true }]);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(peers.made.map((p) => p.closed)).toEqual([true, false]);
  });

  it('moving to another window, leaving and unmounting all close everything', async () => {
    const v = await inside();
    sock.emit('voice:moved', { projectId: '82' });
    expect([v.status, v.error, v.mic]).toEqual(['out', 'moved', false]);
    expect(mic.stop).toHaveBeenCalled();
    expect(peers.made[0].closed).toBe(true);

    await v.enter(false);
    stop();
    expect(sock.sent.at(-1)).toEqual(['voice:leave', { projectId: '82' }]);
    expect(peers.made[1].closed).toBe(true);
    expect(v.seats).toEqual([]);
  });
});
