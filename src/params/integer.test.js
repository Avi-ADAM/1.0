import { describe, expect, it } from 'vitest';
import { match } from './integer.js';

describe('integer param matcher', () => {
  it('accepts a Strapi id', () => {
    for (const id of ['1', '20', '59', '1234567890']) expect(match(id)).toBe(true);
  });

  it('refuses what crawlers sent to /project/<x>', () => {
    for (const p of ['snakegadget.com', 'www.grouper.network', '.env', '0', '012', '12abc', '', '-1', '1.5', '12345678901'])
      expect(match(p)).toBe(false);
  });
});
