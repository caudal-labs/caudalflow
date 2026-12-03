import { describe, it, expect, vi } from 'vitest';
import { AgentTurnError, runAgentTurn } from '../agentLoop';
import type { AgentLoopDeps } from '../agentLoop';
import type { AgentEvent, AgentRequestBody, ModelMessage } from '../types';

type Step = AgentEvent[];

function assistantWithCall(id: string, toolName: string, input: unknown): ModelMessage {
  return { role: 'assistant', content: [{ type: 'tool-call', toolCallId: id, toolName, input }] };
}

function makeDeps(steps: Step[], overrides: Partial<AgentLoopDeps> = {}) {
  const requests: AgentRequestBody[] = [];
  let state = 0;
  const deps: AgentLoopDeps = {
    streamStep: async (body, onEvent) => {
      requests.push(body);
      const step = steps.shift();
      if (!step) throw new Error('no more steps');
      step.forEach(onEvent);
    },
    buildCanvasState: () => ({ version: ++state }),
    llmConfig: { providerId: 'fireworks', model: 'm' },
    executeTool: vi.fn(() => ({ ok: true, output: 'created node n1' })),
    ...overrides,
  };
  return { deps, requests };
}

describe('runAgentTurn', () => {
  it('returns after a step without tool calls', async () => {
    const onTextDelta = vi.fn();
    const { deps, requests } = makeDeps(
      [[
        { type: 'text_delta', delta: 'Hello' },
        { type: 'step_finish', finishReason: 'stop', messages: [{ role: 'assistant', content: 'Hello' }] },
      ]],
      { onTextDelta },
    );
    const result = await runAgentTurn([], 'hi', deps);
    expect(result.steps).toBe(1);
    expect(result.messages).toEqual([
      { role: 'user', content: 'hi' },
      { role: 'assistant', content: 'Hello' },
    ]);
    expect(onTextDelta).toHaveBeenCalledWith('Hello');
    expect(requests[0].llmConfig.providerId).toBe('fireworks');
  });

  it('executes tool calls, sends results back with fresh canvas state, and continues', async () => {
    const onToolResult = vi.fn();
    const { deps, requests } = makeDeps(
      [
        [
          { type: 'tool_call', toolCallId: 'c1', toolName: 'createChatNode', input: { topic: 'Rome' } },
          { type: 'step_finish', finishReason: 'tool-calls', messages: [assistantWithCall('c1', 'createChatNode', { topic: 'Rome' })] },
        ],
        [{ type: 'step_finish', finishReason: 'stop', messages: [{ role: 'assistant', content: 'Done' }] }],
      ],
      { onToolResult },
    );

    const result = await runAgentTurn([], 'make a node', deps);

    expect(result.steps).toBe(2);
    expect(deps.executeTool).toHaveBeenCalledWith({ toolCallId: 'c1', toolName: 'createChatNode', input: { topic: 'Rome' } });
    expect(onToolResult).toHaveBeenCalledOnce();
    expect(requests[1].messages[2]).toEqual({
      role: 'tool',
      content: [{ type: 'tool-result', toolCallId: 'c1', toolName: 'createChatNode', output: { type: 'text', value: 'created node n1' } }],
    });
    expect(requests[0].canvasState).toEqual({ version: 1 });
    expect(requests[1].canvasState).toEqual({ version: 2 });
    expect(result.messages.at(-1)).toEqual({ role: 'assistant', content: 'Done' });
  });

  it('reports failed tools to the model as error results', async () => {
    const { deps, requests } = makeDeps(
      [
        [
          { type: 'tool_call', toolCallId: 'c1', toolName: 'deleteChatNode', input: { nodeId: 'x' } },
          { type: 'step_finish', finishReason: 'tool-calls', messages: [assistantWithCall('c1', 'deleteChatNode', { nodeId: 'x' })] },
        ],
        [{ type: 'step_finish', finishReason: 'stop', messages: [] }],
      ],
      { executeTool: () => ({ ok: false, output: 'node x was not found' }) },
    );
    await runAgentTurn([], 'delete x', deps);
    const toolMessage = requests[1].messages[2];
    expect(toolMessage.role === 'tool' && toolMessage.content[0]).toMatchObject({ output: { type: 'error-text', value: 'node x was not found' } });
  });

  it('stops at the step limit', async () => {
    const step = (): Step => [
      { type: 'tool_call', toolCallId: crypto.randomUUID(), toolName: 'focusChatNode', input: { nodeId: 'n' } },
      { type: 'step_finish', finishReason: 'tool-calls', messages: [] },
    ];
    const { deps, requests } = makeDeps([step(), step(), step()], { maxSteps: 2 });
    const result = await runAgentTurn([], 'loop', deps);
    expect(result.hitStepLimit).toBe(true);
    expect(requests).toHaveLength(2);
  });

  it('throws AgentTurnError with the conversation so far on a stream error', async () => {
    const { deps } = makeDeps([[{ type: 'error', error: '401 error from provider' }]]);
    const error = await runAgentTurn([{ role: 'user', content: 'earlier' }], 'hi', deps).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AgentTurnError);
    expect((error as AgentTurnError).message).toBe('401 error from provider');
    expect((error as AgentTurnError).messages).toHaveLength(2);
  });

  it('throws AgentTurnError when the request is refused', async () => {
    const { deps } = makeDeps([], { streamStep: async () => { throw new Error('Missing API key (HTTP 502)'); } });
    await expect(runAgentTurn([], 'hi', deps)).rejects.toThrow('Missing API key (HTTP 502)');
  });
});
