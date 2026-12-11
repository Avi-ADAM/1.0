// F2 (disk) — the relay's own log survives a process restart.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdtemp, rm, readFile, appendFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ConsentEvent } from '$lib/consent/event';
import type { SealedEnvelope } from '$lib/space/e2e/seal';

vi.mock('./sealedMirror', () => ({
  mirrorSaveSealed: async () => {},
  mirrorSealedForSpace: async () => []
}));
vi.mock('$lib/server/consent/store', () => ({
  consentStore: { putEvent: async () => {} }
}));

import { relayAppend, relayAppendSealed, relayRead, relayEnsureHydrated, _resetRelayLogs } from './log';
import { _setRelayStateDir, diskLoad, diskAppend } from './diskLog';

let n = 0;
const ev = (id: string, parents: string[] = []): ConsentEvent => ({
  v: 1, id, actor: 'u1', device: 'd1', action: 'tosplit.vote',
  subject: { type: 'tosplit', id: 't1' }, parents, ts: ++n, nonce: 'x', sig: 'x'
});
const sealed = (id: string): SealedEnvelope => ({
  v: 1, kind: 'sealed', id, actor: 'u1', device: 'd1', spaceId: 'project:43',
  epoch: 1, iv: 'iv', ct: 'ct', ts: ++n, nonce: 'x', sig: 'x'
});

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'relay-disk-'));
  _setRelayStateDir(dir);
  _resetRelayLogs();
});
afterEach(async () => {
  _setRelayStateDir(undefined);
  await rm(dir, { recursive: true, force: true });
});

describe('relay disk log (F2)', () => {
  it('a restart reloads plaintext and sealed in accepted order', async () => {
    await relayAppend('project:43', ev('a'));
    await relayAppendSealed('project:43', sealed('s1'));
    await relayAppend('project:43', ev('b', ['a']));
    await diskLoad('project:43'); // flush pending writes

    _resetRelayLogs(); // simulated process restart: memory gone
    expect(relayRead('project:43').latestSeq).toBe(0);

    await relayEnsureHydrated('project:43');
    const r = relayRead('project:43');
    expect(r.envelopes.map((e) => e.event?.id ?? e.sealed?.id)).toEqual(['a', 's1', 'b']);
    expect(r.envelopes.map((e) => e.seq)).toEqual([1, 2, 3]);
    expect(r.heads).toEqual(['b']);
  });

  it('a push after the restart continues the seq and dedupes what came back from disk', async () => {
    await relayAppend('project:43', ev('a'));
    await diskLoad('project:43');
    _resetRelayLogs();
    await relayEnsureHydrated('project:43');

    expect(await relayAppend('project:43', ev('a'))).toMatchObject({ ok: true, seq: 1, deduped: true });
    expect(await relayAppend('project:43', ev('c', ['a']))).toMatchObject({ ok: true, seq: 2, deduped: false });
  });

  it('a line written twice (two colours up at once) reloads once', async () => {
    await relayAppend('project:43', ev('a'));
    await diskAppend('project:43', { event: ev('a') });
    _resetRelayLogs();
    await relayEnsureHydrated('project:43');
    expect(relayRead('project:43').envelopes).toHaveLength(1);
  });

  it('a torn last line is skipped, the rest survives', async () => {
    await relayAppend('project:43', ev('a'));
    await diskLoad('project:43');
    const file = join(dir, encodeURIComponent('project:43') + '.jsonl');
    await appendFile(file, '{"event":{"id":"b"', 'utf8');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    _resetRelayLogs();
    await relayEnsureHydrated('project:43');
    expect(relayRead('project:43').envelopes.map((e) => e.event?.id)).toEqual(['a']);
    warn.mockRestore();
  });

  it('spaces get separate files whose names cannot leave the directory', async () => {
    await relayAppend('project:43', ev('a'));
    await relayAppend('vault:43', ev('v'));
    await diskLoad('project:43');
    await diskLoad('vault:43');
    expect((await readdir(dir)).sort()).toEqual(['project%3A43.jsonl', 'vault%3A43.jsonl']);
    const line = JSON.parse((await readFile(join(dir, 'project%3A43.jsonl'), 'utf8')).trim());
    expect(line.event.id).toBe('a');
  });

  it('off (no dir): memory-only, nothing written, nothing reloaded', async () => {
    _setRelayStateDir(null);
    await relayAppend('project:43', ev('a'));
    _resetRelayLogs();
    await relayEnsureHydrated('project:43');
    expect(relayRead('project:43').latestSeq).toBe(0);
    expect(await readdir(dir)).toEqual([]);
  });
});
