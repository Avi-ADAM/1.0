/**
 * The rikma bundle between members' devices (G3, PLAN_DISTRIBUTED_EXECUTION track G).
 *
 * Rides the P2P pilot's room and wire (`$lib/p2p`): the socket server only
 * lets members of the same rikma find each other and swap WebRTC setup; the
 * bundle itself goes browser to browser. In the room a bundle is asked for by
 * its fixed address (`bundleAddress`) instead of a content hash, and the
 * receiver accepts it only if the platform's signature holds under a key its
 * own server gave it — and only if it is newer than what it already holds. A
 * peer can withhold, never forge or roll back.
 *
 * Seeding: while a member has a rikma open and holds its bundle, the tab
 * answers the room's asks for it (the room admits members only). Asking: the
 * rikma's error screen, when the server cannot give the rikma (`fromPeers`).
 *
 * Works while the socket server is up — the common outage is Strapi, and then
 * the room ticket comes from the app with this bundle as the proof of
 * membership. With the whole VPS down there is no signaling, and the device's
 * own copy (G1/G2) is what the member sees.
 */

import { socketClient } from '$lib/stores/socketClient';
import { fetchFromPeer, serveToPeer, type Signal } from '$lib/p2p/peer';
import { holdRoom, releaseRoom } from '$lib/p2p/roomRefs';
import { BUNDLE_MAX_BYTES, bundleAddress, decodeBundle, encodeBundle, verifyRikmaBundle, type RikmaBundle } from './rikmaBundle';
import { loadBundle, loadKeyring, offerBundle } from './bundleStore';

/** How long to wait for any member to say "I have it". */
export const BUNDLE_HAVE_WAIT_MS = 2500;
const MAX_CONCURRENT_SERVES = 2;
const MAX_PEERS_TRIED = 3;

type Ticket = { value: string; expiresAt: number; iceServers: RTCIceServer[] };

/** Tickets this tab already holds — a reconnect while the app is down can still use one. */
const tickets = new Map<string, Ticket>();
/** The app has no P2P configured (404): stop asking for this session. */
let roomsUnavailable = false;

const newReqId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

/** Should this tab answer a room `want`? Pure, for the test. */
export function wantsOurBundle(
  m: unknown,
  projectId: string,
  address: string | null,
  held: boolean
): m is { from: string; reqId: string; projectId: string; hash: string } {
  const w = m as { from?: unknown; reqId?: unknown; projectId?: unknown; hash?: unknown };
  return (
    held &&
    !!address &&
    !!w &&
    w.projectId === projectId &&
    w.hash === address &&
    typeof w.from === 'string' &&
    typeof w.reqId === 'string'
  );
}

/**
 * Ask the app for a room ticket. Membership is checked against Strapi; when
 * Strapi cannot be asked (502) the device's signed bundle is offered as the
 * proof instead.
 */
export async function getRoomTicket(
  projectId: string,
  opts: { fetch?: typeof fetch; now?: number } = {}
): Promise<Ticket | null> {
  const now = opts.now ?? Date.now();
  if (roomsUnavailable) return null;
  const have = tickets.get(projectId);
  if (have && have.expiresAt - now > 60_000) return have;
  const f = opts.fetch ?? fetch;
  const post = (body: unknown) =>
    f('/api/v1/p2p/ticket', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  try {
    let res = await post({ projectId });
    if (res.status === 502 || res.status === 503) {
      const bundle = await loadBundle(projectId);
      if (bundle) res = await post({ projectId, bundle });
    }
    if (res.status === 404) roomsUnavailable = true;
    if (!res.ok) return null;
    const body = await res.json();
    if (typeof body?.ticket !== 'string') return null;
    const t: Ticket = {
      value: body.ticket,
      expiresAt: Number(body.expiresAt),
      iceServers: Array.isArray(body.iceServers) ? body.iceServers : []
    };
    tickets.set(projectId, t);
    return t;
  } catch {
    return null;
  }
}

export function __resetTicketsForTests(): void {
  tickets.clear();
  roomsUnavailable = false;
}

export class BundleRoom {
  private ticket: Ticket | null = null;
  private offs: Array<() => void> = [];
  private signalHandlers = new Map<string, (data: any) => void>();
  private haveWaiters = new Map<string, (from: string) => void>();
  private serving = 0;
  private joined = false;
  private holding = false;
  private address: string | null = null;
  private stopped = false;

  constructor(private readonly projectId: string) {}

  /** Join the room and answer asks for this rikma's bundle. Resolves true once seated. */
  async start(): Promise<boolean> {
    this.stopped = false;
    this.address = await bundleAddress(this.projectId);
    this.ticket = await getRoomTicket(this.projectId);
    if (!this.ticket || this.stopped) return false;
    holdRoom(this.projectId);
    this.holding = true;

    const join = async () => {
      if (this.ticket && this.ticket.expiresAt - Date.now() < 60_000) {
        this.ticket = (await getRoomTicket(this.projectId)) ?? this.ticket;
      }
      const res = await socketClient.request<{ ok: boolean }>('p2p:join', { ticket: this.ticket!.value });
      this.joined = !!res?.ok;
      return this.joined;
    };

    // onReady fires at once when the socket is up, and again after every reconnect.
    let first: Promise<boolean> | null = null;
    this.offs.push(
      socketClient.onReady(() => {
        const p = join();
        first ??= p;
      }),
      socketClient.on('p2p:want', (m) => void this.onWant(m)),
      socketClient.on('p2p:have', (m) => {
        if (m?.projectId !== this.projectId) return;
        this.haveWaiters.get(m.reqId)?.(m.from);
      }),
      socketClient.on('p2p:signal', (m) => {
        if (m?.projectId !== this.projectId) return;
        this.signalHandlers.get(`${m.from}|${m.reqId}`)?.(m.data);
      })
    );
    return first ?? false;
  }

  stop(): void {
    this.stopped = true;
    this.offs.splice(0).forEach((off) => off());
    this.signalHandlers.clear();
    this.haveWaiters.clear();
    const last = this.holding ? releaseRoom(this.projectId) : false;
    this.holding = false;
    if (this.joined && last) socketClient.send('p2p:leave', { projectId: this.projectId });
    this.joined = false;
  }

  private signalFor(peer: string, reqId: string): Signal {
    const key = `${peer}|${reqId}`;
    return {
      send: (data) => socketClient.send('p2p:signal', { to: peer, projectId: this.projectId, reqId, data }),
      onData: (handler) => {
        this.signalHandlers.set(key, handler);
        return () => this.signalHandlers.delete(key);
      }
    };
  }

  private async onWant(m: unknown) {
    if (!this.joined || this.serving >= MAX_CONCURRENT_SERVES) return;
    const held = await loadBundle(this.projectId);
    if (!wantsOurBundle(m, this.projectId, this.address, !!held)) return;
    this.serving += 1;
    let finished = false;
    serveToPeer({
      signal: this.signalFor(m.from, m.reqId),
      iceServers: this.ticket?.iceServers ?? [],
      getBlob: async (hash) => (hash === this.address && held ? new Blob([encodeBundle(held)]) : null),
      onDone: () => {
        if (finished) return;
        finished = true;
        this.serving = Math.max(0, this.serving - 1);
      }
    });
    socketClient.send('p2p:have', { to: m.from, projectId: this.projectId, reqId: m.reqId });
  }

  private askRoom(reqId: string): Promise<string[]> {
    return new Promise(async (resolve) => {
      const answered: string[] = [];
      let timer: ReturnType<typeof setTimeout>;
      const settle = () => {
        clearTimeout(timer);
        this.haveWaiters.delete(reqId);
        resolve(answered);
      };
      this.haveWaiters.set(reqId, (from) => {
        if (!answered.includes(from)) answered.push(from);
        if (answered.length === 1) timer = setTimeout(settle, 400);
      });
      const ack = await socketClient.request<{ ok: boolean; peers?: number }>('p2p:want', {
        projectId: this.projectId,
        hash: this.address,
        reqId
      });
      if (!ack?.ok || !ack.peers) return settle();
      if (!answered.length) timer = setTimeout(settle, BUNDLE_HAVE_WAIT_MS);
    });
  }

  /**
   * Ask the members in the room for the rikma's bundle. Resolves with what the
   * device holds afterwards — a newer verified bundle from a peer, or its own.
   */
  async fromPeers(): Promise<{ bundle: RikmaBundle | null; fromPeer: boolean }> {
    const own = await loadBundle(this.projectId);
    if (!this.joined || !this.address) return { bundle: own, fromPeer: false };
    const ring = await loadKeyring();
    if (!Object.keys(ring).length) return { bundle: own, fromPeer: false };

    const reqId = newReqId();
    const peers = await this.askRoom(reqId);
    for (const peer of peers.slice(0, MAX_PEERS_TRIED)) {
      let got: unknown = null;
      const result = await fetchFromPeer({
        signal: this.signalFor(peer, reqId),
        iceServers: this.ticket?.iceServers ?? [],
        hash: this.address,
        expectedSize: BUNDLE_MAX_BYTES,
        maxBytes: BUNDLE_MAX_BYTES,
        verify: async (data) => {
          got = decodeBundle(data);
          return (await verifyRikmaBundle(got, ring, { projectId: this.projectId })).ok === true;
        }
      });
      if (result.ok === true) {
        const r = await offerBundle(this.projectId, got);
        if (r.taken) return { bundle: r.held, fromPeer: true };
      }
    }
    return { bundle: own, fromPeer: false };
  }
}
