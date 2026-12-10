import { describe, it, expect, beforeEach } from 'vitest';
import { shapeFitProfile, rescore } from './fit';
import { ingestOpportunities, listOpportunities, resetReadiness, type Exec } from './ingest';

const PROFILE_DATA = {
  usersPermissionsUser: {
    data: {
      id: '7',
      attributes: {
        skills: { data: [{ attributes: { skillName: 'עיצוב', localizations: { data: [{ attributes: { skillName: 'Design' } }] } } }] },
        tafkidims: { data: [{ attributes: { roleDescription: 'Baker', localizations: { data: [] } } }] }
      }
    }
  },
  discoveryPrefs: { data: [{ attributes: { seeking: 'bakery partner', offering: null, compensationAccept: ['equity', 'bogus'] } }] }
};

beforeEach(() => resetReadiness());

describe('shapeFitProfile', () => {
  it('collects skill and role names in every locale, the brief, and known payment shapes', () => {
    expect(shapeFitProfile(PROFILE_DATA)).toEqual({
      skills: ['עיצוב', 'Design', 'Baker'],
      brief: 'bakery partner',
      accept: ['equity']
    });
  });
  it('no user, no profile', () => {
    expect(shapeFitProfile({})).toBeNull();
  });
});

function exec(rows: any[] = [], profile: any = PROFILE_DATA) {
  const calls: { qid: string; v: any }[] = [];
  const fn: Exec = async (qid, v) => {
    calls.push({ qid, v });
    switch (qid) {
      case 'opportunitiesSchema': return { data: { opportunities: { data: [] } } };
      case 'opportunityFitProfile': return { data: profile };
      case 'opportunityCountSince': return { data: { opportunities: { meta: { pagination: { total: 0 } } } } };
      case 'opportunityByKeys': return { data: { opportunities: { data: [] } } };
      case 'opportunityCreate': return { data: { createOpportunity: { data: { id: '100' } } } };
      case 'opportunityUpdate': return { data: { updateOpportunity: { data: { id: v.id } } } };
      case 'myOpportunities': return { data: { opportunities: { data: rows } } };
    }
    throw new Error('unexpected ' + qid);
  };
  return { fn, calls };
}

describe('scoring on the way in and on the way out', () => {
  it('a new item is stored with its fit', async () => {
    const { fn, calls } = exec();
    await ingestOpportunities('7', [{ title: 'Design for a bakery', excerpt: 'equity offered' }], { source: 'mcp' }, fn);
    const data = calls.find((c) => c.qid === 'opportunityCreate')!.v.data;
    expect(data.fitScore).toBeGreaterThan(0);
    expect(data.fitReasons.skills).toEqual(['Design']);
    expect(data.fitReasons.words).toContain('bakery');
    expect(data.fitReasons.compensation).toBe('match');
  });

  it('without a profile the item is still stored, unscored', async () => {
    const { fn, calls } = exec([], {});
    const r = await ingestOpportunities('7', [{ title: 'Anything' }], { source: 'mcp' }, fn);
    expect(r.ok && r.created).toBe(1);
    expect(calls.find((c) => c.qid === 'opportunityCreate')!.v.data.fitScore).toBeUndefined();
  });

  it('the box comes back best first, and only changed fits are written', async () => {
    const row = (id: string, title: string, fitScore: number | null, fitReasons: any = null, reasonText: string | null = null) => ({
      id, attributes: { title, summary: '', trust: 'self', status: 'new', skillWords: [], compensation: 'unknown', fitScore, fitReasons, reasonText }
    });
    const unchanged = { skills: [], words: [], compensation: null };
    const { fn, calls } = exec([
      row('1', 'Something else', 0, unchanged),
      row('2', 'Design job', 5, unchanged, 'old reason')
    ]);
    const r = await listOpportunities('7', 10, fn);
    expect(r.ok && r.rows.map((x) => x.id)).toEqual(['2', '1']);
    const writes = calls.filter((c) => c.qid === 'opportunityUpdate');
    expect(writes.map((w) => w.v.id)).toEqual(['2']);
    // The score moved, so the explanation written for the old one is dropped.
    expect(writes[0].v.data.reasonText).toBeNull();
    expect(r.ok && r.rows[0].reason).toBeNull();
  });

  it('rescore keeps the reason when only the words changed, not the score', async () => {
    const { fn } = exec();
    const out = await rescore(
      [{ id: '9', title: 'x', summary: '', skills: [], compensation: 'unknown', trust: 'self', fitScore: 0, fit: { skills: ['old'], words: [], compensation: null }, reason: 'kept' }],
      { skills: [], brief: '', accept: [] },
      fn
    );
    expect(out[0].reason).toBe('kept');
  });
});
