import { describe, it, expect } from 'vitest';
import { createSyncRunner, resumeSeq } from './syncRunner';

/** A relay of `latest` events; a round pulls what is there when it starts. */
function setup() {
  let latest = 1, have = 0, rounds = 0;
  const gates: (() => void)[] = [];
  const runner = createSyncRunner(async () => {
    rounds++;
    const pulled = latest;
    await new Promise<void>((r) => gates.push(r));
    have = pulled;
    return true;
  });
  return { runner, push: () => latest++, finish: () => gates.shift()!(), get have() { return have; }, get rounds() { return rounds; } };
}

describe('createSyncRunner', () => {
  it('news that arrives during a round gets a round of its own', async () => {
    const s = setup();
    const first = s.runner.run();
    s.push();
    const woken = [s.runner.runFresh(), s.runner.runFresh()];
    s.finish();
    await first;
    expect(s.have).toBe(1);
    await Promise.resolve();
    s.finish();
    await Promise.all(woken);
    expect(s.have).toBe(2);
    expect(s.rounds).toBe(2);
  });

  it('run joins the round in flight, and an idle runFresh starts one', async () => {
    const s = setup();
    const a = s.runner.runFresh();
    const b = s.runner.run();
    s.finish();
    await Promise.all([a, b]);
    expect(s.rounds).toBe(1);
  });

  it('a round that throws does not block the next', async () => {
    let n = 0;
    const r = createSyncRunner(async () => { if (n++ === 0) throw new Error('down'); return true; });
    const first = r.run();
    const fresh = r.runFresh();
    await expect(first).rejects.toThrow('down');
    expect(await fresh).toBe(true);
  });
});

describe('resumeSeq', () => {
  it('resumes where the last round ended', () => {
    expect(resumeSeq({ seq: 40, held: 12 }, 12)).toBe(40);
    expect(resumeSeq({ seq: 40, held: 12 }, 15)).toBe(40); // signed since
    expect(resumeSeq({ seq: 40 }, 3)).toBe(40); // saved before positions carried a count
    expect(resumeSeq(undefined, 0)).toBe(0);
  });

  it('events went missing (cleared at sign-out mid-round): pull everything', () => {
    expect(resumeSeq({ seq: 40, held: 12 }, 0)).toBe(0);
    expect(resumeSeq({ seq: 40, held: 12 }, 11)).toBe(0);
  });
});
