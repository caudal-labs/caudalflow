import type { ChatMessage } from '../types/chat';

function clean(prompt: unknown): string {
  return typeof prompt === 'string' ? prompt.trim() : '';
}

/**
 * Combine the user's global and per-workspace system prompts.
 * Global comes first, then workspace, separated by a blank line.
 * Empty (or missing, for data saved before these fields existed) prompts are skipped.
 */
export function combineUserSystemPrompts(
  globalPrompt: string | undefined,
  workspacePrompt: string | undefined
): string {
  return [clean(globalPrompt), clean(workspacePrompt)].filter(Boolean).join('\n\n');
}

/**
 * Add the user's system prompt to an outgoing chat request.
 *
 * The app's own internal system prompt (root/branch/merge) is kept, and the
 * user's prompt is appended after it, merged into the last leading system
 * message so every provider sees one coherent system instruction. If the
 * request has no leading system message, a new one is prepended.
 * Returns a new array; stored conversation messages are not mutated.
 */
export function applyUserSystemPrompt(
  messages: ChatMessage[],
  userPrompt: string
): ChatMessage[] {
  if (!userPrompt) return messages;

  let lastLeadingSystem = -1;
  while (messages[lastLeadingSystem + 1]?.role === 'system') {
    lastLeadingSystem++;
  }

  if (lastLeadingSystem === -1) {
    return [
      { id: 'user-system-prompt', role: 'system', content: userPrompt, timestamp: 0 },
      ...messages,
    ];
  }

  const target = messages[lastLeadingSystem];
  const content = target.content ? `${target.content}\n\n${userPrompt}` : userPrompt;
  return messages.map((m, i) => (i === lastLeadingSystem ? { ...m, content } : m));
}
