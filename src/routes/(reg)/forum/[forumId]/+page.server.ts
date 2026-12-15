import { redirect } from '@sveltejs/kit';
import { actionViaProxy } from '$lib/server/actionViaProxy.js';
import type { PageServerLoad } from './$types';
import { rtKey } from '$lib/realtime/scopes.js';
import { timelinePatterns } from '$lib/timeline/patterns';
import type { SubjectTimeline } from '$lib/timeline/types';

export const load: PageServerLoad = async ({ params, locals, fetch, depends }) => {
  depends(rtKey(`forum:${params.forumId}`));
  depends(`app:forum:${params.forumId}`);

  if (!locals.uid || !locals.tok) {
    throw redirect(302, `/login?from=${encodeURIComponent(`/forum/${params.forumId}`)}`);
  }

  // Through /api/action: the identity comes from the cookie the proxy reads,
  // so this load never handles the JWT or addresses Strapi.
  const forumId = String(params.forumId);
  let result = await actionViaProxy(fetch, 'getForumThread', { forumId, preferTimeline: true });
  let timeline: SubjectTimeline | null = null;

  const subject = result.data?.forum?.timeline;
  if (result.success && subject && result.data.forum.projectId) {
    const story = await actionViaProxy(fetch, 'getSubjectTimeline', {
      projectId: String(result.data.forum.projectId),
      kind: subject.kind,
      id: subject.id
    });
    if (story.success && story.data) {
      timeline = story.data as SubjectTimeline;
      for (const pattern of timelinePatterns(timeline)) depends(rtKey(pattern));
    } else {
      // The conversation itself must open even when its story cannot be read.
      console.error('[forum] timeline unavailable, showing the plain conversation:', story.error?.message);
      result = await actionViaProxy(fetch, 'getForumThread', { forumId });
    }
  }

  if (!result.success || !result.data?.forum) {
    throw redirect(302, '/forum?forum=blocked');
  }

  return {
    forum: result.data.forum,
    timeline,
    uid: String(locals.uid),
    un: String(locals.un || '')
  };
};
