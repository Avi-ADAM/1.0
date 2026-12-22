/**
 * The rikma's kitchen: members who are on the rikma's page can talk
 * (1.0main docs/inprogress/PLAN_RIKMA_VOICE.md).
 *
 * This server never hears anything. The audio is WebRTC, browser to browser,
 * encrypted between the two ends; what passes here is who sits in the kitchen,
 * whether their microphone is open, and the few KB two browsers swap to find
 * each other. What it enforces:
 *
 * - **Who may sit down.** The same signed ticket as the presence room (p2p.ts),
 *   asked for afresh each time: the main app checked membership just now, and
 *   the ticket's user is this socket's own authenticated user.
 * - **Nobody listens unseen.** Signals pass only between two seats, and every
 *   seat is on the list that goes to the kitchen and to everyone viewing the
 *   rikma. The user id on it is this server's, never the client's.
 * - **One seat per person.** Sitting down in another tab, device or rikma
 *   takes the earlier seat away: two open pages of one person would echo.
 * - **A small room.** Every pair holds its own connection, so the kitchen has
 *   MAX_SEATS places.
 */

import type { Server, Socket } from 'socket.io';
import { RateLimiter, roomTicketSecret, verifyP2pTicket } from './p2p.js';
import { presenceRoom } from './presence.js';

export const voiceRoom = (projectId: string) => `voice:${projectId}`;

export const MAX_SEATS = 8;
/** An audio-only offer is 2-5 KB. */
const MAX_SIGNAL_BYTES = 16 * 1024;

export interface Seat {
  /** Socket id - how the others address this seat's browser. */
  sid: string;
  uid: string;
  /** The microphone is open. Off, the browser captures nothing at all. */
  mic: boolean;
}

const pidOf = (v: unknown) => (typeof v === 'string' && /^\d{1,12}$/.test(v) ? v : null);

/** Who sits in which kitchen. Pure, so the seating rules are tested alone. */
export class VoiceBook {
  /** projectId → socketId → seat, in the order they sat down. */
  private rooms = new Map<string, Map<string, Seat>>();

  seats(projectId: string): Seat[] {
    return [...(this.rooms.get(projectId)?.values() ?? [])];
  }

  seat(projectId: string, sid: string): Seat | undefined {
    return this.rooms.get(projectId)?.get(sid);
  }

  sit(projectId: string, seat: Seat): void {
    const room = this.rooms.get(projectId) ?? new Map<string, Seat>();
    this.rooms.set(projectId, room);
    // Sitting down again is a new arrival: the newcomer is the one who calls.
    room.delete(seat.sid);
    room.set(seat.sid, seat);
  }

  /** Returns true when the seat existed. */
  stand(projectId: string, sid: string): boolean {
    const room = this.rooms.get(projectId);
    const had = room?.delete(sid) ?? false;
    if (room?.size === 0) this.rooms.delete(projectId);
    return had;
  }

  /** Every seat a person holds, in any rikma - normally none or one. */
  seatsOfUser(uid: string): Array<{ projectId: string; sid: string }> {
    return [...this.rooms].flatMap(([projectId, room]) =>
      [...room.values()].filter((s) => s.uid === uid).map((s) => ({ projectId, sid: s.sid }))
    );
  }

  roomsOf(sid: string): string[] {
    return [...this.rooms].filter(([, room]) => room.has(sid)).map(([pid]) => pid);
  }
}

const book = new VoiceBook();
/** Trickled ICE: a newcomer to a full kitchen sends some 20 candidates to each of 7. */
const signals = new RateLimiter(600);

/**
 * Wire the kitchen onto a registered user's socket. Meeting guests never get
 * it: they are not rikma members. Inert until P2P_TICKET_SECRET is set.
 */
export function registerVoiceHandlers(io: Server, socket: Socket, voice = book, limiter = signals): void {
  const userId: string | undefined = socket.data.userId;
  if (!userId) return;
  const uid = String(userId);

  // Both rooms: those viewing the rikma see who is in the kitchen, and those
  // in the kitchen see it even if their presence seat is gone. A socket in
  // both gets it once.
  const announce = (projectId: string) =>
    io
      .to(presenceRoom(projectId))
      .to(voiceRoom(projectId))
      .emit('voice:roster', { projectId, seats: voice.seats(projectId) });

  const standUp = (projectId: string, sid: string) => {
    if (!voice.stand(projectId, sid)) return;
    void io.sockets.sockets.get(sid)?.leave(voiceRoom(projectId));
    announce(projectId);
  };

  socket.on('voice:join', (data: { ticket?: unknown; mic?: unknown }, ack?: (r: unknown) => void) => {
    const reply = typeof ack === 'function' ? ack : () => {};
    const t = verifyP2pTicket(data?.ticket, roomTicketSecret());
    if (!t || t.uid !== uid) return reply({ ok: false, error: 'ticket' });
    const pid = t.projectId;
    // Their own earlier seat does not count: it is about to be free.
    if (voice.seats(pid).filter((s) => s.uid !== uid).length >= MAX_SEATS) {
      return reply({ ok: false, error: 'full', max: MAX_SEATS });
    }
    for (const old of voice.seatsOfUser(uid)) {
      // The same socket sitting down again counts too: the others must drop the
      // connection they had to it, or its new offer lands on the old one.
      if (old.sid !== socket.id) io.sockets.sockets.get(old.sid)?.emit('voice:moved', { projectId: old.projectId });
      standUp(old.projectId, old.sid);
    }
    voice.sit(pid, { sid: socket.id, uid, mic: data?.mic === true });
    void socket.join(voiceRoom(pid));
    // The roster goes out before the ack, so everyone knows who this socket is
    // by the time its first offer reaches them.
    announce(pid);
    reply({ ok: true, seats: voice.seats(pid) });
  });

  socket.on('voice:leave', (data: { projectId?: unknown }) => {
    const pid = pidOf(data?.projectId);
    if (pid) standUp(pid, socket.id);
  });

  socket.on('voice:mic', (data: { projectId?: unknown; mic?: unknown }) => {
    const pid = pidOf(data?.projectId);
    const seat = pid ? voice.seat(pid, socket.id) : undefined;
    if (!pid || !seat || typeof data?.mic !== 'boolean' || seat.mic === data.mic) return;
    seat.mic = data.mic;
    announce(pid);
  });

  /** Who is in the kitchen, for a member who just opened the rikma's page. */
  socket.on('voice:who', (data: { projectId?: unknown }, ack?: (r: unknown) => void) => {
    const reply = typeof ack === 'function' ? ack : () => {};
    const pid = pidOf(data?.projectId);
    // Only from a presence seat: whoever hides is not seen and does not see.
    if (!pid || !socket.rooms.has(presenceRoom(pid))) return reply({ ok: false });
    reply({ ok: true, seats: voice.seats(pid) });
  });

  /** Offer / answer / ICE candidate, from one seat to another in the same kitchen. */
  socket.on('voice:signal', (data: { projectId?: unknown; to?: unknown; data?: unknown }) => {
    const pid = pidOf(data?.projectId);
    if (!pid || typeof data?.to !== 'string' || data.to === socket.id) return;
    if (!voice.seat(pid, socket.id) || !voice.seat(pid, data.to)) return;
    if (!limiter.allow(socket.id)) return;
    let size = 0;
    try {
      size = JSON.stringify(data.data ?? null).length;
    } catch {
      return;
    }
    if (size > MAX_SIGNAL_BYTES) return;
    io.sockets.sockets.get(data.to)?.emit('voice:signal', { projectId: pid, from: socket.id, data: data.data });
  });

  socket.on('disconnect', () => {
    for (const pid of voice.roomsOf(socket.id)) standUp(pid, socket.id);
    limiter.forget(socket.id);
  });
}
