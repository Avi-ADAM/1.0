// The clock of a forgotten timer: due and unanswered stops the timer it hangs on,
// and one whose date was pushed since this run read it stays open.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const sendToAdmin = vi.fn();
const mature = vi.fn();

vi.mock('$env/dynamic/private', () => ({ env: { ADMINMONTHER: 'test' } }));
vi.mock('$lib/server/sendToAdmin.js', () => ({ SendToAdmin: (...a: unknown[]) => sendToAdmin(...a) }));
vi.mock('$lib/server/timers/forgotten', () => ({ matureTimerClock: (...a: unknown[]) => mature(...a) }));

const { GET } = await import('./+server.js');

const due = {
  data: {
    timegramas: {
      data: [{ id: '90', attributes: { whatami: 'timer', date: new Date(Date.now() - 1000).toISOString(), timer: { data: { id: '7' } } } }],
    },
  },
};
const closed = () => sendToAdmin.mock.calls.filter(([q]) => String(q).includes('updateTimegrama'));

describe('timegrama run: a forgotten timer', () => {
  beforeEach(() => {
    sendToAdmin.mockReset();
    mature.mockReset();
    sendToAdmin.mockImplementation(async (q: string) => (/timegramas\s*\(/.test(String(q)) ? due : { data: {} }));
  });

  it('stops the timer the clock hangs on, and closes the clock', async () => {
    mature.mockResolvedValue('stopped');
    await GET({ fetch } as any);
    expect(mature.mock.calls.map((c) => c[1])).toEqual(['7']);
    expect(closed()).toHaveLength(1);
  });

  it('leaves the clock open when its date was pushed, or when the stop failed', async () => {
    mature.mockResolvedValueOnce('moved');
    await GET({ fetch } as any);
    mature.mockRejectedValueOnce(new Error('down'));
    await GET({ fetch } as any);
    expect(mature).toHaveBeenCalledTimes(2);
    expect(closed()).toHaveLength(0);
  });
});
