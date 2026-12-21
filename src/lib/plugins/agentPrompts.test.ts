import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FIELD_TYPES, normalizeDraft } from '$lib/decision/question';
import { pluginPrompt, sitePrompt } from './agentPrompts';

const api = 'https://www.1lev1.com';

describe('the prompts a developer copies', () => {
  it('name the rikma when it is known, and ask for it when it is not', () => {
    expect(sitePrompt({ api, rikma: '57' })).toContain(`POST ${api}/api/v1/r/57/decisions`);
    expect(sitePrompt({ api, rikma: '57' })).not.toMatch(/<rikma/);
    expect(sitePrompt({ api })).toContain('the id of my rikma');
  });

  it('teach a question the server accepts', () => {
    const { externalId, ...question } = JSON.parse(sitePrompt({ api }).match(/^\{\n[\s\S]*?\n\}$/m)![0]);
    expect(externalId).toBe('price-42');
    expect(normalizeDraft(question).answer).toEqual({ go: true, values: { price: 480, from: '2027-02-01' } });
    for (const type of FIELD_TYPES) expect(sitePrompt({ api })).toContain(type);
  });

  it('send the agent to files that exist', () => {
    const files = [...pluginPrompt().matchAll(/(?:src|docs)\/[\w./()[\]-]*[\w/]/g)].map((m) => m[0]);
    expect(files.length).toBeGreaterThan(10);
    for (const f of files) expect(existsSync(f), f).toBe(true);
    for (const [, name] of (pluginPrompt() + sitePrompt({ api })).matchAll(/blob\/main\/(docs\/\w+\.md)/g)) expect(existsSync(name), name).toBe(true);
    const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts;
    for (const [, s] of pluginPrompt().matchAll(/npm run ([\w:-]+)/g)) expect(scripts[s], s).toBeTruthy();
  });
});
