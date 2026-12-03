import type { LLMProvider, StreamCallbacks } from './types';
import type { ChatMessage, LLMConfig } from '../../types/chat';
import { supportsTemperature, tokenLimitField, utilityParams } from './models';

function toOpenAIMessages(messages: ChatMessage[]) {
  return messages.map((m, index) => {
    const isLast = index === messages.length - 1;

    const validImages =
      isLast
        ? m.images?.filter(
            (img) =>
              img &&
              img.base64 &&
              img.mimeType?.startsWith('image/')
          ) || []
        : []; 

    if (validImages.length > 0) {
      return {
        role: m.role,
        content: [
          ...(m.content
            ? [{ type: 'text', text: m.content }]
            : []),
          ...validImages.map((img) => ({
            type: 'image_url',
            image_url: {
              url: `data:${img.mimeType};base64,${img.base64}`,
            },
          })),
        ],
      };
    }

    return { role: m.role, content: m.content };
  });
}

/**
 * Chat Completions request body. `temperature` is only sent to models that accept it
 * (reasoning models reject it), the token limit uses the provider's field name, and
 * utility calls keep reasoning short.
 */
export function buildChatCompletionsBody(
  providerId: string,
  messages: ChatMessage[],
  config: LLMConfig
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model: config.model,
    messages: toOpenAIMessages(messages),
    [tokenLimitField(providerId)]: config.maxTokens,
    stream: true,
  };
  if (supportsTemperature(providerId, config.model)) {
    body.temperature = config.temperature;
  }
  if (config.purpose === 'utility') {
    Object.assign(body, utilityParams(providerId, config.model));
  }
  return body;
}

/** A provider that speaks the OpenAI Chat Completions API through the BFF `/api/llm` proxy. */
export function createChatCompletionsProvider(id: string, name: string): LLMProvider {
  return {
    id,
    name,
    supportsVision: true,

    async streamChat(
      messages: ChatMessage[],
      config: LLMConfig,
      callbacks: StreamCallbacks,
      signal: AbortSignal
    ) {
      const body = buildChatCompletionsBody(id, messages, config);

      try {
        const response = await fetch('/api/llm', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-llm-provider': id,
            'x-api-key': config.apiKey || '',
            ...(config.region ? { 'x-llm-region': config.region } : {}),
          },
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
            if (data === '[DONE]') {
              callbacks.onDone();
              return;
            }
            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) {
                callbacks.onToken(content);
              }
            } catch {
                continue;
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
}

export const OpenAIProvider: LLMProvider = createChatCompletionsProvider('openai', 'OpenAI');
