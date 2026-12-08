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
 * The same room carries the rikma's consent chain (G3b, `syncChain`): the
 * ask names the chain's address and this device's heads, the answer is the
 * events outside their past, and each one is ingested like a relay event.
 * Only where the Space layer is on for the rikma (`spaceSyncEnabled`).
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
import { CHAIN_MAX_BYTES, chainAddress, decodeChainDiff, encodeChainDiff, headsForRequest, type ChainDiff } from './chainPayload';
import { spaceIdForProject } from '$lib/space/protocol';

/** How long to wait for any member to say "I have it". */
export const BUNDLE_HAVE_WAIT_MS = 2500;
const MAX_CONCURRENT_SERVES = 2;
const MAX_PEERS_TRIED = 3;
/** A long history arrives over several capped answers; stop after this many. */
const MAX_CHAIN_ROUNDS = 5;
/** How often a seated room checks whether the relay sync is failing (then asks members). */
export const CHAIN_FALLBACK_MS = 2 * 60_000;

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
  private chainAddr: string | null = null;
  private stopped = false;
  private fallbackTimer: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly projectId: string) {}

  /** Join the room and answer asks for this rikma's bundle. Resolves true once seated. */
  async start(): Promise<boolean> {
    this.stopped = false;
    this.address = await bundleAddress(this.projectId);
    this.chainAddr = await chainAddress(spaceIdForProject(this.projectId));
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

    // While the relay cannot sync this rikma's chain, the members in the room can.
    this.fallbackTimer = setInterval(() => void this.chainFallback(), CHAIN_FALLBACK_MS);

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
    if (this.fallbackTimer) clearInterval(this.fallbackTimer);
    this.fallbackTimer = null;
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

  /** The rikma's Space replica, only where the Space layer is on for it. Loaded lazily. */
  private async chainReplica() {
    const mod = await import('$lib/space/spaceStore.svelte');
    if (!mod.spaceSyncEnabled(this.projectId)) return null;
    const replica = mod.openSpace(spaceIdForProject(this.projectId));
    await replica.hydrate();
    return replica;
  }

  private async onWant(m: unknown) {
    if (!this.joined || this.serving >= MAX_CONCURRENT_SERVES) return;
    const held = await loadBundle(this.projectId);
    if (wantsOurBundle(m, this.projectId, this.address, !!held)) {
      return this.serve(m.from, m.reqId, async (hash) =>
        hash === this.address && held ? new Blob([encodeBundle(held)]) : null
      );
    }
    if (wantsOurBundle(m, this.projectId, this.chainAddr, true)) {
      const replica = await this.chainReplica();
      if (!replica || replica.state.eventsById.size === 0) return;
      const spaceId = spaceIdForProject(this.projectId);
      return this.serve(m.from, m.reqId, async (hash, heads) =>
        hash === this.chainAddr ? new Blob([encodeChainDiff(spaceId, await replica.peerDiff(heads ?? []))]) : null
      );
    }
  }

  private serve(from: string, reqId: string, getBlob: (hash: string, heads?: string[]) => Promise<Blob | null>) {
    if (this.serving >= MAX_CONCURRENT_SERVES) return;
    this.serving += 1;
    let finished = false;
    serveToPeer({
      signal: this.signalFor(from, reqId),
      iceServers: this.ticket?.iceServers ?? [],
      getBlob,
      onDone: () => {
        if (finished) return;
        finished = true;
        this.serving = Math.max(0, this.serving - 1);
      }
    });
    socketClient.send('p2p:have', { to: from, projectId: this.projectId, reqId });
  }

  private askRoom(reqId: string, hash: string): Promise<string[]> {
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
        hash,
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
    const peers = await this.askRoom(reqId, this.address);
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

  private async chainFallback() {
    if (!this.joined || this.stopped) return;
    const replica = await this.chainReplica().catch(() => null);
    if (replica?.state.status === 'error') await this.syncChain().catch(() => {});
  }

  /**
   * G3b — bring this device's copy of the rikma's consent chain up to what
   * the members in the room hold. Resolves with how many events were new.
   */
  async syncChain(): Promise<{ added: number; answered: number }> {
    if (!this.joined || !this.chainAddr) return { added: 0, answered: 0 };
    const replica = await this.chainReplica();
    if (!replica) return { added: 0, answered: 0 };
    const spaceId = spaceIdForProject(this.projectId);
    let added = 0;
    let answered = 0;
    for (let round = 0; round < MAX_CHAIN_ROUNDS; round++) {
      const reqId = newReqId();
      const peers = await this.askRoom(reqId, this.chainAddr);
      answered = Math.max(answered, peers.length);
      let got: ChainDiff | null = null;
      for (const peer of peers.slice(0, MAX_PEERS_TRIED)) {
        let diff: ChainDiff | null = null;
        const result = await fetchFromPeer({
          signal: this.signalFor(peer, reqId),
          iceServers: this.ticket?.iceServers ?? [],
          hash: this.chainAddr,
          heads: headsForRequest(replica.heads()),
          expectedSize: CHAIN_MAX_BYTES,
          maxBytes: CHAIN_MAX_BYTES,
          verify: async (data) => (diff = decodeChainDiff(data, spaceId)) !== null
        });
        if (result.ok === true && diff) {
          got = diff;
          break;
        }
      }
      if (!got) break;
      const n = await replica.ingestFromPeer(got.events);
      added += n;
      if (!got.more || n === 0) break;
    }
    return { added, answered };
  }
}
