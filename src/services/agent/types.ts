/** Wire protocol between the sidebar (`useAgent`) and the BFF `/api/agent` route. */
import type { ModelMessage } from 'ai';

export type { ModelMessage };

/** The part of the Settings LLM config the agent needs. The API key travels in the `x-api-key` header, like `/api/llm`. */
export interface AgentLLMSettings {
  providerId: string;
  model?: string;
  endpoint?: string;
  region?: string;
  temperature?: number;
}

export interface AgentRequestBody {
  /** The whole agent conversation so far, including tool calls and tool results. */
  messages: ModelMessage[];
  /** Snapshot from `buildCanvasAgentState()`, rebuilt for every step. */
  canvasState: unknown;
  llmConfig: AgentLLMSettings;
}

/** Server-sent events, one JSON object per `data:` line. */
export type AgentEvent =
  | { type: 'text_delta'; delta: string }
  | { type: 'tool_call'; toolCallId: string; toolName: string; input: unknown }
  /** End of one model step: the assistant messages to append to the history (keeps reasoning for the next step). */
  | { type: 'step_finish'; finishReason: string; messages: ModelMessage[] }
  | { type: 'error'; error: string };
