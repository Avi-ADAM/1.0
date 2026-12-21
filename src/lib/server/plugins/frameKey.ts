/**
 * The site's key for frame tokens ($lib/server/plugins/frameToken).
 *
 * PLUGIN_FRAME_KEY holds an Ed25519 private key as PKCS#8 PEM:
 *   openssl genpkey -algorithm ed25519 -out plugin-frame.pem
 * Unset, a rikma's own tools are shown exactly as before and handed nothing.
 */
import { loadFrameKey, type FrameKey } from './frameToken';

let cached: { pem: string | undefined; key: FrameKey | null } | null = null;

export function frameKey(): FrameKey | null {
  const pem = process.env.PLUGIN_FRAME_KEY;
  if (!cached || cached.pem !== pem) cached = { pem, key: loadFrameKey(pem) };
  return cached.key;
}
