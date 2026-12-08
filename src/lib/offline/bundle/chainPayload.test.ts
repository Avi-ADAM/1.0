// G3b: the consent chain between two members' devices, without WebRTC — the
// heads/diff round as it travels over the peer wire (chainPayload) and is
// checked on arrival, with real Ed25519 identities.

import { describe, it, expect } from 'vitest';
import { chooseAlgorithm, algoParams } from '$lib/crypto/algorithm';
import { signCanonical } from '$lib/crypto/sign';
import { b64urlEncode } from '$lib/crypto/b64';
import type { JsonValue } from '$lib/crypto/canonical';
import { ACTIONS, type ConsentEvent } from '$lib/consent/event';
import { computeDiff, computeHeads, sameHeads } from '$lib/space/protocol';
import { project } from '$lib/consent/projection';
import { consentStore } from '$lib/server/consent/store';
import { verifyConsentEvent } from '$lib/server/consent/verifyServerSide';
import { decodeControl, encodeControl, MAX_REQ_HEADS } from '$lib/p2p/wire';
import { CHAIN_MAX_BYTES, chainAddress, decodeChainDiff, encodeChainDiff, headsForRequest } from './chainPayload';

const SPACE = 'project:p3';

async function identity(userId: string) {
  const algo = await chooseAlgorithm();
  const kp = (await crypto.subtle.generateKey(algoParams(algo) as Algorithm, true, ['sign', 'verify'])) as CryptoKeyPair;
  const devicePubB64 = b64urlEncode(await crypto.subtle.exportKey('spki', kp.publicKey));
  await consentStore.putKey({ userId, devicePubB64, algo, pubSpkiB64: devicePubB64, label: 't', addedAt: Date.now() });
  return { userId, devicePubB64, privateKey: kp.privateKey, algo };
}

async function sign(
  who: Awaited<ReturnType<typeof identity>>,
  action: (typeof ACTIONS)[keyof typeof ACTIONS],
  subject: { type: string; id: string },
  parents: string[],
  predicate?: Record<string, unknown>
): Promise<ConsentEvent> {
  const body = {
    v: 1 as const,
    actor: who.userId,
    device: who.devicePubB64,
    action,
    subject,
    predicate,
    parents,
    ts: Date.now(),
    nonce: b64urlEncode(crypto.getRandomValues(new Uint8Array(16)).buffer)
  };
  const { sig, id } = await signCanonical(body as unknown as JsonValue, who.privateKey, who.algo);
  return { ...body, sig, id } as ConsentEvent;
}

/** A device: its events, and the replica's ingest rule (verify, dedupe). */
function device() {
  const local = new Map<string, ConsentEvent>();
  return {
    local,
    heads: () => computeHeads(local.values()),
    /** Seeder: answer a peer's ask exactly as BundleRoom does. */
    answer(heads: string[] | undefined, maxBytes?: number) {
      return encodeChainDiff(SPACE, computeDiff(local.values(), heads ?? []), maxBytes);
    },
    /** Requester: what ingestFromPeer does per event. */
    async ingest(events: unknown[]) {
      let added = 0;
      for (const raw of events) {
        const ev = raw as ConsentEvent;
        if (local.has(ev.id)) continue;
        if (!(await verifyConsentEvent(ev)).ok) continue;
        if (!ev.parents.every((p) => local.has(p))) continue;
        local.set(ev.id, ev);
        added++;
      }
      return added;
    }
  };
}

/** One G3b round over the wire: req (with heads) → bytes → decode → ingest. */
async function round(from: ReturnType<typeof device>, to: ReturnType<typeof device>, maxBytes?: number) {
  const req = decodeControl(encodeControl({ t: 'req', hash: await chainAddress(SPACE), heads: headsForRequest(to.heads()) }));
  if (req?.t !== 'req') throw new Error('req did not survive the wire');
  const diff = decodeChainDiff(from.answer(req.heads, maxBytes), SPACE);
  if (!diff) throw new Error('diff did not decode');
  return { added: await to.ingest(diff.events), more: diff.more, sent: diff.events.length };
}

describe('G3b — the chain between members', () => {
  it('a device that was away catches up from a member, and both project the same', async () => {
    const dana = await identity('g3b-dana');
    const avi = await identity('g3b-avi');
    const A = device();
    const B = device();
    const join1 = await sign(dana, ACTIONS.projectJoin, { type: 'project', id: 'p3' }, []);
    const join2 = await sign(avi, ACTIONS.projectJoin, { type: 'project', id: 'p3' }, [join1.id]);
    for (const e of [join1, join2]) {
      A.local.set(e.id, e);
      B.local.set(e.id, e);
    }
    // While B is away, A's side moves on.
    const create = await sign(dana, ACTIONS.tosplitCreate, { type: 'tosplit', id: 't1' }, [join2.id]);
    const v1 = await sign(dana, ACTIONS.tosplitVote, { type: 'tosplit', id: 't1' }, [create.id], { what: true });
    const v2 = await sign(avi, ACTIONS.tosplitVote, { type: 'tosplit', id: 't1' }, [v1.id], { what: true });
    for (const e of [create, v1, v2]) A.local.set(e.id, e);

    const r = await round(A, B);
    expect(r).toMatchObject({ added: 3, more: false, sent: 3 }); // only what B lacked
    expect(sameHeads(A.heads(), B.heads())).toBe(true);
    expect(project([...B.local.values()], 'p3').tosplits.get('t1')?.approved).toBe(true);

    // In sync: the next round carries nothing.
    expect(await round(A, B)).toMatchObject({ added: 0, sent: 0 });
  });

  it('a long history comes over several capped answers, each one ingestable', async () => {
    const dana = await identity('g3b-dana2');
    const A = device();
    const B = device();
    let parents: string[] = [];
    for (let i = 0; i < 12; i++) {
      const e = await sign(dana, i === 0 ? ACTIONS.projectJoin : ACTIONS.tosplitCreate, { type: i === 0 ? 'project' : 'tosplit', id: `x${i}` }, parents);
      A.local.set(e.id, e);
      parents = [e.id];
    }
    const one = JSON.stringify([...A.local.values()][0]).length;
    let rounds = 0;
    let r;
    do {
      r = await round(A, B, one * 4); // about three events per answer
      rounds++;
    } while (r.more && r.added > 0 && rounds < 10);
    expect(rounds).toBeGreaterThan(2);
    expect(B.local.size).toBe(12);
  });

  it('an event a member altered in transit is refused; the honest ones still land', async () => {
    const dana = await identity('g3b-dana3');
    const A = device();
    const B = device();
    const join = await sign(dana, ACTIONS.projectJoin, { type: 'project', id: 'p4' }, []);
    const create = await sign(dana, ACTIONS.tosplitCreate, { type: 'tosplit', id: 't9' }, [join.id]);
    A.local.set(join.id, join);
    A.local.set(create.id, { ...create, subject: { type: 'tosplit', id: 't-forged' } });
    const r = await round(A, B);
    expect(r.added).toBe(1);
    expect(B.local.has(join.id)).toBe(true);
    expect(B.local.has(create.id)).toBe(false);
  });

  it('the wire: heads only as event ids, at most eight; past that the ask is for everything', async () => {
    const addr = await chainAddress(SPACE);
    const id = 'A'.repeat(43);
    expect(decodeControl(encodeControl({ t: 'req', hash: addr, heads: [id] }))).toEqual({ t: 'req', hash: addr, heads: [id] });
    expect(decodeControl(JSON.stringify({ t: 'req', hash: addr, heads: ['short'] }))).toBeNull();
    expect(decodeControl(JSON.stringify({ t: 'req', hash: addr, heads: Array(MAX_REQ_HEADS + 1).fill(id) }))).toBeNull();
    expect(decodeControl(JSON.stringify({ t: 'req', hash: addr }))).toEqual({ t: 'req', hash: addr });
    expect(headsForRequest(Array(MAX_REQ_HEADS + 1).fill(id))).toEqual([]);
    expect(headsForRequest([id])).toEqual([id]);
    expect(await chainAddress('project:p3')).not.toBe(await chainAddress('project:p4'));
  });

  it('an answer for another space, or junk, is not a diff', () => {
    const bytes = encodeChainDiff('project:other', []);
    expect(decodeChainDiff(bytes, SPACE)).toBeNull();
    expect(decodeChainDiff(new TextEncoder().encode('{"v":1}'), SPACE)).toBeNull();
    expect(decodeChainDiff(new Uint8Array(CHAIN_MAX_BYTES + 1), SPACE)).toBeNull();
    expect(decodeChainDiff(encodeChainDiff(SPACE, []), SPACE)).toEqual({ v: 1, spaceId: SPACE, events: [], more: false });
  });
});
