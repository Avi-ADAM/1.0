import { describe, expect, it, vi } from 'vitest';
import { rikmasWithout } from './installs';

const row = (pid: string, pluginKey: string, state: string) => ({
  attributes: { pluginKey, state, project: { data: { id: pid } } }
});

describe('rikmasWithout', () => {
  it('names only the rikmas that put this tool away, in one read', async () => {
    const run = vi.fn(async () => ({
      data: {
        pluginInstalls: {
          data: [row('1', 'stipend', 'removed'), row('2', 'stipend', 'active'), row('3', 'gantt', 'removed')]
        }
      }
    }));
    expect(await rikmasWithout(run, 'u1', 'stipend')).toEqual(['1']);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('hides nothing when it cannot be read', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await rikmasWithout(async () => ({ data: null }), 'u1', 'stipend')).toEqual([]);
    expect(await rikmasWithout(() => Promise.reject(new Error('down')), 'u1', 'stipend')).toEqual([]);
  });
});
