import { describe, it, expect } from 'vitest';
import { parseVerificationTokens, verificationDocument } from './googleConnectedApps.js';

describe('Google Connected Apps verification tokens', () => {
  it('serves nothing when the env var is unset or empty', () => {
    expect(verificationDocument(undefined)).toBeNull();
    expect(verificationDocument('')).toBeNull();
    expect(verificationDocument('   ')).toBeNull();
  });

  it('takes the downloaded file as is', () => {
    const file = JSON.stringify({ verification_tokens: ['abc123', 'def456'] });
    expect(verificationDocument(file)).toEqual({ verification_tokens: ['abc123', 'def456'] });
  });

  it('takes bare tokens separated by commas or spaces', () => {
    expect(parseVerificationTokens('abc123')).toEqual(['abc123']);
    expect(parseVerificationTokens('abc123, def456  ghi789')).toEqual(['abc123', 'def456', 'ghi789']);
  });

  it('drops duplicates and anything that is not a plain token', () => {
    expect(parseVerificationTokens('abc,abc')).toEqual(['abc']);
    expect(parseVerificationTokens(JSON.stringify({ verification_tokens: ['ok', 7, '<x>', ''] }))).toEqual(['ok']);
  });

  it('serves nothing for broken JSON or a file without the array', () => {
    expect(verificationDocument('{not json')).toBeNull();
    expect(verificationDocument(JSON.stringify({ token: 'abc' }))).toBeNull();
  });
});
