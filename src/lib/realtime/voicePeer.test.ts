import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { LINK_TIMEOUT_MS, VoicePeer, quietWhenSilent, type LinkState, type VoiceSignal } from './voicePeer';

const SDP = ['v=0', 'm=audio 9 UDP/TLS/RTP/SAVPF 111 0', 'a=rtpmap:111 opus/48000/2', 'a=fmtp:111 minptime=10;useinbandfec=1', 'a=rtpmap:0 PCMU/8000', ''].join('\r\n');

describe('quietWhenSilent', () => {
  it('asks for silence suppression on the Opus line, once, and leaves the rest alone', () => {
    const out = quietWhenSilent(SDP)!;
    expect(out).toBe(SDP.replace('useinbandfec=1', 'useinbandfec=1;usedtx=1'));
    expect(quietWhenSilent(out)).toBe(out);
  });
  it('a description without Opus passes as it is', () => {
    expect(quietWhenSilent('v=0\r\n')).toBe('v=0\r\n');
    expect(quietWhenSilent(undefined)).toBeUndefined();
  });
});

/** A connection that does what it is told and remembers it. */
class FakePc {
  static last: FakePc;
  connectionState = 'new';
  remoteDescription: any = null;
  localDescription: any = null;
  onconnectionstatechange: (() => void) | null = null;
  onicecandidate: ((e: any) => void) | null = null;
  ontrack: any = null;
  log: string[] = [];
  line: any = {
    direction: 'recvonly',
    receiver: { getSynchronizationSources: () => [] },
    sender: {
      replaceTrack: async (t: any) => void this.log.push(`track:${t?.id ?? 'none'}`),
      getParameters: () => ({ encodings: [{}] }),
      setParameters: async () => {}
    }
  };
  constructor() {
    FakePc.last = this;
  }
  addTransceiver() {
    this.line.direction = 'sendrecv';
    return this.line;
  }
  getTransceivers() {
    return [this.line];
  }
  async createOffer(o?: any) {
    this.log.push(o?.iceRestart ? 'offer:restart' : 'offer');
    return { type: 'offer', sdp: SDP };
  }
  async createAnswer() {
    this.log.push('answer');
    return { type: 'answer', sdp: SDP };
  }
  async setLocalDescription(d: any) {
    this.localDescription = d;
  }
  async setRemoteDescription(d: any) {
    this.log.push(`remote:${d.type}`);
    this.remoteDescription = d;
  }
  async addIceCandidate(c: any) {
    this.log.push(`ice:${c.candidate}`);
  }
  become(state: string) {
    this.connectionState = state;
    this.onconnectionstatechange?.();
  }
  close() {
    this.log.push('close');
  }
}

const flush = () => vi.advanceTimersByTimeAsync(0);
function peer(calls: boolean, track: any = null) {
  const sent: VoiceSignal[] = [];
  const states: LinkState[] = [];
  const p = new VoicePeer({ iceServers: [], calls, track, send: (s) => sent.push(s), onState: (s) => states.push(s), onStream: () => {} });
  return { p, pc: FakePc.last, sent, states };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('RTCPeerConnection', FakePc);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('VoicePeer', () => {
  it('the newcomer offers; the one who was there only answers', async () => {
    const a = peer(true, { id: 'mic' });
    await flush();
    expect(a.pc.log).toEqual(['track:mic', 'offer']);
    expect((a.sent[0] as any).sdp.sdp).toContain('usedtx=1');

    const b = peer(false);
    await flush();
    expect(b.sent).toEqual([]);
    b.p.receive(a.sent[0]);
    await flush();
    expect(b.pc.log).toEqual(['remote:offer', 'track:none', 'answer']);
    // Open both ways even without a microphone, so opening one later needs no new offer.
    expect(b.pc.line.direction).toBe('sendrecv');
    expect((b.sent[0] as any).sdp.type).toBe('answer');
  });

  it('holds a candidate that overtook its description', async () => {
    const { p, pc } = peer(false);
    p.receive({ candidate: { candidate: 'early' } });
    p.receive({ sdp: { type: 'offer', sdp: SDP } });
    await flush();
    expect(pc.log.slice(0, 2)).toEqual(['remote:offer', 'ice:early']);
  });

  it('opening and closing the microphone only swaps the track', async () => {
    const { p, pc, sent } = peer(true);
    await flush();
    p.setTrack({ id: 'mic' } as any);
    await flush();
    p.setTrack(null);
    await flush();
    expect(pc.log).toEqual(['track:none', 'offer', 'track:mic', 'track:none']);
    expect(sent).toHaveLength(1);
  });

  it('tries again when there is no connection, then says so — and recovers if it comes after all', async () => {
    const { pc, states } = peer(true);
    await flush();
    await vi.advanceTimersByTimeAsync(LINK_TIMEOUT_MS * 3);
    expect(pc.log.filter((l) => l === 'offer:restart')).toHaveLength(2);
    expect(states).toEqual(['failed']);
    pc.become('connected');
    expect(states).toEqual(['failed', 'connected']);
  });

  it('the answering side asks the other one to call again', async () => {
    const b = peer(false);
    b.pc.become('connected');
    b.pc.become('failed');
    expect(b.sent).toEqual([{ again: true }]);
    const a = peer(true);
    await flush();
    a.p.receive({ again: true });
    await flush();
    expect(a.pc.log.at(-1)).toBe('offer:restart');
  });

  it('once closed, nothing it was in the middle of goes on', async () => {
    const { p, pc, sent } = peer(true);
    p.close();
    await vi.advanceTimersByTimeAsync(LINK_TIMEOUT_MS * 4);
    expect(pc.log).toEqual(['close']);
    expect(sent).toEqual([]);
  });

  it('loudness counts only when something new was heard', () => {
    const { p, pc } = peer(true);
    pc.line.receiver.getSynchronizationSources = () => [{ timestamp: 1, audioLevel: 0.4 }];
    expect(p.level()).toBe(0.4);
    expect(p.level()).toBe(0);
  });
});
