import type { LLMProvider, StreamCallbacks } from './types';
import type { ChatMessage, LLMConfig } from '../../types/chat';
import {
  ANTHROPIC_FALLBACK_BETA,
  anthropicSupportsEffort,
  anthropicSupportsFallback,
} from './models';

function toAnthropicMessages(messages: ChatMessage[]) {
  return messages.map((m) => {
    if (m.images && m.images.length > 0) {
      return {
        role: m.role,
        content: [
          ...m.images.map((img) => ({
            type: 'image',
            source: {
              type: 'base64',
              media_type: img.mimeType,
              data: img.base64,
            },
          })),
          ...(m.content ? [{ type: 'text', text: m.content }] : []),
        ],
      };
    }

    return { role: m.role, content: m.content };
  });
}

const REFUSAL_MESSAGE = 'The model declined to answer this request.';

/**
 * Messages API request body. Sampling parameters (`temperature`) are not sent:
 * current Claude models reject them. Utility calls run at low effort so thinking
 * stays short; supported models get the server-side refusal fallback.
 */
export function buildAnthropicBody(
  nonSystemMessages: ChatMessage[],
  systemMessages: ChatMessage[],
  config: LLMConfig
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model: config.model,
    messages: toAnthropicMessages(nonSystemMessages),
    max_tokens: config.maxTokens,
    stream: true,
  };

  if (systemMessages.length > 0) {
    body.system = systemMessages.map((m) => m.content).join('\n\n');
  }
  if (config.purpose === 'utility' && anthropicSupportsEffort(config.model)) {
    body.output_config = { effort: 'low' };
  }
  if (anthropicSupportsFallback(config.model)) {
    body.fallbacks = 'default';
  }
  return body;
}

export const AnthropicProvider: LLMProvider = {
  id: 'anthropic',
  name: 'Anthropic',

  async streamChat(
    messages: ChatMessage[],
    config: LLMConfig,
    callbacks: StreamCallbacks,
    signal: AbortSignal
  ) {
    // Anthropic expects system as a top-level field, not in the messages array
    const systemMessages = messages.filter((m) => m.role === 'system');
    const nonSystemMessages = messages.filter((m) => m.role !== 'system');

    const body = buildAnthropicBody(nonSystemMessages, systemMessages, config);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'x-llm-provider': 'anthropic',
      'x-api-key': config.apiKey || '',
    };
    if (body.fallbacks) headers['anthropic-beta'] = ANTHROPIC_FALLBACK_BETA;

    try {
      const response = await fetch('/api/llm', {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API error ${response.status}: ${errorText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');

      const decoder = new TextDecoder();
      let buffer = '';
      let receivedText = false;
      let refused = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (signal.aborted) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;
          const data = trimmed.slice(6);

          try {
            const parsed = JSON.parse(data);

            if (parsed.type === 'content_block_delta' && parsed.delta?.type === 'text_delta') {
              receivedText = true;
              callbacks.onToken(parsed.delta.text);
            }

            if (parsed.type === 'message_delta' && parsed.delta?.stop_reason === 'refusal') {
              refused = true;
            }

            if (parsed.type === 'message_stop') {
              if (refused && !receivedText) {
                callbacks.onError(new Error(REFUSAL_MESSAGE));
              } else {
                callbacks.onDone();
              }
              return;
            }

            if (parsed.type === 'error') {
              throw new Error(parsed.error?.message ?? 'Unknown stream error');
            }
          } catch (e) {
            if (e instanceof Error && e.message.startsWith('API error')) throw e;

            if (e instanceof Error && e.message !== 'Unknown stream error' &&
                !e.message.includes('stream error')) {
              continue;
            }

            if (e instanceof Error) {
              throw e;
            }
          }
        }
      }

      callbacks.onDone();
    } catch (error) {
      if (signal.aborted) return;
      callbacks.onError(error instanceof Error ? error : new Error(String(error)));
    }
  },
};