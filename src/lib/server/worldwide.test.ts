/** Who sees the checkbox, who already holds the agreement, and who sees nothing. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ WORLDWIDE_AGREEMENT: undefined as string | undefined }));
vi.mock('$env/dynamic/private', () => ({ env }));
const sendToSer = vi.fn();
vi.mock('$lib/send/sendToSer.js', () => ({ sendToSer: (...args: unknown[]) => sendToSer(...args) }));

import { canKeepWorldwide, resetWorldwideReady, worldwideOf } from './worldwide';

const REFUSED = { errors: [{ message: 'Cannot query field "worldwideVersion"' }] };
const user = (attributes: object) => ({ data: { usersPermissionsUser: { data: { id: '7', attributes } } } });

beforeEach(() => {
  env.WORLDWIDE_AGREEMENT = undefined;
  sendToSer.mockReset();
  resetWorldwideReady();
  vi.useRealTimers();
});

describe('canKeepWorldwide', () => {
  it('opens by itself once the fields are there, and then stops asking', async () => {
    vi.useFakeTimers();
    sendToSer.mockResolvedValue(REFUSED);
    expect(await canKeepWorldwide(fetch)).toBe(false);
    sendToSer.mockResolvedValue({ data: { usersPermissionsUsers: { data: [] } } });
    expect(await canKeepWorldwide(fetch)).toBe(false);
    expect(sendToSer).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(61_000);
    expect(await canKeepWorldwide(fetch)).toBe(true);
    expect(await canKeepWorldwide(fetch)).toBe(true);
    expect(sendToSer).toHaveBeenCalledTimes(2);
  });

  it('stays closed when the read fails, or when it is switched off', async () => {
    sendToSer.mockRejectedValueOnce(new Error('down'));
    expect(await canKeepWorldwide(fetch)).toBe(false);
    resetWorldwideReady();
    env.WORLDWIDE_AGREEMENT = 'off';
    sendToSer.mockResolvedValue({ data: { usersPermissionsUsers: { data: [] } } });
    expect(await canKeepWorldwide(fetch)).toBe(false);
  });
});

describe('worldwideOf', () => {
  const at = '2026-12-20T10:00:00.000Z';
  const of = (signature: unknown, own: unknown) => {
    sendToSer.mockImplementation(async (_v: unknown, qid: string) => (qid === 'worldwideSignature' ? signature : own));
    return worldwideOf('7', fetch);
  };
  const chezin = (fullAgreement: boolean) =>
    user({ chezin: { data: { id: '838', attributes: { fullAgreement, createdAt: at } } } });
  const EMPTY = user({ worldwideVersion: null, worldwideAt: null });

  it('is signed for whoever signed it there, or joined it here', async () => {
    expect(await of(chezin(true), REFUSED)).toEqual({ state: 'signed', at, here: false });
    expect(await of(user({ chezin: { data: null } }), user({ worldwideVersion: '2026-12-26', worldwideAt: at }))).toEqual({
      state: 'signed',
      at,
      here: true
    });
  });

  it('is offered to anyone else, and to nobody while it cannot be kept', async () => {
    expect(await of(user({ chezin: { data: null } }), EMPTY)).toEqual({ state: 'offer' });
    // The short line that signing up used to ask for is not this agreement.
    expect(await of(chezin(false), EMPTY)).toEqual({ state: 'offer' });
    expect(await of(null, REFUSED)).toBeNull();
  });
});
