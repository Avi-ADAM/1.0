/**
 * What an action failed on, as one line of text for the log.
 *
 * `ActionError.details` is a list for a validation and an object elsewhere. A log field that
 * is one shape today and another tomorrow is not a field the shipper can keep, and the line
 * that says which parameter was missing is the one that is needed. So it is always text.
 */
const SECRET_KEY = /token|jwt|secret|password|passwd|authorization|cookie|api[-_]?key|credential|signature/i;
const MAX = 500;

export function reasonText(details: unknown): string | undefined {
  if (details === null || details === undefined || details === '') return undefined;
  let text: string;
  if (typeof details === 'string') text = details;
  else if (Array.isArray(details) && details.every((d) => typeof d === 'string')) text = details.join('; ');
  else {
    try {
      text = JSON.stringify(details, (key, value) => (SECRET_KEY.test(key) ? '[redacted]' : value)) ?? '';
    } catch {
      text = String(details);
    }
  }
  if (!text) return undefined;
  return text.length > MAX ? `${text.slice(0, MAX)}…` : text;
}
