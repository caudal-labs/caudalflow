import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useReactFlow } from '@xyflow/react';
import { buildCanvasAgentState } from '../components/copilot/canvasAgentState';
import { useSettingsStore } from '../stores/settingsStore';
import { AgentTurnError, runAgentTurn } from '../services/agent/agentLoop';
import { streamAgentStep } from '../services/agent/client';
import { executeAgentTool } from '../services/agent/executeTool';
import type { ModelMessage } from '../services/agent/types';

export interface AgentToolActivity {
  id: string;
  name: string;
  input: unknown;
  ok: boolean;
  output: string;
}

export type AgentMessagePart = { type: 'text'; text: string } | { type: 'tool'; tool: AgentToolActivity };

export interface AgentChatMessage {
  id: string;
  role: 'user' | 'assistant';
  /** Text and tool calls in the order they happened. */
  parts: AgentMessagePart[];
  error?: boolean;
}

/** Appends streamed text, merging into the last text part. */
export function appendText(parts: AgentMessagePart[], text: string): AgentMessagePart[] {
  const last = parts.at(-1);
  if (last?.type === 'text') return [...parts.slice(0, -1), { type: 'text', text: last.text + text }];
  return [...parts, { type: 'text', text }];
}

interface UseAgentResult {
  messages: AgentChatMessage[];
  isRunning: boolean;
  send: (text: string) => Promise<void>;
  abort: () => void;
  reset: () => void;
}

/** Sidebar agent: runs turns against `/api/agent` with the provider from Settings. */
export function useAgent(): UseAgentResult {
  const { t } = useTranslation();
  const { setCenter } = useReactFlow();
  const [messages, setMessages] = useState<AgentChatMessage[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const historyRef = useRef<ModelMessage[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const updateAssistant = useCallback((id: string, update: (message: AgentChatMessage) => AgentChatMessage) => {
    setMessages((prev) => prev.map((message) => (message.id === id ? update(message) : message)));
  }, []);

  const send = useCallback(async (text: string) => {
    const llmConfig = useSettingsStore.getState().llmConfig;
    const assistantId = crypto.randomUUID();
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: 'user', parts: [{ type: 'text', text }] },
      { id: assistantId, role: 'assistant', parts: [] },
    ]);

    if (llmConfig.providerId === 'mock') {
      updateAssistant(assistantId, (m) => ({ ...m, parts: [{ type: 'text', text: t('copilot.chat.mockProvider') }] }));
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setIsRunning(true);

    try {
      const result = await runAgentTurn(historyRef.current, text, {
        streamStep: (body, onEvent) => streamAgentStep(body, llmConfig.apiKey || '', onEvent, controller.signal),
        buildCanvasState: () => buildCanvasAgentState(),
        llmConfig: {
          providerId: llmConfig.providerId,
          model: llmConfig.model,
          endpoint: llmConfig.endpoint,
          region: llmConfig.region,
          temperature: llmConfig.temperature,
        },
        executeTool: (call) => executeAgentTool(call.toolName, call.input, { setCenter }),
        onTextDelta: (delta) => updateAssistant(assistantId, (m) => ({ ...m, parts: appendText(m.parts, delta) })),
        onToolResult: (call, outcome) =>
          updateAssistant(assistantId, (m) => ({
            ...m,
            parts: [
              ...m.parts,
              {
                type: 'tool',
                tool: { id: call.toolCallId, name: call.toolName, input: outcome.input ?? call.input, ok: outcome.ok, output: outcome.output },
              },
            ],
          })),
      });
      historyRef.current = result.messages;
      if (result.hitStepLimit) {
        updateAssistant(assistantId, (m) => ({ ...m, parts: [...m.parts, { type: 'text', text: t('copilot.chat.stepLimit') }] }));
      }
    } catch (error) {
      if (error instanceof AgentTurnError) historyRef.current = error.messages;
      if (!controller.signal.aborted) {
        const message = error instanceof Error ? error.message : String(error);
        updateAssistant(assistantId, (m) => ({
          ...m,
          error: true,
          parts: [...m.parts, { type: 'text', text: `${t('copilot.chat.errorPrefix')} ${message}` }],
        }));
      }
    } finally {
      abortRef.current = null;
      setIsRunning(false);
    }
  }, [setCenter, t, updateAssistant]);

  const abort = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    historyRef.current = [];
    setMessages([]);
  }, []);

  return { messages, isRunning, send, abort, reset };
}
