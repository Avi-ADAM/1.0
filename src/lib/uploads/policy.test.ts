import { describe, expect, it } from 'vitest';
import { checkUpload, withKnownType } from './policy';

const MAX = 1024;

describe('markdown uploads', () => {
  it('accepts a .md file, also when the browser gives it no type', () => {
    expect(checkUpload(new File(['# a'], 'a.md', { type: 'text/markdown' }), MAX)).toBeNull();
    const typed = withKnownType(new File(['# a'], 'a.md'));
    expect(typed.type).toBe('text/markdown');
    expect(checkUpload(typed, MAX)).toBeNull();
  });

  it('does not vouch for any other untyped file', () => {
    expect(checkUpload(withKnownType(new File(['x'], 'a.exe')), MAX)?.code).toBe('type');
  });
});
