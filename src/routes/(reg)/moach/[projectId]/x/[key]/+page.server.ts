/**
 * The frame token for a rikma's own tool (PLAN_PLUGINS §2, item 3).
 *
 * The layout above has already refused anyone who is not a member of this
 * rikma, so `parent()` only ever answers for a member. The token names the
 * rikma, the member and the tool, and is meant for the tool page's origin
 * alone. The page re-runs this load (`plugin:frame-token`) before it expires.
 */
import type { PageServerLoad } from './$types';
import { customTool } from '$lib/plugins/toolset';
import { mintFrameToken, pageOrigin } from '$lib/server/plugins/frameToken';
import { frameKey } from '$lib/server/plugins/frameKey';

export const load: PageServerLoad = async ({ params, parent, depends }) => {
  depends('plugin:frame-token');
  const { toolset, uid, projectId } = await parent();
  const tool = customTool(toolset, `x/${params.key}`);
  const key = frameKey();
  const aud = tool?.on ? pageOrigin(tool.page) : null;
  if (!tool || !key || !aud || !uid) return { frame: null };

  const { token, exp } = mintFrameToken({ rikma: String(projectId), sub: String(uid), tool: tool.key, aud }, key);
  return { frame: { token, exp, origin: aud } };
};
