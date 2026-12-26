import { describe, expect, it } from 'vitest';
import { isHiddenRow, isHiddenVocab } from './vocabHidden.js';

describe('hidden catalog names', () => {
    it('knows a name as it was typed, stray spaces included', () => {
        expect(isHiddenVocab(' bore')).toBe(true);
        expect(isHiddenVocab('סמים ')).toBe(true);
        expect(isHiddenVocab('Design')).toBe(false);
        expect(isHiddenVocab(undefined)).toBe(false);
    });

    it('goes by what was typed even when the row already reads in another language', () => {
        expect(isHiddenRow({ attributes: { skillName: 'לשעמם', baseName: ' bore' } }, 'skillName')).toBe(true);
        expect(isHiddenRow({ attributes: { valueName: 'סבתא שלי' } }, 'valueName')).toBe(true);
        expect(isHiddenRow({ attributes: { valueName: 'Love' } }, 'valueName')).toBe(false);
        expect(isHiddenRow(null, 'valueName')).toBe(false);
    });
});
