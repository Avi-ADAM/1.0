/**
 * One member's voice over one WebRTC connection — the pair half of the rikma's
 * kitchen (docs/inprogress/PLAN_RIKMA_VOICE.md §3). Who sits there is the
 * other half, `voice.svelte.ts`; signaling is injected, so nothing here knows
 * about socket.io.
 *
 * Only the member who came later ever makes an offer. The server seats people
 * one at a time, so for any two there is exactly one newcomer and two offers
 * can never cross.
 *
 * The one audio line is opened both ways from the start, with or without a
 * microphone. Opening and closing a microphone later only swaps the track on
 * it, which needs no new negotiation and is instant for the others.
 */

export type LinkState = 'connecting' | 'connected' | 'failed';

/** What two browsers say to each other through the server. */
export type VoiceSignal =
  | { sdp: { type: RTCSdpType; sdp?: string } }
  | { candidate: RTCIceCandidateInit }
  /** "I lost you" — from the side that does not make offers. */
  | { again: true };

/** No connection by now: try again, and after MAX_RETRIES say so. */
export const LINK_TIMEOUT_MS = 10_000;
const MAX_RETRIES = 2;
/** Plenty for speech in Opus; seven of these fit in any uplink. */
const MAX_BITRATE = 32_000;

/**
 * Ask the other side to send (almost) nothing while it is quiet. A kitchen is
 * mostly open microphones and silence, so this is most of the traffic. It is a
 * wish about what we receive, so it goes on the description we send out, not
 * on our own local one.
 */
export function quietWhenSilent(sdp: string | undefined): string | undefined {
  const opus = sdp?.match(/^a=rtpmap:(\d+) opus\//im)?.[1];
  if (!sdp || !opus) return sdp;
  return sdp.replace(new RegExp(`^(a=fmtp:${opus} )(.*)$`, 'im'), (line, head, params) =>
    /usedtx=/i.test(params) ? line : `${head}${params};usedtx=1`
  );
}

export class VoicePeer {
  state: LinkState = 'connecting';
  private readonly pc: RTCPeerConnection;
  private line: RTCRtpTransceiver | null = null;
  private track: MediaStreamTrack | null = null;
  private early: RTCIceCandidateInit[] = [];
  /** Signals are handled one at a time: an answer is several awaits long. */
  private queue: Promise<void> = Promise.resolve();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private retries = 0;
  private closed = false;
  private lastHeard = 0;

  constructor(
    private readonly opts: {
      iceServers: RTCIceServer[];
      /** This side came later, so it makes the offers. */
      calls: boolean;
      track: MediaStreamTrack | null;
      send: (signal: VoiceSignal) => void;
      onState: (state: LinkState) => void;
      onStream: (stream: MediaStream) => void;
    }
  ) {
    this.track = opts.track;
    this.pc = new RTCPeerConnection({ iceServers: opts.iceServers });
    this.pc.onicecandidate = (e) => {
      if (e.candidate) opts.send({ candidate: e.candidate.toJSON() });
    };
    this.pc.ontrack = (e) => opts.onStream(new MediaStream([e.track]));
    this.pc.onconnectionstatechange = () => this.follow();
    this.arm();
    if (opts.calls) {
      this.line = this.pc.addTransceiver('audio', { direction: 'sendrecv' });
      this.enqueue(async () => {
        await this.line!.sender.replaceTrack(this.track);
        await this.offer();
      });
    }
  }

  receive(signal: VoiceSignal): void {
    this.enqueue(async () => {
      if ('sdp' in signal && signal.sdp) {
        await this.pc.setRemoteDescription(signal.sdp as RTCSessionDescriptionInit);
        for (const c of this.early.splice(0)) await this.pc.addIceCandidate(c).catch(() => {});
        if (signal.sdp.type === 'offer') await this.answer();
        await this.capBitrate();
      } else if ('candidate' in signal && signal.candidate) {
        // A candidate can overtake the description it belongs to.
        if (this.pc.remoteDescription) await this.pc.addIceCandidate(signal.candidate).catch(() => {});
        else this.early.push(signal.candidate);
      } else if ('again' in signal && this.opts.calls) {
        await this.offer(true);
      }
    });
  }

  /** The microphone opened (a track) or closed (null). */
  setTrack(track: MediaStreamTrack | null): void {
    this.track = track;
    this.enqueue(async () => void (await this.line?.sender.replaceTrack(this.track)));
  }

  /** How loud this member is right now, 0–1. */
  level(): number {
    const src = this.line?.receiver.getSynchronizationSources?.()[0];
    // The last reading stays there after the sound stops; only a new one counts.
    if (!src || src.timestamp === this.lastHeard) return 0;
    this.lastHeard = src.timestamp;
    return src.audioLevel ?? 0;
  }

  close(): void {
    this.closed = true;
    clearTimeout(this.timer);
    this.pc.onicecandidate = this.pc.ontrack = this.pc.onconnectionstatechange = null;
    this.pc.close();
  }

  // ─── negotiation ─────────────────────────────────────────────────────────

  private enqueue(step: () => Promise<void>): void {
    this.queue = this.queue.then(async () => {
      if (this.closed) return;
      try {
        await step();
      } catch (e) {
        // A late or malformed signal. If it mattered, the timer notices.
        if (!this.closed) console.warn('[voice] signal failed', e);
      }
    });
  }

  private async offer(iceRestart = false): Promise<void> {
    await this.pc.setLocalDescription(await this.pc.createOffer({ iceRestart }));
    this.describe();
  }

  private async answer(): Promise<void> {
    this.line = this.pc.getTransceivers()[0] ?? null;
    if (this.line) {
      this.line.direction = 'sendrecv';
      await this.line.sender.replaceTrack(this.track);
    }
    await this.pc.setLocalDescription(await this.pc.createAnswer());
    this.describe();
  }

  private describe(): void {
    const d = this.pc.localDescription;
    if (d && !this.closed) this.opts.send({ sdp: { type: d.type, sdp: quietWhenSilent(d.sdp) } });
  }

  private async capBitrate(): Promise<void> {
    const sender = this.line?.sender;
    const params = sender?.getParameters();
    if (!sender || !params?.encodings?.length) return;
    params.encodings[0].maxBitrate = MAX_BITRATE;
    await sender.setParameters(params).catch(() => {});
  }

  // ─── the connection's health ─────────────────────────────────────────────

  private follow(): void {
    const s = this.pc.connectionState;
    if (s === 'connected') {
      clearTimeout(this.timer);
      this.retries = 0;
      this.set('connected');
    } else if (s === 'failed') {
      this.retry();
    } else if (s === 'disconnected') {
      // Usually a blip that heals; if it does not, the timer takes over.
      this.set('connecting');
      this.arm();
    }
  }

  private arm(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.retry(), LINK_TIMEOUT_MS);
  }

  private retry(): void {
    if (this.closed) return;
    if (this.retries >= MAX_RETRIES) {
      clearTimeout(this.timer);
      this.set('failed');
      return;
    }
    this.retries++;
    this.set('connecting');
    this.arm();
    if (this.opts.calls) this.enqueue(() => this.offer(true));
    else this.opts.send({ again: true });
  }

  private set(state: LinkState): void {
    if (this.state === state) return;
    this.state = state;
    this.opts.onState(state);
  }
}
