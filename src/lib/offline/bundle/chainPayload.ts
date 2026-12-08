/**
 * The rikma's consent chain between members' devices (G3b,
 * PLAN_DISTRIBUTED_EXECUTION track G) — what travels, pure.
 *
 * Same room and wire as the bundle (`bundleRoom.ts`): the requester asks at
 * the chain's fixed address and sends its heads with the request; the seeder
 * answers with the events outside their past (`computeDiff`), parents first.
 * Nothing here is trusted: every event still goes through the replica's
 * ingest — signature, dedupe, commitments, key-event guard — exactly as an
 * event from the relay does (`replica.ingestFromPeer`).
 */

import type { ConsentEvent } from '$lib/consent/event';
import { MAX_REQ_HEADS } from '$lib/p2p/wire';

/** One answer's cap; a longer history comes over more rounds (the prefix is ingestable). */
export const CHAIN_MAX_BYTES = 2 * 1024 * 1024;

export interface ChainDiff {
  v: 1;
  spaceId: string;
  events: ConsentEvent[];
  /** True when the cap cut the diff — ask again for the rest. */
  more: boolean;
}

export async function chainAddress(spaceId: string): Promise<string> {
  const bytes = new TextEncoder().encode(`1lev1/space-chain/v1/${spaceId}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (x) => x.toString(16).padStart(2, '0')).join('');
}

/** The heads a request carries: all of them, or none (= "send me everything") past the wire's limit. */
export function headsForRequest(heads: string[]): string[] {
  return heads.length <= MAX_REQ_HEADS ? heads : [];
}

/**
 * Encode a diff (already parents-first) within the cap. A cut keeps a
 * prefix: every event in it has its parents either earlier in it or on the
 * requester already, so the requester can ingest it and ask again.
 */
export function encodeChainDiff(spaceId: string, events: ConsentEvent[], maxBytes = CHAIN_MAX_BYTES): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  const head = `{"v":1,"spaceId":${JSON.stringify(spaceId)},"more":`;
  const kept: string[] = [];
  let size = head.length + 32;
  let more = false;
  for (const e of events) {
    const s = JSON.stringify(e);
    if (size + s.length + 1 > maxBytes) {
      more = true;
      break;
    }
    kept.push(s);
    size += s.length + 1;
  }
  return enc.encode(`${head}${more},"events":[${kept.join(',')}]}`) as Uint8Array<ArrayBuffer>;
}

/** Parse a peer's answer for this space. null on anything else. */
export function decodeChainDiff(bytes: Uint8Array, spaceId: string): ChainDiff | null {
  if (bytes.byteLength > CHAIN_MAX_BYTES) return null;
  let m: any;
  try {
    m = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return null;
  }
  if (m?.v !== 1 || m.spaceId !== spaceId || !Array.isArray(m.events) || typeof m.more !== 'boolean') return null;
  if (!m.events.every((e: unknown) => !!e && typeof e === 'object' && typeof (e as { id?: unknown }).id === 'string')) return null;
  return { v: 1, spaceId, events: m.events, more: m.more };
}
