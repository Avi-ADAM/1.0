import { describe, expect, it } from 'vitest';
import { clientAddressOf, pickClientAddress } from './clientAddress';

describe('pickClientAddress', () => {
  it('reads the visitor behind the proxy, not the proxy', () => {
    expect(pickClientAddress('172.18.0.4', '203.0.113.7')).toBe('203.0.113.7');
    expect(pickClientAddress('::ffff:172.18.0.4', '203.0.113.7')).toBe('203.0.113.7');
  });

  it('takes the entry nginx appended, never one the caller made up', () => {
    expect(pickClientAddress('172.18.0.4', '1.1.1.1, 203.0.113.7')).toBe('203.0.113.7');
  });

  it('ignores the header on a direct public connection', () => {
    expect(pickClientAddress('198.51.100.9', '1.1.1.1')).toBe('198.51.100.9');
  });

  it('falls back to the socket when nothing was forwarded', () => {
    expect(pickClientAddress('127.0.0.1', null)).toBe('127.0.0.1');
    expect(pickClientAddress('', null)).toBe('');
  });
});

it('survives an adapter that cannot tell the address', () => {
  const request = new Request('http://x/', { headers: { 'x-forwarded-for': '203.0.113.7' } });
  const getClientAddress = () => {
    throw new Error('no header');
  };
  expect(clientAddressOf({ request, getClientAddress })).toBe('203.0.113.7');
});
