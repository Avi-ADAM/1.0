import { describe, expect, it } from 'vitest';
import {
  isCounterable,
  keepTerms,
  normalizeTerms,
  sameTerms,
  shapeOf,
  termsFromDecision,
  termsToDecisionVars
} from './terms';

// N3 (docs/inprogress/PLAN_NEGOTIATION_EVERYWHERE.md): address, look, playbook and an
// uploaded logo are answered with another version, never a "no".
describe('N3 kinds', () => {
  it('are counterable', () => {
    for (const k of ['address', 'look', 'playbook', 'pic']) expect(isCounterable(k)).toBe(true);
    expect(isCounterable('event')).toBe(false);
    expect(isCounterable('splitRule')).toBe(false);
  });

  describe('address', () => {
    it('reads, keeps and writes the slug', () => {
      expect(shapeOf('address')).toBe('slug');
      expect(termsFromDecision('address', { newSlug: 'bees' })).toEqual({ text: 'bees' });
      expect(keepTerms('address', { slug: 'honey' })).toEqual({ text: 'honey' });
      expect(keepTerms('address', {})).toEqual({ text: '' });
      expect(termsToDecisionVars('address', { text: 'bees' })).toEqual({ newSlug: 'bees' });
    });
    it('normalizes a valid address and refuses a malformed one', () => {
      expect(normalizeTerms('address', { text: ' Bee-Hive ' })).toEqual({ text: 'bee-hive' });
      expect(normalizeTerms('address', { text: '12345' })).toBeNull();
      expect(normalizeTerms('address', { text: '' })).toBeNull();
      expect(normalizeTerms('address', {})).toBeNull();
    });
  });

  describe('playbook', () => {
    it('keeps the text of the doc the decision points at', () => {
      expect(shapeOf('playbook')).toBe('plainLong');
      const d = { newPlaybook: 'new', playbookDoc: { data: { attributes: { body: 'old' } } } };
      expect(termsFromDecision('playbook', d)).toEqual({ text: 'new' });
      expect(keepTerms('playbook', {}, d)).toEqual({ text: 'old' });
      expect(keepTerms('playbook', {})).toEqual({ text: '' });
      expect(termsToDecisionVars('playbook', { text: 'x' })).toEqual({ newPlaybook: 'x' });
    });
    it('takes plain text, trimmed, within the cap', () => {
      expect(normalizeTerms('playbook', { text: '  # rules  ' })).toEqual({ text: '# rules' });
      expect(normalizeTerms('playbook', { text: 'x'.repeat(60001) })).toBeNull();
    });
  });

  describe('look', () => {
    const look = { focus: 'shop', style: { hue: 10 } };
    it('is answered with "keep" only', () => {
      expect(shapeOf('look')).toBe('look');
      expect(normalizeTerms('look', { look })).toBeNull();
      expect(keepTerms('look', { look })).toEqual({ look });
      expect(keepTerms('look', {})).toEqual({ look: null });
    });
    it('writes the kept look, including back to the classic page', () => {
      expect(termsFromDecision('look', { newLook: look })).toEqual({ look });
      expect(termsToDecisionVars('look', { look: null })).toEqual({ newLook: null });
      expect(sameTerms(keepTerms('look', { look }), termsFromDecision('look', { newLook: look }))).toBe(true);
    });
  });

  describe('pic', () => {
    it('takes an uploaded file id', () => {
      expect(normalizeTerms('pic', { picId: '77' })).toEqual({ picId: '77' });
      expect(normalizeTerms('pic', { picId: 'x' })).toBeNull();
      expect(termsToDecisionVars('pic', { picId: '77' })).toEqual({ newpic: '77' });
    });
  });
});
