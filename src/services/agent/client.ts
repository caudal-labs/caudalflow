import type { AgentEvent, AgentRequestBody } from './types';

const AGENT_API_URL = '/api/agent';

/** Parses `data: {json}` lines from an SSE body, calling `onEvent` for each event. */
export async function readAgentEvents(
  body: ReadableStream<Uint8Array>,
  onEvent: (event: AgentEvent) => void,
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const flush = (line: string): void => {
    if (!line.startsWith('data: ')) return;
    try {
      onEvent(JSON.parse(line.slice(6)) as AgentEvent);
    } catch {
      // Skip malformed lines
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    lines.forEach(flush);
  }
  buffer += decoder.decode();
  if (buffer) flush(buffer);
}

/** Runs one agent step on the BFF. Throws with the server's message when the request is refused. */
export async function streamAgentStep(
  body: AgentRequestBody,
  apiKey: string,
  onEvent: (event: AgentEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const response = await fetch(AGENT_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // Same as /api/llm: the Settings key, else the BFF uses its env key
      'x-api-key': apiKey,
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    const text = await response.text();
    let message = text || response.statusText;
    try {
      const parsed = JSON.parse(text) as { error?: string };
      if (parsed.error) message = parsed.error;
    } catch {
      // Not JSON (e.g. the BFF is not running and the dev server answered)
    }
    throw new Error(`${message} (HTTP ${response.status})`);
  }
  if (!response.body) throw new Error('Agent response had no body');
  await readAgentEvents(response.body, onEvent);
}
