import { describe, expect, it } from 'vitest';
import { baseAfterRound, carryRisk, riskPart, storedBase } from './riskRate';

const agreed = { perhour: 200, baseRate: 100 };

describe('riskPart', () => {
  it('is what the value holds above the base', () => {
    expect(riskPart(200, 100)).toBe(100);
    expect(riskPart('200.1', '100')).toBe(100.1);
    expect(riskPart(200, 0)).toBe(200);
  });

  it('is nothing for a mission that never agreed on one', () => {
    for (const base of [null, undefined, '', 200, 250, -5, 'x']) expect(riskPart(200, base)).toBe(0);
    expect(riskPart(null, 100)).toBe(0);
  });
});

describe('storedBase', () => {
  it('keeps a real base and drops one that says nothing', () => {
    expect(storedBase(200, 100)).toBe(100);
    expect(storedBase(200, 200)).toBeNull();
    expect(storedBase(200, null)).toBeNull();
  });
});

describe('carryRisk', () => {
  it('keeps the sum agreed for the risk when only the value moves', () => {
    expect(carryRisk(agreed, 250)).toBe(150);
    expect(carryRisk(agreed, 120)).toBe(20);
    expect(carryRisk(agreed, 80)).toBeNull();
    expect(carryRisk({ perhour: 200 }, 250)).toBeNull();
  });
});

describe('baseAfterRound', () => {
  it('takes the round that names a base', () => {
    expect(baseAfterRound(agreed, { perhour: 150, baseRate: 100 })).toBe(100);
    expect(baseAfterRound({ perhour: 100 }, { perhour: 150, baseRate: 100 })).toBe(100);
    // The same value, split differently.
    expect(baseAfterRound(agreed, { baseRate: 160 })).toBe(160);
  });

  it('takes the premium off when the round says the whole value is base', () => {
    expect(baseAfterRound(agreed, { perhour: 100, baseRate: 100 })).toBeNull();
  });

  it('keeps the premium through a round that did not mention it', () => {
    expect(baseAfterRound(agreed, { perhour: 250 })).toBe(150);
    expect(baseAfterRound(agreed, {})).toBe(100);
    expect(baseAfterRound(agreed, null)).toBe(100);
    expect(baseAfterRound({ perhour: 200 }, { perhour: 250 })).toBeNull();
  });
});
