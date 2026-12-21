import { describe, expect, it } from 'vitest';
import { rtDependencyMatches } from '$lib/realtime/routing';
import { deleteHostedRecordConfig, refreshPromoYoutubeConfig, saveHostedRecordsConfig } from '$lib/server/actions/configs/hostedRecords';
import { hostedKey } from './scope';

/** As SvelteKit hands a `depends()` key to `invalidate(fn)`. */
const heard = (key: string, scopes: string[]) => rtDependencyMatches(new URL(key).href, scopes);
const announced = (config: any, params: Record<string, unknown>): string[] => config.realtime.scopes(params);

describe('a hosted plugin’s screens hear what its actions change', () => {
  it.each([
    ['save', saveHostedRecordsConfig, { projectId: '2', pluginKey: 'promo' }],
    ['delete', deleteHostedRecordConfig, { projectId: '2', pluginKey: 'promo' }],
    ['refresh from YouTube', refreshPromoYoutubeConfig, { projectId: '2' }]
  ])('%s', (_name, config, params) => {
    const scopes = announced(config, params);
    expect(heard(hostedKey('2', 'promo'), scopes)).toBe(true);
    expect(heard(hostedKey('3', 'promo'), scopes)).toBe(false);
    expect(heard(hostedKey('2', 'other'), scopes)).toBe(false);
  });
});
