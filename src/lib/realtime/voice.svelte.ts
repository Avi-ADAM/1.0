/**
 * The rikma's kitchen — members who are on the rikma's page can just talk
 * (docs/inprogress/PLAN_RIKMA_VOICE.md). The client half of
 * socket-server/src/voice.ts.
 *
 * Off until a member walks in: before that this class only knows who is
 * already there. Nobody hears or is heard without a click, and walking in with
 * an open microphone and walking in only to listen are two different buttons.
 *
 * - **A closed microphone is closed.** The capture is stopped, not muted, so
 *   the browser's own recording light goes out with it.
 * - **Everyone there is seen**, listeners included: the list comes from the
 *   server and goes to everybody viewing the rikma.
 * - **No audio passes through our server.** Each pair of browsers holds its
 *   own encrypted connection (`voicePeer.ts`); the socket carries only who is
 *   there and what the browsers need to find each other.
 */

import { browser } from '$app/environment';
import { socketClient } from '$lib/stores/socketClient';
import { VoicePeer, type LinkState, type VoiceSignal } from './voicePeer.js';

export interface Seat {
  sid: string;
  uid: string;
  mic: boolean;
}

/** Each one is a `moach.voice.error.*` text. */
export type VoiceError =
  | 'micDenied'
  | 'micMissing'
  | 'micFailed'
  | 'micLost'
  | 'full'
  | 'notMember'
  | 'offline'
  | 'moved';

type Ticket = { ok: true; ticket: string; iceServers: RTCIceServer[] } | { ok: false; error: VoiceError };

const RETRY_MS = 5000;
const METER_MS = 200;
/** Above room noise after the browser's own noise suppression. */
const SPEAKING_LEVEL = 0.015;
/** Keeps the ring lit between words. */
const SPEAKING_HOLD_MS = 700;

export function micErrorOf(e: unknown): VoiceError {
  const name = (e as { name?: string } | null)?.name;
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'micDenied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'micMissing';
  return 'micFailed';
}

const asSeats = (v: unknown): Seat[] =>
  Array.isArray(v)
    ? v.map((s) => ({ sid: String(s?.sid ?? ''), uid: String(s?.uid ?? ''), mic: s?.mic === true })).filter((s) => s.sid && s.uid)
    : [];

export class RikmaVoice {
  status = $state<'out' | 'entering' | 'in'>('out');
  /** Everyone in the kitchen, this member included. */
  seats = $state.raw<Seat[]>([]);
  /** This member's microphone. */
  mic = $state(false);
  micBusy = $state(false);
  error = $state<VoiceError | null>(null);
  /** The browser holds the sound back until the page is touched. */
  needsTap = $state(false);
  /** In the kitchen, but the server lost sight of this device; on the way back. */
  away = $state(false);
  /** The connection to each of the others, by socket id. */
  links = $state<Record<string, LinkState>>({});
  /** User ids speaking right now. */
  speaking = $state.raw<ReadonlySet<string>>(new Set());

  private offs: Array<() => void> = [];
  private peers = new Map<string, VoicePeer>();
  private sounds = new Map<string, HTMLAudioElement>();
  private iceServers: RTCIceServer[] = [];
  private stream: MediaStream | null = null;
  private meter: { ctx: AudioContext; read: () => number } | null = null;
  private meterTimer: ReturnType<typeof setInterval> | undefined;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private lastSpoke = new Map<string, number>();
  /** Bumped by every entrance and exit; an await that wakes to another number stops. */
  private visit = 0;

  constructor(
    private readonly projectId: string,
    private readonly uid: string
  ) {}

  /** Whoever else is in the kitchen. */
  get others(): Seat[] {
    return this.seats.filter((s) => s.uid !== this.uid);
  }

  /** Called on mount. Listens for who is there; returns the teardown. */
  start(): () => void {
    if (!browser) return () => {};
    this.offs = [
      socketClient.on('voice:roster', (m: { projectId?: unknown; seats?: unknown }) => {
        if (String(m?.projectId) === this.projectId) this.setSeats(asSeats(m.seats));
      }),
      socketClient.on('voice:signal', (m: { projectId?: unknown; from?: unknown; data?: any }) => {
        if (String(m?.projectId) === this.projectId && typeof m.from === 'string') this.onSignal(m.from, m.data);
      }),
      socketClient.on('voice:moved', (m: { projectId?: unknown }) => {
        if (String(m?.projectId) !== this.projectId || this.status === 'out') return;
        this.walkOut();
        this.error = 'moved';
      }),
      // The server frees the seat with the socket, and the others let go of this
      // device when it does. Once the socket is back, sit down again.
      socketClient.on('disconnect', () => {
        if (this.status === 'in') this.away = true;
      }),
      socketClient.onReady(() => {
        if (this.status === 'in') void this.sitDown(this.visit);
      })
    ];
    return () => {
      this.leave();
      this.offs.splice(0).forEach((off) => off());
      this.seats = [];
    };
  }

  /** This member became visible in the rikma: ask who is in the kitchen. */
  async look(): Promise<void> {
    const res = await socketClient.request<{ ok: boolean; seats?: unknown }>('voice:who', { projectId: this.projectId });
    if (res?.ok) this.setSeats(asSeats(res.seats));
  }

  /** This member chose not to be seen: not in the kitchen, and not told who is. */
  hide(): void {
    this.leave();
    this.seats = [];
  }

  async enter(withMic: boolean): Promise<void> {
    if (this.status !== 'out') return;
    const visit = ++this.visit;
    this.status = 'entering';
    this.error = null;
    if (withMic && !(await this.openMic(visit))) {
      if (visit === this.visit) this.status = 'out';
      return;
    }
    if (visit !== this.visit) return;
    await this.sitDown(visit);
  }

  leave(): void {
    if (this.status !== 'out') socketClient.send('voice:leave', { projectId: this.projectId });
    this.walkOut();
    this.error = null;
  }

  async setMic(on: boolean): Promise<void> {
    if (this.status !== 'in' || this.micBusy || on === this.mic) return;
    this.error = null;
    if (!on) return this.closeMic();
    if (await this.openMic(this.visit)) this.announceMic();
  }

  /** The tap the browser was waiting for. */
  hear(): void {
    this.needsTap = false;
    for (const el of this.sounds.values()) this.play(el);
  }

  // ─── the seat ────────────────────────────────────────────────────────────

  private async fetchTicket(): Promise<Ticket> {
    try {
      const res = await fetch('/api/v1/voice/ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: this.projectId })
      });
      if (res.status === 403) return { ok: false, error: 'notMember' };
      const body = res.ok ? await res.json() : null;
      if (typeof body?.ticket !== 'string') return { ok: false, error: 'offline' };
      return { ok: true, ticket: body.ticket, iceServers: Array.isArray(body.iceServers) ? body.iceServers : [] };
    } catch {
      return { ok: false, error: 'offline' };
    }
  }

  private async sitDown(visit: number): Promise<void> {
    const t = await this.fetchTicket();
    if (visit !== this.visit) return;
    if (t.ok === false) return this.turnedAway(t.error);
    const res = await socketClient.request<{ ok: boolean; seats?: unknown; error?: string }>('voice:join', {
      ticket: t.ticket,
      mic: this.mic
    });
    if (visit !== this.visit) {
      // Left while the server was answering: do not stay behind as a ghost.
      if (res?.ok && this.status === 'out') socketClient.send('voice:leave', { projectId: this.projectId });
      return;
    }
    if (!res?.ok) return this.turnedAway(res?.error === 'full' ? 'full' : 'offline');

    this.iceServers = t.iceServers;
    this.dropPeers();
    this.status = 'in';
    this.away = false;
    this.setSeats(asSeats(res.seats));
    // The newcomer calls everyone who was already here.
    const me = socketClient.socketId();
    for (const seat of this.seats) if (seat.sid !== me && seat.uid !== this.uid) this.connect(seat.sid, true);
    clearInterval(this.meterTimer);
    this.meterTimer = setInterval(() => this.listen(), METER_MS);
  }

  private turnedAway(error: VoiceError): void {
    if (this.status === 'in' && error === 'offline') {
      // On the way back in, and the server is not answering yet.
      const visit = this.visit;
      clearTimeout(this.retryTimer);
      this.retryTimer = setTimeout(() => visit === this.visit && void this.sitDown(visit), RETRY_MS);
      return;
    }
    this.walkOut();
    this.error = error;
  }

  /** Everything on this device that belongs to being in the kitchen, undone. */
  private walkOut(): void {
    this.visit++;
    this.status = 'out';
    this.stopCapture();
    this.dropPeers();
    clearInterval(this.meterTimer);
    clearTimeout(this.retryTimer);
    this.away = false;
    this.lastSpoke.clear();
    this.speaking = new Set();
    this.needsTap = false;
    this.micBusy = false;
  }

  private setSeats(seats: Seat[]): void {
    this.seats = seats;
    const there = new Set(seats.map((s) => s.sid));
    for (const sid of [...this.peers.keys()]) if (!there.has(sid)) this.dropPeer(sid);
  }

  // ─── the others ──────────────────────────────────────────────────────────

  private connect(sid: string, calls: boolean): VoicePeer {
    this.dropPeer(sid);
    this.links[sid] = 'connecting';
    const peer = new VoicePeer({
      iceServers: this.iceServers,
      calls,
      track: this.stream?.getAudioTracks()[0] ?? null,
      send: (data) => socketClient.send('voice:signal', { projectId: this.projectId, to: sid, data }),
      onState: (state) => (this.links[sid] = state),
      onStream: (stream) => {
        const el = new Audio();
        el.autoplay = true;
        el.srcObject = stream;
        this.sounds.set(sid, el);
        this.play(el);
      }
    });
    this.peers.set(sid, peer);
    return peer;
  }

  private onSignal(from: string, data: VoiceSignal | null | undefined): void {
    if (this.status !== 'in' || !data || typeof data !== 'object') return;
    let peer = this.peers.get(from);
    if (!peer) {
      // A newcomer's first offer. The roster that seats them arrived before it.
      if (!('sdp' in data) || data.sdp?.type !== 'offer' || !this.seats.some((s) => s.sid === from)) return;
      peer = this.connect(from, false);
    }
    peer.receive(data);
  }

  private dropPeer(sid: string): void {
    this.peers.get(sid)?.close();
    this.peers.delete(sid);
    const el = this.sounds.get(sid);
    if (el) {
      el.pause();
      el.srcObject = null;
      this.sounds.delete(sid);
    }
    delete this.links[sid];
  }

  private dropPeers(): void {
    for (const sid of [...this.peers.keys()]) this.dropPeer(sid);
  }

  private play(el: HTMLAudioElement): void {
    el.play()?.catch((e: { name?: string }) => {
      if (e?.name === 'NotAllowedError') this.needsTap = true;
    });
  }

  // ─── this member's microphone ────────────────────────────────────────────

  private async openMic(visit: number): Promise<boolean> {
    this.micBusy = true;
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        this.error = 'micFailed';
        return false;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      const track = stream.getAudioTracks()[0];
      if (visit !== this.visit || !track) {
        stream.getTracks().forEach((tr) => tr.stop());
        return false;
      }
      this.stream = stream;
      this.mic = true;
      // Unplugged, or taken back in the browser's settings.
      track.onended = () => {
        if (this.stream !== stream) return;
        this.closeMic();
        this.error = 'micLost';
      };
      this.meter = meterOf(stream);
      for (const peer of this.peers.values()) peer.setTrack(track);
      return true;
    } catch (e) {
      if (visit === this.visit) this.error = micErrorOf(e);
      return false;
    } finally {
      if (visit === this.visit) this.micBusy = false;
    }
  }

  private stopCapture(): void {
    this.stream?.getTracks().forEach((tr) => {
      tr.onended = null;
      tr.stop();
    });
    this.stream = null;
    this.mic = false;
    void this.meter?.ctx.close().catch(() => {});
    this.meter = null;
  }

  private closeMic(): void {
    this.stopCapture();
    for (const peer of this.peers.values()) peer.setTrack(null);
    this.announceMic();
  }

  private announceMic(): void {
    socketClient.send('voice:mic', { projectId: this.projectId, mic: this.mic });
    // The server's list says the same in a moment; the button should not wait.
    const me = socketClient.socketId();
    this.seats = this.seats.map((s) => (s.sid === me ? { ...s, mic: this.mic } : s));
  }

  // ─── who is speaking ─────────────────────────────────────────────────────

  private listen(): void {
    const now = Date.now();
    if (this.meter && this.meter.read() > SPEAKING_LEVEL) this.lastSpoke.set(this.uid, now);
    for (const seat of this.seats) {
      const peer = this.peers.get(seat.sid);
      if (peer && peer.level() > SPEAKING_LEVEL) this.lastSpoke.set(seat.uid, now);
    }
    const next = new Set([...this.lastSpoke].filter(([, at]) => now - at < SPEAKING_HOLD_MS).map(([uid]) => uid));
    if (!this.mic) next.delete(this.uid);
    if (next.size !== this.speaking.size || [...next].some((u) => !this.speaking.has(u))) this.speaking = next;
  }
}

/** Loudness of the member's own microphone — so they can see that it works. */
function meterOf(stream: MediaStream): { ctx: AudioContext; read: () => number } | null {
  try {
    const ctx = new AudioContext();
    const node = ctx.createAnalyser();
    node.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(node);
    void ctx.resume().catch(() => {});
    const buf = new Float32Array(node.fftSize);
    return {
      ctx,
      read: () => {
        node.getFloatTimeDomainData(buf);
        return Math.sqrt(buf.reduce((sum, v) => sum + v * v, 0) / buf.length);
      }
    };
  } catch {
    return null;
  }
}
