import { describe, expect, it } from 'vitest';
import { Enum_Decision_Kind } from '../../generated/graphql';
import { DECISION_KIND_SCOPE, needsPartnerSigners, scopeOf } from './decisionScope';

describe('decisionScope', () => {
  it('every Decision kind in the generated schema is classified', () => {
    const unclassified = Object.values(Enum_Decision_Kind).filter((k) => !(k in DECISION_KIND_SCOPE));
    // A new `kind` must say here whether partner rikmas' members sign it
    // (docs/inprogress/PLAN_RIKMA_AS_PARTNER.md §2.1).
    expect(unclassified).toEqual([]);
  });

  it('value decisions need partner signers; internal and bilateral do not', () => {
    expect(needsPartnerSigners('editObject')).toBe(true);
    expect(needsPartnerSigners('rikmaStake')).toBe(true);
    expect(needsPartnerSigners('finiapruval')).toBe(true);
    expect(needsPartnerSigners('name')).toBe(false);
    expect(needsPartnerSigners('saleClaim')).toBe(false);
  });

  it('an unknown kind falls on the safe side', () => {
    expect(scopeOf('somethingNew')).toBe('value');
    expect(scopeOf(null)).toBe('value');
  });
});
