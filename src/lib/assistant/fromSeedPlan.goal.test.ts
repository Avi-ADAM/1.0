import { describe, expect, it } from 'vitest';
import { seedPlanToBlueprint, boardItemsToBlueprint, type SeedBoardLike } from './fromSeedPlan.js';

const heyy = {
  name: 'Heyy',
  desc: 'AI Employees for businesses.',
  forWhom: 'Automation and digital agencies whose clients pay people to answer customers.'
};

const boards = [
  {
    title: 'Partner offer',
    items: [
      { kind: 'mission', name: 'Agency partner, UK', holder: 'open', nhours: 10 },
      { kind: 'mission', name: 'Integration development', holder: 'me', nhours: 60 },
      { kind: 'mission', name: 'Partner onboarding kit', nhours: 12 },
      { kind: 'resource', name: 'Cloud hosting', holder: 'me' },
      { kind: 'product', name: 'Partner programme', keywords: ['white label chatbot'] }
    ]
  }
] as unknown as SeedBoardLike[];

const holders = (bp: ReturnType<typeof seedPlanToBlueprint>) =>
  Object.fromEntries([...bp!.missions, ...bp!.resources].map((r) => [r.name, r.holder]));

describe('seedPlanToBlueprint — holder per row and the owner goal', () => {
  it('keeps the holder the planner chose on each row', () => {
    const h = holders(seedPlanToBlueprint(heyy, boards, { goal: 'customers' }));
    expect(h['Agency partner, UK']).toBe('open');
    expect(h['Integration development']).toBe('me');
    expect(h['Cloud hosting']).toBe('me');
  });

  it('a row without a holder opens when the owner came for partners or a team', () => {
    expect(holders(seedPlanToBlueprint(heyy, boards, { goal: 'partners' }))['Partner onboarding kit']).toBe('open');
    expect(holders(seedPlanToBlueprint(heyy, boards, { goal: 'team' }))['Partner onboarding kit']).toBe('open');
  });

  it('…and stays the owner’s own otherwise, as before', () => {
    expect(holders(seedPlanToBlueprint(heyy, boards, { goal: 'customers' }))['Partner onboarding kit']).toBe('me');
    expect(holders(seedPlanToBlueprint(heyy, boards))['Partner onboarding kit']).toBe('me');
  });

  it('who it is for becomes descripFor', () => {
    expect(seedPlanToBlueprint(heyy, boards)!.fields.descripFor).toBe(heyy.forWhom);
    const { forWhom: _, ...bare } = heyy;
    expect(seedPlanToBlueprint(bare, boards)!.fields.descripFor).toBeUndefined();
  });

  it('a board row keeps a holder saved in its spec', () => {
    const out = boardItemsToBlueprint(
      [
        { id: 1, attributes: { kind: 'mission', name: 'Mine', spec: { holder: 'me' } } },
        { id: 2, attributes: { kind: 'mission', name: 'Theirs', spec: {} } }
      ],
      { name: 'Heyy' }
    )!;
    expect(out.blueprint.missions.map((m) => m.holder)).toEqual(['me', 'open']);
  });
});
