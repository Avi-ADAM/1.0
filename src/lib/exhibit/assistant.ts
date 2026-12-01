/**
 * The live assistant draft for a visitor's own idea — the same
 * `/api/vision-preview` the /vision page calls, in its `exhibit` mode (a kiosk
 * pass cookie, its own quota, short texts allowed).
 *
 * The exhibit answer is a stream (NDJSON): a quick draft from the lite models
 * within seconds, then the full one when it lands. `draftIdea` resolves with
 * the first usable draft, never later than `timeoutMs`; a better draft that
 * arrives afterwards (until `upgradeMs`) goes to `onUpgrade`. Anything other
 * than a usable draft — no pass, a refusal, a slow model, no network —
 * resolves to null, which the caller answers with the nearest ready template.
 */
import { isEmptyPreview, type VisionPreview } from '$lib/vision/preview';

export const DRAFT_TIMEOUT_MS = 12_000;
/** How long the full draft may still replace the quick one. */
export const UPGRADE_TIMEOUT_MS = 45_000;

export async function draftIdea(
  text: string,
  lang: string,
  {
    timeoutMs = DRAFT_TIMEOUT_MS,
    upgradeMs = UPGRADE_TIMEOUT_MS,
    fetchImpl = fetch,
    onUpgrade
  }: {
    timeoutMs?: number;
    upgradeMs?: number;
    fetchImpl?: typeof fetch;
    /** The full draft, when it comes after the first one was already returned. */
    onUpgrade?: (preview: VisionPreview) => void;
  } = {}
): Promise<VisionPreview | null> {
  const ctrl = new AbortController();
  const hardStop = setTimeout(() => ctrl.abort(), Math.max(timeoutMs, upgradeMs));

  let settle!: (p: VisionPreview | null) => void;
  const first = new Promise<VisionPreview | null>((r) => (settle = r));
  let returned = false;
  const give = (p: VisionPreview | null) => {
    if (returned) return;
    returned = true;
    settle(p);
  };
  const firstDeadline = setTimeout(() => give(null), timeoutMs);

  const usable = (line: unknown): VisionPreview | null => {
    const d = line as { ok?: boolean; preview?: VisionPreview } | null;
    return d?.ok && d.preview && !isEmptyPreview(d.preview) ? d.preview : null;
  };

  (async () => {
    try {
      const res = await fetchImpl('/api/vision-preview', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text, lang, mode: 'exhibit' }),
        signal: ctrl.signal
      });
      if (!res.ok) return;
      const onLine = (raw: string) => {
        if (!raw.trim()) return;
        let line: unknown;
        try {
          line = JSON.parse(raw);
        } catch {
          return;
        }
        const preview = usable(line);
        if (!preview) return;
        if (!returned) give(preview);
        else if ((line as { stage?: string }).stage === 'full') onUpgrade?.(preview);
      };

      // A body that cannot be streamed (tests, old browsers) is read whole.
      if (!res.body || typeof res.body.getReader !== 'function') {
        (await res.text()).split('\n').forEach(onLine);
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      for (;;) {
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
      clearTimeout(hardStop);
      clearTimeout(firstDeadline);
      give(null);
    }
  })();

  return first;
}
