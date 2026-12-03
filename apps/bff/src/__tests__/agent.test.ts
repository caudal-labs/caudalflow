import { describe, it, expect } from 'vitest';
import { simulateReadableStream } from 'ai';
import type { LanguageModelV3StreamPart } from '@ai-sdk/provider';
import { MockLanguageModelV3 } from 'ai/test';
import { handleAgentRequest } from '../agent';
import type { AgentTarget } from '../providers';
import type { AgentEvent } from '../../../../src/services/agent/types';

const usage = {
  inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 5, text: 5, reasoning: 0 },
};

function mockModel(chunks: LanguageModelV3StreamPart[]): MockLanguageModelV3 {
  return new MockLanguageModelV3({
    doStream: async () => ({ stream: simulateReadableStream({ chunks }) }),
  });
}

async function readEvents(response: Response): Promise<AgentEvent[]> {
  const text = await response.text();
  return text
    .split('\n')
    .filter((line) => line.startsWith('data: '))
    .map((line) => JSON.parse(line.slice(6)) as AgentEvent);
}

const body = {
  messages: [{ role: 'user', content: 'Create a chat about Rome' }],
  canvasState: { nodes: [] },
  llmConfig: { providerId: 'fireworks', model: 'accounts/fireworks/models/kimi-k3', temperature: 0.5 },
};
const env = { FIREWORKS_API_KEY: 'env-key' };

describe('handleAgentRequest', () => {
  it('streams text and tool calls, then the step messages', async () => {
    const model = mockModel([
      { type: 'stream-start', warnings: [] },
      { type: 'text-start', id: 't1' },
      { type: 'text-delta', id: 't1', delta: 'On it.' },
      { type: 'text-end', id: 't1' },
      { type: 'tool-call', toolCallId: 'call-1', toolName: 'createChatNode', input: JSON.stringify({ topic: 'Rome' }) },
      { type: 'finish', finishReason: { unified: 'tool-calls', raw: 'tool_calls' }, usage },
    ]);
    let seen: AgentTarget | undefined;
    const response = await handleAgentRequest(body, undefined, {
      env,
      createModel: (target) => {
        seen = target;
        return model;
      },
    });

    expect(response.headers.get('Content-Type')).toBe('text/event-stream');
    const events = await readEvents(response);
    expect(events[0]).toEqual({ type: 'text_delta', delta: 'On it.' });
    expect(events[1]).toEqual({ type: 'tool_call', toolCallId: 'call-1', toolName: 'createChatNode', input: { topic: 'Rome' } });
    const finish = events[2];
    expect(finish.type).toBe('step_finish');
    if (finish.type !== 'step_finish') return;
    expect(finish.finishReason).toBe('tool-calls');
    expect(finish.messages[0]).toMatchObject({ role: 'assistant' });

    expect(seen).toMatchObject({ providerId: 'fireworks', model: 'accounts/fireworks/models/kimi-k3', apiKey: 'env-key' });
    const call = model.doStreamCalls[0];
    expect(call.temperature).toBe(0.5);
    expect(call.tools?.map((tool) => tool.name)).toContain('mergeChatNodes');
    const system = call.prompt[0];
    expect(system.role).toBe('system');
    expect(JSON.stringify(system.content)).toContain('CURRENT CANVAS STATE');
  });

  it('turns provider errors into an error event', async () => {
    const model = mockModel([
      { type: 'stream-start', warnings: [] },
      { type: 'error', error: new Error('rate limited') },
    ]);
    const response = await handleAgentRequest(body, undefined, { env, createModel: () => model });
    const events = await readEvents(response);
    expect(events).toContainEqual({ type: 'error', error: 'rate limited' });
    expect(events.some((event) => event.type === 'step_finish')).toBe(false);
  });

  it('refuses the mock provider with a friendly message', async () => {
    const response = await handleAgentRequest({ ...body, llmConfig: { providerId: 'mock' } }, undefined, { env });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: 'mock' });
  });

  it('reports a missing key', async () => {
    const response = await handleAgentRequest(body, undefined, { env: {} });
    expect(response.status).toBe(502);
    expect((await response.json()).error).toContain('FIREWORKS_API_KEY');
  });

  it('rejects malformed bodies', async () => {
    const response = await handleAgentRequest({ messages: 'hi' }, undefined, { env });
    expect(response.status).toBe(400);
  });
});
