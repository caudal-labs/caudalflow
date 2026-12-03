import type { ChatMessage, LLMConfig } from '../types/chat';
import type { StreamCallbacks } from './providers/types';
import { getProvider } from './providers/registry';
import { useSettingsStore } from '../stores/settingsStore';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { applyUserSystemPrompt, combineUserSystemPrompts } from '../utils/userSystemPrompt';

/** The user's global + active-workspace system prompt, combined. Empty if neither is set. */
export function getUserSystemPrompt(): string {
  const globalPrompt = useSettingsStore.getState().systemPrompt;
  const workspacePrompt = useWorkspaceStore.getState().getActiveWorkspace()?.systemPrompt;
  return combineUserSystemPrompts(globalPrompt, workspacePrompt);
}

/**
 * Stream a chat reply. This is the single entry point for user-facing chat
 * (root, branch and merge nodes), so the user's system prompts are applied here
 * for every provider. Internal utility calls (e.g. generateTitle) call the
 * provider directly and do not receive them.
 */

export function streamChat(
  messages: ChatMessage[],
  callbacks: StreamCallbacks,
  signal: AbortSignal
) {
  const config = useSettingsStore.getState().llmConfig;
  const provider = getProvider(config.providerId);

  if (!provider) {
    callbacks.onError(new Error(`Unknown provider: ${config.providerId}`));
    return;
  }

  provider.streamChat(
    applyUserSystemPrompt(messages, getUserSystemPrompt()),
    config,
    callbacks,
    signal
  );
}

export function generateTitle(
  userMessage: string,
  assistantMessage: string,
  onTitle: (title: string) => void
): void {
  const config = useSettingsStore.getState().llmConfig;
  const provider = getProvider(config.providerId);
  if (!provider) return;

  // Room for the reasoning current models do before answering; the title itself is short.
  const titleConfig: LLMConfig = { ...config, maxTokens: 1024, purpose: 'utility' };
  const messages: ChatMessage[] = [
    {
      id: 'system',
      role: 'system',
      content:
        'Generate a concise 3-6 word title summarizing this conversation. Reply with ONLY the title, no quotes or extra punctuation.',
      timestamp: 0,
    },
    {
      id: 'context',
      role: 'user',
      content: `User: ${userMessage}\n\nAssistant: ${assistantMessage.slice(0, 300)}`,
      timestamp: 0,
    },
  ];

  let title = '';
  const controller = new AbortController();
  provider.streamChat(
    messages,
    titleConfig,
    {
      onToken: (token) => {
        title += token;
      },
      onDone: () => {
        const cleaned = title.trim().replace(/^["']|["']$/g, '');
        if (cleaned) onTitle(cleaned);
      },
      onError: () => {},
    },
    controller.signal,
  );
}
