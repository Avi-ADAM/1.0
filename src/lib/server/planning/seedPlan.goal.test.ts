import { describe, expect, it, vi } from 'vitest';
import { generateSeedPlan } from './seedPlan';
import { normalizePlannedRow } from './expandAgent';
import { pickImportGoal } from '$lib/onboard/importGoal.js';

const text = 'Heyy gives your business AI Employees. Partners earn 50% of every client they bring, every month.';

async function systemFor(options: Parameters<typeof generateSeedPlan>[2]) {
  const generate = vi.fn(async () => '{"boards":[]}');
  await generateSeedPlan(text, generate, options);
  return (generate.mock.calls[0] as unknown[])[0] as string;
}

describe('seed plan — what the owner came for', () => {
  it('a partner-seeking owner gets the partner offer first, not the backlog', async () => {
    const system = await systemFor({ goal: 'partners' });
    expect(system).toContain('What the owner came for: PARTNERS');
    expect(system).toContain('never invent one');
  });

  it('without a goal the plan says so, and every prompt asks for a holder', async () => {
    const system = await systemFor({});
    expect(system).toContain('What the owner came for: not stated');
    expect(system).toContain('"holder": "me" | "open"');
  });

  it('writes in the reviewer’s language when told it, otherwise follows the source', async () => {
    expect(await systemFor({ lang: 'Hebrew (עברית)' })).toContain('Write every name, descrip and rationale in Hebrew (עברית)');
    expect(await systemFor({})).toContain('Answer in the same language the rikma');
  });
});

describe('holder on a planned row', () => {
  it('is kept on missions and resources, dropped elsewhere and when junk', () => {
    expect(normalizePlannedRow({ kind: 'mission', name: 'a', holder: 'open' })?.holder).toBe('open');
    expect(normalizePlannedRow({ kind: 'resource', name: 'b', holder: 'me' })?.holder).toBe('me');
    expect(normalizePlannedRow({ kind: 'product', name: 'c', holder: 'me' })).not.toHaveProperty('holder');
    expect(normalizePlannedRow({ kind: 'mission', name: 'd', holder: 'boss' })).not.toHaveProperty('holder');
  });
});

describe('pickImportGoal', () => {
  it('accepts the four goals and nothing else', () => {
    expect(pickImportGoal('partners')).toBe('partners');
    expect(pickImportGoal('TEAM')).toBe('team');
    expect(pickImportGoal('admin')).toBe('unsure');
    expect(pickImportGoal(undefined)).toBe('unsure');
  });
});
