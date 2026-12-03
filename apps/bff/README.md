# CaudalFlow BFF

Hono server used by the Vite frontend (and deployed on Vercel via `vercel.json`):

- `POST /api/llm` — proxy for canvas chats; the provider comes from the `x-llm-provider` header
- `POST /api/agent` — the sidebar agent: one model step per request (Vercel AI SDK); the canvas
  tools are executed in the browser, which sends the results back for the next step

Both routes use the same provider table (`src/providers.ts`) and the same keys: the `x-api-key`
header from Settings, else the server env (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`,
`DEEPSEEK_API_KEY`, `DASHSCOPE_API_KEY`, `FIREWORKS_API_KEY`).

Run it from the repository root:

```bash
npm run dev:bff
```

The frontend dev server proxies `/api/llm` and `/api/agent` to `BFF_URL` (default `http://localhost:4000`).
