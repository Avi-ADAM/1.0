import { describe, expect, it, vi } from 'vitest';
import { ActionService } from '../ActionService.js';
import { AuthorizationEngine } from '../AuthorizationEngine.js';
import { ValidationEngine } from '../ValidationEngine.js';
import '../configs/index.js';

describe('wishPlanAnswered', () => {
  it('tells the owner, also when whoever answered has no account', async () => {
    const strapi: any = { execute: vi.fn(async () => ({ data: {} })) };
    const notify = vi.fn(async (..._args: any[]) => undefined);
    const service = new ActionService(new ValidationEngine(), new AuthorizationEngine(strapi), strapi, { notify } as any);
    const r = await service.executeAction(
      'wishPlanAnswered',
      { ownerId: '7', who: 'Noa', what: 'Until when is the hall open?', path: '/plan/1.x' },
      { userId: '', jwt: 'service', lang: 'he', fetch } as any
    );
    expect(r.success).toBe(true);
    await vi.waitFor(() => expect(notify).toHaveBeenCalledTimes(1));
    expect(notify.mock.calls[0][0]).toMatchObject({ recipients: { type: 'specificUsers', config: { userIdsParam: 'ownerId' } }, metadata: { url: '{{path}}' } });
    // The notice needs nothing from the database: the answer is already saved.
    expect(strapi.execute).not.toHaveBeenCalled();
  });
});
