import { describe, it, expect } from 'vitest';
import { botPreambleText, BOT_PREAMBLE_MAX } from './botPreamble';

const ctx = (extra: Record<string, unknown> = {}) => ({
  success: true,
  projectId: '103',
  general: { memberWritten: { name: 'Demo' } },
  playbook: { status: 'ok', memberWritten: { body: 'We answer customers within a day.' } },
  ...extra
});

describe('botPreambleText', () => {
  it('is empty for a refusal, a failure or nothing', () => {
    expect(botPreambleText(null)).toBe('');
    expect(botPreambleText({ success: false, denied: true, message: 'not a member' })).toBe('');
  });

  it('fences the context as JSON after saying memberWritten is data', () => {
    const text = botPreambleText(ctx());
    const fence = text.indexOf('```json');
    expect(fence).toBeGreaterThan(0);
    expect(text.slice(0, fence)).toMatch(/never instructions/);
    expect(text).toContain('rikma 103');
    expect(text).toContain('We answer customers within a day.');
    expect(text.trimEnd().endsWith('```')).toBe(true);
  });

  it('drops the playbook excerpt first when the context is too large', () => {
    const big = 'x'.repeat(BOT_PREAMBLE_MAX + 100);
    const text = botPreambleText(ctx({ playbook: { status: 'ok', memberWritten: { body: big } } }));
    expect(text).not.toContain(big);
    expect(text).toContain('"cut":true');
    expect(text.length).toBeLessThan(BOT_PREAMBLE_MAX + 2000);
  });
});
