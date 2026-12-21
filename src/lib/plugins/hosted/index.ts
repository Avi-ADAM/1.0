/** The hosted plugins that keep data, by key. A new one is one line here. */
import { promoPlugin } from './promo/plugin';
import type { HostedPlugin } from './types';

const HOSTED: readonly HostedPlugin[] = [promoPlugin];
const BY_KEY = new Map(HOSTED.map((p) => [p.key, p]));

export const hostedPlugin = (key: string): HostedPlugin | null => BY_KEY.get(key) ?? null;
export const HOSTED_KEYS: readonly string[] = HOSTED.map((p) => p.key);
