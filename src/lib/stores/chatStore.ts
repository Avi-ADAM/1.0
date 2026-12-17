import { get, writable } from 'svelte/store';
import { browser } from '$app/environment';
import type { ChatComponent } from '$lib/types/chat';
import type { ChatAiSource } from '$lib/ai/ownKey';

export interface BotMessage {
  text: string;
  user: boolean;
  /**
   * Rich cards the answer came with (a timer edit card, a mission list, …).
   * They live on the message rather than beside it so both chat surfaces — the
   * popup and /chat — show the same answer, and so a card the assistant said
   * would appear is still there after a reload.
   */
  components?: ChatComponent[];
  /**
   * Said on the member's own AI key (PLAN_OWN_AI_KEY). The history goes back to
   * the server with every message; the server drops these from any turn the
   * site's own models answer, so removing the key does not send them there.
   */
  own?: boolean;
}

const STORAGE_KEY = 'bot_message_history';
const THREAD_KEY = 'bot_thread_id';

/**
 * Conversation id sent to /api/chat as `threadId`.
 *
 * The server keeps the real conversation (messages + the user's structured
 * working memory) in Mastra/Postgres — see docs/done/PLAN_CHAT_MEMORY.md — and this
 * is the handle to it. It must therefore outlive a reload, which is why it sits
 * in localStorage next to the message history, and it is regenerated on
 * `clear()` so "new conversation" starts a genuinely new server-side thread
 * instead of silently continuing the old one.
 *
 * It is not a secret and grants nothing on its own: the server namespaces it
 * under the authenticated user id before it reaches memory.
 */
function newThreadId(): string {
  if (browser && crypto?.randomUUID) return crypto.randomUUID();
  return `t${Date.now()}${Math.random().toString(36).slice(2, 10)}`;
}

function readThreadId(): string {
  if (!browser) return 'default';
  try {
    const stored = localStorage.getItem(THREAD_KEY);
    if (stored) return stored;
    const fresh = newThreadId();
    localStorage.setItem(THREAD_KEY, fresh);
    return fresh;
  } catch {
    return newThreadId();
  }
}

function createChatStore() {
  // Initialize from localStorage if available
  let initial: BotMessage[] = [];
  if (browser) {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) initial = JSON.parse(stored);
    } catch { /* ignore */ }
  }

  const { subscribe, set, update } = writable<BotMessage[]>(initial);

  // Auto-persist to localStorage
  if (browser) {
    subscribe((msgs) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(msgs));
    });
  }

  return {
    subscribe,
    set,
    update,
    addMessage(msg: BotMessage) {
      update((msgs) => [...msgs, msg]);
    },
    /** The last thing the member wrote went to their own AI key — see `BotMessage.own`. */
    markLastUserOwn() {
      update((msgs) => {
        const i = msgs.findLastIndex((m) => m.user);
        return i < 0 ? msgs : msgs.map((m, at) => (at === i ? { ...m, own: true } : m));
      });
    },
    /** Current server-side conversation id — send it with every chat request. */
    threadId() {
      return readThreadId();
    },
    clear() {
      set([]);
      if (browser) {
        try {
          localStorage.setItem(THREAD_KEY, newThreadId());
        } catch { /* ignore */ }
      }
    }
  };
}

export const chatMessages = createChatStore();

/**
 * Who answers this member's chat, for the line above the input. Null = nothing
 * to show: a guest, or a site where connecting a key is not available.
 */
export const chatAi = writable<ChatAiSource | null>(null);

export async function loadChatAi() {
  try {
    const res = await fetch('/api/ai-key');
    chatAi.set(res.ok ? ((await res.json()).ai ?? null) : null);
  } catch {
    chatAi.set(null);
  }
}

/** Takes the answer's own account of who gave it; returns whether it was the member's key. */
export function noteChatAi(ai: ChatAiSource | undefined): boolean {
  const own = ai?.source === 'own';
  if (ai && (own || get(chatAi))) chatAi.set(ai);
  return own;
}

/** No answer came back: assume the key was used unless we know otherwise. */
export const lastKnownOwn = (): boolean => get(chatAi)?.source === 'own';
