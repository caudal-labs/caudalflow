/**
 * `/api/agent`: one model step of the sidebar agent per request.
 *
 * The canvas tools have no server-side `execute`: the model's tool calls are streamed to
 * the browser, which runs them against the live stores, appends the results to the
 * conversation and calls this route again until the model stops calling tools.
 */
import { APICallError, modelMessageSchema, streamText, tool } from 'ai';
import type { LanguageModel, ToolSet } from 'ai';
import { z } from 'zod';
import { AGENT_TOOLS } from '../../../src/services/agent/tools';
import type { AgentEvent } from '../../../src/services/agent/types';
import { buildAgentSystemPrompt } from './agentPrompt';
import { createAgentModel, resolveAgentTarget } from './providers';
import type { AgentTarget } from './providers';

type Env = Record<string, string | undefined>;

export interface AgentRouteOptions {
  env?: Env;
  /** Swappable for tests. */
  createModel?: (target: AgentTarget) => LanguageModel;
  signal?: AbortSignal;
}

const MAX_MESSAGES = 400;

const requestSchema = z.object({
  messages: z.array(modelMessageSchema).min(1).max(MAX_MESSAGES),
  canvasState: z.unknown(),
  llmConfig: z.object({
    providerId: z.string(),
    model: z.string().optional(),
    endpoint: z.string().optional(),
    region: z.string().optional(),
    temperature: z.number().optional(),
  }),
});

export function buildAgentTools(): ToolSet {
  return Object.fromEntries(
    Object.entries(AGENT_TOOLS).map(([name, def]) => [
      name,
      tool({ description: def.description, inputSchema: def.inputSchema as z.ZodType<Record<string, unknown>> }),
    ]),
  );
}

function jsonError(status: number, error: string, code?: string): Response {
  return new Response(JSON.stringify({ error, ...(code ? { code } : {}) }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Readable error text, including the provider's response body when there is one. */
export function describeError(error: unknown): string {
  if (APICallError.isInstance(error)) {
    const body = error.responseBody ? `: ${error.responseBody.slice(0, 500)}` : '';
    return `${error.statusCode ?? 'API'} error from provider${body}`;
  }
  return error instanceof Error ? error.message : String(error);
}

function maxOutputTokens(target: AgentTarget, env: Env): number | undefined {
  // Custom (local) servers may reject a limit larger than their context window.
  if (target.sdk === 'openai-compatible' && target.providerId === 'custom') return undefined;
  // Reasoning counts against the limit, so leave room for it on tool-calling turns.
  return Number(env.AGENT_MAX_OUTPUT_TOKENS ?? 16000);
}

export async function handleAgentRequest(
  body: unknown,
  requestKey: string | undefined,
  options: AgentRouteOptions = {},
): Promise<Response> {
  const env = options.env ?? process.env;
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) return jsonError(400, `Invalid agent request: ${parsed.error.issues[0]?.message ?? 'bad body'}`);

  const resolved = resolveAgentTarget(parsed.data.llmConfig, requestKey, env);
  if (!resolved.ok) return jsonError(resolved.code === 'missing_key' ? 502 : 400, resolved.message, resolved.code);
  const { target } = resolved;

  const model = (options.createModel ?? createAgentModel)(target);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: AgentEvent): void => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      };
      let failed = false;
      try {
        const result = streamText({
          model,
          system: buildAgentSystemPrompt(parsed.data.canvasState),
          messages: parsed.data.messages,
          tools: buildAgentTools(),
          ...(target.temperature !== undefined ? { temperature: target.temperature } : {}),
          maxOutputTokens: maxOutputTokens(target, env),
          abortSignal: options.signal,
          onError: () => {},
        });

        for await (const part of result.fullStream) {
          if (part.type === 'text-delta') {
            send({ type: 'text_delta', delta: part.text });
          } else if (part.type === 'tool-call') {
            send({ type: 'tool_call', toolCallId: part.toolCallId, toolName: part.toolName, input: part.input });
          } else if (part.type === 'error') {
            failed = true;
            send({ type: 'error', error: describeError(part.error) });
          }
        }

        if (!failed) {
          const response = await result.response;
          send({ type: 'step_finish', finishReason: await result.finishReason, messages: response.messages });
        }
      } catch (error) {
        send({ type: 'error', error: describeError(error) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
