/** Passwords, in the same bcrypt hashes and the same column Strapi keeps them in. */
import bcrypt from 'bcryptjs';

/** bcrypt reads 72 bytes and ignores the rest in silence. */
const MAX_BYTES = 72;

/** What is wrong with a new password, or null. The forms ask for more; this is what is never let in. */
export function weakness(password: unknown): string | null {
  if (typeof password !== 'string' || password.length < 8) return 'password must be at least 8 characters';
  return Buffer.byteLength(password) > MAX_BYTES ? 'password must be at most 72 bytes' : null;
}

export const hashPassword = (password: string, rounds = 12) => bcrypt.hash(password, rounds);

let nobody: Promise<string> | undefined;

/** With no hash to check it still does the work, so the time it takes does not tell who is registered. */
export async function passwordHolds(password: string, hash: string | null | undefined): Promise<boolean> {
  const against = hash || (await (nobody ??= bcrypt.hash(crypto.randomUUID(), 10)));
  const holds = await bcrypt.compare(password, against).catch(() => false);
  return Boolean(hash) && holds;
}
