import { describe, it, expect } from 'vitest';
import { get } from 'svelte/store';
import { candidacyFrom, promptOpening, openingPrompt } from './openingPrompt';

describe('candidacyFrom', () => {
  it('reads a new Ask', () => {
    expect(candidacyFrom({ success: true, data: { askId: 5 } })).toEqual({ kind: 'ask', id: '5' });
  });
  it('reads a new Askm', () => {
    expect(candidacyFrom({ success: true, data: { askmId: '8', autoFinalized: false } })).toEqual({ kind: 'askm', id: '8' });
  });
  it('is none when nothing new stands', () => {
    expect(candidacyFrom({ success: false, data: { askId: 1 } })).toBeNull();
    expect(candidacyFrom({ success: true, data: { askId: 1, alreadyApplied: true } })).toBeNull();
    expect(candidacyFrom({ success: true, data: { mesimabetahalichId: 3, solo: true } })).toBeNull();
    expect(candidacyFrom({ success: true, data: { askmId: 2, autoFinalized: true } })).toBeNull();
    expect(candidacyFrom({ success: true, data: { ratsonProposalId: 4 } })).toBeNull();
  });
});

describe('promptOpening', () => {
  it('opens the dialog with the candidacy and its labels', () => {
    openingPrompt.set(null);
    expect(promptOpening({ success: true, data: { askId: '9' } }, { name: 'Logo' })).toBe(true);
    expect(get(openingPrompt)).toEqual({ kind: 'ask', id: '9', name: 'Logo' });
  });
  it('leaves it closed otherwise', () => {
    openingPrompt.set(null);
    expect(promptOpening({ success: true, data: { solo: true } })).toBe(false);
    expect(get(openingPrompt)).toBeNull();
  });
});
