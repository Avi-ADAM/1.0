import { describe, expect, it } from 'vitest';
import { createLimiter } from './limit';

const tick = () => new Promise((r) => setTimeout(r, 0));

describe('createLimiter', () => {
  it('never runs more than max at once, and keeps the order', async () => {
    const run = createLimiter(2);
    let now = 0;
    let most = 0;
    const started: number[] = [];
    const out = await Promise.all(
      [0, 1, 2, 3, 4, 5].map((n) =>
        run(async () => {
          started.push(n);
          most = Math.max(most, ++now);
          await tick();
          now -= 1;
          return n * 10;
        })
      )
    );
    expect(most).toBe(2);
    expect(started).toEqual([0, 1, 2, 3, 4, 5]);
    expect(out).toEqual([0, 10, 20, 30, 40, 50]);
  });

  it('a failure reaches its caller and does not block the line', async () => {
    const run = createLimiter(1);
    const bad = run(async () => {
      throw new Error('no');
    });
    const good = run(async () => 'yes');
    await expect(bad).rejects.toThrow('no');
    await expect(good).resolves.toBe('yes');
    await expect(run(async () => 'again')).resolves.toBe('again');
  });
});
