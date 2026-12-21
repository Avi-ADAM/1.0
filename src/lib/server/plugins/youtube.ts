/**
 * Public YouTube numbers — views, likes and comments — with a plain API key
 * (YouTube Data API v3, videos.list; up to 50 videos a call). No channel owner
 * signs in and nothing is posted: these are the numbers anyone sees. Watch time
 * and subscribers need the owner's own sign-in, so a member's agent brings those.
 */
import { env } from '$env/dynamic/private';

export interface YoutubeStats {
  views: number | null;
  likes: number | null;
  comments: number | null;
  publishedOn: string | null;
}

export const youtubeKey = (): string | null => env.YOUTUBE_API_KEY?.trim() || null;

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const PER_CALL = 50;
const n = (v: unknown): number | null => (v === undefined || v === null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

/** The answer of videos.list, by video id. */
export function readYoutube(body: any): Map<string, YoutubeStats> {
  const out = new Map<string, YoutubeStats>();
  for (const it of Array.isArray(body?.items) ? body.items : []) {
    if (!it?.id) continue;
    const at = String(it.snippet?.publishedAt ?? '');
    out.set(String(it.id), {
      views: n(it.statistics?.viewCount),
      likes: n(it.statistics?.likeCount),
      comments: n(it.statistics?.commentCount),
      publishedOn: /^\d{4}-\d{2}-\d{2}/.test(at) ? at.slice(0, 10) : null
    });
  }
  return out;
}

/** Numbers by video id. A video that is private or gone is not in the answer. */
export async function fetchYoutube(ids: readonly string[], key: string, fetchFn: typeof fetch = fetch): Promise<Map<string, YoutubeStats>> {
  const wanted = [...new Set(ids.filter((id) => VIDEO_ID.test(id)))];
  const out = new Map<string, YoutubeStats>();
  for (let i = 0; i < wanted.length; i += PER_CALL) {
    const u = new URL('https://www.googleapis.com/youtube/v3/videos');
    u.searchParams.set('part', 'snippet,statistics');
    u.searchParams.set('id', wanted.slice(i, i + PER_CALL).join(','));
    u.searchParams.set('maxResults', String(PER_CALL));
    // In a header, not in the address: an address ends up in logs.
    const res = await fetchFn(u, { headers: { 'x-goog-api-key': key }, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`YouTube answered ${res.status}`);
    for (const [id, s] of readYoutube(await res.json())) out.set(id, s);
  }
  return out;
}
