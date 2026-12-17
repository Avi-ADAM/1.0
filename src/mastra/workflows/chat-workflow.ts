import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { createIntentAgent } from '../agents/intent-agent';
import { createTimerAgent } from '../agents/timer-agent';
import { createNavigationAgent } from '../agents/navigation-agent';
import { createGeneralHelpAgent } from '../agents/help-agent';
import { createSaleAgent } from '../agents/sale-agent';
import { createTaskAgent } from '../agents/task-agent';
import { createUpdatesAgent } from '../agents/updates-agent';
import {
  DEFAULT_AGENT_MAX_STEPS,
  getAgentReply
} from '../lib/agent-response';
import { setMcpContext, clearMcpContext, getMcpContext } from '../../lib/server/mcpContext.js';
import { traced } from '../lib/observability';
import { modelAccessFor } from '../../lib/server/ai/ownKey/access';
import { buildChatMemoryScope } from '../lib/chatMemory';
import {
  extractProjectId,
  getProjectContext,
  summarizeProjectContext
} from '../../lib/server/ai/projectContext.js';
import { rikmaContextFor } from '../../lib/server/rikmaContext/asMember';
import { botPreambleText } from '../../lib/rikmaContext/botPreamble';

/**
 * When the user is chatting from inside a project page (`/moach/[id]/*`),
 * fetch a compact snapshot of that project so the agent answers "what's
 * happening?" with real data instead of just the page name. Returns an empty
 * string on any failure — context is an enhancement, never a hard dependency.
 */
async function buildProjectContextPreamble(
  currentPath: string | undefined,
  userId: string | undefined,
  language: string,
  fetchInstance: any
): Promise<string> {
  const projectId = extractProjectId(currentPath);
  if (!projectId || !userId || !fetchInstance) return '';
  // The rikma context every agent gets (PLAN_AGENT_WORK AW2), read as a guarded
  // member: its playbooks are service queries the bot's JWT path cannot read.
  try {
    const context = await rikmaContextFor({ userId: String(userId), fetchInstance, lang: language }, projectId);
    const text = botPreambleText(context);
    if (text) return text;
  } catch (err) {
    console.error('⚠️ rikma context for the bot failed, using the project snapshot:', err);
  }
  // Not a member (a refusal) or a failure: the older snapshot, which also
  // answers the public identity of a rikma the user does not belong to.
  try {
    // Internal JWT bot → cookie/JWT path (isServerRequest=false).
    const ctx = await getProjectContext(projectId, String(userId), fetchInstance, {
      isServerRequest: false
    });
    return summarizeProjectContext(ctx, language);
  } catch (err) {
    console.error('⚠️ buildProjectContextPreamble failed:', err);
    return '';
  }
}

interface IntentResult {
  type: 'timer' | 'navigation' | 'general' | 'report' | 'sale' | 'task' | 'updates';
  confidence: number;
  details: {
    action?: string;
    target?: string | null;
    context?: string | null;
  };
}

interface ChatOutput {
  reply: string;
  intent?: IntentResult;
  agentType?: string;
  /** The model that answered, for the chat's "who is answering" line. */
  modelId?: string;
  navigation?: any;
  timerAction?: any;
  dataUpdate?: any;
  projectCreation?: any;
  taskCreation?: any;
  rawAgentMessages?: any[];
  components?: {
    type: 'voting' | 'summary' | 'proposal' | 'mission_list' | string;
    props: any;
  }[];
}

const intentDetailsSchema = z.object({
  action: z.string().optional().nullable(),
  target: z.string().optional().nullable(),
  context: z.string().optional().nullable()
});

/** Phrases that mean "what's new / what waits for me", for when the intent agent's answer cannot be parsed. */
const UPDATES_HINTS = [
  'מה חדש',
  'מה ממתין',
  'מה מחכה',
  'מה קורה ב',
  'ממתין לי',
  'מחכה לי',
  "what's new",
  'whats new',
  'what is new',
  'waiting for me',
  'what is happening',
  'qué hay de nuevo',
  'что нового',
  'ما الجديد'
];

function normalizeIntent(intent: IntentResult): IntentResult {
  return {
    ...intent,
    details: {
      action: intent.details?.action ?? undefined,
      target: intent.details?.target ?? undefined,
      context: intent.details?.context ?? undefined
    }
  };
}

// Step definitions
const analyzeIntent = createStep({
  id: 'analyzeIntent',
  description: 'Analyze user intent from message',
  inputSchema: z.object({
    message: z.string(),
    history: z.array(z.any()),
    userId: z.string().optional(),
    language: z.string(),
    // Never the key itself: a run's input is stored and returned (ownKey/access.ts).
    modelSource: z.enum(['own', 'platform']).optional(),
    /** One message sent alone: no history in, nothing remembered. */
    standalone: z.boolean().optional(),
    fetchInstance: z.any().optional(),
    currentPath: z.string().optional(),
    threadKey: z.string().optional()
  }),
  outputSchema: z.object({
    message: z.string(),
    history: z.array(z.any()),
    userId: z.string().optional(),
    language: z.string(),
    // Never the key itself: a run's input is stored and returned (ownKey/access.ts).
    modelSource: z.enum(['own', 'platform']).optional(),
    /** One message sent alone: no history in, nothing remembered. */
    standalone: z.boolean().optional(),
    fetchInstance: z.any().optional(),
    currentPath: z.string().optional(),
    threadKey: z.string().optional(),
    intent: z.object({
      type: z.enum(['timer', 'navigation', 'general', 'report', 'sale', 'task', 'updates']),
      confidence: z.number(),
      details: intentDetailsSchema
    })
  }),
  execute: async ({ inputData }) => {
    const { message, history, language, modelSource } = inputData;
    const apiKey = modelAccessFor(modelSource);
    console.log('🔍 Analyzing intent for:', message);

    const intentAgent = createIntentAgent(apiKey, language);

    // Build conversation context for intent analysis
    // Include last 5 messages for context but focus on the current message
    // Strip parts/tool-call data to avoid Gemini thought_signature errors
    const recentHistory = history.slice(-5);
    const contextMessages = recentHistory
      .filter((msg: any) => {
        const content = msg.content || msg.text || '';
        const role = msg.role || (msg.user ? 'user' : 'assistant');
        // Keep only plain text messages (user or assistant with text content)
        if (typeof content !== 'string' || content.trim() === '') return false;
        // Drop messages that were tool calls/results (role === 'tool')
        if (role === 'tool') return false;
        // Drop messages that contain parts with function calls (Gemini thought_signature issue)
        if (msg.parts && Array.isArray(msg.parts)) {
          const hasFunctionCall = msg.parts.some((part: any) =>
            part.functionCall || part.function_call || (part.type === 'function_call')
          );
          if (hasFunctionCall) return false;
        }
        return true;
      })
      .map((msg: any) => ({
        role: msg.role || (msg.user ? 'user' : 'assistant'),
        content: msg.content || msg.text
      }));

    // Add current message
    contextMessages.push({
      role: 'user',
      content: message
    });

    let result: any;
    result = await traced(intentAgent).generate(contextMessages as any);

    let intent: IntentResult;
    try {
      // Extract JSON from markdown code blocks if present
      let jsonText = result.text.trim();

      // Try to extract from markdown code blocks
      const jsonMatch = jsonText.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        jsonText = jsonMatch[1].trim();
      }

      // Try to extract JSON object from text
      const jsonObjectMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonObjectMatch) {
        jsonText = jsonObjectMatch[0];
      }

      intent = normalizeIntent(JSON.parse(jsonText));

      // Validate the parsed intent has required fields
      if (!intent.type || !intent.confidence || !intent.details) {
        throw new Error('Invalid intent structure');
      }

    } catch (e) {
      console.error('Failed to parse intent:', result.text);
      console.error('Parse error:', e);

      // Try to determine intent from the message content as fallback
      const messageText = message.toLowerCase();
      if (messageText.includes('טיימר') || messageText.includes('timer') ||
        messageText.includes('התחל') || messageText.includes('start') ||
        messageText.includes('עצור') || messageText.includes('stop')) {
        intent = normalizeIntent({
          type: 'timer' as const,
          confidence: 0.7,
          details: {
            action: messageText.includes('התחל') || messageText.includes('start') ? 'start' : 'stop',
            target: null,
            context: 'fallback_parsing'
          }
        });
      } else if (UPDATES_HINTS.some((h) => messageText.includes(h))) {
        // "What's new / what is waiting for me" (PLAN_SMART_NOTICES §6.6).
        intent = normalizeIntent({
          type: 'updates' as const,
          confidence: 0.7,
          details: { action: 'list', target: null, context: 'fallback_parsing' }
        });
      } else if (messageText.includes('מכירה') || messageText.includes('מכרתי') || messageText.includes('sale')) {
        intent = normalizeIntent({
          type: 'sale' as const,
          confidence: 0.7,
          details: {
            action: 'create',
            target: null,
            context: 'fallback_parsing'
          }
        });
      } else {
        intent = normalizeIntent({
          type: 'general' as const,
          confidence: 0.5,
          details: {
            action: 'help',
            target: null,
            context: 'parsing_failed'
          }
        });
      }
    }

    console.log('📊 Intent detected:', intent);

    // Pass through all input data plus the intent
    return {
      ...inputData,
      intent
    };
  }
});

const routeToAgent = createStep({
  id: 'routeToAgent',
  description: 'Route to appropriate agent based on intent',
  inputSchema: z.object({
    message: z.string(),
    history: z.array(z.any()),
    userId: z.string().optional(),
    language: z.string(),
    // Never the key itself: a run's input is stored and returned (ownKey/access.ts).
    modelSource: z.enum(['own', 'platform']).optional(),
    /** One message sent alone: no history in, nothing remembered. */
    standalone: z.boolean().optional(),
    fetchInstance: z.any().optional(),
    currentPath: z.string().optional(),
    threadKey: z.string().optional(),
    intent: z.object({
      type: z.enum(['timer', 'navigation', 'general', 'report', 'sale', 'task', 'updates']),
      confidence: z.number(),
      details: intentDetailsSchema
    })
  }),
  outputSchema: z.object({
    agentResult: z.any(),
    agentType: z.string(),
    intent: z.object({
      type: z.enum(['timer', 'navigation', 'general', 'report', 'sale', 'task', 'updates']),
      confidence: z.number(),
      details: intentDetailsSchema
    })
  }),
  execute: async ({ inputData }) => {
    const {
      message,
      history,
      userId,
      language,
      modelSource,
      standalone,
      intent,
      fetchInstance,
      currentPath,
      threadKey
    } = inputData;
    const apiKey = modelAccessFor(modelSource);

    console.log('🚀 Routing to agent for intent:', intent.type);
    console.log('🌐 Language for agent:', language);

    // Set per-request context for tools to access
    setMcpContext({
      fetchInstance: fetchInstance,
      userId: userId,
      isInternalBot: true, // JWT-authenticated — ownership checks are relaxed
      lang: language,
      fullHistory: history,
      currentMessage: message,
      intent,
      // The route's PROMPT_GUARD mode, read by the agents' tool-result guard.
      promptGuard: getMcpContext()?.promptGuard,
      modelSource
    });

    let agent: any;
    let agentType = intent.type;

    switch (intent.type) {
      case 'timer':
        if (!userId) {
          // Unregistered users can't use timer functions
          agent = createGeneralHelpAgent(apiKey, language);
          agentType = 'general';
        } else {
          agent = createTimerAgent(apiKey, language, userId);
        }
        break;

      case 'navigation':
        // Navigation is available for all users, but some pages require authentication
        agent = createNavigationAgent(apiKey, language, userId);
        break;

      case 'report':
        // Report/contact — handled by the general help agent which has reportIssueTool
        agent = createGeneralHelpAgent(apiKey, language);
        agentType = 'report';
        break;

      case 'sale':
        if (!userId) {
          agent = createGeneralHelpAgent(apiKey, language);
          agentType = 'general';
        } else {
          agent = createSaleAgent(apiKey, language, userId);
          agentType = 'sale';
        }
        break;

      case 'updates':
        // What waits for the member — there is nothing to tell a guest.
        if (!userId) {
          agent = createGeneralHelpAgent(apiKey, language);
          agentType = 'general';
        } else {
          agent = createUpdatesAgent(apiKey, language, userId);
          agentType = 'updates';
        }
        break;

      case 'task':
        if (!userId) {
          // Creating tasks requires a registered, project-member user.
          agent = createGeneralHelpAgent(apiKey, language);
          agentType = 'general';
        } else {
          agent = createTaskAgent(apiKey, language, userId);
          agentType = 'task';
        }
        break;

      default:
        agent = createGeneralHelpAgent(apiKey, language);
        agentType = 'general';
    }

    // Persistent memory (docs/done/PLAN_CHAT_MEMORY.md): when the user is
    // registered and a durable store is configured, Mastra replays the thread
    // from Postgres and injects the user's structured working memory. In that
    // mode the client's `history` array is NOT re-sent — doing both duplicates
    // every turn in storage and lets client timestamps reorder the thread.
    const memoryScope = standalone
      ? undefined
      : buildChatMemoryScope(
          userId,
          threadKey,
          { projectId: extractProjectId(currentPath) ?? undefined, language },
          modelSource
        );

    // Build conversation messages - limit to last 10 messages to avoid context overflow
    // For Google/Gemini models: strip any messages that contain tool calls or non-text parts
    // to avoid the "thought_signature" error when replaying history with tool invocations.
    // (Memory-replayed history keeps the signatures, so this only applies to the
    // client-history fallback below.)
    const recentHistory = memoryScope ? [] : history.slice(-10);
    const messages = recentHistory
      .filter((msg: any) => {
        const content = msg.content || msg.text || '';
        // Keep only plain text messages (user or assistant with text content)
        if (typeof content !== 'string' || content.trim() === '') return false;
        // Drop messages that were tool calls/results (role === 'tool')
        const role = msg.role || (msg.user ? 'user' : 'assistant');
        if (role === 'tool') return false;
        // Drop messages that contain parts with function calls (Gemini thought_signature issue)
        if (msg.parts && Array.isArray(msg.parts)) {
          const hasFunctionCall = msg.parts.some((part: any) =>
            part.functionCall || part.function_call || (part.type === 'function_call')
          );
          if (hasFunctionCall) return false;
        }
        return true;
      })
      .map((msg: any) => ({
        role: msg.role || (msg.user ? 'user' : 'assistant'),
        content: msg.content || msg.text
        // Intentionally omit `parts` — Gemini requires thought_signatures on tool-call parts
        // from previous turns, which we don't have when replaying from client-side history.
      }));

    // Inject a compact project snapshot when the user is on a /moach/ page.
    // Passed as a per-call system message, not merged into the user turn: it is
    // regenerated every request, and merging it would persist a stale copy of
    // the snapshot inside the stored conversation.
    const projectPreamble = await buildProjectContextPreamble(
      currentPath,
      userId,
      language,
      fetchInstance
    );

    messages.push({
      role: 'user',
      content: message
    });

    console.log(
      `🤖 Executing ${agentType} agent with ${messages.length} messages${
        projectPreamble ? ' (+project context)' : ''
      }${memoryScope ? ` (memory thread ${memoryScope.thread.id})` : ''}`
    );
    console.log(
      '📝 Recent messages:',
      messages.map((m) => `${m.role}: ${m.content.substring(0, 50)}...`)
    );

    console.log('📤 Routing input intent details:', JSON.stringify(intent.details, null, 2));

    const result = await traced(agent).generate(messages, {
      fetchInstance: fetchInstance,
      userId: userId,
      intent: intent,
      maxSteps: DEFAULT_AGENT_MAX_STEPS,
      toolChoice: 'auto',
      ...(projectPreamble ? { system: projectPreamble } : {}),
      ...(memoryScope ? { memory: memoryScope } : {})
    });
    function logAgentResult(result: any) {
      const cleanResult = {
        text: result.text,
        usage: result.usage
          ? {
            inputTokens: result.usage.inputTokens,
            outputTokens: result.usage.outputTokens,
            totalTokens: result.usage.totalTokens
          }
          : undefined,
        finishReason: result.finishReason,
        warnings: result.warnings,
        hasSteps: Boolean(result.steps?.length),
        hasToolCalls: Boolean(result.toolCalls?.length)
      };

      console.log('🔍 Agent result:', cleanResult);
    }
    logAgentResult(result);
    console.log(
      '🔧 Tool calls in response:',
      result.response?.messages?.filter((m: any) => m.role === 'tool')
        ?.length || 0
    );
    // Clean up per-request context
    clearMcpContext();

    return {
      agentResult: result,
      agentType: agentType,
      intent: intent
    };
  }
});

const processResponse = createStep({
  id: 'processResponse',
  description: 'Process agent response and extract actions',
  inputSchema: z.object({
    agentResult: z.any(),
    agentType: z.string(),
    intent: z.object({
      type: z.enum(['timer', 'navigation', 'general', 'report', 'sale', 'task', 'updates']),
      confidence: z.number(),
      details: intentDetailsSchema
    })
  }),
  outputSchema: z.object({
    reply: z.string(),
    intent: z.any().optional(),
    agentType: z.string().optional(),
    modelId: z.string().optional(),
    navigation: z.any().optional(),
    timerAction: z.any().optional(),
    dataUpdate: z.any().optional(),
    projectCreation: z.any().optional(),
    taskCreation: z.any().optional(),
    rawAgentMessages: z.array(z.any()).optional(),
    components: z.array(z.any()).optional()
  }),
  execute: async ({ inputData }) => {
    const { agentResult, agentType, intent } = inputData;
    console.log('⚙️ Processing agent response. Agent text:', agentResult.text);
    console.log('⚙️ Agent tool results (if any):', agentResult.response?.messages?.filter((m: any) => m.role === 'tool')?.length || 0);

    let response: ChatOutput = {
      reply: getAgentReply(agentResult),
      intent: intent as any,
      agentType: agentType,
      modelId: agentResult.response?.modelId,
      rawAgentMessages: agentResult.response?.messages
    };
    const hasMissionListComponent = () =>
      Boolean(response.components?.some((component) => component.type === 'mission_list'));

    // Extract tool results if any
    if (agentResult.response && agentResult.response.messages) {
      const toolMessages = agentResult.response.messages.filter(
        (msg: any) => msg.role === 'tool'
      );

      for (const toolMessage of toolMessages) {
        for (const toolResult of toolMessage.content) {
          const name = toolResult.toolName;
          const output = toolResult.output?.value || toolResult.output;
          
          console.log(`🔧 Tool executed: ${name}`, output);

          // Handle navigation
          if ((name === 'navigateToPageTool' || name === 'navigateToPage') && output?.success) {
            response.navigation = output.navigation;
          }

          // Handle timer actions
          if (
            (
              name === 'timerActionTool' ||
              name === 'timerAction' ||
              name === 'start_timer' ||
              name === 'stop_timer'
            ) &&
            output
          ) {
            response.timerAction = output;
          }

          // Handle data updates
          if ((name === 'updateDataTool' || name === 'updateData') && output) {
            response.dataUpdate = output;
          }

          // Handle new project creation
          if (name === 'createProjectTool' && output?.success) {
            response.projectCreation = output;
            if (output.navigation) {
              response.navigation = output.navigation;
            }
          }

          // Handle new task (Act) creation
          if (name === 'createTaskTool' && output?.success) {
            response.taskCreation = output;
          }

          // Handle mission list representation (interactive buttons)
          if (
            (name === 'listUserMissions' || name === 'listUserMissionsTool') &&
            output?.success &&
            output?.missions?.length > 1
          ) {
            console.log('✨ Generating mission list component for UI');
            if (!response.components) response.components = [];
            
            // Ensure we don't duplicate the list if multiple tools return missions
            const missions = output.missions.map((m: any) => ({
              id: m.id,
              name: m.name,
              projectName: m.projectName || 'פרויקט כללי',
              action: 'start_timer'
            }));

            if (!hasMissionListComponent()) {
              response.components.push({
                type: 'mission_list',
                props: { missions }
              });
            }

            if (intent?.type === 'timer' && intent?.details?.action === 'start') {
              response.reply = 'מצאתי כמה משימות מתאימות. בחר מהרשימה את המשימה שתרצה להפעיל עבורה טיימר.';
            }
          }

          // Handle sale product list
          if (name === 'saleActionTool' && output?.success && output?.products?.length > 0) {
            console.log('🛍️ Generating product_list component for UI');
            if (!response.components) response.components = [];
            response.components.push({
              type: 'product_list',
              props: {
                products: output.products,
                userId: output.userId
              }
            });
          }

          if (
            (
              name === 'timerActionTool' ||
              name === 'timerAction' ||
              name === 'start_timer' ||
              name === 'stop_timer'
            ) &&
            output?.requiresSelection &&
            output?.missions?.length > 1
          ) {
            if (!response.components) response.components = [];

            response.reply = 'מצאתי כמה משימות מתאימות. בחר מהרשימה את המשימה שתרצה להפעיל עבורה טיימר.';
            response.timerAction = undefined;
            if (!hasMissionListComponent()) {
              response.components.push({
                type: 'mission_list',
                props: {
                  missions: output.missions.map((m: any) => ({
                    id: m.id,
                    name: m.name,
                    projectName: m.projectName || 'פרויקט כללי',
                    action: 'start_timer'
                  }))
                }
              });
            }
          }
        }
      }
    }

    console.log('✅ Final response:', response);
    return response;
  }
});

// Create the workflow with proper chaining
const chatWorkflow = createWorkflow({
  id: 'chat-workflow',
  inputSchema: z.object({
    message: z.string(),
    history: z.array(z.any()),
    userId: z.string().optional(),
    language: z.string(),
    // Never the key itself: a run's input is stored and returned (ownKey/access.ts).
    modelSource: z.enum(['own', 'platform']).optional(),
    /** One message sent alone: no history in, nothing remembered. */
    standalone: z.boolean().optional(),
    fetchInstance: z.any().optional(),
    currentPath: z.string().optional(),
    threadKey: z.string().optional()
  }),
  outputSchema: z.object({
    reply: z.string(),
    intent: z.any().optional(),
    agentType: z.string().optional(),
    modelId: z.string().optional(),
    navigation: z.any().optional(),
    timerAction: z.any().optional(),
    dataUpdate: z.any().optional(),
    projectCreation: z.any().optional(),
    taskCreation: z.any().optional(),
    components: z.array(z.any()).optional()
  })
})
  .then(analyzeIntent)
  .then(routeToAgent)
  .then(processResponse);

chatWorkflow.commit();

export { chatWorkflow };


