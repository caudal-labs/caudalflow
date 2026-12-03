import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { cors } from 'hono/cors';
import { handleAgentRequest } from './agent';
import { providerConfig, resolveApiKey, resolveProviderUrl } from './providers';

// Optional local env files: apps/bff/.env, then the legacy apps/agent/.env. Variables already set
// in the environment win, and a missing file is fine (fresh clones, Vercel).
for (const rel of ['../.env', '../../agent/.env']) {
  const file = fileURLToPath(new URL(rel, import.meta.url));
  if (existsSync(file)) process.loadEnvFile(file);
}

const app = new Hono();

app.use(
  '*',
  cors({
    origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173',
    allowHeaders: ['Content-Type', 'Authorization', 'x-llm-provider', 'x-api-key', 'x-llm-region', 'anthropic-beta'],
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  }),
);

// LLM proxy endpoint (for direct node chat)
app.post('/api/llm', async (c) => {
  const provider = c.req.header('x-llm-provider');
  const cfg = provider ? providerConfig[provider] : undefined;

  if (!provider || !cfg) {
    return c.json({ error: `Unknown provider: ${provider ?? 'none'}` }, 400);
  }

  // Use API key from request header first, fallback to env var
  const apiKey = resolveApiKey(cfg, c.req.header('x-api-key'));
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

// Sidebar agent: one model step per request; the canvas tools run in the browser.
// Uses the provider, model and API key from Settings (or the env fallback), like /api/llm.
app.post('/api/agent', async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }
  const { llmConfig, messages } = (body ?? {}) as { llmConfig?: { providerId?: string; model?: string }; messages?: unknown[] };
  console.log(`[agent] step: ${llmConfig?.providerId ?? '?'} ${llmConfig?.model ?? ''} (${messages?.length ?? 0} messages)`);
  return handleAgentRequest(body, c.req.header('x-api-key'), { signal: c.req.raw.signal });
});

const port = Number(process.env.PORT ?? 4000);

serve({ fetch: app.fetch, port }, () => {
  console.log(`BFF ready at http://localhost:${port}`);
  console.log(`LLM proxy: http://localhost:${port}/api/llm`);
  console.log(`Agent: http://localhost:${port}/api/agent`);
});
