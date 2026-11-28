import { describe, it, expect, afterEach, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import { verifyToken } from './auth.js';

const ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ENV };
  vi.restoreAllMocks();
});

describe('verifyToken', () => {
  it('verifies a signed token and returns its id as a string', () => {
    process.env.JWT_SECRET = 's3cret';
    const token = jwt.sign({ id: 42 }, 's3cret');
    expect(verifyToken(token)).toEqual({ valid: true, userId: '42' });
  });

  it('rejects a token signed with another secret', () => {
    process.env.JWT_SECRET = 's3cret';
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const token = jwt.sign({ id: 42 }, 'forged');
    expect(verifyToken(token).valid).toBe(false);
  });

  it('rejects a verified token with no user id', () => {
    process.env.JWT_SECRET = 's3cret';
    const token = jwt.sign({ role: 'x' }, 's3cret');
    expect(verifyToken(token).valid).toBe(false);
  });

  it('refuses every token in production when JWT_SECRET is missing', () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = 'production';
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const token = jwt.sign({ id: 42 }, 'anything');
    expect(verifyToken(token).valid).toBe(false);
  });

  it('treats the placeholder secret as missing', () => {
    process.env.JWT_SECRET = 'your-jwt-secret-here';
    process.env.NODE_ENV = 'production';
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(verifyToken(jwt.sign({ id: 1 }, 'x')).valid).toBe(false);
  });

  it('decodes unverified in development, but only with a user id', () => {
    delete process.env.JWT_SECRET;
    process.env.NODE_ENV = 'development';
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(verifyToken(jwt.sign({ id: 7 }, 'x'))).toEqual({ valid: true, userId: '7' });
    expect(verifyToken('not-a-jwt').valid).toBe(false);
  });
});
