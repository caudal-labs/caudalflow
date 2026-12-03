import type { ToolOutcome } from './executeTool';
import type { AgentEvent, AgentLLMSettings, AgentRequestBody, ModelMessage } from './types';

export const MAX_AGENT_STEPS = 12;

export interface AgentToolCall {
  toolCallId: string;
  toolName: string;
  input: unknown;
}

export interface AgentLoopDeps {
  streamStep: (body: AgentRequestBody, onEvent: (event: AgentEvent) => void) => Promise<void>;
  buildCanvasState: () => unknown;
  llmConfig: AgentLLMSettings;
  executeTool: (call: AgentToolCall) => ToolOutcome;
  onTextDelta?: (delta: string) => void;
  onToolResult?: (call: AgentToolCall, outcome: ToolOutcome) => void;
  maxSteps?: number;
}

/** A failed turn; `messages` is the conversation up to the failure (canvas changes already made stay). */
export class AgentTurnError extends Error {
  readonly messages: ModelMessage[];
  constructor(message: string, messages: ModelMessage[]) {
    super(message);
    this.name = 'AgentTurnError';
    this.messages = messages;
  }
}

export interface AgentTurnResult {
  messages: ModelMessage[];
  steps: number;
  /** True when the step limit stopped the loop while the model still wanted to call tools. */
  hitStepLimit: boolean;
}

function answeredToolCallIds(messages: ModelMessage[]): Set<string> {
  const ids = new Set<string>();
  for (const message of messages) {
    if (message.role !== 'tool') continue;
    for (const part of message.content) {
      if (part.type === 'tool-result') ids.add(part.toolCallId);
    }
  }
  return ids;
}

/**
 * Runs one user turn: calls the model, executes its tool calls in the browser, sends the
 * results back and repeats until the model answers without tools (or the step limit).
 * Returns the full updated conversation. Throws `AgentTurnError` on a refused request or a stream error.
 */
export async function runAgentTurn(
  history: ModelMessage[],
  userText: string,
  deps: AgentLoopDeps,
): Promise<AgentTurnResult> {
  const maxSteps = deps.maxSteps ?? MAX_AGENT_STEPS;
  const messages: ModelMessage[] = [...history, { role: 'user', content: userText }];

  for (let step = 1; step <= maxSteps; step++) {
    const toolCalls: AgentToolCall[] = [];
    let stepMessages: ModelMessage[] | null = null;
    let streamError: string | null = null;

    try {
      await deps.streamStep(
        { messages: [...messages], canvasState: deps.buildCanvasState(), llmConfig: deps.llmConfig },
        (event) => {
          switch (event.type) {
            case 'text_delta':
              deps.onTextDelta?.(event.delta);
              break;
            case 'tool_call':
              toolCalls.push({ toolCallId: event.toolCallId, toolName: event.toolName, input: event.input });
              break;
            case 'step_finish':
              stepMessages = event.messages;
              break;
            case 'error':
              streamError = event.error;
              break;
          }
        },
      );
    } catch (error) {
      throw new AgentTurnError(error instanceof Error ? error.message : String(error), messages);
    }

    if (streamError) throw new AgentTurnError(streamError, messages);
    if (!stepMessages) throw new AgentTurnError('The agent stream ended unexpectedly', messages);
    messages.push(...(stepMessages as ModelMessage[]));

    if (toolCalls.length === 0) return { messages, steps: step, hitStepLimit: false };

    const answered = answeredToolCallIds(stepMessages);
    const results = toolCalls
      .filter((call) => !answered.has(call.toolCallId))
      .map((call) => {
        const outcome = deps.executeTool(call);
        deps.onToolResult?.(call, outcome);
        return {
          type: 'tool-result' as const,
          toolCallId: call.toolCallId,
          toolName: call.toolName,
          output: outcome.ok
            ? { type: 'text' as const, value: outcome.output }
            : { type: 'error-text' as const, value: outcome.output },
        };
      });
    if (results.length > 0) messages.push({ role: 'tool', content: results });
  }

  return { messages, steps: maxSteps, hitStepLimit: true };
}
