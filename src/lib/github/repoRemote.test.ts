import { describe, it, expect } from 'vitest';
import { parseRepoRemote, sameRepo, githublinkNames, rikmasForRepo } from './repoRemote';

describe('parseRepoRemote', () => {
  const want = { owner: 'babay', name: 'one-lev' };
  it.each([
    'https://github.com/babay/one-lev.git',
    'https://github.com/babay/one-lev',
    'https://github.com/babay/one-lev/',
    'https://www.github.com/babay/one-lev/tree/main/src',
    'git@github.com:babay/one-lev.git',
    'ssh://git@github.com/babay/one-lev.git',
    'github.com/babay/one-lev',
    'babay/one-lev',
    '  https://github.com/babay/one-lev.git\n'
  ])('%s', (s) => {
    expect(parseRepoRemote(s)).toEqual(want);
  });

  it('keeps dots in a repository name', () => {
    expect(parseRepoRemote('git@github.com:o/1.0main.git')).toEqual({ owner: 'o', name: '1.0main' });
  });

  it.each(['', 'https://gitlab.com/o/r', 'git@gitlab.com:o/r.git', 'https://github.com/o', 'not a url', null, 7])(
    'rejects %s',
    (s) => {
      expect(parseRepoRemote(s)).toBeNull();
    }
  );
});

describe('githublinkNames', () => {
  const repo = { owner: 'O', name: 'R' };
  it('matches case-insensitively', () => {
    expect(githublinkNames('https://github.com/o/r', repo)).toBe(true);
    expect(sameRepo({ owner: 'o', name: 'r' }, repo)).toBe(true);
  });
  it('does not match a longer name that starts the same', () => {
    expect(githublinkNames('https://github.com/o/r-old', repo)).toBe(false);
  });
  it('finds the repository among several links', () => {
    expect(githublinkNames('https://github.com/o/x, https://github.com/o/r', repo)).toBe(true);
  });
  it('a user or org page names no repository', () => {
    expect(githublinkNames('https://github.com/o', repo)).toBe(false);
    expect(githublinkNames(null, repo)).toBe(false);
  });
});

describe('rikmasForRepo', () => {
  const repo = { owner: 'o', name: 'r' };
  it('a connected repository wins over a githublink on the same rikma', () => {
    const got = rikmasForRepo(
      repo,
      [{ projectId: '1', projectName: 'A', owner: 'O', name: 'R' }],
      [
        { projectId: '1', projectName: 'A', githublink: 'https://github.com/o/r' },
        { projectId: '2', projectName: 'B', githublink: 'github.com/o/r' },
        { projectId: '3', projectName: 'C', githublink: 'github.com/o/r2' }
      ]
    );
    expect(got).toEqual([
      { projectId: '1', projectName: 'A', via: 'connectedRepo' },
      { projectId: '2', projectName: 'B', via: 'githublink' }
    ]);
  });
});
