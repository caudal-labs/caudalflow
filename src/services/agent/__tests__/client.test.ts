import { describe, it, expect, vi, afterEach } from 'vitest';
import { readAgentEvents, streamAgentStep } from '../client';
import type { AgentEvent, AgentRequestBody } from '../types';

function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)));
      controller.close();
    },
  });
}

const body: AgentRequestBody = {
  messages: [{ role: 'user', content: 'hi' }],
  canvasState: {},
  llmConfig: { providerId: 'fireworks' },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('readAgentEvents', () => {
  it('parses events split across chunks and skips malformed lines', async () => {
    const events: AgentEvent[] = [];
    await readAgentEvents(
      streamOf(['data: {"type":"text_d', 'elta","delta":"Hi"}\n\ndata: not-json\n\n', 'data: {"type":"error","error":"x"}']),
      (event) => events.push(event),
    );
    expect(events).toEqual([
      { type: 'text_delta', delta: 'Hi' },
      { type: 'error', error: 'x' },
    ]);
  });
});

describe('streamAgentStep', () => {
  it('posts to /api/agent with the Settings key header', async () => {
    const fetchMock = vi.fn(async () => new Response(streamOf(['data: {"type":"text_delta","delta":"ok"}\n\n']), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const onEvent = vi.fn();

    await streamAgentStep(body, 'sk-settings', onEvent);

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/agent');
    expect((init.headers as Record<string, string>)['x-api-key']).toBe('sk-settings');
    expect(JSON.parse(init.body as string)).toEqual(body);
    expect(onEvent).toHaveBeenCalledWith({ type: 'text_delta', delta: 'ok' });
  });

  it('throws the server error message when the request is refused', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'Missing API key.' }), { status: 502 })));
    await expect(streamAgentStep(body, '', vi.fn())).rejects.toThrow('Missing API key. (HTTP 502)');
  });
});
