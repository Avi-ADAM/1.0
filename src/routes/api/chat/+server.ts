import { env } from '$env/dynamic/private';
import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { mastra } from '../../../mastra';
import { createUnregisteredBotAgent } from '../../../mastra/agents/nonreg-bot.js';
import { translatorFor } from '$lib/translations';
import { sendToSer } from '$lib/send/sendToSer.js';
import { setMcpContext, clearMcpContext } from '$lib/server/mcpContext';
import { resolveChatIdentity } from '$lib/server/chatIdentity';
import { promptGuardMode, screenUserMessage } from '$lib/server/ai/promptGuard';
import { guardDetector } from '../../../mastra/lib/toolResultGuard';
import { traced } from '../../../mastra/lib/observability';
import { OWN_KEY_PROVIDER_INFO, type ChatAiSource, type OwnKeyFailure } from '$lib/ai/ownKey';
import { runWithModelAccess, type OwnKeyAccess } from '$lib/server/ai/ownKey/access';
import { ownKeyOf } from '$lib/server/ai/ownKey/service';

const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://www.1lev1.com',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Credentials': 'true',
};

/**
 * Enhanced Chat API — connected to Mastra agents.
 * Used by the expanded /chat page for rich, tool-capable conversations.
 * Supports both registered (workflow) and unregistered (direct agent) users.
 */
export const POST: RequestHandler = async ({ request, fetch, locals }) => {
  const body = await request.json();
  // ── Flexible Payload Parsing (Supports both /chat and legacy /mastra-v2 formats) ──
  // Identity is the signed session only. The tools below run with
  // `isInternalBot: true` (ownership checks relaxed, actions under the admin
  // token), so a body `userId` would let any caller act as any member.
  const { userId } = resolveChatIdentity(locals, body.userId || body.user?.id);
  console.log('📥 Chat API:', userId ? `user=${userId}` : 'unregistered', `lang=${body.lang || body.user?.lang || 'he'}`);
  const lang = body.lang || body.user?.lang || 'he';
  // This request's own language for its fixed replies - the shared `t` would
  // answer in whichever language another request left on it (translatorFor).
  const tr = await translatorFor(lang);
  const currentPath = body.currentPath || body.payload?.currentPath || '/';
  // Conversation id minted by the client (chatStore) and reset when the user
  // clears the chat. Untrusted — `buildChatMemoryScope` validates its shape and
  // namespaces it under the authenticated user id.
  const threadKey = body.threadId || body.payload?.threadId;

  let rawMessages = body.messages || [];
  // Fallback for legacy format (payload.text + payload.history)
  if (rawMessages.length === 0 && body.payload?.text) {
    const legacyHistory = (body.payload.history || []).map((m: any) => ({
      role: m.user ? 'user' : 'assistant',
      content: m.text
    }));
    rawMessages = [...legacyHistory, { role: 'user', content: body.payload.text }];
  }

  // Whose key answers (PLAN_OWN_AI_KEY). A member who connected one is answered
  // by that provider or not at all: every failure below ends in `ownKeyStopped`,
  // never on the platform's models. `platformOnce` is the member's own click on
  // "send this one message through the site's model".
  const platformOnce = body.platformOnce === true;
  let ownKey: OwnKeyAccess | undefined;
  if (userId && !platformOnce) {
    try {
      ownKey = await ownKeyOf(String(userId));
    } catch {
      return ownKeyStopped(tr, 'unreadable', lastTextOf(rawMessages), null);
    }
  }
  const ownProvider = ownKey ? OWN_KEY_PROVIDER_INFO[ownKey.provider].name : null;

  // What was said on the member's own key stays off the platform's models even
  // after the key is gone; a one-off message goes alone.
  if (platformOnce) rawMessages = rawMessages.slice(-1);
  else if (!ownKey) rawMessages = rawMessages.filter((m: any, i: number) => !m.own || i === rawMessages.length - 1);

  // Preserve rich history for Mastra agents (essential for Gemini thought signatures)
  const history = rawMessages.map((m: any) => ({
    text: m.content,
    user: m.role === 'user',
    role: m.role,
    content: m.content,
    parts: m.parts // Preserve Gemini/AI-SDK parts if present
  }));

  // Get the last user message
  const lastUserMessage = [...rawMessages].reverse().find((m: { role: string }) => m.role === 'user');
  if (!lastUserMessage) {
    return json({
      content: tr('bot.noMessageReceived'),
      reply: tr('bot.noMessageReceived'),
      components: []
    }, { headers: corsHeaders });
  }

  // Prompt-injection screen on the newest user message (PROMPT_GUARD=off|log|block,
  // default off). Fails open — see $lib/server/ai/promptGuard.ts.
  const guardMode = promptGuardMode(env.PROMPT_GUARD);
  if (guardMode !== 'off') {
    // Lite models first, falling through the chain on quota/503; null = no provider.
    const detect = guardDetector(ownKey ?? env.GEMINI_API_KEY);
    const screening = screenUserMessage(lastUserMessage.content, guardMode, detect, {
      userId: userId ? String(userId) : null,
      path: currentPath
    });
    // `log` only records, so the reader does not wait ~2.5s for the detector;
    // `block` has to know before the agents run.
    const verdict = guardMode === 'block' ? await screening : { block: false };
    if (verdict.block) {
      return json({
        content: tr('bot.promptGuardBlocked'),
        reply: tr('bot.promptGuardBlocked'),
        components: [],
        agentType: 'promptGuard',
        ai: aiSource(ownProvider)
      }, { headers: corsHeaders });
    }
  }

  try {

    if (!userId) {
      // ── Unregistered user → direct agent ──
      console.log('🔓 Unregistered user detected, using nonreg-bot');
      setMcpContext({
        fetchInstance: fetch,
        userId: 'anonymous',
        isInternalBot: false,
        currentPath,
        lang,
        promptGuard: guardMode,
      });
      const nonregAgent = traced(createUnregisteredBotAgent(env.GEMINI_API_KEY, lang));

      const agentMessages = [];
      // Include recent history for context (last 10 messages)
      // Strip parts/tool-call data to avoid Gemini thought_signature errors
      if (history.length > 1) {
        const recentHistory = history.slice(-11, -1); // exclude current message
        for (const msg of recentHistory) {
          const role = msg.role || (msg.user ? 'user' : 'assistant');
          const content = msg.content || msg.text;
          if (role === 'tool' || !content || typeof content !== 'string') continue;
          agentMessages.push({ role, content });
        }
      }

      agentMessages.push({
        role: 'user',
        content: `User is on page: ${currentPath}\n\nMessage: ${lastUserMessage.content}`
      });

      const result = await nonregAgent.generate(agentMessages);

      const response: Record<string, unknown> = {
        content: result.text || tr('bot.responseProcessingError'),
        reply: result.text || tr('bot.responseProcessingError'), // Essential for Bot.svelte compatibility
        components: [],
        agentType: 'nonregistered',
        rawAgentMessages: result.response?.messages,
        ...result // Pass through all Mastra metadata (usage, etc.)
      };

      // Extract tool results for navigation & rich components
      if (result.response?.messages) {
        const toolMessages = result.response.messages.filter(
          (msg: { role: string }) => msg.role === 'tool'
        );

        for (const toolMessage of toolMessages) {
          for (const toolResult of toolMessage.content as any[]) {
            console.log('🔧 Nonreg tool executed:', toolResult.toolName, toolResult.output);
            
            // Handle generic tool outputs (navigation, timers, etc.)
            if (toolResult.toolName === 'navigateToPageTool' && toolResult.output?.value?.success) {
              response.navigation = toolResult.output.value.navigation;
            }
            // Pass through other standard tool outputs if they exist
            if (toolResult.output?.value) {
              const val = toolResult.output.value;
              if (val.timerAction) response.timerAction = val.timerAction;
              if (val.dataUpdate) response.dataUpdate = val.dataUpdate;
            }
          }
        }
      }

      // Detect rich rendering components
      const components = detectRenderComponents(lastUserMessage.content);
      if (components.length > 0) response.components = components;

      console.log('📤 Nonreg bot response: reply=', result.text?.slice(0, 80));
      clearMcpContext();
      return json(response, { headers: corsHeaders });
    }

    // ── Registered user → Mastra workflow ──
    setMcpContext({
      fetchInstance: fetch,
      userId: userId?.toString() || 'anonymous',
      isInternalBot: true, // JWT-authenticated session
      currentPath,
      lang,
      promptGuard: guardMode,
      modelSource: ownKey ? 'own' : 'platform',
    });

    console.log('🚀 Executing Mastra workflow for rich chat');
    const run = await mastra.getWorkflow('chatWorkflow').createRun();

    const startParams = {
      inputData: {
        message: lastUserMessage.content,
        history: history.slice(0, -1),
        userId: userId?.toString() || 'anonymous',
        language: lang,
        // Never a key here: Mastra stores a run's input and returns it when the run fails.
        modelSource: ownKey ? ('own' as const) : ('platform' as const),
        standalone: platformOnce,
        fetchInstance: fetch,
        currentPath,
        threadKey
      }
    };

    const result = await runWithModelAccess(ownKey, async () => {
      const first = await run.start(startParams);
      return first.status === 'suspended' ? await run.resume(startParams as any) : first;
    });

    console.log('✅ Workflow completed');
    if (result.status === 'failed' && ownKey) {
      console.warn(`[own-key] chat stopped: provider=${ownKey.provider} reason=${ownKey.failure ?? 'unknown'}`);
      return ownKeyStopped(tr, ownKey.failure ?? 'rejected', lastUserMessage.content, ownProvider);
    }
    // An agent can swallow the provider's refusal and hand back nothing.
    if (ownKey?.failure && !(result as any).result?.reply && !(result as any).result?.navigation && !(result as any).result?.timerAction) {
      console.warn(`[own-key] chat stopped: provider=${ownKey.provider} reason=${ownKey.failure}`);
      return ownKeyStopped(tr, ownKey.failure, lastUserMessage.content, ownProvider);
    }
    // A failed run carries its input and steps; none of that is the browser's.
    const done = result as any;
    const outputData = result.status === 'failed' ? {} : done.result || done.outputData || done.data || result;
    
    if (result.status === 'failed') {
      const err = result.error as any;
      const step = result.stepExecutionPath?.at(-1);
      console.error(`❌ Workflow failed @ ${step}: [${err?.name}] ${err?.message}`);
      if (err?.url) console.error(`   → URL: ${err.url} | status: ${err?.statusCode}`);
      if (err?.responseBody) console.error(`   → Body: ${String(err.responseBody).slice(0, 200)}`);
    } else {
      console.log('📊 Workflow result: intent=', outputData?.intent?.type, '| agent=', outputData?.agentType, '| reply=', outputData?.reply?.slice(0, 80));
    }

    const response: Record<string, unknown> = {
      components: [], // Default empty
      ...outputData, // Spread EVERYTHING from Mastra output (may overwrite components)
      content: (outputData.reply !== undefined && outputData.reply !== null && outputData.reply !== '') 
        ? outputData.reply 
        : (outputData.timerAction)
          ? (outputData.timerAction.success ? tr('bot.timerActionSuccess', { message: outputData.timerAction.message || '' }) : tr('bot.timerActionError', { error: outputData.timerAction.error || outputData.timerAction.message || '' }))
          : (outputData.navigation || outputData.intent || (outputData.components && outputData.components.length > 0)) 
            ? '' 
            : tr('bot.responseProcessingError'),
      reply: outputData.reply ?? '',
      agentType: outputData.agentType || 'workflow',
      ai: aiSource(ownProvider, outputData.modelId)
    };

    // pass through specific enrichments (backwards compatibility)
    if (outputData.navigation) response.navigation = outputData.navigation;
    if (outputData.timerAction) response.timerAction = outputData.timerAction;
    if (outputData.dataUpdate) response.dataUpdate = outputData.dataUpdate;
    if (outputData.intent) response.intent = outputData.intent;
    
    // Detect rich UI components (supplemental)
    const detectedComponents = detectRenderComponents(lastUserMessage.content);
    const missionNameHint: string | null = outputData.intent?.details?.target ?? null;
    // The agent's own answer counts as a request for the card. It is told to
    // say "an edit card will appear in this response", and it says so in
    // wordings the user-text pattern never sees — including as a reply to a
    // bare "yes". Reading the reply too is what makes the promise true.
    const timerEditProbe = `${lastUserMessage.content}\n${String(response.content ?? '')}`;
    const timerEditComponents = userId
      ? await detectTimerEditComponents(timerEditProbe, userId.toString(), fetch, missionNameHint)
      : [];
    const allExtra = [...detectedComponents, ...timerEditComponents];
    if (allExtra.length > 0) {
      if (!Array.isArray(response.components)) {
        response.components = [];
      }
      (response.components as any[]).push(...allExtra);
    }

    console.log('📤 Workflow response: content=', String(response.content).slice(0, 80), '| nav=', !!response.navigation, '| timer=', !!response.timerAction);
    return json(response, { headers: corsHeaders });
  } catch (error) {
    if (ownKey) {
      console.warn(`[own-key] chat stopped: provider=${ownKey.provider} reason=${ownKey.failure ?? 'unknown'}`);
      return ownKeyStopped(tr, ownKey.failure ?? 'rejected', lastUserMessage.content, ownProvider);
    }
    console.error('❌ Chat API Error:', error);
    return json(
      {
        content: tr('bot.requestProcessingError'),
        reply: tr('bot.requestProcessingError'),
        components: [],
        error: true,
        details: (error as Error).message
      },
      { status: 500, headers: corsHeaders }
    );
  }
};


// ── Whose model answered ─────────────────────────────────
function aiSource(ownProvider: string | null, modelId?: unknown): ChatAiSource {
  if (ownProvider) return { source: 'own', provider: ownProvider };
  // The platform's chain can end on another provider than it started on.
  const id = String(modelId ?? '').toLowerCase();
  return { source: 'platform', provider: id.includes('gemini') ? 'Google Gemini' : id.includes('llama-3.3') ? 'Groq' : null };
}

const lastTextOf = (messages: any[]): string =>
  String([...messages].reverse().find((m) => m.role === 'user')?.content ?? '');

/**
 * The member's own key did not answer: say why, and stop. The card offers the
 * settings page and, as a deliberate click, this one message through the site's
 * model.
 */
function ownKeyStopped(tr: (k: string) => string, reason: OwnKeyFailure, text: string, provider: string | null) {
  const content = tr(`bot.ownKey.fail.${reason}`);
  return json(
    {
      content,
      reply: content,
      components: [{ type: 'own_key_stopped', props: { text } }],
      agentType: 'ownKeyStopped',
      ai: { source: 'own', provider } satisfies ChatAiSource
    },
    { headers: corsHeaders }
  );
}

// ── Timer interval edit component detection ──────────────
// Matches intent to edit/correct timer times regardless of exact phrasing.
// Hebrew: any combo of (ערוך/לערוך/עריכת/שנה/תקן) near (טיימר/זמן/שעות/קטע/זמנים)
// English: edit/fix/correct/adjust near timer/interval/time/hours
const TIMER_EDIT_PATTERN = new RegExp(
  // Hebrew — verb near noun (up to 20 chars apart, or noun near verb)
  '(ערו[ךכ]|לערוך|עריכת|שינוי|שנה|תקן|לתקן)(.{0,20})(טיימר|זמן|שעות|קטע|זמנים)' +
  '|(טיימר|זמן|שעות|קטע|זמנים)(.{0,20})(ערו[ךכ]|לערוך|עריכת|שינוי|שנה|תקן|לתקן)' +
  // English
  '|edit.{0,15}(timer|interval|time|hours)' +
  '|(fix|correct|adjust|change|update).{0,15}(timer|interval|time|hours)',
  'i'
);

async function detectTimerEditComponents(
  userText: string,
  userId: string,
  fetchInstance: typeof fetch,
  missionNameHint: string | null = null
): Promise<any[]> {
  if (!TIMER_EDIT_PATTERN.test(userText)) return [];

  try {
    const res = await sendToSer({ id: userId }, '8getMissionsOnProgress', 0, 0, false, fetchInstance);
    const missions = (res as any)?.data?.usersPermissionsUser?.data?.attributes?.mesimabetahaliches?.data ?? [];

    // Any mission with a timer qualifies. Requiring a *completed* interval used
    // to be the rule, and it silently returned nothing for the most common
    // reason to open the editor at all: the member forgot to start the timer
    // and wants to add the hour by hand.
    let withTimers = missions.filter((m: any) => m.attributes.activeTimer?.data?.id);
    if (withTimers.length === 0) return [];

    // If we know which mission the user asked about, narrow down to just that one.
    // Score each mission by how many words from the hint appear in its name.
    if (missionNameHint) {
      const hintWords = missionNameHint
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 1);

      const scored = withTimers.map((m: any) => {
        const name = (m.attributes.name || '').toLowerCase();
        const score = hintWords.reduce((s: number, w: string) => s + (name.includes(w) ? 1 : 0), 0);
        return { m, score };
      });

      const bestScore = Math.max(...scored.map((x: any) => x.score));
      if (bestScore > 0) {
        // Keep only missions that share the most words with the hint
        withTimers = scored
          .filter((x: any) => x.score === bestScore)
          .map((x: any) => x.m);
      }
      // If bestScore === 0 nothing matched the hint — fall through and show all
    }

    // With no hint the member can be on a dozen missions at once, and a dozen
    // editors is not an answer. Show the ones with logged time first, newest
    // work first, and stop at three.
    const MAX_CARDS = 3;
    const lastActivity = (m: any) => {
      const ivs = m.attributes.activeTimer?.data?.attributes?.timers ?? [];
      return ivs.reduce((newest: number, iv: any) => {
        const when = new Date(iv.stop || iv.start).getTime();
        return Number.isNaN(when) ? newest : Math.max(newest, when);
      }, 0);
    };

    return withTimers
      .slice()
      .sort((a: any, b: any) => lastActivity(b) - lastActivity(a))
      .slice(0, MAX_CARDS)
      .map((mission: any) => ({
        type: 'timer_edit',
        props: {
          missionId: mission.id,
          missionName: mission.attributes.name,
          timerId: mission.attributes.activeTimer.data.id,
          projectId: mission.attributes.project?.data?.id || '',
          intervals: mission.attributes.activeTimer.data.attributes.timers || []
        }
      }));
  } catch (err) {
    console.error('detectTimerEditComponents error:', err);
    return [];
  }
}

// ── Rich component detection ─────────────────────────────
function detectRenderComponents(userText: string) {
  const t = userText.toLowerCase();
  const components = [];

  // Demo data only: the Hebrew phrases are detection examples, not copy. The
  // card's own labels come from `bot.card.*` in the reader's language.
  if (
    // Hebrew-only on purpose: these cards are fake demo data, and widening the
    // trigger words would show invented partnerships to every member.
    t.includes('סיכום') || t.includes('שותפויות') || t.includes('כל המידע')
  ) {
    components.push({
      type: 'summary',
      props: {
        partnerships: [
          { name: 'Alon Assets', stake: '34%', value: '₪2.4M', trend: 'up', change: '+8.2%', members: 3 },
          { name: 'Galil Tech', stake: '18%', value: '₪890K', trend: 'up', change: '+22%', members: 5 },
          { name: 'Commercial Center B', stake: '50%', value: '₪1.1M', trend: 'down', change: '-3.1%', members: 2 },
          { name: 'Green Fund', stake: '12%', value: '₪340K', trend: 'up', change: '+5.4%', members: 8 },
        ],
      },
    });
  }

  if (
    t.includes('הצבעה') || t.includes('הצביע') || t.includes('פתוח')
  ) {
    components.push({
      type: 'voting',
      props: {
        proposal: 'Annual profit distribution 2024 - 70% equity / 30% reinvestment',
        // Codes, not Hebrew words: VotingCard translates them for the reader.
        options: ['for', 'against', 'abstain'],
        deadline: '28.02.2025',
        partnership: 'Alon Assets',
      },
    });
  }

  return components;
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: corsHeaders,
  });
}