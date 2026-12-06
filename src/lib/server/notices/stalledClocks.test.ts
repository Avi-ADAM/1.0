import { beforeEach, describe, expect, it } from 'vitest';
import { RELOG_MS, STALLED_TAG, reportStalledClocks, resetStalledLog } from './stalledClocks';
import { hubFeedNotice } from '$lib/notices/hub';
import type { HubFeedItem } from '$lib/digest/hubSummary';

const NOW = Date.parse('2026-12-06T12:00:00Z');
const HOUR = 3_600_000;

const item = (over: Partial<HubFeedItem> = {}): HubFeedItem => ({
  id: '10',
  type: 'hachla',
  title: '',
  projectId: '46',
  projectName: 'Site',
  urgent: false,
  deadline: new Date(NOW - 30 * HOUR).toISOString(),
  clockRuns: false,
  clockStalled: true,
  groupId: null,
  createdAt: null,
  ...over
});

describe('reportStalledClocks (PLAN_CONVERSION_FUNNEL C1.4)', () => {
  beforeEach(() => resetStalledLog());

  it('writes one tagged JSON line per stuck item, with how late it is', () => {
    const lines: string[] = [];
    const n = reportStalledClocks([hubFeedNotice(item())], 'hub:service', NOW, (l) => lines.push(l));
    expect(n).toBe(1);
    expect(lines[0].startsWith(`${STALLED_TAG} `)).toBe(true);
    expect(JSON.parse(lines[0].slice(STALLED_TAG.length + 1))).toEqual({
      subject: 'decision:10',
      kind: 'hachla',
      where: 'rikma:46',
      deadline: new Date(NOW - 30 * HOUR).toISOString(),
      hoursLate: 30,
      source: 'hub:service'
    });
  });

  it('says nothing about an item that is not stuck', () => {
    const lines: string[] = [];
    reportStalledClocks([hubFeedNotice(item({ clockStalled: false }))], 'x', NOW, (l) => lines.push(l));
    expect(lines).toEqual([]);
  });

  it('writes the same item once per window, however many members read it', () => {
    const lines: string[] = [];
    const list = [hubFeedNotice(item())];
    reportStalledClocks(list, 'a', NOW, (l) => lines.push(l));
    reportStalledClocks(list, 'b', NOW + HOUR, (l) => lines.push(l));
    expect(lines).toHaveLength(1);
    reportStalledClocks(list, 'c', NOW + RELOG_MS, (l) => lines.push(l));
    expect(lines).toHaveLength(2);
  });

  it('never throws, whatever it is handed', () => {
    expect(reportStalledClocks(null, 'x', NOW)).toBe(0);
    expect(reportStalledClocks([null as any, { stalled: true } as any], 'x', NOW, () => {})).toBe(0);
    expect(
      reportStalledClocks([hubFeedNotice(item())], 'x', NOW, () => {
        throw new Error('log down');
      })
    ).toBe(0);
  });
});
