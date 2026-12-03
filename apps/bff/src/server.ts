import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { cors } from 'hono/cors';
import { streamText } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createOpenAI } from '@ai-sdk/openai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';

const app = new Hono();

app.use(
  '*',
  cors({
    origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173',
    allowHeaders: ['Content-Type', 'Authorization', 'x-llm-provider', 'x-api-key', 'x-llm-region', 'anthropic-beta'],
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  }),
);

// LLM provider configs
interface ProviderProxyConfig {
  url: string;
  authHeader: (key: string) => Record<string, string>;
  envKey: string;
  /** Request headers passed through to the provider unchanged when present. */
  forwardHeaders?: string[];
  /** Per-region URLs, picked by the `x-llm-region` request header (only these hosts are allowed). */
  regionUrls?: Record<string, string>;
  /** Env var holding a full chat completions URL that overrides `url` / `regionUrls`. */
  urlEnv?: string;
}

function resolveProviderUrl(cfg: ProviderProxyConfig, region: string | undefined): string {
  const override = cfg.urlEnv ? process.env[cfg.urlEnv] : undefined;
  if (override) return override;
  return (region && cfg.regionUrls?.[region]) || cfg.url;
}

const providerConfig: Record<string, ProviderProxyConfig> = {
  anthropic: {
    url: 'https://api.anthropic.com/v1/messages',
    authHeader: (key) => ({ 'x-api-key': key, 'anthropic-version': '2026-10-21' }),
    envKey: 'ANTHROPIC_API_KEY',
    forwardHeaders: ['anthropic-beta'],
  },
  openai: {
    url: 'https://api.openai.com/v1/chat/completions',
    authHeader: (key) => ({ Authorization: `Bearer ${key}` }),
    envKey: 'OPENAI_API_KEY',
  },
  gemini: {
    // Gemini API's OpenAI-compatible Chat Completions endpoint
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    authHeader: (key) => ({ Authorization: `Bearer ${key}` }),
    envKey: 'GEMINI_API_KEY',
  },
  deepseek: {
    url: 'https://api.deepseek.com/chat/completions',
    authHeader: (key) => ({ Authorization: `Bearer ${key}` }),
    envKey: 'DEEPSEEK_API_KEY',
  },
  qwen: {
    // Alibaba Cloud Model Studio (DashScope) OpenAI-compatible mode; keys are regional
    url: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    regionUrls: {
      cn: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
      intl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions',
    },
    urlEnv: 'DASHSCOPE_BASE_URL',
    authHeader: (key) => ({ Authorization: `Bearer ${key}` }),
    envKey: 'DASHSCOPE_API_KEY',
  },
  fireworks: {
    url: 'https://api.fireworks.ai/inference/v1/chat/completions',
    authHeader: (key) => ({ Authorization: `Bearer ${key}` }),
    envKey: 'FIREWORKS_API_KEY',
  },
};

// LLM proxy endpoint (for direct node chat)
app.post('/api/llm', async (c) => {
  const provider = c.req.header('x-llm-provider');
  const cfg = provider ? providerConfig[provider] : undefined;

  if (!provider || !cfg) {
    return c.json({ error: `Unknown provider: ${provider ?? 'none'}` }, 400);
  }

  // Use API key from request header first, fallback to env var
  const requestApiKey = c.req.header('x-api-key');
  const apiKey = requestApiKey || process.env[cfg.envKey];
  if (!apiKey) {
    return c.json({ error: `Missing API key. Configure it in Settings or set ${cfg.envKey} environment variable.` }, 502);
  }

  const forwarded: Record<string, string> = {};
  for (const name of cfg.forwardHeaders ?? []) {
    const value = c.req.header(name);
    if (value) forwarded[name] = value;
  }

  const upstream = await fetch(resolveProviderUrl(cfg, c.req.header('x-llm-region')), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...forwarded,
      ...cfg.authHeader(apiKey),
    },
    body: c.req.raw.body,
    // @ts-expect-error -- Node fetch supports duplex for streaming request bodies
    duplex: 'half',
  });

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') ?? 'text/event-stream',
    },
  });
});

// Agent endpoint
app.post('/api/agent', async (c) => {
  const { message, canvasState } = await c.req.json();

  const runtime = process.env.AGENT_RUNTIME ?? 'anthropic';

  let apiKey: string | undefined;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let model: any;

  switch (runtime) {
    case 'anthropic': {
      apiKey = process.env.ANTHROPIC_API_KEY;
      if (!apiKey) return c.json({ error: 'Missing ANTHROPIC_API_KEY' }, 500);
      const anthropic = createAnthropic({ apiKey });
      model = anthropic(process.env.ANTHROPIC_MODEL ?? 'claude-opus-5-5');
      break;
    }
    case 'openai': {
      apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) return c.json({ error: 'Missing OPENAI_API_KEY' }, 500);
      const openai = createOpenAI({ apiKey });
      model = openai(process.env.OPENAI_MODEL ?? 'gpt-6.2-sol');
      break;
    }
    case 'gemini': {
      apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) return c.json({ error: 'Missing GEMINI_API_KEY' }, 500);
      const google = createGoogleGenerativeAI({ apiKey });
      model = google(process.env.GEMINI_MODEL ?? 'gemini-4-hydrogen');
      break;
    }
    default:
      return c.json({ error: `Unknown runtime: ${runtime}` }, 400);
  }

  // Build system prompt with canvas state
  const nodeCount = canvasState.nodes?.length ?? 0;
  const edgeCount = canvasState.edges?.length ?? 0;
  
  const systemPrompt = `You are CaudalFlow AI Assistant, helping users manage their conversation canvas.

Current canvas state:
- ${nodeCount} nodes
- ${edgeCount} edges

You can help users by:
1. Creating new chat nodes
2. Branching from existing nodes
3. Merging multiple nodes
4. Deleting nodes
5. Updating node properties
6. Focusing on specific nodes
7. Rendering charts and visualizations
8. Proposing branches and merge plans

When the user asks you to do something with the canvas, explain what you would do.`;

  // Stream response
  const result = streamText({
    model,
    system: systemPrompt,
    messages: [{ role: 'user', content: message }],
  });

  // Return streaming response
  return new Response(result.textStream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
});

const port = Number(process.env.PORT ?? 4000);

serve({ fetch: app.fetch, port }, () => {
  console.log(`BFF ready at http://localhost:${port}`);
  console.log(`LLM proxy: http://localhost:${port}/api/llm`);
  console.log(`Agent: http://localhost:${port}/api/agent`);
});
