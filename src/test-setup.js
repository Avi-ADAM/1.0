import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock environment variables
global.import = {
  meta: {
    env: {
      VITE_URL: 'http://localhost:1337'
    }
  }
};

// $lib/server/apiKeys.ts throws at import without API_KEY_NONCE (it reads .env
// through dotenv). A checkout with no .env — CI, a fresh clone — then failed every
// suite that imports it, however indirectly. Tests need a nonce, not the real one.
process.env.API_KEY_NONCE ||= 'test-only-nonce-not-a-secret-0123456789abcdef';

// $env/dynamic/public needs a running SvelteKit; in tests every public switch reads as off
// (a test that wants one on mocks the module that reads it, e.g. $lib/sheirut/pricingTracksFlag).
vi.mock('$env/dynamic/public', () => ({ env: {} }));

// Mock document.cookie for authentication tests
Object.defineProperty(document, 'cookie', {
  writable: true,
  value: 'jwt=test-token; id=test-user-id'
});

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
global.localStorage = /** @type {any} */ (localStorageMock);

// Mock fetch
global.fetch = vi.fn();