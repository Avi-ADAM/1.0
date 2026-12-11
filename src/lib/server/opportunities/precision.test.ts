import { describe, it, expect } from 'vitest';
import { buildPrecisionReport, runPrecisionReport } from './precision';

describe('buildPrecisionReport', () => {
  it('splits by signal and states the share that did not fit', () => {
    const r = buildPrecisionReport(
      [
        { fitScore: 80, feedback: 'relevant', reasons: { skills: ['Figma'], words: [], compensation: 'match' } },
        { fitScore: 60, feedback: 'notRelevant', reasons: { skills: ['Figma'], words: [], compensation: null } },
        { fitScore: 16, feedback: 'relevant', reasons: { skills: [], words: ['bakery'], compensation: null } },
        { fitScore: 0, feedback: 'notRelevant', reasons: { skills: [], words: [], compensation: 'mismatch' } },
        { fitScore: 40, feedback: null, reasons: null }
      ],
      '2026-12-03T00:00:00.000Z'
    );
    expect(r.rated).toBe(4);
    expect(r.notRelevantShare).toBe(0.5);
    expect(r.signals.skill).toEqual({ rated: 2, relevant: 1, precision: 0.5 });
    expect(r.signals.wordsOnly).toEqual({ rated: 1, relevant: 1, precision: 1 });
    expect(r.signals.nothing.rated).toBe(1);
    expect(r.signals.compensationMismatch).toEqual({ rated: 1, relevant: 0, precision: 0 });
  });
});

describe('runPrecisionReport', () => {
  it('pages through the week and carries no text', async () => {
    const pages = [
      Array.from({ length: 100 }, () => ({ attributes: { fitScore: 50, feedback: 'relevant', fitReasons: { skills: ['x'] } } })),
      [{ attributes: { fitScore: 10, feedback: 'notRelevant', fitReasons: null } }]
    ];
    const starts: number[] = [];
    const r = await runPrecisionReport(async (_q, v: any) => {
      starts.push(v.start);
      const data = pages[v.start / 100] ?? [];
      return { data: { opportunities: { data, meta: { pagination: { total: 101 } } } } };
    }, Date.parse('2026-12-10T00:00:00Z'));
    expect(starts).toEqual([0, 100]);
    expect(r.rated).toBe(101);
    expect(r.since).toBe('2026-12-03T00:00:00.000Z');
    expect(JSON.stringify(r)).not.toMatch(/title|summary/);
  });
});
