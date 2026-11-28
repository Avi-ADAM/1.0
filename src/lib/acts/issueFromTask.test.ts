import { describe, it, expect } from 'vitest';
import { issueFromTask, issueProblem } from './issueFromTask';
import { formatBug } from './bugReport';

const url = 'https://www.1lev1.com/moach/80/acts/5';

describe('issueFromTask', () => {
  it('writes a bug as its three parts and links back to the task', () => {
    const { title, body } = issueFromTask({
      id: '5',
      name: 'Pay button dead on mobile',
      description: formatBug({ happened: 'nothing happens', expected: 'payment opens', where: 'checkout, iPhone' }),
      url
    });
    expect(title).toBe('Pay button dead on mobile');
    expect(body).toContain('**What happened**\n\nnothing happens');
    expect(body).toContain('**Where**\n\ncheckout, iPhone');
    expect(body).not.toContain('[1lev1:bug]');
    expect(body).toContain(`(${url})`);
  });

  it('keeps an ordinary description as it is', () => {
    expect(issueFromTask({ id: '5', name: 'x', description: 'do the thing', url }).body.startsWith('do the thing')).toBe(true);
  });
});

describe('issueProblem', () => {
  it('refuses another rikma’s task and one already linked', () => {
    expect(issueProblem({ externalId: null, projectId: '81' }, '80')).toMatch(/No such task/);
    expect(issueProblem({ externalId: 'gh:1#2', projectId: '80' }, '80')).toMatch(/already linked/);
    expect(issueProblem({ externalId: null, projectId: '80' }, '80')).toBeNull();
  });
});
