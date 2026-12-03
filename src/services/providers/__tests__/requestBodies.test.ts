import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AnthropicProvider, buildAnthropicBody } from '../anthropic';
import { buildChatCompletionsBody } from '../openai';
import { GeminiProvider } from '../gemini';
import { QwenProvider } from '../qwen';
import type { ChatMessage, LLMConfig } from '../../../types/chat';

const config: LLMConfig = {
  providerId: 'anthropic',
  providerName: 'Anthropic',
  endpoint: '',
  apiKey: 'key',
  model: 'claude-opus-5-5',
  temperature: 0.7,
  maxTokens: 2048,
  mockDelay: 0,
};

const system: ChatMessage[] = [{ id: 's', role: 'system', content: 'SYS', timestamp: 0 }];
const user: ChatMessage[] = [{ id: 'u', role: 'user', content: 'Hi', timestamp: 0 }];

function sseResponse(events: unknown[]) {
  const text = events.map((e) => `data: ${JSON.stringify(e)}\n`).join('');
  let sent = false;
  return {
    ok: true,
    body: {
      getReader: () => ({
        read: async () => {
          if (sent) return { done: true, value: undefined };
          sent = true;
          return { done: false, value: new TextEncoder().encode(text) };
        },
      }),
    },
  };
}

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Anthropic request body', () => {
  it('never sends temperature', () => {
    const body = buildAnthropicBody(user, system, config);
    expect(body).not.toHaveProperty('temperature');
    expect(body.system).toBe('SYS');
    expect(body.max_tokens).toBe(2048);
  });

  it('asks for the server-side refusal fallback on supported models', () => {
    expect(buildAnthropicBody(user, [], config).fallbacks).toBe('default');
    expect(buildAnthropicBody(user, [], { ...config, model: 'claude-haiku-5-5' }))
      .not.toHaveProperty('fallbacks');
  });

  it('uses low effort for utility calls only', () => {
    expect(buildAnthropicBody(user, [], { ...config, purpose: 'utility' }).output_config)
      .toEqual({ effort: 'low' });
    expect(buildAnthropicBody(user, [], config)).not.toHaveProperty('output_config');
    expect(buildAnthropicBody(user, [], { ...config, model: 'claude-haiku-4-5', purpose: 'utility' }))
      .not.toHaveProperty('output_config');
  });

  it('sends the fallback beta header with a fallback request', async () => {
    fetchMock.mockResolvedValue(sseResponse([{ type: 'message_stop' }]));
    await new Promise<void>((resolve, reject) =>
      AnthropicProvider.streamChat(user, config, { onToken: () => {}, onDone: resolve, onError: reject },
        new AbortController().signal)
    );
    const headers = fetchMock.mock.calls[0][1].headers as Record<string, string>;
    expect(headers['anthropic-beta']).toBe('server-side-fallback-2026-07-01');
  });

  it('reports a refusal with no text as an error', async () => {
    fetchMock.mockResolvedValue(sseResponse([
      { type: 'message_delta', delta: { stop_reason: 'refusal' } },
      { type: 'message_stop' },
    ]));
    const error = await new Promise<Error>((resolve, reject) =>
      AnthropicProvider.streamChat(user, config, { onToken: () => {}, onDone: () => reject(new Error('done')), onError: resolve },
        new AbortController().signal)
    );
    expect(error.message).toMatch(/declined/);
  });

  it('streams text and ignores thinking deltas', async () => {
    fetchMock.mockResolvedValue(sseResponse([
      { type: 'content_block_delta', delta: { type: 'thinking_delta', thinking: '' } },
      { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Hello' } },
      { type: 'message_stop' },
    ]));
    let text = '';
    await new Promise<void>((resolve, reject) =>
      AnthropicProvider.streamChat(user, config, { onToken: (t) => { text += t; }, onDone: resolve, onError: reject },
        new AbortController().signal)
    );
    expect(text).toBe('Hello');
  });
});

describe('Chat Completions request body', () => {
  it('omits temperature for OpenAI reasoning models and keeps it for older ones', () => {
    expect(buildChatCompletionsBody('openai', user, { ...config, model: 'gpt-6.2-sol' }))
      .not.toHaveProperty('temperature');
    expect(buildChatCompletionsBody('openai', user, { ...config, model: 'gpt-4o' }).temperature).toBe(0.7);
  });

  it('keeps temperature for Gemini', () => {
    expect(buildChatCompletionsBody('gemini', user, { ...config, model: 'gemini-4-hydrogen' }).temperature)
      .toBe(0.7);
  });

  it('asks for low reasoning effort on utility calls', () => {
    expect(buildChatCompletionsBody('gemini', user, { ...config, model: 'gemini-4-hydrogen', purpose: 'utility' })
      .reasoning_effort).toBe('low');
    expect(buildChatCompletionsBody('openai', user, { ...config, model: 'gpt-6.2-sol' }))
      .not.toHaveProperty('reasoning_effort');
  });

  it('routes Gemini requests to the BFF as the gemini provider', async () => {
    fetchMock.mockResolvedValue(sseResponse([{ choices: [{ delta: { content: 'Hi' } }] }]));
    let text = '';
    await new Promise<void>((resolve, reject) =>
      GeminiProvider.streamChat(user, { ...config, providerId: 'gemini', model: 'gemini-4-hydrogen' },
        { onToken: (t) => { text += t; }, onDone: resolve, onError: reject }, new AbortController().signal)
    );
    expect(fetchMock.mock.calls[0][0]).toBe('/api/llm');
    expect((fetchMock.mock.calls[0][1].headers as Record<string, string>)['x-llm-provider']).toBe('gemini');
    expect(text).toBe('Hi');
  });

  it('uses max_tokens and no reasoning for DeepSeek utility calls', () => {
    const body = buildChatCompletionsBody('deepseek', user, { ...config, model: 'deepseek-flash', purpose: 'utility' });
    expect(body.max_tokens).toBe(2048);
    expect(body).not.toHaveProperty('max_completion_tokens');
    expect(body.reasoning_effort).toBe('none');
  });

  it('turns Qwen thinking off for utility calls only', () => {
    expect(buildChatCompletionsBody('qwen', user, { ...config, model: 'qwen3.7-plus', purpose: 'utility' }).enable_thinking)
      .toBe(false);
    expect(buildChatCompletionsBody('qwen', user, { ...config, model: 'qwen3.7-plus' }))
      .not.toHaveProperty('enable_thinking');
  });

  it('sends the Qwen region to the BFF', async () => {
    fetchMock.mockResolvedValue(sseResponse([{ choices: [{ delta: { content: 'Hi' } }] }]));
    await new Promise<void>((resolve, reject) =>
      QwenProvider.streamChat(user, { ...config, providerId: 'qwen', model: 'qwen3.7-plus', region: 'intl' },
        { onToken: () => {}, onDone: resolve, onError: reject }, new AbortController().signal)
    );
    const headers = fetchMock.mock.calls[0][1].headers as Record<string, string>;
    expect(headers['x-llm-provider']).toBe('qwen');
    expect(headers['x-llm-region']).toBe('intl');
  });

  it('ignores reasoning_content and streams only the answer', async () => {
    fetchMock.mockResolvedValue(sseResponse([
      { choices: [{ delta: { reasoning_content: 'thinking...' } }] },
      { choices: [{ delta: { content: 'Answer' } }] },
    ]));
    let text = '';
    await new Promise<void>((resolve, reject) =>
      QwenProvider.streamChat(user, { ...config, providerId: 'qwen', model: 'qwen3.7-plus' },
        { onToken: (t) => { text += t; }, onDone: resolve, onError: reject }, new AbortController().signal)
    );
    expect(text).toBe('Answer');
  });

  it('routes Fireworks through the BFF with thinking off for titles', async () => {
    const model = 'accounts/fireworks/models/deepseek-v4p1-flash';
    expect(buildChatCompletionsBody('fireworks', user, { ...config, model, purpose: 'utility' }).reasoning_effort)
      .toBe('none');
    fetchMock.mockResolvedValue(sseResponse([
      { choices: [{ delta: { reasoning_content: '...' } }] },
      { choices: [{ delta: { content: 'Hi' } }] },
    ]));
    const { FireworksProvider } = await import('../fireworks');
    let text = '';
    await new Promise<void>((resolve, reject) =>
      FireworksProvider.streamChat(user, { ...config, providerId: 'fireworks', model },
        { onToken: (t) => { text += t; }, onDone: resolve, onError: reject }, new AbortController().signal)
    );
    expect((fetchMock.mock.calls[0][1].headers as Record<string, string>)['x-llm-provider']).toBe('fireworks');
    expect(text).toBe('Hi');
  });
});
