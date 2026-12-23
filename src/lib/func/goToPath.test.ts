import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const goto = vi.fn(async () => {});
const match = vi.fn();
vi.mock('$app/navigation', () => ({ goto }));
vi.mock('$app/paths', () => ({ match }));

const { goToPath } = await import('./goToPath');

describe('goToPath', () => {
  const assign = vi.fn();
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('location', { href: 'https://1lev1.com/lev', origin: 'https://1lev1.com', assign });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('navigates inside the app when a page matches', async () => {
    match.mockResolvedValue({ id: '/moach/[projectId]' });
    await goToPath('/moach/3');
    expect(goto).toHaveBeenCalledWith('/moach/3');
    expect(assign).not.toHaveBeenCalled();
  });

  it('asks the server when no page matches', async () => {
    match.mockResolvedValue(null);
    await goToPath('/en');
    expect(assign).toHaveBeenCalledWith('https://1lev1.com/en');
    expect(goto).not.toHaveBeenCalled();
  });

  it('never leaves for another site', async () => {
    match.mockResolvedValue(null);
    await goToPath('https://evil.example/x');
    expect(assign).not.toHaveBeenCalled();
  });
});
