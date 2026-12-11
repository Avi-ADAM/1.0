/**
 * The live assistant draft for a visitor's own idea — the same
 * `/api/vision-preview` the /vision page calls, in its `exhibit` mode at the
 * fair (a kiosk pass cookie, the stand's quota) or its `play` mode on the
 * public /play page (no pass, a quota per address). Short texts either way.
 *
 * The exhibit answer is NDJSON carrying ONE draft: the server runs a single
 * call (lite models first, the flash model only as their fallback) so the
 * visitor never sees a draft replaced by a different one. `draftIdea` resolves
 * with the first usable draft, never later than `timeoutMs`. Anything other
 * than a usable draft — no pass, a refusal, a slow model, no network —
 * resolves to null, which the caller answers with the nearest ready template.
 */
import { isEmptyPreview, type VisionPreview } from '$lib/vision/preview';
import type { StoryMode } from './types';

/** Two lite models at 6s each, with room for the network. */
export const DRAFT_TIMEOUT_MS = 14_000;

export async function draftIdea(
  text: string,
  lang: string,
  {
    timeoutMs = DRAFT_TIMEOUT_MS,
    fetchImpl = fetch,
    mode = 'kiosk'
  }: { timeoutMs?: number; fetchImpl?: typeof fetch; mode?: StoryMode } = {}
): Promise<VisionPreview | null> {
  const ctrl = new AbortController();

  let settle!: (p: VisionPreview | null) => void;
  const first = new Promise<VisionPreview | null>((r) => (settle = r));
  let returned = false;
  const give = (p: VisionPreview | null) => {
    if (returned) return;
    returned = true;
    settle(p);
    ctrl.abort();
  };
  const deadline = setTimeout(() => give(null), timeoutMs);

  const usable = (line: unknown): VisionPreview | null => {
    const d = line as { ok?: boolean; preview?: VisionPreview } | null;
    return d?.ok && d.preview && !isEmptyPreview(d.preview) ? d.preview : null;
  };

  (async () => {
    try {
      const res = await fetchImpl('/api/vision-preview', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text, lang, mode: mode === 'play' ? 'play' : 'exhibit' }),
        signal: ctrl.signal
      });
      if (!res.ok) return;
      const onLine = (raw: string) => {
        if (!raw.trim() || returned) return;
        try {
          const preview = usable(JSON.parse(raw));
          if (preview) give(preview);
        } catch {
          /* not a line we know */
        }
      };

      // A body that cannot be streamed (tests, old browsers) is read whole.
      if (!res.body || typeof res.body.getReader !== 'function') {
        (await res.text()).split('\n').forEach(onLine);
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      while (!returned) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf('\n')) >= 0) {
          onLine(buf.slice(0, nl));
          buf = buf.slice(nl + 1);
        }
      }
      onLine(buf + dec.decode());
    } catch {
      /* offline, aborted, refused — the caller answers with a template */
    } finally {
      clearTimeout(deadline);
      give(null);
    }
  })();

  return first;
}
