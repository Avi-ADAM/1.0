import { describe, expect, it } from 'vitest';
import { byAttention, customerCounts, CUSTOMER_STAGES, CUSTOMER_VIEWS, inCustomerView, isCustomerView } from './customers';
import { activityKey, prospectHref, stageKey } from './labels';
import { cleanInput, newProspect, setStage, summarize } from './prospect';
import en from '$lib/translations/en/growth.json';

const NOW = '2026-12-15T10:00:00.000Z';
const T = Date.parse(NOW);

function row(name: string, stage: any, followUpAt: string | null = null) {
  const c = cleanInput({ name }, 'u', NOW);
  if (!c.ok) throw new Error();
  const p = newProspect(c.value, [], 'u', NOW, name);
  return summarize({ ...(stage === 'discovered' ? p : setStage(p, stage, 'u', NOW)), followUpAt });
}

describe('customer list views', () => {
  it('every stage has exactly one step, besides "all" and due follow-ups', () => {
    for (const s of CUSTOMER_STAGES) {
      const steps = CUSTOMER_VIEWS.filter((v) => v !== 'all' && v !== 'followups' && inCustomerView(row('x', s), v, T));
      expect(steps, s).toHaveLength(1);
    }
  });

  it('counts and puts what waits for a person first', () => {
    const rows = [row('closed', 'declined'), row('new', 'discovered'), row('approve', 'awaitingApproval'), row('answer', 'interested'), row('due', 'invitationSent', '2026-12-14T00:00:00.000Z')];
    expect(customerCounts(rows, T)).toMatchObject({ all: 5, prepare: 1, approve: 1, sent: 1, followups: 1, interested: 1, closed: 1, customers: 0 });
    expect(byAttention(rows, T).map((r) => r.name)).toEqual(['due', 'answer', 'approve', 'new', 'closed']);
    expect(isCustomerView('nope')).toBe(false);
  });
});

describe('labels', () => {
  it('have words for every customer stage and view', () => {
    for (const s of CUSTOMER_STAGES) expect((en.customers.stage as any)[s], s).toBeTruthy();
    for (const v of CUSTOMER_VIEWS) expect((en.customers.view as any)[v], v).toBeTruthy();
  });

  it('follow the list the record is on', () => {
    expect(stageKey('joined', '20')).toBe('growth.customers.stage.joined');
    expect(stageKey('joined', null)).toBe('growth.stage.joined');
    expect(stageKey('onboardingStarted', '20')).toBe('growth.stage.onboardingStarted');
    expect(activityKey('outreachApproved', '20')).toBe('growth.customers.activity.outreachApproved');
    expect(activityKey('note', '20')).toBe('growth.activity.note');
    expect(prospectHref('p1', '20')).toBe('/moach/20/prospects/p1');
    expect(prospectHref('p1', null)).toBe('/growth/b/p1');
  });
});
